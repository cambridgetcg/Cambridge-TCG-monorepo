import { readFileSync } from "node:fs";
import type Stripe from "stripe";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DATA_API_PLANS } from "../plans";
import { readDataApiBillingConfig } from "./config.server";
import { dataApiPortalConfigurationProblems, dataApiPriceProblems } from "./provider-contract.server";
import {
  DataApiSetupRefusal,
  assertStripeSetupKey,
  assertTestKey,
  createPinnedPortalConfiguration,
  describeSetup,
  lookupKeyFor,
  productIdFor,
  setUpDataApiStripePlans,
  type DataApiSetupMode,
  type DataApiStripeSetupClient,
} from "../../../../scripts/data-api-stripe-setup";

/** Answers as Stripe did in a sandbox on 2026-12-27 where it matters here: 30-character price ids, no
 * idempotency key over 255 characters, and an adjustable quantity on any portal product that names none. */
function fakeStripe(mode: DataApiSetupMode = "test") {
  const livemode = mode === "live";
  const products = new Map<string, Stripe.Product>();
  const prices: Stripe.Price[] = [];
  const calls = { productCreates: 0, priceCreates: 0, portalCreates: 0 };
  const client: DataApiStripeSetupClient = {
    products: {
      retrieve: vi.fn(async (id: string) => {
        const found = products.get(id);
        if (!found) throw Object.assign(new Error("No such product"), { code: "resource_missing" });
        return found;
      }),
      create: vi.fn(async (params: Stripe.ProductCreateParams) => {
        if (products.has(params.id!)) throw Object.assign(new Error("Product already exists"), { code: "resource_already_exists" });
        calls.productCreates += 1;
        const product = { id: params.id!, object: "product", livemode, active: true, name: params.name, metadata: params.metadata } as unknown as Stripe.Product;
        products.set(product.id, product);
        return product;
      }),
    },
    prices: {
      list: vi.fn(async (params: Stripe.PriceListParams) => ({
        data: prices.filter(price => params.lookup_keys?.includes(price.lookup_key ?? "")), has_more: false,
      })),
      create: vi.fn(async (params: Stripe.PriceCreateParams) => {
        const holder = prices.find(price => price.lookup_key === params.lookup_key);
        if (holder && !params.transfer_lookup_key) throw Object.assign(new Error("Lookup key already in use"), { code: "lookup_key_in_use" });
        if (holder) (holder as { lookup_key: string | null }).lookup_key = null;
        calls.priceCreates += 1;
        const price = { id: `price_1Fake${String(prices.length + 1).padStart(19, "0")}`, object: "price", livemode, active: true, type: "recurring",
          product: params.product, currency: params.currency, unit_amount: params.unit_amount, lookup_key: params.lookup_key,
          recurring: { interval: params.recurring!.interval, interval_count: params.recurring!.interval_count, usage_type: params.recurring!.usage_type ?? "licensed" } } as unknown as Stripe.Price;
        prices.push(price);
        return price;
      }),
    },
    billingPortal: {
      configurations: {
        create: vi.fn(async (params: Stripe.BillingPortal.ConfigurationCreateParams, options?: Stripe.RequestOptions) => {
          if ((options?.idempotencyKey?.length ?? 1) > 255) throw Object.assign(new Error("Idempotent Keys must be 1-255 characters long."), { type: "StripeIdempotencyError" });
          calls.portalCreates += 1;
          return {
            id: livemode ? "bpc_liveportal0001" : "bpc_testportal0001",
            object: "billing_portal.configuration",
            active: true,
            livemode,
            features: {
              subscription_cancel: { enabled: params.features.subscription_cancel?.enabled ?? false, mode: params.features.subscription_cancel?.mode ?? "at_period_end" },
              subscription_update: {
                enabled: params.features.subscription_update?.enabled ?? false,
                default_allowed_updates: params.features.subscription_update?.default_allowed_updates ?? [],
                products: Array.isArray(params.features.subscription_update?.products)
                  ? params.features.subscription_update.products.map(p => ({ ...p, adjustable_quantity: p.adjustable_quantity ?? { enabled: true, maximum: null, minimum: 1 } }))
                  : [],
              },
            },
          } as unknown as Stripe.BillingPortal.Configuration;
        }),
      },
    },
  };
  return { client, products, prices, calls };
}

vi.mock("server-only", () => ({}));

let stripe: ReturnType<typeof fakeStripe>;
beforeEach(() => { stripe = fakeStripe("test"); });
const archive = (object: Stripe.Product | Stripe.Price | undefined) => { (object as { active: boolean }).active = false; };

describe("membership Stripe setup script", () => {
  it("makes exactly the 3 paid monthly + 3 annual prices & pinned portal configuration checkout expects in both test and live mode", async () => {
    for (const mode of ["test", "live"] as const) {
      const fake = fakeStripe(mode);
      const results = await setUpDataApiStripePlans(fake.client, DATA_API_PLANS, mode);
      const portalId = await createPinnedPortalConfiguration(fake.client, results, mode);
      const config = readDataApiBillingConfig({
        DATA_API_STRIPE_SECRET_KEY: mode === "live" ? "rk_live_fixture_dataapi_0000001" : "rk_test_fixture_dataapi_0000001",
        DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_00000001",
        DATA_API_STRIPE_PRICE_COLLECTOR: results.find(r => r.planId === "collector")!.priceId,
        DATA_API_STRIPE_PRICE_PRO: results.find(r => r.planId === "pro")!.priceId,
        DATA_API_STRIPE_PRICE_BUSINESS: results.find(r => r.planId === "business")!.priceId,
        DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: results.find(r => r.planId === "collector")!.annualPriceId,
        DATA_API_STRIPE_PRICE_PRO_ANNUAL: results.find(r => r.planId === "pro")!.annualPriceId,
        DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: results.find(r => r.planId === "business")!.annualPriceId,
        DATA_API_STRIPE_PORTAL_CONFIGURATION: portalId!,
      });
      for (const result of results) {
        const createdMonthly = fake.prices.find(p => p.id === result.priceId)!;
        const expandedMonthly = { ...createdMonthly, product: fake.products.get(result.productId)! } as Stripe.Price;
        expect(dataApiPriceProblems(expandedMonthly, result.planId, config, "month")).toEqual([]);
        const createdAnnual = fake.prices.find(p => p.id === result.annualPriceId)!;
        const expandedAnnual = { ...createdAnnual, product: fake.products.get(result.productId)! } as Stripe.Price;
        expect(dataApiPriceProblems(expandedAnnual, result.planId, config, "year")).toEqual([]);
      }
      const createdPortal = await vi.mocked(fake.client.billingPortal!.configurations.create).mock.results[0]!.value;
      expect(dataApiPortalConfigurationProblems(createdPortal, config)).toEqual([]);
      expect(createdPortal.features.subscription_update.products.map((p: { adjustable_quantity: { enabled: boolean } }) => p.adjustable_quantity.enabled)).toEqual([false, false, false]);
    }
  });

  it("refuses to reuse a metered price that answers the lookup key", async () => {
    await setUpDataApiStripePlans(stripe.client);
    (stripe.prices[0]!.recurring as { usage_type: string }).usage_type = "metered";
    await expect(setUpDataApiStripePlans(stripe.client)).rejects.toThrow(/does not match the catalogue/);
  });

  it("enforces test keys for test mode and live keys for live mode", () => {
    for (const key of [undefined, "", "sk_live_fixture_dataapi_0000001", "rk_live_fixture_dataapi_0000001", "pk_test_fixture_dataapi_0000001"]) {
      expect(() => assertTestKey(key)).toThrow(DataApiSetupRefusal);
    }
    expect(assertTestKey(" rk_test_fixture_dataapi_0000001\n")).toBe("rk_test_fixture_dataapi_0000001");
    expect(assertStripeSetupKey(" rk_live_fixture_dataapi_0000001 ", "live")).toBe("rk_live_fixture_dataapi_0000001");
    expect(() => assertStripeSetupKey("rk_test_fixture_dataapi_0000001", "live")).toThrow(DataApiSetupRefusal);
  });

  it("creates Collector, Pro, and Business products with SaaS tax code plus monthly and annual GBP prices from plans.ts", async () => {
    const results = await setUpDataApiStripePlans(stripe.client);
    expect(results.map(r => [r.planId, r.productId, r.lookupKey, r.annualLookupKey, r.created])).toEqual([
      ["collector", "ctcg_data_api_collector", "ctcg_data_api_collector_gbp_month_700", "ctcg_data_api_collector_gbp_year_7000", { product: true, price: true, annualPrice: true }],
      ["pro", "ctcg_data_api_pro", "ctcg_data_api_pro_gbp_month_1900", "ctcg_data_api_pro_gbp_year_19000", { product: true, price: true, annualPrice: true }],
      ["business", "ctcg_data_api_business", "ctcg_data_api_business_gbp_month_7900", "ctcg_data_api_business_gbp_year_79000", { product: true, price: true, annualPrice: true }],
    ]);
    const priceParams = vi.mocked(stripe.client.prices.create).mock.calls.map(([params]) => params);
    expect(priceParams).toEqual(
      [DATA_API_PLANS.collector, DATA_API_PLANS.pro, DATA_API_PLANS.business].flatMap(plan => [
        expect.objectContaining({
          product: productIdFor(plan.id as "collector" | "pro" | "business"), currency: "gbp", unit_amount: plan.price.amountPence,
          recurring: { interval: "month", interval_count: 1, usage_type: "licensed" }, tax_behavior: "exclusive", lookup_key: lookupKeyFor(plan as never, "month"),
        }),
        expect.objectContaining({
          product: productIdFor(plan.id as "collector" | "pro" | "business"), currency: "gbp", unit_amount: plan.annualPrice.amountPence,
          recurring: { interval: "year", interval_count: 1, usage_type: "licensed" }, tax_behavior: "exclusive", lookup_key: lookupKeyFor(plan as never, "year"),
        }),
      ]),
    );
  });

  it("reuses what exists on a rerun", async () => {
    await setUpDataApiStripePlans(stripe.client);
    const again = await setUpDataApiStripePlans(stripe.client);
    expect(again.map(r => r.created)).toEqual([
      { product: false, price: false, annualPrice: false },
      { product: false, price: false, annualPrice: false },
      { product: false, price: false, annualPrice: false },
    ]);
    expect(stripe.calls).toEqual({ productCreates: 3, priceCreates: 6, portalCreates: 0 });
  });

  it("never reuses an archived price or product", async () => {
    await setUpDataApiStripePlans(stripe.client);
    archive(stripe.prices[0]);
    archive(stripe.products.get("ctcg_data_api_business"));
    const results = await setUpDataApiStripePlans(stripe.client);
    expect(results[0]).toMatchObject({ planId: "collector", priceId: "price_1Fake0000000000000000007", replaced: { products: [], price: "price_1Fake0000000000000000001", annualPrice: null } });
    expect(results[2]).toMatchObject({
      planId: "business",
      productId: "ctcg_data_api_business_2",
      priceId: "price_1Fake0000000000000000008",
      annualPriceId: "price_1Fake0000000000000000009",
      replaced: { products: ["ctcg_data_api_business"], price: "price_1Fake0000000000000000005", annualPrice: "price_1Fake0000000000000000006" },
    });
  });

  it("stops when every product id in a plan's line is archived", async () => {
    for (let generation = 1; generation <= 20; generation += 1) {
      const id = productIdFor("pro", generation);
      stripe.products.set(id, { id, object: "product", livemode: false, active: false } as unknown as Stripe.Product);
    }
    await expect(setUpDataApiStripePlans(stripe.client)).rejects.toThrow(/up to ctcg_data_api_pro_20 is archived; nothing was created/);
  });

  it("prints ids, lookup keys, and portal configuration id without printing keys", async () => {
    const results = await setUpDataApiStripePlans(stripe.client);
    const portalId = await createPinnedPortalConfiguration(stripe.client, results);
    const text = describeSetup(results, portalId);
    expect(text).toContain("DATA_API_STRIPE_PRICE_COLLECTOR=price_1Fake0000000000000000001");
    expect(text).toContain("DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL=price_1Fake0000000000000000002");
    expect(text).toContain("DATA_API_STRIPE_PRICE_PRO=price_1Fake0000000000000000003");
    expect(text).toContain("DATA_API_STRIPE_PRICE_PRO_ANNUAL=price_1Fake0000000000000000004");
    expect(text).toContain("DATA_API_STRIPE_PRICE_BUSINESS=price_1Fake0000000000000000005");
    expect(text).toContain("DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL=price_1Fake0000000000000000006");
    expect(text).toContain("DATA_API_STRIPE_PORTAL_CONFIGURATION=bpc_testportal0001");
    expect(text).not.toMatch(/(?:sk|rk)_(?:test|live)_|whsec_/);
  });

  it("runs nothing on import and never prints the key", () => {
    expect(stripe.calls).toEqual({ productCreates: 0, priceCreates: 0, portalCreates: 0 });
    const source = readFileSync(new URL("../../../../scripts/data-api-stripe-setup.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/console\.\w+\([^)]*\bkey\b/);
    expect(source).toMatch(/pathToFileURL\(process\.argv\[1\]\)\.href === import\.meta\.url/);
  });
});

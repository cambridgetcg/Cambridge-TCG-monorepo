import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  DATA_API_PAID_PLAN_IDS,
  DATA_API_STRIPE_API_VERSION,
  allConfiguredPriceIds,
  inspectDataApiBillingConfig,
  planForPrice,
  priceForPlan,
  readDataApiBillingConfig,
  type DataApiBillingEnvironment,
} from "./config.server";

const validTest: DataApiBillingEnvironment = {
  DATA_API_STRIPE_SECRET_KEY: "rk_test_fixture_dataapi_0000001",
  DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_00000001",
  DATA_API_STRIPE_PRICE_COLLECTOR: "price_dataapicol0001",
  DATA_API_STRIPE_PRICE_PRO: "price_dataapipro0001",
  DATA_API_STRIPE_PRICE_BUSINESS: "price_dataapibiz0001",
};

const validLive: DataApiBillingEnvironment = {
  DATA_API_STRIPE_SECRET_KEY: "rk_live_fixture_dataapi_0000001",
  DATA_API_STRIPE_WEBHOOK_SECRET: "whsec_fixture_dataapi_live0001",
  DATA_API_STRIPE_PRICE_COLLECTOR: "price_livecol000001",
  DATA_API_STRIPE_PRICE_PRO: "price_livepro000001",
  DATA_API_STRIPE_PRICE_BUSINESS: "price_livebiz000001",
};

describe("membership & data-API billing configuration", () => {
  it("is not configured when nothing is set, and closed by default", () => {
    expect(inspectDataApiBillingConfig({})).toEqual({ ok: false, reason: "not_configured" });
    expect(inspectDataApiBillingConfig({ DATA_API_CHECKOUT_INTAKE: "test" })).toEqual({ ok: false, reason: "not_configured" });
    expect(readDataApiBillingConfig(validTest).intake).toBe("closed");
  });

  it("accepts restricted and secret test keys, trimmed", () => {
    for (const key of ["rk_test_fixture_dataapi_0000001", "sk_test_fixture_dataapi_0000001"]) {
      const config = readDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_SECRET_KEY: `  ${key}\n` });
      expect(config).toMatchObject({ environment: "test", livemode: false, apiVersion: DATA_API_STRIPE_API_VERSION, secretKey: key, automaticTax: false });
      expect(Object.isFrozen(config) && Object.isFrozen(config.prices)).toBe(true);
    }
  });

  it("accepts restricted and secret live keys and sets livemode=true", () => {
    for (const key of ["rk_live_fixture_dataapi_0000001", "sk_live_fixture_dataapi_0000001"]) {
      const config = readDataApiBillingConfig({ ...validLive, DATA_API_STRIPE_SECRET_KEY: ` ${key} `, DATA_API_STRIPE_AUTOMATIC_TAX: "on" });
      expect(config).toMatchObject({ environment: "live", livemode: true, secretKey: key, automaticTax: true });
    }
  });

  it.each([
    "pk_test_fixture_dataapi_0000001",
    "pk_live_fixture_dataapi_0000001",
    "sk_test_short",
    "sk_test_fixture dataapi_0000001",
    "whsec_fixture_dataapi_00000001",
  ])("refuses malformed key %s", (key) => {
    expect(inspectDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_SECRET_KEY: key })).toEqual({ ok: false, reason: "invalid_configuration" });
    expect(() => readDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_SECRET_KEY: key })).toThrow(/DATA_API_STRIPE_SECRET_KEY/);
  });

  it("names the variable at fault, never its value", () => {
    const bad = "pk_live_fixture_dataapi_nameonly_01";
    try {
      readDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_SECRET_KEY: bad });
      expect.unreachable();
    } catch (error) {
      expect(String((error as Error).message)).toContain("DATA_API_STRIPE_SECRET_KEY");
      expect(String((error as Error).message)).not.toContain(bad);
    }
  });

  it.each<[string, DataApiBillingEnvironment]>([
    ["a missing webhook secret", { ...validTest, DATA_API_STRIPE_WEBHOOK_SECRET: "" }],
    ["a webhook secret of the wrong kind", { ...validTest, DATA_API_STRIPE_WEBHOOK_SECRET: "sk_test_fixture_dataapi_0000001" }],
    ["a missing Collector price", { ...validTest, DATA_API_STRIPE_PRICE_COLLECTOR: undefined }],
    ["a missing Pro price", { ...validTest, DATA_API_STRIPE_PRICE_PRO: undefined }],
    ["a product id as the Business price", { ...validTest, DATA_API_STRIPE_PRICE_BUSINESS: "prod_dataapibiz0001" }],
    ["duplicate prices across plans", { ...validTest, DATA_API_STRIPE_PRICE_BUSINESS: validTest.DATA_API_STRIPE_PRICE_PRO }],
  ])("refuses %s", (_label, env) => {
    expect(inspectDataApiBillingConfig(env)).toEqual({ ok: false, reason: "invalid_configuration" });
  });

  it("takes checkout intake from posture.ts: closed, test, or live", () => {
    expect(readDataApiBillingConfig({ ...validTest, DATA_API_CHECKOUT_INTAKE: "test" }).intake).toBe("test");
    expect(readDataApiBillingConfig({ ...validLive, DATA_API_CHECKOUT_INTAKE: "live" }).intake).toBe("live");
    for (const value of ["", "open", "TEST", "LIVE", "on", undefined]) {
      expect(readDataApiBillingConfig({ ...validTest, DATA_API_CHECKOUT_INTAKE: value }).intake).toBe("closed");
    }
  });

  it("pins the billing portal configuration when one is set, and leaves it null when not", () => {
    expect(readDataApiBillingConfig(validTest).portalConfigurationId).toBeNull();
    expect(readDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_PORTAL_CONFIGURATION: " bpc_dataapiportal01\n" }).portalConfigurationId).toBe("bpc_dataapiportal01");
    for (const value of ["bpc_", "bps_dataapiportal01", "price_dataapipro0001", "bpc_dataapi portal01"]) {
      expect(inspectDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_PORTAL_CONFIGURATION: value })).toEqual({ ok: false, reason: "invalid_configuration" });
      expect(() => readDataApiBillingConfig({ ...validTest, DATA_API_STRIPE_PORTAL_CONFIGURATION: value })).toThrow(/DATA_API_STRIPE_PORTAL_CONFIGURATION/);
    }
    expect(inspectDataApiBillingConfig({ DATA_API_STRIPE_PORTAL_CONFIGURATION: "bpc_dataapiportal01" })).toEqual({ ok: false, reason: "not_configured" });
  });

  it("maps only the configured monthly and annual price ids to plans, requiring all-or-none annual configuration", () => {
    const config = readDataApiBillingConfig(validTest);
    expect(DATA_API_PAID_PLAN_IDS).toEqual(["collector", "pro", "business"]);
    expect(planForPrice(config, "price_dataapicol0001")).toBe("collector");
    expect(planForPrice(config, "price_dataapipro0001")).toBe("pro");
    expect(planForPrice(config, "price_dataapibiz0001")).toBe("business");
    expect(priceForPlan(config, "pro", "month")).toBe("price_dataapipro0001");
    expect(priceForPlan(config, "pro", "year")).toBeNull();
    expect(allConfiguredPriceIds(config)).toHaveLength(3);
    for (const other of ["price_somethingelse1", "", null, undefined, 1200]) expect(planForPrice(config, other)).toBeNull();

    // Partial annual config is rejected; full distinct annual config is accepted.
    expect(inspectDataApiBillingConfig({
      ...validTest,
      DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: "price_dataapicolyr01",
    })).toEqual({ ok: false, reason: "invalid_configuration" });

    expect(inspectDataApiBillingConfig({
      ...validTest,
      DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: validTest.DATA_API_STRIPE_PRICE_COLLECTOR,
      DATA_API_STRIPE_PRICE_PRO_ANNUAL: "price_dataapiproyr01",
      DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: "price_dataapibizyr01",
    })).toEqual({ ok: false, reason: "invalid_configuration" });

    const withAnnual = readDataApiBillingConfig({
      ...validTest,
      DATA_API_STRIPE_PRICE_COLLECTOR_ANNUAL: "price_dataapicolyr01",
      DATA_API_STRIPE_PRICE_PRO_ANNUAL: "price_dataapiproyr01",
      DATA_API_STRIPE_PRICE_BUSINESS_ANNUAL: "price_dataapibizyr01",
    });
    expect(priceForPlan(withAnnual, "collector", "year")).toBe("price_dataapicolyr01");
    expect(planForPrice(withAnnual, "price_dataapiproyr01")).toBe("pro");
    expect(planForPrice(withAnnual, "price_dataapibizyr01")).toBe("business");
    expect(allConfiguredPriceIds(withAnnual)).toHaveLength(6);
  });

  it("never falls back to another Stripe integration's environment variables", () => {
    const source = readFileSync(new URL("./config.server.ts", import.meta.url), "utf8");
    expect(source).not.toMatch(/STRIPE_SECRET_KEY\b(?<!DATA_API_STRIPE_SECRET_KEY)|PRISM_STRIPE/);
    expect(source).not.toMatch(/process\.env\.STRIPE_/);
  });
});

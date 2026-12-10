import type { Decimal } from "decimal.js";
import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";

import { formatMoney } from "~/admin/format";
import { privatePageHeaders } from "~/admin/headers";
import { requireMerchant } from "~/admin/require-merchant.server";
import { TierChip } from "~/admin/TierChip";
import prisma from "~/db.server";
import { formatFeeBps } from "~/lib/billing";
import { Money } from "~/lib/money";
import { UUID } from "~/lib/uuid";
import { createVipPassProductRecord, getMembershipsPageData, setVipPassProductActive } from "~/lib/vip-pass.server";
import { createShopifyVipPassProduct, setShopifyVipPassProductStatus } from "~/shopify/vip-pass-products.server";

/**
 * Paid VIP Passes (Sprint 1): merchant setup and overview for sellable
 * Annual/Fixed/Lifetime VIP Pass Products linked to existing VIP tiers.
 *
 * Reached from Tiers -> Paid VIP Passes and Settings -> Plan and billing.
 * Creating a pass creates a non-physical Shopify product (`write_products`)
 * and stores its authoritative Shopify Product GID in `vip_pass_product` so
 * pass line items are excluded from cashback and spend-based tiers while
 * granting instant VIP tier access on paid orders.
 */

const TITLE_MAX = 80;
const MAX_PRICE = 100_000;
const MAX_DURATION_DAYS = 3650;

type FormErrors = {
  title?: string;
  tierId?: string;
  price?: string;
  durationDays?: string;
  form?: string;
};

type ActionResult = { ok: true } | { ok: false; errors: FormErrors };

function parseShopifyProductNumericId(gid: string): string | null {
  const match = /^gid:\/\/shopify\/Product\/(\d+)$/.exec(gid);
  return match ? match[1] : null;
}

function shopifyScopeMessage(error: unknown, fallback: string): string {
  const msg = error instanceof Error ? error.message : String(error);
  if (/access[_\s-]*denied|write_products|missing.*scope|forbidden/i.test(msg)) {
    return "Shopify needs product permission (write_products) to manage VIP Pass products. Re-open RewardsPro from Shopify Admin to approve the updated permission.";
  }
  return fallback;
}

const field = (form: FormData, name: string): string => {
  const v = form.get(name);
  return typeof v === "string" ? v : "";
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { conn } = await requireMerchant(request);
  const memberships = await getMembershipsPageData(conn.merchantId);
  return {
    ...memberships,
    titleMax: TITLE_MAX,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, conn } = await requireMerchant(request);
  const form = await request.formData();
  const intent = form.get("intent");

  if (intent === "create") {
    const title = field(form, "title").trim();
    const tierId = field(form, "tierId").trim();
    const rawPrice = field(form, "price").trim();
    const durationMode = field(form, "durationMode") === "lifetime" ? "lifetime" : "days";
    const rawDuration = field(form, "durationDays").trim();

    const errors: FormErrors = {};
    if (title.length === 0) errors.title = "Enter a name for the VIP Pass.";
    else if (title.length > TITLE_MAX) errors.title = `Keep the name under ${TITLE_MAX} characters.`;

    if (!UUID.test(tierId)) {
      errors.tierId = "Choose a tier this pass unlocks.";
    }

    let priceMoney: Decimal | null = null;
    if (rawPrice === "") {
      errors.price = "Enter a price.";
    } else {
      try {
        const parsed = new Money(rawPrice);
        if (!parsed.isFinite() || !parsed.gt(0) || parsed.gt(MAX_PRICE)) {
          errors.price = `Enter a price greater than 0 and up to ${MAX_PRICE.toLocaleString("en-US")}.`;
        } else {
          priceMoney = parsed;
        }
      } catch {
        errors.price = "Enter a valid price.";
      }
    }

    let durationDays: number | null = null;
    if (durationMode === "days") {
      const parsedDays = Number(rawDuration);
      if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > MAX_DURATION_DAYS) {
        errors.durationDays = `Enter a whole number of days from 1 to ${MAX_DURATION_DAYS}.`;
      } else {
        durationDays = parsedDays;
      }
    }

    if (Object.keys(errors).length > 0 || !priceMoney) {
      return data({ ok: false, errors } satisfies ActionResult, { status: 400 });
    }

    // Verify tier ownership strictly inside this merchant.
    const tier = await prisma.tier.findFirst({
      where: { id: tierId, merchantId: conn.merchantId },
      select: { id: true, name: true },
    });
    if (!tier) {
      return data({ ok: false, errors: { tierId: "That tier no longer exists. Reload the page." } } satisfies ActionResult, { status: 400 });
    }

    try {
      const created = await createShopifyVipPassProduct(admin, {
        title,
        price: priceMoney,
        currency: conn.currency,
      });
      await createVipPassProductRecord(conn.merchantId, {
        tierId: tier.id,
        externalProductId: created.externalProductId,
        externalVariantId: created.externalVariantId,
        productHandle: created.productHandle,
        title,
        price: priceMoney,
        currency: conn.currency,
        durationDays,
      });
      return { ok: true } satisfies ActionResult;
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[memberships] create VIP Pass failed for ${conn.shop}:`, error);
      return data(
        { ok: false, errors: { form: shopifyScopeMessage(error, "Shopify couldn't create the VIP Pass product. Try again.") } } satisfies ActionResult,
        { status: 502 },
      );
    }
  }

  if (intent === "toggle") {
    const productId = field(form, "productId").trim();
    const rawActive = field(form, "active");
    if (!UUID.test(productId) || (rawActive !== "on" && rawActive !== "off")) {
      return data({ ok: false, errors: { form: "Invalid VIP Pass request." } } satisfies ActionResult, { status: 400 });
    }
    const active = rawActive === "on";
    const existing = await prisma.vipPassProduct.findFirst({
      where: { id: productId, merchantId: conn.merchantId },
      select: { id: true, externalProductId: true },
    });
    if (!existing) {
      return data({ ok: false, errors: { form: "This VIP Pass product was not found. Reload the page." } } satisfies ActionResult, { status: 404 });
    }
    try {
      await setShopifyVipPassProductStatus(admin, existing.externalProductId, active);
      await setVipPassProductActive(conn.merchantId, existing.id, active);
      return { ok: true } satisfies ActionResult;
    } catch (error) {
      if (error instanceof Response) throw error;
      console.error(`[memberships] toggle VIP Pass ${productId} failed for ${conn.shop}:`, error);
      return data(
        { ok: false, errors: { form: shopifyScopeMessage(error, "Shopify couldn't update that VIP Pass product. Try again.") } } satisfies ActionResult,
        { status: 502 },
      );
    }
  }

  return data({ ok: false, errors: { form: "Unknown action." } } satisfies ActionResult, { status: 400 });
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const errorsOf = (result: ActionResult | undefined): FormErrors => (result && !result.ok ? result.errors : {});

export default function Memberships() {
  const d = useLoaderData<typeof loader>();
  const createFetcher = useFetcher<typeof action>();
  const toggleFetcher = useFetcher<typeof action>();

  const defaultTierId = d.tiers.length > 1 ? d.tiers[d.tiers.length - 1].id : (d.tiers[0]?.id ?? "");

  const [title, setTitle] = useState("");
  const [tierId, setTierId] = useState(defaultTierId);
  const [price, setPrice] = useState("");
  const [durationMode, setDurationMode] = useState<"days" | "lifetime">("days");
  const [durationDays, setDurationDays] = useState("365");
  const [errors, setErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (tierId === "" && defaultTierId !== "") {
      setTierId(defaultTierId);
    }
  }, [tierId, defaultTierId]);

  useEffect(() => {
    if (createFetcher.state !== "idle" || !createFetcher.data) return;
    if (createFetcher.data.ok) {
      setTitle("");
      setPrice("");
      setDurationMode("days");
      setDurationDays("365");
      setErrors({});
    } else {
      setErrors(errorsOf(createFetcher.data));
    }
  }, [createFetcher.state, createFetcher.data]);

  const toggleError = errorsOf(toggleFetcher.data).form ?? null;
  const createBusy = createFetcher.state !== "idle";
  const toggleBusy = toggleFetcher.state !== "idle";
  const togglingId = toggleFetcher.formData?.get("productId");

  const money = (amount: string, currency = d.summary.currency) => formatMoney(amount, currency);
  const needsUsageApproval = !d.plan.shopifyUsageLineItemId;
  const hasBanners = Boolean(toggleError || d.upgradeSavings || (needsUsageApproval && d.products.length > 0));

  const submitCreate = () => {
    if (createBusy) return;
    createFetcher.submit(
      {
        intent: "create",
        title,
        tierId,
        price,
        durationMode,
        ...(durationMode === "days" ? { durationDays } : {}),
      },
      { method: "post" },
    );
  };

  return (
    <s-page heading="Paid VIP Passes" inlineSize="base">
      <s-link slot="breadcrumb-actions" href="/app/tiers">
        Tiers
      </s-link>
      <s-button slot="secondary-actions" href="/app/billing">
        Plan and billing
      </s-button>

      {hasBanners ? (
        <s-stack slot="supplemental-start" gap="base">
          {toggleError ? <s-banner tone="critical">{toggleError}</s-banner> : null}
          {needsUsageApproval && d.products.length > 0 ? (
            <s-banner tone="warning" heading="Approve Paid VIP Pass usage billing">
              {`Paid VIP Passes charge ${d.plan.membershipFeePercentLabel} of net pass sales ($0 upfront). Approve usage billing on Plan and billing so pass fees bill cleanly through Shopify.`}
              <s-button slot="secondary-actions" href="/app/billing">
                Open Plan and billing
              </s-button>
            </s-banner>
          ) : null}
          {d.upgradeSavings ? (
            <s-banner tone="info" heading={`Save with ${d.upgradeSavings.recommendedPlanName}`}>
              {`Upgrading to ${d.upgradeSavings.recommendedPlanName} ($${d.upgradeSavings.monthlyPlanPriceUsd}/mo) cuts your Paid VIP Pass fee from ${formatFeeBps(d.upgradeSavings.currentFeeBps)} to ${formatFeeBps(d.upgradeSavings.recommendedFeeBps)}, saving an estimated ${money(d.upgradeSavings.estimatedNetMonthlySavings)}/mo net.`}
              <s-button slot="secondary-actions" href="/app/billing">
                Compare plans
              </s-button>
            </s-banner>
          ) : null}
        </s-stack>
      ) : null}

      <s-section heading="Overview">
        <s-stack gap="base">
          <s-grid gap="base" gridTemplateColumns="repeat(auto-fit, minmax(160px, 1fr))">
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">Active pass holders</s-text>
                <s-heading>{String(d.summary.activeHolders)}</s-heading>
              </s-stack>
            </s-box>
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">Pass sales (last 30 days)</s-text>
                <s-heading>{money(d.summary.gross30d)}</s-heading>
              </s-stack>
            </s-box>
            <s-box border="base" borderRadius="base" padding="base">
              <s-stack gap="small-300">
                <s-text color="subdued">{`RewardsPro fee (${d.plan.membershipFeePercentLabel} · ${d.plan.planName})`}</s-text>
                <s-heading>{money(d.summary.feeEstimate30d)}</s-heading>
              </s-stack>
            </s-box>
          </s-grid>
          <s-text color="subdued">
            {`On your ${d.plan.planName} plan, Paid VIP Passes cost $0 upfront with a ${d.plan.membershipFeePercentLabel} usage fee on net pass sales. `}
            <s-link href="/app/billing">Change plan</s-link>
          </s-text>
        </s-stack>
      </s-section>

      <s-section heading="VIP Pass products">
        <s-stack gap="base">
          {d.products.length === 0 ? (
            <s-text color="subdued">
              No VIP Pass products yet. Create one below so shoppers can buy instant VIP tier access at normal Shopify checkout.
            </s-text>
          ) : (
            <s-table>
              <s-table-header-row>
                <s-table-header listSlot="primary">Pass</s-table-header>
                <s-table-header listSlot="secondary">Tier</s-table-header>
                <s-table-header format="currency">Price</s-table-header>
                <s-table-header>Duration</s-table-header>
                <s-table-header format="numeric">Holders</s-table-header>
                <s-table-header>Status</s-table-header>
                <s-table-header listSlot="inline">
                  <s-text accessibilityVisibility="exclusive">Actions</s-text>
                </s-table-header>
              </s-table-header-row>
              <s-table-body>
                {d.products.map((product) => {
                  const numericId = parseShopifyProductNumericId(product.externalProductId);
                  return (
                    <s-table-row key={product.id}>
                      <s-table-cell>
                        <s-stack gap="small-300">
                          <s-text>{product.title}</s-text>
                          {numericId ? (
                            <s-link href={`shopify://admin/products/${numericId}`} target="_top">
                              Open in Shopify
                            </s-link>
                          ) : null}
                        </s-stack>
                      </s-table-cell>
                      <s-table-cell>
                        <TierChip name={product.tierName} percent={product.tierCashbackPercent} />
                      </s-table-cell>
                      <s-table-cell>{money(product.price, product.currency)}</s-table-cell>
                      <s-table-cell>
                        {product.durationDays === null ? "Lifetime" : count(product.durationDays, "day", "days")}
                      </s-table-cell>
                      <s-table-cell>{count(product.activeHolders, "holder", "holders")}</s-table-cell>
                      <s-table-cell>
                        <s-badge tone={product.active ? "success" : "neutral"}>{product.active ? "Active" : "Archived"}</s-badge>
                      </s-table-cell>
                      <s-table-cell>
                        <s-button
                          variant="tertiary"
                          loading={toggleBusy && togglingId === product.id}
                          disabled={toggleBusy}
                          onClick={() =>
                            toggleFetcher.submit(
                              { intent: "toggle", productId: product.id, active: product.active ? "off" : "on" },
                              { method: "post" },
                            )
                          }
                        >
                          {product.active ? "Archive" : "Activate"}
                        </s-button>
                      </s-table-cell>
                    </s-table-row>
                  );
                })}
              </s-table-body>
            </s-table>
          )}
          <s-paragraph color="subdued">
            {"VIP Pass purchases do not earn cashback or count toward spend-based tiers. Refunds revoke the buyer's pass and waive any pending usage fee within 24 hours."}
          </s-paragraph>
        </s-stack>
      </s-section>

      <s-section heading="Create a VIP Pass product">
        {d.tiers.length === 0 ? (
          <s-stack gap="small-200">
            <s-text color="subdued">Add at least one VIP tier before creating a Paid VIP Pass product.</s-text>
            <s-link href="/app/tiers">Go to Tiers</s-link>
          </s-stack>
        ) : (
          <s-stack gap="base">
            <s-text-field
              label="Pass name"
              name="title"
              placeholder="Annual Gold VIP Pass"
              maxLength={d.titleMax}
              value={title}
              error={errors.title}
              onInput={(event) => setTitle(event.currentTarget.value)}
            />
            <s-select
              label="Unlocks tier"
              name="tierId"
              value={tierId}
              error={errors.tierId}
              onChange={(event) => setTierId(event.currentTarget.value)}
            >
              {d.tiers.map((tier) => (
                <s-option key={tier.id} value={tier.id}>
                  {`${tier.name} (${tier.cashbackPercent}% cashback)`}
                </s-option>
              ))}
            </s-select>
            <s-money-field
              label="Price"
              name="price"
              currencyCode={d.summary.currency as HTMLElementTagNameMap["s-money-field"]["currencyCode"]}
              min={1}
              value={price}
              error={errors.price}
              details="Charged as a normal non-physical Shopify product at checkout."
              onInput={(event) => setPrice(event.currentTarget.value)}
            />
            <s-choice-list
              label="Pass duration"
              name="durationMode"
              onChange={(event) => {
                const [chosen] = event.currentTarget.values;
                if (chosen === "days" || chosen === "lifetime") setDurationMode(chosen);
              }}
            >
              <s-choice value="days" selected={durationMode === "days"}>
                Fixed length (days)
              </s-choice>
              <s-choice value="lifetime" selected={durationMode === "lifetime"}>
                Lifetime (no expiry)
              </s-choice>
            </s-choice-list>
            {durationMode === "days" ? (
              <s-number-field
                label="Duration (days)"
                name="durationDays"
                min={1}
                max={MAX_DURATION_DAYS}
                step={1}
                value={durationDays}
                error={errors.durationDays}
                details="365 days for an annual pass. Buyers return to their spend-based tier when it expires."
                onInput={(event) => setDurationDays(event.currentTarget.value)}
              />
            ) : null}
            {errors.form ? <s-text tone="critical">{errors.form}</s-text> : null}
            <s-stack direction="inline" gap="small-200">
              <s-button variant="primary" loading={createBusy} disabled={createBusy} onClick={submitCreate}>
                Create VIP Pass
              </s-button>
            </s-stack>
          </s-stack>
        )}
      </s-section>
    </s-page>
  );
}

export const headers = privatePageHeaders;

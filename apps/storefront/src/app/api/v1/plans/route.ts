import { DATA_API_PLANS, DATA_API_PLANS_VERSION, DATA_API_PLAN_IDS, HELD_NOT_SOLD } from "@/lib/data-api/plans";
import { dataApiOnSale, dataApiPlansPublished, dataApiSaleStatus, dataApiSignUps } from "@/lib/data-api/posture";
import { inspectDataApiBillingConfig } from "@/lib/data-api/billing";
import { DATA_API_RIGHTS, dataApiError } from "@/lib/data-api/http";
import { envelope } from "@/lib/data-pantry/envelope";
import { memberMethodNotAllowed } from "@/lib/prices/member-http";
import { isAccountAdmissionOpen } from "@/lib/release/production-gates";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The Cambridge TCG membership & data-API plan catalogue. Served while
 * DATA_API_PLANS_PUBLISHED=on. on_sale is true only when live checkout intake
 * is enabled (DATA_API_CHECKOUT_INTAKE=live). Posture is read on every request.
 * sign_ups is about someone who has an account; new_accounts says whether
 * anyone else can get one first, which every plan needs, Free too.
 * features leaves out what is no longer sold (HELD_NOT_SOLD);
 * /api/v1/account/usage says what a member holds. */
export async function GET(): Promise<Response> {
  if (!dataApiPlansPublished()) {
    return dataApiError("Data-API plans are not published.", 404, "NOT_PUBLISHED", { "Cache-Control": "no-store" });
  }
  const billing = inspectDataApiBillingConfig();
  const billingIntervals = billing.ok && billing.config.annualPrices !== null
    ? (["month", "year"] as const)
    : (["month"] as const);
  const body = envelope({
    data: {
      catalogue_version: DATA_API_PLANS_VERSION,
      on_sale: dataApiOnSale(),
      sale_status: dataApiSaleStatus(),
      billing_intervals: billingIntervals,
      plans: DATA_API_PLAN_IDS.map(id => {
        const plan = DATA_API_PLANS[id];
        return {
          id: plan.id,
          name: plan.name,
          summary: plan.summary,
          sign_ups: dataApiSignUps(plan.id),
          new_accounts: isAccountAdmissionOpen() ? "open" : "closed",
          price: {
            amount_pence: plan.price.amountPence,
            currency: plan.price.currency,
            interval: plan.price.interval,
            vat: plan.price.vat,
            proposed: plan.price.proposed,
          },
          annual_price: {
            amount_pence: plan.annualPrice.amountPence,
            currency: plan.annualPrice.currency,
            interval: plan.annualPrice.interval,
            vat: plan.annualPrice.vat,
            proposed: plan.annualPrice.proposed,
          },
          requests_per_minute_per_key: plan.requestsPerMinutePerKey,
          requests_per_month_per_account: plan.requestsPerMonthPerAccount,
          history_days: plan.historyDays,
          max_active_keys: plan.maxActiveKeys,
          max_batch_resolve_size: plan.maxBatchResolveSize,
          max_active_alerts: plan.maxActiveAlerts,
          features: plan.features.filter(feature => !HELD_NOT_SOLD.includes(feature)),
          permitted_use: plan.permittedUse,
        };
      }),
      terms_url: "/terms/data-api",
      data_rights: DATA_API_RIGHTS,
    },
    endpoint: "/api/v1/plans",
    sources: ["cambridgetcg.data_api_plans"],
    license: "NOASSERTION",
    freshness: 0,
  });
  return Response.json(body, { headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
export const POST = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;

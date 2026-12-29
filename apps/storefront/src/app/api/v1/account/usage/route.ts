import { DATA_API_PLANS } from "@/lib/data-api/plans";
import { authenticateDataApi, DATA_API_METERING, rateLimitHeaders } from "@/lib/data-api/http";
import { memberKeyDaysLeft } from "@/lib/datafeed/member-key-life";
import { envelope } from "@/lib/data-pantry/envelope";
import { memberJson, memberMethodNotAllowed } from "@/lib/prices/member-http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** The key's account: its plan's limits, this month's aggregate count, and the
 * day this key ends.
 * This request is metered like any other and is included in the count.
 * Like the market reads, it answers 404 NOT_PUBLISHED, uncounted, while
 * DATA_API_READS is off (authenticateDataApi). */
export async function GET(request: Request): Promise<Response> {
  const authenticated = await authenticateDataApi(request);
  if (!authenticated.ok) return authenticated.response;
  const { auth } = authenticated;
  const { entitlement } = auth;
  return memberJson(envelope({
    data: {
      plan: { id: entitlement.planId, name: DATA_API_PLANS[entitlement.planId].name, catalogueVersion: entitlement.catalogueVersion },
      limits: {
        requestsPerMinutePerKey: entitlement.requestsPerMinutePerKey,
        requestsPerMonthPerAccount: entitlement.requestsPerMonthPerAccount,
        historyDays: entitlement.historyDays,
        maxActiveKeys: entitlement.maxActiveKeys,
        maxBatchResolveSize: entitlement.maxBatchResolveSize,
        maxActiveAlerts: entitlement.maxActiveAlerts,
      },
      features: entitlement.features,
      minute: auth.minute,
      month: auth.month,
      key: { name: auth.key.name, endsOn: auth.key.endsAt.slice(0, 10), daysLeft: memberKeyDaysLeft(auth.key.endsAt, Date.now()) },
      metering: DATA_API_METERING,
    },
    endpoint: "/api/v1/account/usage",
    sources: ["cambridgetcg.data_api_usage"],
    license: "NOASSERTION", freshness: 0,
    extra_meta: { as_of_meaning: "This response's time; counts include this request." },
  }), 200, rateLimitHeaders(auth));
}
export const POST = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;

import { getMemberSessionActor } from "@/lib/prices/member-access";
import { memberHeaders, memberMethodNotAllowed } from "@/lib/prices/member-http";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { DATA_API_RIGHTS, dataApiError } from "@/lib/data-api/http";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { DataApiQueryError, parseExportQuery, readDerivedExport, serializeDerivedExport } from "@/lib/data-api/reads";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Session-only browser download of a day's Cambridge-derived market rows (CSV or NDJSON).
 * Never accepts a bearer key as a substitute, and honors DATA_API_READS, plan feature gating
 * (including Free Beta daily-export access), and the plan's history window. */
export async function GET(request: Request): Promise<Response> {
  if (!dataApiReadsPublished()) {
    return dataApiError("The data API is not published.", 404, "NOT_PUBLISHED");
  }
  try {
    const actor = await getMemberSessionActor();
    if (!actor) return dataApiError("Sign in required.", 401, "UNAUTHORIZED");
    const { entitlement } = await readAccountEntitlement(actor.userId);
    if (!entitlement.features.includes("daily-export")) {
      return dataApiError("Your plan does not include daily derived exports.", 403, "INSUFFICIENT_TIER", undefined, { feature: "daily-export" });
    }
    const params = new URL(request.url).searchParams;
    if (!params.get("date")) {
      params.set("date", new Date().toISOString().slice(0, 10));
    }
    const query = parseExportQuery(params);
    const page = await readDerivedExport(actor, entitlement, query);
    if (page.status === "not-provisioned") return dataApiError("Derived market data is not provisioned yet.", 503, "NOT_PROVISIONED");
    if (page.status === "unavailable") return dataApiError("The derived export is unavailable.", 503, "SOURCE_UNAVAILABLE");
    const headers = new Headers({
      "Content-Type": query.format === "csv" ? "text/csv; charset=utf-8" : "application/x-ndjson; charset=utf-8",
      "Content-Disposition": `attachment; filename="market-derived-${query.date}.${query.format}"`,
      "X-Data-Count": String(page.count),
      "X-Data-Total": String(page.total),
      "X-Data-Complete": String(page.complete),
      "X-Data-Plan": entitlement.planId,
    });
    if (page.nextCursor) headers.set("X-Next-Cursor", page.nextCursor);
    return new Response(serializeDerivedExport(page, DATA_API_RIGHTS, query.format), { headers: memberHeaders(headers) });
  } catch (error) {
    if (error instanceof DataApiQueryError) return dataApiError(error.message, error.status, error.code);
    return dataApiError("The derived export is unavailable.", 503, "SOURCE_UNAVAILABLE");
  }
}

export const POST = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;

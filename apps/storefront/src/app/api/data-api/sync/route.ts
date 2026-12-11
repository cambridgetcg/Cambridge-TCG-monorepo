import { auth } from "@/lib/auth";
import { syncDataApiCheckoutSession } from "@/lib/data-api/billing";
import {
  DataApiBillingHttpError,
  billingError,
  billingHttpErrorResponse,
  billingJson,
  requireBillingSameOrigin,
} from "@/lib/data-api/billing/http";
import { readBoundedUtf8Body } from "@/lib/http/read-bounded-utf8-body";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Authenticated, same-origin post-Checkout sync: verifies the caller owns
 * `sessionId` and immediately syncs its Stripe subscription into
 * `data_api_subscriptions` so /account/data reflects the new tier without
 * waiting for a manual refresh.
 */
export async function POST(request: Request): Promise<Response> {
  try {
    requireBillingSameOrigin(request);
    const mediaType = request.headers.get("content-type")?.split(";", 1)[0]?.trim().toLowerCase();
    if (mediaType !== "application/json") {
      throw new DataApiBillingHttpError("invalid_request", "Content-Type must be application/json.");
    }
    const raw = await readBoundedUtf8Body(request, 1024, "Data-API checkout sync");
    if (!raw.ok) {
      throw new DataApiBillingHttpError("invalid_request", "Could not read sync request.");
    }
    let body: unknown;
    try {
      body = JSON.parse(raw.text);
    } catch {
      throw new DataApiBillingHttpError("invalid_request", "Request body must be valid JSON.");
    }
    const obj = typeof body === "object" && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
    const keys = obj ? Object.keys(obj) : [];
    const sessionId = typeof obj?.sessionId === "string" ? obj.sessionId.trim() : "";
    if (!obj || keys.length !== 1 || keys[0] !== "sessionId" || !sessionId) {
      throw new DataApiBillingHttpError("invalid_request", 'Request body must be exactly {"sessionId":"cs_..."}.');
    }

    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return billingError("authentication_required", "Sign in to confirm your membership.", 401);
    }

    const result = await syncDataApiCheckoutSession(userId, sessionId);
    if (!result.ok) {
      return billingError(result.code, result.message, result.status);
    }
    return billingJson(result);
  } catch (error) {
    const requestError = billingHttpErrorResponse(error);
    if (requestError) return requestError;
    console.error("[data-api/sync POST] unavailable", error instanceof Error ? error.name : "UnknownError");
    return billingError("sync_unavailable", "Could not verify the subscription right now.", 503);
  }
}

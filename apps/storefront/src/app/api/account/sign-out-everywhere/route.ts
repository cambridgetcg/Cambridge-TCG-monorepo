import { endAllSessions } from "@/lib/auth/sessions";
import { getMemberSessionActor } from "@/lib/prices/member-access";
import { hasTrustedMemberOrigin, memberError, memberJson, memberMethodNotAllowed } from "@/lib/prices/member-http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Ends every sign-in of the account, this browser's too. An agent that uses a
 * person's own browser holds a sign-in and not a key, so this is what stops it. */
export async function POST(request: Request): Promise<Response> {
  try {
    const actor = await getMemberSessionActor();
    if (!actor) return memberError("You're signed out here already.", 401);
    if (!hasTrustedMemberOrigin(request)) return memberError("A same-origin request is required.", 403);
    await endAllSessions(actor.userId);
    return memberJson({ signedOut: true });
  } catch { return memberError("We couldn't sign you out just now. Please try again.", 503); }
}
export const GET = memberMethodNotAllowed;
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const DELETE = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;

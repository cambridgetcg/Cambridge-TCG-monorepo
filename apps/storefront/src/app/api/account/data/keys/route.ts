import { getMemberSessionActor } from "@/lib/prices/member-access";
import { createMemberKey, endAllMemberKeys, listMemberKeys, MemberKeyError, revokeMemberKey } from "@/lib/datafeed/member-keys";
import { MEMBER_KEY_DEFAULT_DAYS } from "@/lib/datafeed/member-key-life";
import { hasTrustedMemberOrigin, MemberBodyError, memberError, memberJson, memberMethodNotAllowed, readMemberBody } from "@/lib/prices/member-http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(): Promise<Response> {
  try {
    const actor = await getMemberSessionActor();
    if (!actor) return memberError("Sign in required.", 401);
    return memberJson({ keys: await listMemberKeys(actor.userId), historyLimit: 100 });
  } catch { return memberError("Member key management is unavailable.", 503); }
}

/** Sign-in first, then the page it came from, then the body. */
async function change(request: Request, act: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    const actor = await getMemberSessionActor();
    if (!actor) return memberError("Sign in required.", 401);
    if (!hasTrustedMemberOrigin(request)) return memberError("A same-origin request is required.", 403);
    return await act(actor.userId);
  } catch (error) {
    if (error instanceof MemberBodyError || error instanceof MemberKeyError) return memberError(error.message, error.status);
    return memberError("Member key management is unavailable.", 503);
  }
}

/** Make a key: `{ name, days }`, where days is one of MEMBER_KEY_LIFETIMES and
 * 90 when it is left out. The answer is the only time the key is shown. */
export async function POST(request: Request): Promise<Response> {
  return change(request, async (userId) => {
    const { name, days = MEMBER_KEY_DEFAULT_DAYS } = await readMemberBody(request, ["name", "days"]);
    if (typeof name !== "string") throw new MemberBodyError("name must be a string.");
    if (typeof days !== "number") throw new MemberBodyError("days must be a number.");
    return memberJson(await createMemberKey(userId, name, days), 201);
  });
}

/** End one key, `{ keyId }`, or every key that still works, `{ all: true }`. */
export async function DELETE(request: Request): Promise<Response> {
  return change(request, async (userId) => {
    const body = await readMemberBody(request, ["keyId", "all"]);
    if (body.all === true && body.keyId === undefined) {
      return memberJson({ revoked: true, ended: await endAllMemberKeys(userId) });
    }
    if (typeof body.keyId !== "string" || body.all !== undefined) throw new MemberBodyError("Send either keyId or all: true.");
    const key = await revokeMemberKey(userId, body.keyId);
    return key ? memberJson({ revoked: true, key }) : memberError("Key not found.", 404);
  });
}
export const PUT = memberMethodNotAllowed;
export const PATCH = memberMethodNotAllowed;
export const HEAD = memberMethodNotAllowed;
export const OPTIONS = memberMethodNotAllowed;

/**
 * What a call without a working member data key is told, at every door that
 * asks for one. An agent reads it, so it says what happened, what to do, and
 * what to pass on to the person who can do it.
 *
 * The reason codes are the agent door's (lib/agents/auth.ts), so a program
 * that knows one address knows the other. The words say a little more: only
 * someone who sent that exact key hears that it was ended, when, and by whom.
 */
import type { MemberKeyInUse, MemberKeyRefusal } from "@/lib/datafeed/member-keys";
import { memberKeyDate, memberKeyDaysLeft, memberKeyNoticeDays } from "@/lib/datafeed/member-key-life";
import { isAccountAdmissionOpen } from "@/lib/release/production-gates";
import { MEMBER_KEY_PAGE } from "./posture";

export type MemberKeyReasonCode =
  | "missing_credentials"
  | "malformed_credentials"
  | "unknown_or_revoked_key"
  | "key_expired";

export const MEMBER_KEY_REASON_CODES: readonly MemberKeyReasonCode[] = [
  "missing_credentials", "malformed_credentials", "unknown_or_revoked_key", "key_expired",
];

/** The moment a key ends goes with every answer to it over plain HTTP, as the
 * agent door sends X-Agent-Key-Expires. */
export const MEMBER_KEY_EXPIRES_HEADER = "X-Member-Key-Expires";

/** Apps that name themselves to servers, by the start of their User-Agent.
 * Both were tried against this code on 29 December 2026 (Claude Code 2.1.354,
 * Codex 0.179.0). An app missing here only gets a link without a name in it. */
const KNOWN_APPS: ReadonlyArray<readonly [RegExp, string]> = [
  [/^claude-code\//i, "Claude Code"],
  [/^codex[-_a-z]*\//i, "Codex"],
];

/** The app's name when we know it; null for anything else, never a guess. */
export function knownAgentName(userAgent: string | null): string | null {
  const text = userAgent?.trim() ?? "";
  return KNOWN_APPS.find(([start]) => start.test(text))?.[1] ?? null;
}

/** The page to hand to a person, with the agent's name in it when we know it. */
export function memberKeyLink(agent: string | null = null): string {
  return agent ? `${MEMBER_KEY_PAGE}?for=${encodeURIComponent(agent)}` : MEMBER_KEY_PAGE;
}

export function memberKeyRefusal(
  why: MemberKeyRefusal,
  { env = process.env, agent = null }: { env?: NodeJS.ProcessEnv; agent?: string | null } = {},
): { message: string; reasonCode: MemberKeyReasonCode } {
  const link = memberKeyLink(agent);
  const closed = isAccountAdmissionOpen(env) ? "" : " New accounts are closed for now, so this only works for someone who already has an account.";
  switch (why.reason) {
    case "missing":
      return {
        reasonCode: "missing_credentials",
        message: `This needs a member data key, and none came with the call. Ask your person to make one at ${link} and to put it in your settings, never in the chat. https://cambridgetcg.com/membership says what each plan includes.${closed}`,
      };
    case "malformed":
      return {
        reasonCode: "malformed_credentials",
        message: `What came with this call isn't a whole member data key: one is ctcg_member_ and 43 more characters. If your settings hold one, check that all of it was copied, without quotes. Agent keys (ctcg_agt_) don't work here. If you have none, ask your person to make one at ${link} and to put it in your settings, never in the chat.${closed}`,
      };
    case "unknown":
      return {
        reasonCode: "unknown_or_revoked_key",
        message: `We don't know this key. A character may have changed on the way, and trying it again won't help. Ask your person to check it, or to make a new one at ${link}.`,
      };
    case "ended": {
      const who = why.by === "owner" ? " from the account it belongs to"
        : why.by === "holder" ? " by whoever was using it, with key.end"
          : why.by === "staff" ? " by Cambridge TCG; https://cambridgetcg.com/contact answers questions about that" : "";
      return {
        reasonCode: "unknown_or_revoked_key",
        message: `This key was ended on ${memberKeyDate(why.on)}${who}. Stop using it. If you still need one, ask your person: a new one is made at ${link}.`,
      };
    }
    case "expired":
      return {
        reasonCode: "key_expired",
        message: `This key reached its end date, ${memberKeyDate(why.on)}. If you should go on, ask your person to make a new one at ${link} and to put it in your settings, never in the chat.`,
      };
  }
}

/** Said with every answer as a key's end comes near, so that its person hears
 * of it before it stops. Null while the end is further away. */
export function memberKeyEndingNotice(
  { madeAt, endsAt }: Pick<MemberKeyInUse, "madeAt" | "endsAt">, now: number, agent: string | null = null,
): string | null {
  if (Date.parse(endsAt) <= now || memberKeyDaysLeft(endsAt, now) > memberKeyNoticeDays(madeAt, endsAt)) return null;
  return `This key ends on ${memberKeyDate(endsAt)}. Tell your person: a new one is made at ${memberKeyLink(agent)}.`;
}

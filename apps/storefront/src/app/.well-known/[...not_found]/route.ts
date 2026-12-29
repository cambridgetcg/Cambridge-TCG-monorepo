/**
 * /.well-known/[...not_found] — a small JSON 404 for a discovery document this
 * site doesn't publish, naming the ones it does. Files under
 * public/.well-known are served before this is reached.
 */
import type { NextRequest } from "next/server";
import { AGENT_ACCESS_GUIDE } from "@/lib/data-api/posture";
import { notFoundAnswer } from "@/lib/nearest-doors";

const PUBLISHED = [
  "/.well-known/api-catalog",
  "/.well-known/mcp.json",
  "/.well-known/mcp-config.json",
  "/.well-known/cambridge-tcg.json",
  "/.well-known/agent.txt",
  "/.well-known/ai-plugin.json",
  "/.well-known/sophia-invitation.json",
];

export function GET(req: NextRequest): Response {
  return notFoundAnswer(req.nextUrl.pathname, {
    published_here: PUBLISHED,
    not_published: `No A2A agent card and no OAuth or OpenID metadata: this site runs no A2A agent and offers clients no OAuth sign-in. Keyed calls take a key in the Authorization header; ${AGENT_ACCESS_GUIDE} says how an agent gets one.`,
  });
}

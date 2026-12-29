import { errandDiscoveryLinkHeader } from "@/lib/siblings";
import { buildAuthGuide } from "./guide";

/** The guide for agents. The switches are read on each request, and a copy is
 * kept for five minutes at most. */
export async function GET(): Promise<Response> {
  return new Response(buildAuthGuide(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "Access-Control-Allow-Origin": "*",
      Link: errandDiscoveryLinkHeader(),
    },
  });
}

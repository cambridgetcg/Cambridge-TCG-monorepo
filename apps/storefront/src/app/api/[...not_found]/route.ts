/**
 * /api/[...not_found] — a small JSON 404 for any /api path no other route
 * claimed, so an agent's guess doesn't answer with an HTML page. /api/v1 has
 * its own catch-all beside its routes.
 */
import { NextResponse, type NextRequest } from "next/server";
import { notFoundAnswer } from "@/lib/nearest-doors";

function handler(req: NextRequest): Response {
  return notFoundAnswer(req.nextUrl.pathname);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
export const PATCH = handler;
export const HEAD = handler;

export function OPTIONS(): Response {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Max-Age": "86400",
    },
  });
}

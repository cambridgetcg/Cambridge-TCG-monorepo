import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { dataApiReadsPublished } from "@/lib/data-api/posture";
import { computeUserPortfolioRiskSummary } from "@/lib/portfolio/risk-digest";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** On-demand portfolio mover & risk digest for Collector, Pro, and Business members. */
export async function GET(): Promise<Response> {
  if (!dataApiReadsPublished()) {
    return NextResponse.json(
      { error: "Derived market reads are not published yet.", code: "NOT_PUBLISHED" },
      { status: 404, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json(
      { error: "Sign in to view your portfolio mover and risk digest.", code: "UNAUTHORIZED" },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const { entitlement } = await readAccountEntitlement(userId);
  if (!entitlement.features.includes("portfolio-risk-digest")) {
    return NextResponse.json(
      {
        error: "Weekly and on-demand portfolio mover & risk digests require Collector, Pro, or Business.",
        code: "INSUFFICIENT_TIER",
        feature: "portfolio-risk-digest",
        upgradeUrl: "/membership",
      },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  const summary = await computeUserPortfolioRiskSummary(userId, entitlement);
  return NextResponse.json(
    { data: summary },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

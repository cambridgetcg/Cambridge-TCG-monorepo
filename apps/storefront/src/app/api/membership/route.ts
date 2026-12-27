import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getMemberProfile, getAllTiers } from "@/lib/membership/db";

// GET — member profile with tier, points, perks, progress
export async function GET(request: Request) {
  const url = new URL(request.url);

  // Public: list tiers
  if (url.searchParams.get("tiers") === "true") {
    const tiers = await getAllTiers();
    return NextResponse.json({
      retired_at: "2026-07-21",
      note: "These tiers ended on 21 July 2026 and cannot be bought. The current plans are at /api/v1/plans.",
      tiers,
    });
  }

  // Authenticated: full member profile.
  // Anonymous: return null profile (200) instead of 401. Every page that
  // displays credit/points/tier already handles `d?.profile == null`
  // (see /checkout, /rewards/*, /account/membership). The previous 401
  // logged a noisy error in the browser console on every anonymous
  // checkout / rewards page load.
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ profile: null });
  }

  const profile = await getMemberProfile(session.user.id);
  return NextResponse.json({ profile });
}

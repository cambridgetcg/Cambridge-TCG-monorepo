import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { readAccountEntitlement } from "@/lib/data-api/entitlements";
import { countActiveAlerts, createAlert, hasAlert, listAlerts } from "@/lib/portfolio/alerts";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const [alerts, account] = await Promise.all([
    listAlerts(session.user.id),
    readAccountEntitlement(session.user.id),
  ]);
  return NextResponse.json({
    alerts,
    plan: account.entitlement.planId,
    maxActiveAlerts: account.entitlement.maxActiveAlerts,
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const body = (await request.json().catch(() => ({}))) as {
    sku?: string;
    direction?: string;
    thresholdGbp?: number;
    cardName?: string;
    cardNumber?: string;
    imageUrl?: string;
    note?: string;
  };
  if (!body.sku || typeof body.sku !== "string") {
    return NextResponse.json({ error: "sku required." }, { status: 400 });
  }
  if (body.direction !== "above" && body.direction !== "below") {
    return NextResponse.json({ error: "direction must be 'above' or 'below'." }, { status: 400 });
  }
  if (typeof body.thresholdGbp !== "number" || body.thresholdGbp < 0 || !Number.isFinite(body.thresholdGbp)) {
    return NextResponse.json({ error: "thresholdGbp must be a non-negative number." }, { status: 400 });
  }

  const { entitlement } = await readAccountEntitlement(session.user.id);
  if (entitlement.maxActiveAlerts !== null) {
    const alreadyExists = await hasAlert(session.user.id, body.sku, body.direction);
    if (!alreadyExists) {
      const activeCount = await countActiveAlerts(session.user.id);
      if (activeCount >= entitlement.maxActiveAlerts) {
        return NextResponse.json(
          {
            code: "ALERT_LIMIT_REACHED",
            error: `Free accounts can hold up to ${entitlement.maxActiveAlerts} active price alerts. Upgrade to Collector for unlimited alerts.`,
            limit: entitlement.maxActiveAlerts,
            plan: entitlement.planId,
            upgradeUrl: "/membership",
          },
          { status: 403 },
        );
      }
    }
  }

  const alert = await createAlert({
    userId: session.user.id,
    sku: body.sku,
    direction: body.direction,
    thresholdGbp: body.thresholdGbp,
    cardName: body.cardName ?? null,
    cardNumber: body.cardNumber ?? null,
    imageUrl: body.imageUrl ?? null,
    note: body.note?.slice(0, 500) ?? null,
  });
  return NextResponse.json({ alert });
}

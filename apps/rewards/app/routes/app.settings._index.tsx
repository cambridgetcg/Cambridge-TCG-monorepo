import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs } from "react-router";
import { data, useFetcher, useLoaderData } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";

import { requireMerchant } from "~/admin/require-merchant.server";
import { getMerchantPlanSummary } from "~/lib/billing.server";
import { setNotifyBuyers } from "~/lib/merchant.server";

/**
 * Settings (spec 4.7), one short page: the cashback email switch (Shopify
 * sends the email, through the credit's `notify`), the way to the customer
 * data requests, and help: the live rewardspro.io/help/ page (describing
 * this rebuilt app, Ruling 72) and email. The widget's look lives in the
 * theme block's own settings, not here.
 */

const CONTACT_EMAIL = "contact@rewardspro.io";
const HELP_URL = "https://rewardspro.io/help/";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { conn } = await requireMerchant(request);
  const plan = await getMerchantPlanSummary(conn.merchantId);
  return {
    notifyBuyers: conn.notifyBuyers,
    planName: plan.planName,
    membershipFeePercentLabel: plan.membershipFeePercentLabel,
  };
};

type ActionResult = { ok: true } | { ok: false; error: string };

export const action = async ({ request }: ActionFunctionArgs) => {
  const { conn } = await requireMerchant(request);
  const form = await request.formData();

  const notify = form.get("notify");
  // Only on or off: a malformed post never turns the emails off (A23-F3)
  if (form.get("intent") === "notify" && (notify === "on" || notify === "off")) {
    await setNotifyBuyers(conn.merchantId, notify === "on");
    return { ok: true } satisfies ActionResult;
  }
  return data({ ok: false, error: "Unknown action." } satisfies ActionResult, { status: 400 });
};

export default function Settings() {
  const d = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const pending = fetcher.formData?.get("intent") === "notify" ? fetcher.formData.get("notify") === "on" : null;
  const notify = pending ?? d.notifyBuyers;
  // One change at a time, so the last one made is the one kept (CONCURRENCY-2)
  const busy = fetcher.state !== "idle";

  return (
    <s-page heading="Settings" inlineSize="base">
      <s-section heading="Cashback emails">
        <s-switch
          label="Email buyers when they earn store credit"
          details="Shopify sends this email itself. RewardsPro sends no email."
          checked={notify}
          disabled={busy}
          onChange={(event) => {
            if (!busy) fetcher.submit({ intent: "notify", notify: event.currentTarget.checked ? "on" : "off" }, { method: "post" });
          }}
        />
        {fetcher.data && !fetcher.data.ok ? <s-text tone="critical">{fetcher.data.error}</s-text> : null}
      </s-section>

      <s-section heading="Plan and billing">
        <s-stack gap="small-200">
          <s-text>{`${d.planName} plan · ${d.membershipFeePercentLabel} Paid VIP Pass fee`}</s-text>
          <s-link href="/app/billing">Manage plan and billing</s-link>
          <s-link href="/app/memberships">Paid VIP Passes</s-link>
        </s-stack>
      </s-section>

      <s-section heading="Privacy">
        <s-link href="/app/settings/privacy">Customer data requests</s-link>
      </s-section>

      <s-section heading="Help">
        <s-stack gap="small-200">
          <s-link href={HELP_URL} target="_blank">
            Help page
          </s-link>
          <s-text>
            Email us at <s-link href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</s-link>
          </s-text>
        </s-stack>
      </s-section>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};

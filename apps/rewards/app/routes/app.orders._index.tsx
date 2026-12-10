import type { LoaderFunctionArgs } from "react-router";
import { useLoaderData, useNavigate, useNavigation } from "react-router";

import { formatMoney } from "~/admin/format";
import { privatePageHeaders } from "~/admin/headers";
import { requireMerchant } from "~/admin/require-merchant.server";
import { TierChip } from "~/admin/TierChip";
import { ERASED_BUYER, STATUS_TONE } from "~/admin/words";
import { orderRows } from "~/lib/stats.server";
import { customerNames } from "~/shopify/names.server";

/**
 * Orders (spec 4.6): the store's recorded orders, 50 to a page, newest
 * first: order, buyer (named live, never stored), the tier and rate its
 * cashback earned at, total, cashback, and status (Issued, Waiting, Taken
 * back, Needs a look, No cashback). `?look=1` keeps the orders with a payout
 * that needs a look, chosen with the one Show control, which carries their
 * count (DESIGN-12; Home's banner links there); the order panel holds the
 * answers. The table shows it is loading while the next page loads.
 */

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, conn } = await requireMerchant(request);
  const url = new URL(request.url);
  const asked = Number(url.searchParams.get("page"));
  const page = Number.isSafeInteger(asked) && asked >= 1 ? asked : 1;
  const needsLookOnly = url.searchParams.get("look") === "1";
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 64);

  const listing = await orderRows(conn, { page, needsLook: needsLookOnly, query });
  const names = await customerNames(
    admin,
    listing.rows.flatMap((row) => (row.externalCustomerId === null ? [] : [row.externalCustomerId])),
  );

  return {
    page,
    query,
    needsLookOnly,
    needsLook: listing.needsLook,
    hasNext: listing.hasNext,
    hasPrevious: page > 1,
    rows: listing.rows.map((row) => ({
      id: row.id,
      name: row.name,
      buyer: row.externalCustomerId === null ? ERASED_BUYER : names.get(row.externalCustomerId)!,
      customerId: row.customerId,
      tierName: row.cashback?.tierName ?? null,
      ratePercent: row.cashback?.ratePercent?.toFixed() ?? null,
      total: formatMoney(row.totalAmount, row.currency),
      cashback: row.cashback ? formatMoney(row.cashback.amount, row.cashback.currency) : null,
      status: row.status.label,
      tone: STATUS_TONE[row.status.key],
      detail: row.status.detail,
    })),
  };
};

/** The page's URL with `changes` applied; changing search or filter starts again at page 1. */
function hrefWith(
  current: { query: string; needsLookOnly: boolean; page: number },
  changes: Partial<{ query: string; needsLookOnly: boolean; page: number }>,
) {
  const next = { ...current, page: 1, ...changes };
  const params = new URLSearchParams();
  if (next.query) params.set("q", next.query);
  if (next.needsLookOnly) params.set("look", "1");
  if (next.page > 1) params.set("page", String(next.page));
  const search = params.toString();
  return search ? `?${search}` : "?";
}

export default function Orders() {
  const d = useLoaderData<typeof loader>();
  const navigate = useNavigate();
  const loading = useNavigation().state === "loading";
  const current = { query: d.query, needsLookOnly: d.needsLookOnly, page: d.page };

  const empty = d.query
    ? "No orders match."
    : d.needsLookOnly
      ? "No orders need a look."
      : d.page > 1
        ? "No orders on this page."
        : "No orders yet. They appear here after a buyer's first paid order.";

  return (
    <s-page heading="Orders" inlineSize="base">
      <s-section padding="none">
        <s-table
          paginate
          loading={loading}
          hasPreviousPage={d.hasPrevious}
          hasNextPage={d.hasNext}
          onPreviousPage={() => navigate(hrefWith(current, { page: d.page - 1 }))}
          onNextPage={() => navigate(hrefWith(current, { page: d.page + 1 }))}
        >
          <s-grid slot="filters" gap="small-200" gridTemplateColumns="1fr auto">
            <s-search-field
              label="Search orders"
              labelAccessibilityVisibility="exclusive"
              placeholder="Search by order number"
              value={d.query}
              onChange={(event) => navigate(hrefWith(current, { query: event.currentTarget.value.trim() }))}
            />
            <s-select
              label="Show"
              labelAccessibilityVisibility="exclusive"
              value={d.needsLookOnly ? "look" : ""}
              onChange={(event) => navigate(hrefWith(current, { needsLookOnly: event.currentTarget.value === "look" }))}
            >
              <s-option value="">All orders</s-option>
              {/* A count only when there is one (M3d-F5) */}
              <s-option value="look">{d.needsLook > 0 ? `Needs a look (${d.needsLook})` : "Needs a look"}</s-option>
            </s-select>
          </s-grid>
          <s-table-header-row>
            <s-table-header listSlot="primary">Order</s-table-header>
            <s-table-header listSlot="secondary">Buyer</s-table-header>
            <s-table-header>Tier</s-table-header>
            <s-table-header format="currency">Total</s-table-header>
            <s-table-header listSlot="labeled" format="currency">
              Cashback
            </s-table-header>
            <s-table-header listSlot="inline">Status</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {d.rows.map((row) => (
              <s-table-row key={row.id} clickDelegate={`order-${row.id}`}>
                <s-table-cell>
                  <s-link id={`order-${row.id}`} href={`/app/orders/${row.id}`}>
                    {row.name}
                  </s-link>
                </s-table-cell>
                <s-table-cell>{row.buyer}</s-table-cell>
                <s-table-cell>{row.tierName && row.ratePercent ? <TierChip name={row.tierName} percent={row.ratePercent} /> : null}</s-table-cell>
                <s-table-cell>{row.total}</s-table-cell>
                <s-table-cell>{row.cashback ?? "None"}</s-table-cell>
                <s-table-cell>
                  <s-stack gap="small-300">
                    <s-badge tone={row.tone}>{row.status}</s-badge>
                    {row.detail ? <s-text color="subdued">{row.detail}</s-text> : null}
                  </s-stack>
                </s-table-cell>
              </s-table-row>
            ))}
          </s-table-body>
        </s-table>
      </s-section>
      {d.rows.length === 0 ? (
        <s-section>
          <s-text color="subdued">{empty}</s-text>
        </s-section>
      ) : null}
    </s-page>
  );
}

export const headers = privatePageHeaders;

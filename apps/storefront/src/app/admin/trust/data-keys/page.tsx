/**
 * Data keys: the keys people make for their agents (member_data_keys), for
 * staff. Somebody writes that a key got out, or asks what became of theirs:
 * find it by its owner's email or its first characters, and end it if it still
 * works (_actions.ts).
 *
 * We don't hold a key, only its hash, and this page doesn't read that. What it
 * shows of a key is what its owner sees at /account/data.
 *
 * It brings the admin ground and bar, as the feedback page does: the admin
 * colours don't follow the site's themes.
 */

import Link from "next/link";
import { AdminTopBar } from "@/components/admin/AdminShell";
import { sfQuery } from "@/lib/admin/db";
import {
  Audience,
  DataTable,
  PageHeader,
  Pagination,
  Provenance,
  SearchForm,
  StatusBadge,
  audienceMetadata,
} from "@/lib/admin/ui";
import { requireAdminPage } from "@/lib/auth/realms";
import { memberKeyDate } from "@/lib/datafeed/member-key-life";
import { CutPastedKey, EndKey } from "./_components";
import { searchFor } from "./_search";

export const metadata = {
  title: "Data keys",
  other: audienceMetadata("operator", ["trust", "data-keys"]),
};

const PAGE = "/admin/trust/data-keys";
const PAGE_SIZE = 50;

interface KeyRow {
  id: string;
  name: string;
  key_prefix: string;
  owner_id: string;
  owner_email: string;
  /** Days are UTC, YYYY-MM-DD. */
  made_on: string;
  ends_on: string;
  last_used_on: string | null;
  ended_on: string | null;
  ended_by: "owner" | "holder" | "staff" | null;
  works: boolean;
}

/** strpos and starts_with, not LIKE: every key starts ctcg_member_, and an
 * underscore in LIKE matches anything. */
const FOUND = `FROM member_data_keys k JOIN users u ON u.id = k.user_id
   WHERE $1 = '' OR strpos(lower(u.email), lower($1)) > 0 OR starts_with(k.key_prefix, $1)`;

const ENDED_BY = { owner: "by its owner", holder: "by whoever held it", staff: "by staff" };

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireAdminPage();
  const sp = await searchParams;
  const q = searchFor(sp.q ?? "");

  const counted = await sfQuery<{ count: number }>(`SELECT count(*)::int AS count ${FOUND}`, [q]);
  const total = counted.rows[0]?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(totalPages, Math.max(1, parseInt(sp.page ?? "1", 10) || 1));
  const { rows } = await sfQuery<KeyRow>(
    `SELECT k.id::text AS id, k.name, k.key_prefix, k.user_id::text AS owner_id, u.email AS owner_email,
            to_char(k.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS made_on,
            to_char(k.expires_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS ends_on,
            to_char(k.last_used_on, 'YYYY-MM-DD') AS last_used_on,
            to_char(k.revoked_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS ended_on,
            k.ended_by, (k.revoked_at IS NULL AND k.expires_at > NOW()) AS works
       ${FOUND}
      ORDER BY k.created_at DESC, k.id DESC
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    [q],
  );

  return (
    <main className="min-h-screen bg-neutral-950 text-white">
      <Audience kind="operator" contexts={["trust", "data-keys"]} />
      <AdminTopBar sticky={false} />
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <PageHeader
          title="Data keys"
          provenance={<Provenance kind="live" />}
          description="The keys people make for their agents, newest first. Ending one sends no mail: its owner sees it among their keys, and whoever uses it is told that we ended it. Days are in UTC."
        />

        <CutPastedKey>
          <SearchForm
            action={PAGE}
            value={q}
            placeholder="owner's email, or a key's first characters…"
            clearHref={PAGE}
          />
        </CutPastedKey>

        <DataTable
          columns={[
            {
              key: "key",
              label: "Key",
              render: (r: KeyRow) => (
                <div className="max-w-xs wrap-anywhere">
                  <div className="font-semibold text-white">{r.name}</div>
                  <div className="text-[11px] text-purple-400 font-mono whitespace-nowrap">{r.key_prefix}…</div>
                </div>
              ),
            },
            {
              // Right after the key: a phone shows this much without scrolling sideways.
              key: "state",
              label: "State",
              render: (r: KeyRow) => (
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:items-center">
                  <State row={r} />
                  {r.works && <EndKey id={r.id} ownerId={r.owner_id} name={r.name} startsWith={r.key_prefix} />}
                </div>
              ),
            },
            {
              key: "owner",
              label: "Owner",
              render: (r: KeyRow) => (
                <Link href={`/admin/catalog/users/${r.owner_id}`} className="text-xs text-neutral-200 underline underline-offset-2 wrap-anywhere">
                  {r.owner_email}
                </Link>
              ),
            },
            { key: "made", label: "Made", render: (r: KeyRow) => <Day of={r.made_on} /> },
            { key: "ends", label: "Ends", render: (r: KeyRow) => <Day of={r.ends_on} /> },
            { key: "used", label: "Last used", render: (r: KeyRow) => <Day of={r.last_used_on} /> },
          ]}
          rows={rows}
          rowKey={(r) => r.id}
          minWidth={900}
          empty={q ? "No key has that owner or those first characters." : "Nobody has made a key yet."}
        />

        <Pagination
          page={page}
          totalPages={totalPages}
          totalRows={total}
          pageSize={PAGE_SIZE}
          href={(p) => `${PAGE}?${new URLSearchParams({ ...(q && { q }), page: String(p) })}`}
        />
      </div>
    </main>
  );
}

function Day({ of }: { of: string | null }) {
  return <span className="text-xs text-neutral-400 whitespace-nowrap">{of ? memberKeyDate(of) : "no record"}</span>;
}

function State({ row }: { row: KeyRow }) {
  if (row.works) return <StatusBadge status="works" palette={{ works: "emerald" }} />;
  if (!row.ended_on) return <StatusBadge status="reached its end date" />;
  return (
    <div>
      <StatusBadge status="ended" palette={{ ended: "neutral" }} />
      <div className="text-[11px] text-neutral-400 mt-1">
        {row.ended_by && `${ENDED_BY[row.ended_by]}, `}{memberKeyDate(row.ended_on)}
      </div>
    </div>
  );
}

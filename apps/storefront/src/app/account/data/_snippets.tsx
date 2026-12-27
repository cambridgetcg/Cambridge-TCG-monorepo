"use client";

import { useState } from "react";
import { Button } from "@/lib/ui";

export interface MemberDataSnippetsProps {
  dataOperationPath: string;
  dataMcpPath: string;
  dataMcpVersion: string;
  standardMcpVersion?: string;
  derivedReadsPublished?: boolean;
  pausedNotice?: string | null;
}

type SnippetTabId = "operations" | "mcp-client" | "mcp" | "derived" | "feed";

interface SnippetTab {
  id: SnippetTabId;
  label: string;
  subtitle: string;
  code: string;
  note: string;
}

export function buildTabs({
  dataOperationPath,
  dataMcpPath,
  dataMcpVersion,
  standardMcpVersion = "2025-11-25",
  derivedReadsPublished = false,
  pausedNotice,
}: MemberDataSnippetsProps): readonly SnippetTab[] {
  const pauseNote = pausedNotice
    ? ` While member price API access is paused, raw price reads return HTTP 503 with Retry-After: 86400.`
    : "";
  const mcpTool = derivedReadsPublished
    ? { name: "market.indices", args: '{"game":"one-piece","scope":"sets","limit":25}' }
    : { name: "observations.read", args: '{"game":"one-piece","limit":10}' };

  const tabs: SnippetTab[] = [
    {
      id: "operations",
      label: "Data Operations",
      subtitle: `POST ${dataOperationPath} · shared HTTP contract`,
      code: derivedReadsPublished
        ? `curl https://cambridgetcg.com${dataOperationPath} \\
  -H 'Content-Type: application/json' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" \\
  -d '{"operation":"market.indices","arguments":{"game":"one-piece","scope":"sets","limit":25}}'`
        : `curl https://cambridgetcg.com${dataOperationPath} \\
  -H 'Content-Type: application/json' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" \\
  -d '{"operation":"observations.read","arguments":{"game":"one-piece","limit":10}}'`,
      note: derivedReadsPublished
        ? `Derived market operations (market.indices, market.premiums, market.radar, market.reference, market.reference.history, account.usage) and observations.* require a member price-read key. identity.resolve and datasets.list are public.${pauseNote}`
        : `observations.read and observations.explain require a member price-read key. identity.resolve and datasets.list are public and need no Authorization header.${pauseNote}`,
    },
    {
      id: "mcp-client",
      label: "Claude / Cursor / Codex (MCP)",
      subtitle: `POST ${dataMcpPath} · Standard MCP Streamable HTTP (${standardMcpVersion})`,
      code: JSON.stringify(
        {
          mcpServers: {
            "cambridge-tcg-data": {
              type: "http",
              url: `https://cambridgetcg.com${dataMcpPath}`,
              headers: {
                Authorization: "Bearer ${CTCG_MEMBER_TOKEN}",
              },
            },
          },
        },
        null,
        2,
      ),
      note: `Paste into Claude Desktop, Cursor, or Codex MCP config with CTCG_MEMBER_TOKEN exported in your local environment. Supports standard Streamable HTTP (${standardMcpVersion}, 2025-06-18, 2024-11-05) with initialize, tools/list, and tools/call — no stdio bridge required.`,
    },
    {
      id: "mcp",
      label: `Data MCP (${dataMcpVersion})`,
      subtitle: `POST ${dataMcpPath} · stateless JSON response profile`,
      code: `curl https://cambridgetcg.com${dataMcpPath} \\
  -H 'Content-Type: application/json' \\
  -H 'Accept: application/json, text/event-stream' \\
  -H 'MCP-Protocol-Version: ${dataMcpVersion}' \\
  -H 'Mcp-Method: tools/call' \\
  -H 'Mcp-Name: ${mcpTool.name}' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"${mcpTool.name}","arguments":${mcpTool.args},"_meta":{"io.modelcontextprotocol/protocolVersion":"${dataMcpVersion}","io.modelcontextprotocol/clientCapabilities":{}}}}'`,
      note: `Mirrored MCP headers must match params._meta and the JSON-RPC body. Agent keys from /account/agents are rejected here.${pauseNote}`,
    },
  ];

  if (derivedReadsPublished) {
    tabs.push({
      id: "derived",
      label: "Derived REST & CSV",
      subtitle: "GET /api/v1/market/* · set & game indices, daily CSV",
      code: `# Set index movers (latest per set with 7d/30d/90d % changes)
curl 'https://cambridgetcg.com/api/v1/market/indices?game=one-piece&scope=sets' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN"

# Daily derived snapshot as CSV (included on Collector, Pro & Business)
curl 'https://cambridgetcg.com/api/v1/market/export?date=2026-12-08&format=csv' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" -o cambridge-derived-2026-12-08.csv`,
      note: "Derived REST routes serve Cambridge-computed GBP benchmarks and indices, and past cross-market ratios with their dates (ctcg.market-derived/v1). Never includes raw provider prices; not CC0 and not licensed for AI training.",
    });
  }

  tabs.push({
    id: "feed",
    label: "Member Feed",
    subtitle: "GET /api/v1/member-prices · paginated JSON feed",
    code: `curl 'https://cambridgetcg.com/api/v1/member-prices?game=one-piece&limit=100' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN"`,
    note: `Repeat with the same filters and data.nextCursor until data.complete is true. Each response is one bounded page fixed to a committed import watermark.${pauseNote}`,
  });

  return tabs;
}

export function MemberDataSnippets(props: MemberDataSnippetsProps) {
  const tabs = buildTabs(props);
  const [activeId, setActiveId] = useState<SnippetTabId>("operations");
  const [copiedId, setCopiedId] = useState<SnippetTabId | null>(null);
  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  async function copyActive() {
    try {
      await navigator.clipboard.writeText(activeTab.code);
      setCopiedId(activeTab.id);
      setTimeout(() => setCopiedId((prev) => (prev === activeTab.id ? null : prev)), 2500);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="Member data key integration examples"
        className="flex flex-wrap gap-2 border-b border-border-subtle pb-3"
      >
        {tabs.map((tab) => {
          const selected = tab.id === activeTab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`member-snippet-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`member-snippet-panel-${tab.id}`}
              onClick={() => setActiveId(tab.id)}
              className={`min-h-10 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selected
                  ? "border-ink bg-ink text-page"
                  : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`member-snippet-panel-${activeTab.id}`}
        aria-labelledby={`member-snippet-tab-${activeTab.id}`}
        className="space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-xs text-ink-muted">{activeTab.subtitle}</p>
          <Button type="button" variant="ghost" size="sm" onClick={copyActive}>
            {copiedId === activeTab.id ? "Copied snippet" : "Copy snippet"}
          </Button>
        </div>
        <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-surface-subtle p-4 text-xs leading-6 text-ink">
          <code>{activeTab.code}</code>
        </pre>
        <p className="text-xs leading-5 text-ink-muted">{activeTab.note}</p>
        <p role="status" aria-live="polite" className="sr-only">
          {copiedId === activeTab.id ? `Copied ${activeTab.label} snippet to clipboard.` : ""}
        </p>
      </div>
    </div>
  );
}

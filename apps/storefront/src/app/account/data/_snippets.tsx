"use client";

import { useState } from "react";
import { Button } from "@/lib/ui";

export interface MemberDataSnippetsProps {
  dataOperationPath: string;
  dataMcpPath: string;
  dataMcpVersion: string;
  pausedNotice?: string | null;
}

type SnippetTabId = "operations" | "mcp" | "feed";

interface SnippetTab {
  id: SnippetTabId;
  label: string;
  subtitle: string;
  code: string;
  note: string;
}

function buildTabs({
  dataOperationPath,
  dataMcpPath,
  dataMcpVersion,
  pausedNotice,
}: MemberDataSnippetsProps): readonly SnippetTab[] {
  const pauseNote = pausedNotice
    ? ` While member price API access is paused, price reads return HTTP 503 with Retry-After: 86400.`
    : "";

  return [
    {
      id: "operations",
      label: "Data Operations",
      subtitle: `POST ${dataOperationPath} · shared HTTP contract`,
      code: `curl https://cambridgetcg.com${dataOperationPath} \\
  -H 'Content-Type: application/json' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" \\
  -d '{"operation":"observations.read","arguments":{"game":"one-piece","limit":10}}'`,
      note: `observations.read and observations.explain require a member price-read key. identity.resolve and datasets.list are public and need no Authorization header.${pauseNote}`,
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
  -H 'Mcp-Name: observations.read' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"observations.read","arguments":{"game":"one-piece","limit":10},"_meta":{"io.modelcontextprotocol/protocolVersion":"${dataMcpVersion}","io.modelcontextprotocol/clientCapabilities":{}}}}'`,
      note: `Mirrored MCP headers must match params._meta and the JSON-RPC body. Agent keys from /account/agents are rejected here.${pauseNote}`,
    },
    {
      id: "feed",
      label: "Member Feed",
      subtitle: "GET /api/v1/member-prices · paginated JSON feed",
      code: `curl 'https://cambridgetcg.com/api/v1/member-prices?game=one-piece&limit=100' \\
  -H "Authorization: Bearer $CTCG_MEMBER_TOKEN"`,
      note: `Repeat with the same filters and data.nextCursor until data.complete is true. Each response is one bounded page fixed to a committed import watermark.${pauseNote}`,
    },
  ];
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

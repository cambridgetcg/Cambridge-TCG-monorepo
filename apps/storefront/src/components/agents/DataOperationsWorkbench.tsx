"use client";

import * as React from "react";
import Link from "next/link";
import type { DataOperationDefinition } from "@/lib/datafeed/data-operation-contracts";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_STANDARD_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";
import { CopyCodeBlock } from "./CopyCodeBlock";
import {
  formatCurlHttpSnippet,
  formatFetchSnippet,
  formatMcpCurlSnippet,
  formatPythonSnippet,
  formatStandardMcpClientConfig,
  formatStandardMcpCurlSnippet,
  type McpSnippetMethod,
  type SnippetTransport,
} from "./snippet-builders";

interface DataOperationsWorkbenchProps {
  operations: readonly (DataOperationDefinition & { title?: string })[];
}

interface PresetOption {
  id: string;
  label: string;
  note: string;
  args: Record<string, unknown>;
}

const EMPTY_PRESETS: readonly PresetOption[] = [];

const OPERATION_LABELS: Record<string, string> = {
  "datasets.list": "Find datasets",
  "identity.resolve": "Resolve a card",
  "market.indices": "Set & game indices",
  "market.premiums": "Cross-market spreads",
  "market.radar": "Last spreads, ranked",
  "market.reference": "SKU reference prices",
  "market.reference.history": "SKU price history",
  "account.usage": "Plan & monthly usage",
  "observations.read": "Read prices",
  "observations.explain": "Explain a price",
};

const OPERATION_PRESETS: Record<string, readonly PresetOption[]> = {
  "datasets.list": [
    {
      id: "all",
      label: "All datasets",
      note: "Returns authored availability, access tier, license and distributions.",
      args: {},
    },
    {
      id: "member-native-prices",
      label: "Member price dataset",
      note: "Filter to the member native price observations dataset entry.",
      args: { id: "member-native-prices" },
    },
    {
      id: "sources-registry",
      label: "Data source registry",
      note: "Public source registry entry with license tiers and rights metadata.",
      args: { id: "sources-registry" },
    },
    {
      id: "unknown-id",
      label: "Unknown dataset id",
      note: "Shows honest availability: absent when an id does not exist.",
      args: { id: "does-not-exist" },
    },
  ],
  "identity.resolve": [
    {
      id: "op-luffy-en",
      label: "OP01-001 (EN SKU)",
      note: "Valid One Piece SKU syntax checked against the local mirror.",
      args: { sku: "op-op01-001-en" },
    },
    {
      id: "op-zoro-en",
      label: "OP01-025 (Zoro EN)",
      note: "Roronoa Zoro · Romance Dawn syntax and mirror check.",
      args: { sku: "op-op01-025-en" },
    },
    {
      id: "invalid-sku",
      label: "Malformed SKU",
      note: "Shows explicit mappingStatus: invalid without guessing a card.",
      args: { sku: "not-a-valid-sku" },
    },
    {
      id: "provider-lookup",
      label: "Cardmarket product ID",
      note: "Provider-ID lookup; unreviewed products return unmapped.",
      args: { source: "cardmarket", sourceProductId: "686968" },
    },
  ],
  "observations.read": [
    {
      id: "one-piece-current",
      label: "One Piece (permitted API sources)",
      note: "Bounded native-currency observations; returns unavailable when API export is paused.",
      args: { game: "one-piece", limit: 10 },
    },
    {
      id: "one-piece-history",
      label: "One Piece · history page",
      note: "Historical rows preserve source timestamps; freshness reflects >24h age.",
      args: { game: "one-piece", mode: "history", limit: 10 },
    },
    {
      id: "cardmarket-pause-check",
      label: "Cardmarket (paused export status)",
      note: "Cardmarket API export has been paused since 2026-11-24; returns explicit unavailable status rather than empty 200.",
      args: { source: "cardmarket", game: "one-piece", limit: 10 },
    },
  ],
  "observations.explain": [
    {
      id: "explain-1",
      label: "Observation #1",
      note: "Inspect source, mapping scope, timestamps and price-meaning explanations for eligible API records.",
      args: { id: "1" },
    },
  ],
  "market.indices": [
    {
      id: "op-sets",
      label: "One Piece · all set movers",
      note: "Latest servable index point per set with 7/30/90-day % changes across Cardmarket and TCGplayer, and CardRush's last ones.",
      args: { game: "one-piece", scope: "sets", limit: 25 },
    },
    {
      id: "op-game",
      label: "One Piece · game index",
      note: "Game-level GBP chain-linked index points clipped to your plan history window.",
      args: { game: "one-piece", limit: 15 },
    },
    {
      id: "pk-sets",
      label: "Pokémon · all set movers",
      note: "Latest servable Pokémon set indices across permitted markets.",
      args: { game: "pokemon", scope: "sets", limit: 25 },
    },
  ],
  "market.premiums": [
    {
      id: "op-spreads",
      label: "One Piece · last US / JP spreads",
      note: "The last GBP median/p25/p75 ratios across sets with ≥10 matched cards, each with its date.",
      args: { game: "one-piece", limit: 25 },
    },
    {
      id: "op01-spread",
      label: "OP01 cross-market spread",
      note: "Filter cross-market ratios to Romance Dawn (op01).",
      args: { game: "one-piece", set: "op01", limit: 10 },
    },
  ],
  "market.radar": [
    {
      id: "op-widest",
      label: "One Piece · widest spreads",
      note: "Ranks sets by the last US/JP spread made, widest first, each with its date. Pro and Business plans can call it.",
      args: { game: "one-piece", sort: "spread", limit: 15 },
    },
  ],
  "market.reference": [
    {
      id: "sku-batch",
      label: "Batch by SKUs (up to plan cap)",
      note: "Latest Cambridge-derived GBP reference price per SKU (15 Free / 100 Collector / up to 250 Pro & Business per call). No new ones are made after about 3 January 2027; the answer may be empty.",
      args: { skus: ["op-op01-001-en", "op-op01-025-en"] },
    },
    {
      id: "set-page",
      label: "Set page (OP01)",
      note: "Paginated derived GBP references for a whole set. No new ones are made after about 3 January 2027; the answer may be empty.",
      args: { game: "one-piece", set: "op01", limit: 25 },
    },
  ],
  "market.reference.history": [
    {
      id: "op01-001-history",
      label: "OP01-001 history",
      note: "Past derived GBP references, clipped to your plan window (30 days Free; full on Collector, Pro & Business). No new ones are made after about 3 January 2027; the answer may be empty.",
      args: { sku: "op-op01-001-en", limit: 30 },
    },
  ],
  "account.usage": [
    {
      id: "current-plan",
      label: "Inspect plan & quota",
      note: "Returns your plan tier, monthly usage, per-minute limit, history window, and SKU batch cap.",
      args: {},
    },
  ],
};

interface RunResult {
  status: number;
  ok: boolean;
  elapsedMs: number;
  payload: unknown;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function envelopeBadgeClass(kind: string, value: string): string {
  if (kind === "availability") {
    if (value === "available") return "border-ok/40 bg-ok/10 text-ok";
    if (value === "absent") return "border-border-strong bg-surface-subtle text-ink-muted";
    return "border-warning/40 bg-warning/10 text-warning";
  }
  if (kind === "freshness") {
    if (value === "fresh") return "border-ok/40 bg-ok/10 text-ok";
    if (value === "stale") return "border-warning/40 bg-warning/10 text-warning";
    return "border-border-subtle bg-surface-subtle text-ink-muted";
  }
  return "border-border-subtle bg-surface-subtle text-ink-muted";
}

/**
 * Interactive, zero-credential Data Operations workbench.
 *
 * Intentionally avoids <form> tags and browser token inputs: public operations
 * can be tried live with zero credentials, while member-protected operations
 * generate exact scoped-environment HTTP and MCP 2026-07-28 snippets.
 */
export function DataOperationsWorkbench({ operations }: DataOperationsWorkbenchProps) {
  const ordered = React.useMemo(() => {
    const rank = [
      "datasets.list",
      "identity.resolve",
      "market.indices",
      "market.premiums",
      "market.radar",
      "market.reference",
      "market.reference.history",
      "account.usage",
      "observations.read",
      "observations.explain",
    ];
    return [...operations].sort((a, b) => {
      const ia = rank.indexOf(a.name);
      const ib = rank.indexOf(b.name);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });
  }, [operations]);

  const [selectedName, setSelectedName] = React.useState<string>(
    ordered[0]?.name ?? "datasets.list",
  );
  const [transport, setTransport] = React.useState<SnippetTransport>("curl");
  const [mcpMethod, setMcpMethod] = React.useState<McpSnippetMethod>("tools/call");
  const [standardMcpView, setStandardMcpView] = React.useState<"config" | "curl">("config");

  // Public argument state
  const [datasetId, setDatasetId] = React.useState<string>("");
  const [resolveMode, setResolveMode] = React.useState<"sku" | "provider">("sku");
  const [skuInput, setSkuInput] = React.useState<string>("op-op01-001-en");
  const [providerSource, setProviderSource] = React.useState<string>("cardmarket");
  const [providerProductId, setProviderProductId] = React.useState<string>("686968");

  // Protected snippet-only preset state
  const [protectedPresetIndex, setProtectedPresetIndex] = React.useState<number>(0);

  // Live public execution state
  const [running, setRunning] = React.useState<boolean>(false);
  const [runResult, setRunResult] = React.useState<RunResult | null>(null);
  const [runError, setRunError] = React.useState<string | null>(null);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const currentOp = ordered.find((op) => op.name === selectedName) ?? ordered[0];
  const isPublic = currentOp?.authority === "public";
  const presets = currentOp ? (OPERATION_PRESETS[currentOp.name] ?? EMPTY_PRESETS) : EMPTY_PRESETS;

  const activeArgs = React.useMemo<Record<string, unknown>>(() => {
    if (!currentOp) return {};
    if (currentOp.name === "datasets.list") {
      const trimmed = datasetId.trim();
      return trimmed ? { id: trimmed } : {};
    }
    if (currentOp.name === "identity.resolve") {
      if (resolveMode === "provider") {
        return {
          source: providerSource.trim() || "cardmarket",
          sourceProductId: providerProductId.trim() || "686968",
        };
      }
      return { sku: skuInput.trim() || "op-op01-001-en" };
    }
    const preset = presets[protectedPresetIndex] ?? presets[0];
    return preset ? preset.args : currentOp.example;
  }, [
    currentOp,
    datasetId,
    resolveMode,
    skuInput,
    providerSource,
    providerProductId,
    presets,
    protectedPresetIndex,
  ]);

  const snippet = React.useMemo(() => {
    if (!currentOp) return "";
    if (transport === "curl") return formatCurlHttpSnippet(currentOp, activeArgs);
    if (transport === "fetch") return formatFetchSnippet(currentOp, activeArgs);
    if (transport === "python") return formatPythonSnippet(currentOp, activeArgs);
    if (transport === "mcp-standard") {
      return standardMcpView === "config"
        ? formatStandardMcpClientConfig()
        : formatStandardMcpCurlSnippet("tools/call", currentOp, activeArgs);
    }
    return formatMcpCurlSnippet(mcpMethod, currentOp, activeArgs);
  }, [currentOp, transport, mcpMethod, standardMcpView, activeArgs]);

  const snippetLabel = React.useMemo(() => {
    if (transport === "curl") return `HTTP · POST ${DATA_OPERATION_PATH}`;
    if (transport === "fetch") return `JavaScript · fetch(${DATA_OPERATION_PATH})`;
    if (transport === "python") return `Python 3 · urllib.request`;
    if (transport === "mcp-standard") {
      return standardMcpView === "config"
        ? `MCP Client Config (Claude / Cursor / Codex) · ${DATA_MCP_PATH}`
        : `Standard MCP ${DATA_MCP_STANDARD_VERSIONS[0]} · tools/call (${DATA_MCP_PATH})`;
    }
    return `MCP ${DATA_MCP_VERSION} · ${mcpMethod} (${DATA_MCP_PATH})`;
  }, [transport, mcpMethod, standardMcpView]);

  function selectOperation(name: string) {
    setSelectedName(name);
    setProtectedPresetIndex(0);
    setRunResult(null);
    setRunError(null);
  }

  function applyPreset(preset: PresetOption, index: number) {
    setRunResult(null);
    setRunError(null);
    if (!currentOp) return;
    if (currentOp.name === "datasets.list") {
      setDatasetId(typeof preset.args.id === "string" ? preset.args.id : "");
      return;
    }
    if (currentOp.name === "identity.resolve") {
      if (typeof preset.args.sku === "string") {
        setResolveMode("sku");
        setSkuInput(preset.args.sku);
      } else {
        setResolveMode("provider");
        setProviderSource(String(preset.args.source ?? "cardmarket"));
        setProviderProductId(String(preset.args.sourceProductId ?? ""));
      }
      return;
    }
    setProtectedPresetIndex(index);
  }

  async function runPublicOperation() {
    if (!currentOp || !isPublic) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setRunning(true);
    setRunError(null);

    const started = typeof performance !== "undefined" ? performance.now() : Date.now();
    try {
      const res = await fetch(DATA_OPERATION_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ operation: currentOp.name, arguments: activeArgs }),
        signal: controller.signal,
      });
      const elapsedMs = Math.max(
        1,
        Math.round((typeof performance !== "undefined" ? performance.now() : Date.now()) - started),
      );
      const text = await res.text();
      let payload: unknown = text;
      try {
        payload = JSON.parse(text);
      } catch {
        // Keep raw text when response is not JSON.
      }
      setRunResult({ status: res.status, ok: res.ok, elapsedMs, payload });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setRunError(
        "Request could not complete in this browser session. Check connectivity or run the curl command directly.",
      );
    } finally {
      setRunning(false);
    }
  }

  if (!currentOp) return null;

  const responseRecord = runResult ? asRecord(runResult.payload) : null;
  const responseData = responseRecord ? asRecord(responseRecord.data) : null;
  const responseError = responseRecord ? asRecord(responseRecord.error) : null;
  const responsePaused = responseData ? asRecord(responseData.paused) : null;

  return (
    <div
      className="border border-border-subtle bg-surface"
      role="region"
      aria-label="Interactive data operations workbench"
    >
      {/* Top operation selector bar */}
      <div className="border-b border-border-subtle bg-surface-subtle/60 p-3 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
            Select an operation
          </p>
          <p className="text-xs text-ink-faint">
            Public operations run live below · member operations build scoped-env commands
          </p>
        </div>
        <div
          role="tablist"
          aria-label="Data operations"
          className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ordered.map((op) => {
            const active = op.name === currentOp.name;
            return (
              <button
                key={op.name}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => selectOperation(op.name)}
                className={`flex min-h-14 flex-col items-start justify-between border p-3 text-left transition ${
                  active
                    ? "border-accent bg-surface text-ink"
                    : "border-border-subtle bg-surface/60 text-ink-muted hover:border-border-strong hover:bg-surface"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    {op.title ?? OPERATION_LABELS[op.name] ?? op.name}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase tracking-wider ${
                      op.authority === "public" ? "text-ok" : "text-warning"
                    }`}
                  >
                    {op.authority === "public" ? "Public" : "Bearer"}
                  </span>
                </div>
                <code className="mt-1 text-[11px] text-accent-strong">{op.name}</code>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main workbench body */}
      <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
        {/* Left column: arguments + presets + run button */}
        <div className="min-w-0 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-mono text-sm font-semibold text-ink">{currentOp.name}</h3>
              <span
                className={`border px-2 py-0.5 text-[11px] font-medium ${
                  isPublic
                    ? "border-ok/40 bg-ok/10 text-ok"
                    : "border-warning/40 bg-warning/10 text-warning"
                }`}
              >
                {isPublic ? "Public read" : "Requires member key"}
              </span>
            </div>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{currentOp.description}</p>
          </div>

          {/* Sample presets */}
          {presets.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.1em] text-ink-faint">
                Example inputs
              </p>
              <div className="flex flex-wrap gap-2">
                {presets.map((preset, index) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset, index)}
                    className="min-h-9 border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:bg-accent-wash"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Operation-specific argument inputs */}
          {currentOp.name === "datasets.list" && (
            <div className="space-y-2">
              <label htmlFor="workbench-dataset-id" className="block text-xs font-medium text-ink">
                Optional dataset ID
              </label>
              <input
                id="workbench-dataset-id"
                type="text"
                value={datasetId}
                onChange={(e) => setDatasetId(e.target.value)}
                placeholder="Leave blank to list all datasets"
                className="w-full border border-border-subtle bg-surface-elevated px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-faint"
              />
            </div>
          )}

          {currentOp.name === "identity.resolve" && (
            <div className="space-y-3">
              <div className="flex gap-2" role="group" aria-label="Lookup mode">
                <button
                  type="button"
                  onClick={() => setResolveMode("sku")}
                  aria-pressed={resolveMode === "sku"}
                  className={`min-h-9 border px-3 py-1.5 text-xs font-medium transition ${
                    resolveMode === "sku"
                      ? "border-accent bg-accent-wash text-ink"
                      : "border-border-subtle bg-surface-elevated text-ink-muted hover:text-ink"
                  }`}
                >
                  By Cambridge SKU
                </button>
                <button
                  type="button"
                  onClick={() => setResolveMode("provider")}
                  aria-pressed={resolveMode === "provider"}
                  className={`min-h-9 border px-3 py-1.5 text-xs font-medium transition ${
                    resolveMode === "provider"
                      ? "border-accent bg-accent-wash text-ink"
                      : "border-border-subtle bg-surface-elevated text-ink-muted hover:text-ink"
                  }`}
                >
                  By provider ID
                </button>
              </div>

              {resolveMode === "sku" ? (
                <div className="space-y-1.5">
                  <label htmlFor="workbench-sku" className="block text-xs font-medium text-ink">
                    SKU string
                  </label>
                  <input
                    id="workbench-sku"
                    type="text"
                    value={skuInput}
                    onChange={(e) => setSkuInput(e.target.value)}
                    placeholder="op-op01-001-en"
                    className="w-full border border-border-subtle bg-surface-elevated px-3 py-2 font-mono text-xs text-ink placeholder:text-ink-faint"
                  />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label htmlFor="workbench-source" className="block text-xs font-medium text-ink">
                      Source
                    </label>
                    <input
                      id="workbench-source"
                      type="text"
                      value={providerSource}
                      onChange={(e) => setProviderSource(e.target.value)}
                      placeholder="cardmarket"
                      className="w-full border border-border-subtle bg-surface-elevated px-3 py-2 font-mono text-xs text-ink"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="workbench-source-product-id"
                      className="block text-xs font-medium text-ink"
                    >
                      Source product ID
                    </label>
                    <input
                      id="workbench-source-product-id"
                      type="text"
                      value={providerProductId}
                      onChange={(e) => setProviderProductId(e.target.value)}
                      placeholder="686968"
                      className="w-full border border-border-subtle bg-surface-elevated px-3 py-2 font-mono text-xs text-ink"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Action / credential boundary box */}
          {isPublic ? (
            <div className="space-y-2 border-t border-border-subtle pt-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={runPublicOperation}
                  disabled={running}
                  className="inline-flex min-h-10 items-center justify-center border border-highlight bg-highlight px-4 py-2 text-sm font-medium text-ink-on-highlight transition hover:bg-accent-strong disabled:opacity-60"
                >
                  {running ? "Running request…" : `Run ${currentOp.name}`}
                </button>
                <span className="text-xs text-ink-faint">
                  Calls <code className="font-mono">{DATA_OPERATION_PATH}</code> with no credentials
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-2 border border-warning/30 bg-warning/5 p-3.5 text-xs leading-5 text-ink-muted">
              <p className="font-semibold text-ink">Browser key entry is intentionally disabled</p>
              <p>
                Protected operations require an account-owned member price-read key passed in{" "}
                <code className="font-mono text-ink">Authorization: Bearer</code> from a scoped
                process environment (<code>$CTCG_MEMBER_TOKEN</code>). Copy the generated snippet
                and run it from your terminal or service.
              </p>
              {currentOp.authority === "member-data-api" ? (
                <p>
                  Derived market operations serve Cambridge-computed GBP benchmarks, indices, and
                  past cross-market spreads (<code>ctcg.market-derived/v1</code>) — never raw provider
                  prices. Responses count toward your plan&apos;s monthly quota and history window
                  (Free 30 days / Collector, Pro &amp; Business full). Not CC0 and not licensed for AI training.
                </p>
              ) : currentOp.authority === "member-key" ? (
                <p>
                  This ends the key that sends it and nothing else, and it can&apos;t be undone. As
                  copied it only says what would happen; add <code>&quot;confirm&quot;: true</code>{" "}
                  to end the key.
                </p>
              ) : (
                <p>
                  API export obeys per-source permissions: since 24 November 2026, Cardmarket prices
                  are shown on{" "}
                  <Link href="/prices" prefetch={false} className="font-medium text-accent underline underline-offset-4 hover:text-accent-strong">
                    /prices
                  </Link>{" "}
                  pages only and return <code className="font-mono text-ink">unavailable</code> (HTTP
                  503) in API and downloads until export permission is confirmed.
                </p>
              )}
              <p>
                <Link
                  href="/key"
                  prefetch={false}
                  className="font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
                >
                  Make a key, or end one →
                </Link>
              </p>
            </div>
          )}

          {/* Contract & schema disclosure */}
          <details className="border-t border-border-subtle pt-3 text-xs text-ink-muted">
            <summary className="cursor-pointer py-1 font-semibold text-ink">
              Inspect contract metadata &amp; JSON schemas
            </summary>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border border-border-subtle bg-surface-subtle p-3">
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-ink-faint">Source use</dt>
                <dd className="font-mono text-ink">{currentOp.sourceUse}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wider text-ink-faint">
                  Domain effects
                </dt>
                <dd className="font-mono text-ink">{currentOp.domainEffects}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[10px] uppercase tracking-wider text-ink-faint">
                  Operational effects
                </dt>
                <dd className="font-mono text-ink">
                  {currentOp.operationalEffects.length > 0
                    ? currentOp.operationalEffects.join(", ")
                    : "none"}
                </dd>
              </div>
            </dl>
            <div className="mt-3 space-y-2">
              <p className="font-semibold text-ink">Input schema</p>
              <pre className="max-h-48 overflow-auto border border-border-subtle bg-surface-subtle p-3 font-mono text-[11px] leading-5 text-ink">
                <code>{JSON.stringify(currentOp.inputSchema, null, 2)}</code>
              </pre>
            </div>
          </details>
        </div>

        {/* Right column: transport switcher + copyable snippet + live response */}
        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Client transport">
              {(
                [
                  ["curl", "HTTP · curl"],
                  ["fetch", "JavaScript"],
                  ["python", "Python"],
                  ["mcp-standard", `MCP (${DATA_MCP_STANDARD_VERSIONS[0]})`],
                  ["mcp", `MCP ${DATA_MCP_VERSION}`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={transport === key}
                  onClick={() => setTransport(key)}
                  className={`min-h-8 border px-2.5 py-1 text-xs font-medium transition ${
                    transport === key
                      ? "border-accent bg-accent-wash text-ink"
                      : "border-border-subtle bg-surface-elevated text-ink-muted hover:text-ink"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {transport === "mcp-standard" && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="Standard MCP format">
                {(
                  [
                    ["config", "Claude / Cursor JSON"],
                    ["curl", "curl tools/call"],
                  ] as const
                ).map(([view, label]) => (
                  <button
                    key={view}
                    type="button"
                    aria-pressed={standardMcpView === view}
                    onClick={() => setStandardMcpView(view)}
                    className={`min-h-7 border px-2 py-0.5 font-mono text-[11px] transition ${
                      standardMcpView === view
                        ? "border-secondary bg-secondary-wash text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {transport === "mcp" && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="MCP method">
                {(["tools/call", "tools/list", "server/discover"] as const).map((method) => (
                  <button
                    key={method}
                    type="button"
                    aria-pressed={mcpMethod === method}
                    onClick={() => setMcpMethod(method)}
                    className={`min-h-7 border px-2 py-0.5 font-mono text-[11px] transition ${
                      mcpMethod === method
                        ? "border-secondary bg-secondary-wash text-ink"
                        : "border-border-subtle bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
            )}
          </div>

          <CopyCodeBlock
            code={snippet}
            label={snippetLabel}
            caption={
              transport === "mcp-standard"
                ? `Standard MCP Streamable HTTP (${DATA_MCP_STANDARD_VERSIONS.join(", ")}) works directly with Claude Desktop, Cursor, Codex, and official MCP SDK clients via initialize, tools/list, and tools/call — no stdio bridge required.`
                : transport === "mcp"
                  ? `MCP ${DATA_MCP_VERSION} requires Accept: application/json, text/event-stream plus matching Mcp-Protocol-Version, Mcp-Method, Mcp-Name and params._meta headers.`
                  : undefined
            }
          />

          {runError && (
            <div
              role="alert"
              className="border border-danger/40 bg-danger/10 p-3.5 text-xs leading-5 text-danger"
            >
              {runError}
            </div>
          )}

          {runResult && (
            <div className="border border-border-subtle bg-surface-elevated">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`border px-2 py-0.5 font-mono font-semibold ${
                      runResult.ok
                        ? "border-ok/40 bg-ok/10 text-ok"
                        : "border-warning/40 bg-warning/10 text-warning"
                    }`}
                  >
                    HTTP {runResult.status}
                  </span>
                  {typeof responseRecord?.availability === "string" && (
                    <span
                      className={`border px-2 py-0.5 font-mono ${envelopeBadgeClass("availability", responseRecord.availability)}`}
                    >
                      availability: {responseRecord.availability}
                    </span>
                  )}
                  {typeof responseRecord?.freshness === "string" && (
                    <span
                      className={`border px-2 py-0.5 font-mono ${envelopeBadgeClass("freshness", responseRecord.freshness)}`}
                    >
                      freshness: {responseRecord.freshness}
                    </span>
                  )}
                  {typeof responseRecord?.complete === "boolean" && (
                    <span className="border border-border-subtle bg-surface px-2 py-0.5 font-mono text-ink-muted">
                      complete: {String(responseRecord.complete)}
                    </span>
                  )}
                  {typeof responseData?.mappingStatus === "string" && (
                    <span className="border border-secondary/40 bg-secondary-wash px-2 py-0.5 font-mono text-secondary">
                      mapping: {responseData.mappingStatus}
                    </span>
                  )}
                  {responsePaused && typeof responsePaused.since === "string" && (
                    <span className="border border-warning/40 bg-warning/10 px-2 py-0.5 font-mono text-warning">
                      paused since {responsePaused.since}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[11px] tabular-nums text-ink-faint">
                  {runResult.elapsedMs} ms
                </span>
              </div>

              {responseError && typeof responseError.message === "string" && (
                <div className="space-y-1 border-b border-border-subtle bg-warning/5 px-3.5 py-2 text-xs text-ink-muted">
                  <p>
                    <strong className="font-mono text-warning">
                      {String(responseError.code ?? "ERROR")}:
                    </strong>{" "}
                    {responseError.message}
                  </p>
                  {Array.isArray(responseError.issues) && responseError.issues.length > 0 && (
                    <ul className="list-inside list-disc font-mono text-[11px] text-ink-faint">
                      {responseError.issues.map((issue, idx) => (
                        <li key={idx}>
                          {typeof issue === "string" ? issue : JSON.stringify(issue)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <pre className="max-h-80 overflow-auto p-4 font-mono text-xs leading-5 text-ink">
                <code>
                  {typeof runResult.payload === "string"
                    ? runResult.payload
                    : JSON.stringify(runResult.payload, null, 2)}
                </code>
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

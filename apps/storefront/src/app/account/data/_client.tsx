"use client";

import { useState } from "react";
import type { MemberKeySummary } from "@/lib/datafeed/member-keys";
import { Badge, Button, Card, ErrorAlert, Field, Input, type Tone } from "@/lib/ui";

const KEY_STATUS_PALETTE: Record<"active" | "revoked" | "expired", Tone> = {
  active: "emerald",
  revoked: "red",
  expired: "neutral",
};

function keyStatus(key: MemberKeySummary, nowMs: number): "active" | "revoked" | "expired" {
  if (key.revokedAt) return "revoked";
  const expiresMs = Date.parse(key.expiresAt);
  if (Number.isFinite(expiresMs) && expiresMs <= nowMs) return "expired";
  return "active";
}

export function MemberDataClient({
  initialKeys,
  renderedAtIso,
  planName = "Free",
  maxActiveKeys = 5,
  requestsPerMinutePerKey = 30,
  requestsPerMonthPerAccount = 50_000,
}: {
  initialKeys: MemberKeySummary[];
  renderedAtIso?: string;
  planName?: string;
  maxActiveKeys?: number;
  requestsPerMinutePerKey?: number;
  requestsPerMonthPerAccount?: number;
}) {
  const [keys, setKeys] = useState(initialKeys);
  const [name, setName] = useState("");
  const [secret, setSecret] = useState<{ token: string; keyId: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [fallbackNowMs] = useState(() => Date.now());

  const parsedRenderedAt = renderedAtIso ? Date.parse(renderedAtIso) : Number.NaN;
  const nowMs = Number.isFinite(parsedRenderedAt) ? parsedRenderedAt : fallbackNowMs;
  const activeCount = keys.filter((k) => keyStatus(k, nowMs) === "active").length;

  async function mint(event: React.FormEvent) {
    event.preventDefault();
    if (pending || secret) return;
    setPending(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/account/data/keys", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error ?? "Key creation failed.");
      setSecret({ token: body.token, keyId: body.key.id });
      setKeys((current) => [body.key, ...current].slice(0, 100));
      setName("");
      setNotice("Key created. Save it now; it cannot be recovered.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Key creation failed. Refresh the list before trying again.");
    } finally {
      setPending(false);
    }
  }

  async function revoke(keyId: string) {
    if (pending) return;
    setPending(true);
    setError(null);
    setNotice("");
    try {
      const response = await fetch("/api/account/data/keys", {
        method: "DELETE",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyId }),
      });
      const body = await response.json();
      if (!response.ok || body.revoked !== true) throw new Error(body.error ?? "Revocation was not confirmed.");
      // No optimistic revocation: disable permanently only after server confirmation.
      setKeys((current) =>
        current.map((key) =>
          key.id === keyId ? { ...key, revokedAt: new Date().toISOString() } : key,
        ),
      );
      if (secret?.keyId === keyId) setSecret(null);
      setConfirmId(null);
      setNotice("Key revoked. New requests using it will be refused.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Revocation was not confirmed. Please try again.");
    } finally {
      setPending(false);
    }
  }

  async function copySecret() {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret.token);
      setNotice("Key copied. Keep it private.");
    } catch {
      setError("Clipboard access failed. Select and copy the key manually.");
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm leading-6 text-ink-muted">
        Read-only <code>price-read</code> scope · 90-day expiry ·{" "}
        <strong className="text-ink">{activeCount} of {maxActiveKeys} active keys</strong> ·{" "}
        {requestsPerMinutePerKey} requests per minute per key ·{" "}
        {requestsPerMonthPerAccount.toLocaleString("en-GB")} requests/month ({planName} plan). We
        store only a hash, a short identifying prefix, and key-management details. Rate protection
        keeps minute and monthly counts, not a history of what you read; old buckets are pruned in
        bounded batches during valid requests, not by a scheduler.
      </p>

      {error && <ErrorAlert description={error} />}
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-ink-muted">
        {notice}
      </p>

      {secret && (
        <Card padding="lg" className="border-accent/40 bg-accent-wash/40 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-ink">Save this key once</h2>
            <Badge status="active" palette={KEY_STATUS_PALETTE} label="one-time secret" />
          </div>
          <p className="text-sm leading-6 text-ink-muted">
            It is shown only here, held in this page&apos;s memory. Dismissing or leaving loses
            this copy. We cannot recover it.
          </p>
          <Field label="New member key" htmlFor="new-member-secret">
            <Input
              id="new-member-secret"
              readOnly
              value={secret.token}
              autoComplete="off"
              spellCheck={false}
              className="font-mono"
            />
          </Field>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={copySecret}>
              Copy key
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSecret(null);
                setNotice("Secret dismissed.");
              }}
            >
              I saved it — dismiss
            </Button>
          </div>
        </Card>
      )}

      <Card padding="lg">
        <form onSubmit={mint} className="space-y-4">
          <Field
            label="Key name"
            htmlFor="member-key-name"
            hint="A private label such as My spreadsheet or One Piece MCP. Do not put sensitive information here."
          >
            <Input
              id="member-key-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={80}
              disabled={pending || !!secret}
              autoComplete="off"
            />
          </Field>
          <Button type="submit" disabled={pending || !!secret || !name.trim()}>
            {pending ? "Creating…" : "Create read-only key"}
          </Button>
        </form>
      </Card>

      <section aria-labelledby="your-member-keys" className="space-y-3">
        <div>
          <h2 id="your-member-keys" className="brand-editorial text-2xl text-ink">
            Your keys
          </h2>
          <p className="mt-1 text-xs text-ink-faint">
            Active keys first, followed by recent history; at most 100 keys shown. Revoke a lost
            key and create another. Revocation cannot recall a response already in flight.
          </p>
        </div>

        {!keys.length && (
          <Card padding="lg">
            <p className="text-sm text-ink-muted">
              No keys yet. Browser downloads below use your existing session and need no key.
            </p>
          </Card>
        )}

        <div className="space-y-3">
          {keys.map((key) => {
            const status = keyStatus(key, nowMs);
            return (
              <Card key={key.id} padding="md" className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-ink">{key.name}</h3>
                      <Badge
                        status={status}
                        palette={KEY_STATUS_PALETTE}
                        label={
                          status === "active"
                            ? "Not revoked"
                            : status === "expired"
                              ? "Expired"
                              : "Revoked"
                        }
                      />
                    </div>
                    <p className="font-mono text-xs text-ink-muted">
                      {key.keyPrefix}… · {key.scope}
                    </p>
                    <p className="text-xs text-ink-muted">
                      Expires {new Date(key.expiresAt).toISOString().slice(0, 10)} UTC ·{" "}
                      {key.revokedAt
                        ? "Revoked"
                        : "Not revoked (valid only before expiry)"}
                    </p>
                  </div>

                  {confirmId !== key.id && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pending || !!key.revokedAt}
                      onClick={() => setConfirmId(key.id)}
                    >
                      {key.revokedAt ? "Revoked" : "Revoke key"}
                    </Button>
                  )}
                </div>

                {confirmId === key.id && (
                  <div className="rounded-lg border border-danger/30 bg-danger/5 p-3 space-y-2">
                    <p className="text-sm text-ink">
                      Revoke <strong>{key.name}</strong> (<code>{key.keyPrefix}…</code>)? Scripts
                      and MCP clients using it will need a replacement.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        disabled={pending}
                        onClick={() => revoke(key.id)}
                      >
                        {pending ? "Revoking…" : "Confirm revoke"}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => setConfirmId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}

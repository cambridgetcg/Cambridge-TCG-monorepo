"use client";

import { useState } from "react";
import Link from "next/link";
import { GAMES } from "@cambridge-tcg/sku";
import { DATA_OPERATION_PATH } from "@/lib/datafeed/data-operation-contracts";
import { Badge, type Tone } from "@/lib/ui/Badge";
import { Button } from "@/lib/ui/Button";
import { Card } from "@/lib/ui/Card";
import { Field, Input, Select, Textarea } from "@/lib/ui/Input";
import {
  buildIdentifier,
  IDENTIFIER_MAX_LENGTH,
  PUBLIC_IDENTIFIER_GAME_CODES,
  validateIdentifier,
  type IdentifierBuilderFields,
  type IdentifierBuildResult,
  type IdentifierValidationResult,
} from "@/lib/identifier-validation";

const STATUS_LABELS: Record<IdentifierValidationResult["status"], string> = {
  strict_canonical: "Strict canonical structure",
  normalization_suggested: "Normalization suggested",
  invalid: "Invalid structure",
};

const STATUS_TONES: Record<IdentifierValidationResult["status"], Tone> = {
  strict_canonical: "emerald",
  normalization_suggested: "amber",
  invalid: "red",
};

const SAMPLE_IDENTIFIERS = [
  { value: "op-op01-001-en", note: "Canonical · One Piece" },
  { value: "OP-OP01-001-JP", note: "Alias · jp → ja" },
  { value: "pkm-svobf-en-006", note: "Swapped · lang/number" },
  { value: "op-op01-001-ja-alt-art", note: "With variant tokens" },
  { value: "P-001-JP", note: "Invalid · missing set" },
] as const;

function buildResolveCurl(sku: string): string {
  const body = JSON.stringify({
    operation: "identity.resolve",
    arguments: { sku },
  });
  const escapedBody = body.replaceAll("'", "'\\''");
  return `curl https://cambridgetcg.com${DATA_OPERATION_PATH} \\\n  -H 'Content-Type: application/json' \\\n  -d '${escapedBody}'`;
}

function CopyButton({
  value,
  label,
  copiedLabel = "Copied",
}: {
  value: string;
  label: string;
  copiedLabel?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Button type="button" variant="ghost" size="sm" onClick={onCopy}>
      {copied ? copiedLabel : label}
    </Button>
  );
}

function ValidationResult({ result }: { result: IdentifierValidationResult }) {
  const targetSku = result.normalized_identifier ?? (result.strict_parse_valid ? result.identifier : null);

  return (
    <div className="space-y-4 rounded-xl border border-border-subtle bg-surface-subtle p-4 text-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="font-display text-lg font-semibold text-ink">
            {STATUS_LABELS[result.status]}
          </h3>
          <Badge status={result.status} palette={STATUS_TONES} label={result.status.replaceAll("_", " ")} />
        </div>
        {targetSku && (
          <CopyButton
            value={targetSku}
            label={result.status === "normalization_suggested" ? "Copy suggested SKU" : "Copy SKU"}
          />
        )}
      </div>

      <p className="text-ink-muted">
        Input (quoted to make whitespace visible):{" "}
        <code className="break-all whitespace-pre-wrap text-ink">{JSON.stringify(result.identifier)}</code>
      </p>
      <p className="text-ink-muted">
        Strict parser: <strong className="text-ink">{result.strict_parse_valid ? "accepted" : "not accepted"}</strong>.
        Canonical status also requires normalization to leave the input unchanged.
      </p>

      {result.status === "normalization_suggested" && result.normalized_identifier && (
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-ink">
          <p>
            Suggested identifier:{" "}
            <code className="break-all font-semibold">{result.normalized_identifier}</code>.
            Your input has not been replaced.
          </p>
        </div>
      )}

      {result.parts && (
        <div className="space-y-3">
          <div
            aria-label="Parsed SKU segments"
            className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-5"
          >
            <div className="bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Game</p>
              <p className="mt-1 font-mono text-sm font-semibold text-ink">{result.parts.game}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">{result.game?.status ?? "unregistered"}</p>
            </div>
            <div className="bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Set</p>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-ink">{result.parts.set}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">padding preserved</p>
            </div>
            <div className="bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Number</p>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-ink">{result.parts.number}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">leading zeroes kept</p>
            </div>
            <div className="bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Language</p>
              <p className="mt-1 font-mono text-sm font-semibold text-ink">{result.parts.lang}</p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {result.language?.listed_for_game ? "listed for game" : "unlisted for game"}
              </p>
            </div>
            <div className="bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-ink-faint">Variant</p>
              <p className="mt-1 break-all font-mono text-sm font-semibold text-ink">
                {result.variant_tokens.join(" / ") || "none"}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">order preserved</p>
            </div>
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-xs text-ink-muted">
            <dt className="font-medium text-ink">Game</dt>
            <dd>{result.game?.name} (<code>{result.parts.game}</code>) — {result.game?.status}</dd>
            <dt className="font-medium text-ink">Set</dt>
            <dd className="font-mono break-all">{result.parts.set}</dd>
            <dt className="font-medium text-ink">Number</dt>
            <dd className="font-mono break-all">{result.parts.number}</dd>
            <dt className="font-medium text-ink">Language</dt>
            <dd><code>{result.parts.lang}</code> — {result.language?.listed_for_game ? "listed" : "unlisted"} for this game</dd>
            <dt className="font-medium text-ink">Variant tokens</dt>
            <dd className="font-mono break-all">{result.variant_tokens.join(" / ") || "none"}</dd>
          </dl>
        </div>
      )}

      {result.status === "normalization_suggested" && (
        <p className="text-xs text-ink-muted">Fields above describe the suggestion, not the original input.</p>
      )}

      <ul className="list-disc space-y-1.5 pl-5 text-ink-muted">
        {result.annotations.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>

      {targetSku && (
        <details className="border-t border-border-subtle pt-3 text-xs text-ink-muted">
          <summary className="cursor-pointer font-medium text-ink">
            Check catalog status via public HTTP API (optional curl)
          </summary>
          <p className="mt-2">
            This validator stays browser-local and sends nothing. To resolve{" "}
            <code>{targetSku}</code> against the public Data Operations endpoint from your
            terminal:
          </p>
          <div className="mt-2 flex justify-end">
            <CopyButton value={buildResolveCurl(targetSku)} label="Copy curl" copiedLabel="Copied curl" />
          </div>
          <pre className="mt-1 overflow-x-auto rounded-lg border border-border-subtle bg-page p-3 text-xs leading-5 text-ink">
            <code>{buildResolveCurl(targetSku)}</code>
          </pre>
          <p className="mt-2">
            Or inspect the full API contract in{" "}
            <Link href="/agents" className="text-accent underline underline-offset-4">
              Build with Cambridge
            </Link>
            .
          </p>
        </details>
      )}

      <p className="text-xs text-ink-faint">
        Structure only. This does not establish catalog existence, card identity, authenticity, or deck legality.
      </p>
    </div>
  );
}

const BUILDER_FIELDS = [
  { field: "set", label: "Set code", hint: "Publisher set code, e.g. op01. No spaces or hyphens." },
  { field: "number", label: "Card number", hint: "Alphanumeric, e.g. 001. Leading zeroes are preserved." },
  { field: "lang", label: "Language", hint: "Two letters, e.g. ja or en. Shape is checked, not ISO membership." },
  { field: "variant", label: "Variant (optional)", hint: "Hyphen-joined alphanumeric tokens, e.g. alt-art. Not proof of a printing." },
] as const;

export default function IdentifierTools() {
  const [identifier, setIdentifier] = useState("");
  const [validation, setValidation] = useState<IdentifierValidationResult | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const [fields, setFields] = useState<IdentifierBuilderFields>({
    game: "op",
    set: "",
    number: "",
    lang: "",
    variant: "",
  });
  const [built, setBuilt] = useState<IdentifierBuildResult | null>(null);
  const fieldError = built && !built.ok ? built : null;

  function changeField(field: keyof IdentifierBuilderFields, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setBuilt(null);
  }

  function trySample(sampleValue: string) {
    setIdentifier(sampleValue);
    setInputError(null);
    setValidation(validateIdentifier(sampleValue));
  }

  return (
    <div className="space-y-10">
      <section aria-labelledby="check-heading">
        <Card padding="lg" className="space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">01 · Syntax check</p>
            <h2 id="check-heading" className="brand-editorial text-2xl text-ink">Check an identifier</h2>
          </div>
          <p className="text-sm leading-6 text-ink-muted">
            Checks run in your browser. This tool does not send or save your input. Whitespace is
            preserved, not trimmed. Up to {IDENTIFIER_MAX_LENGTH} characters.
          </p>

          <div className="space-y-2">
            <p className="text-xs font-medium text-ink-muted">Try a local example:</p>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_IDENTIFIERS.map((sample) => (
                <button
                  key={sample.value}
                  type="button"
                  onClick={() => trySample(sample.value)}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border-subtle bg-surface-subtle px-3 py-1.5 text-xs transition-colors hover:border-border-strong hover:bg-accent-wash focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <code className="font-mono text-ink">{sample.value}</code>
                  <span className="text-ink-faint">{sample.note}</span>
                </button>
              ))}
            </div>
          </div>

          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              if (identifier.length > IDENTIFIER_MAX_LENGTH) {
                setValidation(null);
                setInputError(`Use at most ${IDENTIFIER_MAX_LENGTH} characters. Your input has not been shortened.`);
              } else {
                setInputError(null);
                setValidation(validateIdentifier(identifier));
              }
            }}
            className="space-y-4"
          >
            <Field
              label="Identifier"
              htmlFor="identifier-input"
              error={inputError ? <span id="identifier-error">{inputError}</span> : undefined}
            >
              <Textarea
                id="identifier-input"
                rows={2}
                value={identifier}
                placeholder="op-op01-001-ja"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="font-mono"
                aria-invalid={Boolean(inputError)}
                aria-describedby={inputError ? "identifier-error" : undefined}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  setValidation(null);
                  setInputError(null);
                }}
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit">Check structure</Button>
              {identifier.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setIdentifier("");
                    setValidation(null);
                    setInputError(null);
                  }}
                >
                  Clear
                </Button>
              )}
            </div>
          </form>

          <div role="status" aria-live="polite" aria-atomic="true">
            {validation && <ValidationResult result={validation} />}
            {inputError && <p className="text-sm text-danger">Identifier exceeds the tool limit.</p>}
          </div>
        </Card>
      </section>

      <section aria-labelledby="build-heading">
        <Card padding="lg" className="space-y-5">
          <div className="space-y-1">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">02 · Structured builder</p>
            <h2 id="build-heading" className="brand-editorial text-2xl text-ink">Build from known fields</h2>
          </div>
          <p className="text-sm leading-6 text-ink-muted">
            Bring the identity; the builder only joins it. The package lowercases set, number,
            language and variant fields. It does not trim spaces or resolve language aliases; any
            further normalization appears separately below.
          </p>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              setBuilt(buildIdentifier({ ...fields, variant: fields.variant === "" ? undefined : fields.variant }));
            }}
            className="space-y-4"
          >
            <Field
              label="Game"
              htmlFor="builder-game"
              error={fieldError?.field === "game" ? <span id="builder-game-error">{fieldError.message}</span> : undefined}
            >
              <Select
                id="builder-game"
                value={fields.game}
                onChange={(event) => changeField("game", event.target.value)}
                aria-invalid={fieldError?.field === "game"}
                aria-describedby={fieldError?.field === "game" ? "builder-game-error" : undefined}
              >
                {PUBLIC_IDENTIFIER_GAME_CODES.map((code) => (
                  <option key={code} value={code}>
                    {GAMES[code].name} ({code})
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {BUILDER_FIELDS.map(({ field, label, hint }) => (
                <Field
                  key={field}
                  label={label}
                  htmlFor={`builder-${field}`}
                  hint={<span id={`builder-${field}-hint`}>{hint}</span>}
                  error={fieldError?.field === field ? <span id={`builder-${field}-error`}>{fieldError.message}</span> : undefined}
                >
                  <Input
                    id={`builder-${field}`}
                    value={fields[field] ?? ""}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className="font-mono"
                    aria-invalid={fieldError?.field === field}
                    aria-describedby={`builder-${field}-${fieldError?.field === field ? "error" : "hint"}`}
                    onChange={(event) => changeField(field, event.target.value)}
                  />
                </Field>
              ))}
            </div>
            <Button type="submit" variant="secondary">Build identifier</Button>
          </form>
          <div role="status" aria-live="polite" aria-atomic="true">
            {fieldError && (
              <p className="text-sm text-danger">
                {fieldError.field === "identifier"
                  ? fieldError.message
                  : `Check the ${fieldError.field} field. The package reports its first error; correct it and build again.`}
              </p>
            )}
            {built?.ok && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-subtle px-4 py-3 text-sm">
                  <p>
                    Built identifier: <code className="break-all font-semibold text-ink">{built.identifier}</code>
                  </p>
                  <CopyButton value={built.identifier} label="Copy built SKU" />
                </div>
                <ValidationResult result={built.validation} />
              </div>
            )}
          </div>
        </Card>
      </section>

      <noscript>
        <p className="text-sm text-ink-muted">
          The reference below is readable without JavaScript. Enable JavaScript to run the local
          checker and builder, or use the documented API separately.
        </p>
      </noscript>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { GAME_CODES, GAMES } from "@cambridge-tcg/sku";
import { identifierGameStatus } from "@/lib/identifier-validation";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import IdentifierTools from "./IdentifierTools";

export const metadata: Metadata = {
  title: "TCG identifier validator and builder — Cambridge TCG",
  description:
    "Check Cambridge TCG SKU structure, inspect normalization suggestions and build identifiers from known fields. Browser-local tools, a game-code reference and a public stateless API. No catalog or authenticity check.",
  alternates: { canonical: "https://cambridgetcg.com/standards/validator" },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const GRAMMAR_SEGMENTS = [
  { token: "<game>", note: "Canonical game code (op, pkm, mtg…)" },
  { token: "<set>", note: "Set code, padding kept" },
  { token: "<number>", note: "Collector number, zeroes kept" },
  { token: "<lang>", note: "Two-letter language code" },
  { token: "[-<variant>]", note: "Optional variant tokens, order kept" },
] as const;

export default function IdentifierValidatorPage() {
  return (
    <PageLayout width="reading">
      <article lang="en" className="space-y-10 text-ink">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            <Link href="/standards" className="hover:underline">
              Standards
            </Link>{" "}
            / Identifier companion
          </p>
          <PageHeader
            size="large"
            title="A shape check, not a card check"
            description="Keep the identifier precise. Keep the claim small."
          />

          <p className="text-sm leading-6 text-ink-muted">
            Check or build a Cambridge TCG SKU with the same <code>@cambridge-tcg/sku</code> package used by the platform. No account, image upload or catalog lookup. Your entries stay in page memory; the checker and builder do not submit them to the API.
          </p>

          <div className="mt-5 space-y-3 border border-border-subtle bg-surface p-4 sm:p-5">
            <p className="font-mono text-sm break-all text-ink">
              &lt;game&gt;-&lt;set&gt;-&lt;number&gt;-&lt;lang&gt;[-&lt;variant&gt;]
            </p>
            <ul className="grid gap-2 sm:grid-cols-5">
              {GRAMMAR_SEGMENTS.map((segment) => (
                <li key={segment.token} className="border-t border-border-subtle pt-2 text-xs">
                  <code className="font-mono font-semibold text-accent">{segment.token}</code>
                  <p className="mt-0.5 leading-4 text-ink-muted">{segment.note}</p>
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-4 text-sm text-ink-muted">
            A structurally valid identifier does not establish catalog existence, card identity, authenticity, or deck legality. See the{" "}
            <Link href="/methodology/sku-standard" className={link}>
              SKU methodology
            </Link>{" "}
            for the specification.
          </p>
        </div>

        <IdentifierTools />

        <section
          aria-labelledby="reading-heading"
          className="space-y-4 border-t border-border-strong pt-6 text-sm text-ink-muted"
        >
          <h2 id="reading-heading" className="brand-editorial text-2xl text-ink">
            How to read a result
          </h2>
          <ul className="list-disc space-y-3 pl-5">
            <li>
              <strong className="text-ink">Strict canonical structure:</strong> the strict parser accepts the input and the normalizer leaves it unchanged. Even{" "}
              <code>op-op01-001-jp</code> parses strictly, but it receives a suggestion because{" "}
              <code>jp</code> normalizes to <code>ja</code>.
            </li>
            <li>
              <strong className="text-ink">Normalization suggested:</strong> the package recognizes a legacy shape. It can lowercase input, map its known language aliases, or recover a language/number swap such as{" "}
              <code>pkm-svobf-en-006</code>. Suggestions are never applied to your input automatically.
            </li>
            <li>
              <strong className="text-ink">Invalid structure:</strong> neither path produced an accepted identifier. No missing game, set or number is guessed. For example,{" "}
              <code>P-001-JP</code> lacks a separate set and number.
            </li>
            <li>
              The parser checks two lowercase letters for language, not ISO membership or publisher availability. An unlisted language such as{" "}
              <code>zz</code> can be syntactically accepted. The registry annotation is separate from validity.
            </li>
            <li>
              Frozen legacy prefixes belong to their registered game. For example,{" "}
              <code>ST-ST01-001-JP</code> resolves to One Piece, not every game that prints an ST set. Supply a canonical game code when you know a different identity. If two fields already fit strict structure, the package does not guess that you intended them swapped.
            </li>
            <li>
              Variant tokens are open-ended syntax, not evidence of a printing. The package preserves their order; it neither sorts nor verifies them.
            </li>
          </ul>
        </section>

        <section
          aria-labelledby="registry-heading"
          className="space-y-4 border-t border-border-subtle pt-6"
        >
          <h2 id="registry-heading" className="brand-editorial text-2xl text-ink">
            The bundled game registry
          </h2>
          <p className="text-sm text-ink-muted">
            Derived directly from <code>GAMES</code>. “Known” means this registry marks the game as having catalog rows; “anticipated” means registered but not so marked. These are bundled declarations, not fresh database checks and not judgments on whether a game exists. The internal test code is shown for transparency but excluded from builder choices.
          </p>
          <div
            className="overflow-x-auto border border-border-subtle bg-surface"
            role="region"
            aria-label="Game-code reference table"
            tabIndex={0}
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                Registered game codes, registry status and listed languages
              </caption>
              <thead className="bg-surface-subtle text-ink-muted">
                <tr>
                  {["Code", "Game", "Registry status", "Listed languages"].map((heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="border-b border-border-strong px-4 py-3 font-medium"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {GAME_CODES.map((code) => (
                  <tr key={code} className="hover:bg-surface-subtle/60">
                    <th
                      scope="row"
                      className="border-b border-border-subtle px-4 py-3 font-mono font-normal"
                    >
                      {code}
                    </th>
                    <td className="border-b border-border-subtle px-4 py-3">{GAMES[code].name}</td>
                    <td className="border-b border-border-subtle px-4 py-3">
                      {identifierGameStatus(code)}
                    </td>
                    <td className="border-b border-border-subtle px-4 py-3 font-mono">
                      {GAMES[code].languages.join(", ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section
          aria-labelledby="api-heading"
          className="space-y-4 border-t border-border-subtle pt-6 text-sm text-ink-muted"
        >
          <h2 id="api-heading" className="brand-editorial text-2xl text-ink">
            The stateless API
          </h2>
          <p>
            For callers who choose to send an identifier:{" "}
            <code className="break-all">POST /api/v1/identifiers/validate</code>. Public, no credentials required. The page tools above do not call it.
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border-subtle bg-surface-subtle p-4 text-ink">
            <code>{`Content-Type: application/json\n\n{"identifier":"OP-OP01-001-JP"}`}</code>
          </pre>
          <p>
            Send exactly one object with one <code>identifier</code> string, up to 256 UTF-16 code units. The entire UTF-8 body is limited to 1,024 bytes, including streamed chunks. Additional fields and arrays are rejected. Ordinary JSON parsing applies; duplicate keys are not separately detected, so send the key only once.
          </p>
          <p>
            HTTP 200 carries a syntax result, including invalid syntax. Malformed JSON or wrong shape returns 400; oversized input returns 413; other content types return 415. GET and other unsupported methods return 405 with a documentation link. OPTIONS supports non-credentialed public CORS.
          </p>
          <p>
            Results use <code>{"{ data, _meta }"}</code>. The status is{" "}
            <code>strict_canonical</code>, <code>normalization_suggested</code>, or{" "}
            <code>invalid</code>. <code>strict_parse_valid</code> describes the original input;{" "}
            <code>parts</code>, <code>game</code> and <code>language</code> describe the normalized candidate, when available. The original bounded identifier is returned, not replaced. See{" "}
            <Link href="/api/openapi.json" className={link}>
              OpenAPI
            </Link>{" "}
            for the full response shape.
          </p>
          <p>
            All endpoint responses are <code>no-store</code>. The handler performs no database or upstream calls and does not persist or log submitted identifiers; ordinary hosting access logs may still exist. Response rights are{" "}
            <code>NOASSERTION</code>, not a CC0 grant over submitted text.
          </p>
        </section>

        <footer className="space-y-2 border-t border-border-subtle pt-5 text-sm text-ink-muted">
          <p>
            Specification text retains its scoped CC0 dedication. Implementation rights: Apache-2.0 (
            <a href="https://www.apache.org/licenses/LICENSE-2.0" className={link}>
              licence text
            </a>
            ) per the repository LICENSE and applicable more-specific notices. The repository itself is public on GitHub (cambridgetcg/Cambridge-TCG-monorepo).
          </p>
          <p>
            Reference:{" "}
            <span className="break-all">https://cambridgetcg.com/standards/validator</span>
          </p>
        </footer>
      </article>
    </PageLayout>
  );
}

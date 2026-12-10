import Link from "next/link";
import type { Metadata } from "next";
import { audienceMetadata } from "@/lib/ui/Audience";
import { Badge, type Tone } from "@/lib/ui/Badge";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";
import { STANDARDS, STANDARDS_LINKS } from "@/lib/contracts/standards";

export const metadata: Metadata = {
  title: "Card data standards — Cambridge TCG",
  description:
    "Cambridge TCG specifications for card identifiers, card names, pricing calculations and structured records. Read the contracts, their limits and the integration roadmap.",
  alternates: { canonical: "https://cambridgetcg.com/standards" },
  other: audienceMetadata("public-documentation", ["standards", "data", "spec"]),
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const STANDARD_STATUS_TONES: Record<string, Tone> = {
  frozen: "emerald",
  implemented: "blue",
  draft: "amber",
  planned: "neutral",
};

export default function StandardsPage() {
  return (
    <PageLayout width="reading">
      <div lang="en" className="space-y-10">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Build with card data
          </p>
          <PageHeader
            size="large"
            title="Card data standards"
            description="Four Cambridge-maintained specifications for identifiers, card names and official translations, pricing calculations and structured records. Each has its own version and implementation status."
          />
          <nav aria-label="Standards resources" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link href={STANDARDS_LINKS.contracts} className={`${link} inline-flex min-h-11 items-center`}>
              SKU &amp; price contracts →
            </Link>
            <Link href={STANDARDS_LINKS.validator} className={`${link} inline-flex min-h-11 items-center`}>
              Check an identifier →
            </Link>
            <Link href={STANDARDS_LINKS.roadmap} className={`${link} inline-flex min-h-11 items-center`}>
              Integration roadmap →
            </Link>
            <Link href={STANDARDS_LINKS.manifest} className={`${link} inline-flex min-h-11 items-center`}>
              JSON registry
            </Link>
            <Link href="/agents" className={`${link} inline-flex min-h-11 items-center`}>
              Build with the API →
            </Link>
          </nav>
        </div>

        <div className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle">
          {STANDARDS.map((standard, index) => (
            <section
              key={standard.code}
              aria-labelledby={standard.code}
              className="bg-surface p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 text-xs text-ink-muted">
                  <span aria-hidden="true" className="font-mono text-[11px] tabular-nums text-ink-faint">
                    0{index + 1}
                  </span>
                  <code className="break-all font-mono text-ink">{standard.code}</code>
                </div>
                <Badge
                  status={standard.status}
                  palette={STANDARD_STATUS_TONES}
                  label={`v${standard.version} · ${standard.status}`}
                />
              </div>

              <h2 id={standard.code} className="brand-editorial mt-3 text-2xl text-ink">
                {standard.title}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-muted">{standard.short}</p>

              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border-subtle pt-4 text-sm">
                <Link href={standard.spec_url} className={`${link} inline-flex min-h-10 items-center`}>
                  Read {standard.title.toLowerCase()} →
                </Link>
                {standard.code === "CTCG-SKU-v1" && (
                  <Link href={STANDARDS_LINKS.validator} className={`${link} inline-flex min-h-10 items-center`}>
                    Try the validator →
                  </Link>
                )}
              </div>

              {(standard.impl_path_in_repo || standard.endpoint_url) && (
                <div className="mt-3 space-y-1 text-xs leading-5 text-ink-muted">
                  {standard.impl_path_in_repo && (
                    <p>
                      Reference implementation in the repository:{" "}
                      <code className="text-ink">{standard.impl_path_in_repo}</code> (public repository)
                    </p>
                  )}
                  {standard.endpoint_url && (
                    <p>
                      Implemented route template:{" "}
                      <code className="break-all text-ink">{standard.endpoint_url}</code>. Available fields depend on the catalog and their publication rules.
                    </p>
                  )}
                </div>
              )}
            </section>
          ))}
        </div>

        <section
          aria-labelledby="standards-rights"
          className="space-y-4 border-t border-border-strong pt-6 text-sm leading-6 text-ink-muted"
        >
          <h2 id="standards-rights" className="brand-editorial text-2xl text-ink">
            Using the specifications and code
          </h2>
          <p>
            <strong className="text-ink">Specification text:</strong> the existing CC0 dedication in{" "}
            <code>docs/STANDARDS-LICENSE.md</code> covers these specification texts. No account or attribution is required to use them.
          </p>
          <p>
            <strong className="text-ink">Reference code:</strong> licensed Apache-2.0 under the repository LICENSE and applicable more-specific notices. The source repository is public on GitHub (cambridgetcg/Cambridge-TCG-monorepo); the workspace packages are not npm releases. The published standards are these specification pages and the JSON Schemas under{" "}
            <code>/spec/v1/</code> (for example{" "}
            <a href="/spec/v1/SkuIdentity.schema.json" className={link}>
              SkuIdentity.schema.json
            </a>
            ).
          </p>
          <p>
            <strong className="text-ink">Data and images:</strong> each source and field has its own permissions. A valid identifier, attributed image or open-source implementation does not grant permission to redistribute upstream content.
          </p>
        </section>

        <details className="border-t border-border-subtle pt-4 text-sm leading-6 text-ink-muted">
          <summary className="min-h-11 cursor-pointer py-2 font-medium text-ink">
            What the statuses mean
          </summary>
          <dl className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="border border-border-subtle bg-surface p-3.5">
              <dt className="font-medium text-ink">Frozen</dt>
              <dd className="mt-1 text-xs leading-5">
                Stable specification; breaking changes require a new version.
              </dd>
            </div>
            <div className="border border-border-subtle bg-surface p-3.5">
              <dt className="font-medium text-ink">Draft</dt>
              <dd className="mt-1 text-xs leading-5">
                Published specification that may still be revised.
              </dd>
            </div>
            <div className="border border-border-subtle bg-surface p-3.5">
              <dt className="font-medium text-ink">Implemented</dt>
              <dd className="mt-1 text-xs leading-5">
                A reference route exists in the codebase. This label is not a live service-health or source-coverage check.
              </dd>
            </div>
            <div className="border border-border-subtle bg-surface p-3.5">
              <dt className="font-medium text-ink">Planned</dt>
              <dd className="mt-1 text-xs leading-5">
                Named work without a shipped implementation.
              </dd>
            </div>
          </dl>
        </details>
      </div>
    </PageLayout>
  );
}

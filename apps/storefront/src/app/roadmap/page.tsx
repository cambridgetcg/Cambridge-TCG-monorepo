import type { Metadata } from "next";
import Link from "next/link";
import { DATA_FOUNDATIONS, DELIVERY_STAGES, INTEGRATION_ROADMAP } from "@/content/platform";
import { Badge, type Tone } from "@/lib/ui/Badge";
import { PageHeader } from "@/lib/ui/PageHeader";
import { PageLayout } from "@/lib/ui/PageLayout";

export const metadata: Metadata = {
  title: "Integration roadmap — Cambridge TCG",
  description:
    "The path to interoperable TCG data: SKU identity, image rights, price observations, market evidence and agent integrations.",
  alternates: { canonical: "/roadmap" },
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const STAGE_TONES: Record<string, Tone> = {
  "In progress": "emerald",
  Next: "amber",
  Planned: "neutral",
};

export default function RoadmapPage() {
  return (
    <PageLayout width="wide">
      <div lang="en" className="space-y-10">
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Open-source TCG data infrastructure
          </p>
          <PageHeader
            size="large"
            title="Build the connections."
            description="Four foundations. A shared contract. Clear steps from source data to useful tools."
          />
          <p className="mb-6 max-w-3xl text-sm leading-6 text-ink-muted">
            Reviewed <span className="font-mono text-ink">{INTEGRATION_ROADMAP.reviewed_at}</span>.{" "}
            {INTEGRATION_ROADMAP.timing} This is a delivery plan; source availability and release dates are not promised.
          </p>
          <nav aria-label="Data foundations" className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
            {DATA_FOUNDATIONS.map((area, index) => (
              <a
                key={area.id}
                href={`#${area.id}`}
                className={`${link} inline-flex items-center gap-1.5`}
              >
                <span aria-hidden="true" className="font-mono text-[11px] text-ink-faint">
                  0{index + 1}
                </span>
                <span>{area.title}</span>
              </a>
            ))}
          </nav>
        </div>

        <div className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle md:grid-cols-2">
          {DATA_FOUNDATIONS.map((area, index) => (
            <section
              key={area.id}
              id={area.id}
              aria-labelledby={`${area.id}-title`}
              className="scroll-mt-24 flex flex-col bg-surface p-6"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span aria-hidden="true" className="font-mono text-xs tabular-nums text-ink-faint">
                  0{index + 1}
                </span>
                <p className="text-xs font-medium text-accent">{area.status}</p>
              </div>
              <h2 id={`${area.id}-title`} className="brand-editorial text-2xl text-ink">
                {area.title}
              </h2>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{area.purpose}</p>
              <dl className="mt-5 space-y-4 border-l border-border-subtle pl-4 text-sm leading-6">
                <div>
                  <dt className="font-semibold text-ink">In place</dt>
                  <dd className="text-ink-muted">{area.current}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Next</dt>
                  <dd className="text-ink-muted">{area.next}</dd>
                </div>
              </dl>
              <details className="mt-4 text-sm leading-6">
                <summary className="cursor-pointer font-medium text-ink">Ready when</summary>
                <p className="mt-2 text-ink-muted">{area.acceptance}</p>
              </details>
              <div className="mt-auto pt-5">
                <Link
                  href={area.href}
                  className={`${link} inline-flex min-h-11 items-center border-t border-border-subtle pt-3 text-sm`}
                >
                  {area.linkLabel} →
                </Link>
              </div>
            </section>
          ))}
        </div>

        <section aria-labelledby="delivery-order" className="border-t border-border-strong pt-8">
          <h2 id="delivery-order" className="brand-editorial text-2xl text-ink sm:text-3xl">
            The delivery order
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-muted">
            Each step depends on the evidence from the one before it.
          </p>
          <ol className="mt-6 divide-y divide-border-subtle border-y border-border-subtle">
            {DELIVERY_STAGES.map((stage, index) => (
              <li key={stage.id} className="grid gap-3 py-5 sm:grid-cols-[3.5rem_1fr]">
                <span
                  aria-hidden="true"
                  className="font-mono text-xl font-semibold tabular-nums text-accent"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="font-semibold text-ink">{stage.title}</h3>
                    <Badge status={stage.status} palette={STAGE_TONES} label={stage.status} />
                  </div>
                  <p className="mt-2 text-sm leading-6 text-ink-muted">{stage.outcome}</p>
                  <details className="mt-2 text-sm leading-6">
                    <summary className="cursor-pointer font-medium text-ink">Release gate</summary>
                    <p className="mt-2 text-ink-muted">{stage.gate}</p>
                  </details>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="roadmap-open"
          className="border border-border-subtle bg-secondary-wash p-6 sm:p-8"
        >
          <h2 id="roadmap-open" className="brand-editorial text-2xl text-ink">
            Open in layers
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-6 text-ink-muted">
            {INTEGRATION_ROADMAP.release_status} {INTEGRATION_ROADMAP.rights}
          </p>
          <nav
            aria-label="Build with Cambridge TCG"
            className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm"
          >
            <Link href="/agents" className={link}>
              Agents &amp; API →
            </Link>
            <Link href="/standards" className={link}>
              Standards →
            </Link>
            <Link href="/datasets" className={link}>
              Datasets →
            </Link>
            <Link href="/api/v1/roadmap" prefetch={false} className={link}>
              Roadmap JSON
            </Link>
            <Link href="/contact" className={link}>
              Propose an integration →
            </Link>
          </nav>
        </section>
      </div>
    </PageLayout>
  );
}

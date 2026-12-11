import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { JsonLd } from "@/components/site/JsonLd";
import { SHARE_CARD } from "@/lib/share-card";
import {
  BLOG_PLATES,
  getScamsByFamily,
  SCAM_FAMILY_META,
  SCAM_VECTORS,
  SLAB_SECURITY_PROFILES,
  type ScamFamily,
} from "@/lib/blog";
import { ForensicDiagram } from "@/components/blog/ForensicDiagrams";
import { FakeCheckWorkbench } from "@/components/blog/FakeCheckWorkbench";

export const metadata: Metadata = {
  title: "TCG Scam Encyclopedia: Fake Slabs, Modified Cards & Sealed Product Fraud | Cambridge TCG",
  description:
    "Complete taxonomy of trading card scams and how to spot them: counterfeit PSA/BGS/CGC slabs, cracked-and-swapped cases, cloned certs, superfakes, trimmed & inked cards, pressed creases, resealed boxes, pack weighing/CT scanning, dead-box dumping, and seller return-swap fraud.",
  openGraph: {
    title: "TCG Scam Forensics Encyclopedia & Slab Verification Matrix — Cambridge TCG",
    description:
      "Every major TCG scam vector explained with physical red flags, grader security profiles (PSA, BGS, CGC, TAG), and interactive slab/sealed triage checklists.",
    images: [SHARE_CARD],
  },
  alternates: { canonical: "https://cambridgetcg.com/blog/scams" },
  other: audienceMetadata("consumer", ["blog", "scams", "slabs", "authentication"]),
};

const FAMILY_ORDER: readonly ScamFamily[] = [
  "fake-slabs",
  "counterfeit-cards",
  "modified-cards",
  "sealed-and-market",
];

const SEVERITY_STYLE = {
  critical: "border-danger/60 text-danger",
  high: "border-warning/60 text-warning",
  elevated: "border-accent/50 text-accent",
} as const;

export default function ScamsForensicsPage() {
  const slabPlate = BLOG_PLATES["graded-slab-forensics"];
  const workbenchPlate = BLOG_PLATES["scam-detection-workbench"];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "How do I know if a graded PSA slab is fake or cracked-and-swapped?",
        answer:
          "Check four independent layers: (1) Type the cert number manually at psacard.com/cert rather than trusting a QR redirect; (2) shine a 365nm UV torch across the red top bar and reverse label for fugitive PSA logos plus check Lighthouse hologram tilt; (3) shine an LED diagonally along all four acrylic edges for cloudy white frosting or glue seepage; (4) compare the physical card's centering, corner specks, and holo pattern pixel-for-pixel against PSA's official Cert Scan.",
      },
      {
        "@type": "Question",
        name: "What are the most common modified or altered card scams?",
        answer:
          "Trimmed borders (shaved 0.2–1mm to remove whitening), inked/re-coloured edges (permanent marker bleeding sideways into the cut paper edge), heat-pressed creases or chemical 'card cleaner' polishes, rebacked vintage Magic cards, and counterfeit 1st Edition stamps applied to genuine Unlimited cards.",
      },
    ],
  };

  return (
    <PageLayout width="wide" className="space-y-12">
      <JsonLd data={faqJsonLd} />
      <Audience kind="consumer" contexts={["blog", "scams", "slabs", "authentication"]} />

      <PageHeader
        title="TCG Scam Forensics &amp; Fake Slab Defense"
        size="large"
        description="A complete collector field reference to every major fraud vector across the trading card market: counterfeit and cracked-swapped slabs, cloned certs, aged superfakes, trimmed/inked/pressed modified cards, resealed boxes, pack weighing & CT scanning, dead-case dumping, and marketplace return-swap fraud."
        provenance={
          <Provenance
            kind="snapshot"
            by={`12 documented scam vectors · 4 grading-house security matrices (2026-12-11)`}
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <a
              href="#triage-workbench"
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight hover:opacity-90"
            >
              Slab &amp; Sealed Checklist ↓
            </a>
            <Link
              href="/blog/studio?mode=scam-alert"
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:border-accent hover:text-accent"
            >
              Draft Scam Alert Card →
            </Link>
          </div>
        }
      />

      {/* Editorial visual pair */}
      <div className="grid gap-5 md:grid-cols-2">
        {[slabPlate, workbenchPlate].filter(Boolean).map((plate) => (
          <figure
            key={plate.id}
            className="overflow-hidden rounded-xl border border-border-subtle bg-surface"
          >
            <div className="relative aspect-[16/9] w-full bg-page">
              <Image
                src={plate.src}
                alt={plate.alt}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <figcaption className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 font-mono text-[10px] text-ink-faint">
              <span>{plate.caption}</span>
              <span>{plate.credit}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {/* Quick Family Jump Navigation */}
      <nav
        aria-label="Scam categories"
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {FAMILY_ORDER.map((family) => {
          const meta = SCAM_FAMILY_META[family];
          const count = getScamsByFamily(family).length;
          return (
            <a
              key={family}
              href={`#family-${family}`}
              className="rounded-xl border border-border-subtle bg-surface p-4 transition hover:border-accent"
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span className="text-warning">{meta.badge}</span>
                <span className="text-ink-faint">{count} vectors</span>
              </div>
              <p className="mt-2 font-display text-base font-semibold text-ink">{meta.label}</p>
              <p className="mt-1 text-xs leading-5 text-ink-muted">{meta.summary}</p>
            </a>
          );
        })}
      </nav>

      {/* 4-Grader Slab Security Verification Matrix */}
      <section aria-labelledby="slab-matrix-heading" className="space-y-5 border-t border-border-subtle pt-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            SLAB AUTHENTICATION MATRIX · PSA · BGS · CGC · TAG
          </p>
          <h2 id="slab-matrix-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
            How to verify graded slabs physically (not just by cert text)
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {SLAB_SECURITY_PROFILES.map((profile) => (
            <article
              key={profile.grader}
              className="tech-card-frame flex flex-col rounded-xl p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-semibold text-ink">{profile.grader}</h3>
                <a
                  href={profile.certLookupUrl}
                  rel="noopener noreferrer"
                  className="font-mono text-xs text-accent underline underline-offset-4"
                >
                  Official Cert Portal ↗
                </a>
              </div>

              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                  Label &amp; Optical Security Features
                </p>
                <ul className="mt-2 space-y-1.5 text-sm leading-6 text-ink-muted">
                  {profile.labelSecurity.map((item) => (
                    <li key={item.slice(0, 40)} className="flex gap-2">
                      <span className="text-ok" aria-hidden="true">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  Acrylic Case &amp; Ultrasonic Weld Checks
                </p>
                <ul className="mt-2 space-y-1.5 text-sm leading-6 text-ink-muted">
                  {profile.caseAndWeldChecks.map((item) => (
                    <li key={item.slice(0, 40)} className="flex gap-2">
                      <span className="text-accent" aria-hidden="true">
                        ·
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-warning/50 bg-page p-3.5 text-xs leading-5 text-ink">
                <strong className="text-warning">Dominant scam pattern:</strong>{" "}
                {profile.commonScamPattern}
              </div>
              <p className="mt-auto text-xs leading-5 text-ink-muted">
                <strong className="text-ink">Scan comparison rule:</strong>{" "}
                {profile.scanComparisonTip}
              </p>
            </article>
          ))}
        </div>

        <ForensicDiagram kind="slab-seam" />
      </section>

      {/* Complete 12-Vector Scam Taxonomy Grouped by Family */}
      {FAMILY_ORDER.map((family) => {
        const meta = SCAM_FAMILY_META[family];
        const vectors = getScamsByFamily(family);
        return (
          <section
            key={family}
            id={`family-${family}`}
            aria-labelledby={`heading-${family}`}
            className="scroll-mt-24 space-y-5 border-t border-border-subtle pt-8"
          >
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-warning">
                {meta.badge} · {vectors.length} DOCUMENTED VECTORS
              </p>
              <h2 id={`heading-${family}`} className="brand-editorial mt-1 text-2xl text-ink">
                {meta.label}
              </h2>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-muted">{meta.summary}</p>
            </div>

            {family === "modified-cards" && <ForensicDiagram kind="modified-edge" />}

            <div className="space-y-4">
              {vectors.map((scam) => (
                <article
                  key={scam.id}
                  id={scam.id}
                  className="scroll-mt-24 rounded-xl border border-border-subtle bg-surface p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${SEVERITY_STYLE[scam.severity]}`}
                      >
                        {scam.severity} severity
                      </span>
                      <span className="font-mono text-xs text-ink-faint">
                        {scam.affectedGames}
                      </span>
                    </div>
                    <Link
                      href={`/blog/studio?mode=scam-alert&target=${scam.id}`}
                      className="font-mono text-xs text-accent underline underline-offset-4"
                    >
                      Export scam alert graphic →
                    </Link>
                  </div>

                  <h3 className="font-display text-xl font-semibold text-ink">{scam.title}</h3>
                  <p className="text-sm leading-6 text-ink-muted">
                    <strong className="text-ink">How it works:</strong> {scam.howItWorks}
                  </p>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-lg border border-warning/40 bg-page p-4 space-y-2">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-warning">
                        Red Flags to Catch
                      </p>
                      <ul className="space-y-1.5 text-sm leading-6 text-ink">
                        {scam.redFlags.map((flag) => (
                          <li key={flag.slice(0, 44)} className="flex gap-2">
                            <span className="text-warning" aria-hidden="true">
                              !
                            </span>
                            <span>{flag}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg border border-ok/40 bg-page p-4 space-y-2">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ok">
                        Step-by-Step Verification
                      </p>
                      <ol className="space-y-1.5 text-sm leading-6 text-ink">
                        {scam.verificationSteps.map((step, i) => (
                          <li key={step.slice(0, 44)} className="flex gap-2">
                            <span className="font-mono text-xs text-ok">
                              {i + 1}.
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>

                  <p className="rounded-lg border border-border-subtle bg-surface-subtle px-4 py-2.5 text-xs leading-5 text-ink-muted">
                    <strong className="text-accent">Buyer &amp; Seller Defense:</strong>{" "}
                    {scam.buyerAndSellerDefense}
                  </p>
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {/* Interactive Slab / Sealed Triage Workbench */}
      <FakeCheckWorkbench initialMode="graded-slab" />

      <div className="rounded-xl border border-border-subtle bg-surface-subtle p-5 text-xs leading-6 text-ink-muted flex flex-wrap items-center justify-between gap-4">
        <p>
          Tracking {SCAM_VECTORS.length} fraud vectors across raw cards, graded slabs, modified
          alterations, and sealed products. Need per-game optical tests? Open the{" "}
          <Link href="/blog/authentication" className="text-accent underline underline-offset-4">
            Multi-Game Fake Detection Hub
          </Link>
          .
        </p>
        <Link href="/blog" className="font-mono text-accent underline underline-offset-4">
          ← Back to Blog Hub
        </Link>
      </div>
    </PageLayout>
  );
}

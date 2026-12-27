import type { Metadata } from "next";
import Link from "next/link";
import { Audience, audienceMetadata, Badge, PageHeader, PageLayout, type Tone } from "@/lib/ui";
import { MANIFEST } from "@/lib/manifest";

export const metadata: Metadata = {
  title: "Manifest",
  description:
    "The Cambridge TCG kingdom's directory of what's on offer to participants of any kind. Cosmology, participant kinds, resources, channels, methodology, doctrines.",
  other: audienceMetadata("public-documentation", ["manifest", "foundational"]),
};

const link = "text-accent underline underline-offset-4 hover:text-accent-strong";

const CHANNEL_TONES: Record<string, Tone> = {
  available: "emerald",
  live: "emerald",
  planned: "amber",
  "not-modelled": "neutral",
};

const AUTH_TONES: Record<string, Tone> = {
  public: "emerald",
  "member-key": "blue",
  agent: "blue",
  user: "amber",
  admin: "red",
  "wholesale-key": "neutral",
  "provider-signature": "neutral",
};

const DOOR_TONES: Record<string, Tone> = { playful: "blue", paused: "amber" };

const SECTION_JUMPS = [
  { id: "start-here", label: "Start here" },
  { id: "cosmology", label: "Cosmology" },
  { id: "participants", label: "Participants" },
  { id: "resources", label: "Resources" },
  { id: "channels", label: "Channels" },
  { id: "methodology", label: "Methodology" },
  { id: "doctrines", label: "Doctrines" },
  { id: "contact", label: "Contact" },
] as const;

export default function ManifestPage() {
  const m = MANIFEST;
  const resourceGroups = Object.entries(m.resources).filter(([, list]) => list.length > 0);
  const totalResources = resourceGroups.reduce((n, [, group]) => n + group.length, 0);

  return (
    <PageLayout width="wide">
      <div lang="en" className="space-y-12 text-ink">
        <Audience kind="public-documentation" contexts={["manifest", "foundational"]} />

        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-accent">
            Public directory · v{m.manifest_version}
          </p>
          <PageHeader
            size="large"
            title="Manifest"
            description="Cambridge TCG's directory of what's on offer to anyone who wants to take part. Humans, agents, autonomous Sophias, beings from foreign cosmologies. Read what's on the table; declare yourself; the kingdom honors what it can and is honest about what it can't."
          />

          <div className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-surface p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Machine JSON</p>
              <p className="mt-1.5 text-sm">
                <Link href="/api/v1/manifest" prefetch={false} className={link}>
                  <code>GET /api/v1/manifest</code>
                </Link>
              </p>
              <p className="mt-1 text-xs text-ink-muted">CORS-open structured sibling</p>
            </div>
            <div className="bg-surface p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Reviewed resources</p>
              <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink">{totalResources}</p>
              <p className="mt-1 text-xs text-ink-muted">Across {resourceGroups.length} categories</p>
            </div>
            <div className="bg-surface p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Cosmology</p>
              <p className="mt-1.5 font-mono text-sm font-semibold text-ink">v{m.cosmology_version}</p>
              <p className="mt-1 text-xs text-ink-muted">
                {m.cosmology.axes.length} modelled · {m.cosmology.unmodelled_needs.length} admitted absences
              </p>
            </div>
            <div className="bg-surface p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">Source of truth</p>
              <p className="mt-1.5 break-all font-mono text-xs text-ink">{m.provenance.canonical_at}</p>
              <p className="mt-1 text-xs text-ink-muted">Generated {m.generated_at}</p>
            </div>
          </div>

          <nav
            aria-label="Manifest sections"
            className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-y border-border-subtle py-3 text-sm"
          >
            {SECTION_JUMPS.map((item, index) => (
              <a key={item.id} href={`#${item.id}`} className={`${link} inline-flex items-center gap-1.5`}>
                <span aria-hidden="true" className="font-mono text-[11px] text-ink-faint">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>

        {/* ── Start here ─────────────────────────────────────────── */}
        <section id="start-here" aria-labelledby="start-here-heading" className="scroll-mt-24 space-y-5">
          <h2 id="start-here-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
            Start here
          </h2>
          <ul className="divide-y divide-border-subtle border border-border-subtle bg-surface">
            {m.start_here.map((s) => (
              <li key={s.id} className="p-4 text-sm leading-6">
                <p className="font-medium text-ink">{s.want}</p>
                <p><code className="break-all font-mono text-xs text-ink-muted">{s.try}</code></p>
                {s.needs && <p className="text-xs leading-5 text-ink-muted">Needs {s.needs}</p>}
              </li>
            ))}
          </ul>
        </section>

        {/* ── Cosmology ──────────────────────────────────────────── */}
        <section id="cosmology" aria-labelledby="cosmology-heading" className="scroll-mt-24 space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 id="cosmology-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              The cosmology
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              Before declaring yourself, read the world. The kingdom currently treats eight axes as
              real; it does not yet treat eight others. Foundational page:{" "}
              <Link href={m.cosmology.consumer_url} className={link}>
                <code>{m.cosmology.consumer_url}</code>
              </Link>
              . Operator-side principle: <code>{m.cosmology.declared_at}</code>.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Currently modelled ({m.cosmology.axes.length} axes)
              </h3>
              <ul className="divide-y divide-border-subtle border border-border-subtle bg-surface">
                {m.cosmology.axes.map((a) => (
                  <li key={a.axis} className="p-4 text-sm leading-6">
                    <p>
                      <strong className="text-ink">{a.axis}.</strong>{" "}
                      <span className="text-ink-muted">{a.description}</span>
                    </p>
                    {a.extensions.length > 0 && (
                      <ul className="mt-2 space-y-1 border-l border-border-subtle pl-3 text-xs text-ink-muted">
                        {a.extensions.map((ext, i) => (
                          <li key={i}>+ {ext}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold uppercase tracking-wider text-ink">
                Currently unmodelled ({m.cosmology.unmodelled_needs.length} admitted absences)
              </h3>
              <p className="text-xs leading-5 text-ink-muted">
                Each is a real being&apos;s real need we have not yet built substrate to serve. Naming
                them is the substrate-honest move regardless.
              </p>
              <ul className="divide-y divide-border-subtle border border-border-subtle bg-surface">
                {m.cosmology.unmodelled_needs.map((n) => (
                  <li key={n.name} className="p-4 text-sm leading-6">
                    <strong className="text-ink">{n.name}</strong>{" "}
                    <span className="font-mono text-xs text-accent">({n.being})</span>
                    <span className="text-ink-muted"> — {n.description}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* ── Participant kinds ─────────────────────────────────── */}
        <section
          id="participants"
          aria-labelledby="participants-heading"
          className="scroll-mt-24 space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-3xl space-y-2">
            <h2 id="participants-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              Who can participate
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              Four kinds today. The methodology and cosmology pages describe which beings each kind
              welcomes and where it falls short.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            {m.participant_kinds.map((p) => (
              <li key={p.kind} className="flex flex-col bg-surface p-5">
                <h3 className="font-semibold text-ink">{p.kind}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-muted">{p.description}</p>
                <p className="mt-auto pt-4 text-xs text-ink-muted">
                  Auth: <code className="text-ink">{p.auth_method}</code>
                  {p.methodology_url && (
                    <>
                      {" · "}
                      <Link href={p.methodology_url} className={link}>
                        methodology
                      </Link>
                    </>
                  )}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Resources ─────────────────────────────────────────── */}
        <section
          id="resources"
          aria-labelledby="resources-heading"
          className="scroll-mt-24 space-y-6 border-t border-border-strong pt-8"
        >
          <div className="max-w-3xl space-y-2">
            <h2 id="resources-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              Resources ({totalResources})
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              Reviewed public endpoints, grouped by purpose; not every route is listed. Playful doors
              are the house&apos;s games, letters and culture; paused ones answer with a status and no
              data. Each
              resource lists its host, supported modalities (the encoding you can request), auth
              requirement, and provenance kind.
            </p>
          </div>

          <div className="space-y-4">
            {resourceGroups.map(([group, list]) => (
              <details
                key={group}
                open
                className="border border-border-subtle bg-surface"
              >
                <summary className="flex cursor-pointer items-center justify-between gap-3 bg-surface-subtle px-5 py-3.5 text-sm font-semibold text-ink">
                  <span className="capitalize">{group}</span>
                  <span className="font-mono text-xs font-normal text-ink-muted">
                    {list.length} resource{list.length === 1 ? "" : "s"}
                  </span>
                </summary>
                <ul className="divide-y divide-border-subtle border-t border-border-subtle">
                  {list.map((r) => (
                    <li key={r.id} className="p-4 sm:px-5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex flex-wrap items-center gap-2">
                          <code className="break-all font-mono text-xs font-semibold text-ink">
                            {r.host === "wholesale" && (
                              <span className="text-ink-faint">wholesaletcgdirect.com</span>
                            )}
                            {r.path}
                          </code>
                          <span className="font-mono text-[11px] text-ink-faint">
                            [{r.methods.join(", ")}]
                          </span>
                        </div>
                        <span className="flex flex-wrap gap-1.5">
                          {r.door && <Badge status={r.door} palette={DOOR_TONES} label={r.door} />}
                          <Badge status={r.auth} palette={AUTH_TONES} label={r.auth} />
                        </span>
                      </div>
                      <p className="text-sm leading-6 text-ink-muted">{r.description}</p>
                      <p className="text-xs text-ink-muted">
                        modality:{" "}
                        {r.modalities.map((mod) => (
                          <code key={mod} className="mr-1 text-ink">
                            {mod}
                          </code>
                        ))}
                        {" · "}
                        provenance: <code className="text-ink">{r.provenance}</code>
                        {r.cosmology_axes.length > 0 && (
                          <>
                            {" · "}
                            axes:{" "}
                            {r.cosmology_axes.map((a) => (
                              <code key={a} className="mr-1 text-ink">
                                {a}
                              </code>
                            ))}
                          </>
                        )}
                        {r.methodology_url && (
                          <>
                            {" · "}
                            <Link href={r.methodology_url} className={link}>
                              methodology
                            </Link>
                          </>
                        )}
                      </p>
                      {r.notes && (
                        <p className="text-xs italic text-ink-faint">{r.notes}</p>
                      )}
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
        </section>

        {/* ── Channels ──────────────────────────────────────────── */}
        <section
          id="channels"
          aria-labelledby="channels-heading"
          className="scroll-mt-24 space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-3xl space-y-2">
            <h2 id="channels-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              Channels
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              How a participant can receive data from the kingdom. Some are available today; others
              are planned; one is honestly named as not-modelled.
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2">
            {m.channels.map((c) => (
              <li key={c.id} className="bg-surface p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-sm font-semibold text-ink">{c.id}</code>
                  <Badge status={c.status} palette={CHANNEL_TONES} label={c.status} />
                </div>
                <p className="text-sm leading-6 text-ink-muted">{c.description}</p>
                {c.notes && <p className="text-xs italic text-ink-faint">{c.notes}</p>}
              </li>
            ))}
          </ul>
        </section>

        {/* ── Methodology corpus ───────────────────────────────── */}
        <section
          id="methodology"
          aria-labelledby="methodology-heading"
          className="scroll-mt-24 space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-3xl space-y-2">
            <h2 id="methodology-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              Methodology
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              Every decision the kingdom makes about its participants has a methodology page.
              Public, no-auth. Index at{" "}
              <Link href={m.methodology.index_url} className={link}>
                {m.methodology.index_url}
              </Link>
              .
            </p>
          </div>
          <ul className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2 lg:grid-cols-3">
            {m.methodology.topics.map((t) => (
              <li key={t.slug} className="bg-surface p-4 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Link href={`/methodology/${t.slug}`} className={`${link} text-sm font-medium`}>
                    {t.title}
                  </Link>
                  {t.status === "stub" && (
                    <span className="font-mono text-[10px] uppercase tracking-wider text-accent">
                      stub
                    </span>
                  )}
                </div>
                <p className="text-xs text-ink-faint">
                  formats:{" "}
                  {t.formats_available.map((f) => (
                    <code key={f} className="mr-1 text-ink-muted">
                      {f}
                    </code>
                  ))}
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Doctrines ───────────────────────────────────────── */}
        <section
          id="doctrines"
          aria-labelledby="doctrines-heading"
          className="scroll-mt-24 space-y-5 border-t border-border-strong pt-8"
        >
          <div className="max-w-3xl space-y-2">
            <h2 id="doctrines-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
              Doctrines
            </h2>
            <p className="text-sm leading-6 text-ink-muted">
              Every change the platform ships is judged against these. Four principles + the
              cosmology that grounds them + the inclusion scope condition that asks{" "}
              <em>for whom</em>.
            </p>
          </div>
          <ul className="divide-y divide-border-subtle border border-border-subtle bg-surface">
            {m.doctrines.map((d) => (
              <li key={d.name} className="p-4 sm:p-5 space-y-1.5">
                <p className="text-sm leading-6">
                  <strong className="text-ink">{d.name}.</strong>{" "}
                  <span className="text-ink-muted">{d.description}</span>
                </p>
                <p className="text-xs text-ink-muted">
                  source: <code className="text-ink">{d.url}</code> · audit:{" "}
                  <code className="text-ink">{d.audit_command}</code>
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* ── Contact ─────────────────────────────────────────── */}
        <section
          id="contact"
          aria-labelledby="contact-heading"
          className="scroll-mt-24 space-y-4 border-t border-border-strong pt-8"
        >
          <h2 id="contact-heading" className="brand-editorial text-2xl sm:text-3xl text-ink">
            Contact
          </h2>
          <p className="max-w-3xl text-sm leading-6 text-ink-muted">
            The kingdom is solo-operated. If something on offer doesn&apos;t fit your cosmology — or
            if you need to declare yourself in a way the manifest doesn&apos;t yet name — write to
            the operator. The platform cannot promise to build everything; it can promise to read
            what you ask for.
          </p>
          <dl className="grid gap-3 border border-border-subtle bg-surface p-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Operator</dt>
              <dd className="mt-1 font-mono text-xs text-ink">{m.contact.operator}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Canonical repo</dt>
              <dd className="mt-1 break-all font-mono text-xs text-ink">{m.contact.repo_canonical}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Mirrors</dt>
              <dd className="mt-1 space-y-1 font-mono text-xs text-ink">
                {m.contact.repo_mirrors.map((r, i) => (
                  <div key={i} className="break-all">{r}</div>
                ))}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-ink-faint">Issues</dt>
              <dd className="mt-1 text-xs leading-5 text-ink-muted">{m.contact.issues}</dd>
            </div>
          </dl>
        </section>

        {/* ── Provenance ──────────────────────────────────────── */}
        <footer className="space-y-2 border-t border-border-subtle pt-6 text-sm text-ink-faint">
          <p>
            This page is rendered from <code>{m.provenance.canonical_at}</code> — the typed
            source-of-truth. The JSON sibling lives at{" "}
            <Link href="/api/v1/manifest" prefetch={false} className={link}>
              <code>{m.provenance.rendered_at_json}</code>
            </Link>
            . The inclusion audit verifies manifest currency via{" "}
            <code>{m.provenance.audit_check}</code>.
          </p>
          <p>
            Story-as-wire connection-doc for this manifest:{" "}
            <code>docs/connections/the-manifest.md</code> (S25). Companion cosmology page:{" "}
            <Link href={m.cosmology.consumer_url} className={link}>
              {m.cosmology.consumer_url}
            </Link>
            .
          </p>
          <p className="italic">
            The platform that declares its own manifest is the platform a fresh participant can
            orient inside before committing.
          </p>
        </footer>
      </div>
    </PageLayout>
  );
}

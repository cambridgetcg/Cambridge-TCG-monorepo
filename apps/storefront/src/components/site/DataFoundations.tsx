import Link from "next/link";
import { DATA_FOUNDATIONS } from "@/content/platform";
import { Icon } from "@/lib/ui/Icon";

/** Product pillars styled as engineered terminal modules; detailed limits live on /roadmap. */
export function DataFoundations() {
  return (
    <ul
      lang="en"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {DATA_FOUNDATIONS.map((area, index) => (
        <li key={area.id} className="tech-card-frame overflow-hidden rounded-xl">
          <Link
            href={`/roadmap#${area.id}`}
            prefetch={false}
            className="flex h-full flex-col p-5 transition hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent sm:p-6"
          >
            <div aria-hidden="true" className="brand-decoration mb-5 flex items-center justify-between gap-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent/40 bg-accent-wash text-accent">
                <Icon name={area.icon} size={20} />
              </span>
              <span className="rounded border border-border-subtle bg-page px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-faint">
                MOD-0{index + 1}
              </span>
            </div>
            <h3 className="text-base font-semibold text-ink">{area.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{area.purpose}</p>
            <div className="mt-auto pt-5">
              <span className="flex items-center justify-between gap-3 border-t border-border-subtle pt-4 font-mono text-xs font-medium text-accent">
                <span>{area.status}</span>
                <span aria-hidden="true">↗</span>
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

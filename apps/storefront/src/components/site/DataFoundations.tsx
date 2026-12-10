import Link from "next/link";
import { DATA_FOUNDATIONS } from "@/content/platform";
import { Icon } from "@/lib/ui/Icon";

/** Short product pillars; detailed current/next limits live on the roadmap. */
export function DataFoundations() {
  return (
    <ul lang="en" className="grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2 lg:grid-cols-4">
      {DATA_FOUNDATIONS.map((area, index) => (
        <li key={area.id} className="bg-surface">
          <Link href={`/roadmap#${area.id}`} className="flex h-full flex-col p-5 hover:bg-accent-wash focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent sm:p-6">
            <div aria-hidden="true" className="brand-decoration mb-6 flex items-center justify-between gap-4">
              <span className="flex h-10 w-10 items-center justify-center border border-secondary text-secondary"><Icon name={area.icon} size={21} /></span>
              <span className="font-mono text-[11px] tabular-nums text-ink-muted">0{index + 1}</span>
            </div>
            <h3 className="text-base font-semibold text-ink">{area.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ink-muted">{area.purpose}</p>
            <div className="mt-auto pt-5">
              <span className="flex items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs font-medium text-accent"><span>{area.status}</span><span aria-hidden="true">↗</span></span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

import Link from "next/link";
import type { UiLang } from "@/lib/lang-mode";
import { COLLECTION_SERVICES, serviceCopy } from "@/content/services";
import { Icon, type IconName } from "@/lib/ui/Icon";

const SERVICE_ICONS: Record<typeof COLLECTION_SERVICES[number]["id"], IconName> = {
  prices: "search",
  collection: "book",
  condition: "eye",
  downloads: "tape",
  history: "pulse",
};

/** Shared task links for the home page and the collection tools hub. */
export function ServiceCards({
  featured = false,
  uiLang = "en",
}: {
  featured?: boolean;
  uiLang?: UiLang;
}) {
  const services = featured
    ? COLLECTION_SERVICES.filter((service) => service.featured)
    : COLLECTION_SERVICES;
  const Heading = featured ? "h3" : "h2";

  return (
    <ul
      className={`grid gap-px overflow-hidden border border-border-subtle bg-border-subtle sm:grid-cols-2${featured ? " lg:grid-cols-4" : ""}`}
      lang={uiLang}
    >
      {services.map((service, index) => {
        const copy = serviceCopy(service, uiLang);
        return (
          <li
            key={service.id}
            className={`bg-surface${!featured && services.length % 2 === 1 ? " last:sm:col-span-2" : ""}`}
          >
            <Link
              href={service.href}
              prefetch={false}
              className="group flex h-full flex-col p-5 transition-colors hover:bg-accent-wash focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent sm:p-6"
            >
              <div
                aria-hidden="true"
                className="brand-decoration mb-5 flex items-center justify-between gap-4"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center border border-secondary text-secondary">
                  <Icon name={SERVICE_ICONS[service.id]} size={21} />
                </span>
                <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                  0{index + 1}
                </span>
              </div>
              <Heading className="text-base font-semibold leading-6 tracking-tight text-ink">
                {copy.title}
              </Heading>
              <p className="mt-2 text-sm leading-6 text-ink-muted">{copy.description}</p>
              <div className="mt-auto pt-5">
                <span className="flex items-center justify-between gap-3 border-t border-border-subtle pt-4 text-xs font-medium text-accent">
                  <span>{copy.accessLabel}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

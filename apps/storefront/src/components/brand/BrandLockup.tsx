import { BrandMark } from "./BrandMark";

/** The name stays real text; the shared mark follows the surrounding theme. */
export function BrandLockup({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap font-display font-semibold tracking-[-0.04em] ${className}`.trim()}>
      <BrandMark className="brand-decoration h-[1.6em] w-[1.42em] shrink-0 text-accent" />
      <span>Cambridge TCG</span>
    </span>
  );
}

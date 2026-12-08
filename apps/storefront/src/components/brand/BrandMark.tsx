/** Paired cards with a compass rose. ArtCraft checks its native symbol against this geometry. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 36"
      aria-hidden="true"
      focusable="false"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 4h15a2 2 0 0 1 2 2v22" opacity="0.55" />
      <rect x="4" y="9" width="18" height="23" rx="2.5" />
      <path d="M13 14.5 14.6 18.9 18.5 20.5 14.6 22.1 13 26.5 11.4 22.1 7.5 20.5 11.4 18.9Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

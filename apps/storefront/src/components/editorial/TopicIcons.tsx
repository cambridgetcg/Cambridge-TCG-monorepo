/**
 * Crisp inline SVG topic icons for hubs (/blog, /guides, /tools, /).
 * Strictly currentColor-driven so every icon adapts seamlessly across
 * Obsidian Dark, Precision Light, Carbon Terminal, and High Contrast.
 */
import type { SVGProps } from "react";

export type TopicIconKind =
  | "import"
  | "grading"
  | "margin"
  | "odds"
  | "shield"
  | "deck"
  | "market"
  | "code"
  | "card"
  | "checklist"
  | "compass"
  | "chart"
  | "book";

export function TopicIcon({
  kind,
  className = "h-4 w-4",
  ...rest
}: { kind: TopicIconKind; className?: string } & Omit<SVGProps<SVGSVGElement>, "children">) {
  const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
    className,
    ...rest,
  };

  switch (kind) {
    case "import":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8M3.6 15h16.8" />
          <path d="M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
        </svg>
      );
    case "grading":
      return (
        <svg {...base}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <path d="M5 8h14" />
          <path d="M12 11.5 14.5 14 12 16.5 9.5 14Z" />
        </svg>
      );
    case "margin":
      return (
        <svg {...base}>
          <path d="M4 19h16" />
          <rect x="6" y="12" width="3" height="7" rx="0.8" />
          <rect x="11" y="8" width="3" height="11" rx="0.8" />
          <rect x="16" y="5" width="3" height="14" rx="0.8" />
        </svg>
      );
    case "odds":
      return (
        <svg {...base}>
          <path d="M4 19C7 19 8.5 6 12 6s5 13 8 13" />
          <path d="M4 19h16" />
          <circle cx="12" cy="6" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      );
    case "shield":
      return (
        <svg {...base}>
          <path d="M12 3 5 6v6c0 4.5 3 7.8 7 9 4-1.2 7-4.5 7-9V6Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "deck":
      return (
        <svg {...base}>
          <rect x="4" y="6" width="11" height="14" rx="2" />
          <path d="M9 4h9a2 2 0 0 1 2 2v10" />
          <path d="M9.5 10.5 11.5 13 9.5 15.5 7.5 13Z" />
        </svg>
      );
    case "market":
      return (
        <svg {...base}>
          <path d="M3 17 9 11l4 4 8-8" />
          <path d="M16 7h5v5" />
        </svg>
      );
    case "code":
      return (
        <svg {...base}>
          <path d="m8 8-4 4 4 4" />
          <path d="m16 8 4 4-4 4" />
          <path d="m13.5 5-3 14" />
        </svg>
      );
    case "card":
      return (
        <svg {...base}>
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <rect x="8" y="6" width="8" height="6" rx="1" />
          <path d="M8 15h8M8 18h5" />
        </svg>
      );
    case "checklist":
      return (
        <svg {...base}>
          <rect x="4" y="4" width="16" height="16" rx="2" />
          <path d="m8 9.5 1.5 1.5 3-3M14.5 10H17M8 15l1.5 1.5 3-3M14.5 15.5H17" />
        </svg>
      );
    case "compass":
      return (
        <svg {...base}>
          <circle cx="12" cy="12" r="9" />
          <polygon points="15.5,8.5 13.5,13.5 8.5,15.5 10.5,10.5" />
        </svg>
      );
    case "chart":
      return (
        <svg {...base}>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <path d="M7 15v-3M12 15V9M17 15v-5" />
        </svg>
      );
    case "book":
    default:
      return (
        <svg {...base}>
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22Z" />
          <path d="M4 18.5A2.5 2.5 0 0 1 6.5 16H20" />
        </svg>
      );
  }
}

export function TopicIconBadge({
  kind,
  tone = "accent",
}: {
  kind: TopicIconKind;
  tone?: "accent" | "ok" | "warning" | "secondary";
}) {
  const toneClass =
    tone === "ok"
      ? "border-ok/35 bg-ok/10 text-ok"
      : tone === "warning"
        ? "border-warning/35 bg-warning/10 text-warning"
        : tone === "secondary"
          ? "border-secondary/35 bg-secondary/10 text-secondary"
          : "border-accent/35 bg-accent-wash text-accent";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${toneClass}`}
    >
      <TopicIcon kind={kind} className="h-3.5 w-3.5" />
    </span>
  );
}

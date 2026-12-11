"use client";

import { usePathname } from "next/navigation";
import type { UiLang } from "@/lib/lang-mode";
import { Breadcrumbs } from "./Breadcrumbs";

/**
 * Root-layout breadcrumb slot for public routes that do not already own
 * local wayfinding. Registry ownership keeps account, admin, play, and
 * page-rendered trails from appearing twice.
 */
export function StorefrontBreadcrumbs({ uiLang = "en" }: { uiLang?: UiLang }) {
  const pathname = usePathname();

  return (
    <Breadcrumbs
      pathname={pathname}
      renderedBy="global"
      uiLang={uiLang}
      className="mx-auto max-w-7xl px-4 pt-4"
    />
  );
}

"use client";

import { useEffect, useRef } from "react";
import { BUSINESS_USE_STATEMENT } from "@/lib/data-api/business-use";
import { tx } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";

/**
 * The box a Pro or Business buyer ticks before checkout. It never starts
 * ticked: autoComplete="off" stops a browser putting an old tick back when
 * someone returns from Stripe. A tick made before this script loads would
 * otherwise show without counting, so it is picked up once on arrival.
 */
export function BusinessUseBox({ checked, onChange, uiLang = "en" }: {
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly uiLang?: UiLang;
}) {
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (box.current?.checked) onChange(true);
  }, [onChange]);

  return (
    <label className="flex cursor-pointer items-start gap-2 text-xs leading-5 text-ink">
      <input
        ref={box}
        type="checkbox"
        required
        autoComplete="off"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-current"
      />
      <span>{tx(BUSINESS_USE_STATEMENT, uiLang)}</span>
    </label>
  );
}

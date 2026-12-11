"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { tx } from "@/lib/i18n";
import {
  UI_LANGS,
  UI_LANG_SHORT_LABELS,
  type LangResolutionSource,
  type UiLang,
} from "@/lib/lang-mode";

const MENU_ID = "nav-language-menu";

const COPY = {
  buttonLabel: {
    en: "Choose language",
    ja: "言語をえらぶ",
    "zh-Hant": "選擇語言",
    "zh-Hans": "选择语言",
    es: "Elegir idioma",
  },
  autoHeading: {
    en: "Auto-detected from browser",
    ja: "ブラウザ設定から自動選択",
    "zh-Hant": "依瀏覽器自動偵測",
    "zh-Hans": "已按浏览器自动识别",
    es: "Detectado por el navegador",
  },
  savedHeading: {
    en: "Saved language",
    ja: "選択中の言語",
    "zh-Hant": "已選語言",
    "zh-Hans": "已选语言",
    es: "Idioma guardado",
  },
  defaultHeading: {
    en: "Language",
    ja: "言語",
    "zh-Hant": "語言",
    "zh-Hans": "语言",
    es: "Idioma",
  },
  autoOption: {
    en: "Auto (browser)",
    ja: "自動（ブラウザ）",
    "zh-Hant": "自動（瀏覽器）",
    "zh-Hans": "自动（浏览器）",
    es: "Automático (navegador)",
  },
  autoResetHint: {
    en: "Follow browser language again",
    ja: "ブラウザの言語設定に戻す",
    "zh-Hant": "改回跟隨瀏覽器語言",
    "zh-Hans": "恢复跟随浏览器语言",
    es: "Volver a seguir el navegador",
  },
} as const;

export function LanguageMenu({
  uiLang = "en",
  langSource = "default",
}: {
  uiLang?: UiLang;
  langSource?: LangResolutionSource;
}) {
  const pathname = usePathname() || "/";
  const back = encodeURIComponent(pathname);
  const [menuState, setMenuState] = useState({ pathname, open: false });
  const open = menuState.pathname === pathname && menuState.open;
  if (menuState.pathname !== pathname) {
    setMenuState({ pathname, open: false });
  }
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    function closeOnOutsideClick(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setMenuState({ pathname, open: false });
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuState({ pathname, open: false });
      triggerRef.current?.focus();
    }

    document.addEventListener("mousedown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open, pathname]);

  const heading =
    langSource === "accept-language"
      ? tx(COPY.autoHeading, uiLang)
      : langSource === "cookie"
        ? tx(COPY.savedHeading, uiLang)
        : tx(COPY.defaultHeading, uiLang);

  return (
    <div ref={containerRef} className="relative">
      <button
        id="desktop-language-trigger"
        ref={triggerRef}
        type="button"
        aria-label={`${tx(COPY.buttonLabel, uiLang)}: ${UI_LANGS.find((l) => l.lang === uiLang)?.label ?? "English"}`}
        aria-controls={MENU_ID}
        aria-expanded={open}
        onClick={() => setMenuState({ pathname, open: !open })}
        className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          open
            ? "bg-surface-subtle text-ink ring-1 ring-inset ring-border-strong"
            : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
        }`}
      >
        <svg
          viewBox="0 0 20 20"
          className="h-4 w-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="10" cy="10" r="7.5" />
          <path d="M2.5 10h15M10 2.5c2 2.1 3 4.6 3 7.5s-1 5.4-3 7.5c-2-2.1-3-4.6-3-7.5s1-5.4 3-7.5Z" />
        </svg>
        <span lang={uiLang}>{UI_LANG_SHORT_LABELS[uiLang]}</span>
        <svg
          viewBox="0 0 12 12"
          className={`h-3 w-3 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <path d="m2.5 4.5 3.5 3 3.5-3" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 pt-3">
          <div
            id={MENU_ID}
            className="w-56 overflow-hidden rounded-xl border border-border-subtle bg-surface shadow-mat"
          >
            <p className="border-b border-border-subtle px-3.5 py-2 font-mono text-[11px] text-ink-faint">
              {heading}
            </p>
            <ul className="p-1.5">
              {UI_LANGS.map((item) => {
                const isActive = item.lang === uiLang;
                return (
                  <li key={item.lang}>
                    <a
                      href={`/api/lang-mode?mode=${item.lang}&back=${back}`}
                      rel="nofollow"
                      aria-current={isActive ? "true" : undefined}
                      className={`flex min-h-11 items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                        isActive
                          ? "bg-surface-subtle font-semibold text-ink ring-1 ring-inset ring-border-strong"
                          : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                      }`}
                    >
                      <span lang={item.lang}>{item.label}</span>
                      {isActive && (
                        <span aria-hidden="true" className="text-xs text-accent">
                          ✓
                        </span>
                      )}
                    </a>
                  </li>
                );
              })}
            </ul>
            <div className="border-t border-border-subtle bg-surface-subtle/40 p-1.5">
              <a
                href={`/api/lang-mode?mode=auto&back=${back}`}
                rel="nofollow"
                aria-current={langSource !== "cookie" ? "true" : undefined}
                title={tx(COPY.autoResetHint, uiLang)}
                className={`flex min-h-11 items-center justify-between rounded-lg px-3 py-2 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent ${
                  langSource !== "cookie"
                    ? "font-semibold text-accent"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                <span>{tx(COPY.autoOption, uiLang)}</span>
                {langSource !== "cookie" && (
                  <span aria-hidden="true" className="text-xs text-accent">
                    ✓
                  </span>
                )}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

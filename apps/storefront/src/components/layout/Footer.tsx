import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { tx } from "@/lib/i18n";
import { langModeFromCookies } from "@/lib/lang-mode-server";
import { uiLangFromLangMode } from "@/lib/lang-mode";
import { FOOTER_NAV_GROUPS, navGroupHeading, navLabel } from "@/lib/nav/menu-config";
import { BrandLockup } from "@/components/brand/BrandLockup";
import FooterToggles from "./FooterToggles";

export default async function Footer() {
  const cookieStore = await cookies();
  const textMode = cookieStore.get("text-mode")?.value === "1";
  const langMode = langModeFromCookies(cookieStore);
  const uiLang = uiLangFromLangMode(langMode);

  return (
    <footer className="relative mt-14 border-t-4 border-double border-secondary bg-surface pb-6 sm:mt-16">
      {!textMode && (
        <div
          aria-hidden="true"
          className="brand-decoration relative h-24 overflow-hidden border-b border-border-subtle sm:h-32"
        >
          <Image
            src="/images/one-piece/voyage.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-[center_90%]"
          />
        </div>
      )}
      <div className="max-w-7xl mx-auto px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-start md:gap-12">
          <div className="min-w-0">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <BrandLockup className="text-xl sm:text-2xl" />
            </Link>
          </div>
          <div className="min-w-0">
            <p
              lang="en"
              className="brand-editorial text-2xl leading-8 tracking-[-0.025em] text-secondary sm:text-3xl sm:leading-9"
            >
              A shared language. An open sea.
            </p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "TCG data, shared standards and collector tools. Based in Cambridge, UK.",
                  ja: "TCGデータ、共通仕様、コレクター向けツール。英国ケンブリッジから。",
                  es: "Datos TCG, estándares compartidos y herramientas de colección. Desde Cambridge, Reino Unido.",
                  "zh-Hans": "TCG 数据、共享标准与收藏工具。来自英国剑桥。",
                  "zh-Hant": "TCG 資料、共享標準與收藏工具。來自英國劍橋。",
                },
                uiLang,
              )}
            </p>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-6 md:mt-9 md:grid-cols-4 md:gap-x-10">
          {FOOTER_NAV_GROUPS.map((group, index) => (
            <nav key={group.heading} aria-labelledby={`footer-group-${index}`}>
              <h2
                id={`footer-group-${index}`}
                className="mb-2 break-words border-t border-border-strong pt-4 text-sm font-semibold text-ink"
              >
                {navGroupHeading(group, uiLang)}
              </h2>
              <ul>
                {group.items.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      prefetch={false}
                      className="inline-flex min-h-11 items-center rounded-sm text-sm text-ink-muted transition-colors hover:text-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      {navLabel(item, uiLang)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-7 space-y-3 border-t border-border-subtle pt-4 text-sm text-ink-muted">
          <p lang="en" className="text-xs text-ink-faint">
            Voyage illustration: AI-created One Piece fan art for Cambridge TCG.{" "}
            <Link
              href="/legal/card-images"
              prefetch={false}
              className="underline underline-offset-4"
            >
              Artwork &amp; credits
            </Link>
          </p>
          <div
            role="group"
            aria-label={tx(
              {
                en: "Display options",
                ja: "表示設定",
                es: "Opciones de visualización",
                "zh-Hans": "显示选项",
                "zh-Hant": "顯示選項",
              },
              uiLang,
            )}
          >
            <FooterToggles
              mathLang={langMode === "math"}
              textMode={textMode}
              uiLang={uiLang}
            />
          </div>
          {uiLang !== "en" && (
            <p className="text-ink-faint">
              {tx(
                {
                  en: "",
                  ja: "ほとんどのページは、まだ英語のみです。",
                  es: "La mayoría de las páginas siguen disponibles solo en inglés.",
                  "zh-Hans": "大部分页面仍只有英文版本。",
                  "zh-Hant": "大部分頁面仍只有英文版本。",
                },
                uiLang,
              )}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span>© {new Date().getFullYear()} Cambridge TCG Ltd.</span>
            <nav
              aria-label={tx(
                {
                  en: "Legal",
                  ja: "法的情報",
                  es: "Información legal",
                  "zh-Hans": "法律信息",
                  "zh-Hant": "法律資訊",
                },
                uiLang,
              )}
              className="flex flex-wrap gap-x-4 gap-y-2"
            >
              <Link
                href="/privacy"
                prefetch={false}
                className="inline-flex min-h-11 items-center hover:text-ink transition"
              >
                {tx(
                  {
                    en: "Privacy",
                    ja: "プライバシー",
                    es: "Privacidad",
                    "zh-Hans": "隐私",
                    "zh-Hant": "私隱",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/terms"
                prefetch={false}
                className="inline-flex min-h-11 items-center hover:text-ink transition"
              >
                {tx(
                  {
                    en: "Terms",
                    ja: "利用規約",
                    es: "Términos",
                    "zh-Hans": "条款",
                    "zh-Hant": "條款",
                  },
                  uiLang,
                )}
              </Link>
              <Link
                href="/contact"
                prefetch={false}
                className="inline-flex min-h-11 items-center hover:text-ink transition"
              >
                {tx(
                  {
                    en: "Contact",
                    ja: "連絡先",
                    es: "Contacto",
                    "zh-Hans": "联系方式",
                    "zh-Hant": "聯絡",
                  },
                  uiLang,
                )}
              </Link>
            </nav>
          </div>
        </div>
      </div>
    </footer>
  );
}

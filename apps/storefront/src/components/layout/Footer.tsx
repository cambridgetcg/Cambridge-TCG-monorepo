import Link from "next/link";
import { cookies } from "next/headers";
import { tx } from "@/lib/i18n";
import { getLangState } from "@/lib/lang-mode-server";
import { FOOTER_NAV_GROUPS, navGroupHeading, navLabel } from "@/lib/nav/menu-config";
import { BrandLockup } from "@/components/brand/BrandLockup";
import FooterToggles from "./FooterToggles";

export default async function Footer() {
  const cookieStore = await cookies();
  const textMode = cookieStore.get("text-mode")?.value === "1";
  const langState = await getLangState();
  const { langMode, uiLang } = langState;

  return (
    <footer className="relative mt-16 border-t border-border-strong bg-surface pb-8">
      {!textMode && (
        <div
          aria-hidden="true"
          className="brand-decoration tech-grid-bg border-b border-border-subtle bg-page px-4 py-2.5 sm:px-6 lg:px-8"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" />
              CAMBRIDGE TCG · TERMINAL &amp; MEDIA ARCHIVE
            </span>
            <span>OPEN SPECS · DERIVED MARKET TELEMETRY · CREDITED ART</span>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8">
        <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] md:items-start md:gap-12">
          <div className="min-w-0">
            <Link
              href="/"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
            >
              <BrandLockup className="text-xl sm:text-2xl" />
            </Link>
            <p className="mt-2 font-mono text-xs text-ink-faint">
              cambridgetcg.com · Cambridge, UK
            </p>
            <nav
              aria-label="Verified Cambridge TCG channels"
              className="mt-4 flex flex-wrap gap-2"
            >
              <a
                href="https://github.com/cambridgetcg/Cambridge-TCG-monorepo"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-page px-3 py-1.5 font-mono text-[11px] text-ink-muted transition hover:border-accent hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-current">
                  <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61a3.18 3.18 0 0 0-1.33-1.76c-1.09-.74.08-.73.08-.73a2.52 2.52 0 0 1 1.84 1.24 2.56 2.56 0 0 0 3.5 1 2.56 2.56 0 0 1 .76-1.6c-2.66-.3-5.46-1.33-5.46-5.93a4.64 4.64 0 0 1 1.24-3.22 4.3 4.3 0 0 1 .12-3.18s1.01-.32 3.3 1.23a11.38 11.38 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23a4.3 4.3 0 0 1 .12 3.18 4.64 4.64 0 0 1 1.24 3.22c0 4.61-2.8 5.63-5.48 5.92a2.86 2.86 0 0 1 .82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
                </svg>
                GitHub
              </a>
              <a
                href="https://www.ebay.co.uk/usr/cambridgetcg"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-page px-3 py-1.5 font-mono text-[11px] text-ink-muted transition hover:border-accent hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                  <path d="M4 7h16l-1.5 12h-13Z" />
                  <path d="M9 7V5a3 3 0 0 1 6 0v2" />
                </svg>
                eBay UK
              </a>
              <Link
                href="/api/openapi.json"
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-page px-3 py-1.5 font-mono text-[11px] text-ink-muted transition hover:border-accent hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                  <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
                </svg>
                OpenAPI
              </Link>
              <Link
                href="/.well-known/mcp.json"
                prefetch={false}
                className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-page px-3 py-1.5 font-mono text-[11px] text-ink-muted transition hover:border-accent hover:text-ink"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-3.5 w-3.5">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M8 12h8M12 8v8" />
                </svg>
                Data MCP
              </Link>
            </nav>
          </div>
          <div className="min-w-0">
            <p className="brand-editorial text-2xl leading-8 tracking-[-0.03em] text-ink sm:text-3xl sm:leading-9">
              {tx(
                {
                  en: "Prices, odds, media & open specs.",
                  ja: "相場、確率、画廊、開かれた仕様。",
                  "zh-Hant": "行情、機率、畫廊與開放標準。",
                  "zh-Hans": "行情、概率、画廊与开放标准。",
                  es: "Precios, probabilidades, archivo visual y estándares abiertos.",
                },
                uiLang,
              )}
            </p>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Trading card pricing telemetry, data-backed infographics, credited card art, and open identity standards. Based in Cambridge, UK.",
                  ja: "トレーディングカード価格指標、データに基づくインフォグラフィック、出典明記のアート、共通仕様。英国ケンブリッジから。",
                  es: "Telemetría de precios TCG, infografías con datos reales, arte acreditado y estándares abiertos. Desde Cambridge, Reino Unido.",
                  "zh-Hans": "集换式卡牌价格数据、信息图工坊、署名画廊与开放标准。来自英国剑桥。",
                  "zh-Hant": "集換式卡牌價格數據、資訊圖表工坊、署名畫廊與開放標準。來自英國劍橋。",
                },
                uiLang,
              )}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 md:mt-10 md:grid-cols-4 md:gap-x-10">
          {FOOTER_NAV_GROUPS.map((group, index) => (
            <nav key={group.heading} aria-labelledby={`footer-group-${index}`}>
              <h2
                id={`footer-group-${index}`}
                className="mb-2 break-words border-t border-border-subtle pt-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-ink"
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

        <div className="mt-8 space-y-3 border-t border-border-subtle pt-5 text-sm text-ink-muted">
          <p className="text-xs text-ink-faint">
            {tx(
              {
                en: "Architectural vector graphics built natively with ArtCraft and original editorial illustrations created for Cambridge TCG; publisher card samples and open-access museum plates carry their source credits.",
                ja: "ArtCraftで制作したベクター図版およびCambridge TCG向けの編集用イラストを掲載しています。公式カード見本とパブリックドメインの美術館図版には、それぞれ出典を明記しています。",
                "zh-Hant": "建築級向量圖形以 ArtCraft 原生繪製，搭配為 Cambridge TCG 創作的原創編輯插畫；官方卡片樣本與開放授權博物館圖版均保留原出處署名。",
                "zh-Hans": "建筑级矢量图形由 ArtCraft 原生绘制，搭配为 Cambridge TCG 创作的原创编辑插画；官方卡牌样本与开放获取博物馆图版均标明各自出处。",
                es: "Gráficos vectoriales creados de forma nativa con ArtCraft e ilustraciones editoriales originales para Cambridge TCG; las muestras oficiales de cartas y las láminas de museo de acceso abierto conservan su crédito de origen.",
              },
              uiLang,
            )}{" "}
            <Link
              href="/legal/card-images"
              prefetch={false}
              className="text-accent underline underline-offset-4"
            >
              {tx(
                {
                  en: "Artwork & image rights",
                  ja: "画像と権利について",
                  "zh-Hant": "圖像與版權說明",
                  "zh-Hans": "图像与版权说明",
                  es: "Derechos de arte e imágenes",
                },
                uiLang,
              )}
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
              langSource={langState.source}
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
            <span className="font-mono text-xs">© {new Date().getFullYear()} Cambridge TCG Ltd.</span>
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
                href="/wholesale"
                prefetch={false}
                className="inline-flex min-h-11 items-center hover:text-ink transition"
              >
                {tx(
                  {
                    en: "For shops & wholesalers",
                    ja: "ショップ・卸売の方へ",
                    es: "Para tiendas y mayoristas",
                    "zh-Hans": "店铺与批发商",
                    "zh-Hant": "店舖及批發商",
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

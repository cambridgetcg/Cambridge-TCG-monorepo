"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import {
  INFOGRAPHIC_CATALOG,
  getInfographicBySlug,
  infographicCopy,
} from "@/lib/infographics/catalog";
import { renderInfographicSvg } from "@/lib/infographics/svg-renderer";
import {
  INFOGRAPHIC_ASPECTS,
  type InfographicAspect,
  type InfographicCategory,
  type InfographicLiveContext,
  type InfographicSlug,
  type InfographicTheme,
} from "@/lib/infographics/types";

const CATEGORIES: { id: "all" | InfographicCategory; label: Poly }[] = [
  {
    id: "all",
    label: {
      en: "All infographics",
      ja: "すべての図表",
      "zh-Hant": "全部圖表",
      "zh-Hans": "全部信息图",
      es: "Todas las infografías",
    },
  },
  {
    id: "prices",
    label: {
      en: "Prices & FX",
      ja: "相場と為替",
      "zh-Hant": "行情與匯率",
      "zh-Hans": "行情与汇率",
      es: "Precios y divisas",
    },
  },
  {
    id: "odds",
    label: {
      en: "Pull Odds",
      ja: "封入率",
      "zh-Hant": "抽卡機率",
      "zh-Hans": "抽卡概率",
      es: "Probabilidades",
    },
  },
  {
    id: "catalog",
    label: {
      en: "Catalog & Specs",
      ja: "目録と仕様",
      "zh-Hant": "目錄與標準",
      "zh-Hans": "目录与标准",
      es: "Catálogo y normas",
    },
  },
  {
    id: "art",
    label: {
      en: "Art & Media",
      ja: "アートと図版",
      "zh-Hant": "藝術與媒體",
      "zh-Hans": "艺术与媒体",
      es: "Arte y archivo",
    },
  },
];

const ASPECT_LABELS: Record<InfographicAspect, { label: Poly; hint: Poly }> = {
  "16x9": {
    label: {
      en: "16:9 Landscape",
      ja: "16:9 横長",
      "zh-Hant": "16:9 橫式",
      "zh-Hans": "16:9 横版",
      es: "16:9 Horizontal",
    },
    hint: {
      en: "X / YouTube / Slides",
      ja: "X・YouTube・資料",
      "zh-Hant": "X / YouTube / 簡報",
      "zh-Hans": "X / YouTube / 演示",
      es: "X / YouTube / Presentaciones",
    },
  },
  "4x5": {
    label: {
      en: "4:5 Portrait",
      ja: "4:5 縦長",
      "zh-Hant": "4:5 直式",
      "zh-Hans": "4:5 竖版",
      es: "4:5 Retrato",
    },
    hint: {
      en: "Instagram / Reddit Feed",
      ja: "Instagram・Reddit",
      "zh-Hant": "Instagram / Reddit 貼文",
      "zh-Hans": "Instagram / Reddit 信息流",
      es: "Instagram / Reddit",
    },
  },
  "9x16": {
    label: {
      en: "9:16 Vertical",
      ja: "9:16 縦フル",
      "zh-Hant": "9:16 全直式",
      "zh-Hans": "9:16 全竖屏",
      es: "9:16 Vertical",
    },
    hint: {
      en: "Stories / Reels / Shorts",
      ja: "ストーリーズ・ショート",
      "zh-Hant": "限時動態 / 短影片",
      "zh-Hans": "快拍 / 短视频",
      es: "Historias / Reels / Shorts",
    },
  },
};

const ASPECT_LIST: InfographicAspect[] = ["16x9", "4x5", "9x16"];

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function InfographicsStudio({
  initialSlug = "pull-rate-transparency",
  context,
  uiLang = "en",
}: {
  initialSlug?: InfographicSlug;
  context: InfographicLiveContext;
  uiLang?: UiLang;
}) {
  const [selectedSlug, setSelectedSlug] = useState<InfographicSlug>(initialSlug);
  const [aspect, setAspect] = useState<InfographicAspect>("16x9");
  const [theme, setTheme] = useState<InfographicTheme>("dark");
  const [category, setCategory] = useState<"all" | InfographicCategory>("all");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const active = getInfographicBySlug(selectedSlug) ?? INFOGRAPHIC_CATALOG[0];
  const activeCopy = infographicCopy(active, uiLang);
  const spec = INFOGRAPHIC_ASPECTS[aspect];

  const activeSvg = useMemo(
    () => renderInfographicSvg(active.slug, aspect, theme, context),
    [active.slug, aspect, theme, context],
  );
  const activePreviewUrl = useMemo(() => svgToDataUrl(activeSvg), [activeSvg]);

  const filteredCatalog = useMemo(
    () =>
      category === "all"
        ? INFOGRAPHIC_CATALOG
        : INFOGRAPHIC_CATALOG.filter((item) => item.category === category),
    [category],
  );

  const svgDownloadHref = `/api/infographics/${active.slug}?format=svg&aspect=${aspect}&theme=${theme}&download=1`;
  const pngDownloadHref = `/api/infographics/${active.slug}?format=png&aspect=${aspect}&theme=${theme}&download=1`;
  const shareApiPath = `https://cambridgetcg.com/api/infographics/${active.slug}?format=png&aspect=${aspect}&theme=${theme}`;

  async function copyText(key: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 2000);
    } catch {
      // Clipboard unavailable in restricted browser context.
    }
  }

  return (
    <div lang={uiLang} className="space-y-10">
      {/* Interactive Export Studio */}
      <section
        aria-label={tx(
          {
            en: "Infographic live studio and exporter",
            ja: "インフォグラフィック生成・書き出しスタジオ",
            "zh-Hant": "資訊圖表即時預覽與匯出工坊",
            "zh-Hans": "信息图实时预览与导出工坊",
            es: "Estudio y exportador de infografías en vivo",
          },
          uiLang,
        )}
        className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {tx(
                {
                  en: `LIVE VECTOR & PNG STUDIO · ${spec.width}×${spec.height}px`,
                  ja: `ベクター・PNG工坊・${spec.width}×${spec.height}px`,
                  "zh-Hant": `即時向量與 PNG 工坊・${spec.width}×${spec.height}px`,
                  "zh-Hans": `实时矢量与 PNG 工坊 · ${spec.width}×${spec.height}px`,
                  es: `ESTUDIO VECTORIAL Y PNG · ${spec.width}×${spec.height}px`,
                },
                uiLang,
              )}
            </p>
            <h2 className="brand-editorial mt-2 text-2xl text-ink sm:text-3xl">
              {activeCopy.title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-muted">
              {activeCopy.subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={pngDownloadHref}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
            >
              {tx(
                {
                  en: `Download PNG (${aspect})`,
                  ja: `PNGを保存（${aspect}）`,
                  "zh-Hant": `下載 PNG（${aspect}）`,
                  "zh-Hans": `下载 PNG（${aspect}）`,
                  es: `Descargar PNG (${aspect})`,
                },
                uiLang,
              )}
            </a>
            <a
              href={svgDownloadHref}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface-elevated px-4 py-2 text-sm font-semibold text-ink transition hover:border-accent hover:text-accent"
            >
              {tx(
                {
                  en: "Download SVG",
                  ja: "SVGを保存",
                  "zh-Hant": "下載 SVG",
                  "zh-Hans": "下载 SVG",
                  es: "Descargar SVG",
                },
                uiLang,
              )}
            </a>
            <button
              type="button"
              onClick={() => void copyText("url", shareApiPath)}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-subtle bg-page px-3.5 py-2 font-mono text-xs font-medium text-ink-muted transition hover:border-accent hover:text-ink"
            >
              {copiedKey === "url"
                ? tx(
                    {
                      en: "Copied PNG URL ✓",
                      ja: "PNG URLをコピー済み ✓",
                      "zh-Hant": "已複製 PNG 連結 ✓",
                      "zh-Hans": "已复制 PNG 链接 ✓",
                      es: "URL PNG copiada ✓",
                    },
                    uiLang,
                  )
                : tx(
                    {
                      en: "Copy PNG URL",
                      ja: "PNG URLをコピー",
                      "zh-Hant": "複製 PNG 連結",
                      "zh-Hans": "复制 PNG 链接",
                      es: "Copiar URL PNG",
                    },
                    uiLang,
                  )}
            </button>
          </div>
        </div>

        {/* Studio Controls */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={tx(
              {
                en: "Export aspect ratio",
                ja: "書き出し縦横比",
                "zh-Hant": "匯出比例",
                "zh-Hans": "导出比例",
                es: "Relación de aspecto de exportación",
              },
              uiLang,
            )}
          >
            <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              {tx(
                { en: "Format", ja: "比率", "zh-Hant": "比例", "zh-Hans": "比例", es: "Formato" },
                uiLang,
              )}
            </span>
            {ASPECT_LIST.map((id) => {
              const isCurrent = aspect === id;
              const aspectCopy = ASPECT_LABELS[id];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setAspect(id)}
                  aria-pressed={isCurrent}
                  className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    isCurrent
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  <span>{tx(aspectCopy.label, uiLang)}</span>
                  <span className="hidden text-[10px] opacity-80 sm:inline">
                    ({tx(aspectCopy.hint, uiLang)})
                  </span>
                </button>
              );
            })}
          </div>

          <div
            className="flex items-center gap-2"
            role="group"
            aria-label={tx(
              {
                en: "Infographic palette",
                ja: "図表の配色",
                "zh-Hant": "圖表配色",
                "zh-Hans": "图表配色",
                es: "Paleta de infografía",
              },
              uiLang,
            )}
          >
            <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">
              {tx(
                { en: "Palette", ja: "配色", "zh-Hant": "配色", "zh-Hans": "配色", es: "Paleta" },
                uiLang,
              )}
            </span>
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={`inline-flex min-h-11 items-center rounded-lg border px-3 py-1.5 font-mono text-xs font-semibold capitalize transition ${
                  theme === t
                    ? "border-accent bg-accent-wash text-accent"
                    : "border-border-subtle bg-page text-ink-muted hover:border-border-strong hover:text-ink"
                }`}
              >
                {t === "dark"
                  ? tx(
                      {
                        en: "Obsidian Dark",
                        ja: "オブシディアン（暗）",
                        "zh-Hant": "黑曜深色",
                        "zh-Hans": "黑曜深色",
                        es: "Obsidiana oscuro",
                      },
                      uiLang,
                    )
                  : tx(
                      {
                        en: "Swiss Light",
                        ja: "スイス（明）",
                        "zh-Hant": "瑞士淺色",
                        "zh-Hans": "瑞士浅色",
                        es: "Suizo claro",
                      },
                      uiLang,
                    )}
              </button>
            ))}
          </div>
        </div>

        {/* Preview Stage */}
        <div className="tech-grid-bg mt-6 flex items-center justify-center overflow-hidden rounded-xl border border-border-subtle bg-page p-4 sm:p-6">
          <figure className="w-full">
            <img
              src={activePreviewUrl}
              alt={`${activeCopy.title} — ${tx(ASPECT_LABELS[aspect].label, uiLang)}`}
              width={spec.width}
              height={spec.height}
              className={`mx-auto h-auto rounded-lg border border-border-subtle shadow-sm ${
                aspect === "16x9"
                  ? "w-full max-w-5xl"
                  : aspect === "4x5"
                    ? "w-full max-w-lg"
                    : "w-full max-w-sm"
              }`}
            />
            <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3 text-xs text-ink-muted">
              <span className="font-mono">
                {tx(
                  {
                    en: "Data basis:",
                    ja: "根拠データ：",
                    "zh-Hant": "數據依據：",
                    "zh-Hans": "数据依据：",
                    es: "Base de datos:",
                  },
                  uiLang,
                )}{" "}
                {active.dataBasis}
              </span>
              <Link
                href={active.sourcePath}
                prefetch={false}
                className="font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                {activeCopy.sourceLabel} →
              </Link>
            </figcaption>
          </figure>
        </div>
      </section>

      {/* Catalog Selector Grid */}
      <section aria-labelledby="infographics-library-heading" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
              {tx(
                {
                  en: `CONTENT LIBRARY · ${INFOGRAPHIC_CATALOG.length} DATA VISUALS`,
                  ja: `収録ライブラリ・${INFOGRAPHIC_CATALOG.length}種の図表`,
                  "zh-Hant": `圖表館藏・${INFOGRAPHIC_CATALOG.length}款數據視覺`,
                  "zh-Hans": `图表馆藏 · ${INFOGRAPHIC_CATALOG.length}款数据视觉`,
                  es: `BIBLIOTECA DE CONTENIDO · ${INFOGRAPHIC_CATALOG.length} GRÁFICOS`,
                },
                uiLang,
              )}
            </p>
            <h2 id="infographics-library-heading" className="brand-editorial mt-1 text-2xl text-ink">
              {tx(
                {
                  en: "Choose an infographic template",
                  ja: "インフォグラフィックを選ぶ",
                  "zh-Hant": "選擇資訊圖表模板",
                  "zh-Hans": "选择信息图模板",
                  es: "Elige una plantilla de infografía",
                },
                uiLang,
              )}
            </h2>
          </div>

          <div
            className="flex flex-wrap gap-2"
            role="tablist"
            aria-label={tx(
              {
                en: "Filter infographics by topic",
                ja: "テーマ別に図表を絞り込む",
                "zh-Hant": "按主題篩選圖表",
                "zh-Hans": "按主题筛选信息图",
                es: "Filtrar infografías por tema",
              },
              uiLang,
            )}
          >
            {CATEGORIES.map((cat) => {
              const activeTab = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab}
                  onClick={() => setCategory(cat.id)}
                  className={`inline-flex min-h-11 items-center rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab
                      ? "border-accent bg-accent-wash text-accent"
                      : "border-border-subtle bg-surface text-ink-muted hover:border-border-strong hover:text-ink"
                  }`}
                >
                  {tx(cat.label, uiLang)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredCatalog.map((item) => {
            const copy = infographicCopy(item, uiLang);
            const isSelected = item.slug === active.slug;
            const thumbUrl = svgToDataUrl(
              renderInfographicSvg(item.slug, "16x9", theme, context),
            );
            return (
              <article
                key={item.slug}
                className={`tech-card-frame flex flex-col overflow-hidden rounded-xl transition ${
                  isSelected ? "ring-2 ring-accent" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedSlug(item.slug)}
                  className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent"
                >
                  <div className="border-b border-border-subtle bg-page p-2.5">
                    <img
                      src={thumbUrl}
                      alt={`${copy.title} preview`}
                      width={1600}
                      height={900}
                      loading="lazy"
                      className="h-auto w-full rounded border border-border-subtle"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">
                        {copy.categoryLabel}
                      </span>
                      {isSelected && (
                        <span className="rounded border border-accent bg-accent-wash px-2 py-0.5 font-mono text-[10px] font-semibold text-accent">
                          {tx(
                            {
                              en: "ACTIVE IN STUDIO",
                              ja: "表示中",
                              "zh-Hant": "工坊檢視中",
                              "zh-Hans": "工坊预览中",
                              es: "ACTIVA EN EL ESTUDIO",
                            },
                            uiLang,
                          )}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-ink">{copy.title}</h3>
                    <p className="mt-1.5 text-sm leading-6 text-ink-muted">{copy.subtitle}</p>
                  </div>
                </button>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-page/60 px-5 py-3">
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded border border-border-subtle bg-surface px-2 py-0.5 font-mono text-[10px] text-ink-faint"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-semibold">
                    <a
                      href={`/api/infographics/${item.slug}?format=png&aspect=16x9&theme=${theme}&download=1`}
                      className="text-accent underline underline-offset-4 hover:text-accent-strong"
                    >
                      PNG ↓
                    </a>
                    <a
                      href={`/api/infographics/${item.slug}?format=svg&aspect=16x9&theme=${theme}&download=1`}
                      className="text-ink-muted underline underline-offset-4 hover:text-ink"
                    >
                      SVG ↓
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

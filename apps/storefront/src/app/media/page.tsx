import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import {
  EDITORIAL_ARTWORKS,
  EDITORIAL_MEDIA_DISCLOSURE_I18N,
  MUSEUM_ARCHIVE_PLATES,
  editorialArtworkCopy,
} from "@/content/art/media";
import OnePieceCards from "@/components/home/OnePieceCards";
import { getGalleryPieces, type GalleryPiece } from "@/lib/cards/gallery";
import { getNamedHands } from "@/lib/cards/artists";
import { INFOGRAPHIC_CATALOG, infographicCopy } from "@/lib/infographics/catalog";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  const title = tx(
    {
      en: "TCG Media, Card Art & Visual Archive — Cambridge TCG",
      ja: "TCGメディア・カードアート書庫 — Cambridge TCG",
      "zh-Hant": "TCG媒體、卡片藝術與視覺館藏｜Cambridge TCG",
      "zh-Hans": "TCG媒体、卡牌艺术与视觉馆藏 · Cambridge TCG",
      es: "Medios TCG, arte de cartas y archivo visual — Cambridge TCG",
    },
    uiLang,
  );
  const description = tx(
    {
      en: "Original tech-editorial trading card artwork, credited official card samples, parallel-art vault pieces, named illustrators, open-access museum printmaking plates, and downloadable infographics.",
      ja: "オリジナルの構造イラスト、出典明記の公式カード見本、パラレル図版、絵師の記録、美術館オープンアクセスの木版画、書き出せるインフォグラフィックをまとめた視覚書庫です。",
      "zh-Hant": "原創技術編輯插畫、署名官方卡樣、異圖館藏、記名繪師、博物館開放授權木版畫圖版，以及可下載資訊圖表。",
      "zh-Hans": "原创技术编辑插画、署名官方卡样、异画馆藏、记名画师、博物馆开放获取木版画图版，以及可下载信息图。",
      es: "Ilustraciones editoriales originales, muestras oficiales acreditadas, piezas de arte paralelo, ilustradores con nombre, láminas de museo de acceso abierto e infografías descargables.",
    },
    uiLang,
  );
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [SHARE_CARD],
    },
    other: audienceMetadata("consumer", ["media", "art", "culture", "cards"]),
  };
}

export default async function MediaArchivePage() {
  let parallelPieces: GalleryPiece[] = [];
  let namedHandsCount: number | null = null;
  const uiLang = await getUiLang();

  try {
    const [pieces, hands] = await Promise.all([
      getGalleryPieces(8).catch(() => [] as GalleryPiece[]),
      getNamedHands().catch(() => null),
    ]);
    parallelPieces = pieces;
    if (hands) namedHandsCount = hands.length;
  } catch {
    // Database may not be reachable in offline builds; curated local media still renders.
  }

  return (
    <PageLayout width="wide" className="space-y-12">
      <Audience kind="consumer" contexts={["media", "art", "culture", "cards"]} />
      <PageHeader
        title={tx(
          {
            en: "TCG Media & Art Vault",
            ja: "TCGメディア・アート書庫",
            "zh-Hant": "TCG媒體與藝術館藏",
            "zh-Hans": "TCG媒体与艺术馆藏",
            es: "Archivo visual y de arte TCG",
          },
          uiLang,
        )}
        size="large"
        description={tx(
          {
            en: "Where trading card craftsmanship meets market telemetry: bespoke editorial illustrations, credited official card samples, parallel-art pulls, named illustrators, and open-access printmaking plates.",
            ja: "カードの印刷技法と相場指標が出会う場所。オリジナル編集図版、出典明記の公式カード見本、パラレル標本、絵師たちの記録、美術館オープンアクセスの木版画を並べています。",
            "zh-Hant": "當卡片工藝遇見市場指標：原創編輯插畫、署名官方卡樣、異圖標本、記名繪師名錄，以及開放授權版畫圖版。",
            "zh-Hans": "当卡牌工艺遇见市场数据：原创编辑插画、署名官方卡样、异画标本、记名画师名录，以及开放获取版画图版。",
            es: "Donde el oficio de las cartas se encuentra con la telemetría del mercado: ilustraciones editoriales propias, muestras oficiales acreditadas, arte paralelo, ilustradores con nombre y láminas de imprenta de acceso abierto.",
          },
          uiLang,
        )}
        provenance={
          <Provenance
            kind={parallelPieces.length > 0 ? "synced" : "snapshot"}
            by="Cambridge TCG editorial media & museum records"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/infographics"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
            >
              {tx(
                {
                  en: "Open Infographics Studio →",
                  ja: "インフォグラフィック工坊 →",
                  "zh-Hant": "打開資訊圖表工坊 →",
                  "zh-Hans": "打开信息图工坊 →",
                  es: "Abrir Estudio de infografías →",
                },
                uiLang,
              )}
            </Link>
            <Link
              href="/artists"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
            >
              {namedHandsCount !== null
                ? tx(
                    {
                      en: `Named Illustrators (${namedHandsCount}) →`,
                      ja: `絵師たち（${namedHandsCount}名） →`,
                      "zh-Hant": `記名繪師（${namedHandsCount}位） →`,
                      "zh-Hans": `记名画师（${namedHandsCount}位） →`,
                      es: `Ilustradores con nombre (${namedHandsCount}) →`,
                    },
                    uiLang,
                  )
                : tx(
                    {
                      en: "Named Illustrators →",
                      ja: "絵師たち →",
                      "zh-Hant": "記名繪師 →",
                      "zh-Hans": "记名画师 →",
                      es: "Ilustradores con nombre →",
                    },
                    uiLang,
                  )}
            </Link>
          </div>
        }
      />

      {/* 1. Bespoke Tech-Editorial Art Series */}
      <section lang={uiLang} aria-labelledby="editorial-art-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "SERIES 01 · CAMBRIDGE TCG ORIGINAL ARTWORK",
                  ja: "SERIES 01・Cambridge TCG オリジナル図版",
                  "zh-Hant": "SERIES 01・Cambridge TCG 原創圖版",
                  "zh-Hans": "SERIES 01 · Cambridge TCG 原创图版",
                  es: "SERIE 01 · ARTE ORIGINAL DE CAMBRIDGE TCG",
                },
                uiLang,
              )}
            </p>
            <h2 id="editorial-art-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
              {tx(
                {
                  en: "Tech-editorial visual plates",
                  ja: "構造編集プレート",
                  "zh-Hant": "技術編輯視覺圖版",
                  "zh-Hans": "技术编辑视觉图版",
                  es: "Láminas visuales técnico-editoriales",
                },
                uiLang,
              )}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-5 text-ink-faint">
            {tx(EDITORIAL_MEDIA_DISCLOSURE_I18N, uiLang)}
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {EDITORIAL_ARTWORKS.map((art) => {
            const copy = editorialArtworkCopy(art, uiLang);
            return (
              <figure
                key={art.id}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
              >
                <div className="relative aspect-[16/9] overflow-hidden border-b border-border-subtle bg-page">
                  <Image
                    src={art.src}
                    alt={art.alt}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <span className="absolute right-3 top-3 rounded border border-border-strong bg-page/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink">
                    {art.aspectLabel} · {art.width}×{art.height}
                  </span>
                </div>
                <figcaption className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                      {copy.category}
                    </span>
                    <div className="flex items-center gap-1" aria-hidden="true">
                      {art.palette.map((hex) => (
                        <span
                          key={hex}
                          className="h-3 w-3 rounded-full border border-border-strong"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold text-ink">{copy.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-ink-muted">{copy.subtitle}</p>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-4 text-xs">
                    <span className="font-mono text-ink-faint">{copy.credit}</span>
                    <Link
                      href={art.relatedHref}
                      prefetch={false}
                      className="font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
                    >
                      {copy.relatedLabel} →
                    </Link>
                  </div>
                </figcaption>
              </figure>
            );
          })}
        </div>
      </section>

      {/* 2. Credited Official Card Samples */}
      <OnePieceCards uiLang={uiLang} />

      {/* 3. Live Parallel-Art Wall (DB-backed when available) */}
      {parallelPieces.length > 0 && (
        <section lang={uiLang} aria-labelledby="parallel-wall-heading" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border-subtle pt-8">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-secondary">
                {tx(
                  {
                    en: "SERIES 03 · PARALLEL & SPECIAL ART PRINTS",
                    ja: "SERIES 03・パラレル・特別仕様カード",
                    "zh-Hant": "SERIES 03・異圖與特別版卡樣",
                    "zh-Hans": "SERIES 03 · 异画与特别版卡样",
                    es: "SERIE 03 · IMPRESIONES PARALELAS Y ARTE ESPECIAL",
                  },
                  uiLang,
                )}
              </p>
              <h2 id="parallel-wall-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
                {tx(
                  {
                    en: "Official parallel-art specimens",
                    ja: "公式パラレルカード標本",
                    "zh-Hant": "官方異圖標本",
                    "zh-Hans": "官方异画标本",
                    es: "Muestras oficiales de arte paralelo",
                  },
                  uiLang,
                )}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
                {tx(
                  {
                    en: "Live official sample printings from the cleared card-image vault. Every piece renders its rightsholder copyright line and illustrator credit where recorded.",
                    ja: "公開確認済みのカード画像アーカイブから届いた公式見本です。権利表記と、記録されている絵師名をすべて添えています。",
                    "zh-Hant": "來自已核准圖庫的官方印刷標本；每張皆保留版權聲明與有紀錄的繪師署名。",
                    "zh-Hans": "来自已核准图库的官方印刷样本；每张均保留版权声明及已记录的画师署名。",
                    es: "Muestras oficiales en vivo del archivo autorizado de imágenes. Cada pieza muestra su línea de derechos y crédito de ilustrador cuando consta.",
                  },
                  uiLang,
                )}
              </p>
            </div>
            <Link
              href="/artists"
              prefetch={false}
              className="text-sm font-semibold text-accent underline underline-offset-4 hover:text-accent-strong"
            >
              {tx(
                {
                  en: "Browse all named illustrators →",
                  ja: "絵師一覧を見る →",
                  "zh-Hant": "瀏覽全部記名繪師 →",
                  "zh-Hans": "浏览全部记名画师 →",
                  es: "Ver todos los ilustradores con nombre →",
                },
                uiLang,
              )}
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {parallelPieces.map((piece) => (
              <figure
                key={piece.sku}
                className="tech-card-frame flex flex-col overflow-hidden rounded-xl p-4"
              >
                <Link
                  href={`/prices/search?game=op&q=${encodeURIComponent(`${piece.set_code}-${piece.card_number}`)}`}
                  prefetch={false}
                  className="block rounded-lg border border-border-subtle bg-page p-2"
                >
                  <img
                    src={piece.image_url}
                    alt={piece.name ? `${piece.name} (${piece.set_code}-${piece.card_number})` : `${piece.set_code}-${piece.card_number}`}
                    loading="lazy"
                    className="mx-auto aspect-[600/838] w-full max-w-[220px] object-contain"
                  />
                </Link>
                <figcaption className="mt-3 flex flex-1 flex-col">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-wider text-accent">
                    <span>{piece.set_code}-{piece.card_number}</span>
                    <span>{piece.variant_label}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-ink">
                    {piece.name ?? `${piece.set_code}-${piece.card_number}`}
                  </h3>
                  {piece.artist && (
                    <p className="mt-0.5 text-xs text-secondary">Illust: {piece.artist}</p>
                  )}
                  <p className="mt-auto pt-2 font-mono text-[10px] leading-4 text-ink-faint">
                    {piece.attribution}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* 4. Open-Access Museum Printmaking Lineage */}
      <section lang={uiLang} aria-labelledby="museum-plates-heading" className="space-y-5 border-t border-border-subtle pt-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-warning">
              {tx(
                {
                  en: "SERIES 04 · PUBLIC-DOMAIN PRINTMAKING LINEAGE",
                  ja: "SERIES 04・パブリックドメイン版画の系譜",
                  "zh-Hant": "SERIES 04・公有領域版畫脈絡",
                  "zh-Hans": "SERIES 04 · 公有领域版画脉络",
                  es: "SERIE 04 · LINAJE DE IMPRENTA EN DOMINIO PÚBLICO",
                },
                uiLang,
              )}
            </p>
            <h2 id="museum-plates-heading" className="brand-editorial mt-1 text-2xl text-ink sm:text-3xl">
              {tx(
                {
                  en: "Museum plates behind the cards",
                  ja: "カードの奥にある美術館図版",
                  "zh-Hant": "卡片背後的博物館版畫",
                  "zh-Hans": "卡牌背后的博物馆版画",
                  es: "Láminas de museo detrás de las cartas",
                },
                uiLang,
              )}
            </h2>
            <p className="mt-1 max-w-2xl text-sm leading-6 text-ink-muted">
              {tx(
                {
                  en: "Open-access Japanese woodblock prints from The Met, Art Institute of Chicago, and Cleveland Museum of Art — the craft lineage connecting 18th-century mica grounds to modern holofoils.",
                  ja: "メトロポリタン美術館、シカゴ美術館、クリーブランド美術館のオープンアクセス浮世絵図版。18世紀の雲母摺りから現代のホログラム箔まで続く印刷の系譜です。",
                  "zh-Hant": "來自大都會藝術博物館、芝加哥藝術博物館與克里夫蘭藝術博物館的開放授權日本木版畫，連接18世紀雲母摺與現代閃膜工藝。",
                  "zh-Hans": "来自大都会艺术博物馆、芝加哥艺术博物馆与克利夫兰艺术博物馆的开放获取日本木版画，连接18世纪云母摺与现代全息闪膜工艺。",
                  es: "Xilografías japonesas de acceso abierto del Met, el Art Institute of Chicago y el Cleveland Museum of Art: el linaje artesanal que une los fondos de mica del siglo XVIII con el holofoil moderno.",
                },
                uiLang,
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-4 text-sm">
            <Link href="/culture" prefetch={false} className="text-accent underline underline-offset-4">
              {tx(
                {
                  en: "Culture floor plan →",
                  ja: "文化の部屋案内 →",
                  "zh-Hant": "文化展廳導覽 →",
                  "zh-Hans": "文化展厅导览 →",
                  es: "Plano de cultura →",
                },
                uiLang,
              )}
            </Link>
            <Link href="/gallery-next-door" prefetch={false} className="text-accent underline underline-offset-4">
              {tx(
                {
                  en: "Artbitrage gallery →",
                  ja: "隣の画廊（Artbitrage） →",
                  "zh-Hant": "鄰家畫廊（Artbitrage） →",
                  "zh-Hans": "隔壁画廊（Artbitrage） →",
                  es: "Galería Artbitrage →",
                },
                uiLang,
              )}
            </Link>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MUSEUM_ARCHIVE_PLATES.map((plate) => (
            <figure
              key={plate.id}
              className="tech-card-frame flex flex-col overflow-hidden rounded-xl"
            >
              <Link
                href={plate.href}
                prefetch={false}
                className="relative block aspect-[4/5] overflow-hidden border-b border-border-subtle bg-page"
              >
                <Image
                  src={plate.src}
                  alt={plate.alt}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                  className="object-cover"
                />
              </Link>
              <figcaption className="flex flex-1 flex-col p-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-warning">
                  {plate.date} · {plate.institution}
                </p>
                <h3 className="mt-1.5 text-sm font-semibold text-ink">{plate.title}</h3>
                <p className="mt-0.5 text-xs text-ink-muted">{plate.artist}</p>
                <p className="mt-auto pt-3 font-mono text-[10px] text-ink-faint">{plate.rights}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* 5. Infographics Cross-Link Strip */}
      <section
        lang={uiLang}
        aria-labelledby="media-infographics-strip"
        className="rounded-xl border border-border-subtle bg-surface p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent">
              {tx(
                {
                  en: "EXPORTABLE DATA GRAPHICS",
                  ja: "書き出せるデータ図版",
                  "zh-Hant": "可匯出數據圖表",
                  "zh-Hans": "可导出数据图表",
                  es: "GRÁFICOS DE DATOS EXPORTABLES",
                },
                uiLang,
              )}
            </p>
            <h2 id="media-infographics-strip" className="brand-editorial mt-1 text-2xl text-ink">
              {tx(
                {
                  en: "Turn live Cambridge TCG data into shareable graphics",
                  ja: "Cambridge TCGの実測データを共有用グラフィックに",
                  "zh-Hant": "將 Cambridge TCG 即時數據化為可分享圖表",
                  "zh-Hans": "把 Cambridge TCG 实时数据化为可分享图表",
                  es: "Convierte datos en vivo de Cambridge TCG en gráficos compartibles",
                },
                uiLang,
              )}
            </h2>
          </div>
          <Link
            href="/infographics"
            prefetch={false}
            className="inline-flex min-h-11 items-center rounded-lg bg-highlight px-4 py-2 text-sm font-semibold text-ink-on-highlight transition hover:opacity-90"
          >
            {tx(
              {
                en: "Launch Infographics Studio →",
                ja: "インフォグラフィック工坊を開く →",
                "zh-Hant": "啟動資訊圖表工坊 →",
                "zh-Hans": "启动信息图工坊 →",
                es: "Abrir Estudio de infografías →",
              },
              uiLang,
            )}
          </Link>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {INFOGRAPHIC_CATALOG.map((item) => {
            const copy = infographicCopy(item, uiLang);
            return (
              <Link
                key={item.slug}
                href={`/infographics?slug=${item.slug}`}
                prefetch={false}
                className="rounded-lg border border-border-subtle bg-page p-4 transition hover:border-accent"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-accent">
                  {copy.categoryLabel}
                </p>
                <p className="mt-1 text-sm font-semibold text-ink">{copy.title}</p>
                <p className="mt-1 font-mono text-[11px] text-ink-faint">16:9 · 4:5 · 9:16 PNG/SVG</p>
              </Link>
            );
          })}
        </div>
      </section>
    </PageLayout>
  );
}

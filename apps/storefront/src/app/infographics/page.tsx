import type { Metadata } from "next";
import Link from "next/link";
import { tx } from "@/lib/i18n";
import { getUiLang } from "@/lib/lang-mode-server";
import { PageLayout } from "@/lib/ui/PageLayout";
import { PageHeader } from "@/lib/ui/PageHeader";
import { Audience, audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { SHARE_CARD } from "@/lib/share-card";
import {
  INFOGRAPHIC_CATALOG,
  isInfographicSlug,
} from "@/lib/infographics/catalog";
import {
  readPublicMarketTelemetry,
  telemetryToInfographicContext,
} from "@/lib/prices/public-telemetry";
import { getDisplayCurrency } from "@/lib/fx/currency-server";
import { InfographicsStudio } from "@/components/infographics/InfographicsStudio";
import { DataPlatformCtaStrip } from "@/components/tools/DataPlatformCtaStrip";
import type { InfographicSlug } from "@/lib/infographics/types";

export async function generateMetadata(): Promise<Metadata> {
  const uiLang = await getUiLang();
  const title = tx(
    {
      en: "TCG Infographics & Export Studio — Cambridge TCG",
      ja: "TCGインフォグラフィック工坊・書き出し — Cambridge TCG",
      "zh-Hant": "TCG資訊圖表與匯出工坊｜Cambridge TCG",
      "zh-Hans": "TCG信息图与导出工坊 · Cambridge TCG",
      es: "Estudio de infografías y exportación TCG — Cambridge TCG",
    },
    uiLang,
  );
  const description = tx(
    {
      en: "Data-driven trading card infographics — pull-rate disclosure matrices, JP/EU/US FX corridors, booster box odds, universal SKU blueprints, and card-art print lineage. Export crisp PNG and SVG in 16:9, 4:5, and 9:16.",
      ja: "データに基づくトレーディングカードのインフォグラフィック。封入率開示一覧、日欧米の為替コリドー、ボックス確率、共通SKU構造、カード印刷の系譜を16:9・4:5・9:16のPNG/SVGで書き出せます。",
      "zh-Hant": "基於真實數據的TCG資訊圖表：封入率公開矩陣、日歐美匯率走廊、補充盒機率、共通SKU藍圖與印刷脈絡。支援16:9、4:5、9:16高清PNG與SVG匯出。",
      "zh-Hans": "基于真实数据的TCG信息图：封入率披露矩阵、日欧美汇率走廊、补充盒概率、通用SKU蓝图与印刷脉络。支持16:9、4:5、9:16高清PNG与SVG导出。",
      es: "Infografías de cartas basadas en datos reales: transparencia de probabilidades, corredor cambiario JP/UE/EE. UU., probabilidades por caja, SKU universal y linaje de imprenta en PNG y SVG 16:9, 4:5 y 9:16.",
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
    other: audienceMetadata("consumer", ["infographics", "prices", "odds", "media"]),
  };
}

export default async function InfographicsPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string | string[] }>;
}) {
  const sp = await searchParams;
  const rawSlug = Array.isArray(sp.slug) ? sp.slug[0] : sp.slug;
  const initialSlug: InfographicSlug =
    rawSlug && isInfographicSlug(rawSlug) ? rawSlug : INFOGRAPHIC_CATALOG[0].slug;

  const [telemetry, displayCurrency, uiLang] = await Promise.all([
    readPublicMarketTelemetry(),
    getDisplayCurrency().catch(() => "GBP" as const),
    getUiLang(),
  ]);
  const liveCtx = telemetryToInfographicContext(telemetry, displayCurrency);

  return (
    <PageLayout width="wide" className="space-y-10">
      <Audience kind="consumer" contexts={["infographics", "prices", "odds", "media"]} />
      <PageHeader
        title={tx(
          {
            en: "TCG Infographics Studio",
            ja: "TCGインフォグラフィック工坊",
            "zh-Hant": "TCG資訊圖表工坊",
            "zh-Hans": "TCG信息图工坊",
            es: "Estudio de infografías TCG",
          },
          uiLang,
        )}
        size="large"
        description={tx(
          {
            en: "Publication-ready trading card infographics backed by live ECB FX rates, observed catalog records, and Cambridge TCG's 13-game pull-rate dossier. Export crisp SVG or PNG in 16:9, 4:5, and 9:16.",
            ja: "ECB為替レート、実測目録レコード、13タイトルの封入率まとめをもとにしたインフォグラフィックです。16:9・4:5・9:16のSVGやPNGをそのまま書き出せます。",
            "zh-Hant": "以即時ECB匯率、實測目錄紀錄與Cambridge TCG 13款遊戲封入率檔案生成的發佈級資訊圖表。可匯出16:9、4:5、9:16清晰SVG或PNG。",
            "zh-Hans": "基于实时ECB汇率、实测目录记录与Cambridge TCG 13款游戏封入率档案生成的发布级信息图。可导出16:9、4:5、9:16高清SVG或PNG。",
            es: "Infografías listas para publicar basadas en tipos del BCE en vivo, registros de catálogo observados y el informe de probabilidades de 13 juegos de Cambridge TCG. Exporta SVG o PNG nítidos en 16:9, 4:5 y 9:16.",
          },
          uiLang,
        )}
        provenance={
          <Provenance
            kind={telemetry.derivedStatus === "live" ? "synced" : "computed"}
            by="Cambridge TCG live telemetry & pulls dossier"
          />
        }
        action={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/media"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-border-strong bg-surface px-4 py-2 text-sm font-medium text-ink transition hover:border-accent hover:text-accent"
            >
              {tx(
                {
                  en: "Media & Art Archive →",
                  ja: "メディア・アート書庫 →",
                  "zh-Hant": "媒體與藝術館藏 →",
                  "zh-Hans": "媒体与艺术馆藏 →",
                  es: "Archivo visual y de arte →",
                },
                uiLang,
              )}
            </Link>
            <Link
              href="/prices"
              prefetch={false}
              className="inline-flex min-h-11 items-center rounded-lg border border-accent bg-accent-wash px-4 py-2 text-sm font-semibold text-accent transition hover:text-accent-strong"
            >
              {tx(
                {
                  en: "Live Price Desk →",
                  ja: "相場デスク →",
                  "zh-Hant": "即時行情桌面 →",
                  "zh-Hans": "实时行情工作台 →",
                  es: "Mesa de precios →",
                },
                uiLang,
              )}
            </Link>
          </div>
        }
      />

      <InfographicsStudio initialSlug={initialSlug} context={liveCtx} uiLang={uiLang} />

      <section
        lang={uiLang}
        aria-labelledby="infographic-rights-heading"
        className="rounded-xl border border-border-subtle bg-surface p-5 sm:p-6"
      >
        <h2
          id="infographic-rights-heading"
          className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-accent"
        >
          {tx(
            {
              en: "OPEN VISUAL RIGHTS & SUBSTRATE HONESTY",
              ja: "開かれた図版権利とデータの正直さ",
              "zh-Hant": "開放圖版權利與數據誠實原則",
              "zh-Hans": "开放图版权利与数据诚实原则",
              es: "DERECHOS VISUALES ABIERTOS Y HONESTIDAD DE DATOS",
            },
            uiLang,
          )}
        </h2>
        <div className="mt-3 grid gap-4 text-sm leading-6 text-ink-muted md:grid-cols-3">
          <p>
            <strong className="text-ink">
              {tx(
                {
                  en: "Zero synthetic prices:",
                  ja: "架空の価格は置きません：",
                  "zh-Hant": "零虛構價格：",
                  "zh-Hans": "零虚构价格：",
                  es: "Cero precios sintéticos:",
                },
                uiLang,
              )}
            </strong>{" "}
            {tx(
              {
                en: "Every FX rate carries its ECB date, every pull rate names its basis and confidence, and staged derived indices say so explicitly instead of substituting mock numbers.",
                ja: "為替レートにはECBの日付を、封入率には根拠と信頼度を明記し、準備中の派生指数も仮数値で埋めずその状態をそのまま記しています。",
                "zh-Hant": "每筆匯率皆標註ECB日期、每項封入率均載明依據與信心層級，準備中的衍生指數亦如實標示狀態而不填補模擬數值。",
                "zh-Hans": "每条汇率都附ECB日期，每项封入率都注明依据与置信度，尚未启用的衍生指数也如实标明状态，绝不填充模拟数值。",
                es: "Cada tipo de cambio muestra su fecha del BCE, cada tasa de apertura indica su base y confianza, y los índices en preparación lo declaran sin sustituir cifras ficticias.",
              },
              uiLang,
            )}
          </p>
          <p>
            <strong className="text-ink">
              {tx(
                {
                  en: "Safe to share on social:",
                  ja: "SNS共有も安心：",
                  "zh-Hant": "適合社群安心轉載：",
                  "zh-Hans": "适合社交平台安全分享：",
                  es: "Listas para compartir en redes:",
                },
                uiLang,
              )}
            </strong>{" "}
            {tx(
              {
                en: "Exported SVG and PNG cards use Cambridge-authored vector graphics only — never third-party publisher card artwork without credit.",
                ja: "書き出されるSVG・PNGはCambridge TCG自作のベクター図版のみで構成され、無断の公式カード絵柄は含みません。",
                "zh-Hant": "匯出的SVG與PNG圖卡僅使用Cambridge TCG自製向量圖形，不含未經署名的第三方官方卡圖。",
                "zh-Hans": "导出的SVG和PNG图卡仅包含Cambridge TCG原创矢量图形，绝不包含未经署名的第三方官方卡图。",
                es: "Las tarjetas SVG y PNG exportadas usan únicamente gráficos vectoriales propios de Cambridge TCG, nunca arte de editoriales sin crédito.",
              },
              uiLang,
            )}
          </p>
          <p>
            <strong className="text-ink">
              {tx(
                {
                  en: "Direct HTTP API:",
                  ja: "直接取得HTTP API：",
                  "zh-Hant": "直接存取 HTTP API：",
                  "zh-Hans": "直接调用 HTTP API：",
                  es: "API HTTP directa:",
                },
                uiLang,
              )}
            </strong>{" "}
            {tx(
              {
                en: "Fetch any graphic programmatically at",
                ja: "ニュースレターやダッシュボードからは次のURLで直接取得できます：",
                "zh-Hant": "可透過程式存取以下路徑以嵌入電子報、貼文或儀表板：",
                "zh-Hans": "可通过程序调用以下路径，嵌入通讯、帖子或看板：",
                es: "Obtén cualquier gráfico de forma programática en",
              },
              uiLang,
            )}{" "}
            <code className="font-mono text-xs text-accent">
              /api/infographics/[slug]?format=png&amp;aspect=16x9
            </code>{" "}
            {tx(
              {
                en: "for newsletters, threads, and dashboards.",
                ja: "",
                "zh-Hant": "",
                "zh-Hans": "",
                es: "para boletines, hilos y paneles.",
              },
              uiLang,
            )}
          </p>
        </div>
      </section>

      <DataPlatformCtaStrip context="infographics" uiLang={uiLang} />
    </PageLayout>
  );
}

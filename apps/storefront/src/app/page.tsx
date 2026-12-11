import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import HomeLanding from "@/components/home/HomeLanding";
import { tx } from "@/lib/i18n";
import { getUiLang, langStateFromRequest } from "@/lib/lang-mode-server";
import { audienceMetadata } from "@/lib/ui/Audience";
import { Provenance } from "@/lib/ui/Provenance";
import { PLATFORM } from "@/content/platform";
import { displayCurrencyFromCookies } from "@/lib/fx/currency-server";
import {
  readPublicMarketTelemetry,
  telemetryToInfographicContext,
} from "@/lib/prices/public-telemetry";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getUiLang();
  return {
    title: tx(
      {
        en: PLATFORM.title,
        ja: "Cambridge TCG — 開かれたTCGデータ基盤",
        "zh-Hant": "Cambridge TCG｜開放的TCG資料基礎設施",
        "zh-Hans": "Cambridge TCG · 开放的TCG数据基础设施",
        es: "Cambridge TCG — infraestructura abierta de datos TCG",
      },
      lang,
    ),
    description: tx(
      {
        en: PLATFORM.description,
        ja: "カード識別、画像権利、相場指標、市場データのためのオープンソース基盤と共通仕様をケンブリッジから。",
        "zh-Hant": "為卡片識別、圖像版權、行情指標與市場資料打造開放原始碼工具與共通標準。",
        "zh-Hans": "为卡牌识别、图像版权、行情指标与市场数据打造开源工具与通用标准。",
        es: "Herramientas de código abierto y estándares compartidos para identidad de cartas, imágenes, precios y datos de mercado.",
      },
      lang,
    ),
    other: audienceMetadata("consumer", ["home", "collector", "player"]),
  };
}

export default async function Home() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const { uiLang } = langStateFromRequest(cookieStore, headerStore);
  const displayCurrency = displayCurrencyFromCookies(cookieStore);
  const telemetry = await readPublicMarketTelemetry().catch(() => undefined);
  const infographicContext = telemetry
    ? telemetryToInfographicContext(telemetry, displayCurrency)
    : undefined;

  return (
    <HomeLanding
      uiLang={uiLang}
      textMode={cookieStore.get("text-mode")?.value === "1"}
      telemetry={telemetry}
      infographicContext={infographicContext}
      provenance={<Provenance kind="computed" by="registered game catalog" />}
    />
  );
}

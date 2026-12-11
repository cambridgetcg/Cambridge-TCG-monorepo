import Link from "next/link";
import { DATA_FOUNDATIONS } from "@/content/platform";
import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";
import { Icon } from "@/lib/ui/Icon";

const FOUNDATION_I18N: Record<string, { title: Poly; purpose: Poly; status: Poly }> = {
  sku: {
    title: { en: "SKU & identity", ja: "SKUと識別", "zh-Hant": "SKU與識別", "zh-Hans": "SKU与识别", es: "SKU e identidad" },
    purpose: {
      en: "Give each printing a clear, traceable identity.",
      ja: "一枚ごとの版に、辿れる明確な識別子を与える。",
      "zh-Hant": "為每張不同印刷版本提供清晰可追溯的身份。",
      "zh-Hans": "为每个印刷版本赋予清晰可追溯的身份标识。",
      es: "Dar a cada impresión una identidad clara y trazable.",
    },
    status: {
      en: "Foundation implemented",
      ja: "基盤実装済み",
      "zh-Hant": "基礎已實作",
      "zh-Hans": "基础已实现",
      es: "Base implementada",
    },
  },
  images: {
    title: { en: "Images & rights", ja: "画像と権利", "zh-Hant": "圖像與版權", "zh-Hans": "图像与版权", es: "Imágenes y derechos" },
    purpose: {
      en: "Connect artwork to the right card and its permissions.",
      ja: "図版を正しいカードと利用権限に結びつける。",
      "zh-Hant": "將圖像對應至正確卡片與其授權邊界。",
      "zh-Hans": "将图像准确关联到对应卡牌及其使用许可。",
      es: "Conectar cada ilustración con su carta correcta y sus permisos.",
    },
    status: {
      en: "Reference contract implemented",
      ja: "参照仕様を実装済み",
      "zh-Hant": "參考合約已實作",
      "zh-Hans": "参考契约已实现",
      es: "Contrato de referencia implementado",
    },
  },
  pricing: {
    title: { en: "Prices & provenance", ja: "相場と出典", "zh-Hant": "價格與出處", "zh-Hans": "价格与出处", es: "Precios y procedencia" },
    purpose: {
      en: "Keep the amount, source and meaning together.",
      ja: "金額・出典・指標の意味を切り離さずに保つ。",
      "zh-Hant": "把金額、來源與價格含義一起保存。",
      "zh-Hans": "让金额、来源与指标含义始终绑定在一起。",
      es: "Mantener unidos el importe, la fuente y su significado.",
    },
    status: {
      en: "Partial integrations",
      ja: "一部連携済み",
      "zh-Hant": "部分整合中",
      "zh-Hans": "部分接入中",
      es: "Integraciones parciales",
    },
  },
  market: {
    title: { en: "Market observations", ja: "市場の観測記録", "zh-Hant": "市場觀測紀錄", "zh-Hans": "市场观测记录", es: "Observaciones de mercado" },
    purpose: {
      en: "Separate asking prices, sales and market summaries.",
      ja: "希望価格・成立記録・集計指標をはっきり分ける。",
      "zh-Hant": "清楚區分掛牌價、成交與市場摘要。",
      "zh-Hans": "明确区分挂牌价、成交记录与市场汇总。",
      es: "Separar precios pedidos, ventas y resúmenes de mercado.",
    },
    status: {
      en: "Integration design planned",
      ja: "連携設計を計画中",
      "zh-Hant": "整合設計規劃中",
      "zh-Hans": "集成设计规划中",
      es: "Diseño de integración previsto",
    },
  },
};

/** Product pillars styled as engineered terminal modules; detailed limits live on /roadmap. */
export function DataFoundations({ uiLang = "en" }: { uiLang?: UiLang } = {}) {
  return (
    <ul
      lang={uiLang}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {DATA_FOUNDATIONS.map((area, index) => {
        const localized = FOUNDATION_I18N[area.id];
        return (
          <li key={area.id} className="tech-card-frame overflow-hidden rounded-xl">
            <Link
              href={`/roadmap#${area.id}`}
              prefetch={false}
              className="flex h-full flex-col p-5 transition hover:bg-surface-elevated focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-accent sm:p-6"
            >
              <div aria-hidden="true" className="brand-decoration mb-5 flex items-center justify-between gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-accent/40 bg-accent-wash text-accent">
                  <Icon name={area.icon} size={20} />
                </span>
                <span className="rounded border border-border-subtle bg-page px-2 py-0.5 font-mono text-[11px] tabular-nums text-ink-faint">
                  MOD-0{index + 1}
                </span>
              </div>
              <h3 className="text-base font-semibold text-ink">
                {localized ? tx(localized.title, uiLang) : area.title}
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-muted">
                {localized ? tx(localized.purpose, uiLang) : area.purpose}
              </p>
              <div className="mt-auto pt-5">
                <span className="flex items-center justify-between gap-3 border-t border-border-subtle pt-4 font-mono text-xs font-medium text-accent">
                  <span>{localized ? tx(localized.status, uiLang) : area.status}</span>
                  <span aria-hidden="true">↗</span>
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";

/** Task shortcuts only: a listed destination is not a service-health claim. */
export interface CollectionService {
  id: string;
  title: string;
  description: string;
  href: string;
  accessLabel: string;
  featured: boolean;
}

export const COLLECTION_SERVICES = [
  {
    id: "prices",
    title: "Discover prices",
    description: "Find a card, then browse permitted source prices.",
    href: "/prices",
    accessLabel: "Public catalog · sign-in for prices",
    featured: true,
  },
  {
    id: "collection",
    title: "Organise your collection",
    description: "Record quantities, condition and notes for the cards you own.",
    href: "/account/portfolio",
    accessLabel: "Existing account",
    featured: true,
  },
  {
    id: "condition",
    title: "Check card condition",
    description: "Use a manual checklist and calculate border ratios.",
    href: "/guides/condition/checklist",
    accessLabel: "No sign-in",
    featured: true,
  },
  {
    id: "downloads",
    title: "Data keys and downloads",
    description: "Manage your data keys and see which source prices can be downloaded.",
    href: "/account/data",
    accessLabel: "Existing account",
    featured: true,
  },
  {
    id: "history",
    title: "Review price history",
    description: "Inspect retained observations by source, currency and date.",
    href: "/prices?mode=history#member-prices-heading",
    accessLabel: "Existing account",
    featured: false,
  },
] as const satisfies readonly CollectionService[];

type ServiceId = (typeof COLLECTION_SERVICES)[number]["id"];

const SERVICE_I18N: Record<
  ServiceId,
  {
    title: Poly;
    description: Poly;
    accessLabel: Poly;
  }
> = {
  prices: {
    title: {
      en: "Discover prices",
      ja: "相場をさがす",
      "zh-Hant": "查詢行情",
      "zh-Hans": "查询行情",
      es: "Consultar precios",
    },
    description: {
      en: "Find a card, then browse permitted source prices.",
      ja: "カードをさがし、許諾済みの出典価格を確認できます。",
      "zh-Hant": "找到卡片後，瀏覽已核准來源的價格紀錄。",
      "zh-Hans": "找到卡牌后，浏览经许可来源的价格记录。",
      es: "Busca una carta y revisa los precios de fuentes permitidas.",
    },
    accessLabel: {
      en: "Public catalog · sign-in for prices",
      ja: "公開目録・価格はログイン後",
      "zh-Hant": "公開目錄・登入看來源價",
      "zh-Hans": "公开目录 · 登录后看来源价",
      es: "Catálogo público · inicia sesión para precios",
    },
  },
  collection: {
    title: {
      en: "Organise your collection",
      ja: "コレクションを整理する",
      "zh-Hant": "整理你的收藏",
      "zh-Hans": "管理你的收藏",
      es: "Organiza tu colección",
    },
    description: {
      en: "Record quantities, condition and notes for the cards you own.",
      ja: "手元のカードの枚数、状態、メモをまとめて記録できます。",
      "zh-Hant": "為手邊收藏記錄張數、品相與備註。",
      "zh-Hans": "为你持有的卡牌记录数量、品相与备注。",
      es: "Registra cantidades, estado y notas de las cartas que tienes.",
    },
    accessLabel: {
      en: "Existing account",
      ja: "既存アカウント向け",
      "zh-Hant": "現有帳戶適用",
      "zh-Hans": "已有账户可用",
      es: "Cuenta existente",
    },
  },
  condition: {
    title: {
      en: "Check card condition",
      ja: "カードの状態をみる",
      "zh-Hant": "檢查卡片品相",
      "zh-Hans": "检查卡牌品相",
      es: "Comprobar estado de carta",
    },
    description: {
      en: "Use a manual checklist and calculate border ratios.",
      ja: "検品チェックリストを使い、枠幅の比率を計算できます。",
      "zh-Hant": "使用手動檢核表並計算四邊置中比例。",
      "zh-Hans": "使用手动核查表并计算边框居中比例。",
      es: "Usa una lista manual y calcula las proporciones de bordes.",
    },
    accessLabel: {
      en: "No sign-in",
      ja: "ログイン不要",
      "zh-Hant": "免登入",
      "zh-Hans": "无需登录",
      es: "Sin inicio de sesión",
    },
  },
  downloads: {
    title: {
      en: "Data keys and downloads",
      ja: "APIキーとダウンロード",
      "zh-Hant": "資料金鑰與下載",
      "zh-Hans": "数据密钥与下载",
      es: "Claves de datos y descargas",
    },
    description: {
      en: "Manage your data keys and see which source prices can be downloaded.",
      ja: "データ用キーを管理し、ダウンロード可能な出典価格を確認できます。",
      "zh-Hant": "管理你的資料金鑰，並查看哪些來源價格允許下載。",
      "zh-Hans": "管理你的数据密钥，并查看哪些来源价格允许下载。",
      es: "Gestiona tus claves de datos y revisa qué precios de origen pueden descargarse.",
    },
    accessLabel: {
      en: "Existing account",
      ja: "既存アカウント向け",
      "zh-Hant": "現有帳戶適用",
      "zh-Hans": "已有账户可用",
      es: "Cuenta existente",
    },
  },
  history: {
    title: {
      en: "Review price history",
      ja: "相場履歴をたどる",
      "zh-Hant": "檢視價格走勢",
      "zh-Hans": "查看价格历史",
      es: "Revisar historial de precios",
    },
    description: {
      en: "Inspect retained observations by source, currency and date.",
      ja: "保存された観測記録を出典・通貨・日付ごとに確認できます。",
      "zh-Hant": "按來源、幣別與日期檢視留存的觀測紀錄。",
      "zh-Hans": "按来源、币种与日期查看留存的观测记录。",
      es: "Inspecciona observaciones retenidas por fuente, divisa y fecha.",
    },
    accessLabel: {
      en: "Existing account",
      ja: "既存アカウント向け",
      "zh-Hant": "現有帳戶適用",
      "zh-Hans": "已有账户可用",
      es: "Cuenta existente",
    },
  },
};

export function serviceCopy(service: (typeof COLLECTION_SERVICES)[number], uiLang: UiLang) {
  const entry = SERVICE_I18N[service.id];
  if (!entry || uiLang === "en") {
    return {
      title: service.title,
      description: service.description,
      accessLabel: service.accessLabel,
    };
  }
  return {
    title: tx(entry.title, uiLang),
    description: tx(entry.description, uiLang),
    accessLabel: tx(entry.accessLabel, uiLang),
  };
}

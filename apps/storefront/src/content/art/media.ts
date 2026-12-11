/**
 * Bespoke Cambridge TCG editorial artwork & visual archive catalog.
 *
 * Every asset carries explicit provenance, dimensions, alt text, and its
 * creation disclosure so media surfaces stay substrate-honest alongside
 * credited publisher samples and public-domain museum woodblock plates.
 */

import { tx, type Poly } from "@/lib/i18n";
import type { UiLang } from "@/lib/lang-mode";

export interface EditorialArtwork {
  id: string;
  title: string;
  subtitle: string;
  category: "terminal" | "anatomy" | "lineage" | "markets";
  src: string;
  width: number;
  height: number;
  aspectLabel: "16:9" | "4:3";
  alt: string;
  credit: string;
  createdOn: string;
  relatedHref: string;
  relatedLabel: string;
  palette: readonly [string, string, string];
}

export const EDITORIAL_MEDIA_DISCLOSURE =
  "Original editorial illustrations generated with AI for Cambridge TCG on 2026-12-10. Independent visual assets containing no third-party characters, logos, or publisher card artwork.";

export const EDITORIAL_MEDIA_DISCLOSURE_I18N: Poly = {
  en: EDITORIAL_MEDIA_DISCLOSURE,
  ja: "2026-12-10にCambridge TCGのためにAIで制作したオリジナル編集イラストです。第三者のキャラクター・ロゴ・公式カード図版は含みません。",
  "zh-Hant": "2026-12-10以AI為Cambridge TCG製作的原創編輯插畫，屬獨立視覺作品，不含任何第三方角色、標誌或官方卡片圖樣。",
  "zh-Hans": "2026-12-10为Cambridge TCG用AI生成的原创编辑插画，属独立视觉素材，不含第三方角色、标志或官方卡牌画面。",
  es: "Ilustraciones editoriales originales generadas con IA para Cambridge TCG el 2026-12-10. Piezas visuales independientes sin personajes, logotipos ni arte oficial de terceros.",
};

const ARTWORK_I18N: Record<
  string,
  {
    category: Poly;
    title: Poly;
    subtitle: Poly;
    credit: Poly;
    relatedLabel: Poly;
  }
> = {
  "tcg-terminal-hero": {
    category: { en: "terminal", ja: "端末", "zh-Hant": "終端", "zh-Hans": "终端", es: "terminal" },
    title: {
      en: "The Collector Intelligence Desk",
      ja: "コレクター相場デスク",
      "zh-Hant": "藏家行情桌面",
      "zh-Hans": "卡友行情工作台",
      es: "El escritorio de inteligencia para coleccionistas",
    },
    subtitle: {
      en: "Refracting live market waveforms through glass card slabs",
      ja: "ガラスのカードスラブを通して、いまの相場波形を映す。",
      "zh-Hant": "以玻璃卡磚折射即時行情波形。",
      "zh-Hans": "透过玻璃卡砖折射实时行情波形。",
      es: "Refractando las ondas del mercado en vivo a través de cápsulas de vidrio.",
    },
    credit: {
      en: "AI editorial illustration for Cambridge TCG (2026-12-10)",
      ja: "Cambridge TCG向けAI編集イラスト（2026-12-10）",
      "zh-Hant": "Cambridge TCG AI編輯插畫（2026-12-10）",
      "zh-Hans": "Cambridge TCG AI编辑插画（2026-12-10）",
      es: "Ilustración editorial con IA para Cambridge TCG (2026-12-10)",
    },
    relatedLabel: {
      en: "Open price telemetry",
      ja: "相場指標を見る",
      "zh-Hant": "查看行情指標",
      "zh-Hans": "查看行情数据",
      es: "Abrir telemetría de precios",
    },
  },
  "card-anatomy-blueprint": {
    category: { en: "anatomy", ja: "構造", "zh-Hant": "結構", "zh-Hans": "结构", es: "anatomía" },
    title: {
      en: "Exploded Card Layer Architecture",
      ja: "カードの層構造",
      "zh-Hant": "卡片分層結構圖",
      "zh-Hans": "卡牌分层结构图",
      es: "Arquitectura en capas de una carta",
    },
    subtitle: {
      en: "Diffraction topcoat, crest print, metallic frame, and carbon core",
      ja: "回折トップコート、紋章印刷、金属フレーム、カーボン芯の四層。",
      "zh-Hant": "繞射表層、紋章印刷、金屬邊框與碳芯層。",
      "zh-Hans": "衍射表层、纹章印刷、金属边框与碳芯基层。",
      es: "Capa superior de difracción, impresión de escudo, marco metálico y núcleo de carbono.",
    },
    credit: {
      en: "AI editorial illustration for Cambridge TCG (2026-12-10)",
      ja: "Cambridge TCG向けAI編集イラスト（2026-12-10）",
      "zh-Hant": "Cambridge TCG AI編輯插畫（2026-12-10）",
      "zh-Hans": "Cambridge TCG AI编辑插画（2026-12-10）",
      es: "Ilustración editorial con IA para Cambridge TCG (2026-12-10)",
    },
    relatedLabel: {
      en: "Read a card guide",
      ja: "カードの読み方へ",
      "zh-Hant": "看讀卡指南",
      "zh-Hans": "查看读卡指南",
      es: "Leer la guía de lectura",
    },
  },
  "woodblock-to-foil-lineage": {
    category: { en: "lineage", ja: "系譜", "zh-Hant": "脈絡", "zh-Hans": "脉络", es: "linaje" },
    title: {
      en: "Woodblock to Holofoil Lineage",
      ja: "木版画からホログラム箔へ",
      "zh-Hant": "從木版畫到雷射閃膜",
      "zh-Hans": "从木版画到全息闪膜",
      es: "Del grabado en madera al holofoil",
    },
    subtitle: {
      en: "From 1794 Edo Prussian-blue pigment & mica to prismatic diffraction foil",
      ja: "1794年江戸のベロ藍と雲母摺りから、現代の回折フォイルまで。",
      "zh-Hant": "從1794年江戶普魯士藍與雲母摺，到現代稜鏡繞射閃膜。",
      "zh-Hans": "从1794年江户普鲁士蓝与云母摺，到现代棱镜衍射闪膜。",
      es: "Del azul de Prusia y la mica de Edo en 1794 al foil de difracción prismática.",
    },
    credit: {
      en: "AI editorial illustration for Cambridge TCG (2026-12-10)",
      ja: "Cambridge TCG向けAI編集イラスト（2026-12-10）",
      "zh-Hant": "Cambridge TCG AI編輯插畫（2026-12-10）",
      "zh-Hans": "Cambridge TCG AI编辑插画（2026-12-10）",
      es: "Ilustración editorial con IA para Cambridge TCG (2026-12-10)",
    },
    relatedLabel: {
      en: "Read the printmaking lineage",
      ja: "印刷の系譜を読む",
      "zh-Hant": "閱讀版畫脈絡",
      "zh-Hans": "阅读版画脉络",
      es: "Leer el linaje de imprenta",
    },
  },
  "global-market-corridor": {
    category: { en: "markets", ja: "市場", "zh-Hant": "市場", "zh-Hans": "市场", es: "mercados" },
    title: {
      en: "JP · EU · US Liquidity Corridor",
      ja: "JP・EU・US 流動性コリドー",
      "zh-Hant": "JP・EU・US 流動性走廊",
      "zh-Hans": "JP · EU · US 流动性走廊",
      es: "Corredor de liquidez JP · EU · US",
    },
    subtitle: {
      en: "Three regional price desks bridged by cross-market FX telemetry",
      ja: "三つの地域相場を、為替指標でつないで並べる。",
      "zh-Hant": "以跨區匯率指標串連三大地區行情桌面。",
      "zh-Hans": "以跨区汇率数据串联三大地区行情工作台。",
      es: "Tres mesas regionales de precios conectadas por telemetría cambiaria.",
    },
    credit: {
      en: "AI editorial illustration for Cambridge TCG (2026-12-10)",
      ja: "Cambridge TCG向けAI編集イラスト（2026-12-10）",
      "zh-Hant": "Cambridge TCG AI編輯插畫（2026-12-10）",
      "zh-Hans": "Cambridge TCG AI编辑插画（2026-12-10）",
      es: "Ilustración editorial con IA para Cambridge TCG (2026-12-10)",
    },
    relatedLabel: {
      en: "Open FX & market infographics",
      ja: "為替・相場インフォグラフィックへ",
      "zh-Hant": "打開匯率與行情資訊圖表",
      "zh-Hans": "打开汇率与行情信息图",
      es: "Abrir infografías de divisas y mercado",
    },
  },
};

export function editorialArtworkCopy(art: EditorialArtwork, uiLang: UiLang) {
  const entry = ARTWORK_I18N[art.id];
  if (!entry || uiLang === "en") {
    return {
      category: art.category,
      title: art.title,
      subtitle: art.subtitle,
      credit: art.credit,
      relatedLabel: art.relatedLabel,
    };
  }
  return {
    category: tx(entry.category, uiLang),
    title: tx(entry.title, uiLang),
    subtitle: tx(entry.subtitle, uiLang),
    credit: tx(entry.credit, uiLang),
    relatedLabel: tx(entry.relatedLabel, uiLang),
  };
}

export const EDITORIAL_ARTWORKS: readonly EditorialArtwork[] = [
  {
    id: "tcg-terminal-hero",
    title: "The Collector Intelligence Desk",
    subtitle: "Refracting live market waveforms through glass card slabs",
    category: "terminal",
    src: "/images/media/tcg-terminal-hero.jpg",
    width: 1344,
    height: 756,
    aspectLabel: "16:9",
    alt: "Three translucent obsidian glass trading card slabs hovering above a dark architectural desk, refracting cyan, violet, and gold telemetry waveforms.",
    credit: "AI editorial illustration for Cambridge TCG (2026-12-10)",
    createdOn: "2026-12-10",
    relatedHref: "/prices",
    relatedLabel: "Open price telemetry",
    palette: ["#080c12", "#5cd1ff", "#bda6ff"],
  },
  {
    id: "card-anatomy-blueprint",
    title: "Exploded Card Layer Architecture",
    subtitle: "Diffraction topcoat, crest print, metallic frame, and carbon core",
    category: "anatomy",
    src: "/images/media/card-anatomy-blueprint.jpg",
    width: 1152,
    height: 864,
    aspectLabel: "4:3",
    alt: "Isometric exploded view of a futuristic blank trading card separated into four translucent layers aligned by cyan and amber laser hairlines on dark slate.",
    credit: "AI editorial illustration for Cambridge TCG (2026-12-10)",
    createdOn: "2026-12-10",
    relatedHref: "/guides/read-a-card",
    relatedLabel: "Read a card guide",
    palette: ["#0f1622", "#5cd1ff", "#ffd166"],
  },
  {
    id: "woodblock-to-foil-lineage",
    title: "Woodblock to Holofoil Lineage",
    subtitle: "From 1794 Edo Prussian-blue pigment & mica to prismatic diffraction foil",
    category: "lineage",
    src: "/images/media/woodblock-to-foil-lineage.jpg",
    width: 1344,
    height: 756,
    aspectLabel: "16:9",
    alt: "Edo-style Japanese woodblock ocean waves in indigo and cream seamlessly transforming across the canvas into faceted iridescent holofoil prisms against obsidian dark.",
    credit: "AI editorial illustration for Cambridge TCG (2026-12-10)",
    createdOn: "2026-12-10",
    relatedHref: "/lineage",
    relatedLabel: "Read the printmaking lineage",
    palette: ["#080c12", "#5eead4", "#5cd1ff"],
  },
  {
    id: "global-market-corridor",
    title: "JP · EU · US Liquidity Corridor",
    subtitle: "Three regional price desks bridged by cross-market FX telemetry",
    category: "markets",
    src: "/images/media/global-market-corridor.jpg",
    width: 1344,
    height: 756,
    aspectLabel: "16:9",
    alt: "Three crystalline monolith towers in emerald, cyan, and warm amber linked by luminous optical-fiber arcs over an obsidian topographic grid.",
    credit: "AI editorial illustration for Cambridge TCG (2026-12-10)",
    createdOn: "2026-12-10",
    relatedHref: "/infographics",
    relatedLabel: "Open FX & market infographics",
    palette: ["#080c12", "#5eead4", "#ffd166"],
  },
];

export interface MuseumArchivePlate {
  id: string;
  src: string;
  title: string;
  artist: string;
  date: string;
  institution: string;
  rights: string;
  href: string;
  alt: string;
}

/** Curated public-domain plates already hosted in public/culture-plates/. */
export const MUSEUM_ARCHIVE_PLATES: readonly MuseumArchivePlate[] = [
  {
    id: "met-37359",
    src: "/culture-plates/met-37359.jpg",
    title: "Bandō Hikosaburō III as Sagisaka Sanai",
    artist: "Tōshūsai Sharaku",
    date: "1794",
    institution: "The Metropolitan Museum of Art",
    rights: "Public domain (Met Open Access)",
    href: "/making",
    alt: "Kabuki actor holding a lantern against a pale mica woodblock ground.",
  },
  {
    id: "artic-11054",
    src: "/culture-plates/artic-11054.jpg",
    title: "No. 32: Seba (Sixty-nine Stations of the Kisokaidō)",
    artist: "Utagawa Hiroshige",
    date: "c. 1835–1838",
    institution: "The Art Institute of Chicago",
    rights: "Public domain (ArtIC Open Access)",
    href: "/lineage",
    alt: "Two river boats beneath a full moon framed by willow branches.",
  },
  {
    id: "met-55723",
    src: "/culture-plates/met-55723.jpg",
    title: "Woodblock print plate from the Met Asian Art archive",
    artist: "Edo print workshop",
    date: "Edo period",
    institution: "The Metropolitan Museum of Art",
    rights: "Public domain (Met Open Access)",
    href: "/workshop",
    alt: "Edo-period Japanese color woodblock print plate.",
  },
  {
    id: "cma-152473",
    src: "/culture-plates/cma-152473.jpg",
    title: "Archival printmaking study from Cleveland Museum of Art",
    artist: "Japanese woodblock master",
    date: "Edo period",
    institution: "Cleveland Museum of Art",
    rights: "CC0 (CMA Open Access)",
    href: "/culture",
    alt: "Archival Japanese woodblock print held under CC0 Open Access.",
  },
];

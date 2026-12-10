/**
 * Bespoke Cambridge TCG editorial artwork & visual archive catalog.
 *
 * Every asset carries explicit provenance, dimensions, alt text, and its
 * creation disclosure so media surfaces stay substrate-honest alongside
 * credited publisher samples and public-domain museum woodblock plates.
 */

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

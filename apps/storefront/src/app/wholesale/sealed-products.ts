/**
 * The sealed products people can tap on /wholesale.
 *
 * Read by hand from the makers' own product pages; `source` is the page each
 * row came from. The list was made once from a private sheet and is edited
 * here now. A code is <game>-<set>-<unit>-<language>, in the shape
 * @cambridge-tcg/sku parses, with the unit where a card has its number.
 *
 * Leave a product out until its maker shows it: Pokémon Delta Reign and
 * Lorcana Into the Inkdark had no booster box on their pages at CHECKED. Change
 * CHECKED only after reading every row's page again. Nothing here stores
 * whether a product is out: list.ts works that out on the visitor's day.
 */

/** The day every row was last read against its source. */
export const CHECKED = "2026-12-27";

export type Unit = "box" | "carton" | "deck" | "display" | "set";
export type ProductLanguage = "ja" | "en";
export type ProductGame = keyof typeof GAMES;

export const GAMES = {
  op: "One Piece",
  pkm: "Pokémon",
  dbf: "Dragon Ball Fusion World",
  gcg: "Gundam",
  ygo: "Yu-Gi-Oh!",
  mtg: "Magic: The Gathering",
  lgr: "Disney Lorcana",
} as const;

export const LANGUAGES: Record<ProductLanguage, string> = { ja: "Japanese", en: "English" };

export interface Edition {
  language: ProductLanguage;
  /** The maker's Japanese name. */
  japanese?: string;
  /** Release date for this edition, YYYY-MM-DD. */
  date: string;
  codes: Partial<Record<Unit, string>>;
  source: string;
}

export interface SealedProduct {
  game: ProductGame;
  set: string;
  /** English name, without "Booster Pack". Most of Japan's Pokémon set names are our own translation. */
  name: string;
  editions: readonly Edition[];
}

/** By game, boosters before decks, newest first. */
export const SEALED_PRODUCTS: readonly SealedProduct[] = [
  { game: "op", set: "OP-19", name: "Come In, World", editions: [
    { language: "ja", japanese: "ブースターパック 応答せよ、世界【OP-19】", date: "2027-02-27", codes: { box: "op-op19-box-ja", carton: "op-op19-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/op19.html" },
  ] },
  { game: "op", set: "EB-06", name: "Extra Booster East Blue", editions: [
    { language: "ja", japanese: "エクストラブースター EAST BLUE【EB-06】", date: "2027-01-30", codes: { box: "op-eb06-box-ja", carton: "op-eb06-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/eb06.html" },
    { language: "en", date: "2027-01-29", codes: { box: "op-eb06-box-en", carton: "op-eb06-carton-en" }, source: "https://en.onepiece-cardgame.com/products/eb06.html" },
  ] },
  { game: "op", set: "OP-18", name: "The Dominance of God", editions: [
    { language: "ja", japanese: "ブースターパック 神の支配【OP-18】", date: "2026-11-21", codes: { box: "op-op18-box-ja", carton: "op-op18-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/op18.html" },
    { language: "en", date: "2026-11-20", codes: { box: "op-op18-box-en", carton: "op-op18-carton-en" }, source: "https://en.onepiece-cardgame.com/products/op18.html" },
  ] },
  { game: "op", set: "EB-05", name: "Extra Booster ONE PIECE Heroines Edition vol.2", editions: [
    { language: "ja", japanese: "エクストラブースター ONE PIECE Heroines Edition vol.2【EB-05】", date: "2026-10-31", codes: { box: "op-eb05-box-ja", carton: "op-eb05-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/eb05.html" },
    { language: "en", date: "2026-10-30", codes: { box: "op-eb05-box-en", carton: "op-eb05-carton-en" }, source: "https://en.onepiece-cardgame.com/products/eb05.html" },
  ] },
  { game: "op", set: "OP-17", name: "The World's Strongest Warriors", editions: [
    { language: "ja", japanese: "ブースターパック 世界最強の戦士【OP-17】", date: "2026-08-22", codes: { box: "op-op17-box-ja", carton: "op-op17-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/boosters/op17/" },
    { language: "en", date: "2026-08-28", codes: { box: "op-op17-box-en", carton: "op-op17-carton-en" }, source: "https://en.onepiece-cardgame.com/products/boosters/op17/" },
  ] },
  { game: "op", set: "OP-16", name: "The Time of Battle", editions: [
    { language: "ja", japanese: "ブースターパック 決戦の刻【OP-16】", date: "2026-05-30", codes: { box: "op-op16-box-ja", carton: "op-op16-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/op16.html" },
  ] },
  { game: "op", set: "OP-15", name: "Adventure on Kami's Island", editions: [
    { language: "ja", japanese: "ブースターパック 神の島の冒険【OP-15】", date: "2026-02-28", codes: { box: "op-op15-box-ja", carton: "op-op15-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/boosters/op15.php" },
  ] },
  { game: "op", set: "EB-04", name: "Extra Booster Egghead Crisis", editions: [
    { language: "ja", japanese: "エクストラブースター EGGHEAD CRISIS【EB-04】", date: "2026-01-31", codes: { box: "op-eb04-box-ja", carton: "op-eb04-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/boosters/eb04.php" },
  ] },
  { game: "op", set: "PRB-02", name: "Premium Booster ONE PIECE CARD THE BEST vol.2", editions: [
    { language: "ja", japanese: "プレミアムブースター ONE PIECE CARD THE BEST vol.2【PRB-02】", date: "2025-07-26", codes: { box: "op-prb02-box-ja", carton: "op-prb02-carton-ja" }, source: "https://www.onepiece-cardgame.com/products/boosters/prb02.php" },
  ] },
  { game: "op", set: "ST-37", name: "Starter Deck The Desert Princess and the Pirates", editions: [
    { language: "ja", japanese: "スタートデッキ 砂漠の王女と海賊たち【ST-37】", date: "2026-12-19", codes: { deck: "op-st37-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st37.html" },
    { language: "en", date: "2026-12-18", codes: { deck: "op-st37-deck-en" }, source: "https://en.onepiece-cardgame.com/products/st37.html" },
  ] },
  { game: "op", set: "ST-38", name: "Starter Deck Baroque Works", editions: [
    { language: "ja", japanese: "スタートデッキ バロックワークス【ST-38】", date: "2026-12-19", codes: { deck: "op-st38-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st38.html" },
    { language: "en", date: "2026-12-18", codes: { deck: "op-st38-deck-en" }, source: "https://en.onepiece-cardgame.com/products/st38.html" },
  ] },
  { game: "op", set: "ST-31", name: "Starter Deck Red Monkey.D.Luffy", editions: [
    { language: "ja", japanese: "スタートデッキ 赤 モンキー・D・ルフィ【ST-31】", date: "2026-07-11", codes: { deck: "op-st31-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st31.html" },
  ] },
  { game: "op", set: "ST-32", name: "Starter Deck Green Roronoa Zoro", editions: [
    { language: "ja", japanese: "スタートデッキ 緑 ロロノア・ゾロ【ST-32】", date: "2026-07-11", codes: { deck: "op-st32-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st32.html" },
  ] },
  { game: "op", set: "ST-33", name: "Starter Deck Blue Kuzan", editions: [
    { language: "ja", japanese: "スタートデッキ 青 クザン【ST-33】", date: "2026-07-11", codes: { deck: "op-st33-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st33.html" },
  ] },
  { game: "op", set: "ST-34", name: "Starter Deck Purple Charlotte Katakuri", editions: [
    { language: "ja", japanese: "スタートデッキ 紫 シャーロット・カタクリ【ST-34】", date: "2026-07-11", codes: { deck: "op-st34-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st34.html" },
  ] },
  { game: "op", set: "ST-35", name: "Starter Deck Red/Black Sabo", editions: [
    { language: "ja", japanese: "スタートデッキ 赤黒 サボ【ST-35】", date: "2026-07-11", codes: { deck: "op-st35-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st35.html" },
  ] },
  { game: "op", set: "ST-36", name: "Starter Deck Yellow Eustass \"Captain\" Kid", editions: [
    { language: "ja", japanese: "スタートデッキ 黄 ユースタス・キッド【ST-36】", date: "2026-07-11", codes: { deck: "op-st36-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st36.html" },
  ] },
  { game: "op", set: "ST-30", name: "Starter Deck EX Luffy & Ace", editions: [
    { language: "ja", japanese: "スタートデッキEX ルフィ&エース【ST-30】", date: "2026-04-11", codes: { deck: "op-st30-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/st30.html" },
  ] },
  { game: "op", set: "ST-29", name: "Starter Deck Egghead", editions: [
    { language: "ja", japanese: "スタートデッキ EGGHEAD【ST-29】", date: "2025-12-20", codes: { deck: "op-st29-deck-ja" }, source: "https://www.onepiece-cardgame.com/products/decks/st29.php" },
  ] },
  { game: "pkm", set: "M7", name: "Hadou Seeker", editions: [
    { language: "ja", japanese: "拡張パック「ハドウシーカー」[M7]", date: "2026-11-27", codes: { box: "pkm-m7-box-ja", carton: "pkm-m7-carton-ja" }, source: "https://www.pokemon-card.com/ex/m7/" },
  ] },
  { game: "pkm", set: "M6a", name: "30th CELEBRATION", editions: [
    { language: "ja", japanese: "拡張パック「30th CELEBRATION」[M6a]", date: "2026-09-16", codes: { box: "pkm-m6a-box-ja", carton: "pkm-m6a-carton-ja" }, source: "https://www.30th.pokemon-card.com/product/m6a" },
  ] },
  { game: "pkm", set: "M6", name: "Storm Emeralda", editions: [
    { language: "ja", japanese: "拡張パック「ストームエメラルダ」[M6]", date: "2026-07-31", codes: { box: "pkm-m6-box-ja", carton: "pkm-m6-carton-ja" }, source: "https://www.pokemon-card.com/ex/m6/" },
  ] },
  { game: "pkm", set: "ME05", name: "Mega Evolution: Pitch Black", editions: [
    { language: "en", date: "2026-07-17", codes: { box: "pkm-me05-box-en", carton: "pkm-me05-carton-en" }, source: "https://tcg.pokemon.com/en-gb/expansions/pitch-black/" },
  ] },
  { game: "pkm", set: "ME05", name: "Mega Evolution: Pitch Black Elite Trainer Box", editions: [
    { language: "en", date: "2026-07-17", codes: { set: "pkm-me05-set-en-etb" }, source: "https://tcg.pokemon.com/en-gb/expansions/pitch-black/" },
  ] },
  { game: "pkm", set: "M5", name: "Abyss Eye", editions: [
    { language: "ja", japanese: "拡張パック「アビスアイ」[M5]", date: "2026-05-22", codes: { box: "pkm-m5-box-ja", carton: "pkm-m5-carton-ja" }, source: "https://www.pokemon-card.com/ex/m5/" },
  ] },
  { game: "pkm", set: "ME04", name: "Mega Evolution: Chaos Rising", editions: [
    { language: "en", date: "2026-05-22", codes: { box: "pkm-me04-box-en", carton: "pkm-me04-carton-en" }, source: "https://www.pokemon.com/uk/pokemon-tcg/mega-evolution-chaos-rising" },
  ] },
  { game: "pkm", set: "M4", name: "Ninja Spinner", editions: [
    { language: "ja", japanese: "拡張パック「ニンジャスピナー」[M4]", date: "2026-03-13", codes: { box: "pkm-m4-box-ja", carton: "pkm-m4-carton-ja" }, source: "https://www.pokemon-card.com/ex/m4/" },
  ] },
  { game: "pkm", set: "M3", name: "Munikis Zero", editions: [
    { language: "ja", japanese: "拡張パック「ムニキスゼロ」[M3]", date: "2026-01-23", codes: { box: "pkm-m3-box-ja", carton: "pkm-m3-carton-ja" }, source: "https://www.pokemon-card.com/ex/m3/" },
  ] },
  { game: "pkm", set: "M2a", name: "High Class Pack MEGA Dream ex", editions: [
    { language: "ja", japanese: "ハイクラスパック「MEGAドリームex」[M2a]", date: "2025-11-28", codes: { box: "pkm-m2a-box-ja", carton: "pkm-m2a-carton-ja" }, source: "https://www.pokemon-card.com/ex/m2a/" },
  ] },
  { game: "pkm", set: "M2", name: "Inferno X", editions: [
    { language: "ja", japanese: "拡張パック「インフェルノX」[M2]", date: "2025-09-26", codes: { box: "pkm-m2-box-ja", carton: "pkm-m2-carton-ja" }, source: "https://www.pokemon-card.com/ex/m2/" },
  ] },
  { game: "pkm", set: "M1L", name: "Mega Brave", editions: [
    { language: "ja", japanese: "拡張パック「メガブレイブ」[M1L]", date: "2025-08-01", codes: { box: "pkm-m1l-box-ja", carton: "pkm-m1l-carton-ja" }, source: "https://www.pokemon-card.com/ex/m1/" },
  ] },
  { game: "pkm", set: "M1S", name: "Mega Symphonia", editions: [
    { language: "ja", japanese: "拡張パック「メガシンフォニア」[M1S]", date: "2025-08-01", codes: { box: "pkm-m1s-box-ja", carton: "pkm-m1s-carton-ja" }, source: "https://www.pokemon-card.com/ex/m1/" },
  ] },
  { game: "dbf", set: "ST02", name: "Story Booster 02", editions: [
    { language: "ja", japanese: "STORY BOOSTER 02 [ST02]", date: "2027-01-16", codes: { box: "dbf-st02-box-ja", carton: "dbf-st02-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_544.html" },
    { language: "en", date: "2027-01-15", codes: { box: "dbf-st02-box-en", carton: "dbf-st02-carton-en" }, source: "https://www.dbs-cardgame.com/fw/en/products/01_544.html" },
  ] },
  { game: "dbf", set: "FB12", name: "Reach the God", editions: [
    { language: "ja", japanese: "ブースターパック REACH THE GOD [FB12]", date: "2026-12-12", codes: { box: "dbf-fb12-box-ja", carton: "dbf-fb12-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_477.html" },
    { language: "en", date: "2026-12-18", codes: { box: "dbf-fb12-box-en", carton: "dbf-fb12-carton-en" }, source: "https://www.dbs-cardgame.com/fw/en/products/01_477.html" },
  ] },
  { game: "dbf", set: "FB11", name: "Brightness of Hope", editions: [
    { language: "ja", japanese: "ブースターパック BRIGHTNESS OF HOPE [FB11]", date: "2026-09-12", codes: { box: "dbf-fb11-box-ja", carton: "dbf-fb11-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_422.html" },
    { language: "en", date: "2026-10-16", codes: { box: "dbf-fb11-box-en", carton: "dbf-fb11-carton-en" }, source: "https://www.dbs-cardgame.com/fw/en/products/01_422.html" },
  ] },
  { game: "dbf", set: "ST01", name: "Story Booster 01", editions: [
    { language: "ja", japanese: "STORY BOOSTER 01 [ST01]", date: "2026-08-08", codes: { box: "dbf-st01-box-ja", carton: "dbf-st01-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_401.html" },
  ] },
  { game: "dbf", set: "FB10", name: "Cross Force", editions: [
    { language: "ja", japanese: "ブースターパック CROSS FORCE [FB10]", date: "2026-06-13", codes: { box: "dbf-fb10-box-ja", carton: "dbf-fb10-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_400.html" },
  ] },
  { game: "dbf", set: "FB09", name: "Dual Evolution", editions: [
    { language: "ja", japanese: "ブースターパック DUAL EVOLUTION [FB09]", date: "2026-03-14", codes: { box: "dbf-fb09-box-ja", carton: "dbf-fb09-carton-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_343.html" },
  ] },
  { game: "dbf", set: "FS13", name: "Starter Deck The Saiyan Raised on Earth", editions: [
    { language: "ja", japanese: "スタートデッキ 地球育ちのサイヤ人 [FS13]", date: "2026-12-12", codes: { deck: "dbf-fs13-deck-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_478.html" },
    { language: "en", date: "2027-01-22", codes: { deck: "dbf-fs13-deck-en" }, source: "https://www.dbs-cardgame.com/fw/en/products/01_478.html" },
  ] },
  { game: "dbf", set: "FS14", name: "Starter Deck The Prince of Saiyan", editions: [
    { language: "ja", japanese: "スタートデッキ サイヤ人の王子 [FS14]", date: "2026-12-12", codes: { deck: "dbf-fs14-deck-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_479.html" },
    { language: "en", date: "2027-01-22", codes: { deck: "dbf-fs14-deck-en" }, source: "https://www.dbs-cardgame.com/fw/en/products/01_479.html" },
  ] },
  { game: "dbf", set: "FS11", name: "Starter Deck EX The Phase of Evolution", editions: [
    { language: "ja", japanese: "スタートデッキEX 進化の境地 [FS11]", date: "2026-03-14", codes: { deck: "dbf-fs11-deck-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_344.html" },
  ] },
  { game: "dbf", set: "FS12", name: "Starter Deck EX The Beat of Ki", editions: [
    { language: "ja", japanese: "スタートデッキEX 気の躍動 [FS12]", date: "2026-03-14", codes: { deck: "dbf-fs12-deck-ja" }, source: "https://www.dbs-cardgame.com/fw/jp/products/01_345.html" },
  ] },
  { game: "gcg", set: "EB02", name: "Cosmic Crisis", editions: [
    { language: "ja", japanese: "ブースターパック Cosmic Crisis [EB02]", date: "2027-02-27", codes: { box: "gcg-eb02-box-ja", carton: "gcg-eb02-carton-ja" }, source: "https://www.gundam-gcg.com/jp/products/eb02.html" },
    { language: "en", date: "2027-02-26", codes: { box: "gcg-eb02-box-en", carton: "gcg-eb02-carton-en" }, source: "https://www.gundam-gcg.com/en/products/eb02.html" },
  ] },
  { game: "gcg", set: "GD07", name: "Blazing Fist", editions: [
    { language: "ja", japanese: "ブースターパック Blazing Fist [GD07]", date: "2027-01-30", codes: { box: "gcg-gd07-box-ja", carton: "gcg-gd07-carton-ja" }, source: "https://www.gundam-gcg.com/jp/products/gd07.html" },
    { language: "en", date: "2027-01-29", codes: { box: "gcg-gd07-box-en", carton: "gcg-gd07-carton-en" }, source: "https://www.gundam-gcg.com/en/products/gd07.html" },
  ] },
  { game: "gcg", set: "GD06", name: "Stardust Trails", editions: [
    { language: "ja", japanese: "ブースターパック Stardust Trails [GD06]", date: "2026-10-31", codes: { box: "gcg-gd06-box-ja", carton: "gcg-gd06-carton-ja" }, source: "https://www.gundam-gcg.com/jp/products/gd06.html" },
    { language: "en", date: "2026-10-30", codes: { box: "gcg-gd06-box-en", carton: "gcg-gd06-carton-en" }, source: "https://www.gundam-gcg.com/en/products/gd06.html" },
  ] },
  { game: "gcg", set: "ST11", name: "Starter Deck Aquatic Assault", editions: [
    { language: "ja", japanese: "スタートデッキ Aquatic Assault [ST11]", date: "2026-09-26", codes: { deck: "gcg-st11-deck-ja" }, source: "https://www.gundam-gcg.com/jp/products/st11.html" },
    { language: "en", date: "2026-09-25", codes: { deck: "gcg-st11-deck-en" }, source: "https://www.gundam-gcg.com/en/products/st11.html" },
  ] },
  { game: "gcg", set: "ST12", name: "Starter Deck Raging Onslaught", editions: [
    { language: "ja", japanese: "スタートデッキ Raging Onslaught [ST12]", date: "2026-09-26", codes: { deck: "gcg-st12-deck-ja" }, source: "https://www.gundam-gcg.com/jp/products/st12.html" },
    { language: "en", date: "2026-09-25", codes: { deck: "gcg-st12-deck-en" }, source: "https://www.gundam-gcg.com/en/products/st12.html" },
  ] },
  { game: "gcg", set: "ST13", name: "Starter Deck Silent Barrage", editions: [
    { language: "ja", japanese: "スタートデッキ Silent Barrage [ST13]", date: "2026-09-26", codes: { deck: "gcg-st13-deck-ja" }, source: "https://www.gundam-gcg.com/jp/products/st13.html" },
    { language: "en", date: "2026-09-25", codes: { deck: "gcg-st13-deck-en" }, source: "https://www.gundam-gcg.com/en/products/st13.html" },
  ] },
  { game: "gcg", set: "ST14", name: "Starter Deck Heavy Dominion", editions: [
    { language: "ja", japanese: "スタートデッキ Heavy Dominion [ST14]", date: "2026-09-26", codes: { deck: "gcg-st14-deck-ja" }, source: "https://www.gundam-gcg.com/jp/products/st14.html" },
    { language: "en", date: "2026-09-25", codes: { deck: "gcg-st14-deck-en" }, source: "https://www.gundam-gcg.com/en/products/st14.html" },
  ] },
  { game: "ygo", set: "IMPH", name: "Immortal Phoenix", editions: [
    { language: "en", date: "2027-01-28", codes: { box: "ygo-imph-box-en", carton: "ygo-imph-carton-en" }, source: "https://www.yugioh-card.com/eu/product/immortal-phoenix/" },
  ] },
  { game: "ygo", set: "BETB", name: "Beyond the Brave", editions: [
    { language: "en", date: "2026-10-08", codes: { box: "ygo-betb-box-en", carton: "ygo-betb-carton-en" }, source: "https://www.yugioh-card.com/eu/product/beyond-the-brave/" },
  ] },
  { game: "ygo", set: "SDHF", name: "Structure Deck: HERO Force, 55-card edition", editions: [
    { language: "en", date: "2027-02-25", codes: { deck: "ygo-sdhf-deck-en" }, source: "https://www.yugioh-card.com/eu/product/structure-deck-hero-force/" },
  ] },
  { game: "ygo", set: "SDHF", name: "Structure Deck: HERO Force (All-Foil Edition), 58 cards", editions: [
    { language: "en", date: "2027-02-25", codes: { deck: "ygo-sdhf-deck-en-allfoil" }, source: "https://www.yugioh-card.com/eu/product/structure-deck-hero-force/" },
  ] },
  { game: "ygo", set: "SDMY", name: "Structure Deck: Yugi Muto", editions: [
    { language: "en", date: "2026-12-10", codes: { deck: "ygo-sdmy-deck-en", display: "ygo-sdmy-display-en" }, source: "https://www.yugioh-card.com/eu/product/structure-deck-yugi-muto/" },
  ] },
  { game: "ygo", set: "SDKS", name: "Structure Deck: Seto Kaiba", editions: [
    { language: "en", date: "2026-12-10", codes: { deck: "ygo-sdks-deck-en", display: "ygo-sdks-display-en" }, source: "https://www.yugioh-card.com/eu/product/structure-deck-seto-kaiba/" },
  ] },
  { game: "mtg", set: "NAU", name: "Nauctis: The Sunken Realm Booster", editions: [
    { language: "en", date: "2027-02-05", codes: { box: "mtg-nau-box-en-booster", carton: "mtg-nau-carton-en-booster" }, source: "https://wpn.wizards.com/en/products/nauctis-the-sunken-realm" },
  ] },
  { game: "mtg", set: "TRK", name: "Star Trek Play Booster", editions: [
    { language: "en", date: "2026-11-13", codes: { box: "mtg-trk-box-en-play", carton: "mtg-trk-carton-en-play" }, source: "https://wpn.wizards.com/en/products/star-trek" },
  ] },
  { game: "mtg", set: "TRK", name: "Star Trek Collector Booster", editions: [
    { language: "en", date: "2026-11-13", codes: { box: "mtg-trk-box-en-collector", carton: "mtg-trk-carton-en-collector" }, source: "https://wpn.wizards.com/en/products/star-trek" },
  ] },
  { game: "mtg", set: "FRA", name: "Reality Fracture Play Booster", editions: [
    { language: "en", date: "2026-10-02", codes: { box: "mtg-fra-box-en-play", carton: "mtg-fra-carton-en-play" }, source: "https://wpn.wizards.com/en/products/reality-fracture" },
  ] },
  // The set number is in the address and file names of https://disneylorcana.com/en/product/hyperia-city/
  { game: "lgr", set: "Set 14", name: "Hyperia City", editions: [
    { language: "en", date: "2026-10-23", codes: { box: "lgr-set14-box-en", carton: "lgr-set14-carton-en" }, source: "https://disneylorcana.com/en/news/2026/09/disney-lorcana-trading-card-game-heads-to-hyperia-city/" },
  ] },
  { game: "lgr", set: "Set 13", name: "Attack of the Vine!", editions: [
    { language: "en", date: "2026-07-24", codes: { box: "lgr-set13-box-en", carton: "lgr-set13-carton-en" }, source: "https://disneylorcana.com/en/product/attack-of-the-vine/" },
  ] },
];

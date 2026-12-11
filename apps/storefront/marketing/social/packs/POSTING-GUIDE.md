# Cambridge TCG Social Campaign Posting Guide

Ready-to-paste captions, accessible alt text, safe-zone notes, and cookieless UTM links for the 30-asset ArtCraft social pack (`exports/<channel>/*.png`). Every editable studio master lives beside it in `masters/*.vectorcraft`.

## Channel Specifications & Safe Zones

| Channel | Assets | Dimensions | Safe-Zone Notes |
|---|---|---|---|
| **YouTube** | 6 thumbnails + 1 channel banner | `1280×720` / `2560×1440` | Banner text & lockup strictly inside centered `1546×423` all-device safe zone. |
| **Instagram / LinkedIn** | 2 × 5-slide carousels + 4 standalone cards | `1080×1350` (4:5) | 72 px margin on all sides; slide progress pills sit clear of UI chrome. |
| **X & Bluesky** | 8 feed cards + 1 profile header banner | `1600×900` / `1500×500` | Header shifts brand lockup & copy right of `x=380` to clear bottom-left circular avatar. |

## Ready-to-Paste Campaign Captions

### 1. Japan to UK £135 Import VAT (Carousel A / `yt-01` / `xb-01`)
> Ordering Japanese One Piece or Pokémon singles to the UK?
>
> A ¥4,000 card looks cheap until a separate parcel adds EMS shipping, 20% UK VAT, and an £8–£18 courier handling fee.
>
> Batch 10–20 singles inside your proxy window, check the £135 goods threshold against live ECB FX, and verify VAT collection before dispatch.
>
> Free browser-local calculator (zero login, live ECB FX):
> https://cambridgetcg.com/tools/import-calculator?utm_source=social&utm_medium=post&utm_campaign=japan_vat

### 2. Cardmarket vs eBay UK vs Whatnot Seller Fees (Carousel B / `yt-03` / `xb-03`)
> Same £200 trading card. Three very different bankable payouts in the UK:
>
> • Cardmarket: 5% (capped at €100 per item) → ~£189.68
> • Whatnot UK: 6.67% + 2.42% + 20% VAT on fees → ~£177.80
> • eBay UK Business: ~12.8% + £0.40 + 0.35% reg fee → ~£172.90
>
> Compare all 7 channels and build card-show cash/trade buylists locally in your browser:
> https://cambridgetcg.com/tools/seller-margin?utm_source=social&utm_medium=post&utm_campaign=seller_margins

### 3. PSA vs CGC UK Grading Breakeven (`yt-02` / `ig-card-01` / `xb-02`)
> Modern Grade 9 slabs routinely trade near raw Near Mint — so grading profit hinges on your Gem-10 hit probability.
>
> Compare CGC UK London bulk (~£16.80 inc. VAT, 25+ cards) vs PSA UK dealer submissions (£35–£65+) and solve your exact Gem-10 breakeven rate:
> https://cambridgetcg.com/tools/grading-roi?utm_source=social&utm_medium=post&utm_campaign=psa_cgc_uk

### 4. Pull-Rate & Box-Odds Reality (`yt-04` / `ig-card-02` / `xb-04`)
> Buying 12 loose booster boxes of a 1-in-12 chase card does not give 100% odds — it gives 64.8% (`1 - (11/12)^12`).
>
> Run exact binomial 50% and 90% milestones across 13 audited trading card games (with honest conservative-to-optimistic ranges where publishers hide rates):
> https://cambridgetcg.com/tools/pull-odds?utm_source=social&utm_medium=post&utm_campaign=pull_odds_tool

### 5. Spotting Resealed Boxes & Counterfeit Singles (`yt-05` / `ig-card-03` / `xb-05`)
> 4 non-destructive physical checks before trusting a high-value box or single:
> 1. Factory shrink seams & circular air-release vents
> 2. 10× directional foil relief (flat glossy SIR/Alt Art = counterfeit)
> 3. Digital 0.1g scale check against known set weights
> 4. Crisp rosette print & black core cardstock
>
> Full playbook + printable centering & condition worksheet:
> https://cambridgetcg.com/blog/spot-resealed-booster-boxes-fake-tcg-cards?utm_source=social&utm_medium=post&utm_campaign=fake_check

### 6. Hypergeometric Deck & Mulligan Math (`yt-06` / `ig-card-04` / `xb-06`)
> Running a 1-of engine card in a 60-card Pokémon deck leaves it trapped in your 6 Prize Cards 10.0% of games. Adding a second copy cuts total lockout risk to 0.85%.
>
> Model exact One Piece redraws, Pokémon 6-prize odds, MTG London mulligans, and Lorcana selective alters:
> https://cambridgetcg.com/play/odds?utm_source=social&utm_medium=post&utm_campaign=mulligan_tool

## Rebuild

```sh
node apps/storefront/marketing/social/packs/build-social.mjs
```

# Cambridge TCG ArtCraft Stock Library

Reproducible native vector stock artworks and topic-specific OpenGraph share cards for `cambridgetcg.com`, built with `vectorcraft-cli` and `photocraft-cli` using Cambridge TCG's Obsidian Tech Vault palette (`src/app/themes.css`) and official reversed vector lockup (`marketing/kit/logo/lockup-horizontal-reversed.svg`).

## Outputs

- **20 editable `.vectorcraft` studio masters** in `masters/stock-<slug>.vectorcraft` (openable directly in `VectorCraft.app`, live Inter typography, native vector layers, zero conversion warnings)
- **20 crisp `1200×575` WebP editorial covers** in `public/images/stock/stock-<slug>.webp`
  - 8 unique covers for `/blog` playbooks
  - 6 unique covers for `/guides` handbook pages
  - 6 unique covers for `/tools` calculators & standards validator
- **20 branded `1200×630` progressive OG share cards** in `public/images/stock/og-<slug>.jpg`

## Rebuild

```sh
node apps/storefront/marketing/stock/build-stock.mjs
```

Requires `vectorcraft-cli` and `photocraft-cli` on `PATH` or in `~/.local/bin`.

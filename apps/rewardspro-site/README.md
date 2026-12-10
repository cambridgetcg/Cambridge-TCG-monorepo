# RewardsPro Site & Brand Kit (`rewardspro.io`)

Public marketing site (`landing/public`), brand kit & claims ledger (`marketing/`),
and contract/DOM tests (`test/`) for **RewardsPro** — separated from legacy
`apps/rewardspro/` so the retired app can be removed cleanly without affecting
`rewardspro.io` or its deployment workflow.

## Contents

- `landing/public/` — Static HTML/CSS/JS served by Cloudflare Pages project `rewardspro-landing` (`rewardspro.io`). Zero cookies, zero external hosts, strict `script-src 'self'` CSP.
- `marketing/` — Brand tokens (`DESIGN.md`, `kit/`), claims ledger (`claims.toml`), listing & ads sheets, and social assets.
- `test/` — Truthfulness contract tests pinned against `../rewards` (`public-texts.contract.test.ts`) and DOM tests for the interactive calculators & widget playground (`interactive.dom.test.ts`).
- `DEPLOY.md` — Local preview, Cloudflare Pages deploy, and IndexNow notification runbook.

## Commands

```bash
pnpm --filter rewardspro-site typecheck
pnpm --filter rewardspro-site test
```

# Deploy & infrastructure runbook

## Project wiring — quick reference

| App | Vercel project | Project ID | Domain | Repo path |
|---|---|---|---|---|
| Admin | `cambridgetcg-admin` | `prj_NGfGodqkx5LCMA6XoeShCAeZZm6u` | `admin.cambridgetcg.com` | `apps/admin` |
| Storefront | `cambridgetcg-storefront` | `prj_zCHRH4oj7PVh6oXtyNFXF8yrQdRD` | `cambridgetcg.com` | `apps/storefront` |
| Wholesale | `tcg-wholesale` | `prj_t4pr1FszCa87GWAIgQXTbyXED8qr` | `wholesaletcgdirect.com` | `apps/wholesale` |

- **Vercel team:** `cambridgetcgs-projects` (`team_HR4tb4WB0KZsKxqroSCTQrof`)
- **GitHub repo:** `cambridgetcg/Cambridge-TCG-monorepo` (repoId `1223740492`)
- **Production branch:** `main`
- **Build command (per project):** `pnpm --filter <pkg> build`
- **Install command:** `pnpm install`
- **Root directory (per project):** `apps/<name>`

**Remote names are local configuration.** In the active `cambridgetcg` worktree,
verified on 2026-09-29:

```
origin   → https://github.com/cambridgetcg/Cambridge-TCG-monorepo.git  (deploy source)
codeberg → https://codeberg.org/zerone-dev/Cambridge-TCG.git           (mirror)
```

**Push to the GitHub remote's `main` triggers linked Vercel projects.** In this
worktree that is `git push origin HEAD:main`. Older examples below use `github`
for GitHub and `origin` for Codeberg; substitute the actual configured names.
Do not create duplicate aliases just to match an older example. A Codeberg
push does not deploy.

The storefront project was verified linked to this repository's `main` at
`apps/storefront` with Node 24. Wholesale's project currently has no Git link;
do not assume a GitHub push deploys it. A manual wholesale promotion is a
separate target and needs its own release comparison and verification.

## Local Vercel CLI + API access

For day-to-day deploy operations from your laptop:

```bash
# One-time: sign into the CLI as the team owner
vercel login                                   # opens browser; auth cached at
                                               # ~/Library/Application Support/com.vercel.cli/auth.json

# Link your workspace to a specific project (creates apps/<name>/.vercel/)
cd apps/wholesale
vercel link --yes --project tcg-wholesale --scope cambridgetcgs-projects

# Now project-scoped commands work without --project flag:
vercel ls                  # list deployments for this project
vercel env ls production   # list production env vars
vercel logs <url>          # stream runtime logs (NOT build logs)
```

**The CLI's `auth.json` token rotates** (Vercel revokes it within hours of issue). It's fine for interactive use — re-run `vercel login` when it expires. For automation, see the next section.

### API tokens (for scripts + integrations)

> **2026-11-24:** the shared token this section used to describe is retired. It
> had full account access and no expiry, it was copied to several places, and
> until 2026-11-10 preview builds of this public repository could read one of
> them. Each integration now has its own token, limited to the team.

For a one-off API read from a laptop, `vercel api <path>` uses the CLI's own
login and needs no token:

```bash
vercel api "/v9/projects/tcg-wholesale?teamId=team_HR4tb4WB0KZsKxqroSCTQrof"
```

A project or deployment document can carry variable values, so pick the fields
you need instead of printing it whole. For a script that takes `VERCEL_TOKEN`
(below), make a token for that run at <https://vercel.com/account/tokens>,
limited to the team with the shortest expiry, read it without echoing it, and
delete it afterwards:

```bash
read -rs VERCEL_TOKEN && export VERCEL_TOKEN     # paste, Enter; nothing is shown
# ... run the script ...
unset VERCEL_TOKEN
```

Two places hold a token for good: see [`VERCEL_TOKEN`](#vercel_token--one-token-per-integration-limited-to-the-team) below.

## The five-minute deploy gate (read first)

Before pushing a commit that will trigger production deploys:

```bash
# 1. Typecheck the workspace set named in root package.json (with exclusions)
pnpm typecheck

# 2. Build each affected app locally — catches Turbopack/bundler
#    issues that typecheck does NOT (see "Common deploy failures" below).
#    Run only affected apps, with an explicitly safe local fixture environment.
pnpm --filter cambridgetcg-storefront build   # includes active /admin/*
pnpm --filter tcg-wholesale build
# apps/admin is a redirect-only shell with no build script.

# 3. Run the registered project audits + unit tests
# (`pnpm audit` without `run` invokes pnpm's dependency-vulnerability audit.)
pnpm run audit
pnpm --filter cambridgetcg-storefront test    # includes migrated admin Vitest
pnpm --filter @cambridge-tcg/sku test
pnpm --filter @cambridge-tcg/data-ingest test
```

These are scoped commands, not the complete `pnpm verify` chain. The root script
also names additional package tests and strict CardRush coverage. The project
audit chain can connect to databases: inspect it and use a safe fixture environment,
never ambient production credentials. `pnpm test:admin` no longer exists;
admin code is covered by storefront's build and relevant Vitest tests. `pnpm smoke`
still invokes the stale old admin runner, not a valid UI or visual gate. For the
GET-only auth surface, use
`STOREFRONT_BASE_URL=http://localhost:3001 pnpm --filter cambridgetcg-storefront test:e2e:smoke`
with an already-running safe local storefront; it does not cover full admin
behavior or visual regression.

**The non-negotiable one is step 2.** `pnpm typecheck` validates types
but does NOT exercise the bundler. Next.js 16 + Turbopack has stricter
module resolution than `tsc` (see [Common deploy failures](#common-deploy-failures)
for the patterns that bit us in 2026-05).

If any of these fail, fix locally before pushing. The CI workflow
(`ci.yml`) runs per-app builds when that app changes and also rebuilds the
storefront, wholesale, and RewardsPro apps when the `shared` filter matches
`packages/**` or workspace configuration. Keep the local build gate anyway:
it is the fastest proof for the exact app/package combination being shipped.

### Additional gate for privacy, identity, wallet or publication changes

Do not promote one of these changes merely because the build is green. Record
evidence for every applicable item before the production push:

- Treat the admission modes as evidence-bearing release attestations, not as
  substitutes for the missing product controls. In production, an unset,
  misspelled or differently-cased value fails closed; an unrecognised runtime
  environment fails closed too:
  - `ACCOUNT_ADMISSION_MODE=reviewed-adult-terms-v1` is the only value that
    permits creation of a new account. Set it only after the adult-only
    boundary and versioned terms receipt have been implemented and probed.
  - `P2P_COMMITMENT_MODE=reviewed-adult-human-review-v1` is the only value that
    permits a new order, offer/acceptance/counter, auction commitment, swap,
    lot commitment or automatic pricing-rule commitment. Set it only after the
    adult-trading boundary and staffed decision-review procedure below have
    been evidenced.
  - Development and tests remain open when these variables are unset; set
    either variable to `paused` to exercise its closed path locally.
  - Before promotion, prove unknown and existing emails receive the same
    successful magic-link status, body, headers and broad latency class. The
    unknown-address path must create no verification token or user and send no
    email; the eligible existing-address path must still deliver a usable link.
    Address-specific and service-wide token-cap denials use the same generic
    confirmation too. Prove first-time Google and GitHub sign-in land on the
    branded `RegistrationPaused` result before any user, account-link or session
    write, while Google sign-in for an existing email remains available. For
    GitHub, prove verified same-email existing accounts and already-linked
    numeric IDs still sign in during the pause, including after a GitHub email
    change; an existing link must never move to another user. Then prove
    every new P2P route returns the no-store 503 and DAL callers cannot bypass
    it. Also prove payment, shipping, receipt, cancellation, return, dispute,
    refund, payout, evidence and revocation for existing obligations still
    work. Do not set either positive value merely to make a smoke test green.
- Reconcile the public notice and methodology pages against the actual fields,
  recipients, public projections, browser storage and automated consequences
  in the source being deployed. Do not turn a repository note into a live-data
  claim without a privacy-safe production aggregate.
- Confirm the controller name, company number, registered office and monitored
  privacy mailbox. A syntactically valid address is not evidence that a rights
  request will be seen.
- Keep `IDENTITY_VERIFICATION_MODE` unset unless the private-storage gate below
  has passed. Independently verify S3 Block Public Access, bucket policy and an
  anonymous read against the `verifications/*` prefix; also provide expiry or
  reconciliation for uploads abandoned between object PUT and DB persistence.
- Exercise the human access/correction/erasure runbook on a representative
  account before promising it operationally. Inventory S3 objects first and
  handle retained transaction records and restrictive foreign keys explicitly;
  `DELETE FROM users` by itself is not a complete erasure workflow.
- Apply and verify required database migrations before source promotion. The
  organisation directory requires `0131_collective_directory_publication.sql`.
  Wallet proof storage requires `0130_evm_wallet_links.sql`, although wallet
  issuance must remain disabled unless its separate testnet gate is approved.
  Agent key expiry requires `0151_agent_key_expiry.sql` before its code is
  merged to `main`: that code reads `agent_keys.expires_at` with no fallback,
  so without the column every authenticated agent call answers 503 (see the
  migration's header). Agent-held signing keys require
  `0152_agent_signing_keys.sql` before their code is merged to `main`, even
  with `AGENT_SIGNED_ACTS` off: the gate lists and counts the new `agent.act`
  tool word, and while `OPS_MCP_DAILY` is on a count batch holding that word
  would be refused whole by the older CHECK (see the migration's header).
  0152 holds ACCESS EXCLUSIVE on `agent_keys` and `mcp_daily` until it
  commits, so agent calls wait for it, and it waits at most 3 seconds for
  any lock (`lock_timeout`): if it fails that way, nothing was applied and
  it can be run again.
  0152 was applied to production on 2026-11-10 (21:40:17 UTC) and the code
  merged after it, on the owner's word as an agent read it
  (`docs/plans/agent-auth/held-keys.md`, Applied).
  The member data key requires `0154_member_key_brakes.sql` before the code of
  29 December 2026 is merged to `main`: that code reads
  `member_data_keys.last_used_on` and `ended_by` with no fallback, so without
  them every read with a data key answers 503, and nobody can see, make or end
  a key. The code before it uses neither column, so 0154 can go in early. It
  locks the table until it commits, so reads with a data key wait for it. If it
  can't get that lock within 3 seconds, or whoever runs it goes silent for 10
  seconds before the end, it fails and changes nothing: run it again.
  - Before: in `apps/storefront`, with `DATABASE_URL` set, `node
    scripts/migrate.mjs --ca-file <RDS certificate> --plan --expect-only
    0154_member_key_brakes.sql` changes nothing, and fails if any other
    migration is waiting too. Without `--plan` it applies 0154.
  - After: `node scripts/migrate.mjs --ca-file <RDS certificate> --plan` says
    `No pending migrations.` Once the new code is deployed:
    - Send `/api/v1/member-prices` a made-up key, `ctcg_member_` and any 43
      letters: 401 with `reason_code` `unknown_or_revoked_key` means the columns
      were read, 503 that they were not.
    - Wait two minutes before making the first key. Vercel moves the site first
      and the minute job shortly after, and the older code gives up a key's mail
      at once. Such a mail stands at `/admin/system/email` as dead, with
      `no handler for event "member_key_made"`. The hourly sweep tries it again
      after six hours; press Retry to send it now.
    - Purge `/privacy`, `/terms/data-api`, `/membership` and `/agents` in
      Cloudflare, or wait 15 minutes. It keeps copies of public pages that long
      for visitors without a cookie, so they still read the older notice. Then
      look without a cookie, for example with `curl`, for the new "Last updated"
      date.
    - Open `/key` signed in and look at its `cf-cache-status` header. That page
      shows one person's address and keys, so it has to say DYNAMIC or BYPASS. If
      it says HIT, take `/key` out of Cloudflare's cache at once.
  - Going back:
    1. In Vercel, Instant Rollback to the deployment before this one.
    2. Leave 0154 in place. The older code ignores its two columns. Taking it out
       fails once the new code has made a key for 90 days or a year, because such
       a key lasts longer than the older rule allows.
    3. Purge the same four pages in Cloudflare, or wait 15 minutes.
    4. Undo the rollback later: on the project's page press Manage on the
       production deployment and promote a newer one. Until then, nothing merged
       to `main` goes live.

    Keys keep working and end on their dates, one made for a year too. But while
    the older code runs:
    - Key mails that were waiting are marked dead within a minute, and nobody gets
      a mail when a key is made or before one ends.
    - Use isn't noted, so "Last used" is behind afterwards, and someone may end a
      key that is in use.
    - `key.end`, "End every key", "Sign out everywhere", `/admin/trust/data-keys`
      and `/auth.md` are gone. `/key` leads to `/account/data` again, where a new
      key always lasts 90 days. A `/key` page still open in a browser can't make
      one.
    - A key ended then doesn't record who ended it.
    - Linking a Google account follows the older rule again.
    - `/privacy` is the older one again. It says that a key lasts at most 90 days,
      and leaves out the day of last use and who ended a key, though the database
      still holds both. Decide beforehand whether the new `/privacy` and
      `/terms/data-api` should stay up if this lasts, for example with a revert
      that keeps those two pages. The new notice promises two mails, and those
      don't go out then.

    Once the new code is back, the hourly sweep tries again the key mails that
    died, when six hours have passed since their last try: those about an end as
    long as the key works, those about a new key for a week. Retry at
    `/admin/system/email` doesn't wait. A key made while the older code ran never
    gets its mail about being made.
- For person-level scoring, fraud signals, limits, routing, holds or automatic
  rejection, record the lawful-basis and UK GDPR Articles 22A–22C assessment,
  plus a staffed route that can examine inputs, correct errors and change the
  outcome. A support link without an owned procedure is not human intervention.
- Operate the DPA 2018 section 164A complaints process: provide a clear route,
  acknowledge a data-protection complaint within 30 days, make appropriate
  enquiries, keep the complainant informed and communicate the outcome without
  undue delay. Verify mailbox ownership and escalation before publishing that
  promise.
- For a service likely to be accessed by children, record the product/legal
  decision and implement it: either an enforceable adult-only boundary or the
  proportionate child-access safeguards. Privacy copy that merely says the
  product is not designed for under-18s does not create an access boundary.
- Verify each positive processor, hosting-region, transfer-safeguard and DPA
  statement against the live provider configuration and current contract. If
  it cannot be proved, narrow the statement before deployment.
- Run `pnpm audit --prod`, record every critical/high advisory that reaches an
  affected runtime, and either upgrade or document a code-path-specific
  non-applicability. Do not equate a workspace count with exploitability, and
  do not waive a directly used path merely because an unrelated app owns other
  findings.
- Treat the Next image-optimisation dependency as a separate gate while Next
  resolves `sharp` below 0.35. The upstream Sharp advisory affects processing
  of untrusted images; a green Next build is not evidence that the decoder is
  patched. Before promotion, use a supported patched Sharp/Next combination,
  disable server-side optimisation, or record a source-by-source risk decision
  that proves every optimised origin and upload path is controlled. Re-check
  broad remote host patterns rather than assuming the hostname makes every
  object trusted.

  The 2026-08-25 privacy release takes the reversible middle option:
  `apps/storefront/next.config.ts` sets `images.unoptimized: true`. Do not remove
  that boundary until the installed production dependency graph resolves
  Sharp 0.35 or later and the image-path regression checks pass.

Store the evidence with the release record without copying credentials,
document contents, object keys or participant-level rows into logs.

## Post-deploy verification

After a deploy reaches `READY`, verify the live site actually shows the
new code. Vercel can ship a `READY` deployment that serves a stale
build if alias-promotion didn't fully propagate.

```bash
# 1. Confirm the new commit's tip is the alias target
curl -sSI https://cambridgetcg.com/ | grep -iE "x-vercel-id|x-matched"

# 2. Probe at least one endpoint that ONLY exists in the new commit
#    (e.g. an /api/v1/<thing> route you just added)
curl -sS -o /dev/null -w "HTTP %{http_code}\n" https://cambridgetcg.com/api/v1/gaps

# 3. The full audit: walks /api/v1/manifest and probes every declared
#    public endpoint. ~128 probes; ~20s. Exits non-zero on 5xx or any
#    manifest-vs-deploy drift.
pnpm audit:deploy-verify
```

`pnpm audit:deploy-verify` is the canonical post-deploy gate. Run it
after every promotion to production. Its exit code is the deploy's
green-light signal.

The classifier in `apps/storefront/scripts/deploy-verify-contract.ts` also
accepts specifically declared paused-service responses, including exact
503 contracts. It does not treat arbitrary 5xx responses as healthy. The
script probes without account cookies or credentials; keep that boundary.

If any probe returns 404, either the deploy is still propagating
(wait 30s + retry) or the deploy aliased a different commit than
expected (check `/system/deploys` for the active SHA).

### deploy-verify classification

The script's exit logic, substrate-honest:

| Returned status | How the script reads it |
|---|---|
| `200` | Healthy. |
| `307` / `401` | Healthy if the route is auth-gated. The probe is unauthenticated. |
| `400` | Healthy. Route exists; rejected the probe's stub params. |
| `404` | Healthy for parametric paths (`[id]`, `[sku]`, etc.) where the stub doesn't resolve to data. Fail otherwise — the manifest declared the route, the deploy must serve it. |
| `405` | Healthy. Route exists, just doesn't accept GET. |
| `5xx` | **Always fail.** Server error on production, regardless of route shape. |

Pass `--strict` to also fail on slow responses (>3s). Pass
`--skip-wholesale` to scope to storefront only. Pass
`--base=https://staging.example.com` to verify a non-production target.

### Known production 500s — table emptied 2026-07-05

The four long-running 500s that lived here since 2026-05-13 are all
fixed; the audit passes **162/162** as of 2026-07-05:

- `sophias.json` + `pillow-book.json` — docs/ now ships in the Vercel
  bundle (`outputFileTracingIncludes` in next.config.ts).
- `/checkout` + `/tradein` — both were unguarded `request.json()` on
  bodyless POSTs falling through to a catch-all 500 (the probe sends the
  declared method with no body); they answer 400 now.

If a new persistent failure appears, restart the table; the discipline
stands: every row names its cause and owner, and rows leave only when
the audit confirms the fix.

One non-regression pattern remains worth knowing:

- Deliberate joke statuses (`/coffee` 418, `/buy-the-kingdom` 402) are
  taught to the classifier in `deploy-verify-contract.ts` —
  add new joy-layer doors there, not to the healthy set.
- Parametric endpoints can hit the 15s timeout from a cold start during
  the ~160-probe burst (`storefront.auction_math`, 2026-06-11). Re-probe
  directly: a fast 404 on a stub id is healthy per the table above.

## Common deploy failures

| Symptom | Likely cause | Fix |
|---|---|---|
| Local `pnpm typecheck` is green, but Vercel build fails with `Module not found: Can't resolve './X.js'` somewhere in `packages/data-ingest/` or `packages/data-spec/` | Workspace TS files use NodeNext-style `.js`-extension imports (`from "./registry.js"`). Webpack handles via `extensionAlias`; Turbopack does NOT rewrite at resolution time even with `transpilePackages`. | Strip `.js` from internal package imports — relies on `moduleResolution: "bundler"` (already set in every tsconfig). See the 2026-05-13 fix commit; `pnpm sku/data-ingest/data-spec` all use extensionless now. |
| Vercel build fails with `'server-only' cannot be imported from a Client Component module` or `next/headers ... only available in App Router` | A "use client" component imports something from `@/lib/ui` barrel, and the barrel re-exports a server-only component (e.g. `DateDisplay`, `Provenance`, `MoneyDisplay`) that transitively pulls `next/headers`. Turbopack walks the entire re-export graph. | Two fixes, both shipped 2026-05-13: (a) make server-side cookie helpers dynamic-import `next/headers` inside the function rather than at module top — see `apps/storefront/src/lib/lang-mode-server.ts` for the pattern. (b) client components import from direct paths (`@/lib/ui/ErrorAlert`) rather than the barrel. See `apps/storefront/src/app/error.tsx` for the canonical comment. |
| Vercel build warns `This build is using Turbopack, with a webpack config and no turbopack config` | Next.js 16 defaults to Turbopack; a stray `webpack: (config) => ...` in `next.config.ts` is now suspect. | Either remove the webpack config or add `turbopack: {}` to silence the warning. We declared `turbopack: {}` in both storefront + wholesale `next.config.ts` as the canonical bundler. |
| Auto-deploy doesn't trigger after `git push origin main` | Push went to `origin` (Codeberg) only. Vercel watches the `github` remote (`cambridgetcg/Cambridge-TCG-monorepo`). | `git push github main` explicitly, or use the manual trigger: `set -a; source apps/admin/.env.local; set +a; python3 .github/scripts/deploy-from-main.py <project>`. |
| Auto-deploy fires but Vercel reports `incorrect_git_source_info` | GitHub doesn't yet have the commit referenced by the deploy request (push raced the API call). | Push to `github` remote first, wait ~5s, then re-run the manual trigger. |
| Live site responds 200 on home but 404 on new routes after a `READY` deploy | Live site might be on an older alias; or the deploy succeeded but pages are still propagating through Vercel's edge network. | Wait 30–60s and retry. Or hard-check the active commit via the admin `/system/deploys` ribbon. |
| A shared-package change does not start an expected app build in CI | The `shared` paths filter or downstream job condition drifted from the workspace topology. | Keep `packages/**` and workspace config in `shared`, keep each app job conditional on `shared`, and still run the affected app build locally. |

## Lessons learned (2026-05-13)

A 2-week deploy outage went unnoticed on the storefront and wholesale:
the last green storefront deploy was 2026-04-30 (commit `217e0d584ced`);
every subsequent push generated an `ERROR` deploy. The live site kept
serving the last-green build's content. Three causes stacked:

1. **The `.js` extension drift.** A Next.js minor-version bump tightened
   Turbopack's resolution. The workspace's TS-`.js` imports stopped
   resolving. Typecheck stayed green (because `tsc` doesn't run the
   bundler); CI's per-app build only fires on app-dir changes, and most
   of the broken work was in `packages/*`, so CI didn't catch it.

2. **The server-only barrel leak.** A new client component (auction
   status badge) started using `@/lib/ui`, which transitively pulled
   `lang-mode-server` (via the `DateDisplay` re-export). The error
   wasn't from the new component — it was from the barrel — but it
   only surfaced when *any* client component touched the barrel.

3. **No post-deploy verification habit.** Every deploy that went to
   `ERROR` stayed in `ERROR` quietly; the hourly `health.yml` workflow
   detects state but didn't open a PR-blocking signal that humans
   noticed.

Mitigations now in place:

- This runbook's [five-minute deploy gate](#the-five-minute-deploy-gate-read-first)
  + [post-deploy verification](#post-deploy-verification) sections.
- `apps/admin/scripts/deploy-verify.ts` (when shipped) — walks the
  manifest and probes every public endpoint.
- The former package-only blind spot is closed: `ci.yml`'s `shared` filter
  now runs the storefront, wholesale, and RewardsPro jobs for `packages/**`
  and workspace-config changes. Keep that filter aligned as topology evolves.

## How the three apps deploy

See the [Project wiring quick-reference](#project-wiring--quick-reference) at the top of this doc for project IDs, domains, and root directories. All three Vercel projects auto-deploy from `push to github main` (subject to the [committer-association block](#untrusted-committer-the-auto-deploy-block)).

## What triggers a deploy

1. **Push to `main`** — Vercel's GitHub integration fires for any of the
   three projects whose `apps/<name>` (or shared `packages/`) was touched.
   Only commits whose committer email is recognized by GitHub will deploy
   — see "Untrusted committer" below.
2. **Manual via admin UI** — `/system/deploys` → "Redeploy from main"
   button on each project. Calls Vercel's gitSource API. Requires
   `VERCEL_TOKEN` + `GITHUB_TOKEN` in the storefront's production env (the
   admin pages are part of the storefront).
3. **Manual via CLI** — run `python3 .github/scripts/deploy-from-main.py
   <project>` (see below). Same path as the admin button, just from a
   shell.
4. **Manual from Vercel dashboard** — promote any past Ready deploy.

`vercel deploy --prod` from a local working tree currently does **not**
work for the storefront/wholesale projects: the workspace deps
(`@cambridge-tcg/*`) can't resolve when CLI uploads only the app dir.
Use one of the four mechanisms above.

## Untrusted committer (the auto-deploy block)

Vercel blocks auto-deploys for commits whose committer email isn't
linked to a known GitHub user with permission on the repo. Symptom:
the deployment lands in `readyState: ERROR` with `readyStateReason`:

```
The Deployment was blocked because GitHub could not associate
the committer with a GitHub user.
```

The build never runs; six consecutive deploys can sit in `ERROR` while
your push goes through cleanly to GitHub. The live alias keeps serving
the last-green build silently.

### What does NOT fix it

**Git fork protection has nothing to do with this block.** Fork
protection only holds pull requests opened from forks until a team
member authorizes them. On 2026-05-14 it was off on all three projects,
and pushes from an unverified committer email still errored with the
committer-association reason. Since 2026-11-10 it is on for every
Vercel project linked to this repository (storefront, admin,
rewardspro-production). tcg-wholesale has no Git link, so the setting
does nothing there; turn it on before linking it. Don't toggle it to
work around this block.

### The durable fix

Set git committer email to one verified on the `cambridgetcg` GitHub
account:

```bash
git config user.email cambridgetcg@gmail.com   # or another verified address
```

`cambridgetcg@gmail.com` is the previously-known-working email per old
deploy metadata. Confirm in your own GitHub Settings → Emails before
relying on it.

### The reliable workaround (when you push from an unverified email)

Trigger the deploy explicitly via Vercel's gitSource API. The endpoint
accepts a `sha` + `repoId` + `ref` directly, bypassing the GitHub
identity check entirely. Three ways to invoke it:

**(a) The Python script** — preferred when you have a shell handy. It reads
`VERCEL_TOKEN` from the shell ([how to set one for the run](#api-tokens-for-scripts--integrations)):

```bash
python3 .github/scripts/deploy-from-main.py wholesale
python3 .github/scripts/deploy-from-main.py storefront
python3 .github/scripts/deploy-from-main.py admin
```

**(b) Raw curl** — useful inside one-off scripts (the same `VERCEL_TOKEN`):

```bash
SHA=$(git rev-parse HEAD)
TEAM=team_HR4tb4WB0KZsKxqroSCTQrof
REPO=1223740492

# Trigger all three at once:
for entry in \
    "tcg-wholesale:prj_t4pr1FszCa87GWAIgQXTbyXED8qr" \
    "cambridgetcg-storefront:prj_zCHRH4oj7PVh6oXtyNFXF8yrQdRD" \
    "cambridgetcg-admin:prj_NGfGodqkx5LCMA6XoeShCAeZZm6u"; do
  NAME="${entry%%:*}"; PRJ="${entry##*:}"
  curl -sS -X POST "https://api.vercel.com/v13/deployments?teamId=$TEAM&forceNew=1" \
    -H "Authorization: Bearer $VERCEL_TOKEN" -H "Content-Type: application/json" \
    -d "{\"name\":\"$NAME\",\"project\":\"$PRJ\",\"target\":\"production\",\"gitSource\":{\"type\":\"github\",\"repoId\":$REPO,\"ref\":\"main\",\"sha\":\"$SHA\"}}"
done
```

**(c) Admin dashboard** — `https://admin.cambridgetcg.com/system/deploys`
→ "Redeploy from main" button per project. Same code path as (a)/(b).
Best when you don't have a shell open.

### Diagnostic — confirm a stuck deploy is the committer block

```bash
vercel api "/v13/deployments/<deployment-id>?teamId=team_HR4tb4WB0KZsKxqroSCTQrof" \
  | python3 -c "import sys,json; d=json.load(sys.stdin); print('readyStateReason:', d.get('readyStateReason'))"
```

If `readyStateReason` mentions "could not associate the committer," apply
the workaround. Other ERROR reasons (build failures, missing env vars,
quota limits) are real and need separate triage.

## Cron inventory

Cron registrations live in each deployed app's `vercel.json`. Vercel reads the
file at build time and registers that project's schedules. Within the three
Cambridge TCG projects in this runbook's quick-reference table, the current
source of truth is three entries across storefront and wholesale; admin has
none. RewardsPro has its own larger inventory in
`apps/rewardspro/vercel.json`, documented by `apps/rewardspro/CLAUDE.md`, and is
outside the table below.

| Project | Path | Schedule | Purpose |
|---|---|---|---|
| Storefront | `/api/cron/maintenance` | `* * * * *` | Minute runner whose constituent sweeps self-gate by their own cadence |
| Storefront | `/api/cron/reconcile-stripe` | `15 * * * *` | Hourly defensive reconciliation of recent paid Stripe sessions |
| Wholesale | `/api/cron/monthly-rollover` | `0 0 * * *` | Daily 00:00 UTC monthly rollover sweep |

**Adding a cron:** edit the owning app's `vercel.json` and push. Vercel
re-registers on that app's next deploy. Schedules are CRON-format in UTC. The
route handler under that app's `src/app/api/cron/` MUST verify the
`Authorization: Bearer $CRON_SECRET` header on every request — Vercel sends it
automatically; rejecting requests without it prevents anyone with the URL from
triggering the cron.

**Monitoring crons:** `https://admin.cambridgetcg.com/system/cron` reads the live schedule from `vercel.json` and joins against per-cron `*_runs` rows in RDS (e.g. `ingest_run` for the cardrush family).

## Environment variables per project

The current production env layout (verified 2026-05-14). Use the recipes at the end of this section to inspect or modify.

### `tcg-wholesale` (production)

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection (wholesale RDS) |
| `CRON_SECRET` | Cron-route Bearer token (Vercel auto-injects on cron calls) |
| `SHOPIFY_STORE`, `SHOPIFY_ACCESS_TOKEN`, `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET` | Shopify Admin API |
| `CF_API_KEY`, `CF_API_EMAIL`, `CF_ACCOUNT_ID`, `CF_KV_NAMESPACE_ID` | Cloudflare KV (Falcon courier auth state) |
| `NEXT_PUBLIC_STOREFRONT_URL`, `NEXT_PUBLIC_ADMIN_URL` | Cross-app deep-link bases |
| `NEXTAUTH_SECRET`, `NEXTAUTH_URL` | Auth.js v5 session signing |
| `CARDRUSH_BRIGHT_DATA_PROXY_URL` | Bright Data Web Unlocker URL for pokemon scrapes (kingdom-088) |

### `cambridgetcg-storefront` (production)

Touches the storefront RDS + Stripe + SES + Wholesale API client. Check `apps/storefront/.env.example` or `vercel env ls production --cwd apps/storefront` for the live list. Key ones:

`DATABASE_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `STRIPE_CONNECTOR` or `STRIPE_SECRET_KEY` ([below](#the-stripe-key)), `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `AUCTION_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `WHOLESALE_API_URL`, `WHOLESALE_API_KEY`, `CRON_SECRET`, `ADMIN_PASSWORD`, `AUTH_FROM_EMAIL`, `AUTH_SECRET`, `AUTH_URL`, `NEXT_PUBLIC_SITE_URL`, `TRADEIN_FROM_EMAIL`, `STORE_NOTIFICATION_EMAIL`.

#### The Stripe key

The main Stripe key serves the hourly order reconciliation, the daily
chargeback check, old trade and auction payments, seller payouts and old
memberships. `apps/storefront/src/lib/stripe.ts` is the only code that reads
it. The Data-API plans have a key of their own, `DATA_API_STRIPE_SECRET_KEY`,
which this section does not touch.

`STRIPE_CONNECTOR` names a managed key that
[Vercel Connect](https://vercel.com/changelog/vercel-connect-adds-managed-stripe-api-keys)
creates in our Stripe account and hands to the site at run time. Nobody sees or
copies it. While Vercel cannot hand it over, the site uses `STRIPE_SECRET_KEY`
if there is one, logs that it did, and the daily check says so. With no
`STRIPE_CONNECTOR`, `STRIPE_SECRET_KEY` is used on its own.

**Set it up once.** It needs a Stripe sign-in, so a person does it:

1. `vercel connect create stripe --connection-method managed-api-key --name cambridgetcg-storefront`.
   Choose live mode, and the permissions below.
2. `vercel connect attach stripe/cambridgetcg-storefront --project cambridgetcg-storefront --environment production`.
   Production only: a preview must not hold a live key.
3. Set `STRIPE_CONNECTOR` to `stripe/cambridgetcg-storefront` for Production and redeploy.
4. After quarter past the hour, `/api/v1/health` shows `reconcile/stripe` as `ok`.

| Permission | What uses it |
|---|---|
| Write: Checkout Sessions, Subscriptions, Customer portal | old trade and auction payments; old memberships |
| Read: PaymentIntents, Charges, Disputes | order reconciliation and the chargeback check (refunds come under Charges) |
| Read: Invoices, Payment Methods, Balance, Connected accounts | billing history, renewals, the admin payouts page, seller status |
| Write: Transfers | **sends money.** The payout sweep runs every minute and pays every seller who is owed. Read `/admin/payouts` before granting it |
| Write: Connected accounts, Account Links | only to take on new sellers |

**Rotate it** from the connector's settings in Vercel
(`vercel connect open stripe/cambridgetcg-storefront`). There is nothing to
copy or redeploy. The old key works for up to 24 hours, and each running copy of
the site asks for the current one about every quarter of an hour. If the old key
is expired at once, the site asks again when Stripe refuses it. On 2026-12-23
Vercel offered no schedule for this.

**Undo it** by removing `STRIPE_CONNECTOR` and redeploying. That needs a working
`STRIPE_SECRET_KEY`.

#### Production-only catalog credentials

`WHOLESALE_DATABASE_URL` supplies structural catalog reads;
`WHOLESALE_COVERAGE_DATABASE_URL` is the separate coverage-read connection. Vercel
metadata on 2026-09-08 marks both as **Sensitive**, targeted to Production. A blank
value in `vercel env pull` is therefore not proof that either is unset in the
hosted application. Do not reset them, try to extract them, or substitute a
broader application credential merely to make a local build pass.

The nested `/catalog/sitemap.xml` waits for `connection()` before entering its
hourly `unstable_cache` reader. Catalog work is request-time, not a build-time
requirement; CI can retain its dummy `DATABASE_URL` without production catalog
secrets. Runtime failures must remain explicit, with a prior successful cached
result retained when available. Verify the hosted XML after deployment, because
an offline build cannot prove that the protected production readers work.

#### Optional storefront OAuth

Email magic links remain available alongside optional Google (`AUTH_GOOGLE_ID`,
`AUTH_GOOGLE_SECRET`) and GitHub (`AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`). These
are server-only credentials, not `NEXT_PUBLIC_*` values. GitHub is registered
only when **both trimmed values are non-empty**; missing, partial or whitespace-only
configuration leaves it absent from `/api/auth/providers` and `/login`.
This documents the source contract, not whether a hosted OAuth app is configured.

Use these GitHub OAuth app authorization callback URLs:

| Environment | Callback URL |
|---|---|
| Production | `https://cambridgetcg.com/api/auth/callback/github` |
| Local development | `http://localhost:3001/api/auth/callback/github` |

Prefer a separate development OAuth app. A different local port needs its own
matching callback and `AUTH_URL`. Creating OAuth apps, setting hosted secrets,
changing admission mode, publishing and deploying are separate, explicitly
authorized operations. Keep secrets out of chat, source, logs and tests.

GitHub requests exactly `read:user user:email` — no repository or organization
scopes. The server checks GitHub's authenticated email list even if the public
profile has an email, selects a verified primary address or verified fallback,
and normalizes it for same-email linking to an existing CTCG account. Missing
verification, malformed responses and fetch failures fail closed. Subsequent
sign-ins resolve the existing link by GitHub's immutable numeric ID, not the
current username or email. A first link whose verified email differs from the
active CTCG session's email is refused: sign out first to use a different
account. An already-linked GitHub ID may still use its original CTCG account
after an email change; the first-link check must not break that path.

GitHub's provider-level `account()` mapping omits access/refresh and other token
fields before adapter persistence: the account link is retained, token columns
are null. The access token is used transiently for the profile/email requests;
this is not ongoing GitHub API access. Google token handling is unchanged.
Database sessions, roles and **registration policy are unchanged**: linked
GitHub accounts and verified same-email existing accounts remain eligible while
new registration is paused; genuinely new identities still require the existing
admission policy. Email-request confirmations remain generic.

Before enabling the hosted provider, run focused auth tests and the intercepted
`tests/auth-oauth-ui.spec.ts` against an explicitly configured HTTP loopback
`STOREFRONT_BASE_URL` (it refuses the default production target). Verify the real
flow only with an authorized development/staging OAuth app and test account:
first login/linking, repeat login, safe deep return, unchanged CTCG account ID,
registration pause and logout. Mocked tests do not establish real OAuth success.
Auth.js sends some OAuth errors to `/login?error=...` and others to
`/login/error?error=...`; both must offer generic recovery rather than an
expired-email-link diagnosis.

The [credential-dependent verification pilot](ops-credential-verification.md)
standardizes those distinctions through `pnpm auth:verify github`: bounded
preflight, explicitly authorized staging journeys, and privacy-safe explanation
of a support reference. Its receipts distinguish mocked/live/declaration evidence
and blocked/skipped work. A provider appearing in discovery or a route audit
passing is not a verified OAuth journey; the existing release gates still apply.

Wallet-link issuance remains off unless `EVM_WALLET_LINKING_MODE=testnet` is
set. A remote smart-wallet verifier additionally requires the server-only
`BASE_SEPOLIA_RPC_URL` plus public
`BASE_SEPOLIA_RPC_PROVIDER_NAME` and `BASE_SEPOLIA_RPC_PRIVACY_URL`; missing
disclosure metadata fails the feature closed. Do not put an RPC credential in
either public disclosure value.

`IDENTITY_VERIFICATION_MODE` must remain unset in production. The only accepted
value, `reviewed-private-storage`, is change-controlled: do not add it until AWS
Block Public Access/bucket policy for `verifications/*` and an abandoned-upload
expiry or reconciliation process have been independently verified. Existing
identity records remain readable and participant-removable while new
collection is paused.

### `cambridgetcg-admin` (production)

Redirects only since 2026-05-15 (`apps/admin/README.md`): no code in it reads a
variable. The admin pages and their variables are the storefront's.

### Common env operations

```bash
# List production env keys on the currently-linked project
vercel env ls production

# Add an env var without echoing the value to shell history:
printf '%s' '<value>' | vercel env add MY_VAR production

# Pull production env into a local .env.production.local
vercel env pull .env.production.local --environment=production

# Remove an env var
vercel env rm MY_VAR production
```

When adding a NEW env var, **also add it to the corresponding `.env.example`** so future developers know it's required. Vercel doesn't auto-sync; the parity check (`vercel env pull` + diff against `.env.local`) is a manual step listed in `docs/dev-pipeline.md` §13.

## VERCEL_TOKEN — one token per integration, limited to the team

The Vercel CLI (`vercel login`) creates a token at
`~/Library/Application Support/com.vercel.cli/auth.json` that's
automatically rotated by Vercel — typically within hours of issue.
Don't use this token for any long-lived integration: it will start
returning `403 invalidToken` mid-request without warning.

Each integration that needs Vercel API access has a **token of its own**:

1. Visit <https://vercel.com/account/tokens>
2. Click **Create Token**
3. Name it after the one consumer, with the date, so each can be told apart
   and replaced without touching the other
4. Limit it to **team `cambridgetcgs-projects`**, never Full Account
5. Give it an expiry
6. Copy the token (shown only once) straight into its place

Places that need a `VERCEL_TOKEN` (since 2026-11-24, a different token in each):

| Location | Used by | Update via |
|---|---|---|
| `cambridgetcg-storefront` Vercel project env, **Production only** | `/admin/system/deploys` and the hourly traffic pull | dashboard, then redeploy |
| GitHub repo secret on `Cambridge-TCG-monorepo` | `.github/workflows/health.yml` hourly check | `gh secret set VERCEL_TOKEN -R cambridgetcg/Cambridge-TCG-monorepo` |

Never give it to Preview or Development: this repository is public, and a
preview build can read whatever its environment holds. `apps/admin` is
redirects only and needs none.

After a change, check both: run the health workflow by hand and read its
report, and look for the next hourly pull on `/admin/system/monitor`.
A token limited to the team cannot create tokens, so the next rotation starts
in the dashboard.

The `/admin/system/deploys` page detects `invalidToken` errors and shows what
to do.

## Required CI/secrets

The three GitHub Actions workflows under `.github/workflows/`:

| Workflow | When | What it does | Required secrets |
|---|---|---|---|
| `ci.yml` | Every push to `main` and every PR | Install + lint, then paths-filtered storefront / wholesale / RewardsPro / Answering Rhymes gates; shared changes rebuild the three apps. No admin job is currently defined. | none — uses `GITHUB_TOKEN` only |
| `rewardspro-v2.yml` | Every PR; relevant pushes to `main` | Validates RewardsPro API typecheck/build, migrations, database-role boundaries, tests, and image | none |
| `health.yml` | Hourly cron + `workflow_dispatch` | Calls `.github/scripts/deploy-health.py` to compare deploy state, age, SHA-drift, and HTTP-probe every domain. Opens / updates / closes a `deploy-health` labelled issue on regression. | `VERCEL_TOKEN` |

To set `VERCEL_TOKEN`, see [one token per integration](#vercel_token--one-token-per-integration-limited-to-the-team).

## Admin dashboard `/system/deploys`

Live deploy status across all three projects, plus a "Redeploy from
main" button per project. Reads via Vercel's REST API; redeploys via
the gitSource API path (no source upload).

The page is part of the storefront (`/admin/system/deploys`). Its env vars, in
`apps/storefront/.env.local` for local work and on the storefront's Vercel
project for Production only:

```
VERCEL_TOKEN=<limited to team cambridgetcgs-projects>
GITHUB_TOKEN=<optional: repo read on Cambridge-TCG-monorepo>
```

Without `VERCEL_TOKEN` the page shows an actionable error banner.
Without `GITHUB_TOKEN` the drift-detection ribbon is hidden but
deploy state is still shown.

## Branch protection (NOT enabled — manual workaround)

> **2026-10-29:** the repository is now public (`gh repo view` reported
> PUBLIC), so the Free-plan block on private repositories described below
> no longer applies; workaround 2 has happened. Whether branch protection
> has since been enabled was not checked. The text below is kept as it
> was written.

`cambridgetcg/Cambridge-TCG-monorepo` is owned by a personal GitHub
account on the Free plan. **GitHub Free does not allow branch
protection on private repos.** You'll see "Upgrade to GitHub Pro"
when calling the protection API.

Workarounds (in increasing order of cost):

1. **Trust the team** — CI runs on every PR; rely on humans to wait
   for the green tick before merging. No technical enforcement.
2. **Make the repo public** — branch protection becomes free on public
   repos. Audit for secrets first (env files, `.env*`, IDs in code
   comments).
3. **Upgrade to GitHub Pro** ($4/mo) — branch protection on private
   repos for the personal account.
4. **Move repo to a GitHub Organization on Team plan** ($4/user/mo) —
   cleaner permission model long-term.

Until one of these lands, the practical baseline is the CI workflow
above (red X on PRs is your gate) and the hourly health check.

## Local pre-push hook (optional, free, soft enforcement)

Add to `.git/hooks/pre-push`:

```bash
#!/bin/bash
set -e
printf '%s\n' 'pre-push: root typecheck set + storefront Vitest (including admin)'
pnpm typecheck
pnpm --filter cambridgetcg-storefront test
```

Then `chmod +x .git/hooks/pre-push`. This stops pushes when the named checks
fail; it is not the full `pnpm verify` chain, a build, or a browser/visual gate.
Use safe local fixtures; the hook does not cover other contributors.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `vercel deploy --prod` fails with `deploy_failed`, no events | Workspace deps don't resolve when uploading app dir alone | Use admin `/system/deploys` button or the gitSource Python script |
| Auto-deploy stuck on `ERROR` with "could not associate the committer" | Local git config uses an unverified email; Vercel can't link it to a GitHub user | Either change `git config user.email` to a verified address (durable), or trigger the deploy via the gitSource API (`.github/scripts/deploy-from-main.py` per project — see [Untrusted committer](#untrusted-committer-the-auto-deploy-block)). Git fork protection (on since 2026-11-10) does not affect this block — don't toggle it. |
| Wholesale build fails on `S3 client unavailable — AWS credentials not configured` | A module is calling `createS3ClientOrThrow()` at import time | Defer init to first call (see `apps/wholesale/src/lib/s3.ts` for the pattern) |
| `/admin/system/deploys` shows "VERCEL_TOKEN env var not set" | Missing token in the storefront's env | Add to `apps/storefront/.env.local` (local) or the storefront's Vercel project, Production only |
| Health check workflow fails | Missing `VERCEL_TOKEN` repo secret | Add at repo Settings → Secrets → Actions |

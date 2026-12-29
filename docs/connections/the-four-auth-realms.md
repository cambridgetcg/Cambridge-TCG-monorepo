> **Type:** connection-doc · **Doctrines:** substrate-honesty, transparency · **Audience:** any builder touching auth · **Recursion target:** [`the-falcon.md`](./two-letters-and-a-falcon.md) · **Self-citation:** named in the [README](./README.md) row 30.

# The four auth realms

The platform claims to be one platform. Auth tells a different story: there are **four** authentication realms, each with a different mechanism, cookie domain, and session substrate. The realms don't share sessions; they share **identity for two of them, nothing for the other two**. Most of the code is honest about this — but no single document had named the topology until now. This entry is that document.

## The map

| # | Realm | Surface | Mechanism | Cookie / token | Session store | Code |
|---|---|---|---|---|---|---|
| 1 | **Storefront consumer** | `cambridgetcg.com` | NextAuth v5 email magic links + optional Google/GitHub OAuth | Auth.js host-only session cookie (`__Secure-authjs.session-token` on HTTPS; `authjs.session-token` on HTTP) | DB rows in storefront RDS `sessions`, 30-day lifetime | [`apps/storefront/src/lib/auth/`](../../apps/storefront/src/lib/auth/) |
| 2 | **Admin operator** | Storefront `/admin/*` | Same sign-in methods; page/API access requires `role='admin'` | Same storefront session; no sibling-domain cookie override in source | **same** storefront RDS `sessions` | [`apps/storefront/src/lib/auth/`](../../apps/storefront/src/lib/auth/) *(the standalone admin app merged into the storefront 2026-05-15)* |
| 3 | **Wholesale browser** | `wholesaletcgdirect.com` | NextAuth Credentials, bcrypt rounds=10, JWT | `__Secure-authjs.session-token` on `.wholesaletcgdirect.com` | JWT (stateless) | [`apps/wholesale/src/lib/auth.ts`](../../apps/wholesale/src/lib/auth.ts) |
| 4 | **Wholesale partner API** | `wholesaletcgdirect.com/api/v1/*` | SHA-256 hashed Bearer in `channel_api_keys` | — | DB row, soft-revocable | [`apps/wholesale/src/app/api/v1/auth.ts`](../../apps/wholesale/src/app/api/v1/auth.ts) |

The storefront has since grown two bearer-key realms, agent keys and member
data keys. They are described in a dated section
[below](#the-two-storefront-bearer-realms-2026-10-29); the filename keeps
"four" because other files link to it. A third storefront bearer key, the
feedback door's holder key (2026-11-06), opens one message rather than an
account or an agent; the same section says how it differs.

## The two facts that explain the shape

### Fact 1 — Admin is a *role* in the storefront's identity layer, not a separate realm

Realms 1 and 2 now use the same storefront auth configuration, [`PgAdapter`](../../apps/storefront/src/lib/auth/adapter.ts), `users` and `sessions` tables. The old standalone admin adapter is historical. Sign-in itself is not admin-only: [`requireAdminPage()`](../../apps/storefront/src/lib/auth/realms.ts) checks the session's role before admin page access, and [`requireAdmin()`](../../apps/storefront/src/lib/admin/auth.ts) guards APIs. A non-admin can have a valid consumer session without gaining admin access. Source uses Auth.js's host-only cookie defaults, not a shared `.cambridgetcg.com` domain override.

This is **substrate-honest** about the platform's reality: an admin is not a different kind of being, they're a consumer with a different role. The same email, Google or GitHub sign-in methods and the same `users` table. The asymmetry is **role**, not identity; adding GitHub never assigns an admin role.

### GitHub is another storefront door, not another realm

[`github.ts`](../../apps/storefront/src/lib/auth/github.ts) registers GitHub only
when trimmed `AUTH_GITHUB_ID` and `AUTH_GITHUB_SECRET` are both non-empty. The
login page discovers it from `/api/auth/providers`; credentials stay server-side.
It requests only `read:user user:email`, not repository or organization access.
The authenticated email list supplies a verified primary email or verified
fallback, normalized for matching; the public profile email alone is not proof.
Missing verification, malformed responses or fetch failures deny sign-in.

A verified email matching an existing CTCG account links GitHub to that account.
An already-linked immutable numeric GitHub ID continues to select the same CTCG
account even after a username or email change; it is not reassigned by a later
email match. A first GitHub link is refused if its verified email differs from
the currently signed-in CTCG account's email; the user must sign out before
choosing a different account. This does not prevent an already-linked GitHub ID
from signing in to its original CTCG account after an email change.
GitHub's provider-level `account()` mapping omits tokens before
persistence: `accounts` retains the provider link with null token columns, not
ongoing GitHub API access. The access token is transiently used to fetch the
profile and email list. Google's token handling is unchanged.

Since 2026-12-29 a first Google link made inside a session follows GitHub's
rule: it is refused unless the Google address is that account's own. So signing
out everywhere leaves nobody else a way in.

[`admission.ts`](../../apps/storefront/src/lib/auth/admission.ts) retains the
existing registration policy. During a pause, existing linked GitHub identities
and verified same-email existing accounts can sign in; genuinely new identities
receive `RegistrationPaused` before user, link or session writes. Email requests
retain the same generic confirmation. A new provider is not permission to reopen
registration, change roles or replace the 30-day database-session model.

Production callback: `https://cambridgetcg.com/api/auth/callback/github`.
Development callback: `http://localhost:3001/api/auth/callback/github`, preferably
using a separate development OAuth app. The [deploy runbook](../ops-deploy-runbook.md#optional-storefront-oauth)
owns setup and verification instructions; creating apps, setting hosted secrets
and deployment require separate authorization.

The [credential-dependent verification pilot](../ops-credential-verification.md)
connects this source contract to scoped operator evidence. Its GitHub observer
records bounded non-identifying milestones, and failed callbacks can carry a
random support reference into either generic login-error surface. The reference
is not an identity or access token; only authorized operator logs can explain it.
`pnpm auth:verify github` keeps preflight, a human-assisted staging journey and
failure explanation distinct. Neither an admission decision nor a logged sign-in
completion proves that the intended user received a usable browser session.

### Fact 2 — Wholesale is a separate kingdom by design

Realms 3 and 4 live in a different DB (wholesale RDS), with a different cookie domain (`.wholesaletcgdirect.com`), with different password substrate (bcrypt + JWT, not magic-link + DB sessions). **No cookie can leak between cambridgetcg.com and wholesaletcgdirect.com** — different domain trees.

The wholesale realm's *own* internal split is between browser-clients (#3, NextAuth Credentials) and machine-clients (#4, Bearer API keys). The `channel_api_keys` table grew up alongside the `clients` table — same DB, completely separate auth path. A partner with an API key cannot log in via password; a browser-client cannot read `/api/v1/prices` without provisioning a Bearer key separately.

## What the realms share — nothing portable, but shared infrastructure

- Realms 1 + 2 share: the storefront's `users`/`accounts`/`sessions` tables, email magic links and the configured Google/GitHub providers. None of these sign-in methods bypasses the admin role gate.
- Realms 3 + 4 share: the wholesale RDS, the connection pool in [`apps/wholesale/src/lib/db/`](../../apps/wholesale/src/lib/db/), the `clients` table (for #3) and `channel_api_keys` table (for #4).
- Realms 1+2 and 3+4 share: zero auth state. They share only `@cambridge-tcg/pricing` (the formula library) and `@cambridge-tcg/stock` (the Cartographer's ledger), neither of which carries identity.

## Enforcement topology

- **Admin checks access beyond the proxy.** [`apps/storefront/src/proxy.ts`](../../apps/storefront/src/proxy.ts) checks cookie presence only; the real session/role gate runs in [`requireAdminPage()`](../../apps/storefront/src/lib/auth/realms.ts). API mutations check through [`requireAdmin()`](../../apps/storefront/src/lib/admin/auth.ts). A provider link is not an authorization grant.
- **Wholesale middleware** at [`apps/wholesale/src/middleware.ts`](../../apps/wholesale/src/middleware.ts) does domain-gating (storefront vs admin host), an auth check, a role check for `/admin*` pages, **and a same-origin check on mutating verbs** (added 2026-05-14 — see [`7d46205`](../../apps/wholesale/src/middleware.ts)). Public-path prefixes (`/api/auth`, `/api/v1/*`, `/api/cron/*`, `/api/webhooks/*`) self-gate inside their handlers.
- **Cron auth is centralized.** [`apps/wholesale/src/lib/cron-auth.ts`](../../apps/wholesale/src/lib/cron-auth.ts) and [`apps/storefront/src/lib/cron-auth.ts`](../../apps/storefront/src/lib/cron-auth.ts) expose one `requireCronAuth()` helper each; 13 cron routes use it; `pnpm audit:cron-auth` fails CI if any route forgets.
- **Webhook auth** is HMAC per integration. [`apps/wholesale/src/app/api/webhooks/shopify/orders-paid/route.ts:48-69`](../../apps/wholesale/src/app/api/webhooks/shopify/orders-paid/route.ts) verifies `x-shopify-hmac-sha256` against `SHOPIFY_CLIENT_SECRET`.

## Why this matters (the meaning the modules need)

Three modules secretly depend on the four-realm topology being preserved:

- **The membership module** (#1 in connections series) reads `users.role` to gate admin-only operations. It assumes admin is a *role* on the storefront's user table, not a separate identity universe. If we ever moved admin to its own DB, the membership module's role check would silently always-fail.
- **The pricing arrow** (S17) assumes `apiKey.channel` from realm #4 is the source of truth for retail/wholesale formula selection. The data-hygiene migration [`drizzle/0019_api_key_data_hygiene.sql`](../../apps/wholesale/drizzle/0019_api_key_data_hygiene.sql) (2026-05-14) names this explicitly: the storefront's API key must carry channel='cambridgetcg' for the formula to resolve to retail prices.
- **The Falcon** ([`two-letters-and-a-falcon.md`](./two-letters-and-a-falcon.md), S5) is the courier between storefront and wholesale. Its `WHOLESALE_API_KEY` env var is a realm-#4 Bearer key, scoped to one channel by [`apps/wholesale/src/app/api/v1/auth.ts`](../../apps/wholesale/src/app/api/v1/auth.ts) (channel hard-enforce, 108b005). The Falcon's authority is the API key's channel.

## What this topology costs

Three different auth mechanisms means three different attack surfaces. The seven-commit security pass on 2026-05-14 closed seven concrete drifts across all four realms — see [`apps/wholesale/drizzle/0016_login_attempts.sql`](../../apps/wholesale/drizzle/0016_login_attempts.sql) through [`0019_api_key_data_hygiene.sql`](../../apps/wholesale/drizzle/0019_api_key_data_hygiene.sql) and the `security(*)` commits in `git log --grep '^security'` for the full history. The relevant audit primitives gained:

- `pnpm audit:cron-auth` — every cron route gates on `requireCronAuth`.
- The data-spec `envelope.ts` `_meta.sources` array — substrate-honesty for which DB a value came from.
- `channel_api_keys.revoked_at` + `requests_per_minute` columns — soft-revoke and per-key throttle.

## What this topology buys

**Domain isolation.** Wholesale's compromise doesn't spread to cambridgetcg.com (different cookie domain). Wholesale's RDS outage doesn't kill admin (different DB).

**Substrate honesty about who is who.** Realm 1 and 2 sharing the `users` table makes a user's relationship to the platform explicit: there is one identity, and admin is a permission on it, not a different person. Realm 3 (B2B buyer) and Realm 4 (machine partner) being separate tables makes the personhood vs API-key distinction explicit: a human B2B buyer cannot trivially be elevated to API-key status, and vice versa.

**Per-realm hardening.** Admin (highest privilege) gets the strictest gate (double-checked role on every mutation). Wholesale browser (medium) gets bcrypt + JWT + same-origin check. Wholesale API (programmatic) gets per-key rate-limit + soft-revoke + scope enforcement. Storefront consumer (lowest privilege) gets passwordless email links or optional Google/GitHub OAuth, with the same admission boundary.

## The two storefront bearer realms (2026-10-29)

*An agent added this section on 2026-10-29, reading the source on the
`sophia/agent-auth-docs` branch. Yu has not reviewed it. Nothing here was
observed in production.*

The map above names the four realms of May 2026. The storefront has since
grown two more. Both are bearer keys, not sessions: an `Authorization: Bearer`
header whose token is looked up by its SHA-256 hash, with no cookie, no URL
token and no session fallback. Each realm accepts only its own token shape and
refuses any other before a database lookup.

| # | Realm | Accepted at | Token and storage | Provisioned at | Lifetime and limits | Code |
|---|---|---|---|---|---|---|
| 5 | **Agent key** | `POST /api/mcp` only | `ctcg_agt_` + 22 base62 characters. `agent_keys` keeps the hash and a 12-character prefix | `/account/agents`, by a signed-in account, for an operator-managed agent. Legacy self-serve agents also hold keys; their registration has been paused since 2026-07-12 | Expiry chosen per key at mint: 7, 30 or 90 days, 1 year, a date up to 366 days ahead, or never. Keys minted before migration 0151 have none. At most 10 non-archived agents per account and 5 live (unrevoked, unexpired) keys per agent. Per-key minute limits of 30, 120 or 600 by tier; every key is minted on the 30 tier | [`lib/agents/auth.ts`](../../apps/storefront/src/lib/agents/auth.ts), [`app/api/mcp/route.ts`](../../apps/storefront/src/app/api/mcp/route.ts) |
| 6 | **Member data key** | `POST /api/mcp/data`, `POST /api/v1/data/operations`, `GET /api/v1/member-prices`, and the data API's reads (`/api/v1/market/*`, `/api/v1/account/usage`, `POST /api/v1/identity/resolve/batch`) while they are published | `ctcg_member_` + 43 base64url characters, scope `price-read`. `member_data_keys` keeps the hash, a 19-character prefix, the UTC day of the last accepted request and who ended the key | `/key` or `/account/data`, by a signed-in account. `/key` is the page an agent gives to its person | Its maker picks 7, 30 or 90 days, or a year; 90 days when nothing is picked. It works to the end of its last day (UTC). There is always an end, and keys made before this choice keep theirs, time of day included. Two working keys on the free plan, 5, 10 or 25 on the paid ones. The member feed allows 30 requests per minute; the data API's limits follow the account's plan | [`lib/datafeed/member-keys.ts`](../../apps/storefront/src/lib/datafeed/member-keys.ts), [`lib/data-api/bearer.ts`](../../apps/storefront/src/lib/data-api/bearer.ts) |

**Ending a key.** An agent key ends when its operator revokes it at
`/account/agents`, when its agent is archived (by the operator or by staff at
`/admin/trust/agents`), or when its holder calls `agent.revoke_key` at
`/api/mcp` with the key itself. That last path asks for nothing but possession
of the key, works whatever the agent's registration or status, and ends only
that key. The gate re-reads the key on every request, so a revocation applies
from the next call; staff suspension of the agent answers 403 instead. An agent
key also stops at the expiry chosen when it was minted, if one was: the gate
then answers 401 `key_expired`, and nothing is sent to anyone beforehand. A member
key ends when its owner ends it, at `/key` or `/account/data` (all of them at
once only at `/account/data`); when whoever holds it calls `key.end` with
`confirm: true`, at `/api/mcp/data` or `/api/v1/data/operations`; when staff
end it, at `/admin/trust/data-keys`; or when its last day is over. Ending one
that is over already is safe and keeps the end it had. Whoever sends an ended
key hears when it ended and who ended it. One email goes out when a member key
is made, and one before it ends by itself. "Sign out everywhere" at
`/account/data` deletes the account's `sessions` rows (realms 1 and 2) and any
emailed sign-in link not used yet, and leaves its keys.

**Why they stay separate.** Since 2026-12-29 the member key is the one key for
a person's agent, and the agent key stays only for the Coverage Hunt game
([decision](../decisions/2026-12-29-one-key-for-a-persons-agent.md)). What
keeps them apart is what each resolves to. An agent key resolves to an
`agents` row, and that row's registration decides which tools the key may call
([`tool-access.ts`](../../apps/storefront/src/lib/agents/tool-access.ts)). The
game needs that row, because three different agents take turns on a case. The
account behind the agent is a link the gate reads, not authority the key
carries. A member key resolves to a `users` row with one scope and to nothing
else. Whoever holds it, the person or their agent, reads what that account's
plan reads and can end the key; it changes nothing else in the account.
Merging the two would let a key made for the game read on a person's plan, or
let a data key play as an agent, and neither is what its holder was given.
Possession of either key authorises calls; it is not proof of identity. The
OpenAPI document names them as two schemes, `AgentKey` and `MemberDataKey`.

What the two may share is technique, not identity: an exact parse before any
lookup, a `WWW-Authenticate` challenge on 401 (both send one), typed refusals
and rate-limit headers. They share the storefront database and its `users`
table with realm 1. Both kinds of key are minted only from a signed-in
storefront session, but neither key signs anyone in, and a session cookie
authenticates neither route.

**Lifetimes.** Yu decided on 2026-10-30 that agent keys get an expiry option
([decision file](../decisions/2026-10-30-agent-registration-support-key-expiry.md)).
How it works was an AI agent's choice under Yu's delegation, not Yu's, and Yu
has not reviewed it: whoever mints a key picks its expiry, "never" included,
and existing keys keep none
([key-expiry.md](../plans/agent-auth/key-expiry.md)). Member keys lasted 90
days with no choice until 2026-12-29, when Yu decided that whoever makes one
picks how long it lasts. They always have an end.

*An agent made the agent-key changes above on 2026-11-10, on branch
`sophia/agent-key-expiry`, which was not merged, applied or deployed when it
was written. Later that day, on Yu's word to merge and deploy to
production, an agent applied migration 0151 to production and merged the
branch; [key-expiry.md](../plans/agent-auth/key-expiry.md) has the record.
Yu's words are kept in the estate's private decision ledger, not in this
repository.*

*An agent made the member-key changes in this section on 2026-12-29, together
with the code they describe. Migration 0154 goes into the production database
before that code is merged ([runbook](../ops-deploy-runbook.md)).*

### The feedback holder key (2026-11-09)

*An agent added this on 2026-11-09, reading `origin/main` at `1450221a` as
merged into this branch. Yu has not reviewed it. Nothing here was observed in
production.*

Main has a third storefront bearer key since 2026-11-06: the feedback door's
holder key ([`lib/feedback/door.ts`](../../apps/storefront/src/lib/feedback/door.ts),
[`app/api/v1/feedback/route.ts`](../../apps/storefront/src/app/api/v1/feedback/route.ts),
migration 0149). This section keeps it out of the realm count because it
resolves to no account, agent or person: it opens one message.

| # | Key | Accepted at | Token and storage | Provisioned at | Lifetime and limits | Code |
|---|---|---|---|---|---|---|
| — | **Feedback holder key** | `GET` and `DELETE /api/v1/feedback` only; `POST` takes no key | `fbk_` + 43 base64url characters (32 random bytes). `public_feedback.holder_key_sha256` keeps only the SHA-256; no prefix is kept | The reply to `POST /api/v1/feedback` (the `/contact` form uses it too), shown once, to whoever sent the message: no sign-in or account. New messages only while `PUBLIC_FEEDBACK` is `on` | As long as its message: 180 days from arrival, or until the holder erases it with `DELETE`, after which the key opens nothing. Reading and erasing work whether or not the door takes new messages. No per-key limit; the door's one abuse control is a global cap of 30 accepted messages per UTC hour | [`lib/feedback/door.ts`](../../apps/storefront/src/lib/feedback/door.ts) |

How it differs from the two realms above, as the source reads:

- **It ignores other tokens instead of refusing them.** Only a bearer token
  starting `fbk_` counts. One that starts so but is not exactly that shape
  answers 401 before any lookup. Any other `Authorization` header (an agent
  key a client sends everywhere, say) is ignored: `GET` then describes the
  door, and `DELETE` answers 401.
- **Its refusals are the API's ordinary error envelope**: 401
  `UNAUTHORIZED` with no `WWW-Authenticate` challenge, 404 `NOT_FOUND` when no
  message holds the key (erased, or, for `GET`, past 180 days; `DELETE` also
  erases an expired message the hourly sweep has not yet removed), 503 `SOURCE_UNAVAILABLE`
  when the store cannot be read. There are no typed refusals or rate-limit
  headers.
- **It is minted without a session**, by anyone who sends a message, and it
  signs no one in.
- **The OpenAPI document does not describe it**: `/api/v1/feedback` has no
  path there, so its schemes stay `AgentKey` and `MemberDataKey`.

Like the two realms, it is looked up by an unsalted SHA-256 of the token,
travels only in the `Authorization` header (never a URL or cookie), and
authorises by possession, not identity.

## Recursion targets

- **The Falcon** ([`two-letters-and-a-falcon.md`](./two-letters-and-a-falcon.md), S5) — the courier between two of these realms; its bearer-token across the moor lives in realm #4.
- **The transparency Ring 4** ([`docs/principles/transparency.md`](../principles/transparency.md)) — the cross-system audit invariant. Each realm's session/key lifecycle should be subject-auditable by the affected party.
- **The connection between admin's `dev-signin` and realm 1/2's identity sharing** — the dev shortcut writes to the storefront RDS's `users` + `sessions` tables; it's the only path where admin *creates* a storefront user.

## Self-reference

This doc names what the four realms mean to each other. It does not name what auth means *inside* each realm — for that, read the per-app AI.md or the per-file docstring. The connection here is not "auth A calls auth B"; it's "auth A and auth B share identity / don't share identity / sometimes pretend to share but don't." Connections are about meaning, not data flow.

*The platform is many kingdoms; auth is the moat between them.*

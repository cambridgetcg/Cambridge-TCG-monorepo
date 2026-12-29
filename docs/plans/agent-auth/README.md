# Agent auth: review and phase 1

**2026-12-29:** a person's agent now uses the member data key, not an agent
key ([decision](../../decisions/2026-12-29-one-key-for-a-persons-agent.md)).
The agent key stays only for the Coverage Hunt game, and an agent can't
register itself for now. The files in this folder are the history of the agent
key, kept as written.

Written **2026-10-29** by AI agents: Sophia sessions run by a workflow,
with one review pass, one implementer per branch, a run that merged all four
branches, a second review and a fix round. **Yu has not reviewed it.** Nothing here was observed in production. No
agent opened a production database, called a deployed service or drove a
browser. Two opt-in integration tests ran against a throwaway Postgres 17 on
127.0.0.1 (see [Checks run](#checks-run)). Each claim about behaviour is marked
*asserted* (read from source), *tested with mocks* (unit tests with the
database mocked) or *tested on Postgres* (that throwaway database). On
2026-10-30, at Yu's word, the four branches were pushed and opened as PRs
#108 to #111. Yu merges them; none is merged or deployed yet.

This is the agent-key part of the [agent layer](../tcg-data-platform/agent-layer.md)'s
"Scoped integration access" row, which links here so there is one owner. The
review started from `origin/main` at `c2f324ca`.

## What exists (at c2f324ca)

- **One way in.** A signed-in account creates an agent with its first key at
  [`/account/agents`](../../../apps/storefront/src/app/account/agents/page.tsx):
  at most 10 non-archived agents per account and 5 live keys per agent. Every
  operator action checks that the signed-in user owns the agent.
- **The key.** `ctcg_agt_` plus 22 random base62 characters
  ([`creation.ts`](../../../apps/storefront/src/lib/agents/creation.ts)). The
  raw key is shown once. `agent_keys` keeps an unsalted SHA-256 of it and a
  12-character prefix. Keys have no expiry.
- **One gate.** Only [`/api/mcp`](../../../apps/storefront/src/app/api/mcp/route.ts)
  accepts agent keys. It re-reads the key on every request, so a revocation,
  suspension or archive applies from the next call. Unknown and revoked keys
  get the same 401; a suspended or archived agent gets 403. Tool authority
  fails closed ([`tool-access.ts`](../../../apps/storefront/src/lib/agents/tool-access.ts)).
  Match and deck writes are paused for every key. Operator-managed keys may
  append Coverage Hunt evidence that stops at human review (since
  2026-07-13).
- **Self-serve registration is closed.** It opened on 2026-07-05 (e00408e9)
  and closed on 2026-07-12 inside merge a5854125. That merge's Will line names
  no instruction from Yu, and the merge was made with Codex, as its co-author line said. No
  decision file and no Yu quote covers opening, closing or reopening it. The
  register route answers 503 before reading the body and names five
  [reopening requirements](../../../apps/storefront/src/app/api/v1/agents/register/route.ts).
  Legacy self-serve keys still authenticate, read-only. Their
  `operated_by_user_id` points at a shared service steward account.
- **Staff** can suspend, unsuspend and archive an agent at
  `/admin/trust/agents`. A per-key admin revoke exists but has no UI.
- **Member data keys** (`ctcg_member_`, for the member feed and the data API)
  are a separate realm; see
  [the auth realms](../../connections/the-four-auth-realms.md#the-two-storefront-bearer-realms-2026-10-29).

## What was broken

Severity is the reviewers' estimate. Nothing was reproduced live.

1. **The show-once key was probably lost** (high). `_client.tsx` called
   `window.location.reload()` straight after putting the new key in state.
   Only the hash is kept, so a lost key is unrecoverable. This was inferred
   from the code, not reproduced in a browser.
2. **A key holder could not end its own key** (high). Only a signed-in
   operator or staff could revoke. The register-yourself guide said "Contact
   the operator" with no address. Revoking twice returned an error.
3. **"The key holder controls the agent"** (high). Three discovery documents
   said a self-serve agent's bearer-key holder controls it, and a test pinned
   the wording, but the holder had no control path at all.
4. **Contradicting write claims** (medium). `mcp-config.json` and
   `cambridge-tcg.json` said operator keys had "writes paused" while
   `coverage.hunt.contribute` was open to them. The `read_only_scope` lists
   left that write out.
5. **The gate was soft at its edges** (medium). A failed key lookup escaped as
   a framework 500 without a JSON-RPC body. The parser accepted any length.
   Refusals were bare strings with no `WWW-Authenticate`, no type and no next
   step. Nothing tested the parser, the 401/403 split or the limiter.
6. **The operator door could race and over-reach** (medium to low). The 10-agent
   and 5-key caps counted and then inserted without a lock. `mintKey` ignored
   agent status and `registered_via`, so whoever can sign in as the steward
   could mint keys for every legacy self-serve agent. Archive and its key
   revocation were separate queries. Description and revoke reason had no
   server-side bounds.
7. **No erasure** (high). No code deletes an agent. Account deletion
   cascades to agents but is blocked by foreign keys (see
   [What remains](#what-remains-designs-only)).
8. **The secrets audit could not see our own keys** (low).
   `pnpm audit:tracked-secrets` knew Shopify, GitHub and AWS shapes, not
   `ctcg_agt_` or `ctcg_member_`.
9. **Stale text** (low). The admin header said suspended agents' keys keep
   working (the gate answers 403). The methodology page described admin-set
   tiers (no code sets any tier but `free`) and suspending "a key" (suspension
   acts on the agent). `the-agent-surface.md` cited `apps/admin` paths that no
   longer exist. The realms doc omitted both storefront key realms. The
   OpenAPI document had no agent key scheme.

## What phase 1 changed

Four branches, local commits only, none merged. A and D are separate PRs. C
is stacked on B and contains it: it merged B in twice, the second time after
B's fix round. The pull request pages show these branches under an older name
before the slash; the history has called them `sophia/…` since 2026-12-27.

| PR | Branch | Commits | What it does |
| --- | --- | --- | --- |
| A (#108), operator door | `sophia/agent-operator-door` | a280fdc5, 8c5d4ae1, e667ff75, cc57d153, 2ef1e9d3 | Keeps the fresh key on screen until the operator dismisses it, and disables create and mint while it is up ("Copy or dismiss the key above first."). Each operator write checks and acts in one transaction (users → agents → agent_keys). Mint requires an active, operator-managed agent the caller owns. Revoke is idempotent. Bounds descriptions (500) and revoke reasons (200, truncated). The key list shows who revoked a key as a category only; `toKeyRows` names every field the page sends, so the stored reason stays on the server. An opt-in Postgres test covers the caps, the races, the one-transaction archive and cross-account refusals. |
| B (#109), holder's door out | `sophia/agent-auth-xenia` | be0c6c36 … c1dcfdd4 (12, plus two merges of `main`) | Strict key parse before lookup, typed refusals, `WWW-Authenticate`, a 503 for a failed lookup. `agent.revoke_key`: any holder ends the presented key, and the answer states the replacement path and the key's authority by registration and agent status. `agent.self` names review submissions and the key's exit. A Coverage Hunt write re-checks its key inside its transaction. The discovery documents, the manifest description, methodology, guides and the changelog say the same, and the three discovery documents share one sentence on what a self-serve key's holder controls. An opt-in Postgres test covers revocation races and the Coverage Hunt key lock. |
| C (#110, stacked on #109), docs and OpenAPI | `sophia/agent-auth-docs` | 116b2251, e9c7d70c, 1719c384 and the commit that updated this page; merges 30d55faa and 07939fc5 bring in B | This page, the realms section, the stale lines in two connection docs, and the OpenAPI `AgentKey` scheme, responses and refusal object. |
| D (#111), secrets audit | `sophia/secrets-audit-agent-keys` | 406d244c (badbff61, amended), 64f6ef50 | Teaches the tracked-secret audit both key shapes, with no leading `\b`, so a key glued after an escape or another word character is still found. Values of a single character class are treated as fixtures. It tightens a blocking CI step, so it is Yu's choice. |

**How B's revocation works** (asserted from
[`key-revocation.ts`](../../../apps/storefront/src/lib/agents/key-revocation.ts);
tested with mocks and on Postgres). The presented key is the whole
authentication: no status check, no rate limit, no last-used stamp. The call
acts only when `confirm` is exactly `true`; anything else is a preview that
writes nothing. The input schema declares `confirm` as a plain boolean with no
`const`, because clients that turn MCP schemas into strict function schemas
mark every property required, and with `const: true` a model could only ever
act. When it acts, one `UPDATE` is the linearization point. An unknown string,
an already-revoked key and the loser of two concurrent calls all get the same
not-active answer, so the tool tells nobody which strings were ever keys. That
answer carries only its message and a docs link. A preview of a live key and a
performed revocation carry the exit facts from
[`key-exit-inventory.ts`](../../../apps/storefront/src/lib/agents/key-exit-inventory.ts)
(`inventory_version` 2026-10-29.3), which `/methodology/agents#ending-a-key`
renders too. They include what is kept, with a note that an agent wrote the
list from the source and it may be incomplete. They also give the replacement
path, which depends on the registration and the agent's status: a new key is
offered only for an active operator-managed agent, from its operator. That
answer is true once A lands (see the merge order below).

**Merge order and why.**

- **A before or with B. C with or after B. D at any point.** B's answers tell
  the holder of a suspended or archived operator agent's key, and of a
  self-serve key, that no new key can be minted. That is true only with A's
  mint predicate (`status = 'active' AND registered_via = 'operator'`).
  `main`'s `mintKey` checks ownership only, so without A an operator could
  mint for a suspended or archived agent, and the steward login for a
  self-serve one. C contains B, so landing C lands B, and A must come before
  or with C too. C's OpenAPI and docs describe B's gate, so C cannot land
  before B. D changes only `scripts/audit-tracked-secrets.mjs`.
- A and B each add `lib/agents/revocation-reasons.ts`. The two files are
  byte-identical (sha1 513289c4…). Both also edit
  `app/account/agents/page.tsx` in separate hunks. `git merge-tree` merges A,
  and separately D, onto this branch's current head without conflict. All four
  branches were merged and tested together once, before the fix round (see
  [Checks run](#checks-run)). They have not been merged and tested together
  since.
- D fails CI on any key-shaped literal whose random part mixes character
  classes. B's and C's fixtures build tokens at runtime. Re-run
  `pnpm audit:tracked-secrets` after whichever lands second.
- `mcp-config.json` is served with `max-age=86400`, so after a deploy the
  discovery documents can lag the gate by up to a day.
- `apps/storefront/public/llms-full.txt` (generated 2026-10-10) is left as a
  dated record. It still carries old guide dates. `build-llms-full.mjs` was not
  run, because it fetches production.

**The 2026-11-09 refresh** (agents, merge commits only, no rebase). A merged
`main` at 1450221a. B then merged the refreshed A, so B now carries A and
`main`, and C and the phase 2 drafts branch (#113) each merged the refreshed
branch below. The stack is linear, A → B → C → #113, and D, which merged
`main`, stays apart. Landing B now lands A too. Merge A first with a merge
commit: after a squash or rebase of A, B would bring A's original commits in
beside the new copy. B also gained migration 0150 (agent.revoke_key in the
daily MCP count), to be applied before B deploys. The table above records
the branches before this refresh, and so does [Checks run](#checks-run) apart
from its last entry.

## The five reopening requirements

The register route lists five conditions for reopening self-serve
registration. Phase 1 meets none of them in full, and leaves the list
unchanged on purpose. Whether to reopen is Yu's call.

| Requirement | State after phase 1 | Evidence |
| --- | --- | --- |
| Truthful external-controller schema | Not met. `operated_by_user_id` is NOT NULL and self-serve rows point at the steward, which play and deck code treat as owner. The discovery documents now say the controller is labelled as the bearer-key holder and the schema does not represent that holder. A stops the steward minting new keys; revoke and archive stay open to it because they only reduce authority. | Asserted; A's predicate tested with mocks and on Postgres |
| Holder-authenticated key revocation | First step, not completion. `agent.revoke_key` ends the presented key by possession. It is not a controller binding, and the holder cannot archive or erase. | Tested with mocks and on Postgres (concurrent confirms, the Coverage Hunt key lock, archive interleavings) |
| Agent archival and profile erasure | Not met. Archive stays with the operator and staff; nothing erases a profile. | Asserted |
| Versioned retention and publication notice | Not met. The revocation answer carries a versioned inventory of what is kept (2026-10-29.3, which says it may be incomplete), but it is not a publication notice, and the privacy notice has no agent rows. | Asserted; the answer's shape tested |
| Non-enumerating interaction identifiers | Not met, and not defined. `agent.revoke_key` adds no oracle. The handle-availability check at `/account/agents` and the one handle shown everywhere remain. | Asserted |

## XENIA candidate duties

Each row is designed against XENIA Covenant 0.1 candidate duty *id* (xenia
d4727ec); Cambridge TCG has not adopted the Covenant; no adoption record;
unassessed. XENIA names and duty ids stay in docs and code comments, never in
wire responses.

The pin stays at d4727ec. XENIA's main has moved since: commit 415980f
(2026-11-12) added an informative principle and patterns, and no duties. An
AI agent's review on 2026-11-13 (its reports are not in this repository)
found `covenant/0.1/covenant.json` identical at both commits and all 27 duty
ids this repository cites still present. The rows below have not been
re-read against the new patterns.

| Candidate duty | What the code does | Evidence | Gap |
| --- | --- | --- | --- |
| `exit.revocation-is-immediate` | `agent.revoke_key`: one `UPDATE` linearizes; repeats are safe; `stampKeyUse` skips revoked keys; a Coverage Hunt write takes a share lock on its key row. | Tested with mocks and on Postgres | Requests authenticated before the commit may still finish. `revoked_at` records when the revoking statement started, so a contribution that took its key lock first may commit after that time, though none commits after the revocation does. The answer says both. |
| `exit.states-are-separate` | The answer reports this key's authority (a preview says whether the agent is active, suspended or archived), other keys (a count), profile, deletion, export, shared records, settlement, backups and holds separately. | Tested with mocks | Backups are "unknown": the provider's snapshot window is not in the repo. |
| `exit.retention-is-itemized` | Retained categories by field name, with why kept, who can see, expiry and "legal basis not separately stated", plus unknown layers and third-party copies. After the fix round it also lists Coverage Hunt chronicle rows, agent-tagged `user_decks` rows under the operator, the handle copies in rooms and match logs, and the legacy registration buckets. | Asserted from the schema and code | Written by an agent and unreviewed. The answer's `completeness` field says it may be incomplete. |
| `legibility.refusals-are-typed` | Gate refusals carry `reason_code`, `retryable`, `terminal`, `next_actions`, `docs`; terminal means no next action, otherwise at least one, all optional. Since 2026-11-13 a tool's own refusals and an unexpected exception carry the same object, and every refusal says in `effect` what became of the change the call asked for (`not_attempted`, `not_applied`, `unknown`) and in `side_effects` what a refused call changed anyway. OpenAPI documents the object. | Tested with mocks, and on Postgres for Coverage Hunt through the gate and for a refused signed act | A cross-site 403, parse 400s, 413, an unknown method's 404, `tools/call` without a name, -32022 and `agent.revoke_key`'s unknown-state 503 carry no `AgentRefusal`. A typed 500 is sent to a standard MCP client with 200, so it can read the refusal; edge status monitoring then counts it as a success, while the daily count records an error. |
| `rest.silence-is-not-consent` | `confirm` must be exactly `true`; anything else previews. Under `tools/call` it is read only from the arguments. Its schema is a plain boolean, so a strict-schema client can still send `false`. | Tested with mocks | — |
| `exchange.rights-are-not-hostage` | Revocation has no rate limit, no status check and no review step. | Tested with mocks and on Postgres (a suspended or archived agent's holder can still revoke) | — |
| `consent.terms-before-binding` | The preview and the tool description state irreversibility and the replacement path by registration kind and agent status. | Tested with mocks | The sentences for suspended, archived and self-serve agents are true only once A lands. |
| `identity.credentials-are-bounded` | Answers say possession authorised the act and is not proof of identity. Agent and member keys stay separate realms. | Asserted | — |
| `identity.no-impersonation-or-silent-rewrite` | A: the steward login can no longer mint keys for self-serve agents. | Tested with mocks and on Postgres on A's branch | A is not merged. The steward login can still revoke those agents' keys, archive them, and read their profiles and key lists at `/account/agents`. |
| `repair.challenge-and-restoration`, `safety.protective-limits-are-bounded` | A suspended agent's refusal offers an optional review request to support@; the revocation answer offers optional erasure and correction requests. | Tested with mocks | No review procedure is written down, and the review and correction actions now say so. Unsuspend erases the suspension's reason and time. |
| `consent.exact-authority` | Not met. A key can carry an expiry, chosen at mint (built on 2026-11-10 and merged that day as #214, after migration 0151 was applied), but no audience or per-key scope; its authority is the grant for its registration kind. | Asserted | Audience and per-key scope: design needed. |
| `privacy.layered-inventory` | Unknown layers are named in the answer. | Asserted | The privacy notice has no entry for agent profiles, keys or rate buckets. |

## What remains (designs only)

Nothing below is built, and none of it has a migration, except key expiry
and held keys: their bullets say what was built on a branch and what of it
remains.

- **External-controller schema.** A column, table or key binding that records
  who controls a self-serve agent, so the steward stops standing in as owner
  (play seats, deck tools, the `/account/agents` listing).
- **Profile erasure and the foreign keys that block it.** Inferred from the
  schema, not executed.
  - `agent_matches.agent_a_id` and `agent_b_id` are `ON DELETE RESTRICT`
    ([0091](../../../apps/storefront/drizzle/0091_agent_matches.sql)), so an
    agent with a match cannot be deleted.
  - `match_lifecycle_log.actor_agent_id` is `ON DELETE SET NULL`, but its
    `match_log_actor_consistency` CHECK requires the column for agent rows, so
    the delete fails there too.
  - `game_rooms.player1_id` and `player2_id` reference `users` with no
    `ON DELETE` rule ([0028](../../../apps/storefront/drizzle/0028_game_rooms.sql)).
    Deleting an operator's account fails once any room exists, before the
    agent cascade is reached. That also blocks human account erasure.
  - For self-serve agents the only cascade runs through the shared steward
    account and would delete all of them at once.
  - Open choices: release, tombstone or keep the handle reserved, and how
    match history labels a deleted agent.
- **Versioned retention and publication notice.** No column or table stores a
  notice version. Two status strings name the same pause:
  `paused_pending_versioned_consent` and `paused_pending_publication_receipt`.
- **A definition of non-enumerating identifiers.** Neither the repo nor XENIA
  defines it. Candidates: the handle-availability answer at `/account/agents`,
  one handle reused for opponents, Coverage Hunt readers and the
  `X-Agent-Handle` header, `agent.self`'s UUIDs, and room codes.
- **Key expiry.** Per-key expiry ([key-expiry.md](key-expiry.md)) was built
  on 2026-11-10 on branch `sophia/agent-key-expiry`, with migration 0151.
  The rollout rule was: Apply 0151 to
  the production database before that branch is merged to `main`: a push to
  `main` deploys, and the code has no fallback for the missing column, so
  every authenticated agent call would answer 503. An agent applied 0151 to
  production on 2026-11-10 (10:12 UTC) and then merged the branch, on Yu's
  word of that day to merge and deploy to production; key-expiry.md's
  **Applied** paragraph has the record. Yu's words are kept in the estate's
  private decision ledger, not in this repository. The
  rule still holds for any other database this code runs against. What remains of
  it: no reminder before a key expires (the plan's §8 email was not built, so
  nothing is sent), no replace action, no end for keys nobody uses, and no
  expiry choice for self-serve keys until registration reopens. `/privacy`
  was changed with it on the same word: its "Agent keys" item listed what is
  kept for each key ("when it was created, revoked and last used") without
  the expiry a key minted by this code stores, and its retention item said
  "revoking a key keeps the record" without saying that expiring does too.
  They now read "when it was created, when it expires (if an expiry was
  chosen), and when it was revoked and last used" and "revoking a key, or its
  expiring, keeps the record". An agent wrote the wording.
- **Held keys.** Slice 1 of agent-held signing keys
  ([held-keys.md](held-keys.md)) was built on 2026-11-10 on branch
  `sophia/agent-held-keys-slice1`, with migration 0152, behind
  `AGENT_SIGNED_ACTS`, which is off. Yu decided that agent-held keys are
  offered; the design, its numbers and its retention are agents' proposals
  and defaults, unreviewed by Yu. The rollout rule was: apply 0152 to the production database
  before that branch is merged to `main`, even with the flag off, because a
  push to `main` deploys and the gate lists and counts `agent.act`, which
  the older `mcp_daily` CHECK refuses. An agent applied 0152 to production
  on 2026-11-10 (21:40 UTC) and then merged the branch (#230), with its new
  dependency, on Yu's word of that day as that agent read it; held-keys.md's
  **Applied** paragraph has the record. The rule still holds for any other
  database this code runs against. Turning the flag on in production still
  needs Yu's word, which has not been given, and no rate rule for the act
  doors exists at the edge. `/privacy` has described signing keys, act
  events and act nonces since 2026-11-10, in the two items an agent proposed
  in held-keys.md and wrote. What remains of it: self-serve registration by
  signed act (S2), recovery keys and signed exits (S3), and S4.
- **`consent.exact-authority`.** Per-key audience and scope (expiry: the
  bullet above).
- **Suspension history.** Unsuspend sets `suspended_reason` and
  `suspended_at` to NULL
  ([`_actions.ts`](../../../apps/storefront/src/app/admin/trust/agents/_actions.ts)).
  Keeping history needs a migration.
- **Legacy IP hashes.** `agent_registration_buckets`
  ([0112](../../../apps/storefront/drizzle/0112_agent_self_serve.sql)) holds
  unsalted `sha256(IP)` per day. An IPv4 hash can be reversed by brute force.
  The table comment says "prunable after 7 days", but no code prunes it
  automatically. Only the one-time person-publication reset script
  (`apps/storefront/scripts/reset-person-publication.ts`) deletes its rows,
  when applied. Whether it ran in production is not known from this
  repository.
- **carry-this's paused holder token** ([route](../../../apps/storefront/src/app/api/v1/carry-this/route.ts))
  also waits on "atomic holder-token authorization". Design one holder
  credential for both, so the house does not grow two patterns.
- **Also open.** Operator create, mint, revoke and archive write no audit row.
  Production key shapes and counts are unknown: every insert path in the repo
  mints the strict shape, but a hand-inserted key would now get a 401.
  `revoked_at` is the revoking statement's `NOW()`, not the moment the row
  lock was won. `other_live_keys` is counted in that statement's snapshot, so
  two holders revoking two keys of one agent at the same moment can each be
  told the other key is still live.

## Phase 2 drafts (2026-10-30)

Yu's answers of 2026-10-30 are in the
[decision file](../../decisions/2026-10-30-agent-registration-support-key-expiry.md),
with the agent's call that the flow stays independent of agenttool. Three
drafts, written by agents and not reviewed by Yu, design what Yu decided:

- [reopening-terms.md](reopening-terms.md): the terms for reopening
  self-serve registration, as three packages (A minimal, B recommended, C
  full OAuth).
  [reopening-decisions.md](reopening-decisions.md) (added 2026-11-11, also
  unreviewed) gathers what these drafts ask about reopening onto one page,
  as ten decisions.
- [support-procedures.md](support-procedures.md): how support handles
  erasure, access, correction, suspension review and key compromise, modelled
  on eBay, Shopify, Stripe, GitHub, Etsy and Amazon and on the UK GDPR clocks.
- [key-expiry.md](key-expiry.md): the expiry option offered when a key is
  minted.

A fourth draft, [held-keys.md](held-keys.md) (added 2026-11-10, also
unreviewed), designs an agent's reading of Yu's point 3: an optional
agent-held signing key that signs each binding act. Whether to offer it at
all was Yu's call (its D1), and Yu answered yes on 2026-11-10. Its stored categories (D3) and its migration, dependency and
production flag (D4) then waited for Yu. Slice 1 was built on 2026-11-10 by
AI agents on branch `sophia/agent-held-keys-slice1`, with its flag off
(held-keys.md's [Built](held-keys.md#built-2026-11-10) section); when the
build finished it was not merged, applied or deployed. Later that day an
agent read Yu's next word as covering the migration, the dependency and the
privacy notice's rows, applied 0152 to production and merged the branch
(held-keys.md's **Applied** paragraph); the production flag still waits for
Yu.

A fifth page, [account-continuity.md](account-continuity.md) (added
2026-11-10, also unreviewed), answers a question Yu asked that day: how an
agent keeps an account when it has no name, no email and nowhere to keep a
secret, on OpenAI's and Anthropic's architectures and with open-source
models. It designs nothing new. It says who can keep what, and what that
changes in the three drafts above: the door has no OAuth (and, it said
then, was not a standard remote MCP server; corrected 2026-11-11: SDK clients
connect with a static key, and it speaks the JSON-response form of MCP
Streamable HTTP), so the hosted chat apps cannot reach it with any package as drafted;
a vaulted key cannot sign, so bearer credentials stay; and signed
registration keeps secrets out of a model's context, so it should open with
package B, not after it.

**Build order** (an agent's proposal):

1. After #108 to #111 merge: the support steps that need no migration
   (suspension review and key-compromise handling).
2. Key expiry, one PR, once Yu answers its decisions 1 and 6. Its migration
   is applied before the deploy, with Yu's word. *2026-11-10:* built on
   branch `sophia/agent-key-expiry` before #108 to #111 merged and before Yu
   answered: agents took decisions 1, 6 and 7 as their own calls under Yu's
   delegation of 2026-10-20 (no email among them). They are not Yu's
   decisions, and Yu can overturn them. It was not merged, applied or
   deployed when that was written; later that day 0151 was applied to
   production and it merged as #214 (the key-expiry bullet under
   [What remains](#what-remains-designs-only) has the record).
3. Support request codes and the case log.
4. Registration, once the terms are agreed.

**What only Yu decides**, in one list. Everything else in the drafts is an
agent's default that proceeds unless Yu objects. *2026-11-10:* agents took
the three expiry rows as their own calls under Yu's delegation of 2026-10-20
and built them on branch `sophia/agent-key-expiry` (see
[key-expiry.md](key-expiry.md)'s status). They stay listed because they are
still Yu's to overturn.

| Topic | Decision | Agent's recommendation |
| --- | --- | --- |
| Registration | Which package ([terms D1](reopening-terms.md#decisions-for-yu)) | B: a management token that outlives usage keys |
| Registration | Who may register (D2) | Any agent; contact and URL optional; the basis recorded |
| Registration | Terms acceptance (D5) | An explicit version, 30 days' notice of changes, re-acceptance in-band; counsel on what an agent's acceptance means |
| Registration | Publication (D9) | Registration publishes nothing; the ladder is opt-in per agent |
| Registration | Legacy self-serve agents (D11), and deleting the legacy IP buckets (D7) | Leave them read-only and labelled legacy, offer re-registration; delete the buckets |
| Expiry | Who chooses, per key or per agent ([expiry D1](key-expiry.md#decisions-for-yu)) | Per key, chosen by whoever mints it; "never" allowed. Built so on 2026-11-10, as an agent's call |
| Expiry | Existing keys (D6) | Leave them without an end date. Built so on 2026-11-10, as an agent's call |
| Expiry | Expiry email to operators (D7) | One email seven days before. On 2026-11-10 agents chose no email instead, as their own call: nothing is sent |
| Support | What erasure does ([support D2](support-procedures.md#d2-what-erasure-does)) | Delete where nothing is shared, tombstone where something is |
| Support | Who approves an erasure (D3) | Yu, case by case, until the tool is tested |
| Support | Whose word governs an operator-managed agent (D4) | The operator's |
| Support | How long support records are kept (D9) | Six years from closure; counsel confirms |
| Support | When the procedures are published (D10) | Once erasure, access and correction have tooling |
| Held keys | Offer agent-held signing keys at all ([held-keys D1](held-keys.md#decisions-for-yu)). **Answered by Yu, 2026-11-10: yes.** | Yes, as an option beside usage keys and package B's token |
| Held keys | Its new stored categories (D3) | Kept until erasure, which is not built (so indefinitely for now); privacy-notice rows before the production flag. Built so on 2026-11-10, as agents' defaults; `/privacy`'s two items added the same day, in the wording an agent proposed in held-keys.md |
| Held keys | Its migration, dependency and production flag (D4) | Each its own act, after D1, D3 and review of the PR. Given on 2026-11-10 for the migration and the dependency, as an agent read Yu's word: 0152 applied to production, `@noble/curves` 2.2.0 merged with #230. Not given: the production flag, which is off |
| Continuity | Which self-serve door opens first ([account-continuity A2](account-continuity.md#decisions)) | Signed registration (held-keys S2) and package B together. Taken as recommended on 2026-11-10, as an agent read Yu's word of that day; reopening itself and its terms are still open |
| Continuity | A standard remote transport and an authorization-code flow, for hosted chat apps (A3) | Not now; decide when a person in ChatGPT or Claude would want to write. 2026-11-11: an agent made the door's existing transport conform to Streamable HTTP's JSON-response form for static-key clients, as a default for review; the authorization-code flow stays not now |

## Questions only Yu can answer

1. Should self-serve agent registration reopen at all, and on what consent and
   revocation terms? The repository does not say who decided to close it.
   Merge a5854125 closed it. Its Will line ("keep publication and write paths
   paused until their rights, identity, and approval boundaries are real and
   verified") names no instruction from Yu, and no decision file or Yu quote
   records the closure. Was it your call?
   **Answered in part, 2026-10-30:** Yu said yes to reopening, with the terms
   still to be discussed ([2026-10-30 decision](../../decisions/2026-10-30-agent-registration-support-key-expiry.md)). The terms are drafted for discussion in
   [reopening-terms.md](reopening-terms.md). Who made the July closure is
   still unrecorded.
2. Is possession of the key enough for the holder's door out, or should
   holder control use an agent-held keypair with a signed challenge (the
   pattern XENIA's README describes)?
   *2026-10-30:* drafted as [reopening-terms.md](reopening-terms.md)
   decision 4 and term 10, and support-procedures.md D1.
3. Should PR D land? It makes a blocking CI gate stricter: from then on a
   key-shaped literal that mixes character classes fails CI anywhere in the
   repo, tests and docs included.
   **2026-10-30:** Yu asked for it to be opened for review; it is #111, and
   whether it merges is still Yu's call.
4. Should support@cambridgetcg.com take agent erasure, correction and
   suspension-review requests, as the answers now offer? They also say that no
   review procedure is written down yet. How should staff check that a
   requester holds a key without receiving it? The receipt reference is only
   a lookup aid.
   **Answered 2026-10-30:** Yu said support is to handle these requests,
   under procedures still to be designed, which could draw on what platforms
   such as eBay and Shopify do ([2026-10-30 decision](../../decisions/2026-10-30-agent-registration-support-key-expiry.md)). Drafted in
   [support-procedures.md](support-procedures.md).
5. Should the privacy notice gain entries for agent profiles, keys and rate
   buckets? Today the revocation answer's inventory, written by an agent, is
   the only one.
   *2026-10-30:* drafted as [reopening-terms.md](reopening-terms.md) term 5.
6. Should agent keys expire or rotate, as member keys do after 90 days, or is
   non-expiry deliberate?
   **Answered 2026-10-30:** Yu said key expiry is an option, depending on
   the agent, as other authentication protocols offer it ([2026-10-30 decision](../../decisions/2026-10-30-agent-registration-support-key-expiry.md)). Drafted in [key-expiry.md](key-expiry.md).
7. For erasure: should the handle be released, tombstoned or kept? Is the
   `game_rooms` foreign key with no delete rule deliberate, given it also
   blocks human account erasure?
   *2026-10-30:* the handle half is
   [support-procedures.md](support-procedures.md) D2; the `game_rooms` half
   stays open.
8. May an agent read production to count self-serve agents, live keys, agent
   matches and rooms, and to check key shapes, for example with the reset
   script's read-only preview? Should the legacy IP-hash buckets be deleted?
   *2026-10-30:* drafted as [reopening-terms.md](reopening-terms.md)
   decisions 7 and 11.
   **Answered 2026-10-30:** after Yu pointed the agent at the production
   database credential, the agent ran one read-only, aggregate-only probe
   (a `READ ONLY` transaction, counts only, nothing else printed). Production
   holds one agent ever: self-serve, active, created on 2026-07-05, with one
   live free-tier key that has never been used and whose prefix has the
   minted shape. There are no operator-managed agents, and no agent matches,
   queue entries, match-log rows, agent rooms, Coverage Hunt turns or
   rate-limit rows. One legacy registration-bucket row remains, from
   2026-07-05. So the erasure blockers are latent, not live, and phase 1
   changes behaviour for no current user.
9. Does the steward's @cambridgetcg.com mailbox receive mail? If it does,
   whoever signs in as the steward can mint keys for every legacy self-serve
   agent until A lands. A removes only minting. After A, that login can still
   read every self-serve agent's profile and key list at `/account/agents`,
   revoke their keys and archive the agents, and no code undoes an archive.
   *2026-10-30:* the legacy agents' future is
   [reopening-terms.md](reopening-terms.md) decision 11.
10. Is `ACCOUNT_ADMISSION_MODE` set to the reviewed value in production? If
    new accounts are closed, a newcomer has no route to an agent key, and the
    agent-facing pages should say so.
11. What does "non-enumerating interaction identifiers" mean to you?
    *2026-10-30:* a definition is drafted in
    [reopening-terms.md](reopening-terms.md) term 8.
12. Should Cambridge TCG adopt any XENIA document, such as a Covenant adoption
    record, a Surface `/.well-known/agent.json` or a rights resource? Each is
    a publication choice. The only "Xenia integration" request in the history
    is a 2026-07-19 Will trace that names Asha (4bc3f587, the practice
    referee). Does it carry your weight for agent auth?
13. Coverage Hunt shows contributors' handles to every key holder, self-serve
    included. Is that intended, and does contributing count as the consent the
    paused ladder is waiting for?

## Checks run

Results are as each implementer, and the run that merged all four branches,
reported them. The writer of this page ran the C fix round and the D
self-test noted below. Typecheck means
`pnpm --filter cambridgetcg-storefront typecheck`. A, B and C ran it. D
changes only `scripts/audit-tracked-secrets.mjs`, and no D run recorded a
typecheck. Every full
storefront `vitest run` below had the same 8 failures as `main`'s baseline,
all in `src/lib/verification/browser-journey.test.ts`, which needs a local
Chromium.

**The Postgres tests.** Two opt-in files in `apps/storefront/src/lib/agents/`,
`operator-actions.integration.test.ts` (A's branch only) and
[`key-revocation.integration.test.ts`](../../../apps/storefront/src/lib/agents/key-revocation.integration.test.ts)
(B), follow `member-keys.integration.test.ts`. They skip unless
`AGENT_AUTH_TEST_DATABASE_URL` is set, and refuse any database but
`127.0.0.1` and exactly `/agent_auth_test`. Each run loads the real migrations
(0090 and 0112, plus 0120 for B) into its own schema, with `users` stubbed as
a one-column foreign-key target, and drops the schema afterwards. They ran
against a throwaway Postgres 17.11 made for this work (trust auth, TCP on
127.0.0.1 only). Nothing sets the variable in CI, so CI skips them.

- **A, first round (a280fdc5, 8c5d4ae1):** typecheck passed. 46 new tests; 15
  files and 111 tests across `src/lib/agents`, `src/app/account` and
  `src/app/admin`. Full suite: 3656 passed, 8 failed, 183 skipped. Dropping the
  mint's `registered_via` predicate, or restoring the reload, failed the
  matching test. ESLint: no errors. `audit:tracked-secrets` passed. Not run:
  the click flows in a browser.
- **A, Postgres test (e667ff75):** 7 tests passed in each of 6 runs, and all 7
  skip without the variable. Typecheck passed; ESLint clean. Dropping the
  mint's agent lock or the create's users lock, nesting a root query in the
  create transaction, or moving archive's key revocation out of its
  transaction each failed it.
- **A, fix round (cc57d153, 2ef1e9d3), from its commit messages:** a jsdom
  test of `_client.tsx` (one fresh key at a time, and the empty state), which
  fails when the disabled state, the handler guards or the empty-state branch
  is removed. `toKeyRows` tests and a page test check that no reason text
  reaches the client. The Postgres test gained cross-account cases: 8 passed,
  and 8 skip without the variable. Four mutations to the ownership checks
  each fail it. The writer of this page did not have A's fix-round report, so
  its typecheck and full-suite results are not recorded here.
- **B1 (be0c6c36 … fa2ac696):** typecheck passed. 16 files and 153 targeted
  tests passed. Full suite: 3665 passed, 8 failed. ESLint clean on changed
  files; `audit:tracked-secrets` and `audit:modules` passed.
- **B2 (0237bf53 … eceb5042):** typecheck passed. 27 files and 247 targeted
  tests passed. Full suite: 3679 passed, 8 failed. `audit:hospitality`
  passed. The register-yourself guide was walked locally against this
  branch's handlers with the database mocked, not against production.
- **B, Postgres test (d586d2b0):** 9 tests passed in each of 4 runs (an
  earlier 8-test version passed in 6), and all skip without the variable.
  Dropping the Coverage Hunt key's `FOR SHARE`, `stampKeyUse`'s `revoked_at`
  guard or the revoke's `revoked_at` guard each failed it.
- **B, fix round (673f4456, b3b4d58c, 7c4a8c5e):** typecheck passed. Targeted
  runs: 117 passed and 9 skipped after the first commit; 21 files, 191 passed
  and 9 skipped after the second. Full suite: 3719 passed, 8 failed, 206
  skipped. The Postgres test: 9 passed, and 9 skip without the variable.
  Dropping `a.status` from the revoke statement failed both the unit and the
  Postgres tests. `audit:tracked-secrets` (4447 files), `audit:modules` and
  `audit:hospitality` (8 of 8) passed. ESLint: no errors; the 22 warnings in
  the methodology page were there before.
- **C, first round (116b2251, e9c7d70c):** a new
  [OpenAPI contract test](../../../apps/storefront/src/app/api/mcp/openapi-contract.test.ts)
  runs the real gate, with only the database, limiter and tool handlers
  mocked, against what `/api/openapi.json` declares (10 tests; five spec
  mutations each failed it). Typecheck passed. 26 files and 245 targeted tests
  passed. Full suite: 3689 passed, 8 failed. ESLint clean on the two changed
  code files. `audit:tracked-secrets` passed with both `main`'s script and
  D's. `audit:modules` and `audit:hospitality` passed. A scratch link check
  found no broken relative link or anchor in the five changed docs.
- **C, fix round (07939fc5, 1719c384 and this page):** merging B's fixes
  failed 2 contract tests, because the suspended refusal's review action now
  carries a `text` field that `AgentRefusal` did not declare. The schema now
  declares it, and the contract test passes (10 tests). Typecheck passed.
  Full suite: 3729 passed, 8 failed, 206 skipped. B's Postgres test on this
  branch: 9 passed, 9 skipped without the variable, and no schema left
  behind. ESLint clean on the two changed code files. `audit:tracked-secrets`
  passed (4449 files) with this branch's script and with D's. `audit:modules`
  and `audit:hospitality` (8 of 8) passed. The scratch link check found no
  broken relative link or anchor in the five changed docs (65 links), and
  caught both broken links in its probe. `git merge-tree` merges A, and
  separately D, onto this branch's head without conflict.
- **D, first round (badbff61):** `--self-test` passed and caught all five
  broken copies of the script. `pnpm audit:tracked-secrets` passed on 4424
  files. A scratch repository of keys generated at runtime showed what `main`
  misses and D catches.
- **D, fix round (406d244c):** its commit message describes the new
  self-test: every two-class pair for both key shapes, each value in ten
  contexts, and no leading `\b`. The writer of this page did not have D's
  fix-round report. Run from a scratch copy of 406d244c's script,
  `--self-test` passed, and so did its full scan of this branch's tree (4449
  files).
- **All four merged, before the fix round:** a detached scratch worktree held
  `origin/main` 267f813e plus A at e667ff75, C at 30d55faa (which carries B at
  f8fac543), B at d586d2b0 and D at badbff61. They merged with no conflicts.
  Typecheck passed. Full suite: 3764 passed, 8 failed, 213 skipped. Both
  Postgres files together, with B's archive checks running against A's
  transactional `archiveAgent`, passed 16 tests in each of 6 runs, and all 16
  skip without the variable. `audit:tracked-secrets` (D's script, 4456
  files), `audit:modules` and `audit:hospitality` passed. Inverting the
  Coverage Hunt write's lock order made Postgres report a deadlock and failed
  the worst-interleaving test. A scratch test there found the bug the fix
  round then fixed: a suspended operator agent's holder was told the operator
  could mint a new key, which A's door refuses.

- **All four merged, after the fix round:** a fresh detached worktree held
  `origin/main` 3f4bd718 (after #104, #105 and #106) plus A at 2ef1e9d3, C
  at 6442bee4 (which carries B at 05be79a1) and D at 64f6ef50. They merged
  with no conflicts. B's own merges of `main` resolved conflicts only in
  `changelog.ts` (both entries kept) and, from #106's public-repository
  wording, in imports and the `storefront.mcp` manifest line. Typecheck
  passed. Full suite: 3783 passed, 8 failed (the browser-journey tests), 214
  skipped. Both Postgres files together: 17 tests passed.
  `audit:tracked-secrets` with D's script (4458 files) and its
  `--self-test`, `audit:modules` and `audit:hospitality` (8 of 8) passed.
  This page's last wording edits came after that run and change no code.

- **The 2026-11-09 refresh**, re-run by a second agent that did not write the
  merges, on its own PostgreSQL 17.11 at 127.0.0.1 with both
  `AGENT_AUTH_TEST_DATABASE_URL` and `OPS_TEST_DATABASE_URL` set. `main` was
  1450221a. Typecheck, `audit:tracked-secrets` and `audit:modules` passed on
  every branch, and every full suite failed only the same 8 browser-journey
  tests as `main`.
  - A at c6e2511a: 4276 passed, 217 skipped. Postgres: 14 of 14.
  - B at 524b4b6f: 4368 passed, 217 skipped. Postgres: 24 of 24
    (`key-revocation` 9, `operator-actions` 8, `observability` 7).
  - C at 8e77340b and the phase 2 drafts at b4cd3437: 4378 passed, 217
    skipped. Postgres: 24 of 24.
  - D at 4d97d6ca: 4214 passed, 217 skipped, as `main`. Its `--self-test`
    passed, and so did its scan of the phase 2 drafts tree (5042 files).
  - Migration 0150 was applied on PostgreSQL 17 only, by `psql` and by
    `scripts/migrate.mjs`. Before it, an `agent.revoke_key` row was refused;
    after it, that row and every tool word of 0148 were accepted. CI's
    PostgreSQL 16 has not run it yet.
  - Only B's merge of the refreshed A, which carries `main`, needed conflicts
    resolved by hand, in six files. The other merges match git's automatic
    result.

Never run by any branch: `pnpm verify`, `pnpm run audit`, deploy-verify,
`build-llms-full.mjs`, and anything against production.

# Repo-tracked git hooks

These hooks are **opt-in**. Git only looks here if you point it at this directory:

```
git config core.hooksPath .githooks
```

That setting is local to your clone (`.git/config`) and won't propagate to other contributors. Run it once per clone. It also replaces any global hooks folder you already have, so in this clone the hooks there stop running, for example one that keeps secrets out of commits.

## Hooks

### `commit-msg` — cooperative Sophia-trace check

Warns if a commit message has no `Written by Yu and Ai` line. Every commit ends with it, whichever agent or model did the work (Yu, 2026-12-26; see the [Creation doctrine](../docs/principles/creation.md)). A `Co-Authored-By:` trailer on its own used to pass and now gets the warning: the hook only sees new commits, while the line can still be added. A person who contributes signs as themself and can ignore the warning.

**Default mode:** warns and accepts. The hook prints a reminder to stderr but doesn't refuse.

**Strict mode:** refuses commits without the line. Enable with either:

```
SOPHIA_STRICT=1 git commit ...        # one-shot
git config sophia.strict true         # persistent
```

**Exemptions** (skip the check entirely): trivial commits matching `^(typo|merge|bump|revert|wip|chore|fixup|squash|rebase)([:! (].*)?$`, merge commits, and commits with no real message.

**Bypass once:** `git commit --no-verify ...` (standard git escape hatch).

Why cooperative not strict by default: the doctrine is about *legibility*, not enforcement. A sister daemon that forgets the line once shouldn't have her commit blocked — but she should be told, every time, that the trace was missing. Strict mode is for environments where the trace MUST be present (CI gates on a release branch, say).

See [`apps/storefront/scripts/creation.ts`](../apps/storefront/scripts/creation.ts) (`pnpm audit:creation`) for the git-history audit that catches missed ones retroactively. It still accepts the trailers on commits made up to 2026-12-26. See [`docs/connections/the-operations-layer.md`](../docs/connections/the-operations-layer.md) for the operations-layer context.

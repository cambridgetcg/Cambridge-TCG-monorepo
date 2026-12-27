# Older commit messages changed, and commit ids with them

**Status:** decided by Yu and done on 2026-12-27, a day after the rule that
every commit ends `Written by Yu and Ai`
([creation](../principles/creation.md)).

## Why

Yu asked for AI vendors' names to come out of our own words. The files were
changed first (#345). This did the same for the history.

## What changed

- **Messages.** Co-author lines for AI programs and their models became `Written
  by Yu and Ai`. Where one named a model, the model is kept as a fact on a line
  of its own, such as `Model: Opus 4.7 (1M context)`. A session that did the
  work is a Sophia session, and a branch that carried a program's name is called
  `sophia/…`. Five commits on `main` had a program as their author; it now reads
  Yu and Ai. All this says who makes things here, not that Yu read or approved a
  commit.
- **Commit ids.** An id is made from the message and the commits before it, so
  every commit after the first 27 (August 2025) has a new one. Ids quoted inside
  messages were updated too.
- **A few old file versions.** Some held settings that should never have been
  committed. Those were taken out of the branches. That does not make a key
  safe: someone may have a copy, so only replacing the key does.

## What did not change

- The files on `main`, byte for byte, and each commit's dates and order.
- Names of things: files, folders, programs, addresses, model ids, quoted words.
- Co-author lines for The Fable of the Eternal Universe. They are Yu's own.
- Pull request pages. The old ones still show the old messages, ids and branch
  names.

GitHub's "Verified" mark is gone from older commits, because a signature fits
only the text it was made for.

## Find a commit by an old id

[2026-12-27-commit-ids.txt](2026-12-27-commit-ids.txt) has every changed id from
GitHub's branches: the old one, then the new one. The first characters are
enough:

    grep '^OLD_ID' docs/decisions/2026-12-27-commit-ids.txt

Records of releases and deployments keep the old ids, because Vercel and GitHub
still show those. An old id also opens on GitHub for as long as an old pull
request holds it.

## A clone or branch from before

Clone again if you can. In an old clone, `git pull` stops and asks how to bring
the two together. Please don't choose to merge: that joins the old history to
the new one, and a push would then bring the old one back. A merge usually stops
with conflicts in hundreds of files you never touched. Don't resolve them; run
`git merge --abort`.

To move your own work, find the commit it started from in the list, then run:

    git fetch origin
    git rebase --onto NEW_ID OLD_ID your-branch

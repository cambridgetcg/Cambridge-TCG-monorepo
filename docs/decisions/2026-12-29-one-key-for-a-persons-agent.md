# One key for a person's agent

**Status:** decided by Yu on 2026-12-29. The four decisions are Yu's, in an
agent's plain words. The reasons are an agent's summary, and what an agent chose
has its own section below. This changes one point in each of two older records:

- [2026-10-30](2026-10-30-agent-registration-support-key-expiry.md): registration
  without a person was to reopen, and stays closed for now.
- [2026-10-28](2026-10-28-tcg-data-permissions-and-paid-data-api.md): only counts
  were kept about a key's use. Now the day it was last used is kept too.

## Decided

1. **A person's agent uses one kind of key: the member data key**
   (`ctcg_member_…`). The agent key stays only for the Coverage Hunt game.
2. **Whoever makes a key picks how long it lasts.**
3. **Two emails:** one when a key is made, one before it ends.
4. **An agent can't register itself for now.**

## Why

There were two kinds of key, and a person had to know which address took which.
The agent key opened little besides the game: playing matches and saving decks
are paused, and card search needs no key. The data key opens Cambridge's price
indices and reference prices. One kind is easier to explain, to find again in
one list, and to end.

Every data key lasted 90 days, whatever it was for. A week is enough to try
something, and too short for an agent that runs all year. The person who makes
the key knows which it is.

A key works for whoever holds it. So its owner hears when one is made, sees the
day it was last used, and can end it; so can whoever holds it. The second email
is there so that a key doesn't stop without warning.

## What changes

- **Making one.** https://cambridgetcg.com/key is the page an agent gives to its
  person. It says what a key reads and what it can't do, and a signed-in person
  makes the key there.
- **Using one.** One MCP address is enough:
  `https://cambridgetcg.com/api/mcp/data` finds cards without a key and reads
  data with one. A key that is refused hears why.
- **Ending one.** Its owner can, one key or all of them; whoever holds it can,
  with `key.end`; and staff can, with a reason. "Sign out everywhere" is for an
  agent that uses a person's own browser: it has a sign-in there, not a key.
- **What we keep.** The day a key was last used, and who ended it. The
  [privacy notice](https://cambridgetcg.com/privacy) says so, and what whoever
  holds a key can read about the account. The
  [terms](https://cambridgetcg.com/terms/data-api) say that whoever makes a key
  answers for what is done with it until it ends, and that we can end one too.
- **Keys that exist** keep working until their own end.
- **Signing in with Google.** A Google account linked while someone is signed in
  has to have that account's own address, as was already so for GitHub. So
  "Sign out everywhere" leaves nobody else a way in.

Migration `0154_member_key_brakes.sql` goes into the production database before
the code does ([runbook](../ops-deploy-runbook.md)).

## What stays closed

- **New accounts are still closed.** Making a key needs an account, so only
  someone who already has one can make a key. Nothing here opens them.
- **The rest of the account.** A data key reads card and market data, its own
  name and last day, its plan's limits and use, and how many other working keys
  its owner has. It doesn't open the owner's collection, orders, messages,
  address or payments. All it can change is itself, by ending.
- **Prices from other sources.** Which of them may leave through the API is
  unchanged.

## An agent's choices, not Yu's

Yu can change any of these by saying so.

- **The lengths on offer.** Yu said that the person picks, and was shown four:
  7, 30 or 90 days, or a year. On the form, 90 is picked already.
- **When a key stops:** at the end of its last day (UTC), so that the date it
  shows is true all day.
- **When the second email goes:** a week before the end, or a day before for a
  7-day key.
- **The other ways to end a key:** whoever holds it can, its owner can end all of
  them at once, and staff can find a key by its owner's email or its first
  characters, and end it.
- **"Sign out everywhere",** and that it also cancels a sign-in link that still
  waits in a mailbox.
- **Keeping the day a key was last used:** one date, written over each time.
- **Keeping who ended a key,** and telling whoever sends that key again.
- **Smaller things,** such as the words of a refusal, a note in the answers as
  a key's end comes near, and at most 50 new keys a day for one account.

## To undo

Deploy the older code and leave the migration in place. That code ignores the
new columns, and a key made for a year still ends on its date. The
[runbook](../ops-deploy-runbook.md) has the steps, and what is lost meanwhile.

-- 0154: a member data key says when it was last used and who ended it, and may
-- last as long as its maker chose (Yu, 2026-12-29:
-- docs/decisions/2026-12-29-one-key-for-a-persons-agent.md).
--
-- last_used_on is a day, not a time: enough to answer "is this still in use?",
-- and at most one write per key per day. It is not a history of reads.
--
-- ended_by is who ended the key: its owner, whoever held it (the key.end
-- operation), or staff. It stays NULL while the key is live, and when the key
-- only reached its end date. Until now nobody but the owner could end a key
-- (lib/datafeed/member-keys.ts), so past ends are marked 'owner'.
--
-- 0138 let no key last more than 90 days. The person making one now picks 7,
-- 30 or 90 days, or a year; the app holds those choices, and this only keeps a
-- key from outlasting 366 days. Hours, as in 0138, so that a clock change
-- can't stretch it. Existing keys keep the end they have.
--
-- Rollout: apply 0154, then deploy. A push to main deploys
-- (docs/ops-deploy-runbook.md), so apply it to production before the change
-- that uses it is merged. The code before it neither reads nor writes these
-- columns, and leaves them NULL, which every rule here allows. The code after
-- it needs them: without them every keyed read answers 503. Check first with
--   node scripts/migrate.mjs --ca-file <RDS certificate> --plan \
--     --expect-only 0154_member_key_brakes.sql
-- Going back to the older code is safe: it ignores the columns, and a key made
-- for a year still ends on its date.
--
-- The runner wraps this file in its own transaction, so it has no BEGIN or
-- COMMIT. It locks member_data_keys until that ends, and reads with a data key
-- wait. The first statement bounds the wait for that lock at 3 seconds, so it
-- can't leave every read queued behind a long one: past that it fails, changes
-- nothing, and can be run again. The second ends this transaction if whoever
-- runs it goes silent before the COMMIT, so the table can't stay locked.

SET LOCAL lock_timeout = '3s';
SET LOCAL idle_in_transaction_session_timeout = '10s';

ALTER TABLE member_data_keys
  ADD COLUMN IF NOT EXISTS last_used_on DATE,
  ADD COLUMN IF NOT EXISTS ended_by TEXT;

UPDATE member_data_keys SET ended_by = 'owner' WHERE revoked_at IS NOT NULL AND ended_by IS NULL;

ALTER TABLE member_data_keys
  DROP CONSTRAINT IF EXISTS member_data_keys_ended_by_known,
  ADD CONSTRAINT member_data_keys_ended_by_known
    CHECK (ended_by IS NULL OR (ended_by IN ('owner', 'holder', 'staff') AND revoked_at IS NOT NULL));

-- 0138's unnamed table rule, by the name PostgreSQL gave it.
ALTER TABLE member_data_keys
  DROP CONSTRAINT IF EXISTS member_data_keys_check,
  DROP CONSTRAINT IF EXISTS member_data_keys_life,
  ADD CONSTRAINT member_data_keys_life
    CHECK (expires_at > created_at AND expires_at <= created_at + INTERVAL '8784 hours');

COMMENT ON COLUMN member_data_keys.last_used_on IS
  'The UTC day of the key''s last accepted request. One date, overwritten: no time, path or address.';
COMMENT ON COLUMN member_data_keys.ended_by IS
  'Who ended the key: owner, holder or staff. NULL while it is live, or if it only reached its end date.';

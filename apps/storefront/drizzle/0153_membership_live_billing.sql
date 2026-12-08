-- Widen data-API / membership billing tables (migration 0142) from test-only
-- to support both Stripe test and live environments, and add the 'collector'
-- tier alongside 'pro' and 'business' (decision 2026-12-08).
--
-- Environment isolation invariants:
--   1. data_api_stripe_events enforces livemode = (environment = 'live').
--   2. data_api_customers keys on (user_id, environment), so an operator who
--      ran a test-mode round trip can also hold a separate live customer.
--   3. data_api_subscriptions references (user_id, stripe_customer_id,
--      environment), so a live subscription can never attach to a test
--      customer or vice versa.
--   4. The erasure guard trigger on data_api_subscriptions remains active for
--      every non-ended subscription regardless of environment.

ALTER TABLE data_api_stripe_events
  DROP CONSTRAINT IF EXISTS data_api_stripe_events_environment_check,
  DROP CONSTRAINT IF EXISTS data_api_stripe_events_livemode_check,
  ADD CONSTRAINT data_api_stripe_events_environment_check CHECK (environment IN ('test', 'live')),
  ADD CONSTRAINT data_api_stripe_events_livemode_check CHECK (livemode = (environment = 'live'));

ALTER TABLE data_api_subscriptions
  DROP CONSTRAINT IF EXISTS data_api_subscriptions_user_id_stripe_customer_id_fkey,
  DROP CONSTRAINT IF EXISTS data_api_subscriptions_environment_check,
  DROP CONSTRAINT IF EXISTS data_api_subscriptions_plan_id_check;

ALTER TABLE data_api_customers
  DROP CONSTRAINT IF EXISTS data_api_customers_environment_check,
  DROP CONSTRAINT IF EXISTS data_api_customers_pkey,
  ADD CONSTRAINT data_api_customers_environment_check CHECK (environment IN ('test', 'live')),
  ADD PRIMARY KEY (user_id, environment),
  ADD CONSTRAINT data_api_customers_user_customer_env_unique UNIQUE (user_id, stripe_customer_id, environment);

ALTER TABLE data_api_subscriptions
  ADD CONSTRAINT data_api_subscriptions_environment_check CHECK (environment IN ('test', 'live')),
  ADD CONSTRAINT data_api_subscriptions_plan_id_check CHECK (plan_id IN ('collector', 'pro', 'business')),
  ADD CONSTRAINT data_api_subscriptions_user_customer_env_fkey
    FOREIGN KEY (user_id, stripe_customer_id, environment)
    REFERENCES data_api_customers (user_id, stripe_customer_id, environment)
    ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS data_api_subscriptions_owner_env
  ON data_api_subscriptions (user_id, environment, updated_at DESC);

COMMENT ON TABLE data_api_stripe_events IS
  'Stripe event ids (test or live, isolated by environment) the membership/data-API webhook has handled, each with outcome and reason code. Raw provider payloads are not retained.';
COMMENT ON TABLE data_api_customers IS
  'Server-only binding of an account to one Stripe customer per environment (test or live), reused for every membership/data-API subscription in that environment.';
COMMENT ON TABLE data_api_subscriptions IS
  'Server-only binding of an account to one Stripe subscription per environment (test or live). Status is mirrored from Stripe on verified events; entitlements read only the active environment.';

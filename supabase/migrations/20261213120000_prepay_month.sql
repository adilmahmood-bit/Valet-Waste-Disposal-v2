-- Clients who pay a coming month early (e.g. service starts Dec 29 and January is paid up front).
-- When set, the autopay checkout charges that full month now, and the Stripe subscription's first
-- charge is on the 1st of the month after it. Takes priority over autopay_from.
alter table res_subscriptions add column if not exists prepay_month date;

comment on column res_subscriptions.prepay_month is
  'The 1st of a month the client pays in full at checkout; autopay then starts the following 1st. Null = standard. Ignored once that month is over.';

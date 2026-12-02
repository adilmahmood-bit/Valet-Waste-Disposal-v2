-- Agreement clients billed quarterly in advance (e.g. Nina's STR Solutions: $39/month per
-- property, billed $117 every 3 months from Dec 2). The checkout charges the first quarter up
-- front and the Stripe subscription then charges every 3 months on the same day.
alter table res_subscriptions
  add column if not exists billing_interval text not null default 'month'
    check (billing_interval in ('month', 'quarter')),
  add column if not exists quarter_anchor date;

comment on column res_subscriptions.billing_interval is
  'month = charged on the 1st each month (standard); quarter = billed 3 months in advance from quarter_anchor.';
comment on column res_subscriptions.quarter_anchor is
  'For quarterly billing: the day the first billed quarter starts (later quarters start 3, 6, 9 months on).';

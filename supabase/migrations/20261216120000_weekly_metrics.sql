-- Weekly business numbers (Admin > Metrics and the Monday email to Adil and Adnan).
-- One row per week, keyed by that week's Monday (San Diego time).
-- source 'snapshot': taken by the Monday job from the live tables.
-- source 'estimate': a week before snapshots began, rebuilt from today's properties and their
--   start dates (so a property that ended before the snapshots began isn't counted).
create table if not exists res_metrics_weekly (
  week_start date primary key,
  customers integer not null,
  properties integer not null,
  mrr numeric(10, 2) not null,
  avg_price numeric(10, 2) not null,
  avg_properties numeric(6, 2) not null,
  homeowners integer not null default 0,
  property_managers integer not null default 0,
  upcoming_customers integer not null default 0,
  upcoming_properties integer not null default 0,
  upcoming_mrr numeric(10, 2) not null default 0,
  customer_ids uuid[] not null default '{}',
  source text not null check (source in ('snapshot', 'estimate')),
  emailed_at timestamptz,
  created_at timestamptz not null default now(),
  check (extract(isodow from week_start) = 1)
);

alter table res_metrics_weekly enable row level security;

-- People who asked for trash holiday alerts (form on /residential/trash-day). One row per
-- channel and contact, so email and text consent are recorded, and can be withdrawn, separately.
-- consent_text is the exact wording the person agreed to. Only the server (secret key) reads this.
create table if not exists res_holiday_alerts (
  id uuid primary key default gen_random_uuid(),
  channel text not null check (channel in ('email', 'text')),
  contact text not null, -- lowercased email, or a 10-digit US mobile number
  city text not null, -- city page slug, which decides the hauler and its holidays
  consent_text text not null,
  consented_at timestamptz not null default now(),
  ip text,
  user_agent text,
  unsubscribed_at timestamptz,
  last_alert date, -- the holiday this person was last alerted about, so nobody gets it twice
  created_at timestamptz not null default now(),
  unique (channel, contact)
);

alter table res_holiday_alerts enable row level security;

-- Contact details from website forms that were started but not sent, so Adil can follow up.
-- Written by /api/form-draft, alerted and cleaned up (after 30 days) by /api/cron/unfinished.
-- Deleted as soon as the form is sent. Only the server (secret key) reads this.
create table if not exists res_form_drafts (
  id uuid primary key, -- made in the visitor's browser, one per form they start
  form text not null check (form in ('contact', 'trial', 'signup', 'waitlist', 'quote')),
  name text,
  email text,
  phone text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  alerted_at timestamptz
);

create index if not exists res_form_drafts_updated on res_form_drafts (updated_at);

alter table res_form_drafts enable row level security;

-- Per-person logins for the admin (ops) site, so Adil and Adnan each sign in with their own
-- email and password instead of one shared password. A new account needs the old shared
-- password (ADMIN_PASSWORD) as a setup code. Only the server (secret key) reads this table.
create table if not exists res_admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  name text not null,
  password_hash text not null,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

alter table res_admin_users enable row level security;

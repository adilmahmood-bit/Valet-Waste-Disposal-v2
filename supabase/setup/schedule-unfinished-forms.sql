-- "Not finished" alerts (lib/residential/unfinished.ts), every 15 minutes. Already run on 2026-12-24.
-- Uses the secret that schedule-routific-sync.sql put in Supabase Vault.
select cron.schedule('unfinished-forms', '*/15 * * * *', $$
  select net.http_post(
    url := 'https://yourdoorstepdisposal.com/api/cron/unfinished',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'routific_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
$$);

-- Stop it:   select cron.unschedule('unfinished-forms');

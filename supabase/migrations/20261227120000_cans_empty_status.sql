-- "Cans empty": we came to roll the cans out, they had no trash in them, so they stayed in place.
-- Only used on "out" visits; that week's roll-in is then dropped (lib/residential/routes.ts).
alter table res_visits drop constraint if exists res_visits_status_check;
alter table res_visits add constraint res_visits_status_check check (status in ('done', 'missed', 'skipped', 'issue', 'cans_empty'));

-- Holiday alerts are email only (Adil, 2026-12-22), and one person can add several properties:
-- one row per email, city and trash day. Stops if anyone has signed up, since it drops a column.
do $$ begin
  if exists (select 1 from res_holiday_alerts) then raise exception 'res_holiday_alerts is not empty'; end if;
end $$;
alter table res_holiday_alerts drop constraint if exists res_holiday_alerts_channel_contact_key;
alter table res_holiday_alerts drop column channel;
alter table res_holiday_alerts rename column contact to email;
alter table res_holiday_alerts add constraint res_holiday_alerts_property_key unique (email, city, trash_day);

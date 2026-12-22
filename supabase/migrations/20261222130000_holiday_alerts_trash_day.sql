-- The person's regular trash day, so each alert says exactly how the holiday affects them.
-- The table is new and empty, so the column can be required from the start.
alter table res_holiday_alerts add column if not exists trash_day text not null check (trash_day in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri'));

-- V5.66: only active ADMIN accounts can insert/update shared DAILY_ROSTER.
-- Preserve existing SELECT policy, other tables and all existing roster records.
begin;
alter policy roster_insert on public.ops_ereport_roster
 with check ((select ops_internal.my_unit()) = 'ADMIN' and (select ops_internal.has_report(array['ereport']::text[])) and updated_by = (select auth.uid()));
alter policy roster_update on public.ops_ereport_roster
 using ((select ops_internal.my_unit()) = 'ADMIN' and (select ops_internal.has_report(array['ereport']::text[])))
 with check ((select ops_internal.my_unit()) = 'ADMIN' and (select ops_internal.has_report(array['ereport']::text[])) and updated_by = (select auth.uid()));
commit;

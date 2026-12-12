-- V4.6: independent report access. NULL preserves legacy grants; empty array denies all.
begin;
alter table public.ops_members add column if not exists report_permissions text[];
-- Existing memberships retain NULL; newly created memberships require explicit grants.
alter table public.ops_members alter column report_permissions set default '{}'::text[];
alter table public.ops_members add constraint ops_members_report_permissions_valid
check (report_permissions is null or (array_position(report_permissions,null) is null and report_permissions <@ array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']::text[]));
create or replace function ops_internal.has_report(p_keys text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select coalesce((select case when m.unit='ADMIN' then true
 when m.report_permissions is not null then m.report_permissions && p_keys
 when m.unit='DH' then p_keys && array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']::text[]
 else p_keys && array['report','analysis','shuttle']::text[] end
 from public.ops_members m where m.user_id=auth.uid() and m.active),false)
$$;
revoke all on function ops_internal.has_report(text[]) from public,anon;
grant execute on function ops_internal.has_report(text[]) to authenticated;
create policy v406_report_read on public.ops_flights as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis','viber-report','ereport']::text[])));
create policy v406_report_insert on public.ops_flights as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_flights as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_flights as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_forecast_snapshots as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis','viber-report','ereport']::text[])));
create policy v406_report_insert on public.ops_forecast_snapshots as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_forecast_snapshots as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_forecast_snapshots as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_schedule_uploads as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis','viber-report','ereport']::text[])));
create policy v406_report_insert on public.ops_schedule_uploads as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_schedule_uploads as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_schedule_uploads as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_daily_totals as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis','viber-report']::text[])));
create policy v406_report_insert on public.ops_daily_totals as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_daily_totals as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_daily_totals as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_airline_totals as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis','viber-report']::text[])));
create policy v406_report_insert on public.ops_airline_totals as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_airline_totals as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_airline_totals as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_day_status as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_day_status as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_day_status as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_day_status as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_doorclose_times as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_doorclose_times as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_doorclose_times as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_doorclose_times as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_staff_capacity as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_staff_capacity as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_staff_capacity as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_staff_capacity as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_gse_capacity as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_gse_capacity as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_gse_capacity as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_gse_capacity as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_gse_issues as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_gse_issues as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_gse_issues as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_gse_issues as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_warehouse_cargo_plan as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_warehouse_cargo_plan as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_warehouse_cargo_plan as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_warehouse_cargo_plan as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_unit_forecasts as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_unit_forecasts as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_unit_forecasts as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_unit_forecasts as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_unit_quick_reports as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_unit_quick_reports as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_unit_quick_reports as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_unit_quick_reports as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_minimum_service_norms as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_minimum_service_norms as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_minimum_service_norms as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_minimum_service_norms as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_staff_norms as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_staff_norms as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_staff_norms as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_staff_norms as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_service_contracts as restrictive for select to authenticated using ((select ops_internal.has_report(array['report','analysis']::text[])));
create policy v406_report_insert on public.ops_service_contracts as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_service_contracts as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_service_contracts as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_controls as restrictive for select to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_insert on public.ops_controls as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_controls as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_controls as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_report_notes as restrictive for select to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_insert on public.ops_report_notes as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_report_notes as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_report_notes as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_report_history as restrictive for select to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_insert on public.ops_report_history as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_update on public.ops_report_history as restrictive for update to authenticated using ((select ops_internal.has_report(array['report']::text[]))) with check ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_delete on public.ops_report_history as restrictive for delete to authenticated using ((select ops_internal.has_report(array['report']::text[])));
create policy v406_report_read on public.ops_shift_transport as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shift_transport as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shift_transport as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shift_transport as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shift_transport_v2 as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shift_transport_v2 as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shift_transport_v2 as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shift_transport_v2 as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shift_transport_rows as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shift_transport_rows as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shift_transport_rows as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shift_transport_rows as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shuttle_delete_audit as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shuttle_delete_audit as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shuttle_delete_audit as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shuttle_delete_audit as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shuttle_reason_audit as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shuttle_reason_audit as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shuttle_reason_audit as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shuttle_reason_audit as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shuttle_zalo_delivery as restrictive for select to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_insert on public.ops_shuttle_zalo_delivery as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_update on public.ops_shuttle_zalo_delivery as restrictive for update to authenticated using ((select ops_internal.has_report(array['shuttle']::text[]))) with check ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_delete on public.ops_shuttle_zalo_delivery as restrictive for delete to authenticated using ((select ops_internal.has_report(array['shuttle']::text[])));
create policy v406_report_read on public.ops_shift_report_history as restrictive for select to authenticated using ((select ops_internal.has_report(array['quick-shift-report']::text[])));
create policy v406_report_insert on public.ops_shift_report_history as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['quick-shift-report']::text[])));
create policy v406_report_update on public.ops_shift_report_history as restrictive for update to authenticated using ((select ops_internal.has_report(array['quick-shift-report']::text[]))) with check ((select ops_internal.has_report(array['quick-shift-report']::text[])));
create policy v406_report_delete on public.ops_shift_report_history as restrictive for delete to authenticated using ((select ops_internal.has_report(array['quick-shift-report']::text[])));
create policy v406_report_read on public.ops_daily_archive as restrictive for select to authenticated using ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_insert on public.ops_daily_archive as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_update on public.ops_daily_archive as restrictive for update to authenticated using ((select ops_internal.has_report(array['data-storage']::text[]))) with check ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_delete on public.ops_daily_archive as restrictive for delete to authenticated using ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_read on public.ops_archive_settings as restrictive for select to authenticated using ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_insert on public.ops_archive_settings as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_update on public.ops_archive_settings as restrictive for update to authenticated using ((select ops_internal.has_report(array['data-storage']::text[]))) with check ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_delete on public.ops_archive_settings as restrictive for delete to authenticated using ((select ops_internal.has_report(array['data-storage']::text[])));
create policy v406_report_read on public.ops_ereport_revisions as restrictive for select to authenticated using ((select ops_internal.has_report(array['ereport']::text[])));
create policy v406_report_insert on public.ops_ereport_revisions as restrictive for insert to authenticated with check ((select ops_internal.has_report(array['ereport']::text[])));
create policy v406_report_update on public.ops_ereport_revisions as restrictive for update to authenticated using ((select ops_internal.has_report(array['ereport']::text[]))) with check ((select ops_internal.has_report(array['ereport']::text[])));
create policy v406_report_delete on public.ops_ereport_revisions as restrictive for delete to authenticated using ((select ops_internal.has_report(array['ereport']::text[])));
alter policy shift_report_read on public.ops_shift_report_history using (auth.uid() is not null and (select ops_internal.has_report(array['quick-shift-report']::text[])));
alter policy shift_report_insert on public.ops_shift_report_history with check (auth.uid() is not null and saved_by=auth.uid() and (select ops_internal.has_report(array['quick-shift-report']::text[])));
alter policy manager_archive_read on public.ops_daily_archive using ((select ops_internal.has_report(array['data-storage']::text[])));
alter policy manager_archive_settings_read on public.ops_archive_settings using ((select ops_internal.has_report(array['data-storage']::text[])));
CREATE OR REPLACE FUNCTION public.ops_add_shuttle_row(p_date date, p_direction text, p_minute integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_no integer; v_role text;
BEGIN
 IF NOT ops_internal.has_report(array['shuttle']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 v_role := (SELECT ops_internal.my_unit());
 IF v_role IS NULL OR v_role NOT IN ('ADMIN','DH','KTS','PVHK','KHO','QA','IT')
 THEN RAISE EXCEPTION 'NO_PERMISSION_TO_ADD_SHUTTLE_ROW' USING errcode='42501'; END IF;
 IF p_date IS NULL OR p_direction NOT IN ('NHA_CXR','CXR_NHA') OR
    p_minute NOT BETWEEN 0 AND 2879
 THEN RAISE EXCEPTION 'INVALID_SHUTTLE_SLOT' USING errcode='22023'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text||p_direction||p_minute::text));
 SELECT coalesce(max(line_no),0)+1 INTO v_no FROM public.ops_shift_transport_rows
 WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute;
 IF v_no>12 THEN RAISE EXCEPTION 'TOO_MANY_EXTRA_ROWS' USING errcode='22023'; END IF;
 INSERT INTO public.ops_shift_transport_rows
 (service_date,direction,departure_min,line_no,created_by)
 VALUES (p_date,p_direction,p_minute,v_no,(SELECT auth.uid()));
 RETURN v_no;
END; $function$;
CREATE OR REPLACE FUNCTION public.ops_add_shuttle_slot(p_date date, p_direction text, p_minute integer, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_role text; v_reason text; v_count integer;
BEGIN
 IF NOT ops_internal.has_report(array['shuttle']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 v_role:=ops_internal.my_unit();
 IF auth.uid() IS NULL OR v_role IS NULL OR v_role NOT IN ('ADMIN','DH','KTS','PVHK','KHO','QA','IT') THEN RAISE EXCEPTION 'NOT_AUTHORIZED' USING errcode='42501'; END IF;
 IF p_date IS NULL OR p_direction IS NULL OR p_direction NOT IN ('NHA_CXR','CXR_NHA') OR p_minute IS NULL OR p_minute NOT BETWEEN 0 AND 2879 THEN RAISE EXCEPTION 'INVALID_SHUTTLE_SLOT' USING errcode='22023'; END IF;
 v_reason:=pg_catalog.btrim(coalesce(p_reason,''));
 IF v_reason !~ '[^[:space:]]' OR char_length(v_reason)>220 THEN RAISE EXCEPTION 'SHUTTLE_REASON_REQUIRED' USING errcode='22023'; END IF;
 IF (p_direction='NHA_CXR' AND p_minute IN (420,1050,1170)) OR (p_direction='CXR_NHA' AND p_minute IN (510,990,1110,1560,1935)) THEN RAISE EXCEPTION 'NOT_AN_ADDITIONAL_SHUTTLE' USING errcode='22023'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text||p_direction||p_minute::text));
 IF EXISTS(SELECT 1 FROM public.ops_shift_transport_rows WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute) THEN RETURN false; END IF;
 INSERT INTO public.ops_shift_transport_rows(service_date,direction,departure_min,line_no,created_by,reason) VALUES(p_date,p_direction,p_minute,0,auth.uid(),v_reason) ON CONFLICT DO NOTHING;
 GET DIAGNOSTICS v_count=ROW_COUNT; RETURN v_count=1;
END $function$;
CREATE OR REPLACE FUNCTION public.ops_add_shuttle_slot(p_date date, p_direction text, p_minute integer)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_role text;
BEGIN
 IF NOT ops_internal.has_report(array['shuttle']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 v_role := (SELECT ops_internal.my_unit());
 IF v_role IS NULL OR v_role NOT IN ('ADMIN','DH','KTS','PVHK','KHO','QA','IT')
 THEN RAISE EXCEPTION 'NOT_AUTHORIZED' USING errcode='42501';END IF;
 IF p_date IS NULL OR p_direction NOT IN ('NHA_CXR','CXR_NHA') OR p_minute NOT BETWEEN 0 AND 2879 THEN
  RAISE EXCEPTION 'INVALID_SHUTTLE_SLOT' USING errcode='22023';END IF;
 IF EXISTS(SELECT 1 FROM public.ops_shift_transport_rows
   WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute) THEN RETURN false;END IF;
 INSERT INTO public.ops_shift_transport_rows(service_date,direction,departure_min,line_no,created_by)
 VALUES(p_date,p_direction,p_minute,0,auth.uid()) ON CONFLICT DO NOTHING;
 RETURN true;
END;$function$;
CREATE OR REPLACE FUNCTION public.ops_import_sags_schedule(p_date date, p_revision smallint, p_filename text, p_sheet text, p_hash text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
 r record; oldrow public.ops_flights%ROWTYPE;
 newids uuid[] := ARRAY[]::uuid[];
 n_arr integer; n_dep integer; nrows integer; n_reg integer; n_route integer; n_unmatched integer;
 v_l1 boolean; v_l2 boolean; v_current_hash text;
 v_date text; v_stands integer;
BEGIN
 IF NOT ops_internal.has_report(array['report']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 IF (SELECT ops_internal.my_unit()) IS DISTINCT FROM 'ADMIN'
    AND (SELECT ops_internal.my_unit()) IS DISTINCT FROM 'DH'
 THEN RAISE EXCEPTION 'NOT_AUTHORIZED' USING errcode='42501'; END IF;
 IF p_date IS NULL OR p_revision NOT IN (1,2) OR p_revision IS NULL
 THEN RAISE EXCEPTION 'INVALID_DATE_OR_REVISION'; END IF;
 IF length(trim(coalesce(p_filename,''))) NOT BETWEEN 5 AND 220
    OR length(trim(coalesce(p_sheet,''))) NOT BETWEEN 1 AND 80
    OR p_hash !~ '^[a-f0-9]{64}$'
 THEN RAISE EXCEPTION 'INVALID_FILE_METADATA'; END IF;
 IF jsonb_typeof(p_payload) IS DISTINCT FROM 'object'
    OR jsonb_typeof(p_payload->'flights') IS DISTINCT FROM 'array'
 THEN RAISE EXCEPTION 'INVALID_FLIGHTS_PAYLOAD'; END IF;
 SELECT count(*),count(arrival),count(departure),
  count(*) FILTER (WHERE match_method='REG'),
  count(*) FILTER (WHERE match_method='ROUTE_UNIQUE'),
  count(*) FILTER (WHERE arrival IS NULL OR departure IS NULL),
  count(*) FILTER (WHERE bay IS NOT NULL)
 INTO nrows,n_arr,n_dep,n_reg,n_route,n_unmatched,v_stands
 FROM jsonb_to_recordset(p_payload->'flights') AS f(
 arrival text,departure text,sta_min integer,std_min integer,bay integer,
 match_method text);
 IF nrows=0 OR nrows>350 OR n_arr=0 OR n_dep=0 THEN
    RAISE EXCEPTION 'INVALID_FLIGHT_COUNTS'; END IF;
 IF n_arr IS DISTINCT FROM (p_payload->>'arrival_count')::integer
    OR n_dep IS DISTINCT FROM (p_payload->>'departure_count')::integer
 THEN RAISE EXCEPTION 'COUNT_MISMATCH'; END IF;
 IF (p_payload->>'service_date')::date IS DISTINCT FROM p_date
 THEN RAISE EXCEPTION 'DATE_MISMATCH'; END IF;
 IF p_revision=1 AND v_stands>0 THEN
   RAISE EXCEPTION 'FIRST_FORECAST_CANNOT_HAVE_STANDS'; END IF;
 IF p_revision=2 AND v_stands=0 THEN
   RAISE EXCEPTION 'SECOND_FORECAST_NEEDS_STANDS'; END IF;
 IF EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(
    arrival text,departure text,sta_min integer,std_min integer,bay integer,
    match_method text
  )
  WHERE (nullif(trim(f.arrival),'') IS NULL AND nullif(trim(f.departure),'') IS NULL)
    OR (f.arrival IS NOT NULL AND (f.arrival !~ '^[A-Z0-9]{2,20}$' OR f.sta_min IS NULL))
    OR (f.departure IS NOT NULL AND (f.departure !~ '^[A-Z0-9]{2,20}$' OR f.std_min IS NULL))
    OR f.sta_min NOT BETWEEN 0 AND 2880
    OR f.std_min NOT BETWEEN 0 AND 2880
    OR f.bay NOT BETWEEN 1 AND 99
    OR f.match_method IS NULL
    OR f.match_method NOT IN ('REG','ROUTE_UNIQUE','ARRIVAL_ONLY','DEPARTURE_ONLY')
    OR (f.arrival IS NOT NULL AND f.departure IS NOT NULL AND f.std_min <= f.sta_min)
 ) THEN RAISE EXCEPTION 'INVALID_FLIGHT_ROW'; END IF;
 IF EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(arrival text,departure text)
  GROUP BY arrival HAVING arrival IS NOT NULL AND count(*)>1
 ) OR EXISTS (
  SELECT 1 FROM jsonb_to_recordset(p_payload->'flights') f(arrival text,departure text)
  GROUP BY departure HAVING departure IS NOT NULL AND count(*)>1
 ) THEN RAISE EXCEPTION 'DUPLICATE_FLIGHT'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text));
 IF EXISTS (SELECT 1 FROM public.ops_schedule_uploads
   WHERE service_date=p_date AND revision=p_revision AND source_hash=p_hash) THEN
   RETURN jsonb_build_object('status','ALREADY_IMPORTED','arrival_count',n_arr,'departure_count',n_dep);
 END IF;
 IF p_revision=2 AND NOT EXISTS (
      SELECT 1 FROM public.ops_forecast_snapshots WHERE service_date=p_date AND revision=1
    ) THEN RAISE EXCEPTION 'SECOND_FORECAST_NEEDS_FIRST_FORECAST'; END IF;
    SELECT EXISTS(SELECT 1 FROM public.ops_forecast_snapshots WHERE service_date=p_date AND revision=2) INTO v_l2;
 IF p_revision=1 AND v_l2 THEN RAISE EXCEPTION 'CANNOT_REVERT_AFTER_SECOND_FORECAST'; END IF;
 -- UPSERT by exact operational flight pair. A missing source value never erases a previous confirmed value.
 FOR r IN
  SELECT * FROM jsonb_to_recordset(p_payload->'flights') AS f(
   arrival text,departure text,sta_min integer,std_min integer,bay integer,
   airline text,aircraft_type text,aircraft_reg text,international boolean,
   arrival_route text,departure_route text,arrival_pax integer,departure_pax integer,
   match_method text)
 LOOP
   SELECT * INTO oldrow FROM public.ops_flights
    WHERE service_date=p_date AND arrival IS NOT DISTINCT FROM r.arrival
      AND departure IS NOT DISTINCT FROM r.departure
    ORDER BY updated_at DESC LIMIT 1;
   IF oldrow.id IS NOT NULL THEN
    UPDATE public.ops_flights SET
     sta_min=coalesce(r.sta_min,sta_min),
     std_min=coalesce(r.std_min,std_min),
     bay=coalesce(r.bay,bay),
     airline=coalesce(nullif(r.airline,''),airline),
     aircraft_type=coalesce(nullif(r.aircraft_type,''),aircraft_type),
     aircraft_reg=coalesce(nullif(r.aircraft_reg,''),aircraft_reg),
     arrival_route=coalesce(nullif(r.arrival_route,''),arrival_route),
     departure_route=coalesce(nullif(r.departure_route,''),departure_route),
     arrival_pax=coalesce(r.arrival_pax,arrival_pax),
     departure_pax=coalesce(r.departure_pax,departure_pax),
     international=coalesce(r.international,international),
     match_method=r.match_method,
     status=CASE WHEN r.match_method IN ('REG') THEN 'CHECKED' ELSE 'DRAFT' END,
     source_note='EXCEL SAGS '||p_filename||' - L' ||p_revision::text||' ('||r.match_method||')',
     updated_by=auth.uid(),updated_at=now()
    WHERE id=oldrow.id;
    newids:=array_append(newids,oldrow.id);
   ELSE
    INSERT INTO public.ops_flights(service_date,arrival,departure,sta_min,std_min,bay,
      airline,aircraft_type,aircraft_reg,arrival_route,departure_route,arrival_pax,departure_pax,
      international,match_method,cargo_status,status,source_note,updated_by)
    VALUES(p_date,r.arrival,r.departure,r.sta_min,r.std_min,r.bay,
      nullif(r.airline,''),nullif(r.aircraft_type,''),nullif(r.aircraft_reg,''),
      nullif(r.arrival_route,''),nullif(r.departure_route,''),r.arrival_pax,r.departure_pax,
      r.international,r.match_method,'UNKNOWN',
      CASE WHEN r.match_method='REG' THEN 'CHECKED' ELSE 'DRAFT' END,
      'EXCEL SAGS '||p_filename||' - L'||p_revision::text||' ('||r.match_method||')',
      auth.uid()) RETURNING id INTO oldrow.id;
    newids:=array_append(newids,oldrow.id);
   END IF;
 END LOOP;
 -- Retain full before/after payloads in immutable upload log before superseding the current schedule.
 INSERT INTO public.ops_schedule_uploads(service_date,revision,source_filename,source_sheet,
   source_hash,arrival_count,departure_count,matched_by_reg,matched_by_route,
   unmatched_count,issues,payload,created_by)
 VALUES(p_date,p_revision,p_filename,p_sheet,p_hash,n_arr,n_dep,n_reg,n_route,n_unmatched,
   coalesce(p_payload->'issues','[]'::jsonb),p_payload,auth.uid());
 -- Delete schedule rows absent from this verified Excel version, only after all new records are inserted.
 DELETE FROM public.ops_flights WHERE service_date=p_date AND id<>ALL(newids);
 -- Immutable original snapshot for each revision, subsequent uploads remain append-only in import log.
 INSERT INTO public.ops_forecast_snapshots(service_date,revision,source_filename,source_kind,
   has_stands,payload,created_by)
 VALUES(p_date,p_revision,p_filename,'EXCEL',p_revision=2,p_payload,auth.uid())
 ON CONFLICT (service_date,revision) DO UPDATE SET
      source_filename=excluded.source_filename,
      source_kind=excluded.source_kind,
      has_stands=excluded.has_stands,
      payload=excluded.payload,
      created_by=excluded.created_by,
      created_at=now()
    WHERE excluded.revision=2;
 INSERT INTO public.ops_daily_totals(service_date,arrival_count,departure_count,domestic_count,
   international_count,domestic_arrivals,domestic_departures,international_arrivals,international_departures,
   source_label,verified,updated_by,updated_at)
 VALUES(p_date,n_arr,n_dep,
   NULLIF(p_payload->>'domestic_count','')::integer,
   NULLIF(p_payload->>'international_count','')::integer,
   NULLIF(p_payload->>'domestic_arrivals','')::integer,
   NULLIF(p_payload->>'domestic_departures','')::integer,
   NULLIF(p_payload->>'international_arrivals','')::integer,
   NULLIF(p_payload->>'international_departures','')::integer,
   'Excel SAGS '||p_filename||' (Lần '||p_revision::text||')',false,auth.uid(),now())
 ON CONFLICT (service_date) DO UPDATE SET
  arrival_count=excluded.arrival_count,
  departure_count=excluded.departure_count,
  domestic_count=excluded.domestic_count,
  international_count=excluded.international_count,
  domestic_arrivals=excluded.domestic_arrivals,
  domestic_departures=excluded.domestic_departures,
  international_arrivals=excluded.international_arrivals,
  international_departures=excluded.international_departures,
  source_label=excluded.source_label,verified=false,
  updated_by=excluded.updated_by,updated_at=now();
 RETURN jsonb_build_object('status','IMPORTED','arrival_count',n_arr,
  'departure_count',n_dep,'records',nrows,'paired_by_reg',n_reg,
  'paired_by_route',n_route,'unpaired',n_unmatched,'revision',p_revision);
END;
$function$;
CREATE OR REPLACE FUNCTION public.ops_manager_archive_now(p_day date)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
 if not ops_internal.has_report(array['data-storage']::text[]) then raise exception 'NOT_AUTHORIZED'; end if;
 if p_day is null or p_day < date '2020-01-01' or p_day > (now() at time zone 'Asia/Ho_Chi_Minh')::date + 1 then raise exception 'INVALID_DATE'; end if;
 return ops_internal.manager_save_archive(p_day,'MANUAL');
end $function$;
CREATE OR REPLACE FUNCTION public.ops_manager_full_backup()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare payload jsonb := '{}'::jsonb; t text; rows jsonb;
begin
 if not ops_internal.has_report(array['data-storage']::text[]) then
   raise exception 'NOT_AUTHORIZED' using errcode='42501';
 end if;
 foreach t in array array['ops_flights','ops_gse_capacity','ops_staff_capacity','ops_controls','ops_day_status','ops_daily_totals','ops_airline_totals','ops_forecast_snapshots','ops_doorclose_times','ops_schedule_uploads','ops_report_notes','ops_gse_issues','ops_warehouse_cargo_plan','ops_shift_transport','ops_shift_transport_v2','ops_shift_transport_rows','ops_unit_forecasts','ops_unit_quick_reports','ops_shuttle_delete_audit','ops_service_contracts','ops_report_history','ops_shuttle_zalo_delivery','ops_shuttle_reason_audit','ops_shift_report_history','ops_ereport_revisions','ops_staff_norms','ops_minimum_service_norms','ops_daily_archive','ops_archive_settings'] loop
   execute format('select coalesce(jsonb_agg(to_jsonb(r) order by to_jsonb(r)::text),''[]''::jsonb) from public.%I r',t) into rows;
   payload := payload || jsonb_build_object(t,rows);
 end loop;
 return jsonb_build_object('schema','sags-manager-cloud-full-v1','captured_at',statement_timestamp(),'tables',payload);
end;
$function$;
CREATE OR REPLACE FUNCTION public.ops_remove_shuttle_addition(p_date date, p_direction text, p_minute integer, p_line integer, p_confirmation text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE v_role text;v_actor uuid;v_custom boolean;v_snapshot jsonb;v_slot jsonb;v_deleted integer;
BEGIN
 IF NOT ops_internal.has_report(array['shuttle']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
 v_actor := (SELECT auth.uid());
 v_role := (SELECT ops_internal.my_unit());
 IF v_actor IS NULL OR v_role IS NULL OR v_role NOT IN ('DH','ADMIN') THEN
  RAISE EXCEPTION 'ONLY_DH_ADMIN_CAN_DELETE_EXTRA_SHUTTLES' USING errcode='42501';
 END IF;
 IF p_date IS NULL OR p_direction NOT IN ('NHA_CXR','CXR_NHA') OR
    p_minute NOT BETWEEN 0 AND 2879 OR p_line NOT BETWEEN 0 AND 12 THEN
  RAISE EXCEPTION 'INVALID_SHUTTLE_SLOT' USING errcode='22023';
 END IF;
 v_custom:=NOT (
    (p_direction='NHA_CXR' AND p_minute IN (420,1050,1170))
    OR (p_direction='CXR_NHA' AND p_minute IN (990,1110,1560,1935))
 );
 IF p_line=0 AND NOT v_custom THEN RAISE EXCEPTION 'FIXED_SHUTTLE_CANNOT_BE_REMOVED' USING errcode='22023'; END IF;
 PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext(p_date::text||p_direction||p_minute::text));
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) INTO v_slot FROM
 (SELECT * FROM public.ops_shift_transport_rows
  WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute
    AND (CASE WHEN p_line=0 THEN TRUE ELSE line_no=p_line END) FOR UPDATE) x;
 
 SELECT coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) INTO v_snapshot FROM
 (SELECT * FROM public.ops_shift_transport_v2
  WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute
    AND (CASE WHEN p_line=0 THEN TRUE ELSE line_no=p_line END) FOR UPDATE) x;
 IF v_snapshot<>'[]'::jsonb AND pg_catalog.upper(pg_catalog.btrim(coalesce(p_confirmation,'')))<>'XÓA' THEN
  RAISE EXCEPTION 'SHUTTLE_DELETE_CONFIRMATION_REQUIRED' USING errcode='22023';
 END IF;
 IF v_slot='[]'::jsonb AND v_snapshot='[]'::jsonb THEN RAISE EXCEPTION 'SHUTTLE_SLOT_NOT_FOUND' USING errcode='P0002'; END IF; INSERT INTO public.ops_shuttle_delete_audit(service_date,direction,departure_min,line_no,actor,actor_unit,unit_rows_before,slot_rows_before)
 VALUES(p_date,p_direction,p_minute,p_line,v_actor,v_role,v_snapshot,v_slot);
 DELETE FROM public.ops_shift_transport_v2
  WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute
    AND (CASE WHEN p_line=0 THEN TRUE ELSE line_no=p_line END);
 GET DIAGNOSTICS v_deleted=ROW_COUNT;
 IF v_deleted>0 AND pg_catalog.upper(pg_catalog.btrim(coalesce(p_confirmation,'')))<>'XÓA' THEN
  RAISE EXCEPTION 'SHUTTLE_DELETE_CONFIRMATION_REQUIRED' USING errcode='22023';
 END IF;
 DELETE FROM public.ops_shift_transport_rows
  WHERE service_date=p_date AND direction=p_direction AND departure_min=p_minute
    AND (CASE WHEN p_line=0 THEN TRUE ELSE line_no=p_line END);
 GET DIAGNOSTICS v_deleted=ROW_COUNT;
 RETURN v_deleted>0;
END $function$;
CREATE OR REPLACE FUNCTION public.ops_set_shuttle_reason(p_date date, p_direction text, p_minute integer, p_line integer, p_reason text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_role text; v_creator uuid; v_reason text;
begin
 IF NOT ops_internal.has_report(array['shuttle']::text[]) THEN RAISE EXCEPTION 'REPORT_PERMISSION_REQUIRED' USING errcode='42501'; END IF;
  v_role := (select ops_internal.my_unit());
  if v_role is null or v_role not in ('ADMIN','DH','KTS','PVHK','KHO','QA','IT') then
    raise exception 'NOT_AUTHORIZED' using errcode='42501';
  end if;
  if p_date is null or p_direction not in ('NHA_CXR','CXR_NHA')
     or p_minute not between 0 and 2879 or p_line not between 0 and 12 then
    raise exception 'INVALID_SHUTTLE_SLOT' using errcode='22023';
  end if;
  v_reason := pg_catalog.btrim(coalesce(p_reason,''));
  if char_length(v_reason)>220 then
    raise exception 'REASON_TOO_LONG' using errcode='22023';
  end if;
  -- Fixed slots never carry an additional-bus reason.
  if p_line=0 and (
   (p_direction='NHA_CXR' and p_minute in (420,1050,1170))
   or (p_direction='CXR_NHA' and p_minute in (990,1110,1560,1935))
  ) then raise exception 'NOT_AN_ADDITIONAL_SHUTTLE' using errcode='22023'; end if;
  select created_by into v_creator
    from public.ops_shift_transport_rows
   where service_date=p_date and direction=p_direction
    and departure_min=p_minute and line_no=p_line
    for update;
  if not found then raise exception 'ADDITIONAL_SHUTTLE_NOT_FOUND' using errcode='P0002'; end if;
  if v_role not in ('ADMIN','DH') and v_creator is distinct from (select auth.uid()) then
    raise exception 'NOT_AUTHORIZED_TO_EDIT_REASON' using errcode='42501';
  end if;
  update public.ops_shift_transport_rows
    set reason=v_reason
   where service_date=p_date and direction=p_direction
    and departure_min=p_minute and line_no=p_line;
  return true;
end $function$;
commit;

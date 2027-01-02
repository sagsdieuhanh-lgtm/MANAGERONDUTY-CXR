-- DRAFT: opt-in caps only; no grants or migration of existing accounts.
begin;
create table ops_internal.report_tier_caps (
 user_id uuid not null references public.ops_members(user_id) on delete cascade,
 module_key text not null check(module_key in ('report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage','radio-custody','work-roster')),
 level text not null check(level in ('none','view','manage','admin')),
 primary key(user_id,module_key)
);
create table ops_internal.report_tier_audit (
 id bigint generated always as identity primary key,
 actor_id uuid not null, target_id uuid not null, module_key text not null,
 old_level text, new_level text, changed_at timestamptz not null default now()
);
alter table ops_internal.report_tier_caps enable row level security;
alter table ops_internal.report_tier_audit enable row level security;
revoke all on ops_internal.report_tier_caps,ops_internal.report_tier_audit from public,anon,authenticated;

-- Preserve v406 eligibility separately, including shared read dependencies.
create function ops_internal.report_legacy_keys(p_user uuid) returns text[]
language sql stable security definer set search_path='' as $$
 select coalesce((select case when m.unit='ADMIN' then array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']
 when m.report_permissions is not null then m.report_permissions
 when m.unit='DH' then array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']
 else array['report','analysis','shuttle'] end
 from public.ops_members m where m.user_id=p_user and m.active),'{}'::text[])
$$;
revoke all on function ops_internal.report_legacy_keys(uuid) from public,anon,authenticated;
create or replace function ops_internal.has_report(p_keys text[]) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from unnest(p_keys) k
 where k=any(ops_internal.report_legacy_keys(auth.uid()))
 and not exists(select 1 from ops_internal.report_tier_caps c
 where c.user_id=auth.uid() and c.module_key=k and c.level='none'))
 or exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN')
$$;
-- Radio read eligibility and signing remain separate from the write cap.
create function ops_internal.report_cap_read_allowed(p_key text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active
 and (m.unit='ADMIN' or not exists(select 1 from ops_internal.report_tier_caps c where c.user_id=m.user_id and c.module_key=p_key and c.level='none')))
$$;
revoke all on function ops_internal.report_cap_read_allowed(text) from public,anon;
grant execute on function ops_internal.report_cap_read_allowed(text) to authenticated;
create function ops_internal.report_cap_base(p_user uuid,p_key text) returns boolean
language sql stable security definer set search_path='' as $$
 select case
 when p_key='radio-custody' then exists(select 1 from public.ops_members m where m.user_id=p_user and m.active and (m.unit='ADMIN' or 'ereport'=any(ops_internal.report_legacy_keys(p_user)) or exists(select 1 from public.manager_radio_managers r where r.user_id=p_user)))
 when p_key='work-roster' then exists(select 1 from public.ops_members m where m.user_id=p_user and m.active and m.unit<>'RNS_ONLY')
 else p_key=any(ops_internal.report_legacy_keys(p_user)) end
$$;
revoke all on function ops_internal.report_cap_base(uuid,text) from public,anon,authenticated;
create function ops_internal.report_cap_write_allowed(p_key text,p_op text) returns boolean
language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null or p_op is null or p_op not in ('INSERT','UPDATE','DELETE') then false
 when not exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active) then false
 when exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN') then true
 when not exists(select 1 from ops_internal.report_tier_caps c where c.user_id=auth.uid() and c.module_key=p_key) then true
 else ops_internal.report_cap_base(auth.uid(),p_key) and ops_internal.report_cap_read_allowed(p_key) and exists(select 1 from ops_internal.report_tier_caps c
 where c.user_id=auth.uid() and c.module_key=p_key and (c.level='admin' or (c.level='manage' and p_op in ('INSERT','UPDATE')))) end
$$;
revoke all on function ops_internal.report_cap_write_allowed(text,text) from public,anon;
grant execute on function ops_internal.report_cap_write_allowed(text,text) to authenticated;

-- Internal, transaction-local capability for the two reviewed replacement/ACK RPCs.
-- No caller-controlled GUC, no public setter, and no permission for arbitrary DELETE.
create table ops_internal.report_cap_delete_scope (
 tx bigint not null, pid integer not null, actor uuid not null, target oid not null,
 primary key(tx,pid,actor,target)
);
alter table ops_internal.report_cap_delete_scope enable row level security;
revoke all on ops_internal.report_cap_delete_scope from public,anon,authenticated,service_role;

-- Definer RPCs can bypass RLS. Statement triggers cover their writes, including
-- zero-row updates, before table writes. System tasks without a JWT keep their existing path.
create function ops_internal.report_cap_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null and current_setting('role',true) in ('anon','authenticated') then
   raise exception 'REPORT_WRITE_AUTH_REQUIRED' using errcode='42501';
 end if;
 -- TRUNCATE never represents an authorized record-level delete. Even a
 -- module ADMIN must use existing scoped operations. Trusted jobs remain unchanged.
 if TG_OP='TRUNCATE' and (auth.uid() is not null or current_setting('role',true) in ('anon','authenticated')) then
   raise exception 'REPORT_TRUNCATE_DENIED' using errcode='42501';
 end if;
 if auth.uid() is not null and not ops_internal.report_cap_write_allowed(TG_ARGV[0],TG_OP) then
   if TG_OP='DELETE' and ops_internal.report_cap_write_allowed(TG_ARGV[0],'UPDATE')
      and exists(select 1 from ops_internal.report_cap_delete_scope d
        where d.tx=pg_catalog.txid_current() and d.pid=pg_catalog.pg_backend_pid()
          and d.actor=auth.uid() and d.target=TG_RELID) then
     return null;
   end if;
   raise exception 'REPORT_TIER_WRITE_DENIED' using errcode='42501';
 end if;
 return null;
end $$;
revoke all on function ops_internal.report_cap_guard() from public,anon,authenticated;
do $$
declare r record;
begin
 for r in select * from (values
 ('ops_flights','report'),
 ('ops_forecast_snapshots','report'),
 ('ops_schedule_uploads','report'),
 ('ops_daily_totals','report'),
 ('ops_airline_totals','report'),
 ('ops_day_status','report'),
 ('ops_doorclose_times','report'),
 ('ops_staff_capacity','report'),
 ('ops_gse_capacity','report'),
 ('ops_gse_issues','report'),
 ('ops_warehouse_cargo_plan','report'),
 ('ops_unit_forecasts','report'),
 ('ops_unit_quick_reports','report'),
 ('ops_minimum_service_norms','report'),
 ('ops_staff_norms','report'),
 ('ops_service_contracts','report'),
 ('ops_controls','report'),
 ('ops_report_notes','report'),
 ('ops_report_history','report'),
 ('ops_shift_transport','shuttle'),
 ('ops_shift_transport_v2','shuttle'),
 ('ops_shift_transport_rows','shuttle'),
 ('ops_shuttle_delete_audit','shuttle'),
 ('ops_shuttle_reason_audit','shuttle'),
 ('ops_shuttle_zalo_delivery','shuttle'),
 ('ops_shift_report_history','quick-shift-report'),
 ('ops_daily_archive','data-storage'),
 ('ops_archive_settings','data-storage'),
 ('ops_ereport_revisions','ereport'),
 ('ops_quick_personal_draft','quick-shift-report'),
 ('ereport_form_drafts','ereport'),
 ('ops_ereport_roster','ereport'),
 ('manager_ereport_handover','ereport'),
 ('manager_radio_config','radio-custody'),
 ('manager_radio_devices','radio-custody'),
 ('manager_radio_events','radio-custody'),
 ('manager_radio_incidents','radio-custody'),
 ('manager_radio_stock_events','radio-custody')
 ) as t(table_name,module_key) loop
  -- Fail atomically on missing tables; never silently skip an enforcement surface.
  execute format('create policy v407_cap_insert on public.%I as restrictive for insert to authenticated with check ((select ops_internal.report_cap_write_allowed(%L,''INSERT'')))',r.table_name,r.module_key);
  execute format('create policy v407_cap_update on public.%I as restrictive for update to authenticated using ((select ops_internal.report_cap_write_allowed(%L,''UPDATE''))) with check ((select ops_internal.report_cap_write_allowed(%L,''UPDATE'')))',r.table_name,r.module_key,r.module_key);
  execute format('create policy v407_cap_delete on public.%I as restrictive for delete to authenticated using ((select ops_internal.report_cap_write_allowed(%L,''DELETE'')))',r.table_name,r.module_key);
  -- RLS does not cover TRUNCATE. Remove default user grants and cover definer paths.
  execute format('revoke truncate on public.%I from public,anon,authenticated',r.table_name);
  execute format('create trigger v407_cap_guard before insert or update or delete or truncate on public.%I for each statement execute function ops_internal.report_cap_guard(%L)',r.table_name,r.module_key);
 end loop;
end $$;

-- LIVE roster_read permits DH directly, independently of has_report().
-- Preserve that legacy read but make an explicit EREPORT denial authoritative.
create policy v407_ereport_roster_read_cap on public.ops_ereport_roster as restrictive for select to authenticated
 using((select ops_internal.report_cap_read_allowed('ereport')));

-- Private ERP tables are mutated by security-definer RPCs. Their existing
-- ownership and grant checks stay intact; explicit view/none prevents mutation.
revoke truncate on ops_internal.ereport_bbbt_device_ranges from public,anon,authenticated;
create trigger v407_cap_guard before insert or update or delete or truncate on ops_internal.ereport_bbbt_device_ranges
 for each statement execute function ops_internal.report_cap_guard('ereport');
revoke truncate on ops_internal.ereport_online_sync from public,anon,authenticated;
create trigger v407_cap_guard before insert or update or delete or truncate on ops_internal.ereport_online_sync
 for each statement execute function ops_internal.report_cap_guard('ereport');
-- LIVE ops_zalo_shuttle_saved_v591 records a save in a private table;
-- this can trigger delivery even without a public row mutation. Guard the
-- user marker, not the separately token-authorized device poll/claim path.
revoke truncate on manager_zalo_private.shuttle_saves from public,anon,authenticated;
create trigger v407_cap_guard before insert or update or delete or truncate on manager_zalo_private.shuttle_saves
 for each statement execute function ops_internal.report_cap_guard('shuttle');
-- Edge Functions using service_role must authorize with the caller JWT before effects.
create function ops_internal.module_authorize_write(p_key text) returns boolean
language sql stable security definer set search_path='' as $$
 select ops_internal.report_cap_base(auth.uid(),p_key)
  and ops_internal.report_cap_read_allowed(p_key)
  and ops_internal.report_cap_write_allowed(p_key,'UPDATE')
$$;
revoke all on function ops_internal.module_authorize_write(text) from public,anon;
grant execute on function ops_internal.module_authorize_write(text) to authenticated;
-- Replace optional shuttle-only preview RPC atomically; otherwise create it.
create or replace function public.manager_module_authorize_write(p_key text) returns boolean
language sql stable set search_path='' as $$ select ops_internal.module_authorize_write(p_key) $$;
revoke all on function public.manager_module_authorize_write(text) from public,anon;
grant execute on function public.manager_module_authorize_write(text) to authenticated;


-- Keep original validation, department, ownership and business logic intact.
-- Import replaces only the verified service date; ACK deletes only the caller's packet.
alter function public.ops_import_sags_schedule(date,smallint,text,text,text,jsonb) set schema ops_internal;
alter function ops_internal.ops_import_sags_schedule(date,smallint,text,text,text,jsonb) rename to ops_import_sags_schedule_v407_legacy;
revoke all on function ops_internal.ops_import_sags_schedule_v407_legacy(date,smallint,text,text,text,jsonb) from public,anon,authenticated,service_role;
create function public.ops_import_sags_schedule(p_date date,p_revision smallint,p_filename text,p_sheet text,p_hash text,p_payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; u uuid:=auth.uid(); target_oid oid:='public.ops_flights'::regclass;
begin
 if not ops_internal.module_authorize_write('report') then raise insufficient_privilege; end if;
 insert into ops_internal.report_cap_delete_scope values(pg_catalog.txid_current(),pg_catalog.pg_backend_pid(),u,target_oid);
 result:=ops_internal.ops_import_sags_schedule_v407_legacy(p_date,p_revision,p_filename,p_sheet,p_hash,p_payload);
 delete from ops_internal.report_cap_delete_scope where tx=pg_catalog.txid_current() and pid=pg_catalog.pg_backend_pid() and actor=u and target=target_oid;
 return result;
end $$;
revoke all on function public.ops_import_sags_schedule(date,smallint,text,text,text,jsonb) from public,anon;
grant execute on function public.ops_import_sags_schedule(date,smallint,text,text,text,jsonb) to authenticated,service_role;
alter function ops_internal.ereport_online_sync_action(text,uuid,uuid,text) rename to ereport_online_sync_action_v407_legacy;
revoke all on function ops_internal.ereport_online_sync_action_v407_legacy(text,uuid,uuid,text) from public,anon,authenticated,service_role;
create function ops_internal.ereport_online_sync_action(p_action text,p_device uuid,p_packet uuid,p_payload text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; u uuid:=auth.uid(); target_oid oid:='ops_internal.ereport_online_sync'::regclass;
begin
 if p_action in ('SEND','ACK') and not ops_internal.module_authorize_write('ereport') then raise insufficient_privilege; end if;
 if p_action='ACK' then insert into ops_internal.report_cap_delete_scope values(pg_catalog.txid_current(),pg_catalog.pg_backend_pid(),u,target_oid); end if;
 result:=ops_internal.ereport_online_sync_action_v407_legacy(p_action,p_device,p_packet,p_payload);
 if p_action='ACK' then
   delete from ops_internal.report_cap_delete_scope where tx=pg_catalog.txid_current() and pid=pg_catalog.pg_backend_pid() and actor=u and target=target_oid;
 end if;
 return result;
end $$;
revoke all on function ops_internal.ereport_online_sync_action(text,uuid,uuid,text) from public,anon,service_role;
grant execute on function ops_internal.ereport_online_sync_action(text,uuid,uuid,text) to authenticated;
create or replace function public.manager_ereport_online_sync(p_action text,p_device uuid,p_packet uuid default null,p_payload text default null) returns jsonb
language sql set search_path='' as $$ select ops_internal.ereport_online_sync_action(p_action,p_device,p_packet,p_payload) $$;
revoke all on function public.manager_ereport_online_sync(text,uuid,uuid,text) from public,anon;
grant execute on function public.manager_ereport_online_sync(text,uuid,uuid,text) to authenticated,service_role;

-- The LIVE full backup and daily archive aggregate several modules under
-- SECURITY DEFINER. Never allow an explicit denial to be bypassed via a
-- different module. Do not return a partial JSON that would corrupt restores.
-- Preserve pre-existing full-backup eligibility for unmodified accounts.
create function ops_internal.report_full_backup_allowed(p_write boolean) returns boolean
language sql stable security definer set search_path='' as $$
 select ops_internal.has_report(array['data-storage']::text[])
 and (exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN')
 or (
  not exists(select 1 from ops_internal.report_tier_caps c
   where c.user_id=auth.uid() and c.level='none'
    and c.module_key in ('report','shuttle','quick-shift-report','ereport'))
  -- No silent privilege expansion through a new data-storage tier: full archives
  -- contain all four owner modules, including nested snapshots. Legacy accounts
  -- without a tier retain their existing access until explicitly changed.
  and (not exists(select 1 from ops_internal.report_tier_caps c
          where c.user_id=auth.uid() and c.module_key='data-storage')
       or array['report','shuttle','quick-shift-report','ereport']::text[] <@ ops_internal.report_legacy_keys(auth.uid()))
 ))
 and (not p_write or ops_internal.report_cap_write_allowed('data-storage','UPDATE'))
$$;
revoke all on function ops_internal.report_full_backup_allowed(boolean) from public,anon;
grant execute on function ops_internal.report_full_backup_allowed(boolean) to authenticated;
create policy v407_archive_read_cap on public.ops_daily_archive as restrictive for select to authenticated
 using((select ops_internal.report_full_backup_allowed(false)));
alter function public.ops_manager_full_backup() set schema ops_internal;
alter function ops_internal.ops_manager_full_backup() rename to ops_manager_full_backup_legacy;
alter function public.ops_manager_archive_now(date) set schema ops_internal;
alter function ops_internal.ops_manager_archive_now(date) rename to ops_manager_archive_now_legacy;
revoke all on function ops_internal.ops_manager_full_backup_legacy(),ops_internal.ops_manager_archive_now_legacy(date) from public,anon,authenticated,service_role;
create function ops_internal.report_full_backup_capped() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if not ops_internal.report_full_backup_allowed(true) then raise insufficient_privilege; end if;
 return ops_internal.ops_manager_full_backup_legacy();
end $$;
create function ops_internal.report_archive_now_capped(p_day date) returns uuid
language plpgsql security definer set search_path='' as $$
begin
 if not ops_internal.report_full_backup_allowed(true) then raise insufficient_privilege; end if;
 return ops_internal.ops_manager_archive_now_legacy(p_day);
end $$;
revoke all on function ops_internal.report_full_backup_capped(),ops_internal.report_archive_now_capped(date) from public,anon;
grant execute on function ops_internal.report_full_backup_capped(),ops_internal.report_archive_now_capped(date) to authenticated;
create function public.ops_manager_full_backup() returns jsonb
language sql stable security invoker set search_path='' as $$ select ops_internal.report_full_backup_capped() $$;
create function public.ops_manager_archive_now(p_day date) returns uuid
language sql security invoker set search_path='' as $$ select ops_internal.report_archive_now_capped(p_day) $$;
revoke all on function public.ops_manager_full_backup(),public.ops_manager_archive_now(date) from public,anon;
grant execute on function public.ops_manager_full_backup(),public.ops_manager_archive_now(date) to authenticated;

-- Existing RLS and radio read RPCs use these predicates; view still reads exactly
-- the old scope. All inventory/sign/incident mutations are stopped by the table triggers.
create or replace function ops_internal.radio_can_sign() returns boolean
language sql stable security definer set search_path='' as $$
 select ops_internal.has_report(array['ereport']::text[]) and ops_internal.report_cap_read_allowed('radio-custody')
$$;
create or replace function ops_internal.radio_can_manage() returns boolean
language sql stable security definer set search_path='' as $$
 select ops_internal.report_cap_read_allowed('radio-custody') and exists(
 select 1 from public.ops_members m where m.user_id=auth.uid() and m.active
 and (m.unit='ADMIN' or exists(select 1 from public.manager_radio_managers r where r.user_id=m.user_id)))
$$;
-- EREPORT handover file upload and deletion are part of existing two-party flow.
-- Restrictive policies only narrow existing bucket-specific grants.
create policy v407_handover_read on storage.objects as restrictive for select to authenticated
 using(bucket_id<>'ereport-handover' or (select ops_internal.has_report(array['ereport']::text[])));
create policy v407_handover_insert on storage.objects as restrictive for insert to authenticated
 with check(bucket_id<>'ereport-handover' or (select ops_internal.report_cap_write_allowed('ereport','INSERT')));
create policy v407_handover_update on storage.objects as restrictive for update to authenticated
 using(bucket_id<>'ereport-handover' or (select ops_internal.report_cap_write_allowed('ereport','UPDATE')))
 with check(bucket_id<>'ereport-handover' or (select ops_internal.report_cap_write_allowed('ereport','UPDATE')));
create policy v407_handover_delete on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'ereport-handover' or (select ops_internal.report_cap_write_allowed('ereport','DELETE'))
 or ((select ops_internal.report_cap_write_allowed('ereport','UPDATE')) and exists(
   select 1 from public.manager_ereport_handover h
   where storage.objects.name=h.id::text||'.json' and (h.sender=auth.uid() or h.receiver=auth.uid())
     and (h.state in ('RECEIVED','CANCELLED') or h.expires_at<=now()))));
-- Wrap existing roster RPC, retaining its validation, rev checks, audit and roles.
-- Do not grant access to the former implementation.
alter function public.cxr_roster_api(text,jsonb) set schema ops_internal;
alter function ops_internal.cxr_roster_api(text,jsonb) rename to cxr_roster_api_legacy;
revoke all on function ops_internal.cxr_roster_api_legacy(text,jsonb) from public,anon,authenticated,service_role;
create function ops_internal.cxr_roster_capped(op text,payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare r jsonb;
begin
 if not ops_internal.report_cap_read_allowed('work-roster') then raise insufficient_privilege; end if;
 if op not in ('read','check','check-leave-admin','leave-drive-id','accounts') and not ops_internal.report_cap_write_allowed('work-roster','UPDATE') then raise insufficient_privilege; end if;
 r:=ops_internal.cxr_roster_api_legacy(op,payload);
 if not ops_internal.report_cap_write_allowed('work-roster','UPDATE') then
  if op='check' or op='check-leave-admin' then return 'false'::jsonb; end if;
  if op='read' then return r||jsonb_build_object('manager',false,'leaveAdmin',false); end if;
 end if;
 return r;
end $$;
revoke all on function ops_internal.cxr_roster_capped(text,jsonb) from public,anon;
grant execute on function ops_internal.cxr_roster_capped(text,jsonb) to authenticated;
create function public.cxr_roster_api(op text default 'read',payload jsonb default '{}'::jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select ops_internal.cxr_roster_capped(op,payload) $$;
revoke all on function public.cxr_roster_api(text,jsonb) from public,anon;
grant execute on function public.cxr_roster_api(text,jsonb) to authenticated;

create function ops_internal.assert_report_cap_admin() returns void
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN') then
 raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
end $$;
revoke all on function ops_internal.assert_report_cap_admin() from public,anon,authenticated;
-- Read permission events only; never expose leave/schedule payloads in audit.
create function ops_internal.roster_permission_audit() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform ops_internal.assert_report_cap_admin();
 return (select coalesce(jsonb_agg(jsonb_build_object('changed_at',a.at,'actor_id',a.actor,'target_id',a.change->>'uid','granted',a.change->'enabled') order by a.at desc),'[]'::jsonb)
 from (select at,actor,change from cxr_roster.log where action='role' order by at desc limit 200) a);
end $$;
revoke all on function ops_internal.roster_permission_audit() from public,anon;
grant execute on function ops_internal.roster_permission_audit() to authenticated;
create function public.manager_roster_permission_audit() returns jsonb language sql stable set search_path='' as $$ select ops_internal.roster_permission_audit() $$;
revoke all on function public.manager_roster_permission_audit() from public,anon;
grant execute on function public.manager_roster_permission_audit() to authenticated;
create function ops_internal.report_tiers_me() returns jsonb
language sql stable security definer set search_path='' as $$
 select case when exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active)
 then (select coalesce(jsonb_object_agg(module_key,level),'{}'::jsonb) from ops_internal.report_tier_caps where user_id=auth.uid())
 else null end
$$;
-- Single authoritative session snapshot: base role, legacy grants and caps
-- are read in one statement; revocation must not rely on an old browser role.
create function ops_internal.permission_snapshot() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('unit',m.unit,'permissions',to_jsonb(ops_internal.report_legacy_keys(m.user_id)),
 'caps',ops_internal.report_tiers_me(),'can_cbtt',exists(select 1 from public.manager_cbtt c where c.user_id=m.user_id))
 from public.ops_members m where m.user_id=auth.uid() and m.active
$$;
revoke all on function ops_internal.permission_snapshot() from public,anon;
grant execute on function ops_internal.permission_snapshot() to authenticated;
create or replace function public.manager_permission_snapshot_v407() returns jsonb
language sql stable security invoker set search_path='' as $$ select ops_internal.permission_snapshot() $$;
revoke all on function public.manager_permission_snapshot_v407() from public,anon;
grant execute on function public.manager_permission_snapshot_v407() to authenticated;
create function ops_internal.report_tiers_list() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform ops_internal.assert_report_cap_admin();
 return (select coalesce(jsonb_agg(to_jsonb(c)),'[]'::jsonb) from ops_internal.report_tier_caps c);
end $$;
create function ops_internal.report_tiers_audit() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform ops_internal.assert_report_cap_admin();
 return (select coalesce(jsonb_agg(to_jsonb(a) order by a.id desc),'[]'::jsonb)
 from (select * from ops_internal.report_tier_audit order by id desc limit 200) a);
end $$;
create function ops_internal.report_tiers_set(p_changes jsonb) returns integer
language plpgsql security definer set search_path='' as $$
declare c jsonb; target uuid; k text; lvl text; expected text; old text; n int:=0;
begin
 perform ops_internal.assert_report_cap_admin();
 if p_changes is null or jsonb_typeof(p_changes)<>'array' then raise exception 'INVALID_CHANGES' using errcode='22023'; end if;
 if jsonb_array_length(p_changes) not between 1 and 200 then raise exception 'INVALID_BATCH_SIZE' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(407,1);
 -- Keep actor and target membership stable within this transaction.
 perform 1 from public.ops_members where user_id=auth.uid() for update;
 perform ops_internal.assert_report_cap_admin();
 for c in select value from jsonb_array_elements(p_changes) loop
  if jsonb_typeof(c)<>'object' or not (c ?& array['user_id','module','level','expected']) or (c - array['user_id','module','level','expected'])<>'{}'::jsonb then raise exception 'INVALID_CHANGE' using errcode='22023'; end if;
  target:=(c->>'user_id')::uuid; k:=c->>'module'; lvl:=c->>'level'; expected:=c->>'expected';
  if target is null or k is null or k not in ('report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage','radio-custody','work-roster')
    or (lvl is not null and lvl not in ('none','view','manage','admin'))
    or (expected is not null and expected not in ('none','view','manage','admin')) then
    raise exception 'INVALID_CHANGE' using errcode='22023'; end if;
  if (select count(*) from jsonb_array_elements(p_changes) x where (x->>'user_id')::uuid=target and x->>'module'=k)>1 then
    raise exception 'DUPLICATE_CHANGE' using errcode='22023'; end if;
  if target=auth.uid() then raise exception 'PROTECTED_ACCOUNT' using errcode='42501'; end if;
  perform 1 from public.ops_members where user_id=target and active and unit<>'ADMIN' for update;
  if not found then raise exception 'PROTECTED_OR_INACTIVE_ACCOUNT' using errcode='42501'; end if;
  perform 1 from public.sags_docs_members where user_id=target for update;
  if exists(select 1 from public.sags_docs_members where user_id=target and lower(role)='admin') then
    raise exception 'PROTECTED_ACCOUNT' using errcode='42501'; end if;
  if lvl is not null and lvl<>'none' and not ops_internal.report_cap_base(target,k) then
    raise exception 'BASE_PERMISSION_REQUIRED' using errcode='42501'; end if;
  if k='data-storage' and lvl in ('view','manage','admin') and not array['report','shuttle','quick-shift-report','ereport']::text[] <@ ops_internal.report_legacy_keys(target) then
    raise exception 'DATA_STORAGE_SCOPE_REQUIRED' using errcode='42501'; end if;
  select level into old from ops_internal.report_tier_caps where user_id=target and module_key=k;
  if old is distinct from expected then raise exception 'STALE_CAP' using errcode='40001'; end if;
  if old is not distinct from lvl then continue; end if;
  if lvl is null then delete from ops_internal.report_tier_caps where user_id=target and module_key=k;
  else insert into ops_internal.report_tier_caps(user_id,module_key,level) values(target,k,lvl)
       on conflict(user_id,module_key) do update set level=excluded.level; end if;
  insert into ops_internal.report_tier_audit(actor_id,target_id,module_key,old_level,new_level) values(auth.uid(),target,k,old,lvl);
  n:=n+1;
 end loop;
 return n;
end $$;
-- Public API wrappers are invoker functions; private definers have narrow grants.
create or replace function public.manager_report_tiers_me() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_me() $$;
create or replace function public.manager_report_tiers_list() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_list() $$;
create or replace function public.manager_report_tiers_audit() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_audit() $$;
create or replace function public.manager_report_tiers_set(p_changes jsonb) returns integer language sql set search_path='' as $$ select ops_internal.report_tiers_set(p_changes) $$;
revoke all on function ops_internal.report_tiers_me(),ops_internal.report_tiers_list(),ops_internal.report_tiers_audit(),ops_internal.report_tiers_set(jsonb),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) from public,anon;
grant execute on function ops_internal.report_tiers_me(),ops_internal.report_tiers_list(),ops_internal.report_tiers_audit(),ops_internal.report_tiers_set(jsonb),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) to authenticated;
commit;

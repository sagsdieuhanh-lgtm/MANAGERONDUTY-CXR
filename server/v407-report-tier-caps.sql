-- DRAFT: opt-in caps only; no grants or migration of existing accounts.
begin;
create table ops_internal.report_tier_caps (
 user_id uuid not null references public.ops_members(user_id) on delete cascade,
 module_key text not null check(module_key in ('report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage')),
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
create function ops_internal.report_cap_write_allowed(p_key text,p_op text) returns boolean
language sql stable security definer set search_path='' as $$
 select case when auth.uid() is null then false
 when exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN') then true
 when not exists(select 1 from ops_internal.report_tier_caps c where c.user_id=auth.uid() and c.module_key=p_key) then true
 else ops_internal.has_report(array[p_key]) and exists(select 1 from ops_internal.report_tier_caps c
 where c.user_id=auth.uid() and c.module_key=p_key and (c.level='admin' or (c.level='manage' and p_op in ('INSERT','UPDATE')))) end
$$;
revoke all on function ops_internal.report_cap_write_allowed(text,text) from public,anon;
grant execute on function ops_internal.report_cap_write_allowed(text,text) to authenticated;

-- Definer RPCs can bypass RLS. Statement triggers cover their writes, including
-- zero-row updates, before table writes. System tasks without a JWT keep their existing path.
create function ops_internal.report_cap_guard() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null and current_setting('role',true) in ('anon','authenticated') then
   raise exception 'REPORT_WRITE_AUTH_REQUIRED' using errcode='42501';
 end if;
 if auth.uid() is not null and not ops_internal.report_cap_write_allowed(TG_ARGV[0],TG_OP) then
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
 ('manager_ereport_handover','ereport')
 ) as t(table_name,module_key) loop
  -- Fail atomically on missing tables; never silently skip an enforcement surface.
  execute format('create policy v407_cap_insert on public.%I as restrictive for insert to authenticated with check ((select ops_internal.report_cap_write_allowed(%L,''INSERT'')))',r.table_name,r.module_key);
  execute format('create policy v407_cap_update on public.%I as restrictive for update to authenticated using ((select ops_internal.report_cap_write_allowed(%L,''UPDATE''))) with check ((select ops_internal.report_cap_write_allowed(%L,''UPDATE'')))',r.table_name,r.module_key,r.module_key);
  execute format('create policy v407_cap_delete on public.%I as restrictive for delete to authenticated using ((select ops_internal.report_cap_write_allowed(%L,''DELETE'')))',r.table_name,r.module_key);
  execute format('create trigger v407_cap_guard before insert or update or delete on public.%I for each statement execute function ops_internal.report_cap_guard(%L)',r.table_name,r.module_key);
 end loop;
end $$;

create function ops_internal.assert_report_cap_admin() returns void
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and m.unit='ADMIN') then
 raise exception 'ADMIN_REQUIRED' using errcode='42501'; end if;
end $$;
revoke all on function ops_internal.assert_report_cap_admin() from public,anon,authenticated;
create function ops_internal.report_tiers_me() returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_object_agg(module_key,level),'{}'::jsonb) from ops_internal.report_tier_caps where user_id=auth.uid()
$$;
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
  if jsonb_typeof(c)<>'object' or not (c ?& array['user_id','module','level','expected']) then raise exception 'INVALID_CHANGE' using errcode='22023'; end if;
  target:=(c->>'user_id')::uuid; k:=c->>'module'; lvl:=c->>'level'; expected:=c->>'expected';
  if target is null or k is null or k not in ('report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage')
    or (lvl is not null and lvl not in ('none','view','manage','admin'))
    or (expected is not null and expected not in ('none','view','manage','admin')) then
    raise exception 'INVALID_CHANGE' using errcode='22023'; end if;
  if (select count(*) from jsonb_array_elements(p_changes) x where x->>'user_id'=target::text and x->>'module'=k)>1 then
    raise exception 'DUPLICATE_CHANGE' using errcode='22023'; end if;
  if target=auth.uid() then raise exception 'PROTECTED_ACCOUNT' using errcode='42501'; end if;
  perform 1 from public.ops_members where user_id=target and active and unit<>'ADMIN' for update;
  if not found then raise exception 'PROTECTED_OR_INACTIVE_ACCOUNT' using errcode='42501'; end if;
  perform 1 from public.sags_docs_members where user_id=target for update;
  if exists(select 1 from public.sags_docs_members where user_id=target and lower(role)='admin') then
    raise exception 'PROTECTED_ACCOUNT' using errcode='42501'; end if;
  if lvl is not null and lvl<>'none' and not (k=any(ops_internal.report_legacy_keys(target))) then
    raise exception 'BASE_PERMISSION_REQUIRED' using errcode='42501'; end if;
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
create function public.manager_report_tiers_me() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_me() $$;
create function public.manager_report_tiers_list() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_list() $$;
create function public.manager_report_tiers_audit() returns jsonb language sql stable set search_path='' as $$ select ops_internal.report_tiers_audit() $$;
create function public.manager_report_tiers_set(p_changes jsonb) returns integer language sql set search_path='' as $$ select ops_internal.report_tiers_set(p_changes) $$;
revoke all on function ops_internal.report_tiers_me(),ops_internal.report_tiers_list(),ops_internal.report_tiers_audit(),ops_internal.report_tiers_set(jsonb),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) from public,anon;
grant execute on function ops_internal.report_tiers_me(),ops_internal.report_tiers_list(),ops_internal.report_tiers_audit(),ops_internal.report_tiers_set(jsonb),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) to authenticated;
commit;

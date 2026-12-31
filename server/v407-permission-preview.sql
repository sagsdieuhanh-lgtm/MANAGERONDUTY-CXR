-- Phase 1 compatibility release: authoritative session reads only.
-- Existing authorization policies, write RPCs and account grants are untouched.
-- The new tier mutation API is deliberately locked until phase 2 passes staging.
begin;
create function ops_internal.permission_preview_snapshot_v407() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('unit',m.unit,
 'permissions',to_jsonb(case when m.unit='ADMIN' then array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']
 when m.report_permissions is not null then m.report_permissions
 when m.unit='DH' then array['report','analysis','viber-report','quick-shift-report','shuttle','ereport','data-storage']
 else array['report','analysis','shuttle'] end),
 'caps','{}'::jsonb,'can_cbtt',exists(select 1 from public.manager_cbtt c where c.user_id=m.user_id))
 from public.ops_members m where m.user_id=auth.uid() and m.active
$$;
revoke all on function ops_internal.permission_preview_snapshot_v407() from public,anon,authenticated;
grant execute on function ops_internal.permission_preview_snapshot_v407() to authenticated;
create function public.manager_permission_snapshot_v407() returns jsonb
language sql stable security invoker set search_path='' as $$ select ops_internal.permission_preview_snapshot_v407() $$;
create function public.manager_report_tiers_me() returns jsonb
language sql stable security invoker set search_path='' as $$ select ops_internal.permission_preview_snapshot_v407()->'caps' $$;
-- Null is the frontend availability signal; it is not an empty enabled tier list.
create function public.manager_report_tiers_list() returns jsonb
language sql stable security invoker set search_path='' as $$ select null::jsonb $$;
create function public.manager_report_tiers_audit() returns jsonb
language sql stable security invoker set search_path='' as $$ select null::jsonb $$;
create function public.manager_report_tiers_set(p_changes jsonb) returns integer
language plpgsql security invoker set search_path='' as $$
begin raise exception 'PERMISSION_TIERS_NOT_ENABLED' using errcode='42501'; end $$;
revoke all on function public.manager_permission_snapshot_v407(),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) from public,anon,authenticated;
grant execute on function public.manager_permission_snapshot_v407(),public.manager_report_tiers_me(),public.manager_report_tiers_list(),public.manager_report_tiers_audit(),public.manager_report_tiers_set(jsonb) to authenticated;
commit;

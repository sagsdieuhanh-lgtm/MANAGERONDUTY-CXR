-- OPTIONAL PREVIEW-ONLY compatibility for the sags-shuttle-zalo Edge bot.
-- Not an activation of report tiers; does not change account grants or send anything.
-- Run only in approved staging first. Never overwrite a deployed cap-aware RPC.
begin;
do $$
begin
 if to_regclass('ops_internal.report_tier_caps') is not null
    or to_regprocedure('public.manager_module_authorize_write(text)') is not null then
   raise exception 'PERMISSION_COMPAT_NOT_APPLICABLE' using errcode='42501';
 end if;
end $$;
-- Reuse existing authoritative active membership and legacy shuttle permission
-- under caller JWT. All other module keys deny until full caps are installed.
create function public.manager_module_authorize_write(p_key text) returns boolean
language sql stable security invoker set search_path='' as $$
 select coalesce(p_key='shuttle' and auth.uid() is not null
  and ops_internal.my_unit() in ('DH','ADMIN')
  and ops_internal.has_report(array['shuttle']::text[]),false)
$$;
revoke all on function public.manager_module_authorize_write(text) from public,anon,authenticated,service_role;
grant execute on function public.manager_module_authorize_write(text) to authenticated;
commit;

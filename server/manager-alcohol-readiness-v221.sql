-- V2.21 readiness monitor only. No PDF rendering, signing or Drive writes.
create schema if not exists manager_alcohol_private;
revoke all on schema manager_alcohol_private from public,anon,authenticated;
create table if not exists manager_alcohol_private.checks (
  service_date date not null,
  shift text not null check (shift in ('S','T')),
  slot smallint not null check (slot between 0 and 3),
  checked_at timestamptz not null default now(),
  status text not null check (status='BLOCKED_SOURCE'),
  primary key(service_date,shift,slot)
);
alter table manager_alcohol_private.checks enable row level security;
revoke all on table manager_alcohol_private.checks from public,anon,authenticated;

-- Only an internal scheduler or database administrator can execute this.
-- Duplicate cron delivery is harmless; the four slots are readiness checks, not upload attempts.
create or replace function manager_alcohol_private.check_slot(p_now timestamptz default now())
returns boolean language plpgsql security invoker set search_path='' as $$
declare v_local timestamp:=p_now at time zone 'Asia/Ho_Chi_Minh';
        v_hour integer:=extract(hour from v_local);
        v_min integer:=extract(minute from v_local);
begin
  if v_hour not in (8,18) or v_min not in (30,35,40,45) then return false; end if;
  insert into manager_alcohol_private.checks(service_date,shift,slot,checked_at,status)
  values(v_local::date,case when v_hour=8 then 'S' else 'T' end,
         ((v_min-30)/5)::smallint,p_now,'BLOCKED_SOURCE')
  on conflict(service_date,shift,slot) do nothing;
  return found;
end; $$;
revoke all on function manager_alcohol_private.check_slot(timestamptz) from public,anon,authenticated;

create or replace function manager_alcohol_private.admin_status()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
  if auth.uid() is null or not exists(select 1 from public.ops_members
    where user_id=auth.uid() and active is true and unit='ADMIN') then
    raise exception 'ADMIN only' using errcode='42501';
  end if;
  return jsonb_build_object(
    'mode','READINESS_ONLY','official_enabled',false,
    'blockers',jsonb_build_array('VERIFIED_MEASUREMENTS','SIGNATURE_AUTHORIZATION','ROSTER_ID_MAPPING','DRIVE_WRITE_PERMISSION','CLEAN_PDF_TEMPLATE'),
    'checks',coalesce((select jsonb_agg(to_jsonb(c) order by c.service_date desc,c.shift desc,c.slot desc)
       from (select service_date,shift,slot,checked_at,status from manager_alcohol_private.checks
         order by service_date desc,shift desc,slot desc limit 16) c),'[]'::jsonb));
end; $$;
revoke all on function manager_alcohol_private.admin_status() from public,anon,authenticated;
grant usage on schema manager_alcohol_private to authenticated;
grant execute on function manager_alcohol_private.admin_status() to authenticated;

create or replace function public.manager_alcohol_v221_status()
returns jsonb language sql stable security invoker set search_path='' as $$
  select manager_alcohol_private.admin_status();
$$;
revoke all on function public.manager_alcohol_v221_status() from public,anon,authenticated;
grant execute on function public.manager_alcohol_v221_status() to authenticated;

-- Supabase pg_cron confirmed GMT. Initial readiness check and three checks at +5,+10,+15 min.
select cron.schedule('manager-alcohol-readiness-v221','30,35,40,45 1,11 * * *',
  'select manager_alcohol_private.check_slot()');

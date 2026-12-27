-- V2.23 — actual server-side live roster readiness, no official PDF writes.
-- pg_net is used only for one-time, authenticated read-only checks.
create extension if not exists pg_net with schema extensions;
revoke all on schema net from public,anon,authenticated;
revoke all on all functions in schema net from public,anon,authenticated;
revoke all on all tables in schema net from public,anon,authenticated;
create table if not exists manager_alcohol_private.runs_v223(
 service_date date not null, shift text not null check(shift in ('S','T')), slot smallint not null check(slot between 0 and 3),
 is_test boolean not null default false, dispatched_at timestamptz not null default now(),
 status text not null check(status in ('PENDING','RUNNING','BLOCKED','DISPATCH_FAILED')),
 token_hash bytea, request_id bigint, completed_at timestamptz,
 roster_state text, candidate_code text, drive_state text,
 primary key(service_date,shift,slot,is_test)
);
alter table manager_alcohol_private.runs_v223 enable row level security;
revoke all on manager_alcohol_private.runs_v223 from public,anon,authenticated;
-- One invocation per slot; token only accepted for this row within 4 minutes.
create or replace function manager_alcohol_private.dispatch_v223(p_now timestamptz default now(),p_test boolean default false)
returns boolean language plpgsql security invoker set search_path='' as $$
declare local_time timestamp:=p_now at time zone 'Asia/Ho_Chi_Minh';
 h int:=extract(hour from local_time); m int:=extract(minute from local_time);
 d date:=local_time::date; s text; k smallint; t text; id bigint;
begin
 if h not in (8,18) or m not in (30,35,40,45) then return false; end if;
 s:=case when h=8 then 'S' else 'T' end; k:=((m-30)/5)::smallint;
 if not p_test then perform manager_alcohol_private.check_slot(p_now); end if;
 t:=encode(extensions.gen_random_bytes(32),'hex');
 insert into manager_alcohol_private.runs_v223(service_date,shift,slot,is_test,status,token_hash)
 values(d,s,k,p_test,'PENDING',extensions.digest(t,'sha256')) on conflict do nothing;
 if not found then return false; end if;
 begin
  select net.http_post(url:='https://ivixjhwghprfxdtaupxc.supabase.co/functions/v1/manager-alcohol-readiness',
    body:=jsonb_build_object('date',d,'shift',s,'slot',k,'test',p_test,'token',t),
    headers:='{"Content-Type":"application/json"}'::jsonb,timeout_milliseconds:=100000) into id;
  update manager_alcohol_private.runs_v223 set request_id=id where service_date=d and shift=s and slot=k and is_test=p_test;
 exception when others then
  update manager_alcohol_private.runs_v223 set status='DISPATCH_FAILED',token_hash=null,completed_at=now() where service_date=d and shift=s and slot=k and is_test=p_test;
 end;
 return true;
end;$$;
revoke all on function manager_alcohol_private.dispatch_v223(timestamptz,boolean) from public,anon,authenticated;

create or replace function manager_alcohol_private.claim_v223(p_date date,p_shift text,p_slot smallint,p_test boolean,p_token text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if (auth.jwt()->>'role') is distinct from 'service_role' then return false; end if;
 if p_token !~ '^[a-f0-9]{64}$' then return false; end if;
 update manager_alcohol_private.runs_v223 set status='RUNNING',token_hash=null
 where service_date=p_date and shift=p_shift and slot=p_slot and is_test=p_test and status='PENDING'
 and dispatched_at>now()-interval '4 minutes' and token_hash=extensions.digest(p_token,'sha256');
 return found;
end;$$;
revoke all on function manager_alcohol_private.claim_v223(date,text,smallint,boolean,text) from public,anon,authenticated;
grant usage on schema manager_alcohol_private to service_role;
grant execute on function manager_alcohol_private.claim_v223(date,text,smallint,boolean,text) to service_role;
create or replace function public.manager_alcohol_v223_claim(p_date date,p_shift text,p_slot smallint,p_test boolean,p_token text)
returns boolean language sql security invoker set search_path='' as $$select manager_alcohol_private.claim_v223(p_date,p_shift,p_slot,p_test,p_token)$$;
revoke all on function public.manager_alcohol_v223_claim(date,text,smallint,boolean,text) from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_claim(date,text,smallint,boolean,text) to service_role;

create or replace function manager_alcohol_private.finish_v223(p_date date,p_shift text,p_slot smallint,p_test boolean,p_roster text,p_code text,p_drive text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if (auth.jwt()->>'role') is distinct from 'service_role' then return false; end if;
 if p_roster not in ('INVALID','ROSTER_INVALID','ROSTER_WARNING','DATE_UNAVAILABLE','ROSTER_MAPPING_REQUIRED','ROSTER_INCOMPLETE','CANDIDATE','NO_ELIGIBLE','ROSTER_UNAVAILABLE','ROSTER_ACCESS') or
    p_drive not in ('NOT_CHECKED','YEAR_NOT_CONFIGURED','DRIVE_ACCESS','MONTH_FOUND_WRITER_UNVERIFIED','MONTH_UNAVAILABLE','CHECK_FAILED') or
    (p_roster='CANDIDATE' and (p_code is null or p_code not in ('NGHIACD','KIENNT','LONGNG','HUYND','THANGDT','DUCHM','CUONGNV'))) or
    (p_roster<>'CANDIDATE' and p_code is not null) then return false; end if;
 update manager_alcohol_private.runs_v223 set status='BLOCKED',roster_state=p_roster,candidate_code=p_code,drive_state=p_drive,completed_at=now()
 where service_date=p_date and shift=p_shift and slot=p_slot and is_test=p_test and status='RUNNING' and dispatched_at>now()-interval '4 minutes';
 return found;
end;$$;
revoke all on function manager_alcohol_private.finish_v223(date,text,smallint,boolean,text,text,text) from public,anon,authenticated;
grant execute on function manager_alcohol_private.finish_v223(date,text,smallint,boolean,text,text,text) to service_role;
create or replace function public.manager_alcohol_v223_finish(p_date date,p_shift text,p_slot smallint,p_test boolean,p_roster text,p_code text,p_drive text)
returns boolean language sql security invoker set search_path='' as $$select manager_alcohol_private.finish_v223(p_date,p_shift,p_slot,p_test,p_roster,p_code,p_drive)$$;
revoke all on function public.manager_alcohol_v223_finish(date,text,smallint,boolean,text,text,text) from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_finish(date,text,smallint,boolean,text,text,text) to service_role;

create or replace function manager_alcohol_private.admin_status_v223()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.ops_members where user_id=auth.uid() and active and unit='ADMIN') then raise exception 'ADMIN only' using errcode='42501'; end if;
 return jsonb_build_object('mode','READINESS_ONLY','official_enabled',false,
  'blockers',jsonb_build_array('VERIFIED_MEASUREMENTS','SIGNATURE_AUTHORIZATION','DRIVE_WRITE_PERMISSION','OFFICIAL_TEMPLATE_APPROVAL'),
  'checks',coalesce((select jsonb_agg(to_jsonb(c) order by c.service_date desc,c.shift desc,c.slot desc) from
    (select service_date,shift,slot,dispatched_at,completed_at,candidate_code,roster_state,drive_state,
      case when status in ('PENDING','RUNNING') and dispatched_at<now()-interval '4 minutes' then 'TIMEOUT' else status end as status
     from manager_alcohol_private.runs_v223 where not is_test order by service_date desc,shift desc,slot desc limit 16)c),'[]'::jsonb));
end;$$;
revoke all on function manager_alcohol_private.admin_status_v223() from public,anon,authenticated;
grant execute on function manager_alcohol_private.admin_status_v223() to authenticated;
create or replace function public.manager_alcohol_v223_status()
returns jsonb language sql stable security invoker set search_path='' as $$select manager_alcohol_private.admin_status_v223()$$;
revoke all on function public.manager_alcohol_v223_status() from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_status() to authenticated;

-- Replace the same job, never create a second overlapping schedule. Keep old V2.21 monitor for compatibility.
select cron.schedule('manager-alcohol-readiness-v221','30,35,40,45 1,11 * * *','select manager_alcohol_private.dispatch_v223()');

-- Temporary draft cache only. Never a completed report or the official Drive archive.
alter table manager_alcohol_private.runs_v223 add column if not exists draft_state text;
create table if not exists manager_alcohol_private.drafts_v223(
 service_date date not null,shift text not null check(shift in ('S','T')),is_test boolean not null,
 slot smallint not null check(slot between 0 and 3),candidate_code text not null,generated_at timestamptz not null default now(),
 pdf bytea not null check(octet_length(pdf) between 100 and 1048576),sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),
 primary key(service_date,shift,is_test)
);
alter table manager_alcohol_private.drafts_v223 enable row level security;
revoke all on manager_alcohol_private.drafts_v223 from public,anon,authenticated;

create or replace function manager_alcohol_private.save_draft_v223(p_date date,p_shift text,p_slot smallint,p_test boolean,p_code text,p_state text,p_pdf text default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare b bytea;
begin
 if (auth.jwt()->>'role') is distinct from 'service_role' then return false; end if;
 if p_state is null or p_code is null or p_state not in ('DRAFT_READY','DRAFT_UNAVAILABLE') or p_code not in ('NGHIACD','KIENNT','LONGNG','HUYND','THANGDT','DUCHM','CUONGNV') then return false; end if;
 if not exists(select 1 from manager_alcohol_private.runs_v223 where service_date=p_date and shift=p_shift and slot=p_slot and is_test=p_test and status='RUNNING' and dispatched_at>now()-interval '4 minutes') then return false; end if;
 if p_state='DRAFT_READY' then
  if p_pdf is null or length(p_pdf)>1398104 then return false; end if;
  b:=decode(p_pdf,'base64');
  if octet_length(b)<100 or octet_length(b)>1048576 or substring(b from 1 for 5)<>decode('255044462d','hex') then return false; end if;
  insert into manager_alcohol_private.drafts_v223(service_date,shift,is_test,slot,candidate_code,pdf,sha256)
  values(p_date,p_shift,p_test,p_slot,p_code,b,encode(extensions.digest(b,'sha256'),'hex'))
  on conflict(service_date,shift,is_test) do update set slot=excluded.slot,candidate_code=excluded.candidate_code,pdf=excluded.pdf,sha256=excluded.sha256,generated_at=now()
  where manager_alcohol_private.drafts_v223.slot<=excluded.slot;
 end if;
 update manager_alcohol_private.runs_v223 set draft_state=p_state where service_date=p_date and shift=p_shift and slot=p_slot and is_test=p_test and status='RUNNING';
 -- Retain only brief temporary cache. This does not affect actual reports, Drive or V2.21 data.
 delete from manager_alcohol_private.drafts_v223 where generated_at<now()-interval '7 days';
 return found or exists(select 1 from manager_alcohol_private.runs_v223 where service_date=p_date and shift=p_shift and slot=p_slot and is_test=p_test and draft_state=p_state);
end;$$;
revoke all on function manager_alcohol_private.save_draft_v223(date,text,smallint,boolean,text,text,text) from public,anon,authenticated;
grant execute on function manager_alcohol_private.save_draft_v223(date,text,smallint,boolean,text,text,text) to service_role;
create or replace function public.manager_alcohol_v223_save_draft(p_date date,p_shift text,p_slot smallint,p_test boolean,p_code text,p_state text,p_pdf text default null)
returns boolean language sql security invoker set search_path='' as $$select manager_alcohol_private.save_draft_v223(p_date,p_shift,p_slot,p_test,p_code,p_state,p_pdf)$$;
revoke all on function public.manager_alcohol_v223_save_draft(date,text,smallint,boolean,text,text,text) from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_save_draft(date,text,smallint,boolean,text,text,text) to service_role;

create or replace function manager_alcohol_private.download_draft_v223(p_date date,p_shift text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.ops_members where user_id=auth.uid() and active and unit='ADMIN') then raise exception 'ADMIN only' using errcode='42501'; end if;
 return (select jsonb_build_object('mode','DRAFT_ONLY','base64',replace(encode(d.pdf,'base64'),chr(10),''),'sha256',d.sha256,'candidate',d.candidate_code)
 from manager_alcohol_private.drafts_v223 d join manager_alcohol_private.runs_v223 r using(service_date,shift,is_test,slot)
 where d.service_date=p_date and d.shift=p_shift and not d.is_test and r.status='BLOCKED' and r.draft_state='DRAFT_READY' and d.generated_at>now()-interval '7 days'
 and not exists(select 1 from manager_alcohol_private.runs_v223 n where n.service_date=d.service_date and n.shift=d.shift and not n.is_test and n.slot>d.slot));
end;$$;
revoke all on function manager_alcohol_private.download_draft_v223(date,text) from public,anon,authenticated;
grant execute on function manager_alcohol_private.download_draft_v223(date,text) to authenticated;
create or replace function public.manager_alcohol_v223_download_draft(p_date date,p_shift text)
returns jsonb language sql stable security invoker set search_path='' as $$select manager_alcohol_private.download_draft_v223(p_date,p_shift)$$;
revoke all on function public.manager_alcohol_v223_download_draft(date,text) from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_download_draft(date,text) to authenticated;

create or replace function manager_alcohol_private.admin_status_v223()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.ops_members where user_id=auth.uid() and active and unit='ADMIN') then raise exception 'ADMIN only' using errcode='42501'; end if;
 return jsonb_build_object('mode','READINESS_ONLY','official_enabled',false,
  'blockers',jsonb_build_array('VERIFIED_MEASUREMENTS','SIGNATURE_AUTHORIZATION','DRIVE_WRITE_PERMISSION','OFFICIAL_TEMPLATE_APPROVAL'),
  'checks',coalesce((select jsonb_agg(to_jsonb(c) order by c.service_date desc,c.shift desc,c.slot desc) from
    (select service_date,shift,slot,dispatched_at,completed_at,candidate_code,roster_state,drive_state,draft_state,
      case when status in ('PENDING','RUNNING') and dispatched_at<now()-interval '4 minutes' then 'TIMEOUT' else status end as status
     from manager_alcohol_private.runs_v223 where not is_test order by service_date desc,shift desc,slot desc limit 16)c),'[]'::jsonb));
end;$$;
revoke all on function manager_alcohol_private.admin_status_v223() from public,anon,authenticated;
grant execute on function manager_alcohol_private.admin_status_v223() to authenticated;
create or replace function public.manager_alcohol_v223_status()
returns jsonb language sql stable security invoker set search_path='' as $$select manager_alcohol_private.admin_status_v223()$$;
revoke all on function public.manager_alcohol_v223_status() from public,anon,authenticated;
grant execute on function public.manager_alcohol_v223_status() to authenticated;


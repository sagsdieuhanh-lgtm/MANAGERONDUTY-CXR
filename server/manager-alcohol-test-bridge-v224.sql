-- Restricted TEST bridge. No official data or writes, no schedule change.
create table if not exists manager_alcohol_private.drive_test_v224 (
 service_date date not null, shift text not null check(shift in ('S','T')),
 sha256 text not null check(sha256 ~ '^[a-f0-9]{64}$'),
 attempts integer not null default 0 check(attempts between 0 and 4),
 claimed_at timestamptz, confirmed_at timestamptz, drive_id text,
 primary key(service_date,shift)
);
alter table manager_alcohol_private.drive_test_v224 enable row level security;
revoke all on manager_alcohol_private.drive_test_v224 from public,anon,authenticated;
create or replace function manager_alcohol_private.claim_drive_test_v224()
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if (auth.jwt()->>'role') is distinct from 'service_role' then raise exception 'Forbidden' using errcode='42501'; end if;
 -- Fixed, synthetic-date TEST rows, never regular drafts. Do not change this to a wildcard.
 insert into manager_alcohol_private.drive_test_v224(service_date,shift,sha256)
 select d.service_date,d.shift,d.sha256 from manager_alcohol_private.drafts_v223 d
 join manager_alcohol_private.runs_v223 r using(service_date,shift,slot,is_test)
 where d.is_test and d.service_date=date '2027-01-01' and r.status='BLOCKED' and r.draft_state='DRAFT_READY' and d.generated_at>now()-interval '7 days'
 on conflict do nothing;
 with claimed as (
 update manager_alcohol_private.drive_test_v224 x
 set attempts=x.attempts+1,claimed_at=now()
 from manager_alcohol_private.drafts_v223 d
 join manager_alcohol_private.runs_v223 r using(service_date,shift,slot,is_test)
 where x.service_date=d.service_date and x.shift=d.shift and x.sha256=d.sha256 and d.is_test
 and d.service_date=date '2027-01-01' and r.status='BLOCKED' and r.draft_state='DRAFT_READY'
 and d.generated_at>now()-interval '7 days' and x.confirmed_at is null and x.attempts<4
 and (x.claimed_at is null or x.claimed_at<=now()-interval '5 minutes')
 returning d.service_date,d.shift,d.sha256,octet_length(d.pdf) as size,replace(encode(d.pdf,'base64'),chr(10),'') as base64
 )
 select coalesce(jsonb_agg(to_jsonb(claimed)),'[]'::jsonb) into result from claimed;
 return result;
end;$$;
revoke all on function manager_alcohol_private.claim_drive_test_v224() from public,anon,authenticated;
grant execute on function manager_alcohol_private.claim_drive_test_v224() to service_role;
create or replace function public.manager_alcohol_v224_claim_test()
returns jsonb language sql security invoker set search_path='' as $$select manager_alcohol_private.claim_drive_test_v224()$$;
revoke all on function public.manager_alcohol_v224_claim_test() from public,anon,authenticated;
grant execute on function public.manager_alcohol_v224_claim_test() to service_role;
create or replace function manager_alcohol_private.ack_drive_test_v224(p_shift text,p_hash text,p_id text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if (auth.jwt()->>'role') is distinct from 'service_role' then return false; end if;
 if p_shift is null or p_shift not in ('S','T') or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' or p_id is null or p_id !~ '^[A-Za-z0-9_-]{10,150}$' then return false; end if;
 update manager_alcohol_private.drive_test_v224 set confirmed_at=coalesce(confirmed_at,now()),drive_id=p_id
 where service_date=date '2027-01-01' and shift=p_shift and sha256=p_hash and attempts>0
 and (drive_id is null or drive_id=p_id);
 return found;
end;$$;
revoke all on function manager_alcohol_private.ack_drive_test_v224(text,text,text) from public,anon,authenticated;
grant execute on function manager_alcohol_private.ack_drive_test_v224(text,text,text) to service_role;
create or replace function public.manager_alcohol_v224_ack_test(p_shift text,p_hash text,p_id text)
returns boolean language sql security invoker set search_path='' as $$select manager_alcohol_private.ack_drive_test_v224(p_shift,p_hash,p_id)$$;
revoke all on function public.manager_alcohol_v224_ack_test(text,text,text) from public,anon,authenticated;
grant execute on function public.manager_alcohol_v224_ack_test(text,text,text) to service_role;

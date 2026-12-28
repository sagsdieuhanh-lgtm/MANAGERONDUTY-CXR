-- V2.25 staged electronic intake. NOT a release migration or archive authorization.
-- Execute only in approved isolated QA first. No cron, Drive or approval changes.
create table if not exists manager_alcohol_private.intake_members_v225(
 user_id uuid primary key,
 personnel_code text not null unique check(personnel_code in ('NGHIACD','KIENNT','LONGNG','HUYND','THANGDT','DUCHM','CUONGNV')),
 enabled boolean not null default false
);
create table if not exists manager_alcohol_private.intake_v225(
 receipt_id uuid primary key default gen_random_uuid(),
 user_id uuid not null references manager_alcohol_private.intake_members_v225(user_id),
 request_id uuid not null,
 personnel_code text not null,
 service_date date not null,
 shift text not null check(shift in ('S','T')),
 source_ref text not null,
 readings jsonb not null,
 submitted_at timestamptz not null default now(),
 unique(user_id,request_id)
);
alter table manager_alcohol_private.intake_members_v225 enable row level security;
alter table manager_alcohol_private.intake_v225 enable row level security;
revoke all on manager_alcohol_private.intake_members_v225,manager_alcohol_private.intake_v225 from public,anon,authenticated,service_role;

-- Authentication comes from the actual session; explicit account mapping is provisioned privately.
-- An intake receipt certifies receipt ONLY, never measurement accuracy or signer's authorization.
create or replace function manager_alcohol_private.submit_intake_v225(
 p_request_id uuid,p_date date,p_shift text,p_source_ref text,p_readings jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); code text; item jsonb; measured timestamptz; final_day date; n numeric; receipt manager_alcohol_private.intake_v225%rowtype;
begin
 if actor is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' then raise exception 'UNAUTHORIZED' using errcode='42501'; end if;
 select m.personnel_code into code from manager_alcohol_private.intake_members_v225 m
 join public.ops_members o using(user_id) where m.user_id=actor and m.enabled and o.active;
 if code is null then raise exception 'MAPPING_REQUIRED' using errcode='42501'; end if;
 if p_request_id is null or p_date is null or p_date>(now() at time zone 'Asia/Ho_Chi_Minh')::date
 or p_shift is null or p_shift not in ('S','T') or p_source_ref is null or length(btrim(p_source_ref)) not between 3 and 300
 or p_readings is null or jsonb_typeof(p_readings)<>'array' then raise exception 'INVALID_INTAKE'; end if;
 if jsonb_array_length(p_readings) not between 1 and 150 or octet_length(p_readings::text)>100000 then raise exception 'INVALID_INTAKE'; end if;
 final_day:=p_date;
 if p_shift='T' then final_day:=p_date+1; end if;
 for item in select value from jsonb_array_elements(p_readings) loop
  if jsonb_typeof(item)<>'object' or jsonb_typeof(item->'subject_code') is distinct from 'string'
  or length(btrim(item->>'subject_code')) not between 1 and 80
  or jsonb_typeof(item->'measured_at') is distinct from 'string'
  or (item->>'measured_at') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(Z|[+-][0-9]{2}:[0-9]{2})$'
  or jsonb_typeof(item->'value') is distinct from 'number'
  or jsonb_typeof(item->'unit') is distinct from 'string'
  or length(btrim(item->>'unit')) not between 1 and 30
  then raise exception 'INVALID_READING'; end if;
  if (select count(*) from jsonb_object_keys(item))<>4 then raise exception 'INVALID_READING'; end if;
  measured:=(item->>'measured_at')::timestamptz; n:=(item->>'value')::numeric;
  if n<0 or measured>now() or (measured at time zone 'Asia/Ho_Chi_Minh')::date not between p_date and final_day then raise exception 'INVALID_READING'; end if;
 end loop;
 insert into manager_alcohol_private.intake_v225(user_id,request_id,personnel_code,service_date,shift,source_ref,readings)
 values(actor,p_request_id,code,p_date,p_shift,btrim(p_source_ref),p_readings) on conflict(user_id,request_id) do nothing;
 select * into receipt from manager_alcohol_private.intake_v225 where user_id=actor and request_id=p_request_id;
 if receipt.personnel_code is distinct from code or receipt.service_date is distinct from p_date or receipt.shift is distinct from p_shift
 or receipt.source_ref is distinct from btrim(p_source_ref) or receipt.readings is distinct from p_readings then raise exception 'REQUEST_CONFLICT'; end if;
 return jsonb_build_object('receipt_id',receipt.receipt_id,'submitted_at',receipt.submitted_at,'state','PENDING_VERIFICATION','official_enabled',false);
end;$$;
revoke all on function manager_alcohol_private.submit_intake_v225(uuid,date,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function manager_alcohol_private.submit_intake_v225(uuid,date,text,text,jsonb) to authenticated;
create or replace function public.manager_alcohol_v225_submit_intake(p_request_id uuid,p_date date,p_shift text,p_source_ref text,p_readings jsonb)
returns jsonb language sql security invoker set search_path='' as $$select manager_alcohol_private.submit_intake_v225(p_request_id,p_date,p_shift,p_source_ref,p_readings)$$;
revoke all on function public.manager_alcohol_v225_submit_intake(uuid,date,text,text,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.manager_alcohol_v225_submit_intake(uuid,date,text,text,jsonb) to authenticated;

-- Minimal ADMIN journal: no readings, subject identities, source references or signature data.
create or replace function manager_alcohol_private.intake_status_v225()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or coalesce(auth.jwt()->>'is_anonymous','false')<>'false' or not exists(
 select 1 from public.ops_members where user_id=auth.uid() and active and unit='ADMIN') then raise exception 'ADMIN only' using errcode='42501'; end if;
 return jsonb_build_object('mode','INTAKE_PENDING_ONLY','official_enabled',false,
 'receipts',coalesce((select jsonb_agg(to_jsonb(r) order by r.submitted_at desc,r.receipt_id) from
 (select receipt_id,service_date,shift,personnel_code,submitted_at,'PENDING_VERIFICATION'::text as state
 from manager_alcohol_private.intake_v225 order by submitted_at desc,receipt_id limit 100) r),'[]'::jsonb));
end;$$;
revoke all on function manager_alcohol_private.intake_status_v225() from public,anon,authenticated,service_role;
grant execute on function manager_alcohol_private.intake_status_v225() to authenticated;
create or replace function public.manager_alcohol_v225_intake_status()
returns jsonb language sql stable security invoker set search_path='' as $$select manager_alcohol_private.intake_status_v225()$$;
revoke all on function public.manager_alcohol_v225_intake_status() from public,anon,authenticated,service_role;
grant execute on function public.manager_alcohol_v225_intake_status() to authenticated;

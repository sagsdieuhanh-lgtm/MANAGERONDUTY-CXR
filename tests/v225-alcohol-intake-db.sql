-- ISOLATED disposable PostgreSQL only. No connection to Supabase LIVE.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create schema auth;
create schema manager_alcohol_private;
grant usage on schema auth,manager_alcohol_private to authenticated;
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('fixture.uid',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('fixture.jwt',true),''),'{}')::jsonb$$;
create table public.ops_members(user_id uuid primary key,active boolean,unit text);
\ir ../server/manager-alcohol-intake-v225.sql
begin;
insert into public.ops_members values
 ('00000000-0000-0000-0000-000000000001',true,'ADMIN'),
 ('00000000-0000-0000-0000-000000000002',true,'DH'),
 ('00000000-0000-0000-0000-000000000003',true,'DH'),
 ('00000000-0000-0000-0000-000000000004',false,'DH');
insert into manager_alcohol_private.intake_members_v225 values
 ('00000000-0000-0000-0000-000000000002','NGHIACD',true),
 ('00000000-0000-0000-0000-000000000004','KIENNT',true);
do $$begin
 if has_table_privilege('authenticated','manager_alcohol_private.intake_v225','SELECT,INSERT,UPDATE,DELETE')
 or has_table_privilege('anon','manager_alcohol_private.intake_v225','SELECT,INSERT,UPDATE,DELETE')
 or has_function_privilege('anon','public.manager_alcohol_v225_submit_intake(uuid,date,text,text,jsonb)','EXECUTE')
 or has_function_privilege('anon','public.manager_alcohol_v225_intake_status()','EXECUTE') then raise exception 'EXCESS_GRANT'; end if;
end$$;
set local role authenticated;
select set_config('fixture.uid','00000000-0000-0000-0000-000000000002',true);
-- Pure synthetic QA fixture; not a report. All rows rolled back.
do $$
declare p jsonb:='[{"subject_code":"FIXTURE","measured_at":"2020-01-01T08:00:00+07:00","value":0,"unit":"FIXTURE"}]';
 r jsonb; r2 jsonb;
begin
 r:=public.manager_alcohol_v225_submit_intake('10000000-0000-0000-0000-000000000001','2020-01-01','S','TEST ONLY',p);
 r2:=public.manager_alcohol_v225_submit_intake('10000000-0000-0000-0000-000000000001','2020-01-01','S','TEST ONLY',p);
 if r is distinct from r2 or r->>'state'<>'PENDING_VERIFICATION' or r->>'official_enabled'<>'false' then raise exception 'IDEMPOTENCY'; end if;
 begin
  perform public.manager_alcohol_v225_submit_intake('10000000-0000-0000-0000-000000000001','2020-01-01','S','CHANGED TEST',p);
  raise exception 'EXPECTED_CONFLICT';
 exception when raise_exception then if sqlerrm<>'REQUEST_CONFLICT' then raise; end if; end;
 begin
  perform public.manager_alcohol_v225_submit_intake('10000000-0000-0000-0000-000000000002','2020-01-01','S','TEST ONLY',p #- '{0,value}');
  raise exception 'EXPECTED_MISSING_VALUE';
 exception when raise_exception then if sqlerrm<>'INVALID_READING' then raise; end if; end;
 begin
  perform public.manager_alcohol_v225_submit_intake('10000000-0000-0000-0000-000000000002','2020-01-01','S','TEST ONLY','[]');
  raise exception 'EXPECTED_EMPTY';
 exception when raise_exception then if sqlerrm<>'INVALID_INTAKE' then raise; end if; end;
 begin perform public.manager_alcohol_v225_intake_status(); raise exception 'EXPECTED_DENIAL';
 exception when insufficient_privilege then null; end;
end$$;
select set_config('fixture.uid','00000000-0000-0000-0000-000000000003',true);
do $$begin
 begin perform public.manager_alcohol_v225_submit_intake(gen_random_uuid(),'2020-01-01','S','TEST ONLY','[]'); raise exception 'EXPECTED_DENIAL';
 exception when insufficient_privilege then null; end;
end$$;
select set_config('fixture.uid','00000000-0000-0000-0000-000000000004',true);
do $$begin
 begin perform public.manager_alcohol_v225_submit_intake(gen_random_uuid(),'2020-01-01','S','TEST ONLY','[]'); raise exception 'EXPECTED_DENIAL';
 exception when insufficient_privilege then null; end;
end$$;
select set_config('fixture.uid','00000000-0000-0000-0000-000000000001',true);
do $$declare j jsonb;begin
 j:=public.manager_alcohol_v225_intake_status();
 if jsonb_array_length(j->'receipts')<>1 or j->>'official_enabled'<>'false' or j::text like '%FIXTURE%' or j::text like '%TEST ONLY%' then raise exception 'ADMIN_JOURNAL'; end if;
end$$;
select set_config('fixture.jwt','{"is_anonymous":true}',true);
do $$begin
 begin perform public.manager_alcohol_v225_intake_status(); raise exception 'EXPECTED_DENIAL';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
rollback;
select 'PASS isolated electronic intake, missing data, idempotency, mapping, ADMIN journal, no official upload' as result;

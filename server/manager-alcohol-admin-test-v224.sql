-- ADMIN-only historical TEST receipts. Does not authorize official upload.
create or replace function manager_alcohol_private.admin_drive_test_status_v224()
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.ops_members where user_id=auth.uid() and active and unit='ADMIN') then raise exception 'ADMIN only' using errcode='42501'; end if;
 return jsonb_build_object('mode','TEST_ONLY','official_enabled',false,'receipts',
 coalesce((select jsonb_agg(jsonb_build_object('service_date',service_date,'shift',shift,'attempts',attempts,'confirmed_at',confirmed_at,'state',case when confirmed_at is not null then 'VERIFIED' when attempts>=4 and claimed_at<now()-interval '5 minutes' then 'EXHAUSTED' else 'PENDING' end) order by shift) from manager_alcohol_private.drive_test_v224 where service_date=date '2027-01-01'),'[]'::jsonb));
end;$$;
revoke all on function manager_alcohol_private.admin_drive_test_status_v224() from public,anon,authenticated;
grant execute on function manager_alcohol_private.admin_drive_test_status_v224() to authenticated;
grant usage on schema manager_alcohol_private to authenticated;
create or replace function public.manager_alcohol_v224_test_status()
returns jsonb language sql stable security invoker set search_path='' as $$select manager_alcohol_private.admin_drive_test_status_v224()$$;
revoke all on function public.manager_alcohol_v224_test_status() from public,anon,authenticated;
grant execute on function public.manager_alcohol_v224_test_status() to authenticated;

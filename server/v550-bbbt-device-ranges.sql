create table if not exists ops_internal.ereport_bbbt_device_ranges (
 device_id uuid primary key,
 block_no integer not null unique check (block_no between 1 and 99),
 allocated_by uuid not null,
 allocated_at timestamptz not null default now()
);
alter table ops_internal.ereport_bbbt_device_ranges enable row level security;
revoke all on table ops_internal.ereport_bbbt_device_ranges from public, anon, authenticated;
create or replace function ops_internal.ereport_allocate_bbbt_range(p_device uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := auth.uid(); b integer; a uuid;
begin
 if u is null or not ops_internal.has_report(array['ereport']) then raise exception 'Không có quyền EREPORT'; end if;
 if p_device is null then raise exception 'Mã thiết bị không hợp lệ'; end if;
 lock table ops_internal.ereport_bbbt_device_ranges in share row exclusive mode;
 select block_no,allocated_by into b,a from ops_internal.ereport_bbbt_device_ranges where device_id=p_device;
 if found then
   if a<>u then raise exception 'Yêu cầu cấp dải không thuộc tài khoản này'; end if;
 else
   select coalesce(max(block_no),0)+1 into b from ops_internal.ereport_bbbt_device_ranges;
   if b>99 then raise exception 'Đã hết dải SERI 6 chữ số. Liên hệ AD.'; end if;
   insert into ops_internal.ereport_bbbt_device_ranges(device_id,block_no,allocated_by) values(p_device,b,u);
 end if;
 return jsonb_build_object('device_id',p_device,'block_no',b);
end $$;
revoke all on function ops_internal.ereport_allocate_bbbt_range(uuid) from public,anon,authenticated;
grant execute on function ops_internal.ereport_allocate_bbbt_range(uuid) to authenticated;
create or replace function public.manager_ereport_allocate_bbbt_range(p_device uuid)
returns jsonb language sql security invoker set search_path = '' as $$
 select ops_internal.ereport_allocate_bbbt_range(p_device)
$$;
revoke all on function public.manager_ereport_allocate_bbbt_range(uuid) from public,anon,authenticated;
grant execute on function public.manager_ereport_allocate_bbbt_range(uuid) to authenticated;

begin;
alter table public.manager_radio_events
 add column if not exists returned_for_id uuid references auth.users(id),
 add column if not exists returned_for_name text;

create or replace function ops_internal.radio_return_on_behalf(
 p_request uuid,p_code text,p_holder uuid,p_held_at timestamptz,p_photo text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 manager_name text;
 holder_name text;
 device public.manager_radio_devices%rowtype;
 previous public.manager_radio_events%rowtype;
 signed timestamptz;
begin
 if u is null or not ops_internal.radio_can_manage() then
  raise exception 'Cần quyền Quản lý bộ đàm';
 end if;
 if p_request is null or p_holder is null or p_holder=u or p_held_at is null then
  raise exception 'Thông tin trả thay không hợp lệ';
 end if;
 if p_photo is null or length(p_photo) not between 100 and 700000 or p_photo not like 'data:image/jpeg;base64,%' then
  raise exception 'Thiếu ảnh hợp lệ';
 end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into previous from public.manager_radio_events where request_id=p_request;
 if found then
  if previous.actor_id<>u or previous.code<>p_code or previous.action<>'RETURN'
      or previous.returned_for_id is distinct from p_holder then
   raise exception 'Mã giao dịch đã sử dụng';
  end if;
  return jsonb_build_object('ok',true,'signed_at',previous.signed_at,'duplicate',true);
 end if;
 if not exists(select 1 from public.manager_radio_config where id=1 and enabled) then
  raise exception 'Kho ký nhận chưa hoạt động';
 end if;
 select * into device from public.manager_radio_devices where code=p_code for update;
 if not found or device.holder_id is distinct from p_holder or device.held_at is distinct from p_held_at then
  raise exception 'Lượt giữ bộ đàm đã thay đổi. Làm mới danh sách.';
 end if;
 select coalesce(nullif(display_name,''),u::text) into manager_name
  from public.ops_members where user_id=u and active;
 if not found then raise exception 'Tài khoản không hoạt động'; end if;
 select nullif(display_name,'') into holder_name from public.ops_members where user_id=p_holder;
 holder_name:=coalesce(holder_name,p_holder::text);
 signed:=clock_timestamp();
 update public.manager_radio_devices set holder_id=null,holder_shift=null,held_at=null where code=p_code;
 insert into public.manager_radio_events
  (request_id,actor_id,actor_name,action,code,shift,signed_at,photo,note,returned_for_id,returned_for_name)
 values (p_request,u,manager_name,'RETURN',p_code,device.holder_shift,signed,p_photo,
  'Trả thay vì người nhận quên trả',p_holder,holder_name);
 return jsonb_build_object('ok',true,'signed_at',signed);
end $$;

create or replace function public.manager_radio_return_on_behalf(
 p_request uuid,p_code text,p_holder uuid,p_held_at timestamptz,p_photo text
) returns jsonb language sql security invoker set search_path='' as $$
 select ops_internal.radio_return_on_behalf(p_request,p_code,p_holder,p_held_at,p_photo)
$$;

revoke all on function ops_internal.radio_return_on_behalf(uuid,text,uuid,timestamptz,text),
 public.manager_radio_return_on_behalf(uuid,text,uuid,timestamptz,text) from public,anon;
grant execute on function ops_internal.radio_return_on_behalf(uuid,text,uuid,timestamptz,text),
 public.manager_radio_return_on_behalf(uuid,text,uuid,timestamptz,text) to authenticated;
commit;

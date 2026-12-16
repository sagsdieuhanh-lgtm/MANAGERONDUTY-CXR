-- Existing installs: allow explicit NULL signature while retaining historical evidence.
alter table public.manager_radio_events alter column signature drop not null;
begin;
create or replace function ops_internal.radio_can_sign()
returns boolean language sql stable security definer set search_path='' as $$
 select ops_internal.has_report(array['ereport']::text[])
$$;
revoke all on function ops_internal.radio_can_sign() from public,anon;
grant execute on function ops_internal.radio_can_sign() to authenticated;
create or replace function public.manager_radio_can_sign()
returns boolean language sql stable security invoker set search_path='' as $$
 select ops_internal.radio_can_sign()
$$;
revoke all on function public.manager_radio_can_sign() from public,anon,authenticated;
grant execute on function public.manager_radio_can_sign() to authenticated;

create or replace function ops_internal.radio_can_manage()
returns boolean language sql stable security definer set search_path='' as $$
 select exists(
  select 1 from public.ops_members m
  where m.user_id=auth.uid() and m.active
    and (m.unit='ADMIN' or exists(select 1 from public.manager_radio_managers r where r.user_id=m.user_id))
 )
$$;
revoke all on function ops_internal.radio_can_manage() from public,anon;
grant execute on function ops_internal.radio_can_manage() to authenticated;

create or replace function ops_internal.radio_permission_list()
returns table(user_id uuid,display_name text,unit text,granted boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if ops_internal.my_unit() is distinct from 'ADMIN' then raise exception 'Chỉ ADMIN được phân quyền'; end if;
 return query
 select m.user_id,coalesce(nullif(m.display_name,''),m.user_id::text),m.unit,
        (m.unit='ADMIN' or r.user_id is not null)
 from public.ops_members m
 left join public.manager_radio_managers r on r.user_id=m.user_id
 order by m.display_name,m.user_id;
end $$;

create or replace function ops_internal.radio_permission_set(p_user uuid,p_granted boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n integer; target_active boolean; target_unit text;
begin
 if ops_internal.my_unit() is distinct from 'ADMIN' then raise exception 'Chỉ ADMIN được phân quyền'; end if;
 if p_granted is null then raise exception 'Trạng thái quyền không hợp lệ'; end if;
 select active,unit into target_active,target_unit from public.ops_members where user_id=p_user;
 if not found or target_unit='ADMIN' then raise exception 'Tài khoản không hợp lệ hoặc là ADMIN mặc định'; end if;
 if p_granted and target_active is distinct from true then raise exception 'Chỉ cấp quyền cho tài khoản Manager đang hoạt động'; end if;
 if p_granted then
  insert into public.manager_radio_managers(user_id,granted_by) values(p_user,u) on conflict(user_id) do nothing;
 else
  delete from public.manager_radio_managers where user_id=p_user;
 end if;
 get diagnostics n=row_count;
 if n>0 then insert into public.manager_radio_permission_events(target_id,actor_id,granted) values(p_user,u,p_granted); end if;
 return n>0;
end $$;

create or replace function ops_internal.manager_radio_sign(
 p_request uuid,p_action text,p_code text,p_shift text,p_photo text,p_signature text,
 p_new_code text,p_new_photo text,p_note text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype;
 n public.manager_radio_devices%rowtype; sh text; stamp timestamptz;
 prev public.manager_radio_events%rowtype;
begin
 if u is null or not ops_internal.radio_can_sign() then raise exception 'Tài khoản chưa được cấp quyền EREPORT để ký nhận bộ đàm'; end if;
 select coalesce(nullif(display_name,''),u::text) into nm
 from public.ops_members where user_id=u and active;
 if not found then raise exception 'Tài khoản không hoạt động'; end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,0));
 select * into prev from public.manager_radio_events where request_id=p_request;
 if found then
  if prev.actor_id<>u or prev.action<>p_action or prev.code<>p_code or prev.new_code is distinct from p_new_code then raise exception 'Mã giao dịch đã sử dụng'; end if;
  return jsonb_build_object('ok',true,'signed_at',prev.signed_at,'duplicate',true);
 end if;
 if not exists(select 1 from public.manager_radio_config where id=1 and enabled) then raise exception 'Chưa đối soát bộ đàm và chuyển kho ký nhận'; end if;
 if p_action is null or p_action not in ('ISSUE','RETURN','SWAP') or p_request is null then raise exception 'Thao tác không hợp lệ'; end if;
 if p_photo is null or length(p_photo)>700000 or length(p_photo)<100 or p_photo not like 'data:image/jpeg;base64,%' then raise exception 'Thiếu ảnh hợp lệ'; end if;
 if p_signature is not null and (length(p_signature)>250000 or length(p_signature)<100 or p_signature not like 'data:image/png;base64,%') then raise exception 'Chữ ký cũ không hợp lệ'; end if;
 if p_action='SWAP' and (p_new_code is null or p_new_code=p_code or p_new_photo is null or length(p_new_photo)>700000 or length(p_new_photo)<100 or p_new_photo not like 'data:image/jpeg;base64,%') then raise exception 'Cần máy mới và ảnh máy mới'; end if;
 if p_action<>'SWAP' and (p_new_code is not null or p_new_photo is not null) then raise exception 'Dữ liệu đổi máy không hợp lệ'; end if;
 perform 1 from public.manager_radio_devices where code in (p_code,p_new_code) order by code for update;
 select * into d from public.manager_radio_devices where code=p_code;
 if not found or not d.available then raise exception 'Máy không sẵn sàng'; end if;
 stamp:=clock_timestamp();
 if p_action='ISSUE' then
  if p_shift is null or p_shift not in ('AM','PM') then raise exception 'Chọn ca trước khi ký'; end if;
  if d.holder_id is not null or exists(select 1 from public.manager_radio_devices where holder_id=u) then raise exception 'Máy đã có người giữ hoặc bạn đang giữ máy'; end if;
  sh:=p_shift;
  update public.manager_radio_devices set holder_id=u,holder_shift=sh,held_at=stamp where code=p_code;
 else
  if d.holder_id is distinct from u then raise exception 'Chỉ người đang giữ được ký trả/đổi'; end if;
  sh:=d.holder_shift;
  if p_action='SWAP' then
   select * into n from public.manager_radio_devices where code=p_new_code;
   if not found or not n.available or n.holder_id is not null then raise exception 'Máy mới không còn trống'; end if;
  end if;
  update public.manager_radio_devices set holder_id=null,holder_shift=null,held_at=null where code=p_code;
  if p_action='SWAP' then update public.manager_radio_devices set holder_id=u,holder_shift=sh,held_at=stamp where code=p_new_code; end if;
 end if;
 insert into public.manager_radio_events(request_id,actor_id,actor_name,action,code,new_code,shift,signed_at,photo,signature,new_photo,note)
 values(p_request,u,nm,p_action,p_code,p_new_code,sh,stamp,p_photo,p_signature,p_new_photo,left(coalesce(p_note,''),500));
 return jsonb_build_object('ok',true,'signed_at',stamp);
end $$;

create or replace function ops_internal.radio_incident_report(p_code text,p_description text)
returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype; rid uuid;
begin
 select coalesce(nullif(display_name,''),u::text) into nm
 from public.ops_members where user_id=u and active;
 if not found or not (ops_internal.radio_can_sign() or ops_internal.radio_can_manage()) then
  raise exception 'Tài khoản không có quyền báo lỗi bộ đàm';
 end if;
 if nullif(btrim(p_description),'') is null or char_length(p_description)>500 then raise exception 'Nhập nội dung lỗi'; end if;
 select * into d from public.manager_radio_devices where code=p_code;
 if not found or (not ops_internal.radio_can_manage() and not (d.available and (d.holder_id is null or d.holder_id=u))) then
  raise exception 'Không có quyền báo lỗi máy này';
 end if;
 insert into public.manager_radio_incidents(code,actor_id,actor_name,description)
 values(p_code,u,nm,btrim(p_description)) returning id into rid;
 return rid;
end $$;

drop policy if exists radio_config_read on public.manager_radio_config;
create policy radio_config_read on public.manager_radio_config for select to authenticated
 using ((select ops_internal.radio_can_sign()) or (select ops_internal.radio_can_manage()));
drop policy if exists radio_devices_read on public.manager_radio_devices;
create policy radio_devices_read on public.manager_radio_devices for select to authenticated
 using ((select ops_internal.radio_can_manage()) or
        ((select ops_internal.radio_can_sign()) and ((available and holder_id is null) or holder_id=(select auth.uid()))));
drop policy if exists radio_events_read on public.manager_radio_events;
create policy radio_events_read on public.manager_radio_events for select to authenticated
 using ((select ops_internal.radio_can_manage()) or
        ((select ops_internal.radio_can_sign()) and actor_id=(select auth.uid())));
drop policy if exists radio_incidents_read on public.manager_radio_incidents;
create policy radio_incidents_read on public.manager_radio_incidents for select to authenticated
 using ((select ops_internal.radio_can_manage()) or
        ((select ops_internal.radio_can_sign()) and actor_id=(select auth.uid())));

revoke all on function ops_internal.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function ops_internal.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) to authenticated;
revoke all on function ops_internal.radio_permission_list(),public.manager_radio_permission_list(),
 ops_internal.radio_permission_set(uuid,boolean),public.manager_radio_permission_set(uuid,boolean),
 ops_internal.radio_incident_report(text,text),public.manager_radio_incident_report(text,text),
 ops_internal.radio_can_manage(),ops_internal.radio_can_sign(),public.manager_radio_can_manage(),
 public.manager_radio_can_sign() from public,anon,authenticated;
grant execute on function ops_internal.radio_permission_list(),public.manager_radio_permission_list(),
 ops_internal.radio_permission_set(uuid,boolean),public.manager_radio_permission_set(uuid,boolean),
 ops_internal.radio_incident_report(text,text),public.manager_radio_incident_report(text,text),
 ops_internal.radio_can_manage(),ops_internal.radio_can_sign(),public.manager_radio_can_manage(),
 public.manager_radio_can_sign() to authenticated;
commit;
begin;
create table public.manager_radio_config (id integer primary key check(id=1), enabled boolean not null default false);
insert into public.manager_radio_config(id,enabled) values(1,false);
create table public.manager_radio_devices (
 code text primary key check(code ~ '^[A-Z0-9]{2,16}$'),
 available boolean not null default false,
 holder_id uuid references auth.users(id),
 holder_shift text check(holder_shift in ('AM','PM')),
 held_at timestamptz,
 check((holder_id is null and holder_shift is null and held_at is null) or (holder_id is not null and holder_shift is not null and held_at is not null and available))
);
create unique index manager_radio_one_held on public.manager_radio_devices(holder_id) where holder_id is not null;
create table public.manager_radio_events (
 request_id uuid primary key,
 actor_id uuid not null references auth.users(id),
 actor_name text not null,
 action text not null check(action in ('ISSUE','RETURN','SWAP')),
 code text not null references public.manager_radio_devices(code),
 new_code text references public.manager_radio_devices(code),
 shift text not null check(shift in ('AM','PM')),
 signed_at timestamptz not null default clock_timestamp(),
 photo text not null,
 signature text,
 new_photo text,
 note text not null default ''
);
alter table public.manager_radio_config enable row level security;
alter table public.manager_radio_devices enable row level security;
alter table public.manager_radio_events enable row level security;
revoke all on public.manager_radio_config,public.manager_radio_devices,public.manager_radio_events from public,anon,authenticated;
grant select on public.manager_radio_config,public.manager_radio_devices,public.manager_radio_events to authenticated;
create policy radio_config_read on public.manager_radio_config for select to authenticated using ((select ops_internal.my_unit()) in ('ADMIN','DH','KHO','KTS','PVHK'));
create policy radio_devices_read on public.manager_radio_devices for select to authenticated using ((select ops_internal.my_unit()) in ('ADMIN','DH','KHO','KTS','PVHK') and (available and holder_id is null or holder_id=(select auth.uid())));
create policy radio_events_read on public.manager_radio_events for select to authenticated using ((select ops_internal.my_unit()) in ('ADMIN','DH','KHO','KTS','PVHK') and actor_id=(select auth.uid()));
create function ops_internal.manager_radio_sign(p_request uuid,p_action text,p_code text,p_shift text,p_photo text,p_signature text,p_new_code text,p_new_photo text,p_note text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype; n public.manager_radio_devices%rowtype; sh text; stamp timestamptz; prev public.manager_radio_events%rowtype;
begin
 if u is null then raise exception 'Chưa đăng nhập'; end if;
 select coalesce(nullif(display_name,''),u::text) into nm from public.ops_members where user_id=u and active and unit in ('ADMIN','DH','KHO','KTS','PVHK');
 if not found then raise exception 'Không có quyền ký nhận'; end if;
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
revoke all on function ops_internal.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function ops_internal.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) to authenticated;
create function public.manager_radio_sign(p_request uuid,p_action text,p_code text,p_shift text,p_photo text,p_signature text,p_new_code text default null,p_new_photo text default null,p_note text default '')
returns jsonb language sql security invoker set search_path='' as $$ select ops_internal.manager_radio_sign(p_request,p_action,p_code,p_shift,p_photo,p_signature,p_new_code,p_new_photo,p_note) $$;
revoke all on function public.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.manager_radio_sign(uuid,text,text,text,text,text,text,text,text) to authenticated;
commit;
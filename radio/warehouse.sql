begin;
-- Fixed inventory; no claim of physical availability until administrator reconciles.
insert into public.manager_radio_devices(code,available)
select 'DH'||lpad(i::text,2,'0'),false from generate_series(1,15) i
union all select 'TBDH01',false union all select 'TBDH02',false
on conflict(code) do nothing;
create policy radio_devices_admin_inventory on public.manager_radio_devices for select to authenticated using ((select ops_internal.my_unit())='ADMIN');
create table public.manager_radio_stock_events(
 id uuid primary key default gen_random_uuid(),
 code text not null references public.manager_radio_devices(code),
 actor_id uuid not null references auth.users(id),
 actor_name text not null,
 action text not null check(action in ('STORE','DEPLOY')),
 note text not null check(char_length(note) between 1 and 500),
 changed_at timestamptz not null default clock_timestamp()
);
alter table public.manager_radio_stock_events enable row level security;
revoke all on public.manager_radio_stock_events from public,anon,authenticated;
grant select on public.manager_radio_stock_events to authenticated;
create policy radio_stock_admin_read on public.manager_radio_stock_events for select to authenticated using ((select ops_internal.my_unit())='ADMIN');
create index manager_radio_stock_recent on public.manager_radio_stock_events(changed_at desc);
create or replace function ops_internal.manager_radio_activate(p_codes text[],p_confirm boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare ct integer; u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from public.ops_members where user_id=u and active and unit='ADMIN') then raise exception 'Chỉ ADMIN được đối soát'; end if;
 if p_confirm is distinct from true then raise exception 'Cần xác nhận bàn giao thực tế'; end if;
 perform 1 from public.manager_radio_config where id=1 and not enabled for update;
 if not found then raise exception 'Đã đối soát; không khởi tạo lại'; end if;
 select count(*) into ct from public.manager_radio_devices;
 if ct<>17 or cardinality(p_codes) is distinct from ct or exists(select 1 from public.manager_radio_devices where not (code=any(p_codes)) or available or holder_id is not null) or exists(select 1 from unnest(p_codes) c where c is null) then raise exception 'Phải đối soát đủ 17 máy trong danh mục'; end if;
 update public.manager_radio_config set enabled=true where id=1;
 return ct;
end $$;
create function ops_internal.manager_radio_stock(p_code text,p_action text,p_note text)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype; desired boolean;
begin
 if u is null then raise exception 'Chưa đăng nhập'; end if;
 select coalesce(nullif(display_name,''),u::text) into nm from public.ops_members where user_id=u and active and unit='ADMIN';
 if not found then raise exception 'Chỉ ADMIN được quản lý kho'; end if;
 if not exists(select 1 from public.manager_radio_config where id=1 and enabled) then raise exception 'Chưa đối soát danh mục'; end if;
 if p_action is null or p_action not in ('STORE','DEPLOY') or nullif(btrim(p_note),'') is null or char_length(p_note)>500 then raise exception 'Thao tác hoặc ghi chú không hợp lệ'; end if;
 select * into d from public.manager_radio_devices where code=p_code for update;
 if not found then raise exception 'Không có mã máy'; end if;
 if d.holder_id is not null then raise exception 'Máy đang có người giữ; phải ký trả trước'; end if;
 desired:=p_action='DEPLOY';
 if d.available=desired then return false; end if;
 update public.manager_radio_devices set available=desired where code=p_code;
 insert into public.manager_radio_stock_events(code,actor_id,actor_name,action,note) values(p_code,u,nm,p_action,btrim(p_note));
 return true;
end $$;
revoke all on function ops_internal.manager_radio_stock(text,text,text) from public,anon,authenticated;
grant execute on function ops_internal.manager_radio_stock(text,text,text) to authenticated;
create function public.manager_radio_stock(p_code text,p_action text,p_note text)
returns boolean language sql security invoker set search_path='' as $$select ops_internal.manager_radio_stock(p_code,p_action,p_note)$$;
revoke all on function public.manager_radio_stock(text,text,text) from public,anon,authenticated;
grant execute on function public.manager_radio_stock(text,text,text) to authenticated;
commit;
begin;
create table public.manager_radio_managers(
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_by uuid not null references auth.users(id),
 granted_at timestamptz not null default clock_timestamp()
);
alter table public.manager_radio_managers enable row level security;
revoke all on public.manager_radio_managers from public,anon,authenticated;
grant select on public.manager_radio_managers to authenticated;
create policy radio_manager_own_read on public.manager_radio_managers for select to authenticated using(user_id=(select auth.uid()) or (select ops_internal.my_unit())='ADMIN');
create function ops_internal.radio_can_manage() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ops_members m where m.user_id=auth.uid() and m.active and (m.unit='ADMIN' or (m.unit in ('DH','KHO','KTS','PVHK') and exists(select 1 from public.manager_radio_managers r where r.user_id=m.user_id))))
$$;
revoke all on function ops_internal.radio_can_manage() from public,anon,authenticated;
grant execute on function ops_internal.radio_can_manage() to authenticated;
create function public.manager_radio_can_manage() returns boolean language sql stable security invoker set search_path='' as $$select ops_internal.radio_can_manage()$$;
revoke all on function public.manager_radio_can_manage() from public,anon,authenticated;
grant execute on function public.manager_radio_can_manage() to authenticated;
create policy radio_devices_manager_read on public.manager_radio_devices for select to authenticated using ((select ops_internal.radio_can_manage()));
create policy radio_events_manager_read on public.manager_radio_events for select to authenticated using ((select ops_internal.radio_can_manage()));
create policy radio_stock_manager_read on public.manager_radio_stock_events for select to authenticated using ((select ops_internal.radio_can_manage()));
create table public.manager_radio_permission_events(
 id uuid primary key default gen_random_uuid(),
 target_id uuid not null references auth.users(id),
 actor_id uuid not null references auth.users(id),
 granted boolean not null,
 changed_at timestamptz not null default clock_timestamp()
);
alter table public.manager_radio_permission_events enable row level security;
revoke all on public.manager_radio_permission_events from public,anon,authenticated;
grant select on public.manager_radio_permission_events to authenticated;
create policy radio_permission_audit_admin on public.manager_radio_permission_events for select to authenticated using ((select ops_internal.my_unit())='ADMIN');
create function ops_internal.radio_permission_list() returns table(user_id uuid,display_name text,unit text,granted boolean) language plpgsql stable security definer set search_path='' as $$
begin
 if ops_internal.my_unit() is distinct from 'ADMIN' then raise exception 'Chỉ ADMIN được phân quyền'; end if;
 return query select m.user_id,coalesce(nullif(m.display_name,''),m.user_id::text),m.unit,(m.unit='ADMIN' or r.user_id is not null) from public.ops_members m left join public.manager_radio_managers r on r.user_id=m.user_id where m.active and m.unit in ('ADMIN','DH','KHO','KTS','PVHK') order by m.display_name,m.user_id;
end $$;
create function public.manager_radio_permission_list() returns table(user_id uuid,display_name text,unit text,granted boolean) language sql stable security invoker set search_path='' as $$select * from ops_internal.radio_permission_list()$$;
create function ops_internal.radio_permission_set(p_user uuid,p_granted boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); n integer;
begin
 if ops_internal.my_unit() is distinct from 'ADMIN' then raise exception 'Chỉ ADMIN được phân quyền'; end if;
 if p_granted is null or not exists(select 1 from public.ops_members where user_id=p_user and active and unit in ('DH','KHO','KTS','PVHK')) then raise exception 'Chọn tài khoản nhân viên đang hoạt động; ADMIN có quyền mặc định'; end if;
 if p_granted then insert into public.manager_radio_managers(user_id,granted_by) values(p_user,u) on conflict(user_id) do nothing;
 else delete from public.manager_radio_managers where user_id=p_user; end if;
 get diagnostics n=row_count;
 if n>0 then insert into public.manager_radio_permission_events(target_id,actor_id,granted) values(p_user,u,p_granted); end if;
 return n>0;
end $$;
create function public.manager_radio_permission_set(p_user uuid,p_granted boolean) returns boolean language sql security invoker set search_path='' as $$select ops_internal.radio_permission_set(p_user,p_granted)$$;
create or replace function ops_internal.manager_radio_stock(p_code text,p_action text,p_note text)
returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype; desired boolean;
begin
 if not ops_internal.radio_can_manage() then raise exception 'Chưa được cấp quyền quản lý bộ đàm'; end if;
 select coalesce(nullif(display_name,''),u::text) into nm from public.ops_members where user_id=u and active;
 if not found then raise exception 'Tài khoản không hoạt động'; end if;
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
create function ops_internal.radio_holders() returns table(code text,holder_name text) language plpgsql stable security definer set search_path='' as $$
begin
 if not ops_internal.radio_can_manage() then raise exception 'Chưa được cấp quyền quản lý bộ đàm'; end if;
 return query select d.code,coalesce(nullif(m.display_name,''),d.holder_id::text) from public.manager_radio_devices d left join public.ops_members m on m.user_id=d.holder_id where d.holder_id is not null;
end $$;
create function public.manager_radio_holders() returns table(code text,holder_name text) language sql stable security invoker set search_path='' as $$select * from ops_internal.radio_holders()$$;
create table public.manager_radio_incidents(
 id uuid primary key default gen_random_uuid(),
 code text not null references public.manager_radio_devices(code),
 actor_id uuid not null references auth.users(id),
 actor_name text not null,
 description text not null check(char_length(description) between 1 and 500),
 reported_at timestamptz not null default clock_timestamp(),
 resolved_by uuid references auth.users(id),
 resolved_name text,
 resolution text check(char_length(resolution) between 1 and 500),
 resolved_at timestamptz,
 check((resolved_at is null and resolved_by is null and resolved_name is null and resolution is null) or (resolved_at is not null and resolved_by is not null and resolved_name is not null and resolution is not null))
);
alter table public.manager_radio_incidents enable row level security;
revoke all on public.manager_radio_incidents from public,anon,authenticated;
grant select on public.manager_radio_incidents to authenticated;
create policy radio_incidents_read on public.manager_radio_incidents for select to authenticated using ((select ops_internal.radio_can_manage()) or ((select ops_internal.my_unit()) in ('DH','KHO','KTS','PVHK') and actor_id=(select auth.uid())));
create index radio_incident_open on public.manager_radio_incidents(code,reported_at desc) where resolved_at is null;
create function ops_internal.radio_incident_report(p_code text,p_description text) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; d public.manager_radio_devices%rowtype; rid uuid;
begin
 select coalesce(nullif(display_name,''),u::text) into nm from public.ops_members where user_id=u and active and unit in ('ADMIN','DH','KHO','KTS','PVHK');
 if not found then raise exception 'Tài khoản không có quyền báo lỗi'; end if;
 if nullif(btrim(p_description),'') is null or char_length(p_description)>500 then raise exception 'Nhập nội dung lỗi'; end if;
 select * into d from public.manager_radio_devices where code=p_code;
 if not found or (not ops_internal.radio_can_manage() and not (d.available and (d.holder_id is null or d.holder_id=u))) then raise exception 'Không có quyền báo lỗi máy này'; end if;
 insert into public.manager_radio_incidents(code,actor_id,actor_name,description) values(p_code,u,nm,btrim(p_description)) returning id into rid;
 return rid;
end $$;
create function public.manager_radio_incident_report(p_code text,p_description text) returns uuid language sql security invoker set search_path='' as $$select ops_internal.radio_incident_report(p_code,p_description)$$;
create function ops_internal.radio_incident_resolve(p_id uuid,p_resolution text) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); nm text; n integer;
begin
 if not ops_internal.radio_can_manage() then raise exception 'Chưa được cấp quyền quản lý bộ đàm'; end if;
 if nullif(btrim(p_resolution),'') is null or char_length(p_resolution)>500 then raise exception 'Nhập kết quả xử lý'; end if;
 select coalesce(nullif(display_name,''),u::text) into nm from public.ops_members where user_id=u and active;
 update public.manager_radio_incidents set resolved_by=u,resolved_name=nm,resolution=btrim(p_resolution),resolved_at=clock_timestamp() where id=p_id and resolved_at is null;
 get diagnostics n=row_count; return n>0;
end $$;
create function public.manager_radio_incident_resolve(p_id uuid,p_resolution text) returns boolean language sql security invoker set search_path='' as $$select ops_internal.radio_incident_resolve(p_id,p_resolution)$$;
create index radio_events_report_date on public.manager_radio_events(shift,signed_at desc);
create index radio_events_code_date on public.manager_radio_events(code,signed_at desc);
create index radio_events_new_code_date on public.manager_radio_events(new_code,signed_at desc);
-- Public wrappers invoke checked functions in the non-exposed schema.
revoke all on function ops_internal.radio_permission_list(),public.manager_radio_permission_list(),ops_internal.radio_permission_set(uuid,boolean),public.manager_radio_permission_set(uuid,boolean),ops_internal.radio_holders(),public.manager_radio_holders(),ops_internal.radio_incident_report(text,text),public.manager_radio_incident_report(text,text),ops_internal.radio_incident_resolve(uuid,text),public.manager_radio_incident_resolve(uuid,text) from public,anon,authenticated;
grant execute on function ops_internal.radio_permission_list(),public.manager_radio_permission_list(),ops_internal.radio_permission_set(uuid,boolean),public.manager_radio_permission_set(uuid,boolean),ops_internal.radio_holders(),public.manager_radio_holders(),ops_internal.radio_incident_report(text,text),public.manager_radio_incident_report(text,text),ops_internal.radio_incident_resolve(uuid,text),public.manager_radio_incident_resolve(uuid,text) to authenticated;
commit;
begin;
create function ops_internal.manager_radio_activate(p_codes text[],p_confirm boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare ct integer; u uuid:=auth.uid();
begin
 if u is null or not exists(select 1 from public.ops_members where user_id=u and active and unit='ADMIN') then raise exception 'Chỉ ADMIN được đối soát và mở ký nhận'; end if;
 if p_confirm is distinct from true then raise exception 'Cần xác nhận bàn giao thực tế'; end if;
 perform 1 from public.manager_radio_config where id=1 and not enabled for update;
 if not found then raise exception 'Đã mở ký nhận; không được khởi tạo lại'; end if;
 if exists(select 1 from public.manager_radio_devices) then raise exception 'Đã có danh mục, cần đối soát riêng'; end if;
 ct:=cardinality(p_codes);
 if ct is null or ct<1 or ct>100 or exists(select 1 from unnest(p_codes) c where c is null or c !~ '^[A-Z0-9]{2,16}$') or (select count(distinct c) from unnest(p_codes) c)<>ct then raise exception 'Danh sách mã máy không hợp lệ hoặc trùng'; end if;
 insert into public.manager_radio_devices(code,available) select c,true from unnest(p_codes) c;
 update public.manager_radio_config set enabled=true where id=1;
 return ct;
end $$;
revoke all on function ops_internal.manager_radio_activate(text[],boolean) from public,anon,authenticated;
grant execute on function ops_internal.manager_radio_activate(text[],boolean) to authenticated;
create function public.manager_radio_activate(p_codes text[],p_confirm boolean)
returns integer language sql security invoker set search_path='' as $$ select ops_internal.manager_radio_activate(p_codes,p_confirm) $$;
revoke all on function public.manager_radio_activate(text[],boolean) from public,anon,authenticated;
grant execute on function public.manager_radio_activate(text[],boolean) to authenticated;
commit;
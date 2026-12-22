create or replace function ops_internal.radio_pending_devices()
returns table(code text,held_at timestamptz)
language sql stable security definer set search_path='' as $$
 select d.code,d.held_at from public.manager_radio_devices d
 where auth.uid() is not null and ops_internal.radio_can_sign() and d.available and d.holder_id is not null order by d.code
$$;
create or replace function public.manager_radio_pending_devices()
returns table(code text,held_at timestamptz)
language sql stable security invoker set search_path='' as $$ select * from ops_internal.radio_pending_devices() $$;
revoke all on function ops_internal.radio_pending_devices(),public.manager_radio_pending_devices() from public,anon,authenticated;
grant execute on function ops_internal.radio_pending_devices(),public.manager_radio_pending_devices() to authenticated;
drop index public.manager_radio_one_held;
create index manager_radio_held_by on public.manager_radio_devices(holder_id) where holder_id is not null;
CREATE OR REPLACE FUNCTION ops_internal.manager_radio_sign(p_request uuid, p_action text, p_code text, p_shift text, p_photo text, p_signature text, p_new_code text, p_new_photo text, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
  if left(p_note,5)='@R29|' then
   if nullif(split_part(p_note,'|',2),'')::timestamptz is distinct from d.held_at
   then raise exception 'Lượt giữ đã thay đổi. Hãy tải lại danh sách.'; end if;
   p_note := regexp_replace(p_note,'^@R29[|][^|]*[|]','');
   if d.holder_id is not null then p_note:='Nhận tiếp khi chưa ký trả. '||p_note; end if;
  elsif d.holder_id is not null then raise exception 'Cần xác nhận nhận tiếp trên phiên bản mới'; end if;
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
end $function$
;
create or replace view public.manager_radio_ledger with (security_invoker=true) as
with movement as (
 select e.request_id,e.signed_at,e.actor_id,e.actor_name,e.shift,e.returned_for_id,
   m.device,m.received,m.swap_in
 from public.manager_radio_events e
 cross join lateral (values (e.code,e.action='ISSUE',false),(e.new_code,true,true)) m(device,received,swap_in)
 where (not m.swap_in or e.action='SWAP') and (select ops_internal.radio_can_manage())
), pairs as (
 select *,lead(received) over w next_issue,lead(request_id) over w next_id,
 lead(signed_at) over w next_at,lead(actor_name) over w next_name,
 lead(returned_for_id) over w proxy,lead(actor_id) over w next_actor
 from movement window w as (partition by device order by signed_at,request_id)
), dates as (
 select *, (signed_at at time zone 'Asia/Ho_Chi_Minh' - case when shift='PM' then interval '8 hours' else interval '0' end)::date duty_day,
 (not next_issue and coalesce(proxy,next_actor)=actor_id) as signed_back
 from pairs where received
)
select request_id,device,actor_id,actor_name,shift,duty_day,signed_at,swap_in,
 case when signed_back then next_id end return_id,
 case when signed_back then next_at end returned_at,
 case when signed_back then next_name end returned_by,
 case when next_issue then next_at end replaced_at,
 case when next_issue then next_name end replaced_by,
 (duty_day + case when shift='AM' then interval '19 hours 1 minute' else interval '32 hours 30 minutes' end) at time zone 'Asia/Ho_Chi_Minh' due_at,
 case when next_issue then 'MISSING' when signed_back and proxy is not null then 'PROXY'
 when signed_back then 'RETURNED' when next_id is not null then 'CHECK' else 'OPEN' end state
from dates;
revoke all on public.manager_radio_ledger from public,anon,authenticated;
grant select on public.manager_radio_ledger to authenticated;
create or replace function ops_internal.radio_roster_keys()
returns table(staff_code text, member_id uuid)
language sql stable security definer set search_path='' as $$
 with aliases as (
 select upper(regexp_replace(split_part(u.email,'@',1),'-cxr$','','i')) as k,u.id
 from auth.users u join public.ops_members m on m.user_id=u.id where m.active
 ), roster_codes as (
 select distinct r->>0 as k from cxr_roster.store s
 cross join lateral jsonb_array_elements(s.roster) g cross join lateral jsonb_array_elements(g->'rows') r
 )
 select a.k,(array_agg(a.id))[1] from aliases a join roster_codes c using(k)
 where auth.uid() is not null and ops_internal.radio_can_manage()
 group by a.k having count(*)=1
$$;
create or replace function public.manager_radio_roster_keys()
returns table(staff_code text,member_id uuid)
language sql stable security invoker set search_path='' as $$ select * from ops_internal.radio_roster_keys() $$;
revoke all on function ops_internal.radio_roster_keys(),public.manager_radio_roster_keys() from public,anon,authenticated;
grant execute on function ops_internal.radio_roster_keys(),public.manager_radio_roster_keys() to authenticated;
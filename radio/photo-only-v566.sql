-- Photo-only radio confirmation. Keep old clients and historical handwritten signatures.
BEGIN;
ALTER TABLE public.manager_radio_events ALTER COLUMN signature DROP NOT NULL;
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
COMMIT;

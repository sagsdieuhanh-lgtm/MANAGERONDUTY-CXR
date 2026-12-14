begin;
create or replace function ops_internal.ereport_handover_action(p_id uuid,p_action text,p_digest text,p_claim uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); h public.manager_ereport_handover%rowtype;
begin
 if u is null or not ops_internal.has_report(array['ereport']) then raise exception 'Không có quyền EREPORT'; end if;
 if p_action='CREATE' then
  insert into public.manager_ereport_handover(id,sender,digest) values(p_id,u,p_digest) on conflict(id) do nothing;
 elsif p_action='CANCEL' and p_digest ~ '^[0-9a-f]{64}
 end if;
 select * into h from public.manager_ereport_handover where id=p_id for update;
 if not found then raise exception 'QR không tồn tại'; end if;
 if p_action='CREATE' and (h.sender<>u or h.digest is distinct from p_digest or h.state<>'UPLOADING') then raise exception 'Mã giao ca đã sử dụng'; end if;
 if p_action='READY' then
  if h.sender<>u or h.state not in ('UPLOADING','READY') or h.expires_at<=now() or not exists(select 1 from storage.objects where bucket_id='ereport-handover' and name=p_id::text||'.json') then raise exception 'Gói chưa sẵn sàng'; end if;
  update public.manager_ereport_handover set state='READY' where id=p_id returning * into h;
 elsif p_action='CLAIM' then
  if h.expires_at<=now() or p_claim is null then raise exception 'QR hết hạn hoặc không hợp lệ'; end if;
  if h.state='READY' then update public.manager_ereport_handover set state='CLAIMED',receiver=u,claim_key=p_claim where id=p_id returning * into h;
  elsif h.state<>'CLAIMED' or h.receiver is distinct from u or h.claim_key is distinct from p_claim then raise exception 'QR đã được nhận hoặc không khả dụng'; end if;
 elsif p_action='RELEASE' then
  if h.state<>'CLAIMED' or h.receiver is distinct from u or h.claim_key is distinct from p_claim then raise exception 'Không thể hủy nhận'; end if;
  update public.manager_ereport_handover set state='READY',receiver=null,claim_key=null where id=p_id returning * into h;
 elsif p_action='RECEIVED' then
  if h.receiver is distinct from u or h.claim_key is distinct from p_claim or h.state not in ('CLAIMED','RECEIVED') or h.digest is distinct from p_digest then raise exception 'Không thể xác nhận nhận ca'; end if;
  if h.state='CLAIMED' then update public.manager_ereport_handover set state='RECEIVED',received_at=now() where id=p_id returning * into h; end if;
 elsif p_action='CANCEL' then
  if h.sender<>u or h.state not in ('UPLOADING','READY','CANCELLED') then raise exception 'Đã có người nhận; không thể hủy'; end if;
  update public.manager_ereport_handover set state='CANCELLED' where id=p_id returning * into h;
 elsif p_action not in ('CREATE','STATUS') then raise exception 'Thao tác không hợp lệ';
 end if;
 if h.sender<>u and h.receiver is distinct from u then raise exception 'Không có quyền xem giao ca'; end if;
 return jsonb_build_object('id',h.id,'sender',h.sender,'state',h.state,'digest',h.digest,'expires_at',h.expires_at,'received_at',h.received_at);
end $$;
 then
  insert into public.manager_ereport_handover(id,sender,digest,state) values(p_id,u,p_digest,'CANCELLED') on conflict(id) do nothing;
 end if;
 select * into h from public.manager_ereport_handover where id=p_id for update;
 if not found then raise exception 'QR không tồn tại'; end if;
 if p_action='READY' then
  if h.sender<>u or h.state<>'UPLOADING' or h.expires_at<=now() or not exists(select 1 from storage.objects where bucket_id='ereport-handover' and name=p_id::text||'.json') then raise exception 'Gói chưa sẵn sàng'; end if;
  update public.manager_ereport_handover set state='READY' where id=p_id returning * into h;
 elsif p_action='CLAIM' then
  if h.expires_at<=now() or p_claim is null then raise exception 'QR hết hạn hoặc không hợp lệ'; end if;
  if h.state='READY' then update public.manager_ereport_handover set state='CLAIMED',receiver=u,claim_key=p_claim where id=p_id returning * into h;
  elsif h.state<>'CLAIMED' or h.receiver is distinct from u or h.claim_key is distinct from p_claim then raise exception 'QR đã được nhận hoặc không khả dụng'; end if;
 elsif p_action='RELEASE' then
  if h.state<>'CLAIMED' or h.receiver is distinct from u or h.claim_key is distinct from p_claim then raise exception 'Không thể hủy nhận'; end if;
  update public.manager_ereport_handover set state='READY',receiver=null,claim_key=null where id=p_id returning * into h;
 elsif p_action='RECEIVED' then
  if h.receiver is distinct from u or h.claim_key is distinct from p_claim or h.state not in ('CLAIMED','RECEIVED') or h.digest is distinct from p_digest then raise exception 'Không thể xác nhận nhận ca'; end if;
  if h.state='CLAIMED' then update public.manager_ereport_handover set state='RECEIVED',received_at=now() where id=p_id returning * into h; end if;
 elsif p_action='CANCEL' then
  if h.sender<>u or h.state not in ('UPLOADING','READY','CANCELLED') then raise exception 'Đã có người nhận; không thể hủy'; end if;
  update public.manager_ereport_handover set state='CANCELLED' where id=p_id returning * into h;
 elsif p_action not in ('CREATE','STATUS') then raise exception 'Thao tác không hợp lệ';
 end if;
 if h.sender<>u and h.receiver is distinct from u then raise exception 'Không có quyền xem giao ca'; end if;
 return jsonb_build_object('id',h.id,'sender',h.sender,'state',h.state,'digest',h.digest,'expires_at',h.expires_at,'received_at',h.received_at);
end $$;
commit;
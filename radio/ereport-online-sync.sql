begin;

create table if not exists ops_internal.ereport_online_sync (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 packet_id uuid not null,
 device_id uuid not null,
 payload text not null check(octet_length(payload)<=16777216),
 expires_at timestamptz not null
);
alter table ops_internal.ereport_online_sync enable row level security;
revoke all on ops_internal.ereport_online_sync from public,anon,authenticated;
create index if not exists ereport_online_sync_expiry on ops_internal.ereport_online_sync(expires_at);

create or replace function ops_internal.ereport_online_sync_action(
 p_action text,p_device uuid,p_packet uuid,p_payload text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 uid uuid:=auth.uid();
 packet ops_internal.ereport_online_sync%rowtype;
 expiry timestamptz;
 details jsonb;
begin
 if uid is null or not ops_internal.has_report(array['ereport']) then
  raise exception 'Không có quyền EREPORT';
 end if;
 if p_device is null then raise exception 'Thiếu mã thiết bị'; end if;
 if p_action='SEND' then
  if p_packet is null or p_payload is null or octet_length(p_payload)>16777216 then
   raise exception 'Gói đồng bộ vượt giới hạn hoặc không hợp lệ';
  end if;
  expiry:=clock_timestamp()+interval '5 minutes';
  insert into ops_internal.ereport_online_sync as pending(owner_id,packet_id,device_id,payload,expires_at)
   values(uid,p_packet,p_device,p_payload,expiry)
  on conflict(owner_id) do update set packet_id=excluded.packet_id,device_id=excluded.device_id,
   payload=excluded.payload,expires_at=excluded.expires_at
   where pending.device_id=p_device or pending.expires_at<=clock_timestamp()
  returning expires_at into expiry;
  if not found then raise exception 'Đang có gói từ thiết bị khác. Hãy nhận gói đó trước.'; end if;
  return jsonb_build_object('expires_at',expiry);
 elsif p_action in ('GET','PEEK') then
  select * into packet from ops_internal.ereport_online_sync
   where owner_id=uid and device_id<>p_device and expires_at>clock_timestamp()
   and (p_packet is null or packet_id=p_packet);
  if not found then return null; end if;
  if p_action='PEEK' then
   begin
    details:=packet.payload::jsonb #> '{records,0}';
   exception when invalid_text_representation or numeric_value_out_of_range then
    details:=null;
   end;
   return jsonb_build_object('id',packet.packet_id,'expires_at',packet.expires_at,
    'day',left(details#>>'{0,2}',10),'flight',left(details#>>'{0,3}',80),
    'form',left(details#>>'{0,4}',32),'arrival',left(details#>>'{1,flight,arrival}',24),
    'departure',left(details#>>'{1,flight,departure}',24));
  end if;
  return jsonb_build_object('id',packet.packet_id,'payload',packet.payload,'expires_at',packet.expires_at);
 elsif p_action='ACK' then
  delete from ops_internal.ereport_online_sync
   where owner_id=uid and packet_id=p_packet and device_id<>p_device;
  return null;
 end if;
 raise exception 'Thao tác đồng bộ không hợp lệ';
end $$;

create or replace function public.manager_ereport_online_sync(
 p_action text,p_device uuid,p_packet uuid default null,p_payload text default null
) returns jsonb language sql security invoker set search_path='' as $$
 select ops_internal.ereport_online_sync_action(p_action,p_device,p_packet,p_payload)
$$;
revoke all on function public.manager_ereport_online_sync(text,uuid,uuid,text),
 ops_internal.ereport_online_sync_action(text,uuid,uuid,text) from public,anon;
grant execute on function public.manager_ereport_online_sync(text,uuid,uuid,text),
 ops_internal.ereport_online_sync_action(text,uuid,uuid,text) to authenticated;

select cron.schedule('manager-ereport-online-sync-cleanup','* * * * *',
 'delete from ops_internal.ereport_online_sync where expires_at<=clock_timestamp()');
commit;

-- AUTO ZALO V1.2.1: only DH/PVHK/KTS confirmations; preserve QA_IT derived transport quantities.
begin;
create or replace function public.ops_zalo_device_v585(p_token text,p_action text,p_hash text default null,p_claim uuid default null,p_state text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare c manager_zalo_private.config%rowtype; d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date+1;
 plans jsonb; quantities jsonb; extra jsonb; payload jsonb; sig text; n integer; delivery manager_zalo_private.delivery%rowtype; remaining integer;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid device' using errcode='42501'; end if;
 select * into c from manager_zalo_private.config where singleton and token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') for update;
 if not found then raise exception 'Device not authorized' using errcode='42501'; end if;
 if not exists(select 1 from public.ops_members m where m.user_id=c.owner_id and m.active and m.unit='ADMIN') then raise exception 'Device owner inactive' using errcode='42501'; end if;
 if p_action='finish' then
  if p_state is null or p_state not in ('SENT','DELIVERY_UNKNOWN') or p_claim is null then raise exception 'Invalid result'; end if;
  update manager_zalo_private.delivery set state=p_state,updated_at=now() where claim_id=p_claim and group_name=c.group_name and state='SENDING';
  if not found then raise exception 'No matching claim'; end if;
  return jsonb_build_object('state',p_state);
 end if;
 if p_action not in ('poll','claim') then raise exception 'Invalid action'; end if;
 if not c.enabled then return jsonb_build_object('state','DISABLED','group',c.group_name); end if;
 select * into delivery from manager_zalo_private.delivery where service_date=d and group_name=c.group_name;
 if found then return jsonb_build_object('state',delivery.state,'group',c.group_name,'date',d); end if;
 select count(distinct unit),coalesce(jsonb_agg(jsonb_build_object('unit',unit,'revision',revision,'confirmed_at',confirmed_at,'updated_at',updated_at) order by unit),'[]'::jsonb)
 into n,plans from public.ops_unit_forecasts where service_date=d and unit in ('DH','PVHK','KTS') and status='CONFIRMED' and confirmed_at is not null;
 if n<>3 then
  update manager_zalo_private.config set observed_date=null,observed_hash=null,stable_since=null where singleton;
  return jsonb_build_object('state','WAITING','count',n,'group',c.group_name,'date',d);
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('service_date',service_date,'unit',unit,'direction',direction,'departure_min',departure_min,'line_no',line_no,'quantity',quantity,'is_custom',is_custom,'note',note,'confirmed_at',confirmed_at) order by direction,departure_min,line_no,unit),'[]'::jsonb) into quantities from public.ops_shift_transport_v2 where service_date=d and unit in ('DH','PVHK','KTS','QA_IT');
 select coalesce(jsonb_agg(jsonb_build_object('direction',direction,'departure_min',departure_min,'line_no',line_no,'reason',reason) order by direction,departure_min,line_no),'[]'::jsonb) into extra from public.ops_shift_transport_rows where service_date=d;
 payload:=jsonb_build_object('date',d,'rows',quantities,'extra',extra);
 sig:=encode(sha256(convert_to(jsonb_build_array(plans,payload)::text,'UTF8')),'hex');
 if c.observed_date is distinct from d or c.observed_hash is distinct from sig or c.stable_since is null then
  update manager_zalo_private.config set observed_date=d,observed_hash=sig,stable_since=now() where singleton;
  return jsonb_build_object('state','STABILIZING','remaining',c.delay_minutes*60,'group',c.group_name,'date',d);
 end if;
 remaining:=greatest(0,ceil(extract(epoch from (c.stable_since+make_interval(mins=>c.delay_minutes)-now())))::integer);
 if remaining>0 then return jsonb_build_object('state','STABILIZING','remaining',remaining,'group',c.group_name,'date',d); end if;
 if p_action='poll' then return jsonb_build_object('state','READY','hash',sig,'group',c.group_name,'date',d,'data',payload); end if;
 if p_hash is distinct from sig then return jsonb_build_object('state','CHANGED','group',c.group_name,'date',d); end if;
 insert into manager_zalo_private.delivery(service_date,group_name,snapshot_hash,state) values(d,c.group_name,sig,'SENDING') on conflict(service_date,group_name) do nothing returning * into delivery;
 if not found then return jsonb_build_object('state','LOCKED','group',c.group_name,'date',d); end if;
 return jsonb_build_object('state','CLAIMED','claim',delivery.claim_id,'group',c.group_name,'date',d);
end $$;
revoke all on function public.ops_zalo_device_v585(text,text,text,uuid,text) from public,anon,authenticated;
grant execute on function public.ops_zalo_device_v585(text,text,text,uuid,text) to anon;
-- Invalidate observation for actual D+1 changes even if data is edited and reverted between polls.
create or replace function manager_zalo_private.invalidate_v585() returns trigger language plpgsql security definer set search_path='' as $$
declare d date := (now() at time zone 'Asia/Ho_Chi_Minh')::date+1; a jsonb; b jsonb;
begin
 if TG_OP<>'INSERT' then a:=to_jsonb(old); end if;
 if TG_OP<>'DELETE' then b:=to_jsonb(new); end if;
 if a is not distinct from b then return null; end if;
 if ((a->>'service_date')=d::text and (TG_TABLE_NAME='ops_shift_transport_rows' or (TG_TABLE_NAME='ops_unit_forecasts' and a->>'unit' in ('DH','PVHK','KTS')) or (TG_TABLE_NAME='ops_shift_transport_v2' and a->>'unit' in ('DH','PVHK','KTS','QA_IT')))) or
    ((b->>'service_date')=d::text and (TG_TABLE_NAME='ops_shift_transport_rows' or (TG_TABLE_NAME='ops_unit_forecasts' and b->>'unit' in ('DH','PVHK','KTS')) or (TG_TABLE_NAME='ops_shift_transport_v2' and b->>'unit' in ('DH','PVHK','KTS','QA_IT')))) then
   update manager_zalo_private.config set observed_date=null,observed_hash=null,stable_since=null where singleton and enabled and stable_since is not null;
 end if;
 return null;
end $$;
revoke all on function manager_zalo_private.invalidate_v585() from public,anon,authenticated;
update manager_zalo_private.config set observed_date=null,observed_hash=null,stable_since=null where singleton;
notify pgrst,'reload schema';
commit;

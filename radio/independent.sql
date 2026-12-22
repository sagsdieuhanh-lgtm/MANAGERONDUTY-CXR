revoke execute on function public.manager_radio_roster_keys(),ops_internal.radio_roster_keys() from authenticated;
create function ops_internal.radio_board() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(jsonb_build_object('code',d.code,'name',m.display_name,'shift',d.holder_shift,'held_at',d.held_at,'lost',i.id,'reported',i.reported_at,'last_return',e.signed_at) order by d.code),'[]'::jsonb)
from public.manager_radio_devices d left join public.ops_members m on m.user_id=d.holder_id
left join lateral (select id,reported_at from public.manager_radio_incidents where code=d.code and description like '[MẤT]%' and resolved_at is null order by reported_at desc limit 1)i on true
left join lateral (select signed_at from public.manager_radio_events where code=d.code and action in ('RETURN','SWAP') order by signed_at desc limit 1)e on true
where auth.uid() is not null and (ops_internal.radio_can_sign() or ops_internal.radio_can_manage()) and (d.available or ops_internal.radio_can_manage())
$$;
create function public.manager_radio_board() returns jsonb language sql stable set search_path='' as $$select ops_internal.radio_board()$$;
create function ops_internal.radio_lost(machine text,details text) returns uuid language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not (ops_internal.radio_can_sign() or ops_internal.radio_can_manage()) then raise exception 'Không có quyền'; end if;
 perform 1 from public.manager_radio_devices where code=machine for update;
 if exists(select from public.manager_radio_incidents where code=machine and description like '[MẤT]%' and resolved_at is null) then raise exception 'Máy đã báo mất';end if;
 return ops_internal.radio_incident_report(machine,'[MẤT] '||left(coalesce(details,''),480));
end $$;
create function public.manager_radio_lost(machine text,details text) returns uuid language sql set search_path='' as $$select ops_internal.radio_lost(machine,details)$$;
revoke all on function public.manager_radio_board(),ops_internal.radio_board(),ops_internal.radio_lost(text,text),public.manager_radio_lost(text,text) from public,anon;
grant execute on function public.manager_radio_board(),ops_internal.radio_board(),ops_internal.radio_lost(text,text),public.manager_radio_lost(text,text) to authenticated;
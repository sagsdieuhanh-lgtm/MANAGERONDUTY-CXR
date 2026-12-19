create schema cxr_roster;
revoke all on schema cxr_roster from public,anon,authenticated;
create table cxr_roster.managers(uid uuid primary key references auth.users on delete cascade);
create table cxr_roster.store(id boolean primary key check(id), rev int default 0, roster jsonb default '[]', grants jsonb default '{}', holidays jsonb default '{}', synced timestamptz);
insert into cxr_roster.store(id) values(true);
create table cxr_roster.log(at timestamptz default now(), actor uuid, action text, change jsonb);
alter table cxr_roster.managers enable row level security;
alter table cxr_roster.store enable row level security;
alter table cxr_roster.log enable row level security;
create function public.cxr_roster_api(op text default 'read', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); ad boolean; mgr boolean; s cxr_roster.store; target uuid; item jsonb; yr text; grp int;
begin
 select unit='ADMIN' into ad from public.ops_members where user_id=u and active and unit<>'RNS_ONLY';
 if ad is null then raise insufficient_privilege; end if;
 mgr:=ad or exists(select from cxr_roster.managers where uid=u);
 if op='check' then return to_jsonb(mgr); end if;
 if op in ('accounts','role') and ad then
   if op='role' then
     target:=(payload->>'uid')::uuid;
     if not exists(select from public.ops_members where user_id=target and active and unit not in ('ADMIN','RNS_ONLY')) then raise insufficient_privilege; end if;
     if (payload->>'enabled')::boolean then insert into cxr_roster.managers values(target) on conflict do nothing;
     else delete from cxr_roster.managers where uid=target; end if;
     insert into cxr_roster.log(actor,action,change) values(u,op,payload);
   end if;
   return (select jsonb_agg(jsonb_build_object('uid',m.user_id,'name',m.display_name,'unit',m.unit,'enabled',a.uid is not null) order by m.display_name)
   from public.ops_members m left join cxr_roster.managers a on a.uid=m.user_id where m.active and m.unit not in ('ADMIN','RNS_ONLY'));
 end if;
 if op<>'read' then
   if not mgr then raise insufficient_privilege; end if;
   select * into s from cxr_roster.store for update;
   if (payload->>'rev')::int is distinct from s.rev then raise exception 'Lịch đã thay đổi. Mở lại để đối chiếu.'; end if;
   if op='sync' and jsonb_typeof(payload->'groups')='array' and jsonb_array_length(payload->'groups')=2 then
     for grp in 0..1 loop
       item:=payload->'groups'->grp;
       if coalesce(jsonb_array_length(item->'rows'),0)<1 or coalesce(jsonb_array_length(item->'dates'),0)<7 then raise exception 'Thiếu nhóm';end if;
     end loop;
     update cxr_roster.store set roster=payload->'groups',synced=now(),rev=rev+1;
   elsif op='settings' then
     yr:=payload->>'year';
     if yr !~ '^20[0-9]{2}$' or jsonb_typeof(payload->'people')<>'object' then raise exception 'Sai năm';end if;
     for item in select value from jsonb_each(payload->'people') loop
       if jsonb_typeof(item)<>'array' or jsonb_array_length(item)<>2 or exists(select from jsonb_array_elements_text(item) v where v::numeric not between 0 and 366) then raise exception 'Sai số phép';end if;
     end loop;
     update cxr_roster.store set grants=jsonb_set(grants,array[yr],payload->'people'),holidays=jsonb_set(holidays,array[yr],payload->'days'),rev=rev+1;
   else raise insufficient_privilege;end if;
   insert into cxr_roster.log(actor,action,change) values(u,op,payload-'groups');
 end if;
 select * into s from cxr_roster.store;
 if not mgr then
   -- Publish only the staff list. Never send private absence reasons or free text.
   item:=s.roster->1;
   s.roster:=coalesce((select jsonb_build_array(null,jsonb_build_object('dates',item->'dates','rows',
      jsonb_agg(jsonb_build_array(r->0,(select jsonb_agg(case when code in ('','S','C','NT','F','NB','LE','CT','ĐT','HO','TC','SC','ĐT/S','ĐT/C','HO/C','HO/S','HỌP','S/COOR','C/COOR','GÃY','FĐB','S/C','S/ĐT','C/ĐT','VP','AUDIT','HỌC','GB') then code else '–' end order by n)
      from jsonb_array_elements_text(r->1) with ordinality c(code,n))) order by idx)))
     from jsonb_array_elements(item->'rows') with ordinality a(r,idx)),'[]');
   select coalesce(jsonb_object_agg(y,(select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p) g(k,v)
     where exists(select from jsonb_array_elements(item->'rows') t where t->>0=k))),'{}') into s.grants from jsonb_each(s.grants) a(y,p);
 end if;
 return jsonb_build_object('manager',mgr,'rev',s.rev,'groups',s.roster,'grants',s.grants,'holidays',s.holidays,'synced',s.synced);
end $$;
revoke all on function public.cxr_roster_api(text,jsonb) from public,anon;
grant execute on function public.cxr_roster_api(text,jsonb) to authenticated;

alter table cxr_roster.store add column closed_months jsonb not null default '{}';
CREATE OR REPLACE FUNCTION public.cxr_roster_api(op text DEFAULT 'read'::text, payload jsonb DEFAULT '{}'::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=auth.uid(); ad boolean; mgr boolean; s cxr_roster.store; target uuid; item jsonb; yr text; grp int;
begin
 select unit='ADMIN' into ad from public.ops_members where user_id=u and active and unit<>'RNS_ONLY';
 if ad is null then raise insufficient_privilege; end if;
 mgr:=ad or exists(select from cxr_roster.managers where uid=u);
 if op='check' then return to_jsonb(mgr); end if;
 if op='check-leave-admin' then return to_jsonb(ad); end if;
 if op='leave-drive-id' and ad then return (select to_jsonb(leave_drive_file_id) from cxr_roster.store); end if;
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
   if op in ('close-month','reopen-month') and ad then
     yr:=payload->>'month';
     if yr is null or yr !~ '^20[0-9]{2}-(0[1-9]|1[012]) jsonb_typeof(payload->'groups')='array' and jsonb_array_length(payload->'groups')=2 then
     for grp in 0..1 loop
       item:=payload->'groups'->grp;
       if coalesce(jsonb_array_length(item->'rows'),0)<1 or coalesce(jsonb_array_length(item->'dates'),0)<7 then raise exception 'Thiếu nhóm';end if;
     end loop;
     update cxr_roster.store set roster=payload->'groups',synced=now(),rev=rev+1;
   elsif op='leave-import' and ad then
     yr:=payload->>'year';
     if yr is null or yr !~ '^20[0-9]{2}$' or jsonb_typeof(payload->'people') is distinct from 'object' then raise exception 'Sai dữ liệu phép';end if;
     if not exists(select from jsonb_each(payload->'people')) then raise exception 'Chưa có nhân sự khớp';end if;
     for item in select jsonb_build_object('code',k,'record',v) from jsonb_each(payload->'people') g(k,v) loop
       if not exists(select from jsonb_array_elements(s.roster) g cross join lateral jsonb_array_elements(g->'rows') r where r->>0=item->>'code') then raise exception 'Mã không thuộc lịch làm';end if;
       if (item->'record')-'quota'-'months'<>'{}'::jsonb or jsonb_typeof(item->'record'->'quota') is distinct from 'number' or (item->'record'->>'quota')::numeric not between 0 and 366 or jsonb_typeof(item->'record'->'months') is distinct from 'array' or jsonb_array_length(item->'record'->'months')<>18 or exists(select from jsonb_array_elements(item->'record'->'months') a where jsonb_typeof(a)<>'number' or (a#>>'{}')::numeric not between 0 and 31) then raise exception 'Sai số phép';end if;
     end loop;
     update cxr_roster.store set leave_sources=jsonb_set(leave_sources,array[yr],jsonb_build_object('imported',now(),'people',payload->'people')),rev=rev+1;
   elsif op='settings' then
     yr:=payload->>'year';
     if yr !~ '^20[0-9]{2}$' or jsonb_typeof(payload->'people')<>'object' then raise exception 'Sai năm';end if;
     for item in select value from jsonb_each(payload->'people') loop
       if jsonb_typeof(item)<>'array' or jsonb_array_length(item)<>2 or exists(select from jsonb_array_elements_text(item) v where v::numeric not between 0 and 366) then raise exception 'Sai số phép';end if;
     end loop;
     update cxr_roster.store set grants=jsonb_set(grants,array[yr],payload->'people'),holidays=jsonb_set(holidays,array[yr],payload->'days'),rev=rev+1;
   else raise insufficient_privilege;end if;
   insert into cxr_roster.log(actor,action,change) values(u,op,case when op='leave-import' then jsonb_build_object('year',payload->>'year','count',(select count(*) from jsonb_each(payload->'people'))) else payload-'groups' end);
 end if;
 select * into s from cxr_roster.store;
 if not mgr then
   -- Publish only the staff list. Never send private absence reasons or free text.
   item:=s.roster->1;
   s.roster:=coalesce((select jsonb_build_array(null,jsonb_build_object('dates',item->'dates','rows',
      jsonb_agg(jsonb_build_array(r->0,(select jsonb_agg(case when code in ('','S','C','NT','F','FC','NB','LE','CT','ĐT','HO','TC','SC','ĐT/S','ĐT/C','HO/C','HO/S','HỌP','S/COOR','C/COOR','GÃY','FĐB','S/C','S/ĐT','C/ĐT','VP','AUDIT','HỌC','GB','HỌP/C','HỌP/S','HỌC/S','HỌC/C','CT/S','CT/C','GB/S','GB/C','SC/GÃY','TC/C','TC/S','AUDIT/C','AUDIT/S','VP/S','VP/C') then code else '–' end order by n)
      from jsonb_array_elements_text(r->1) with ordinality c(code,n))) order by idx)))
     from jsonb_array_elements(item->'rows') with ordinality a(r,idx)),'[]');
   select coalesce(jsonb_object_agg(y,(select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p) g(k,v)
     where exists(select from jsonb_array_elements(item->'rows') t where t->>0=k))),'{}') into s.grants from jsonb_each(s.grants) a(y,p);
 end if;
 -- Filter official records to the visible roster for every reader (also managers).
 select coalesce(jsonb_object_agg(y,jsonb_build_object('imported',p->'imported','people',
   (select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p->'people') g(k,v)
    where exists(select from jsonb_array_elements(s.roster) rg cross join lateral jsonb_array_elements(rg->'rows') r where r->>0=k)))),'{}') into s.leave_sources from jsonb_each(s.leave_sources) a(y,p);
 select coalesce(jsonb_object_agg(m, (select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p) z(k,v)
 where exists(select from jsonb_array_elements(s.roster) g cross join lateral jsonb_array_elements(g->'rows') r where r->>0=k))),'{}')
 into s.closed_months from jsonb_each(s.closed_months) a(m,p);
 return jsonb_build_object('closed',s.closed_months,'manager',mgr,'leaveAdmin',ad,'rev',s.rev,'groups',s.roster,'grants',s.grants,'holidays',s.holidays,'synced',s.synced,'leaveSources',s.leave_sources);
end $function$
 or yr>=to_char(now() at time zone 'Asia/Ho_Chi_Minh','YYYY-MM') then raise exception 'Chỉ chốt tháng đã kết thúc'; end if;
     if op='close-month' then
       if s.closed_months ? yr or coalesce(jsonb_typeof(payload->'people'),'')<>'object' or payload->'people'='{}'::jsonb then raise exception 'Tháng đã chốt hoặc thiếu công'; end if;
       for item in select jsonb_build_array(key,value) from jsonb_each(payload->'people') loop
         if item->>0='HÙNG ADMIN' or not exists(select from jsonb_array_elements(s.roster) g cross join lateral jsonb_array_elements(g->'rows') r where r->>0=item->>0)
         or jsonb_array_length(item->1)<>extract(day from ((yr||'-01')::date+interval '1 month - 1 day'))
         or exists(select from jsonb_array_elements_text(item->1) c(v) where v is null or v not in ('X','NT','F','FC','KHÁC'))
         then raise exception 'Sai dữ liệu công'; end if;
       end loop;
       update cxr_roster.store set closed_months=jsonb_set(closed_months,array[yr],payload->'people'),rev=rev+1;
     else
       if not s.closed_months ? yr then raise exception 'Tháng chưa chốt'; end if;
       update cxr_roster.store set closed_months=closed_months-yr,rev=rev+1;
     end if;
   elsif op='sync' and jsonb_typeof(payload->'groups')='array' and jsonb_array_length(payload->'groups')=2 then
     for grp in 0..1 loop
       item:=payload->'groups'->grp;
       if coalesce(jsonb_array_length(item->'rows'),0)<1 or coalesce(jsonb_array_length(item->'dates'),0)<7 then raise exception 'Thiếu nhóm';end if;
     end loop;
     update cxr_roster.store set roster=payload->'groups',synced=now(),rev=rev+1;
   elsif op='leave-import' and ad then
     yr:=payload->>'year';
     if yr is null or yr !~ '^20[0-9]{2}$' or jsonb_typeof(payload->'people') is distinct from 'object' then raise exception 'Sai dữ liệu phép';end if;
     if not exists(select from jsonb_each(payload->'people')) then raise exception 'Chưa có nhân sự khớp';end if;
     for item in select jsonb_build_object('code',k,'record',v) from jsonb_each(payload->'people') g(k,v) loop
       if not exists(select from jsonb_array_elements(s.roster) g cross join lateral jsonb_array_elements(g->'rows') r where r->>0=item->>'code') then raise exception 'Mã không thuộc lịch làm';end if;
       if (item->'record')-'quota'-'months'<>'{}'::jsonb or jsonb_typeof(item->'record'->'quota') is distinct from 'number' or (item->'record'->>'quota')::numeric not between 0 and 366 or jsonb_typeof(item->'record'->'months') is distinct from 'array' or jsonb_array_length(item->'record'->'months')<>18 or exists(select from jsonb_array_elements(item->'record'->'months') a where jsonb_typeof(a)<>'number' or (a#>>'{}')::numeric not between 0 and 31) then raise exception 'Sai số phép';end if;
     end loop;
     update cxr_roster.store set leave_sources=jsonb_set(leave_sources,array[yr],jsonb_build_object('imported',now(),'people',payload->'people')),rev=rev+1;
   elsif op='settings' then
     yr:=payload->>'year';
     if yr !~ '^20[0-9]{2}$' or jsonb_typeof(payload->'people')<>'object' then raise exception 'Sai năm';end if;
     for item in select value from jsonb_each(payload->'people') loop
       if jsonb_typeof(item)<>'array' or jsonb_array_length(item)<>2 or exists(select from jsonb_array_elements_text(item) v where v::numeric not between 0 and 366) then raise exception 'Sai số phép';end if;
     end loop;
     update cxr_roster.store set grants=jsonb_set(grants,array[yr],payload->'people'),holidays=jsonb_set(holidays,array[yr],payload->'days'),rev=rev+1;
   else raise insufficient_privilege;end if;
   insert into cxr_roster.log(actor,action,change) values(u,op,case when op='leave-import' then jsonb_build_object('year',payload->>'year','count',(select count(*) from jsonb_each(payload->'people'))) else payload-'groups' end);
 end if;
 select * into s from cxr_roster.store;
 if not mgr then
   -- Publish only the staff list. Never send private absence reasons or free text.
   item:=s.roster->1;
   s.roster:=coalesce((select jsonb_build_array(null,jsonb_build_object('dates',item->'dates','rows',
      jsonb_agg(jsonb_build_array(r->0,(select jsonb_agg(case when code in ('','S','C','NT','F','FC','NB','LE','CT','ĐT','HO','TC','SC','ĐT/S','ĐT/C','HO/C','HO/S','HỌP','S/COOR','C/COOR','GÃY','FĐB','S/C','S/ĐT','C/ĐT','VP','AUDIT','HỌC','GB','HỌP/C','HỌP/S','HỌC/S','HỌC/C','CT/S','CT/C','GB/S','GB/C','SC/GÃY','TC/C','TC/S','AUDIT/C','AUDIT/S','VP/S','VP/C') then code else '–' end order by n)
      from jsonb_array_elements_text(r->1) with ordinality c(code,n))) order by idx)))
     from jsonb_array_elements(item->'rows') with ordinality a(r,idx)),'[]');
   select coalesce(jsonb_object_agg(y,(select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p) g(k,v)
     where exists(select from jsonb_array_elements(item->'rows') t where t->>0=k))),'{}') into s.grants from jsonb_each(s.grants) a(y,p);
 end if;
 -- Filter official records to the visible roster for every reader (also managers).
 select coalesce(jsonb_object_agg(y,jsonb_build_object('imported',p->'imported','people',
   (select coalesce(jsonb_object_agg(k,v),'{}') from jsonb_each(p->'people') g(k,v)
    where exists(select from jsonb_array_elements(s.roster) rg cross join lateral jsonb_array_elements(rg->'rows') r where r->>0=k)))),'{}') into s.leave_sources from jsonb_each(s.leave_sources) a(y,p);
 return jsonb_build_object('manager',mgr,'leaveAdmin',ad,'rev',s.rev,'groups',s.roster,'grants',s.grants,'holidays',s.holidays,'synced',s.synced,'leaveSources',s.leave_sources);
end $function$
;
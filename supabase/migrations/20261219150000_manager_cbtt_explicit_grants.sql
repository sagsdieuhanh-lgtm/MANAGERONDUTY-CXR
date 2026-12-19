create table public.manager_cbtt (
 user_id uuid primary key references public.ops_members(user_id) on delete cascade,
 granted_at timestamptz not null default now(), granted_by uuid not null default auth.uid()
);
alter table public.manager_cbtt enable row level security;
revoke all on public.manager_cbtt from public,anon,authenticated;
grant select,delete,insert(user_id) on public.manager_cbtt to authenticated;
create policy cbtt_self on public.manager_cbtt for select to authenticated using(user_id=(select auth.uid()) and exists(select 1 from public.ops_members m where m.user_id=(select auth.uid()) and m.active and (m.unit='ADMIN' or coalesce('ereport'=any(m.report_permissions),m.unit='DH'))));
create policy cbtt_admin on public.manager_cbtt for all to authenticated using(exists(select 1 from public.ops_members m where m.user_id=(select auth.uid()) and m.active and m.unit='ADMIN')) with check(exists(select 1 from public.ops_members m where m.user_id=(select auth.uid()) and m.active and m.unit='ADMIN') and exists(select 1 from public.ops_members t where t.user_id=manager_cbtt.user_id and t.active and (t.unit='ADMIN' or coalesce('ereport'=any(t.report_permissions),t.unit='DH'))));
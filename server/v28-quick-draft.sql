create table public.ops_quick_personal_draft (
 owner_id uuid not null references auth.users(id) on delete cascade,
 service_date date not null,
 shift text not null check (shift in ('Sáng','Tối')),
 token uuid not null,
 report_data jsonb not null check (jsonb_typeof(report_data)='object' and octet_length(report_data::text)<=524288),
 primary key(owner_id,service_date,shift)
);
alter table public.ops_quick_personal_draft enable row level security;
revoke all on public.ops_quick_personal_draft from public,anon,authenticated;
grant select,insert,update(token,report_data) on public.ops_quick_personal_draft to authenticated;
create policy own_quick_draft on public.ops_quick_personal_draft for all to authenticated using (owner_id = (select auth.uid()) and (select ops_internal.has_report(array['quick-shift-report']))) with check (owner_id = (select auth.uid()) and (select ops_internal.has_report(array['quick-shift-report'])));

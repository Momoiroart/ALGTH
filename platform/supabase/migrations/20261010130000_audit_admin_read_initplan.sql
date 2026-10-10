-- Evaluate the active organisation and admin gate once per statement, rather
-- than passing each audit row's org_id into has_role. The row still has to
-- belong to that active organisation. Grants and append-only guards are intact.
-- Relief verifies actual InitPlans, role isolation and timing in its DB window.
drop policy audit_admin_read on public.audit_log;
create policy audit_admin_read on public.audit_log for select to authenticated
 using (
   org_id = (select public.current_org())
   and (select public.has_role('admin', (select public.current_org())))
 );

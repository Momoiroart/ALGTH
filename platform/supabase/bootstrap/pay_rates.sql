-- Pay rates bootstrap (Relief R11; MIGRATION_PLAN 8.1 and D9; docs/OPERATIONS-CONTRACT.md): the nine provisional
-- SalaryRevision rates for the one school, UNCONFIRMED. An admin confirms each rate in the app once the Owner has
-- confirmed it (8.4 step 10); until then no report is payable (approval needs a confirmed rate). Idempotent: a rate
-- already there for that kind, level and date is left as it is. Run as the database owner after school.sql.
-- valid_from 2026-10-01 is the first pay period that holds platform reports (1-15 Oct; reports from 6 Oct, D9).
do $pay_rates$
declare v_org uuid;
begin
 if (select count(*) from public.orgs) <> 1 then
  raise exception 'Expected one school' using errcode = '55000'; end if;
 select id into v_org from public.orgs;
 insert into public.pay_rates(org_id, pay_kind, course_level, amount, per_minutes, valid_from)
 select v_org, r.kind, r.level, r.amount, r.minutes, date '2026-10-01'
 from (values
  ('regular', 'coding-knight', 500, 90), ('regular', 'mars-academy', 500, 90), ('regular', 'game-design', 600, 90),
  ('regular', 'unity-game-design', 600, 90), ('regular', 'python-start', 600, 90), ('regular', 'python-pro', 600, 90),
  ('regular', 'front-end', 600, 90), ('IL', '', 300, 60), ('CUD', '', 900, 90)) r(kind, level, amount, minutes)
 on conflict (org_id, pay_kind, course_level, valid_from) do nothing;
end $pay_rates$;

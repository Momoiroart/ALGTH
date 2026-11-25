-- Align the existing worksheet metadata with the authored player checks.
-- No access, enrollment, or progress changes.
do $$
declare
  fix record;
  actual jsonb;
begin
  for fix in select * from (values
    ('f1900000-0000-4000-8000-000000000110'::uuid, 'ck-l10', '["curtain","bridge","apple","lake"]'::jsonb, '["curtain","bridge","bell","spotlight"]'::jsonb),
    ('f1900000-0000-4000-8000-000000000111'::uuid, 'ck-l11', '["octopus","rocket"]'::jsonb, '["hop-loop","pause-after-loop"]'::jsonb)
  ) as expected(id, slug, old_checks, new_checks) loop
    select l.check_ids into actual from public.lessons l
    where l.id = fix.id and l.slug = fix.slug
      and l.course_id = 'd1000000-0000-4000-8000-000000000009'
      and l.module_id = 'e1900000-0000-4000-8000-000000000003'
      and l.content_version = 'ck-ws-2026-11-v1'
    for update;
    if not found then
      if exists (select 1 from public.lessons where id = fix.id) then
        raise exception 'Unexpected worksheet metadata for %', fix.slug;
      end if;
      continue;
    end if;
    if actual = fix.new_checks then continue; end if;
    if actual is distinct from fix.old_checks then
      raise exception 'Unexpected worksheet check IDs for %', fix.slug;
    end if;
    update public.lessons set check_ids = fix.new_checks where id = fix.id;
  end loop;
end $$;

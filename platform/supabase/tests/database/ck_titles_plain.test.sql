-- Part 2 (Owner 28 Nov, "Rename to Lesson"): Coding Knight titles say Lesson / บทที่, never Level / ด่าน (IMP-001; the
-- XP "Level" is the only Level a learner sees).
begin;
select plan(3);
select is((select count(*)::int from public.lessons where course_id='d1000000-0000-4000-8000-000000000009'
  and (title->>'en' ~ '^Level ' or title->>'th' ~ 'ด่าน')), 0, 'no Coding Knight lesson title says Level or ด่าน');
select is((select title->>'en' from public.lessons where slug='ck-l1'), 'Lesson 1 · Light the camp', 'ck-l1 English title');
select is((select title->>'th' from public.modules where id='e1900000-0000-4000-8000-000000000001'), 'ชุดที่ 1 · จุดไฟให้แคมป์', 'Module 1 Thai title');
select * from finish();
rollback;

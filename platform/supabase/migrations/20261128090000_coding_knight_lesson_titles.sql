-- Owner 28 Nov ("Rename to Lesson"): Coding Knight titles say Lesson / บทที่, not Level / ด่าน, so a learner's only "Level"
-- is their XP level (AppSheet IMP-001). Course content only; idempotent; touches the Coding Knight course rows alone.
update public.lessons
set title = jsonb_build_object(
  'en', regexp_replace(title->>'en', '^Level ([0-9]+) ', 'Lesson \1 '),
  'th', regexp_replace(title->>'th', '^ด่านที่ ([0-9]+) ', 'บทที่ \1 '))
where course_id = 'd1000000-0000-4000-8000-000000000009'
  and (title->>'en' ~ '^Level [0-9]+ ' or title->>'th' ~ '^ด่านที่ [0-9]+ ');

update public.modules
set title = '{"en":"Module 1 · Light the camp","th":"ชุดที่ 1 · จุดไฟให้แคมป์"}'::jsonb
where id = 'e1900000-0000-4000-8000-000000000001' and course_id = 'd1000000-0000-4000-8000-000000000009';

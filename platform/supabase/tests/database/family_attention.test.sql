begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select plan(20);

-- GPT admin step 7 (20261027150000_family_attention): an admin reads "N families need you", oldest first.
-- Seed people: 1 admin A, 2 teacher A, 4 pupil A (Demo Class A), 5 pupil Ready, 6 parent A (6->4 checked, 6->5 not
-- checked), 7 frozen admin A, 8 admin B. The seed also holds an open invite for pupil 4 (school A) and pupil 9 (B).
-- Rolls back.
select ok(not has_function_privilege('anon','public.family_attention(integer)','execute'),'anonymous callers cannot read the families box');
select ok((select prosecdef and proconfig=array['search_path=pg_catalog'] from pg_proc where oid='public.family_attention(integer)'::regprocedure),
 'the read runs as definer with a fixed search path');
update auth.users set last_sign_in_at=null where id='00000000-0000-4000-8000-000000000006';

-- A. Only an admin of the school.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
select throws_ok($$select public.family_attention()$$,'42501','Admin required','a teacher is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","role":"authenticated"}',true);
select throws_ok($$select public.family_attention()$$,'42501','Admin required','a parent is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
select throws_ok($$select public.family_attention()$$,'42501','Admin required','a pupil is refused');
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","role":"authenticated"}',true);
select throws_ok($$select public.family_attention()$$,'42501','Admin required','a frozen admin is refused');

-- B. Admin B sees only school B: the open invite for pupil 9.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","role":"authenticated"}',true);
select is((select jsonb_agg(jsonb_build_object('kind',e->>'kind','student_id',e->>'student_id'))
  from jsonb_array_elements(public.family_attention()->'items') e),
 '[{"kind":"invite","student_id":"00000000-0000-4000-8000-000000000009"}]'::jsonb,'an admin of another school gets only their own school');
reset role;

-- C. Admin A on the seed: the open invite for pupil 4 and the unchecked link 6->5; the checked link 6->4 is never an item.
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select is((public.family_attention()->>'total')::integer,2,'the seed gives school A two items');
select ok(exists(select 1 from jsonb_array_elements(public.family_attention()->'items') e where e->>'kind'='unchecked'
 and e->>'parent_id'='00000000-0000-4000-8000-000000000006' and e->>'student_id'='00000000-0000-4000-8000-000000000005'),
 'a link not checked yet is an item');
select ok(not exists(select 1 from jsonb_array_elements(public.family_attention()->'items') e
 where e->>'student_id'='00000000-0000-4000-8000-000000000004' and e->>'kind'<>'invite'),'a checked link is never an item');
select ok(exists(select 1 from jsonb_array_elements(public.family_attention()->'items') e where e->>'kind'='invite'
 and e->>'student_id'='00000000-0000-4000-8000-000000000004' and e->>'class_name'='Demo Class A'),'an open invite is an item with its class');
select ok(not (public.family_attention()->'signed_in') ? '00000000-0000-4000-8000-000000000006','a parent who never signed in is not listed as signed in');
reset role;

-- D. Parent A loses both links; pupil 5 gets an open invite from 2001; pupil 4's invite is expired.
delete from public.guardian_links where guardian_id='00000000-0000-4000-8000-000000000006';
delete from public.parent_invites where org_id='11111111-1111-4111-8111-111111111111';
insert into public.parent_invites(id,org_id,student_id,created_by,token_hash,expires_at,created_at) values
 ('a1000000-0000-4000-8000-000000000701','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000005',
  '00000000-0000-4000-8000-000000000001',repeat('c',64),now()+interval '7 days','2001-01-01 00:00Z'),
 ('a1000000-0000-4000-8000-000000000702','11111111-1111-4111-8111-111111111111','00000000-0000-4000-8000-000000000004',
  '00000000-0000-4000-8000-000000000001',repeat('d',64),'2001-01-02 00:00Z','2001-01-01 00:00Z');
update auth.users set last_sign_in_at=now() where id='00000000-0000-4000-8000-000000000006';

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
select is((public.family_attention()->>'total')::integer,3,'invite, child with no parent and parent with no child');
select is((select jsonb_build_object('kind',e->>'kind','student_id',e->>'student_id')
  from jsonb_array_elements(public.family_attention()->'items') with ordinality a(e,n) where n=1),
 '{"kind":"invite","student_id":"00000000-0000-4000-8000-000000000005"}'::jsonb,'the oldest item comes first');
select ok(exists(select 1 from jsonb_array_elements(public.family_attention()->'items') e where e->>'kind'='no_parent'
 and e->>'student_id'='00000000-0000-4000-8000-000000000004' and e->>'class_id'='c1000000-0000-4000-8000-000000000001'),
 'a child in a class with no parent and only an expired invite is an item with its class');
select ok(exists(select 1 from jsonb_array_elements(public.family_attention()->'items') e where e->>'kind'='no_child'
 and e->>'parent_id'='00000000-0000-4000-8000-000000000006' and e->>'parent_name'='Demo Parent A'),
 'a parent with no child is an item with their name');
select is(jsonb_array_length(public.family_attention(1)->'items'),1,'the limit caps the items');
select is((public.family_attention(1)->>'total')::integer,3,'the total still counts every item');
select is(jsonb_array_length(public.family_attention(0)->'items'),1,'a limit below one still shows one item');
select ok((public.family_attention()->'signed_in') ? '00000000-0000-4000-8000-000000000006','a parent who signed in is listed as signed in');
reset role;

select * from finish();
rollback;

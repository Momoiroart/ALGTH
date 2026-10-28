-- O35 part 3 synthetic drafts: Relief runs this file; everything rolls back.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path=public,extensions,pg_catalog;
select no_plan();
create function pg_temp.k(n int) returns uuid language sql immutable as $$ select ('87162000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into public.orgs(id,name) values(pg_temp.k(1),'Synthetic draft school'),(pg_temp.k(2),'Synthetic other draft school');
insert into auth.users(id,aud,role,email,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at)
 select pg_temp.k(n),'authenticated','authenticated','draft-'||n||'@example.test',now(),'{}','{}',now(),now() from generate_series(3,6) n;
insert into public.profiles(id,org_id,display_name,status)
 select pg_temp.k(n),case when n=6 then pg_temp.k(2) else pg_temp.k(1) end,'Synthetic person '||n,'active' from generate_series(3,6) n;
insert into public.user_roles(user_id,org_id,role) values
 (pg_temp.k(3),pg_temp.k(1),'admin'),(pg_temp.k(4),pg_temp.k(1),'admin'),(pg_temp.k(5),pg_temp.k(1),'teacher'),(pg_temp.k(6),pg_temp.k(2),'admin');
create function pg_temp.draft(name text default 'Synthetic draft') returns jsonb language sql as $$
 select jsonb_build_object('name',name,'schedule',jsonb_build_object('weekdays',jsonb_build_array(6),'time','10:30'),
  'pupils',jsonb_build_array(jsonb_build_object('row_id','r1','display_name','Synthetic pupil','username','draft.pupil','parent_email','draft.parent@example.test'))) $$;

select ok(not has_table_privilege('authenticated','registration_private.class_setup_drafts','select'),'browser cannot read drafts directly');
select ok((select relrowsecurity from pg_class where oid='registration_private.class_setup_drafts'::regclass),'drafts have RLS');
select ok(has_function_privilege('authenticated','public.save_class_setup_draft(uuid,int,jsonb)','execute'),'admin browser can save a draft');
select ok(not has_function_privilege('anon','public.save_class_setup_draft(uuid,int,jsonb)','execute'),'anonymous save forbidden');
select ok(not has_function_privilege('anon','public.class_setup_drafts()','execute'),'anonymous list forbidden');
select ok(not has_function_privilege('anon','public.delete_class_setup_draft(uuid)','execute'),'anonymous delete forbidden');

select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
select isnt(public.save_class_setup_draft(pg_temp.k(10),1,pg_temp.draft()),null,'admin saves a draft');
select lives_ok($$select public.save_class_setup_draft(pg_temp.k(10),2,pg_temp.draft('Synthetic draft renamed'))$$,'admin saves the same draft again');
select is((select count(*) from registration_private.class_setup_drafts where id=pg_temp.k(10)),1::bigint,'a second save updates, not adds');
select is(public.class_setup_drafts()#>>'{0,step}','2','list shows the step reached');
select is(public.class_setup_drafts()#>>'{0,payload,name}','Synthetic draft renamed','list shows the latest payload');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(11),1,jsonb_build_object('pupils',jsonb_build_array(jsonb_build_object('temporary_password','x'))))$$,'22023','Invalid draft','a nested password key is refused');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(11),1,jsonb_build_object('Parent_Password','x'))$$,'22023','Invalid draft','a password key in any case is refused');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(11),4,pg_temp.draft())$$,'22023','Invalid draft','step outside 0-3 refused');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(11),1,'[]')$$,'22023','Invalid draft','non-object payload refused');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(11),1,jsonb_build_object('pad',repeat('x',70000)))$$,'22023','Invalid draft','oversized payload refused');
select is((select count(*) from registration_private.class_setup_drafts where id=pg_temp.k(11)),0::bigint,'refused drafts store nothing');

-- Another admin of the same school cannot read, overwrite or delete it.
select set_config('request.jwt.claim.sub',pg_temp.k(4)::text,true);
select is(public.class_setup_drafts(),'[]'::jsonb,'another admin sees no draft of the first');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(10),3,pg_temp.draft('Taken over'))$$,'42501','Draft not found','another admin cannot overwrite it');
select is(public.delete_class_setup_draft(pg_temp.k(10)),false,'another admin cannot delete it');
select set_config('request.jwt.claim.sub',pg_temp.k(6)::text,true);
select is(public.class_setup_drafts(),'[]'::jsonb,'an admin of another school sees nothing');
select set_config('request.jwt.claim.sub',pg_temp.k(5)::text,true);
select throws_ok($$select public.class_setup_drafts()$$,'42501','Admin required','teacher has no drafts');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(12),1,pg_temp.draft())$$,'42501','Admin required','teacher cannot save a draft');
select set_config('request.jwt.claim.sub',pg_temp.k(3)::text,true);
select is(public.class_setup_drafts()#>>'{0,payload,name}','Synthetic draft renamed','the owner still has it unchanged');

-- At most 10 drafts per admin.
select lives_ok($$select public.save_class_setup_draft(pg_temp.k(100+n),0,pg_temp.draft()) from generate_series(1,9) n$$,'ten drafts allowed');
select throws_ok($$select public.save_class_setup_draft(pg_temp.k(120),0,pg_temp.draft())$$,'22023','Too many drafts','an eleventh draft refused');
select lives_ok($$select public.save_class_setup_draft(pg_temp.k(101),1,pg_temp.draft())$$,'an existing draft still saves at the limit');

-- Deleted by the owner (the page calls this at Create and at Delete draft).
select is(public.delete_class_setup_draft(pg_temp.k(10)),true,'owner deletes the draft');
select is((select count(*) from registration_private.class_setup_drafts where id=pg_temp.k(10)),0::bigint,'deleted draft is gone');
select is(public.delete_class_setup_draft(pg_temp.k(10)),false,'deleting again reports nothing to delete');

-- 14 days after the last save a draft is removed, whoever opens the list.
update registration_private.class_setup_drafts set updated_at=now()-interval '14 days 1 minute' where id=pg_temp.k(101);
update registration_private.class_setup_drafts set updated_at=now()-interval '13 days 23 hours' where id=pg_temp.k(102);
select set_config('request.jwt.claim.sub',pg_temp.k(4)::text,true);
select is(public.class_setup_drafts(),'[]'::jsonb,'another admin opening the list');
select is((select count(*) from registration_private.class_setup_drafts where id=pg_temp.k(101)),0::bigint,'a draft older than 14 days is deleted');
select is((select count(*) from registration_private.class_setup_drafts where id=pg_temp.k(102)),1::bigint,'a draft younger than 14 days is kept');
select * from finish();
rollback;

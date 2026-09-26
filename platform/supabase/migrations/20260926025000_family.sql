create table public.teacher_notes(id uuid primary key default gen_random_uuid(),org_id uuid not null,student_id uuid not null,author_id uuid not null,body text not null check(length(body) between 1 and 2000),praise_id text references public.compliments(id),share_with_parents boolean not null default false,created_at timestamptz not null default now(),foreign key(org_id,student_id) references public.student_profiles(org_id,user_id),foreign key(org_id,author_id) references public.profiles(org_id,id));
alter table public.teacher_notes enable row level security;
create policy note_read on public.teacher_notes for select to authenticated using(org_id=public.current_org() and (public.has_role('admin') or (public.has_role('teacher') and public.can_view_student(student_id)) or (share_with_parents and (public.is_guardian_of(student_id) or student_id=auth.uid()))));
revoke all on public.teacher_notes from anon,authenticated;grant select on public.teacher_notes to authenticated;grant all on public.teacher_notes to service_role;
create function public.add_teacher_note(p_student_id uuid,p_body text,p_praise_id text default null,p_share_with_parents boolean default false) returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare r public.teacher_notes;begin
 if not(public.has_role('admin') or (public.has_role('teacher') and public.can_view_student(p_student_id))) or not exists(select 1 from public.student_profiles where user_id=p_student_id and org_id=public.current_org()) then raise exception 'Student unavailable' using errcode='42501';end if;
 if p_body is null or length(trim(p_body)) not between 1 and 2000 or p_share_with_parents is null then raise exception 'Invalid note' using errcode='22023';end if;
 if p_praise_id is not null and not exists(select 1 from public.compliments where id=p_praise_id) then raise exception 'Unknown praise' using errcode='22023';end if;
 insert into public.teacher_notes(org_id,student_id,author_id,body,praise_id,share_with_parents) values(public.current_org(),p_student_id,auth.uid(),trim(p_body),p_praise_id,p_share_with_parents) returning * into r;return to_jsonb(r);end $$;
revoke all on function public.add_teacher_note(uuid,text,text,boolean) from public,anon;
grant execute on function public.add_teacher_note(uuid,text,text,boolean) to authenticated;

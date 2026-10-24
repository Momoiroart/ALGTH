-- Rework row 4 (Owner approval 24 October 2026 07:54): keep every send-back round of a
-- teaching report. submit_teaching_log clears review_reason, so until now the admin's
-- reason was lost on resend. One row per send-back holds the reason, what the admin saw
-- and the teacher's optional reply. Rows are written only by the trigger and by
-- reply_teaching_log; nobody may edit or delete them directly.

create table public.teaching_log_reviews (
 id uuid primary key default gen_random_uuid(), org_id uuid not null, log_id uuid not null,
 round integer not null check(round>=1),
 reason text not null check(length(btrim(reason)) between 1 and 1000),
 -- What the admin was looking at when sending back, so a resend can show what changed.
 seen jsonb not null default '{}'::jsonb,
 reviewer_id uuid,
 reply text check(length(reply)<=1000), replied_at timestamptz,
 created_at timestamptz not null default now(),
 unique(log_id,round),
 foreign key(org_id,log_id) references public.teaching_logs(org_id,id) on delete cascade,
 foreign key(org_id,reviewer_id) references public.profiles(org_id,id),
 check((reply is null)=(replied_at is null))
);
alter table public.teaching_log_reviews enable row level security;
create policy log_review_read on public.teaching_log_reviews for select to authenticated using(
 org_id=public.current_org() and (public.has_role('admin') or exists(
  select 1 from public.teaching_logs l where l.id=teaching_log_reviews.log_id and l.author_id=auth.uid() and public.has_role('teacher'))));
revoke all on public.teaching_log_reviews from public,anon,authenticated;
grant select on public.teaching_log_reviews to authenticated;
grant all on public.teaching_log_reviews to service_role;

create function public.record_teaching_log_send_back() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 insert into public.teaching_log_reviews(org_id,log_id,round,reason,seen,reviewer_id)
 select new.org_id,new.id,coalesce(max(r.round),0)+1,btrim(new.review_reason),
  jsonb_build_object('lessons',to_jsonb(new.lessons),'present',new.present,'total',new.total,'guests',new.guests,'note',new.note),
  new.reviewed_by
 from public.teaching_log_reviews r where r.log_id=new.id;
 return null;
end $$;
revoke all on function public.record_teaching_log_send_back() from public,anon,authenticated,service_role;
create trigger teaching_log_send_back after update of status on public.teaching_logs for each row
 -- Class declines also send reports back; a row without a usable reason is skipped, never blocking them.
 when (old.status='submitted' and new.status='rejected' and length(btrim(coalesce(new.review_reason,''))) between 1 and 1000) execute function public.record_teaching_log_send_back();

-- The teacher's reply belongs to the latest send-back and may change until they resend.
create function public.reply_teaching_log(p_log uuid,p_reply text) returns public.teaching_log_reviews
language plpgsql security definer set search_path=pg_catalog as $$
declare l public.teaching_logs; r public.teaching_log_reviews; body text:=nullif(btrim(coalesce(p_reply,'')),'');
begin
 if body is not null and length(body)>1000 then raise exception 'Reply is too long' using errcode='22023'; end if;
 select * into l from public.teaching_logs where id=p_log and author_id=auth.uid() and org_id=public.current_org()
  and status in ('draft','rejected') and public.has_role('teacher') for update;
 if l.id is null then raise exception 'Only your own sent-back report can be answered' using errcode='42501'; end if;
 update public.teaching_log_reviews set reply=body,replied_at=case when body is null then null else now() end
 where id=(select x.id from public.teaching_log_reviews x where x.log_id=l.id order by x.round desc limit 1)
 returning * into r;
 if r.id is null then raise exception 'Only your own sent-back report can be answered' using errcode='42501'; end if;
 return r;
end $$;
revoke all on function public.reply_teaching_log(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.reply_teaching_log(uuid,text) to authenticated;

-- Reports already sent back keep their one known reason as round 1 (draft = saved after send-back).
insert into public.teaching_log_reviews(org_id,log_id,round,reason,reviewer_id,created_at)
select l.org_id,l.id,1,btrim(l.review_reason),l.reviewed_by,coalesce(l.reviewed_at,l.updated_at)
from public.teaching_logs l
where l.status in ('rejected','draft') and length(btrim(coalesce(l.review_reason,''))) between 1 and 1000;

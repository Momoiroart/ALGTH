// Recovery only for this review's reserved IDs; append-only audit is retained.
import {sql} from './mixed-booking-db.mjs';
const b=n=>`8b070000-0000-4000-8000-${String(n).padStart(12,'0')}`;
const c=n=>`8c070000-0000-4000-8000-${String(n).padStart(12,'0')}`;
sql(`begin;
create temporary table qa_classes as select id from public.classes where id in('${b(10)}','${b(11)}','${b(12)}','${b(13)}') or id in(select ('8b070000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid from generate_series(300,400)n);
do $$begin if exists(select 1 from public.classes where id in(select id from qa_classes) and name not like 'QA Mixed %') or exists(select 1 from public.orgs where id='${c(1)}' and name<>'Synthetic mixed booking school') then raise exception 'Identity mismatch';end if;end$$;
delete from public.session_booking_batches where payload->>'class' in(select id::text from qa_classes);
delete from public.sessions where class_id in(select id from qa_classes);
delete from public.classes where id in(select id from qa_classes);
delete from public.rooms where id in('${b(20)}','${b(21)}');
delete from public.payouts where org_id='${c(1)}';delete from public.pay_periods where org_id='${c(1)}';
delete from public.teaching_logs where org_id='${c(1)}';delete from public.session_booking_batches where org_id='${c(1)}';delete from public.sessions where org_id='${c(1)}';delete from public.classes where org_id='${c(1)}';delete from public.rooms where org_id='${c(1)}';delete from public.pay_rates where org_id='${c(1)}';delete from auth.users where id in('${c(2)}','${c(3)}','${c(4)}');commit;`);
console.log('Exact fixture domain records removed; append-only synthetic audit and its school retained.');

import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, CalendarDays, Clock3, Sparkles, Trophy, Users } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { Avatar } from '../student/Avatar';
import './family.css';

type Label = Record<string, string>;
const label = (value: Label | null | undefined, locale: string, fallback = '') => value?.[locale] || value?.en || fallback;
export function FamilyPage() {
 const auth = useAuth(); const en = auth.locale === 'en'; const cache = useQueryClient(); const [chosen,setChosen] = useState(''); const [token,setToken] = useState(''); const [inviting,setInviting] = useState(false); const [inviteState,setInviteState] = useState<'idle'|'done'|'error'>('idle');
 const text = (english:string,thai:string) => en ? english : thai;
 const children = useQuery({queryKey:['family-children',auth.session?.user.id],enabled:!!auth.profile,queryFn:async()=>{
  const client=await getSupabaseClient();const links=await client.from('guardian_links').select('student_id').eq('guardian_id',auth.session!.user.id).not('verified_at','is',null);if(links.error)throw links.error;
  const ids=links.data.map(row=>row.student_id as string);if(!ids.length)return [];
  const [profiles,students]=await Promise.all([client.from('profiles').select('id,display_name').in('id',ids),client.from('student_profiles').select('user_id,avatar,world_name').in('user_id',ids)]);if(profiles.error||students.error)throw new Error('children');
  return profiles.data.map(row=>({...row,...students.data.find(s=>s.user_id===row.id)}));
 }});
 const childId=children.data?.some(child=>child.id===chosen)?chosen:children.data?.[0]?.id;
 const child=children.data?.find(item=>item.id===childId);
 const details=useQuery({queryKey:['family-detail',auth.session?.user.id,childId],enabled:!!childId,queryFn:async()=>{
  const client=await getSupabaseClient(); const [progress,xp,events,awards,courses,lessons,members,notes]=await Promise.all([
   client.from('lesson_progress').select('lesson_id,status,time_spent_seconds,completed_at').eq('student_id',childId!),
   client.from('xp_ledger').select('amount').eq('student_id',childId!),
   client.from('activity_events').select('id,kind,lesson_id,created_at,payload').eq('student_id',childId!).order('created_at',{ascending:false}).limit(30),
   client.from('student_achievements').select('achievement_id,awarded_at,achievements(name)').eq('student_id',childId!),
   client.from('courses').select('id,title,slug'),client.from('lessons').select('id,course_id,title,slug'),
   client.from('class_members').select('class_id').eq('student_id',childId!),
   client.from('teacher_notes').select('id,body,praise_id,created_at').eq('student_id',childId!).eq('share_with_parents',true).order('created_at',{ascending:false}).limit(20),
  ]);
  if(progress.error||xp.error||events.error||awards.error||courses.error||lessons.error||members.error)throw new Error('learning');
  const classIds=members.data.map(row=>row.class_id as string);
  const sessions=classIds.length?await client.from('sessions').select('id,class_id,starts_at,ends_at,status').in('class_id',classIds).eq('status','scheduled').gte('starts_at',new Date().toISOString()).order('starts_at').limit(10):{data:[],error:null};
  const classes=classIds.length?await client.from('classes').select('id,name').in('id',classIds):{data:[],error:null};
  return {progress:progress.data,xp:xp.data.reduce((sum,row)=>sum+row.amount,0),events:events.data,awards:awards.data,courses:courses.data,lessons:lessons.data,notes:notes.data||[],notesUnavailable:!!notes.error,sessions:sessions.data||[],sessionsUnavailable:!!sessions.error,classes:classes.data||[]};
 }});
 const accept=async(event:FormEvent)=>{event.preventDefault();setInviting(true);setInviteState('idle');try{const client=await getSupabaseClient();const {data,error}=await client.functions.invoke('accept-parent-invite',{body:{token:token.trim()}});if(error||data?.ok!==true)throw new Error('invite');setToken('');setInviteState('done');await cache.invalidateQueries({queryKey:['family-children',auth.session?.user.id]});await auth.refresh();}catch{setInviteState('error');}finally{setInviting(false);}};
 const date=(value:string)=>new Intl.DateTimeFormat(en?'en-GB':'th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(value));
 const data=details.data;const completed=data?.progress.filter(row=>row.status==='completed').length||0;
 return <div className="family-page"><header className="family-heading"><span className="eyebrow"><Users size={18}/>{text('Family space','พื้นที่ครอบครัว')}</span><h1>{text('Small steps. Wonderful discoveries.','ก้าวเล็ก ๆ กับการค้นพบที่ยิ่งใหญ่')}</h1><p>{text('A read-only window into your child’s learning. Every explorer moves at their own pace.','ติดตามการเรียนรู้ของบุตรหลาน นักสำรวจแต่ละคนเติบโตในจังหวะของตนเอง')}</p></header>
 <details className="family-invite"><summary>{text('Link a child with an invitation','เชื่อมโยงบุตรหลานด้วยคำเชิญ')}</summary><form onSubmit={event=>void accept(event)}><p>{text('Use the invitation from your teacher while signed in with the confirmed email it was sent to.','ใช้รหัสคำเชิญจากครู โดยเข้าสู่ระบบด้วยอีเมลที่ยืนยันแล้วและตรงกับคำเชิญ')}</p><label>{text('Invitation code','รหัสคำเชิญ')}<input value={token} onChange={event=>setToken(event.target.value)} required pattern="[a-f0-9]{48}" autoComplete="off" spellCheck={false}/></label><button disabled={inviting}>{inviting?text('Linking…','กำลังเชื่อมโยง…'):text('Link child','เชื่อมโยงบุตรหลาน')}</button>{inviteState!=='idle'&&<p role={inviteState==='error'?'alert':'status'}>{inviteState==='done'?text('Child linked. Their learning is now available below.','เชื่อมโยงสำเร็จ ดูการเรียนรู้ได้ด้านล่าง'):text('We could not accept this invitation. Check the code and confirmed email, or ask your teacher for a new invitation.','ไม่สามารถรับคำเชิญได้ โปรดตรวจสอบรหัสและอีเมลที่ยืนยันแล้ว หรือติดต่อครูเพื่อขอคำเชิญใหม่')}</p>}</form></details>
 {children.isPending?<p role="status">{text('Loading your family…','กำลังโหลดข้อมูลครอบครัว…')}</p>:children.isError?<div role="alert"><p>{text('Your family could not be loaded.','ไม่สามารถโหลดข้อมูลครอบครัวได้')}</p><button onClick={()=>void children.refetch()}>{text('Try again','ลองอีกครั้ง')}</button></div>:!children.data.length?<div className="family-empty"><Users size={36}/><h2>{text('Your child’s story will appear here','การเรียนรู้ของบุตรหลานจะแสดงที่นี่')}</h2><p>{text('Ask your teacher for an invitation. Only verified child links are shown.','ขอคำเชิญจากครู ระบบจะแสดงเฉพาะบุตรหลานที่เชื่อมโยงและยืนยันแล้ว')}</p></div>:<>
 <label className="family-child-picker">{text('Your child','บุตรหลานของคุณ')}<select value={childId} onChange={event=>setChosen(event.target.value)}>{children.data.map(item=><option value={item.id} key={item.id}>{item.display_name}</option>)}</select></label>
 <section className="family-child-hero"><Avatar value={child?.avatar as Record<string,unknown>} label={text('Child’s explorer','นักสำรวจของบุตรหลาน')} size={100}/><div><h2>{child?.display_name}</h2><p>{child?.world_name}</p></div></section>
 {details.isPending?<p role="status">{text('Loading discoveries…','กำลังโหลดการค้นพบ…')}</p>:details.isError?<div role="alert"><p>{text('Learning details could not be loaded.','ไม่สามารถโหลดข้อมูลการเรียนรู้ได้')}</p><button onClick={()=>void details.refetch()}>{text('Try again','ลองอีกครั้ง')}</button></div>:data&&<>
 <dl className="family-metrics"><div><dt><Sparkles size={19}/>{text('Level','ระดับ')}</dt><dd>{Math.floor(data.xp/200)+1}<small>{data.xp} XP</small></dd></div><div><dt><BookOpen size={19}/>{text('Lessons completed','บทเรียนที่สำเร็จ')}</dt><dd>{completed}</dd></div><div><dt><Clock3 size={19}/>{text('Learning minutes','นาทีที่เรียนรู้')}</dt><dd>{Math.floor(data.progress.reduce((sum,row)=>sum+row.time_spent_seconds,0)/60)}</dd></div></dl>
 <div className="family-grid"><section className="family-panel"><h2>{text('Course discoveries','การค้นพบในแต่ละหลักสูตร')}</h2>{data.courses.map(course=>{const ids=new Set(data.lessons.filter(l=>l.course_id===course.id).map(l=>l.id));const count=data.progress.filter(p=>p.status==='completed'&&ids.has(p.lesson_id)).length;return <div className="family-course" key={course.id}><h3>{label(course.title,auth.locale,course.slug)}</h3><p>{count} {text('completed ·','สำเร็จ ·')} {ids.size} {text('currently visible lessons','บทเรียนที่มองเห็นในขณะนี้')}</p></div>;})}</section>
 <section className="family-panel"><h2><Trophy size={20}/>{text('Achievements','ความสำเร็จ')}</h2>{!data.awards.length?<p>{text('Their first discovery is still ahead.','การค้นพบครั้งแรกกำลังรออยู่')}</p>:<ul>{data.awards.map(item=><li key={item.achievement_id}>{label((item.achievements as unknown as {name:Label})?.name,auth.locale,item.achievement_id)}<small>{date(item.awarded_at)}</small></li>)}</ul>}</section>
 <section className="family-panel"><h2><CalendarDays size={20}/>{text('Coming up','ชั้นเรียนถัดไป')}</h2>{data.sessionsUnavailable?<p role="status">{text('The schedule is unavailable. Try refreshing later.','ยังเปิดตารางเรียนไม่ได้ ลองใหม่ภายหลัง')}</p>:!data.sessions.length?<p>{text('No upcoming classes are scheduled.','ยังไม่มีชั้นเรียนที่กำหนดไว้')}</p>:<ul>{data.sessions.map(item=><li key={item.id}><strong>{data.classes.find(c=>c.id===item.class_id)?.name||text('Class','ชั้นเรียน')}</strong><time dateTime={item.starts_at}>{date(item.starts_at)}</time></li>)}</ul>}</section>
 <section className="family-panel"><h2>{text('A word from the teacher','ข้อความจากครู')}</h2>{data.notesUnavailable?<p role="status">{text('Teacher notes are unavailable.','ยังเปิดข้อความจากครูไม่ได้')}</p>:!data.notes.length?<p>{text('Shared notes from the teacher will appear here.','ข้อความที่ครูแบ่งปันจะแสดงที่นี่')}</p>:<ul>{data.notes.map(note=><li key={note.id}><p>{note.body}</p><small>{date(note.created_at)}</small></li>)}</ul>}</section></div>
 <section className="family-panel family-timeline"><h2>{text('Learning moments','ช่วงเวลาแห่งการเรียนรู้')}</h2>{!data.events.length?<p>{text('Saved learning activity will appear here.','กิจกรรมการเรียนรู้ที่บันทึกไว้จะแสดงที่นี่')}</p>:<ol>{data.events.map(event=><li key={event.id}><span className="family-timeline-dot" aria-hidden="true"/><div><strong>{event.kind==='lesson_completed'?text('Completed a lesson','เรียนสำเร็จหนึ่งบท'):event.kind==='run'?text('Tried their code','ทดลองโค้ด'):text('Learning activity','กิจกรรมการเรียนรู้')}</strong><p>{label(data.lessons.find(l=>l.id===event.lesson_id)?.title,auth.locale,text('A learning discovery','การค้นพบใหม่'))}</p><time dateTime={event.created_at}>{date(event.created_at)}</time></div></li>)}</ol>}</section>
 </>}
 </>}
 </div>;
}

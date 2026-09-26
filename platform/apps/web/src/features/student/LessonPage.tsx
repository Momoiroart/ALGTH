import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { LessonPlayground, lessons, type Lesson, type RunResult } from '@algorithmics/luau';
import type { LearningEvidence } from '@algorithmics/course-sdk';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { DataState } from './StudentHome';

type Progress = { draft_code: string; hints_used: number; answer_revealed: boolean; attempts: number; content_version: string; updated_at: string };
type SavedState = { id: string; slug: string; kind: string; content_version: string; progress: Progress|null; prediction: 'pass'|'more'|'unsure'|null; note: string };
type Award = { completed: boolean; alreadyCompleted: boolean; xpAwarded: number; totalXp: number; level: number };
export default function LessonPage() {
  const { lessonId = '' } = useParams(); const auth = useAuth(); const en = auth.locale === 'en';
  const query = useQuery({ queryKey: ['lesson',auth.session?.user.id,lessonId], queryFn: async (): Promise<SavedState|null> => {
    const client = await getSupabaseClient(); const user = auth.session!.user.id;
    const [lesson, progress, prediction, note] = await Promise.all([
      client.from('lessons').select('id,slug,kind,content_version').eq('id',lessonId).maybeSingle(),
      client.from('lesson_progress').select('draft_code,hints_used,answer_revealed,attempts,content_version,updated_at').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle(),
      client.from('predictions').select('answer').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle(),
      client.from('notebook_entries').select('body').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle(),
    ]);
    if (lesson.error || progress.error || prediction.error || note.error) throw new Error('load');
    return lesson.data ? { ...lesson.data, progress: progress.data, prediction: prediction.data?.answer?.choice || null, note: note.data?.body || '' } : null;
  }});
  if (query.isPending) return <DataState loading/>;
  if (query.isError) return <DataState error retry={() => void query.refetch()}/>;
  const source = query.data && lessons.find(lesson => lesson.id === query.data!.slug);
  if (!query.data || !source) return <><Link to="/learn/courses">← {en ? 'My lessons' : 'บทเรียนของฉัน'}</Link><DataState empty={en ? 'This lesson is not open for your class yet.' : 'บทเรียนนี้ยังไม่เปิดสำหรับชั้นเรียนของเธอ'}/></>;
  return <SavedLesson key={`${auth.session!.user.id}:${lessonId}`} saved={query.data} lesson={source}/>;
}
function SavedLesson({ saved, lesson }: { saved: SavedState; lesson: Lesson }) {
  const auth = useAuth(); const en = auth.locale === 'en'; const queries = useQueryClient();
  const draftKey = `algorithmics.draft.${auth.session!.user.id}.${saved.id}`;
  const [initialCode] = useState(() => {
    try { const local = JSON.parse(localStorage.getItem(draftKey) || 'null'); if (local?.version === saved.content_version && typeof local.code === 'string' && local.code.length <= 20000) return local.code as string; } catch { /* Server draft remains available. */ }
    return saved.progress?.content_version === saved.content_version ? saved.progress.draft_code : lesson.starter;
  });
  const [note, setNote] = useState(saved.note); const [saving, setSaving] = useState(false); const [error, setError] = useState(false); const [award, setAward] = useState<Award|null>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined); const noteTimer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve()); const mounted = useRef(true); const lastCode = useRef(initialCode);
  const rpc = async (name: string, args: Record<string,unknown>) => { const client = await getSupabaseClient(); const { data, error: failure } = await client.rpc(name,args); if(failure) throw new Error('save'); return data; };
  const enqueue = <T,>(work: () => Promise<T>): Promise<T> => {
    if(mounted.current) setSaving(true);
    const job = queue.current.catch(() => undefined).then(work);
    queue.current = job;
    void job.then(() => { if(mounted.current){setError(false);if(queue.current===job)setSaving(false);} }, () => { if(mounted.current){setError(true);if(queue.current===job)setSaving(false);} });
    return job;
  };
  const saveCode = (code: string) => enqueue(async () => {
    await rpc('save_lesson_draft',{p_lesson_id:saved.id,p_code:code,p_content_version:saved.content_version});
    try { const current = JSON.parse(localStorage.getItem(draftKey) || 'null'); if(current?.code === code) localStorage.removeItem(draftKey); } catch { /* Persistence is optional on restricted devices. */ }
  });
  useEffect(() => {
    mounted.current=true;
    void saveCode(initialCode).catch(() => undefined);
    let activeSeconds=0;
    const timer = setInterval(() => {
      if(document.visibilityState==='visible' && document.hasFocus()) activeSeconds++;
      if(activeSeconds>=30){const seconds=activeSeconds;activeSeconds=0;void enqueue(()=>rpc('record_learning_time',{p_lesson_id:saved.id,p_seconds:seconds})).catch(()=>undefined);}
    },1000);
    return () => { mounted.current=false;clearInterval(timer);clearTimeout(draftTimer.current);clearTimeout(noteTimer.current); };
    // This mounted lesson owns a stable saved ID and draft key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const changeCode = ({code}:{code:string}) => { lastCode.current=code;setError(false);try{localStorage.setItem(draftKey,JSON.stringify({code,version:saved.content_version}));}catch{/* Cloud save still runs. */}clearTimeout(draftTimer.current);draftTimer.current=setTimeout(()=>{void saveCode(code).catch(()=>undefined);},700); };
  const changeNote = (value:string) => {setNote(value);clearTimeout(noteTimer.current);noteTimer.current=setTimeout(()=>{void enqueue(()=>rpc('save_notebook',{p_lesson_id:saved.id,p_body:value})).catch(()=>undefined);},700);};
  const result = (evidence:LearningEvidence<RunResult>) => ({checks:evidence.checks.map(check=>({id:check.id,passed:check.passed})),runtimeError:evidence.result.error || null});
  const recordRun = async (evidence:LearningEvidence<RunResult>) => {
    clearTimeout(draftTimer.current);
    await enqueue(async()=>{
      const client=await getSupabaseClient();
      const previous=await client.from('lesson_progress').select('attempts').eq('lesson_id',saved.id).eq('student_id',auth.session!.user.id).maybeSingle();
      if(previous.error) throw new Error('save');
      if(!previous.data?.attempts && evidence.prediction) await rpc('record_prediction',{p_lesson_id:saved.id,p_answer:{choice:evidence.prediction}});
      // Reconcile help before every run, even if an earlier network save failed.
      if(evidence.hintsUsed || evidence.answerRevealed) await rpc('use_lesson_hint',{p_lesson_id:saved.id,p_hint_index:evidence.answerRevealed?3:Math.min(2,evidence.hintsUsed)});
      await rpc('record_lesson_run',{p_lesson_id:saved.id,p_code:evidence.code,p_result:result(evidence),p_content_version:evidence.contentVersion});
    });
  };
  const complete = async(evidence:LearningEvidence<RunResult>) => {
    const response=await enqueue(()=>rpc('complete_lesson',{p_lesson_id:saved.id,p_result:result(evidence)})) as Award;
    if(mounted.current)setAward(response);
    await queries.invalidateQueries({queryKey:['student-summary',auth.session?.user.id]});
    await queries.invalidateQueries({queryKey:['student-lessons',auth.session?.user.id]});
  };
  return <div className="lesson-page"><header className="lesson-header"><Link to="/learn/courses"><ArrowLeft size={18}/>{en?'My lessons':'บทเรียนของฉัน'}</Link><h1>{lesson.title[auth.locale]}</h1><span className="save-notice" role="status">{error ? (en?'Not saved yet — your code is kept on this device.':'ยังไม่บันทึก โค้ดยังอยู่ในเครื่องนี้') : saving ? (en?'Saving…':'กำลังบันทึก…') : (en?'Saved':'บันทึกแล้ว')}</span>{error&&<button onClick={()=>void saveCode(lastCode.current).catch(()=>undefined)}>{en?'Try saving again':'ลองบันทึกอีกครั้ง'}</button>}</header>{award&&<div className="lesson-celebration" role="status"><CheckCircle2 size={21}/>{en?'You did it!':'ทำได้แล้ว!'} {award.xpAwarded>0?`+${award.xpAwarded} XP`:(en?'Already in your learning story':'บันทึกในเรื่องราวการเรียนรู้แล้ว')} · {en?'Level':'เลเวล'} {award.level}<Link to="/learn/world">{en?'Visit my world':'ไปที่โลกของฉัน'} →</Link></div>}<LessonPlayground lesson={lesson} locale={auth.locale} initialCode={initialCode} initialHints={saved.progress?.hints_used} initialAnswerRevealed={saved.progress?.answer_revealed} initialAttempts={saved.progress?.attempts} initialPrediction={saved.prediction} note={note} onNoteChange={changeNote} onProgress={changeCode} onPredict={choice=>{void enqueue(()=>rpc('record_prediction',{p_lesson_id:saved.id,p_answer:{choice}})).catch(()=>undefined);}} onHint={value=>{void enqueue(()=>rpc('use_lesson_hint',{p_lesson_id:saved.id,p_hint_index:value.answerRevealed?3:value.count})).catch(()=>undefined);}} onRun={recordRun} onComplete={complete} fullStudioHref={`/studio?course=luau&lesson=${saved.id}`} experimentHref={`/studio?course=luau&lesson=${saved.id}&experiment=1`} cosmetics={{shirt:auth.student?.theme_color || '#7652c8',pants:'#34415e',hat:null,props:[]}}/></div>;
}

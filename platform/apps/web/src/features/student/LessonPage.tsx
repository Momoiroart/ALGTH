import { LearnerLink as Link } from './LearnerLink';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, useSearchParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ChevronLeft, ChevronRight, CloudCheck, Ellipsis, Lock, RotateCw } from 'lucide-react';
import { IslandBadge, LessonTopBar, SaveState } from '@algorithmics/ui';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../../lib/backend-client';
import { registerPendingSave, trackVisitSaves, visitSavesSettled } from '../../lib/pending-saves';
import { LessonSoundToggle } from '../shell/DevicePreferences';
import { useDevicePrefs } from '../../lib/devicePrefs';
import { TourHelp } from '../shell/PageTour';
import { SlimLessonBar } from './SlimLessonBar';
import { hkicoAtlasLink } from './atlas/HkicoAtlasRedirect';
import { useTopbarSlot } from '../shell/TopbarSlot';
import { useAuth } from '../auth/AuthProvider';
import { DataState } from './StudentHome';
import { LessonLoading } from '@algorithmics/posn/loading';
import { HKICO_LESSON, LessonMore, LessonWaiting } from './LessonOpening';
import { useStudentCopy } from './copy';
import { awardSpoken, LessonCelebration, LessonFinished, type Award } from './LessonCelebration';
import { backLink, courseMapKey, finishStep, restrictedClass, useCourseMap } from './courseMap';
import { finishScope, freshMap, isArchivedKnightLesson, isMastered, lessonLink, moduleFinish, topBarNext } from './courseMapModel';
import { LessonBurst, ModuleBurst } from './v2/Bursts';
import { knightWorldTitle } from './assets/assetRegistry';
import { players, type Evidence, type PlayerModule } from './players';
import { findRestrictedTest } from './players/restrictedTests';

type Progress = { draft_code: string; hints_used: number; answer_revealed: boolean; clean_retry_at?: string|null; retry_started_at?: string|null; retry_revealed?: boolean; attempts: number; status: 'started'|'completed'; content_version: string; updated_at: string };
export type SavedState = { id: string; slug: string; kind: string; content_version: string; xp_reward?: number|null; progress: Progress|null; prediction: 'pass'|'more'|'unsure'|null; note: string };
/**
 * The cached lesson once complete_lesson has answered: marked completed, so coming straight back to it shows the
 * finished bar at once (Relief 11:47 P3 #6), as changeNote keeps the note. A lesson cached without a progress row gets
 * one from the evidence; a revealed answer stays revealed. Nothing cached stays nothing.
 */
export function completedInCache(old: SavedState|null|undefined, evidence: Evidence, contentVersion: string, now = new Date().toISOString()): SavedState|null|undefined {
  if (!old) return old;
  const progress: Progress = old.progress ?? { draft_code: evidence.code, hints_used: evidence.hintsUsed, attempts: evidence.attempts, content_version: contentVersion, updated_at: now, status: 'started', answer_revealed: false };
  return { ...old, progress: { ...progress, status: 'completed', answer_revealed: progress.answer_revealed || evidence.answerRevealed } };
}
/** The cached lesson after a clean retry (complete_lesson's cleanRetry): clean_retry_at as the server set it, once. */
export function cleanRetryInCache(old: SavedState|null|undefined, now = new Date().toISOString()): SavedState|null|undefined {
  if (!old?.progress || old.progress.clean_retry_at) return old;
  return { ...old, progress: { ...old.progress, clean_retry_at: now } };
}
/**
 * The cached lesson as a retry changes it on the server: opened (start_lesson_retry, nothing shown in it yet), or its
 * answer shown (use_lesson_hint index 3 after the pass), so coming straight back carries on the retry the server has.
 * Only a completed lesson has a retry, and as on the server a reveal marks only a retry that was opened; anything else
 * stays as it is.
 */
export function retryInCache(old: SavedState|null|undefined, revealed: boolean, now = new Date().toISOString()): SavedState|null|undefined {
  if (old?.progress?.status !== 'completed' || (revealed && old.progress.retry_started_at == null)) return old;
  return { ...old, progress: { ...old.progress, ...(revealed ? { retry_revealed: true } : { retry_started_at: now, retry_revealed: false }) } };
}
type Rpc = (name: string, args: Record<string,unknown>) => Promise<unknown>;
/**
 * Answers that no retry can open, whatever is sent again: the function is missing (PGRST202, not in PostgREST's schema
 * cache; 42883 from Postgres), or start_lesson_retry refuses it (22023: no completed written-test lesson; 42501: not this
 * learner's lesson).
 */
const noRetry = (error: unknown) => ['PGRST202','42883','22023','42501'].includes(String((error as {code?:unknown}|null)?.code));
/**
 * Opens a retry on the server (start_lesson_retry): true once it is open. A backend without migration 20261005140000
 * has no such function and so no retry, nor has a lesson the server refuses one for: false, not a failure, so the retry
 * is no longer pending and no hand-in waits on it (the clean-retry review 16:10, fix 1). Any other failure (offline)
 * throws, and the retry stays pending.
 */
export async function openRetry(rpc: Rpc, lessonId: string) {
  try { await rpc('start_lesson_retry',{p_lesson_id:lessonId}); return true; }
  catch (failure) { if (noRetry(failure)) return false; throw failure; }
}
/** Changes the cached lesson (the query ['lesson', user, id]) from what it holds. */
export type CacheLesson = (change: (old: SavedState|null|undefined) => SavedState|null|undefined) => void;
/** What a lesson's retry saves need: the rpc, the lesson, the retry Practise again asked for (pending until the server
 * answers its opening) and the cached lesson. */
export type RetrySaves = { rpc: Rpc; lessonId: string; retryPending: { current: boolean }; cache: CacheLesson };
/**
 * Opens the retry Practise again asked for (openRetry) and marks the cached lesson once it is open. It is no longer
 * pending once the server has answered, opened or not; a failure (offline) throws and leaves it pending.
 */
export async function openPendingRetry({ rpc, lessonId, retryPending, cache }: RetrySaves) {
  const opened = await openRetry(rpc, lessonId); retryPending.current = false;
  if (opened) cache(old => retryInCache(old, false));
  return opened;
}
/** A run's result as the server stores it: each check passed or not, and the runtime error. */
export const runResult = (evidence: Evidence) => ({checks:evidence.checks.map(check=>({id:check.id,passed:check.passed})),runtimeError:evidence.result.error || null});
/**
 * A run's saves after its prediction, in its one queued job (recordRun), in this order:
 * - A retry whose opening failed (offline) is opened first, then the reconcile below marks any answer shown in it:
 *   opening it after that would clear the mark and let a pass with the answer count as clean (the review's P3 2/4).
 *   Failing again it fails the run (the header says "Not saved"), and the next run sends it again, still ahead of its
 *   reconcile (16:10 P3 on fix 1: a run saved without its retry gave a pass no clean line and no reason). A backend
 *   without the retry answers false (openRetry): no longer pending, and the run goes on (16:10 fix 1).
 * - An answer already shown in that retry spoils it before it opened: it is not opened, only no longer pending. Opening
 *   it would clear the server's mark, and a reconcile failing just after would leave an open retry with nothing shown
 *   (16:10 P3). The server's older retry state and the reconcile keep a pass not clean.
 * - Help is reconciled before every run, even if an earlier network save failed. An answer shown marks the cached retry
 *   too, as the server marks it, after any opening above (16:10 P3 2).
 */
export async function saveRun(saves: RetrySaves, evidence: Evidence) {
  const { rpc, lessonId, retryPending, cache } = saves;
  if (retryPending.current) { if (evidence.answerRevealed) retryPending.current = false; else await openPendingRetry(saves); }
  if (evidence.hintsUsed || evidence.answerRevealed) {
    await rpc('use_lesson_hint',{p_lesson_id:lessonId,p_hint_index:evidence.answerRevealed?3:Math.min(2,evidence.hintsUsed)});
    if (evidence.answerRevealed) cache(old => retryInCache(old, true));
  }
  await rpc('record_lesson_run',{p_lesson_id:lessonId,p_code:evidence.code,p_result:runResult(evidence),p_content_version:evidence.contentVersion});
}
/**
 * A retry the server still has open with nothing shown in it, for a lesson at half its practice points: a reload or a
 * new visit carries it on (the player starts in it, the worked answer closed), instead of opening the answer and
 * spoiling the retry at the next hand-in (the clean-retry review, P3 5).
 */
export const retryOpen = (progress: Progress|null|undefined) => progress?.status === 'completed' && progress.answer_revealed && progress.clean_retry_at == null && progress.retry_started_at != null && progress.retry_revealed === false;
type Client = Pick<SupabaseClient, 'from'>;
/** lesson_progress.draft_code's own check: octet_length <= 65536. */
export const DRAFT_BYTES = 65536;
/**
 * The draft a visit opens with (E1; P1, the Owner 17 Oct 08:43): when in doubt, the server's. This device's copy wins only
 * when the server's draft is still the one this device last saw confirmed (its base: the copy holds newer unsaved edits,
 * whatever time saves or hints changed updated_at), or when it has a base, the server's draft changed since and the copy
 * was saved after the row; with no server draft (no row, an empty or other-version draft: reset) the copy restores it.
 * A copy without base (from before the E1 review: v1 player drafts, old device copies), without savedAt, of another
 * version or over the column's size never beats a server draft (it could open the lesson at an older step).
 */
export function pickDraft(local: unknown, progress: { draft_code: string; content_version: string; updated_at?: string|null }|null|undefined, version: string, starter: string): string {
  const server = progress?.content_version === version && progress.draft_code !== '' ? progress.draft_code : null;
  if (!local || typeof local !== 'object') return server ?? starter;
  const { code, version: localVersion, savedAt, base } = local as Record<string, unknown>;
  if (localVersion !== version || typeof code !== 'string' || typeof savedAt !== 'number' || new TextEncoder().encode(code).length > DRAFT_BYTES) return server ?? starter;
  if (server === null || base === server) return code;
  const at = Date.parse(progress?.updated_at ?? '');
  return typeof base === 'string' && Number.isFinite(at) && savedAt > at ? code : server;
}
/**
 * The device copy after the server confirmed `code` (null: remove it). A copy holding just that draft goes while the visit
 * is open; after leaving it stays with that base (G1 review P3: a quick return may already have written its own copy that
 * a late confirm of the old visit must not delete; a copy equal to the server's draft opens the same lesson).
 */
export function confirmedCopy(current: unknown, code: string, open: boolean): Record<string, unknown> | null {
  if (!current || typeof current !== 'object') return null;
  const copy = current as Record<string, unknown>;
  return copy.code === code && open ? null : { ...copy, base: code };
}
/**
 * The learner's row for this lesson. A backend without migration 20261005140000 has no retry columns (42703) and so no
 * retry: the row is read again without them (isMastered and retryOpen read them as none) instead of failing every
 * lesson page before that migration is installed (the clean-retry review, P2; courseMapClasses does the same).
 */
export async function lessonProgress(client: Client, user: string, lessonId: string) {
  const first = await client.from('lesson_progress').select('draft_code,hints_used,answer_revealed,clean_retry_at,retry_started_at,retry_revealed,attempts,status,content_version,updated_at').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle();
  return first.error?.code === '42703' ? await client.from('lesson_progress').select('draft_code,hints_used,answer_revealed,attempts,status,content_version,updated_at').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle() : first;
}
export default function LessonPage() {
  const { lessonId = '' } = useParams(); const [params] = useSearchParams(); const auth = useAuth(); const t = useStudentCopy();
  // P1 (the Owner 17 Oct 08:43): gcTime 0, so every visit reads the row afresh. A cached row from an earlier visit (its draft
  // never follows the saves) opened the lesson at the old step and the mount's save wrote that old draft over the server's.
  const query = useQuery({ queryKey: ['lesson',auth.session?.user.id,lessonId], gcTime: 0, queryFn: async (): Promise<SavedState|null> => {
    const client = await getSupabaseClient(); const user = auth.session!.user.id;
    // A note or draft sent on leaving a moment ago must land first, or this read gets the older row (learning :114).
    await visitSavesSettled(`${user}:${lessonId}`);
    const [lesson, progress, prediction, note] = await Promise.all([
      client.from('lessons').select('id,slug,kind,content_version,xp_reward').eq('id',lessonId).maybeSingle(),
      lessonProgress(client,user,lessonId),
      client.from('predictions').select('answer').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle(),
      client.from('notebook_entries').select('body').eq('student_id',user).eq('lesson_id',lessonId).maybeSingle(),
    ]);
    if (lesson.error || progress.error || prediction.error || note.error) throw new Error('load');
    return lesson.data ? { ...lesson.data, progress: progress.data, prediction: prediction.data?.answer?.choice || null, note: note.data?.body || '' } : null;
  }});
  // A retired Module 3 lesson is decided from its loaded row, before any player chunk, loading or error path.
  const archived = !!query.data && isArchivedKnightLesson(query.data.slug);
  // The player for this lesson kind is its own lazy chunk; a kind without a player shows "not open".
  const kind = query.data?.kind ?? ''; const known = Object.hasOwn(players, kind);
  const player = useQuery({ queryKey: ['lesson-player', kind], enabled: known && !archived, staleTime: Infinity, gcTime: Infinity, queryFn: () => players[kind]() });
  // Never open from a row read before this visit (a late save can refill the cache): wait for this visit's own read.
  if (query.isPending || (!query.isFetchedAfterMount && !archived) || (known && !archived && player.isPending)) {
    // P1-B: an HKICO lesson waits in its own frame (top bar, 3 zones), the same frame the route showed before this page
    // ran: from its address while the row is read, then from the row. Any other lesson: the kit's rings with the words.
    const hkico = query.isPending || !query.isFetchedAfterMount ? HKICO_LESSON.test(lessonId) : query.data?.kind === 'trace' && HKICO_LESSON.test(query.data.slug);
    return hkico ? <LessonWaiting key={lessonId} lessonId={lessonId}/> : <LessonLoading key={lessonId} locale={auth.locale}/>;
  }
  // Owner 2 Dec 2026: an old Module 3 deep link opens this notice instead of the retired theatre. It runs no player, so no
  // run, draft, learning time or completion is written; the lesson row, answers, stars and XP stay untouched.
  if (archived && query.data) return <section className="lesson-archived" data-lesson-archived={query.data.slug}>
    <h1>{t.archivedLessonTitle}</h1><p>{t.archivedLessonBody}</p>
    <Link to={backLink(undefined, params.get('class') ?? '', lessonId, { course: params.get('course'), unit: params.get('unit') })}>{t.archivedLessonBack}</Link>
  </section>;
  if (query.isError || player.isError) return <DataState error retry={() => { void query.refetch(); void player.refetch(); }}/>;
  const source = query.data && player.data?.find(query.data.slug);
  if (!query.data || !source || !player.data) return <><Link to={backLink(undefined, params.get('class') ?? '', lessonId, { course: params.get('course'), unit: params.get('unit') })}>← {t.myLessons}</Link><DataState empty={t.notOpen}/></>;
  return <SavedLesson key={`${auth.session!.user.id}:${lessonId}`} saved={query.data} lesson={source} Player={player.data.Player} finishInResult={!!player.data.finishInResult}/>;
}
function SavedLesson({ saved, lesson, Player, finishInResult }: { saved: SavedState; lesson: NonNullable<ReturnType<PlayerModule['find']>>; Player: PlayerModule['Player']; finishInResult: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const queries = useQueryClient(); const [params] = useSearchParams(); const { look } = useDevicePrefs();
  // A single app-bar portal preserves the player and its pending saves across viewport changes.
  const topbar = useTopbarSlot();
  const page = useRef<HTMLDivElement>(null);
  const [steps, setSteps] = useState<HTMLElement | null>(null);
  const draftKey = `algorithmics.draft.${auth.session!.user.id}.${saved.id}`;
  const [initialCode] = useState(() => {
    let local: unknown = null;
    try { local = JSON.parse(localStorage.getItem(draftKey) || 'null'); } catch { /* Server draft remains available. */ }
    const picked = pickDraft(local, saved.progress, saved.content_version, lesson.starter);
    // A device copy that lost is stale: it goes, so it can never come back on a later visit.
    if (local && (local as { code?: unknown }).code !== picked) try { localStorage.removeItem(draftKey); } catch { /* Persistence is optional on restricted devices. */ }
    return picked;
  });
  const [note, setNote] = useState(saved.note); const [saving, setSaving] = useState(false); const [error, setError] = useState(false); const [award, setAward] = useState<Award|null>(null);
  // The star on the "You did it" card: finished without the answer shown, the course map's "mastered".
  const [mastered, setMastered] = useState(false);
  // The compact card (Luau, at the top) folds to its head and next step at the learner's next run after it showed: its
  // first view is over, and the fixed-height columns get their room back (Relief's 12:23 P3 8). A run, not an edit, so
  // nothing moves under the learner's typing.
  const [folded, setFolded] = useState(false);
  // POSN's card (inside its result) is no live region, so its first award is said once in a hidden status here, which
  // never remounts: Practise again does not read it again (the 12:23 re-review; awardSpoken).
  const [spoken, setSpoken] = useState('');
  // The next step after a finished lesson needs the course map, asked for only once the lesson is finished: on this
  // visit (doneAt: when complete_lesson answered a first finish) or before it (finishedAs). finishStep takes only a map
  // loaded since that finish, in the picked class.
  const [doneAt, setDoneAt] = useState(0);
  const finishedAs = saved.progress?.status === 'completed' ? (isMastered(saved.progress) ? 'mastered' : 'completed') : null;
  // Also when the lesson's link carries no topic (a bare URL): Back then still finds its lesson list (Relief 01:58 P3).
  // The kit top bar (48 px learner targets): all trace lessons and the Coding Knight grid lessons.
  const kitBar = saved.kind === 'trace' || saved.kind === 'grid';
  // D5 (Relief 18 Nov 11:27): a full test loads its content itself; until it is on screen the bar claims no "Saved".
  const [contentReady, setContentReady] = useState(() => !findRestrictedTest(saved.slug));
  const picked = params.get('class') ?? '';
  // A full test needs its class, and a student with one class gets links with no ?class=: the map then names the one
  // class that holds this lesson (Relief 18 Nov 22:55, OWNER APPROVAL 23:01; restrictedClass). The server still decides.
  const paper = findRestrictedTest(saved.slug);
  const fullTest = !!paper;
  const map = useCourseMap({ enabled: !!award || !!finishedAs || !params.get('unit') || (fullTest && !picked) });
  const testClass = fullTest ? restrictedClass(picked, saved.id, map.data, map.isError && !map.isFetching) : picked;
  const { next, classId, topic } = finishStep(map, doneAt, picked, saved.id);
  const draftTimer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined); const noteTimer = useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
  const queue = useRef<Promise<unknown>>(Promise.resolve()); const mounted = useRef(true); const lastCode = useRef(initialCode);
  // Edits typed but not yet sent. They are sent after a short pause, and immediately when the
  // student leaves the lesson, signs out or closes the tab, so the last edit is never dropped.
  const pendingCode = useRef<string|null>(null); const pendingNote = useRef<string|null>(null); const [pending, setPending] = useState(false);
  const inFlight = useRef(0); // saves sent but not yet confirmed by the server
  // A failed call keeps PostgREST's code, so openRetry can tell a backend without the function from a failed save.
  const rpc = async (name: string, args: Record<string,unknown>) => { const client = await getSupabaseClient(); const { data, error: failure } = await client.rpc(name,args); if(failure) throw Object.assign(new Error('save'),{code:failure.code}); return data; };
  const enqueue = <T,>(work: () => Promise<T>): Promise<T> => {
    if(mounted.current) setSaving(true);
    inFlight.current++;
    const job = queue.current.catch(() => undefined).then(work);
    queue.current = job; trackVisitSaves(`${auth.session!.user.id}:${saved.id}`, job);
    void job.then(() => { inFlight.current--; if(mounted.current){setError(false);if(queue.current===job)setSaving(false);} }, () => { inFlight.current--; if(mounted.current){setError(true);if(queue.current===job)setSaving(false);} });
    return job;
  };
  // The draft the server last confirmed (the device copy's base, pickDraft): the row's on opening, then each saved draft.
  const base = useRef(saved.progress?.draft_code ?? null);
  // A draft the server has: the device copy goes if it holds just that (only while this visit is open: confirmedCopy), else
  // it keeps its newer edits on this new base. A failed save never gets here, so its device copy stays.
  const confirmed = (code: string) => {
    base.current = code;
    try { const next = confirmedCopy(JSON.parse(localStorage.getItem(draftKey) || 'null'), code, mounted.current); if(next) localStorage.setItem(draftKey, JSON.stringify(next)); else localStorage.removeItem(draftKey); } catch { /* Persistence is optional on restricted devices. */ }
  };
  const saveCode = (code: string) => enqueue(async () => {
    await rpc('save_lesson_draft',{p_lesson_id:saved.id,p_code:code,p_content_version:saved.content_version});
    confirmed(code);
  });
  const flush = () => {
    clearTimeout(draftTimer.current); clearTimeout(noteTimer.current);
    const code = pendingCode.current; const body = pendingNote.current;
    pendingCode.current = null; pendingNote.current = null; if(mounted.current) setPending(false);
    if(code !== null) void saveCode(code).catch(() => undefined);
    // A failed note stays queued (unless a newer edit replaced it) so retry, leaving or sign-out resends it.
    if(body !== null) void enqueue(() => rpc('save_notebook',{p_lesson_id:saved.id,p_body:body})).catch(() => { if(pendingNote.current === null) pendingNote.current = body; });
    return queue.current.catch(() => undefined);
  };
  const flushRef = useRef(flush); flushRef.current = flush;
  useEffect(() => {
    const unregister = registerPendingSave(() => flushRef.current());
    const warn = (event: BeforeUnloadEvent) => { if(pendingCode.current !== null || pendingNote.current !== null || inFlight.current > 0) { void flushRef.current(); event.preventDefault(); } };
    window.addEventListener('beforeunload', warn);
    return () => { window.removeEventListener('beforeunload', warn); void flushRef.current(); unregister(); };
  }, []);
  useEffect(() => {
    mounted.current=true;
    void saveCode(initialCode).catch(() => undefined);
    let activeSeconds=0;
    const timer = setInterval(() => {
      if(document.visibilityState==='visible' && document.hasFocus()) activeSeconds++;
      if(activeSeconds>=30){const seconds=activeSeconds;activeSeconds=0;void enqueue(()=>rpc('record_learning_time',{p_lesson_id:saved.id,p_seconds:seconds})).catch(()=>undefined);}
    },1000);
    return () => { mounted.current=false;clearInterval(timer); };
    // This mounted lesson owns a stable saved ID and draft key.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const changeCode = ({code}:{code:string}) => { lastCode.current=code;setError(false);try{localStorage.setItem(draftKey,JSON.stringify({code,version:saved.content_version,savedAt:Date.now(),base:base.current}));}catch{/* Cloud save still runs. */}pendingCode.current=code;setPending(true);clearTimeout(draftTimer.current);draftTimer.current=setTimeout(()=>{void flush();},700); };
  const changeNote = (value:string) => {setNote(value);
    // Keep the cached lesson in step, so coming straight back shows this note even before the save lands.
    queries.setQueryData(['lesson',auth.session?.user.id,saved.id],(old:SavedState|null|undefined)=>old?{...old,note:value}:old);pendingNote.current=value;setPending(true);clearTimeout(noteTimer.current);noteTimer.current=setTimeout(()=>{void flush();},700);};
  // Practise again in POSN, for a lesson at half its practice points: the server opens a retry (start_lesson_retry).
  // Until the server has answered the opening, it stays pending, so a failed opening is sent again before the next run
  // (saveRun). A backend without the retry (openRetry false) ends it too: no retry, and the cached lesson stays as it is.
  const retryPending = useRef(false);
  const saves: RetrySaves = { rpc, lessonId: saved.id, retryPending, cache: change => queries.setQueryData(['lesson',auth.session?.user.id,saved.id],change) };
  const recordRun = async (evidence:Evidence) => {
    if(award&&!finishInResult)setFolded(true);
    // The run itself stores this code as the draft on the server.
    clearTimeout(draftTimer.current); pendingCode.current=null; if(pendingNote.current===null) setPending(false);
    await enqueue(async()=>{
      const client=await getSupabaseClient();
      const previous=await client.from('lesson_progress').select('attempts').eq('lesson_id',saved.id).eq('student_id',auth.session!.user.id).maybeSingle();
      if(previous.error) throw new Error('save');
      if(!previous.data?.attempts && evidence.prediction) await rpc('record_prediction',{p_lesson_id:saved.id,p_answer:{choice:evidence.prediction}});
      // Then a pending retry's opening, the help's reconcile and the run, in that order (saveRun says why).
      await saveRun(saves,evidence);
      // record_lesson_run stored this code as the draft.
      confirmed(evidence.code);
    });
  };
  const complete = async(evidence:Evidence) => {
    const response=await enqueue(()=>rpc('complete_lesson',{p_lesson_id:saved.id,p_result:runResult(evidence)})) as Award;
    const user=auth.session?.user.id; const first=!response.alreadyCompleted;
    // A clean retry (a repeat pass the server marked, the Owner's 5 Oct 14:24 decision): no XP, but the star and the full
    // practice points are back, so the cached lesson and the map learn it; the player says so under its score.
    const clean=!first&&response.cleanRetry===true;
    queries.setQueryData(['lesson',user,saved.id],(old:SavedState|null|undefined)=>completedInCache(old,evidence,saved.content_version));
    if(clean)queries.setQueryData(['lesson',user,saved.id],(old:SavedState|null|undefined)=>cleanRetryInCache(old));
    // A repeat pass (alreadyCompleted) changes nothing on the map: the next step stays, and the map is not asked again.
    // After a first finish the map refreshes in the background; the player is not held for it (Relief 11:47 P2 #3, P3 #4).
    // A later pass (alreadyCompleted) turns the card into its quiet version: no XP, so it never seems to pay twice.
    if(mounted.current){if(first){setDoneAt(Date.now());setMastered(!(saved.progress?.answer_revealed||evidence.answerRevealed));if(finishInResult)setSpoken(awardSpoken(response,t,auth.profile?.display_name));}setAward(response);}
    if(first||clean)void queries.invalidateQueries({queryKey:courseMapKey(user)});
    // The XP and badges Home shows (useHighlights); the old 'student-summary' key had no query (Relief 15:03 P3 #5).
    void queries.invalidateQueries({queryKey:['student-highlights',user]});
    return {cleanRetry:clean};
  };
  // Resolves false when the server has no retry to open (a backend without it), so the player leaves the retry instead
  // of promising full points it cannot give back (16:10 P3); an opening that failed (offline) stays pending: true.
  const retry = () => { retryPending.current=true; return enqueue(()=>openPendingRetry(saves)).catch(()=>true); };
  // "Show one answer" recorded after the pass (only a POSN retry does that) marks the cached retry too, once the server
  // has it: in the queue's order, so a retry opening ahead of it cannot clear the mark in the cache afterwards.
  const hint = (value:{count:number;answerRevealed:boolean}) => { void enqueue(async()=>{await rpc('use_lesson_hint',{p_lesson_id:saved.id,p_hint_index:value.answerRevealed?3:value.count});if(value.answerRevealed)queries.setQueryData(['lesson',auth.session?.user.id,saved.id],(old:SavedState|null|undefined)=>retryInCache(old,true));}).catch(()=>undefined); };
  // Student v2 P1: a first finish this visit gets the lesson celebration over the page, or the module one when it was the
  // module's last open lesson (read from a map loaded since the finish, in the picked class), until the learner closes it.
  const [moduleClosed, setModuleClosed] = useState(false);
  const fresh = look && doneAt ? freshMap(map, doneAt) : undefined;
  const finishedModule = fresh ? moduleFinish(finishScope(fresh, picked, saved.id).lessons, saved.id) : null;
  const finished = finishedModule && fresh?.modules.find(each => each.id === finishedModule.moduleId);
  const moduleTitle = finished && (knightWorldTitle(finished.id, fresh?.lessons.filter(lesson => lesson.moduleId === finished.id).map(lesson => lesson.slug) ?? [], t) ?? finished.title[auth.locale]);
  const burst = !look || !award || !doneAt ? null
    : finishedModule && moduleTitle ? !moduleClosed && <ModuleBurst t={t} title={moduleTitle} total={finishedModule.total} stars={finishedModule.stars} next={next.kind === 'next' ? lessonLink(next.lesson.id, classId) : undefined} onClose={() => setModuleClosed(true)}/>
    // R2: POSN's player throws its own party paper on the last Right!, so only the other players keep the lesson burst.
    : finishInResult ? null : <LessonBurst key={doneAt} t={t}/>;
  // The "You did it" card goes where the learner is after passing: under POSN's result (finishInResult), else at the top.
  const celebration = award ? <LessonCelebration award={award} t={t} name={auth.profile?.display_name} mastered={mastered} compact={!finishInResult} collapsed={folded} next={next} classId={classId} topic={topic} locale={auth.locale}/> : undefined;
  // Student v2 P1: back, title, a quiet save mark (its words shown only when not saved) and More holding sound and the tour.
  const quiet = look && !error;
  const saveNotice = <span className="save-notice" role="status" data-state={error ? 'error' : saving || pending ? 'saving' : 'saved'}>{quiet && <CloudCheck size={22} strokeWidth={2.25} aria-hidden="true"/>}<span className={quiet ? 'lesson-sr-only' : undefined}>{error ? t.notSaved : saving || pending ? t.saving : t.saved}</span></span>;
  const saveAgain = error&&<button type="button" aria-label={t.trySaveAgain} className={kitBar ? 'lf-btn kit-save-again' : undefined} onClick={()=>{pendingCode.current=lastCode.current;void flush();}}><RotateCw size={20} strokeWidth={2.25} aria-hidden="true"/><span className="kit-save-again-label">{t.trySaveAgain}</span></button>;
  const back = backLink(map.data, picked, saved.id, { course: params.get('course'), unit: params.get('unit') });
  // One place for the lesson's steps (the player portals its stepper into it), in whichever header this lesson has.
  const stepsSlot = <div className="lesson-steps" ref={setSteps}/>;
  const more = <LessonMore language={kitBar}/>;
  // P1 rebuild (mock/t1-lesson.png): an HKICO lesson gets the kit's 56 px top bar: Exit lesson, the island badge with the
  // title, the steps in the middle, then Saved, More and (once there is one) Next lesson.
  // Next lesson stays in the bar (the mock's right end): locked until this lesson is finished, then open (topBarNext).
  // The kit bar sits in the app's top bar at every width (Relief 14 Nov P1 #8: at 768 and 375 the app bar stood above it
  // as a second header); on a phone the language moves into More (student.css), as the mock's phone bar has no list.
  const barState = topBarNext(!!(award || finishedAs), next);
  const barNext = barState === 'open' && next.kind === 'next'
    ? <Link className="lf-btn lf-btn-main kit-next" data-cue="select" to={lessonLink(next.lesson.id, classId, next.lesson)}><span className="lf-btn-label">{t.nextLesson}</span><span className="lf-btn-icon" aria-hidden="true"><ChevronRight size={20} strokeWidth={2.25}/></span></Link>
    : barState === null ? null
    : <button type="button" className="lf-btn kit-next" aria-disabled="true" aria-describedby={`${saved.id}-next-locked`}><span className="lf-btn-icon" aria-hidden="true"><Lock size={18} strokeWidth={2.25}/></span><span className="lf-btn-label">{t.nextLesson}</span><span id={`${saved.id}-next-locked`} className="lesson-sr-only">{t.nextLocked}</span></button>;
  const slim = saved.kind === 'grid' || saved.kind === 'mars' || fullTest;
  // Keep the lesson identifier visible on a narrow screen even when the course prefix is long.
  const title = lesson.title[auth.locale];
  const shortTitle = paper ? (auth.locale === 'th' ? 'ชุด ' : 'Set ') + paper.set
    : saved.kind === 'grid' ? title.split(' · ')[1] ?? title
    : saved.kind === 'mars' ? title.split(': ').at(-1) : undefined;
  const header = slim
    ? <SlimLessonBar page={page} slot={steps} steps={stepsSlot} locale={auth.locale}
        label={t.lessonBar} title={title}
        shortTitle={shortTitle}
        back={fullTest ? hkicoAtlasLink(testClass ?? '', saved.slug) : back}
        exit={fullTest ? (auth.locale === 'th' ? 'กลับแผนที่' : 'Back to map') : t.exitLesson}
        state={!contentReady ? null : error ? 'error' : saving || pending ? 'saving' : 'saved'}
        message={error ? t.notSavedShort : saving || pending ? t.saving : t.saved} retry={saveAgain}/>
    : kitBar
    ? <LessonTopBar label={t.lessonBar}
      start={<><Link className="kit-exit" to={back}><ChevronLeft size={22} strokeWidth={2.25} aria-hidden="true"/><span className="kit-exit-label">{t.exitLesson}</span></Link><h1 className="kit-lesson-title"><IslandBadge island="desert">{lesson.title[auth.locale]}</IslandBadge></h1></>}
      steps={stepsSlot}
      end={<>{contentReady && <SaveState status={error ? 'error' : saving || pending ? 'saving' : 'saved'}>{error ? t.notSavedShort : saving || pending ? t.saving : t.saved}</SaveState>}{contentReady && saveAgain}{more}{barNext}</>}/>
    : look
    ? <header className="lesson-header lesson-header-v2"><Link to={backLink(map.data, picked, saved.id, { course: params.get('course'), unit: params.get('unit') })} aria-label={t.myLessons}><ChevronLeft size={24} strokeWidth={2.25} aria-hidden="true"/></Link><h1>{lesson.title[auth.locale]}</h1>{stepsSlot}{saveNotice}{saveAgain}<details className="lesson-more"><summary aria-label={t.lessonMore} data-cue="select"><Ellipsis size={22} strokeWidth={2.25} aria-hidden="true"/></summary><div><LessonSoundToggle/><TourHelp lesson/></div></details></header>
    : <header className="lesson-header"><Link to={backLink(map.data, picked, saved.id, { course: params.get('course'), unit: params.get('unit') })}><ArrowLeft size={18} strokeWidth={2.25}/>{t.myLessons}</Link><h1>{lesson.title[auth.locale]}</h1>{stepsSlot}<LessonSoundToggle/><TourHelp lesson/>{saveNotice}{saveAgain}</header>;
  // The Owner 30 Oct 20:23 (Relief 31 Oct 00:38 a): the retractable verdict tray goes on to the next lesson too, once this one is finished.
  const nextLesson = next.kind === 'next' ? <Link className="trace-btn py-tray-next py-tray-lesson" data-cue="select" to={lessonLink(next.lesson.id, classId, next.lesson)}>{t.nextLesson}<ChevronRight size={20} strokeWidth={2.25} aria-hidden="true"/></Link> : undefined;
  return <div className="lesson-page" ref={page} data-tour-course={saved.kind}>{topbar && (slim || saved.kind === 'trace') ? createPortal(header, topbar) : header}{burst}{finishInResult&&<p className="lesson-sr-only" role="status">{spoken}</p>}{award ? !finishInResult && celebration : finishedAs && <LessonFinished state={finishedAs} t={t} next={next} classId={classId} topic={topic} locale={auth.locale}/>}<Player slug={saved.slug} restrictedContext={{ lessonId: saved.id, classId: testClass ?? '', pending: testClass === undefined }} backTo={back} onReady={setContentReady} locale={auth.locale} initialCode={initialCode} initialHints={saved.progress?.hints_used} initialAnswerRevealed={saved.progress?.answer_revealed} initialCleanRetry={saved.progress?.clean_retry_at!=null} initialRetry={retryOpen(saved.progress)} initialAttempts={saved.progress?.attempts} initialCompleted={saved.progress?.status==='completed'} initialPrediction={saved.prediction} learnerName={auth.profile?.display_name} points={saved.xp_reward ?? undefined} note={note} onNoteChange={changeNote} onProgress={changeCode} onPredict={choice=>{void enqueue(()=>rpc('record_prediction',{p_lesson_id:saved.id,p_answer:{choice}})).catch(()=>undefined);}} onHint={hint} onRun={recordRun} onCheckStep={(step,answer)=>enqueue(()=>rpc('check_lesson_step',{p_lesson_id:saved.id,p_step:step,p_answer:answer}))} onRevealStep={step=>enqueue(()=>rpc('reveal_lesson_step',{p_lesson_id:saved.id,p_step:step}))} onCaseInputs={step=>enqueue(()=>rpc('code_case_inputs',{p_lesson_id:saved.id,p_step:step})).then(cases=>(cases as {id:string;input:string}[]).map(each=>({id:each.id,input:each.input?each.input.split('\n'):[]})))} onCheckCases={(step,code,outputs)=>enqueue(()=>rpc('check_code_cases',{p_lesson_id:saved.id,p_step:step,p_code:code,p_outputs:outputs}))} onComplete={complete} onRetry={retry} finishSlot={finishInResult ? celebration : undefined} nextLesson={nextLesson} topSlot={steps}/></div>;
}

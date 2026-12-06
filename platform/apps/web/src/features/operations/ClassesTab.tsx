import './chosen-date-booking.css';
import { chosenDateBookingEn, chosenDateBookingTh } from '../../i18n/chosen-date-booking';
import { chosenDateBookingUrl } from './chosenDateBooking';
import { focusAdminDestination } from './adminDestination';
import { holdInView } from './holdInView';
import { hasClassTeacherAccess, classTeacherEdit } from './classTeacherAccess';
import { Fragment, type KeyboardEvent, useEffect, useId, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { focusAuditAccount } from './auditAccountFocus';
import { QuickClassCreate } from './QuickClassCreate';
import { BulkLessonAccessSection } from './BulkLessonAccessSection';
import { ClassDetailsPanel } from './ClassDetailsPanel';
import { validClassDates } from './classDetails';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import { ClassCoursePicker } from './ClassCoursePicker';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { lessonOpenAt, bangkokInput, bangkokDay } from './calendarModel';
import { reportableSessions } from './reportModel';
import { courseNameFor } from './operationalCourses';
import { classSaveError, edge, friendlyError, localized, rpc, useOpsCopy, type ActionOptions, type OpsData, type Row } from './useOps';
import { classLessons } from './lessonChipsModel';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';
import './workflow.css';
import { ParentPasswordCards } from './ParentPasswordCards';
import { TeacherAccounts } from './TeacherAccounts';
import { StaffCardView } from './StaffCard';
import { canGiveNewCard, focusStillOnRetry, newCardReducer, NO_NEW_CARD, pendingRows, pendingView, runNewCard, runPendingRetry, saveLastDay } from './staffCards';
import { DeclineClassDialog } from './DeclineClassDialog';
import { ArrowLeft, ArrowRight, BookOpen, FileClock, Heart, KeyRound, Pencil, Plus, Users } from 'lucide-react';
import { WizardButton } from '@algorithmics/ui';
import { classPageEn, classPageTh } from './admin-v2/class-page.i18n';
import { classAttention } from './admin-v2/classAttention';
import { ClassAttentionBand } from './admin-v2/ClassAttentionBand';
import { useClassMeetings } from './admin-v2/classMeetings';
import { bangkokToday } from './admin-v2/feeModel';
import { InlineAsk } from './admin-v2/InlineAsk';
import { LinkParentPanel } from './admin-v2/LinkParentPanel';
import { parentLinkEn, parentLinkTh } from './admin-v2/parent-link.i18n';
import { LessonAccessList, MeetingsList, slotText, usualSlot } from './admin-v2/ClassPageParts';
import { CourseChip } from './admin-v2/ClassRowParts';
import { ClassWizard } from './admin-v2/ClassWizard';
import { ClassSetupBand, useClassSetup, type SetupTarget } from './admin-v2/ClassSetupBand';
import { classParentLinksKey, useClassParentLinks, useTeacherParentStatus } from './admin-v2/useClassParentLinks';
import { ClassOverview, type AddWay, type ClassEditor } from './admin-v2/ClassOverview';
import { classRegisterEn } from '../../i18n/class-register.en';
import { classRegisterTh } from '../../i18n/class-register.th';
import { schoolShellEn, schoolShellTh } from './admin-v2/school-shell.i18n';
import './admin-v2/school-today.css';
import './admin-v2/class-page.css';
import './admin-v2/catalog-pages.css';
import './admin-v2/teacher-today.css';
import { ClassBrowser } from './ClassBrowser';
import { classBrowserEn } from '../../i18n/class-browser.en';
import { classBrowserTh } from '../../i18n/class-browser.th';
import { NO_BROWSER_FILTER, type BrowserFilter } from './classBrowserModel';
import {
  addPupilWithoutLogin, classLabel, dateRange, describedByFor, freezeConfirmText, freezeRunOptions, isAlgonova, pupilChoice, shortRef, teacherIncomeShown, teacherOptionText, weeklyText,
  type PendingPupil,
} from './classFacts';

// D4 (Owner, 29 Sep): the four branches; classes and rooms share this canonical text (K3).
const BRANCHES = ['Samyan', 'Pinklao', 'Ekkamai', 'Online'] as const;
const TEACHER_CLASS_BUTTONS = 12;

type AddMode = keyof typeof classPageEn.modes;
type Card = { username: string; temporary_password: string };
/** A form's own error or confirmation, shown next to its button (Claude 02:18 R9 P3 #6). */
type FormNote = { form: 'create' | 'manage' | 'pupil'; kind: 'error' | 'ok'; text: string; field?: 'code' | 'name' | 'teacher' };
// P4·C review 4-5: each one-time code keeps where it was made ('add' = the add-pupils form, else the pupil's id), so the new
// Overview shows it there instead of at the top of the page.
const NO_CARDS = { classId: '', list: [] as Card[], at: '' }, NO_PARENT_LINK = { classId: '', at: '' };
type Run = (fn: () => PromiseLike<{ error: { code?: string; message?: string } | null }>, success?: string, options?: ActionOptions) => Promise<boolean>;

export function ClassesTab({ data, run, admin, preview = false }: { data: OpsData; run: Run; admin: boolean; preview?: boolean }) {
  const auth = useAuth();
  // C4 (Claude 30 Sep 07:46): the staff still to replace the card password. Before C4 is installed the function is
  // missing, and then there is neither the list nor New card.
  const pending = useQuery({
    queryKey: ['staff-password-pending', auth.profile?.org_id], enabled: admin, staleTime: 0, retry: false,
    queryFn: async () => { const result = await rpc('staff_password_pending', {}); if (result.error) throw result.error; return pendingRows(result.data); },
  });
  const [newCard, dispatchNewCard] = useReducer(newCardReducer, NO_NEW_CARD);
  const newCardErrorRef = useRef<HTMLParagraphElement>(null);
  const staffSummary = useRef<HTMLElement>(null);
  const pendingHeading = useRef<HTMLHeadingElement>(null);
  const pendingRetryBlock = useRef<HTMLDivElement>(null);
  // Where the pending list's Retry sends focus once its read ends (runPendingRetry); a counter, as focusField below.
  const [pendingFocus, setPendingFocus] = useState<{ target: 'heading' | 'retry'; n: number } | null>(null);
  // True while the Retry's own read runs: its button is disabled and the list's loading text shows (Claude 12:03 P3 #10).
  const [pendingRetrying, setPendingRetrying] = useState(false);
  const staffActor = useRef(auth.session?.user.id);
  staffActor.current = auth.session?.user.id;
  useEffect(() => { dispatchNewCard({ type: 'actorChanged' }); }, [auth.session?.user.id]);
  useEffect(() => { if (newCard.error) newCardErrorRef.current?.focus(); }, [newCard.error]);
  const copy = useOpsCopy();
  const locale = auth.locale;
  const detailCopy = locale === 'en' ? classDetailsEn : classDetailsTh;
  const [params] = useSearchParams();
  const location = useLocation();
  const accountTarget = admin ? params.get('account') : null;
  const focusedAccount = useRef('');
  useEffect(() => {
    const key = `${location.key}:${accountTarget}`;
    if (!accountTarget) { focusedAccount.current = ''; return; }
    if (focusedAccount.current !== key && focusAuditAccount(accountTarget)) focusedAccount.current = key;
  });
  const navigate = useNavigate();
  const [classId, setClassId] = useState(params.get('class') ?? '');
  const t = locale === 'en' ? workflowEn : workflowTh;
  const base = admin ? '/admin' : '/teach';
  // One-time codes live only in memory, with the class they were made for (Claude 02:18 R9 P3 #8).
  const [cards, setCards] = useState(NO_CARDS);
  // The open one-step parent panel (link-parent), with the class it was opened in; its card lives inside the panel.
  const [parentLink, setParentLink] = useState(NO_PARENT_LINK);
  const [declining, setDeclining] = useState(false);
  const [declineError, setDeclineError] = useState('');
  const [declineCloses, setDeclineCloses] = useState(0);
  // R9: the class search lives in this component's state only, never in the URL (7.6).
  const [filter, setFilter] = useState<BrowserFilter>(NO_BROWSER_FILTER);
  const [browsing, setBrowsing] = useState(!params.get('class') && location.hash !== '#accounts');
  const [detailFocus, setDetailFocus] = useState(0);
  // New class page (M1): the section a tab click picked, the add-pupils way and the per-lesson columns.
  const [picked, setPicked] = useState<{ classId: string; hash: string; section: string } | null>(null);
  const [addMode, setAddMode] = useState<AddMode>('existing');
  const [perLesson, setPerLesson] = useState(false);
  useEffect(() => { if (admin && !accountTarget) focusAdminDestination(location.hash); }, [admin, accountTarget, location.hash, classId, browsing]);
  // The "Add pupil (no login)" attempt in progress: its new: ref belongs to one name in one class (P3 #9).
  const [pendingPupil, setPendingPupil] = useState<PendingPupil | null>(null);
  const [note, setNote] = useState<FormNote | null>(null);
  // M6b: a row action asks inside the row (admin workspace and teachers) instead of a browser pop-up.
  const [ask, setAsk] = useState<{ row: string; text: string; ok: string; field?: boolean; go: (value: string) => void } | null>(null);
  const askFrom = useRef<HTMLElement | null>(null);
  const ids = useId();
  // Card a3-classes: first, last and next meeting per class, read only for the new admin view.
  const meetings = useClassMeetings(admin && preview), today = bangkokToday();
  const declineLauncher = useRef<HTMLButtonElement>(null);
  const classHeading = useRef<HTMLHeadingElement>(null);
  const committedDecline = useRef<string | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const pupilName = useRef<HTMLInputElement>(null);
  const createName = useRef<HTMLInputElement>(null);
  const createCode = useRef<HTMLInputElement>(null);
  const manageCode = useRef<HTMLInputElement>(null);
  const manageTeacher = useRef<HTMLSelectElement>(null);
  const manageSave = useRef<HTMLButtonElement>(null);
  const addExisting = useRef<HTMLButtonElement>(null);
  // Card a4-classpage: the head's main button opens these two disclosures on Overview.
  const editDetails = useRef<HTMLDetailsElement>(null);
  const changeCourse = useRef<HTMLDetailsElement>(null);
  const courseSummary = useRef<HTMLElement>(null);
  // The field to focus after a form's outcome. The page disables its fieldset while a write runs, so focus() only
  // works after the commit that enables it again: a counter drives a layout effect (Claude 04:25 R9 P3 #1).
  type FocusTarget = 'pupil' | 'createName' | 'createCode' | 'manageCode' | 'manageTeacher' | 'manageSave' | 'addExisting' | 'courseSummary';
  const [focusField, setFocusField] = useState<{ field: FocusTarget; n: number } | null>(null);
  const focusAfter = (field: FocusTarget) => setFocusField((old) => ({ field, n: (old?.n ?? 0) + 1 }));
  const closeDecline = () => { setDeclining(false); setDeclineCloses(count => count + 1); };
  // Focus in the commit that removes the dialog: a frame queued at close can run before it and find
  // the inert launcher. After a refreshed decline the launcher is gone and the class heading takes focus.
  useLayoutEffect(() => { if (declineCloses) (declineLauncher.current ?? classHeading.current)?.focus(); }, [declineCloses]);
  useLayoutEffect(() => {
    if (!focusField) return;
    ({ pupil: pupilName, createName, createCode, manageCode, manageTeacher, manageSave, addExisting, courseSummary })[focusField.field].current?.focus();
  }, [focusField]);
  // P4·C setup band: after Next switches the tab, the place that does the step takes focus (after the commit that shows it).
  const [setupFocus, setSetupFocus] = useState<{ id: string; n: number } | null>(null);
  // P4·C Overview: the open way to add pupils, the open Class details editor and the pupil the band's Next leads to.
  // undefined = not chosen yet: a class opened at #accounts (the wizard's Add pupils) opens its add form by itself.
  const [adding, setAdding] = useState<AddWay | null | undefined>(undefined);
  const [editing, setEditing] = useState<ClassEditor | null>(null);
  const [highlightPupil, setHighlightPupil] = useState<string | undefined>(undefined);
  useLayoutEffect(() => {
    if (!setupFocus) return;
    const target = document.getElementById(setupFocus.id);
    target?.focus();
    target?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [setupFocus]);
  useEffect(() => {
    setClassId(previous => params.get('class') ?? (location.hash === '#accounts' ? previous : ''));
    setBrowsing(!params.get('class') && location.hash !== '#accounts');
  }, [params, location.hash]);
  useLayoutEffect(() => {
    if (detailFocus) { classHeading.current?.focus(); classHeading.current?.scrollIntoView({ block: 'start' }); }
  }, [detailFocus]);

  const visibleClasses = data.classes
    .filter(c => admin || (hasClassTeacherAccess(c, auth.session?.user.id) && (['active','paused'].includes(c.status) || c.declined_at)))
    .sort((a, b) => {
      const rank = (c: typeof a) => c.declined_at ? 0 : admin && c.needs_admin_review === true ? 2 : 1;
      return rank(b) - rank(a);
    });
  const shownClasses = visibleClasses;
  // A deliberately opened detail survives edits that move it out of the browser filter.
  const selected = visibleClasses.find((c) => c.id === classId)
    ?? (!admin || (!classId && location.hash === '#accounts') ? shownClasses[0] : undefined);
  // One-time codes, form notes and a started decline go when the class shown or the user changes (P3 #8).
  useEffect(() => { setCards(NO_CARDS); setParentLink(NO_PARENT_LINK); setDeclining(false); setDeclineError(''); setNote(null); setAsk(null); committedDecline.current = null;
    setAdding(undefined); setEditing(null); setHighlightPupil(undefined); }, [selected?.id, auth.session?.user.id]);
  // Teachers' "Student accounts" link: keep the roster in view while the class page settles (fix request B).
  const rosterShown = !!selected;
  useEffect(() => {
    const roster = !admin && location.hash === '#accounts' && rosterShown ? document.getElementById('accounts') : null;
    return roster ? holdInView(roster) : undefined;
  }, [admin, location.hash, location.key, rosterShown]);
  const algonova = isAlgonova(selected);
  const declined = !!selected?.declined_at;
  useLayoutEffect(() => {
    if (!declined || committedDecline.current !== selected?.id) return;
    // The write can succeed while its refresh fails. On a later successful Retry,
    // the warning/launcher disappears after the dialog's close effect already ran.
    // Restore focus once for this committed decline, unless the user moved elsewhere.
    committedDecline.current = null;
    if (document.activeElement === document.body) classHeading.current?.focus();
  }, [selected?.id, declined]);
  const pendingReview = selected?.needs_admin_review === true && !declined;
  const canManageAccounts = !declined && (admin || !pendingReview);
  const teachers = data.profiles.filter((p) => p.status === 'active' && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'));
  // The class code, branch and platform fields appear once the backend has the ops-first columns (K1-K3).
  const opsFirst = data.classes.some((c) => Object.hasOwn(c, 'learning_platform'));
  const invalid = (form: FormNote['form'], field: FormNote['field']) => note?.form === form && note.kind === 'error' && note.field === field ? true : undefined;
  // Each form has its own IDs, so the Create and Manage forms never share one (P3 #5). Codes are saved in lower case.
  const classFields = (form: 'create' | 'manage', current?: typeof selected) => opsFirst && <>
    <label className="ops-field">{copy.classCode}
      <input ref={form === 'create' ? createCode : manageCode} name="code" maxLength={60} pattern="[A-Za-z0-9][A-Za-z0-9._\-]*" title={copy.classCodeTitle} defaultValue={current?.code ?? ''} autoComplete="off"
        aria-describedby={describedByFor(ids, form, `${ids}-${form}-code-help`, note?.field === 'teacher' ? null : note)} aria-invalid={invalid(form, 'code')} />
      <small id={`${ids}-${form}-code-help`} className="ops-muted">{copy.classCodeHelp}</small>
    </label>
    <label className="ops-field">{copy.classBranch}
      <select name="branch" defaultValue={current?.branch ?? ''}>
        <option value="">{copy.noBranch}</option>
        {[...new Set([...BRANCHES, ...(current?.branch ? [current.branch] : [])])].map((b) => <option key={b} value={b}>{b}</option>)}
      </select>
    </label>
    <label className="ops-field">{copy.classPlatform}
      <select name="learning_platform" defaultValue={current?.learning_platform ?? 'algonova'}>
        <option value="algonova">{copy.learnsOnAlgonova}</option>
        <option value="ours">{copy.platformOurs}</option>
      </select>
    </label>
  </>;
  const classValues = (f: FormData) => opsFirst ? {
    code: String(f.get('code') ?? '').trim().toLowerCase() || null, branch: String(f.get('branch') ?? ''),
    learning_platform: String(f.get('learning_platform') ?? 'algonova'),
  } : {};
  /** Runs a form's write and shows its outcome next to its button; 23505 marks the code field (P3 #6). */
  const submitForm = (form: FormNote['form'], work: () => PromiseLike<{ error: unknown }>, success: string,
    explain: (error: unknown) => string = (error) => friendlyError(error, copy), element?: HTMLFormElement) => {
    setNote(null);
    const box: { failure?: unknown } = {};
    void run(async () => {
      try {
        const result = await work();
        if (result.error) box.failure = result.error;
        return result as { error: { code?: string; message?: string } | null };
      } catch (error) { box.failure = error; throw error; }
    }, success, { showFailureMessage: false }).then((ok) => {
      const duplicate = !ok && (box.failure as { code?: unknown } | undefined)?.code === '23505';
      const teacherRefused = !ok && form === 'manage' && ['Teacher not eligible for course', 'Class teacher not allowed'].includes(String((box.failure as { message?: unknown } | undefined)?.message));
      setNote(ok ? { form, kind: 'ok', text: success } : { form, kind: 'error', text: explain(box.failure ?? {}), field: duplicate ? 'code' : teacherRefused ? 'teacher' : undefined });
      // A created class leaves an empty form, so a second Enter cannot create it twice (Claude 06:21 web #1). Focus: the
      // code on a duplicate, else the class name after Create, else Manage's Save button (web #2).
      if (ok && form === 'create') element?.reset();
      if (duplicate) focusAfter(form === 'create' ? 'createCode' : 'manageCode');
      else if (teacherRefused) focusAfter('manageTeacher');
      else focusAfter(form === 'create' ? 'createName' : 'manageSave');
    });
  };
  const formNote = (form: FormNote['form']) => note?.form === form && (
    <p id={`${ids}-${form}-note`} className={note.kind === 'error' ? 'ops-flag ops-form-note' : 'ops-muted ops-form-note'} role={note.kind === 'error' ? 'alert' : 'status'}>{note.text}</p>
  );
  const newClass = admin ? <QuickClassCreate preview={preview} key={auth.session?.user.id} teachers={teachers} data={data} onCreated={(id, chosenDates, plan) => {
    setClassId(id); setBrowsing(false); navigate(chosenDates ? chosenDateBookingUrl(id) : base + '/classes?class=' + encodeURIComponent(id), { replace: true, state: plan ? { setupPlan: { classId: id, meetings: plan } } : undefined }); setDetailFocus(n => n + 1);
    void run(async () => ({ error: null }), copy.saved);
  }} /> : null;
  const openClass = (id: string, hash = '') => { setClassId(id); setBrowsing(false); navigate(`${base}/classes?class=${encodeURIComponent(id)}${hash}`, { replace: true }); setDetailFocus(n => n + 1); };
  const finder = admin ? <ClassBrowser preview={preview} meetings={meetings} key="finder" classes={visibleClasses} data={data} filter={filter} onFilter={setFilter}
    selected={selected} browsing={browsing || !selected} searchRef={searchInput}
    onOpen={id => openClass(id)} /> : null;
  // The confirm names the person (Claude 05:07 P3). A failed pause or resume may have half happened (the account
  // paused, its sign-in not yet blocked), so it says so and reloads, instead of 'nothing was saved'.
  const pc = locale === 'en' ? classPageEn : classPageTh, plCopy = locale === 'en' ? parentLinkEn : parentLinkTh;
  // The switched-off admin view keeps the browser's confirm and prompt (the W4 and workflow specs accept those dialogs).
  const inline = preview || !admin;
  const askFirst = (row: string, text: string, ok: string, go: (value: string) => void, field?: boolean) => {
    if (!inline) {
      const value = field ? window.prompt(text) : window.confirm(text) ? '' : null;
      if (value !== null) go(value);
      return;
    }
    askFrom.current = document.activeElement as HTMLElement | null;
    setAsk({ row, text, ok, field, go });
  };
  const askView = (row: string) => ask?.row === row && <InlineAsk key={ask.text} text={ask.text} ok={ask.ok} cancel={pc.askCancel} field={ask.field}
    onOk={(value) => { setAsk(null); ask.go(value); }} onCancel={() => { setAsk(null); askFrom.current?.focus(); }} />;
  const toggleFreeze = (userId: string, frozen: boolean) => {
    askFirst(userId, freezeConfirmText(copy, frozen, String(data.profiles.find((p) => p.id === userId)?.display_name ?? '')), frozen ? copy.freeze : copy.unfreeze,
      () => void run(async () => {
        await edge('freeze-account', { user_id: userId, frozen });
        return { error: null };
      }, copy.saved, freezeRunOptions(copy, frozen)));
  };
  // New card (C4; Claude 30 Sep 07:46 REQUEST): the confirm names the teacher, and the card shows once, in this
  // component's state only. The pending list is reloaded after each New card and each new teacher account.
  const giveNewCard = (userId: string, name: string) => askFirst(userId, copy.newCardConfirm(name), copy.newCard,
    () => void runNewCard({ state: newCard, confirm: () => true, call: edge,
      dispatch: dispatchNewCard, refetch: () => pending.refetch(), actorNow: () => staffActor.current, copy }, userId, name));
  const pendingShown = pendingView(pending);
  // After a Retry, focus goes to the list's heading when it loaded, else back to the Retry block (Claude 08:39 P3 #6,
  // 09:59 P3 #4). Only the Retry's own read moves focus, once, and only if focus is still on the Retry, its block or the
  // body, so a new card that appeared during a slow read keeps it (12:03 P3 #9).
  useLayoutEffect(() => {
    if (pendingFocus) (pendingFocus.target === 'heading' ? pendingHeading : pendingRetryBlock).current?.focus();
  }, [pendingFocus]);
  const retryPending = () => void runPendingRetry({ refetch: () => pending.refetch(), busy: setPendingRetrying,
    focusFree: () => focusStillOnRetry(document, pendingRetryBlock.current),
    focus: (target) => setPendingFocus((old) => ({ target, n: (old?.n ?? 0) + 1 })) });
  // Teacher accounts (Claude 30 Sep 03:13 R14 P2 #2; DATA_RULES 27): a teacher who leaves or loses a phone is paused the
  // same day. freeze-account refuses the admin's own account, so that row has no buttons.
  // Q-STEP1-1 (a): the row whose last day is saving (one write per press), and the row whose date is half typed.
  const [lastDayBusy, setLastDayBusy] = useState<string | null>(null), [lastDayBad, setLastDayBad] = useState<string | null>(null);
  const [lastDayNote, setLastDayNote] = useState<{ id: string; error: boolean; text: string } | null>(null), queryClient = useQueryClient();
  const staff = data.profiles.filter((p) => ['active', 'frozen'].includes(p.status) && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'))
    .sort((a, b) => String(a.display_name ?? '').localeCompare(String(b.display_name ?? ''), 'th'));
  const staffPanel = admin && staff.length > 0 ? (
    <details className="ops-panel">
      <summary ref={staffSummary}>{copy.staffAccounts}</summary>
      <p className="ops-muted ops-staff-help">{copy.staffAccountsHelp}</p>
      <p className="ops-muted ops-staff-help">{copy.staffLostPhoneHelp}</p>
      {(pendingShown === 'loading' || (pendingShown === 'retry' && pendingRetrying)) && <p role="status" className="ops-muted ops-staff-help">{copy.pendingLoading}</p>}
      {pendingShown === 'retry' && <div ref={pendingRetryBlock} tabIndex={-1} role="alert" aria-busy={pendingRetrying || undefined} className="ops-flag ops-staff-pending"><p>{copy.pendingError}</p>
        <button type="button" disabled={pendingRetrying} onClick={retryPending}>{copy.retry}</button></div>}
      {pendingShown === 'list' && <section className="ops-staff-pending" aria-labelledby={`${ids}-pending`}>
        <h3 id={`${ids}-pending`} ref={pendingHeading} tabIndex={-1}>{copy.pendingTitle(pending.data!.length)}</h3>
        {pending.data!.length > 0 && <ul>{pending.data!.map((row) => <li key={row.user_id}>{row.display_name}</li>)}</ul>}
      </section>}
      <ul className="ops-staff-list">
        {staff.map((p) => {
          // Owner decision (a), 30 Sep: an admin's row has an 'Admin' badge and no buttons; freeze-account refuses an admin
          // target (403 admin_target), and only the Owner pauses an admin, in the Supabase dashboard.
          const paused = p.status === 'frozen', self = p.id === auth.session?.user.id;
          const isAdmin = data.user_roles.some((r) => r.user_id === p.id && r.role === 'admin');
          return (
            <li key={p.id} id={`account-${p.id}`} tabIndex={-1}>
              <span><strong>{p.display_name}</strong> <span className="ops-badge" data-status={paused ? 'paused' : 'active'}>{paused ? copy.frozen : copy.accountActive}</span>
                {isAdmin && <> <span className="ops-badge" data-status="admin">{copy.adminBadge}</span></>}</span>
              {!self && !isAdmin && <div className="ops-student-actions" role="group" aria-label={`${copy.actions}: ${p.display_name}`}>
                {canGiveNewCard(pending.isSuccess, { self, isAdmin }) && <button type="button" disabled={newCard.busy !== null}
                  onClick={() => void giveNewCard(p.id, String(p.display_name ?? ''))}>{newCard.busy === p.id ? copy.newCardBusy : copy.newCard}</button>}
                {/* No pause or resume while a new card is being made (Claude 08:39 P3 #6). */}
                <button type="button" disabled={newCard.busy !== null} onClick={() => toggleFreeze(p.id, !paused)}>{paused ? copy.unfreeze : copy.freeze}</button>
                {paused && <span className="ops-pause-again">
                  <button type="button" className="ops-quiet" disabled={newCard.busy !== null} aria-describedby={`${ids}-staff-again-${p.id}`} onClick={() => toggleFreeze(p.id, true)}>{copy.pauseAgain}</button>
                  <small id={`${ids}-staff-again-${p.id}`} className="ops-muted">{copy.pauseAgainStaffHelp}</small>
                </span>}
              </div>}
              {/* Q-STEP1-1 (a), Owner 27 Oct 09:27: the leaver's last day starts the 3-day countdown on sent-back reports. */}
              {!self && !isAdmin && <form className="ops-staff-last-day" noValidate onSubmit={(e) => {
                e.preventDefault();
                if (lastDayBusy) return;
                const form = e.currentTarget, input = form.elements.namedItem('last_day') as HTMLInputElement;
                // A half-typed date reads as '' (Relief 10:21 minor 1), so it must never clear the saved day.
                if (input.validity.badInput) { setLastDayBad(p.id); input.focus(); return; }
                setLastDayBad(null); setLastDayNote(null);
                // Only the field is keyed on the saved day, so focus stays on Save; a failed save shows the saved day again.
                void saveLastDay({ call: () => rpc('set_staff_last_day', { p_user: p.id, p_day: input.value || null }),
                  busy: (on) => setLastDayBusy(on ? p.id : null), refetch: () => queryClient.invalidateQueries({ queryKey: ['operations'] }),
                  done: (error) => { if (error) form.reset(); setLastDayNote({ id: p.id, error: !!error, text: error ? friendlyError(error, copy) : copy.saved }); } });
              }}>
                <label>{copy.lastDay} <input key={String(p.last_day ?? '')} type="date" name="last_day" defaultValue={String(p.last_day ?? '')}
                  aria-label={`${copy.lastDay}: ${p.display_name}`} aria-invalid={lastDayBad === p.id || undefined}
                  aria-describedby={`${lastDayBad === p.id ? `${ids}-last-day-bad-${p.id} ` : ''}${ids}-last-day-${p.id}`}
                  onInput={() => { if (lastDayBad === p.id) setLastDayBad(null); }} /></label>
                <button type="submit" aria-disabled={lastDayBusy !== null || undefined} aria-label={`${lastDayBusy === p.id ? copy.lastDaySaving : copy.lastDaySave}: ${p.display_name}`}>{lastDayBusy === p.id ? copy.lastDaySaving : copy.lastDaySave}</button>
                {lastDayBad === p.id && <small id={`${ids}-last-day-bad-${p.id}`} role="alert" className="ops-flag">{copy.lastDayBad}</small>}
                {lastDayNote && lastDayNote.id === p.id && <small role={lastDayNote.error ? 'alert' : 'status'} className={lastDayNote.error ? 'ops-flag' : undefined}>{lastDayNote.text}</small>}
                <small id={`${ids}-last-day-${p.id}`} className="ops-muted">{copy.lastDayHelp}</small>
              </form>}
              {askView(p.id)}
            </li>
          );
        })}
      </ul>
      {newCard.error && <p ref={newCardErrorRef} tabIndex={-1} role="alert" className="ops-flag">{newCard.error}</p>}
      {newCard.card && <StaffCardView card={newCard.card} heading={copy.newCardDone(newCard.card.name)} help={copy.newCardHelp}
        labels={{ email: copy.cardEmail, password: copy.cardPassword, print: copy.printCard, clear: copy.clearCard }}
        onClear={() => { dispatchNewCard({ type: 'clear' }); staffSummary.current?.focus(); }} />}
    </details>
  ) : null;
  // Keyed, like the finder and the new-class form, so React keeps each by identity in both paths (Claude 04:25 #5).
  const accounts = admin ? <Fragment key="accounts"><TeacherAccounts onCreated={() => { void pending.refetch(); return run(async () => ({ error: null })); }} />{staffPanel}<ParentPasswordCards data={data} accountTarget={!preview ? accountTarget : null} /></Fragment> : null;
  // Browse, empty and detail paths keep the same keyed browser/create/accounts order.
  // Filtering preserves the search field and one-time teacher cards; opening/back keeps browser state.
  // The new admin view (M1): one job per view. The list leads; New class and Teacher accounts open from their existing
  // anchors as views of their own, kept mounted (hidden) so one-time cards and drafts survive. Families has its own page.
  const v2 = admin && preview;
  const view = location.hash === '#class-setup' ? 'setup' : location.hash === '#staff-accounts' ? 'accounts' : 'list';
  const attention = v2 ? classAttention(visibleClasses, data, today, meetings) : [];
  // T1 P4·C: the class page's setup band (Lessons, Pupils, Parents, Class details) with one Next, for a live class.
  const classPupilIds = data.class_members.filter(m => m.class_id === selected?.id).map(m => String(m.student_id));
  const parentLinkRows = useClassParentLinks(selected?.id, classPupilIds, admin && !!selected && !browsing);
  const teacherParents = useTeacherParentStatus(selected?.id, !admin && !browsing && !declined);
  const parentTarget = params.get('link-parent');
  const targetEligible = !!parentTarget && classPupilIds.includes(parentTarget) && data.student_profiles.some(p => p.user_id === parentTarget)
    && data.profiles.some(p => p.id === parentTarget && p.status === 'active');
  useEffect(() => {
    if (admin && canManageAccounts && selected?.id && !browsing && targetEligible && parentTarget) {
      setParentLink({ classId: selected.id, at: parentTarget });
    }
  }, [admin, canManageAccounts, selected?.id, browsing, targetEligible, parentTarget, location.key]);
  const setupState = useClassSetup({ data, classId: selected?.id, algonova, teacherId: selected?.teacher_id, weeklyPattern: selected?.weekly_pattern, parentLinks: parentLinkRows.data,
    active: v2 && !browsing && !!selected && !declined && !pendingReview && selected.status === 'active' });
  const parentLinksError = parentLinkRows.isError && <div role="alert" className="ops-flag">
    <p>{plCopy.linksLoadError}</p>
    <button type="button" disabled={parentLinkRows.isFetching} onClick={() => void parentLinkRows.refetch()}>{copy.retry}</button>
  </div>;
  const backToList = <Link className="admin-classes-back" to={`${base}/classes`}><ArrowLeft size={18} aria-hidden="true" />{pc.back}</Link>;
  const jumps: [typeof Users, string, string, string][] = [
    [FileClock, (locale === 'en' ? classRegisterEn : classRegisterTh).tab, pc.tiles.register, `${base}/classes?view=register`],
    [KeyRound, t.areaAccounts, pc.tiles.accounts, `${base}/classes#staff-accounts`],
    [Heart, (locale === 'en' ? schoolShellEn : schoolShellTh).families, pc.tiles.families, `${base}/families`],
  ];
  const v2Areas = (hidden: boolean) => <div key="areas" className="ops-class-areas admin-classes" hidden={hidden}>
    <div className="admin-classes-list" data-area="classes" hidden={view !== 'list'}>
      <div className="admin-classes-head"><p>{pc.listLine(visibleClasses.length, attention.length)}</p>
        <Link className="admin-classes-primary" to={`${base}/classes#class-setup`}><Plus size={18} aria-hidden="true" />{pc.newClass}</Link></div>
      <ClassAttentionBand items={attention} today={today} locale={locale} id={ids} onOpen={openClass} />
      {finder}
      <nav className="school-today school-today-jumps" aria-labelledby={`${ids}-jumps`}>
        <h2 id={`${ids}-jumps`}>{pc.goTo}</h2>
        <ul>{jumps.map(([Icon, title, line, to]) => <li key={to}><Link to={to}>
          <Icon size={22} aria-hidden="true" /><span><strong>{title}</strong><small>{line}</small></span><ArrowRight size={18} aria-hidden="true" />
        </Link></li>)}</ul>
      </nav>
    </div>
    <section id="class-setup" className="ops-class-area" data-area="new" aria-labelledby={`${ids}-area-new`} hidden={view !== 'setup'}>
      <ClassWizard key={auth.session?.user.id} data={data} locale={locale} headingId={`${ids}-area-new`} onOpenClass={openClass}
        back={backToList} active={!hidden && view === 'setup'}
        // A quiet reload: run() would set the page busy and disable its fieldset, which greyed out "Add pupils" on the
        // done screen for ~250 ms right after Create (P4 finish probe). The wizard already refreshes calendar and meetings.
        onCreated={() => void queryClient.invalidateQueries({ queryKey: ['operations'] })} /></section>
    <section id="staff-accounts" className="ops-class-area" data-area="accounts" aria-labelledby={`${ids}-area-accounts`} hidden={view !== 'accounts'}>
      {backToList}<h2 id={`${ids}-area-accounts`}><KeyRound size={20} aria-hidden="true" />{t.areaAccounts}</h2><p className="ops-muted">{t.areaAccountsHelp}</p>
      <TeacherAccounts onCreated={() => { void pending.refetch(); return run(async () => ({ error: null })); }} />{staffPanel}</section>
  </div>;
  const areas = (hidden: boolean) => v2 ? v2Areas(hidden) : admin ? <div key="areas" className="ops-class-areas" hidden={hidden}>
    <section className="ops-class-area" data-area="classes" aria-labelledby={`${ids}-area-classes`}>
      <h2 id={`${ids}-area-classes`}><Users size={20} aria-hidden="true" />{t.areaClasses}</h2><p className="ops-muted">{t.areaClassesHelp}</p>{finder}</section>
    <section id="class-setup" className="ops-class-area" data-area="new" aria-labelledby={`${ids}-area-new`}>
      <h2 id={`${ids}-area-new`}><Plus size={20} aria-hidden="true" />{t.areaNew}</h2><p className="ops-muted">{t.areaNewHelp}</p>{newClass}</section>
    <section id="staff-accounts" className="ops-class-area" data-area="accounts" aria-labelledby={`${ids}-area-accounts`}>
      <h2 id={`${ids}-area-accounts`}><KeyRound size={20} aria-hidden="true" />{t.areaAccounts}</h2><p className="ops-muted">{t.areaAccountsHelp}</p>{accounts}</section>
  </div> : null;
  if (!selected || (admin && browsing)) return <>{areas(false)}
    {!admin && <p key="picker">{copy.noClasses}</p>}</>;
  const current = selected.id;
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const roster = data.class_members.filter((m) => m.class_id === current);
  // Pupils with a login and pupils without one (roster_only) can join a class; a paused account cannot. The choices
  // are sorted by name in Thai order, and a pupil without a login says so (P3 #3).
  const availableStudents = data.student_profiles.filter(s => !roster.some(m => m.student_id === s.user_id)
    && data.profiles.some(p => p.id === s.user_id && ['active', 'roster_only'].includes(p.status)))
    .map((s) => ({ id: s.user_id as string, label: pupilChoice(s.user_id, data, copy.noLogin) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'th'));
  const hasCourses = data.class_courses.some((c) => c.class_id === current);
  const refOf = (id: string) => shortRef(data.person_refs?.find((r) => r.person_id === id)?.source_ref);
  // An Algonova class keeps its lessons and progress on learn.algonova.id (7.6): none are shown here.
  const lessons = algonova ? [] : classLessons(data, current);

  const resetPassword = (studentId: string, username: string) => {
    if (!canManageAccounts) return;
    askFirst(studentId, copy.resetConfirm, copy.resetPassword, () => void run(async () => {
      const r = await edge('reset-student-password', { student_id: studentId });
      setCards({ classId: current, list: [{ username, temporary_password: r.temporary_password }], at: studentId });
      return { error: null };
    }));
  };
  // Owner #10775 / #11777: an admin makes and links the parent account in the pupil's row (link-parent); no invite code.
  const openParentLink = (studentId: string) => {
    if (!canManageAccounts || !admin) return;
    setAsk(null); setParentLink({ classId: current, at: studentId });
  };
  const parentPanel = (studentId: string) => admin && canManageAccounts && parentLink.classId === current && parentLink.at === studentId && <LinkParentPanel
    key={`${auth.session?.user.id}:${current}:${studentId}`} studentId={studentId} child={name(studentId)} locale={locale} signInUrl={`${window.location.origin}/login`}
    call={body => edge('link-parent', body)}
    onLinked={answer => {
      const key = classParentLinksKey(auth.session?.user.id, auth.profile?.org_id, current, classPupilIds);
      // A read started before the write must not replace the confirmed link.
      void queryClient.cancelQueries({ queryKey: key, exact: true });
      queryClient.setQueryData<Row[]>(key, rows => [
        ...(rows ?? []).filter(row => row.student_id !== studentId || row.guardian_id !== answer.parent_id),
        { student_id: studentId, guardian_id: answer.parent_id, verified_at: new Date().toISOString(), display_name: answer.display_name },
      ]);
      for (const prefix of ['class-parent-links', 'class-parent-names', 'operations', 'family-attention', 'parent-card-links']) {
        void queryClient.invalidateQueries({ queryKey: [prefix] });
      }
    }}
    onClose={() => {
      setParentLink(NO_PARENT_LINK);
      if (parentTarget) {
        const search = new URLSearchParams(params); search.delete('link-parent');
        navigate({ search: search.toString(), hash: location.hash }, { replace: true });
      }
      (document.getElementById(`pupil-${studentId}`) ?? document.getElementById(`account-${studentId}`))?.focus();
    }} />;
  const addPupil = (form: HTMLFormElement) => {
    const displayName = String(new FormData(form).get('display_name') ?? '').trim();
    if (!displayName) { setNote({ form: 'pupil', kind: 'error', text: copy.pupilNameRequired, field: 'name' }); focusAfter('pupil'); return; }
    setNote(null);
    const box: { result?: Awaited<ReturnType<typeof addPupilWithoutLogin>> } = {};
    void run(async () => {
      // E5 records the pupil (no login) under the attempt's new: ref; the class membership is an ordinary admin write.
      const result = await addPupilWithoutLogin({
        pending: pendingPupil, classId: current, name: displayName,
        record: async (ref, name) => {
          const recorded = await edge('bulk-people', { people: [{ source_ref: ref, display_name: name }] });
          const person = recorded.people?.[0]?.person_id;
          return typeof person === 'string' ? person : null;
        },
        join: async (person) => (await getSupabaseClient()).from('class_members')
          .upsert({ org_id: auth.profile!.org_id, class_id: current, student_id: person }, { onConflict: 'org_id,class_id,student_id', ignoreDuplicates: true }),
      });
      box.result = result;
      setPendingPupil(result.pending);
      return { error: result.outcome === 'added' ? null : (result.error ?? { code: 'edge_failed' }) as { code?: string } };
    }, copy.pupilAdded, { showFailureMessage: false }).then((ok) => {
      focusAfter('pupil');
      if (ok) { form.reset(); setNote({ form: 'pupil', kind: 'ok', text: copy.pupilAdded }); return; }
      setNote({ form: 'pupil', kind: 'error', text: box.result?.outcome === 'recorded' ? copy.pupilRecordedOnly : friendlyError(box.result?.error ?? {}, copy) });
    });
  };

  const crumb = <div className="ops-class-crumb">
    <button type="button" onClick={() => { setBrowsing(true); navigate(`${base}/classes`, { replace: true }); }}><ArrowLeft size={18} aria-hidden="true" />{(locale === 'en' ? classBrowserEn : classBrowserTh).back}</button>
    {!v2 && <span className="ops-class-kicker">{t.managing}</span>}
  </div>;
  const heading = <div className="ops-class-heading"><h2 ref={classHeading} tabIndex={admin || declined ? -1 : undefined}>{selected.name}</h2>
    <div className="ops-class-badges">
    <span className="ops-badge" data-status={selected.status}>{selected.status === 'active' ? t.active : selected.status === 'paused' ? t.paused : t.archived}</span>
    {pendingReview && <span className="ops-badge" data-status="pending-review">{t.reviewPending}</span>}
    {declined && <span className="ops-badge" data-status="declined">{t.classDeclined}</span>}
    {algonova && <span className="ops-badge" data-status="algonova">{copy.learnsOnAlgonova}</span>}
  </div></div>;
  const algonovaNote = algonova && <p className="ops-muted ops-class-note">{admin || teacherIncomeShown() ? copy.algonovaHelp : copy.algonovaHelpNoPay}</p>;
  const reviewBlock = pendingReview && <section className="ops-class-review" aria-label={t.reviewPending}>
    <div><strong>{t.reviewPending}</strong><p>{admin ? t.reviewAdminHelp : t.reviewTeacherHelp}</p></div>
    {admin && <div className="ops-toolbar"><button type="button" className="primary" onClick={() => {
      // Keep this class selected when confirmation changes its position in the picker.
      setClassId(current);
      void run(async () => {
        const client = await getSupabaseClient();
        return client.from('classes').update({ needs_admin_review: false })
          .eq('id', current).eq('org_id', auth.profile!.org_id).eq('needs_admin_review', true)
          .select('id').single();
      }, t.reviewConfirmed);
    }}>{t.confirmClass}</button>
      {/* 082000 and 083000 install atomically. Hide the action on an older
          backend that has not returned the new class-state columns yet. */}
      {Object.hasOwn(selected, 'declined_at') && <button ref={declineLauncher} type="button" onClick={() => {
        setDeclineError(''); setDeclining(true);
      }}>{t.declineClass}</button>}
    </div>}
  </section>;
  const declinedBlock = declined && <section className="ops-class-review ops-class-declined" aria-label={t.classDeclined}>
    <div><strong>{t.classDeclined}</strong><p>{t.declineHistoryHelp}</p>
      <p><strong>{t.declineReason}:</strong> {selected.decline_reason}</p>
    </div>
  </section>;
  const declineDialog = declining && pendingReview && admin && <DeclineClassDialog className={selected.name} locale={locale}
    error={declineError} onClose={closeDecline} onConfirm={async reason => {
      setDeclineError('');
      let invalidReason = false;
      const ok = await run(async () => {
        const result = await rpc('decline_urgent_class', { p_class: current, p_reason: reason });
        invalidReason = result.error?.code === '22023';
        if (result.error && !invalidReason) setDeclineError(result.error.code === '55P03' ? t.declineBusy
          : result.error.message === 'Pay period is locked' ? t.declineLocked
          : result.error.code === '55000' ? t.declineUnavailable
          : t.declineFailed);
        else if (!result.error) { committedDecline.current = current; setClassId(current); }
        return result;
      }, t.declineSaved, { showFailureMessage: false });
      if (!ok && !invalidReason) setDeclineError(value => value || t.declineFailed);
      return { ok, invalidReason };
    }} />;
  const facts = <div className="ops-class-facts">
    {selected.code && <span><span className="ops-muted">{copy.classCode}</span> <strong>{selected.code}</strong></span>}
    {selected.branch && <span className={v2 ? 'admin-branch-chip' : undefined} data-branch={v2 ? String(selected.branch).toLowerCase() : undefined}>{selected.branch}</span>}
    {Object.hasOwn(selected, 'weekly_pattern') && <span>{weeklyText(selected.weekly_pattern, locale) || copy.noWeekly}</span>}
    {dateRange(selected.starts_on, selected.ends_on, locale, copy.from) && <span>{dateRange(selected.starts_on, selected.ends_on, locale, copy.from)}</span>}
    <span>{selected.teacher_id ? name(selected.teacher_id) || detailCopy.teacherUnavailable : (locale === 'en' ? classBrowserEn : classBrowserTh).noTeacher}</span><span>{roster.length} {roster.length === 1 ? t.student : t.students}</span>
    <Link to={`${base}/logs?class=${encodeURIComponent(current)}`}>{t.openReports}</Link>
    <Link to={`${base}/calendar?class=${encodeURIComponent(current)}`}>{t.openCalendar}</Link>
  </div>;
  const bookingLink = admin && !declined && selected.status === 'active' && <div className="ops-toolbar"><Link className="chosen-date-link" to={chosenDateBookingUrl(current)}>{(locale === 'en' ? chosenDateBookingEn : chosenDateBookingTh).action}</Link></div>;
  const detailsPanel = <ClassDetailsPanel key={selected.id + auth.session?.user.id} row={selected} data={data} admin={admin} />;
  const manageForm = <form key={current + selected.name + selected.starts_on + selected.ends_on + selected.teacher_id + selected.status + (selected.code ?? '') + (selected.branch ?? '') + (selected.learning_platform ?? '')} className="ops-form-grid" onSubmit={e=>{
      e.preventDefault(); const f=new FormData(e.currentTarget);
      if (!String(f.get('name') ?? '').trim()) { setNote({ form: 'manage', kind: 'error', text: copy.nameRequired }); return; }
      if (!validClassDates(String(f.get('starts_on') ?? ''), String(f.get('ends_on') ?? ''))) { setNote({ form: 'manage', kind: 'error', text: detailCopy.invalidDates }); return; }
      // Switching a class with courses to learn.algonova.id is refused (23503, K7): say what to do first (P3 #7).
      const toAlgonova = f.get('learning_platform') === 'algonova' && !algonova;
      submitForm('manage', async()=>{const client=await getSupabaseClient();return client.from('classes').update({name:String(f.get('name')).trim(),...classTeacherEdit(selected, String(f.get('teacher') ?? '') || null),status:f.get('status'),starts_on:f.get('starts_on') || null,ends_on:f.get('ends_on') || null,...classValues(f)}).eq('id',current).eq('org_id',auth.profile!.org_id);},
        copy.saved, (error) => classSaveError(error, copy, { toAlgonova, hasCourses }));
    }}>
      <label className="ops-field">{copy.className}<input name="name" required maxLength={120} defaultValue={selected.name} /></label>
      <label className="ops-field">{detailCopy.starts}<input type="date" name="starts_on" defaultValue={selected.starts_on ?? ''} /></label>
      <label className="ops-field">{detailCopy.ends}<input type="date" name="ends_on" defaultValue={selected.ends_on ?? ''} /></label>
      <div className="ops-field"><label htmlFor={`${ids}-manage-teacher`}>{t.assignedTeacher}</label><select ref={manageTeacher} id={`${ids}-manage-teacher`} name="teacher" required={pendingReview}
        aria-invalid={invalid('manage', 'teacher')} aria-describedby={`${ids}-teacher-help${invalid('manage', 'teacher') ? ` ${ids}-manage-note` : ''}`}
        defaultValue={selected.teacher_id ?? ''} onChange={() => { if (note?.field === 'teacher') setNote(null); }}>
        <option value="" disabled={pendingReview}>{(locale === 'en' ? classBrowserEn : classBrowserTh).noTeacher}</option>
        {selected.teacher_id && !data.profiles.some(p => p.id === selected.teacher_id) && <option value={selected.teacher_id}>{detailCopy.teacherUnavailable}</option>}
        {data.profiles.filter(p=>p.id===selected.teacher_id || teachers.some(teacher=>teacher.id===p.id)).map(teacher=><option key={teacher.id} value={teacher.id}>{teacherOptionText(teacher, copy.frozen)}</option>)}</select>
        {note?.field === 'teacher' && formNote('manage')}</div>
      <label className="ops-field">{t.classStatus}<select name="status" defaultValue={selected.status}><option value="active">{t.active}</option><option value="paused">{t.paused}</option><option value="archived">{t.archived}</option></select></label>
      {classFields('manage', selected)}
      <small className="ops-teacher-help" id={`${ids}-teacher-help`}>{pendingReview ? detailCopy.pendingTeacherHelp : detailCopy.clearTeacherHelp}</small>
      <div className="ops-class-save"><button className="primary" ref={manageSave}>{t.saveClass}</button></div>
      {note?.field !== 'teacher' && formNote('manage')}
    </form>;
  const addExistingForm = availableStudents.length ? <form className="ops-inline" onSubmit={e=>{
      e.preventDefault();const f=new FormData(e.currentTarget);
      void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').insert({org_id:auth.profile!.org_id,class_id:current,student_id:f.get('student')});}).then(()=>focusAfter('addExisting'));
    }}><label>{t.addStudent}<select name="student" required>{availableStudents.map(s=><option key={s.id} value={s.id}>{s.label}</option>)}</select></label><button ref={addExisting}>{t.add}</button></form> : <p>{t.noStudent}</p>;
  const noLoginForm = <form className="ops-inline" noValidate onSubmit={(e) => { e.preventDefault(); addPupil(e.currentTarget); }}>
      <label>{copy.addNoLoginName}<input ref={pupilName} name="display_name" required maxLength={100} autoComplete="off"
        aria-invalid={invalid('pupil', 'name')} aria-describedby={note?.form === 'pupil' ? `${ids}-pupil-note` : undefined} /></label>
      <button>{copy.addNoLoginButton}</button>
      {formNote('pupil')}
    </form>;
  const assignCourseForm = admin && !algonova && (
    <form
      className="ops-inline"
      onSubmit={(e) => {
        e.preventDefault();
        const v = data.course_versions.find((x) => x.id === new FormData(e.currentTarget).get('version'));
        if (!v) return;
        void run(async () => {
          const c = await getSupabaseClient();
          return c.from('class_courses').upsert({ org_id: auth.profile!.org_id, class_id: current, course_id: v.course_id, version_id: v.id });
        });
      }}
    >
      <label>{copy.assignCourse}
        <select name="version">
          {data.course_versions.filter((v) => v.published).map((v) => (
            <option key={v.id} value={v.id}>{localized(data.courses.find((c) => c.id === v.course_id)?.title, locale)} · {v.version}</option>
          ))}
        </select>
      </label>
      <button>{copy.assign}</button>
    </form>
  );
  // The new view summarises lessons per pupil; the per-lesson columns open on request (M1; teachers since M5b).
  const summary = (v2 || !admin) && lessons.length > 0;
  const lessonColumns = !(v2 || !admin) || perLesson;
  const eachLesson = lessons.length > 0 && <button type="button" aria-pressed={perLesson} onClick={() => setPerLesson((on) => !on)}>{pc.eachLesson}</button>;
  const rosterTable = <div id="accounts" className="ops-scroll" tabIndex={0} role="region" aria-label={algonova ? copy.pupilsRegion : copy.progressGrid}>
    <table className="ops-grid">
      <thead>
        <tr>
          <th scope="col">{copy.student}</th>
          <th scope="col">{copy.account}</th>
          {summary && <th scope="col">{pc.lessonsDone}</th>}
          {lessonColumns && lessons.map((l) => <th scope="col" key={l.id}>{localized(l.title, locale)}</th>)}
        </tr>
      </thead>
      <tbody>
        {roster.map((m) => {
          const s = data.student_profiles.find((sp) => sp.user_id === m.student_id);
          const status = data.profiles.find((p) => p.id === m.student_id)?.status;
          // A pupil without a login (K9) has no account to reset, invite for or pause (7.6).
          const frozen = status === 'frozen', noLogin = status === 'roster_only';
          // Reset and invite need a login that is not paused (K17 refuses both); the group is drawn only when it
          // holds a button (P3 #1, #4).
          const linkedParent = parentLinkRows.data?.some(link => link.student_id === m.student_id && link.verified_at);
          const actions = [
            canManageAccounts && !noLogin && !frozen && <button key="reset" type="button" onClick={() => resetPassword(m.student_id, s?.username ?? '')}>{copy.resetPassword}</button>,
            admin && canManageAccounts && parentLinkRows.data && !setupState && !noLogin && !frozen && <button key="parent" type="button" onClick={() => openParentLink(m.student_id)}>{linkedParent ? plCopy.openAnother : plCopy.open}</button>,
            admin && !noLogin && <button key="freeze" type="button" onClick={() => toggleFreeze(m.student_id, !frozen)}>{frozen ? copy.unfreeze : copy.freeze}</button>,
            // A pause whose ban step failed stays paused; this repeats it (freeze-account's retry path). Secondary to
            // Resume, with its reason beside it (P3 #2).
            admin && frozen && <span key="again" className="ops-pause-again">
              <button type="button" className="ops-quiet" aria-describedby={`${ids}-again-${m.student_id}`} onClick={() => toggleFreeze(m.student_id, true)}>{copy.pauseAgain}</button>
              <small id={`${ids}-again-${m.student_id}`} className="ops-muted">{copy.pauseAgainHelp}</small>
            </span>,
            admin && <button key="remove" type="button" onClick={()=>askFirst(m.student_id, t.removeConfirm, t.removeStudent, ()=>{
              void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').delete().eq('org_id',auth.profile!.org_id).eq('class_id',current).eq('student_id',m.student_id);});
            })}>{t.removeStudent}</button>,
          ].filter(Boolean);
          const group = actions.length > 0 && <div className="ops-student-actions" role="group" aria-label={`${copy.actions}: ${name(m.student_id)}`}>{actions}</div>;
          const progress = lessons.map((l) => data.lesson_progress.find((x) => x.student_id === m.student_id && x.lesson_id === l.id));
          const done = progress.filter((p) => p?.status === 'completed').length;
          const stuckCount = progress.filter((p) => p && p.status !== 'completed' && (p.attempts >= 3 || p.hints_used >= 2)).length;
          return (
            <tr key={m.student_id} id={`account-${m.student_id}`} tabIndex={-1}>
              <th scope="row">{name(m.student_id)}<small>{noLogin ? refOf(m.student_id) : s?.username}</small>
                {group && (v2 ? <details className="admin-row-menu"><summary>{pc.manage}<span className="school-today-sr-only">: {name(m.student_id)}</span></summary>{group}</details> : group)}
                {askView(m.student_id)}
                {!setupState && admin && linkedParent && <small>{pc.overview.linked}</small>}
                {!admin && teacherParents.data?.some(row => row.student_id === m.student_id) && <small data-parent-status>{teacherParents.data.some(row => row.student_id === m.student_id && row.linked === true) ? plCopy.teacherLinked : plCopy.teacherUnlinked}</small>}
                {!setupState && parentPanel(m.student_id)}
              </th>
              <td>{noLogin ? copy.noLogin : frozen ? copy.frozen : s?.must_change_password ? copy.firstPassword : copy.activated}</td>
              {summary && <td className="admin-roster-done">
                <span className="admin-roster-meter" aria-hidden="true"><span style={{ inlineSize: `${Math.round(done / lessons.length * 100)}%` }} /></span>
                <span>{pc.done(done, lessons.length)}</span>
                {stuckCount > 0 && <small className="ops-flag">{pc.checkIn(stuckCount)}</small>}
              </td>}
              {lessonColumns && lessons.map((l, n) => {
                const p = progress[n];
                const label = p?.status === 'completed' ? copy.statusDone : p ? copy.statusStarted : copy.statusNone;
                const stuck = p && p.status !== 'completed' && (p.attempts >= 3 || p.hints_used >= 2);
                return (
                  <td key={l.id} data-state={p?.status ?? 'none'}>
                    <span aria-label={label} title={label}>{p?.status === 'completed' ? '✓' : p ? '•' : '–'}</span>
                    {stuck && <small className="ops-flag">{copy.checkIn}</small>}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>;
  const createStudentsForm = <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget, text = String(new FormData(form).get('students'));
        const students = text.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
          const [username, ...names] = line.split(',');
          return { username: username.trim(), display_name: names.join(',').trim() };
        });
        void run(async () => {
          const r = await edge('provision-students', { class_id: current, students });
          setCards({ classId: current, list: r.cards, at: 'add' });
          return { error: null };
        // Made: the box empties, so a second press cannot ask for the same accounts again (P4·C review 5).
        }).then(ok => { if (ok) form.reset(); });
      }}
    >
      <label className="ops-field">{copy.createHelp}<textarea name="students" required rows={5} maxLength={5000} /></label>
      <button>{copy.createAccounts}</button>
    </form>;
  const cardsBlock = cards.classId === current && cards.list.length > 0 && (
    <section className="ops-cards ops-pupil-cards" aria-live="polite">
      <h3>{copy.cardsTitle}</h3>
      <p>{copy.cardsHelp}</p>
      <div>{cards.list.map((c) => <article key={c.username}><strong>{c.username}</strong><code>{c.temporary_password}</code></article>)}</div>
      <button type="button" onClick={event => {
        const card = event.currentTarget.closest('section')!;
        card.setAttribute('data-print', '');
        window.addEventListener('afterprint', () => card.removeAttribute('data-print'), { once: true });
        window.print();
      }}>{copy.printCards}</button>
      <button type="button" onClick={() => setCards(NO_CARDS)}>{copy.clearCodes}</button>
    </section>
  );
  const lessonAccess = <BulkLessonAccessSection data={data} classId={current}>
  <p className="ops-muted">{t.accessHelp}</p>
  <div className="ops-list">
    {lessons.map((l) => {
      const access = data.class_lesson_access.find((a) => a.class_id === current && a.lesson_id === l.id);
      return (
        <form
          key={`${current}-${l.id}-${access?.state}-${access?.open_at ?? ''}`}
          className="ops-inline ops-lesson-access"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const open = String(f.get('open') || '');
            void run(async () => {
              const c = await getSupabaseClient();
              return c.from('class_lesson_access').upsert({
                org_id: auth.profile!.org_id, class_id: current, course_id: l.course_id, lesson_id: l.id,
                state: f.get('state'), open_at: lessonOpenAt(open, access?.open_at),
              });
            });
          }}
        >
          <span>{localized(l.title, locale)}</span>
          <select name="state" aria-label={localized(l.title, locale)} defaultValue={access?.state ?? 'locked'}>
            {(['hidden', 'locked', 'open'] as const).map((s) => <option key={s} value={s}>{copy.accessStates[s]}</option>)}
          </select>
          <label>{copy.openAt}<input type="datetime-local" name="open" defaultValue={access?.open_at ? bangkokInput(access.open_at) : ''} /></label>
          <button>{copy.saveAccess}</button>
        </form>
      );
    })}
  </div></BulkLessonAccessSection>;

  if (v2 || !admin) {
    // Section tabs (M1): the hash still deep-links People (#accounts) and Lessons (#lesson-access); a tab click
    // stays local, so it never moves focus or scrolls like a destination link does. Teachers get the same page
    // (a4-classpage) with their own rights: no add-pupils, course or class edits.
    const sections: [string, string][] = [['overview', pc.tabs.overview], ...(!declined ? [['people', `${pc.tabs.people} (${roster.length})`] as [string, string]] : []),
      ...(!declined && canManageAccounts && !algonova ? [['lessons', pc.tabs.lessons] as [string, string]] : []), ['meetings', pc.tabs.meetings]];
    const has = (key: string) => sections.some(([k]) => k === key);
    // P4·C item 1: on the new admin class page the add buttons are on Overview, so #accounts lands there. Teachers, and an
    // audit link to one pupil (?account=), keep People, where that pupil's row is.
    const fromHash = location.hash === '#lesson-access' && has('lessons') ? 'lessons' : location.hash === '#accounts' && has('people') && !(admin && setupState && !accountTarget) ? 'people' : 'overview';
    const section = parentTarget && targetEligible && parentLink.at === parentTarget && parentLink.classId === current
      ? (setupState ? 'overview' : 'people')
      : picked && picked.classId === current && picked.hash === location.hash && has(picked.section) ? picked.section : fromHash;
    const pick = (key: string) => setPicked({ classId: current, hash: location.hash, section: key });
    const tabKeys = (e: KeyboardEvent<HTMLDivElement>) => {
      const i = sections.findIndex(([k]) => k === section), n = sections.length;
      const next = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : null;
      if (next === null) return;
      e.preventDefault();
      const key = sections[(next + n) % n][0];
      pick(key);
      document.getElementById(`${ids}-tab-${key}`)?.focus();
    };
    const panel = (key: string) => ({ role: 'tabpanel', id: `${ids}-panel-${key}`, 'aria-labelledby': `${ids}-tab-${key}`, hidden: section !== key, className: 'admin-class-panel' });
    const modes: AddMode[] = ['existing', 'noLogin', ...(!algonova ? ['accounts' as const] : [])];
    const mode = modes.includes(addMode) ? addMode : 'existing';
    // P4·C item 1: arriving at #accounts opens Make a new pupil account (Add a pupil at the school when the class makes no accounts).
    const addingNow: AddWay | null = adding !== undefined ? adding
      : admin && setupState && !accountTarget && location.hash === '#accounts' ? (modes.includes('accounts') ? 'accounts' : 'existing') : null;
    const live = !declined && !pendingReview && selected.status === 'active';
    // The one thing the class needs next (the Classes list's first problem), else Book meetings; a teacher writes today's report.
    const problem = live && admin ? attention.find(a => a.row.id === current)?.problems[0] : undefined;
    const go = (url: string, label: string) => <Link className="admin-classes-primary" to={url}>{label}</Link>;
    const act = (label: string, onClick: () => void) => <button type="button" className="admin-classes-primary" onClick={onClick}>{label}</button>;
    const reportToday = !admin && !declined && reportableSessions(data.sessions, data.teaching_logs, auth.session?.user.id)
      .some(s => s.class_id === current && bangkokDay(s.starts_at) === today);
    // P4·C: the setup band owns the one Next while a setup step is open; a course or pay problem is more urgent, so then
    // the head keeps its button and the band shows only the count (one main button on the page).
    const urgent = problem === 'course' || problem === 'pay';
    // The new Overview (P4·C) for a live class; a declined, waiting or paused class keeps the old Overview with its forms.
    const ready = setupState && setupState !== 'loading' ? setupState : null;
    const overviewCards = !!setupState;
    const focus = (id: string) => setSetupFocus(old => ({ id, n: (old?.n ?? 0) + 1 }));
    const giveLessons = has('lessons') ? () => { pick('lessons'); focus('lesson-access'); } : undefined;
    const editClass = (editor: ClassEditor | null) => { setEditing(editor); if (editor) pick('overview'); };
    const toSetup = (target: SetupTarget | null) => {
      if (!target) return;
      if (target.hash === '#lesson-access') { pick('lessons'); focus('lesson-access'); return; }
      // Pupils: the Pupils and parents card with its add buttons. Parents: that pupil's row, ringed.
      if (target.hash === '#accounts') { pick('overview'); setHighlightPupil(target.pupil); focus(target.pupil ? `pupil-${target.pupil}` : `${ids}-pupils`); return; }
      // Class details: no teacher yet = the teacher editor; a teacher but no meetings = book them.
      if (!selected.teacher_id) { editClass('teacher'); return; }
      navigate(chosenDateBookingUrl(current));
    };
    const band = ready && <ClassSetupBand setup={ready.setup} locale={locale} quiet={urgent}
      hasRoom={ready.hasRoom} hasWeekly={ready.hasWeekly}
      onNext={() => toSetup(ready.targetOf(ready.setup.next))} />;
    const bandOwnsNext = !!ready?.setup.next && !urgent;
    const action = !admin ? reportToday && go(`/teach/logs?class=${encodeURIComponent(current)}`, pc.writeToday)
      : bandOwnsNext ? null
      : problem === 'teacher' ? act(pc.assign, () => overviewCards ? editClass('teacher')
        : (() => { if (editDetails.current) editDetails.current.open = true; pick('overview'); focusAfter('manageTeacher'); })())
      : problem === 'times' ? go(chosenDateBookingUrl(current), pc.setTimes)
      : problem === 'course' ? act(pc.fixCourse, () => overviewCards ? editClass('course')
        : (() => { if (changeCourse.current) changeCourse.current.open = true; pick('overview'); focusAfter('courseSummary'); })())
      : problem === 'pay' ? go('/admin/courses', pc.fixCourse)
      : problem === 'pupils' ? act(pc.addPupils, () => overviewCards ? toSetup({ hash: '#accounts' }) : pick('people'))
      : live && <Link className="admin-classes-primary" to={chosenDateBookingUrl(current)}><Plus size={18} aria-hidden="true" />{pc.bookMeetings}</Link>;
    // Meetings are booked but no weekly time is saved: offer the slot most of them use (needs the booked list).
    const slot = live && admin && Array.isArray(selected.weekly_pattern) && !selected.weekly_pattern.length
      ? usualSlot(data.sessions.filter(s => s.class_id === current)) : null;
    const slotLabel = slot && slotText(slot, data.rooms, locale);
    const hint = slot && <div className="admin-class-hint"><p>{pc.slotHint(slotLabel!)}</p>
      <button type="button" onClick={() => void run(async () => {
        const { day, start, minutes, room_id } = slot;
        // Only while the class still has no weekly time, so a second tab cannot overwrite one saved meanwhile.
        return (await getSupabaseClient()).from('classes').update({ weekly_pattern: [{ day, start, minutes, ...(room_id ? { room_id } : {}) }] })
          .eq('id', current).eq('org_id', auth.profile!.org_id).eq('weekly_pattern', '[]').select('id').single();
      }, pc.slotSaved)}>{pc.useSlot(slotLabel!)}</button></div>;
    const lessonsGiven = lessons.filter(l => data.class_lesson_access.some(a => a.class_id === current && a.lesson_id === l.id && a.state === 'open')).length;
    const courseLessons = algonova ? copy.learnsOnAlgonova : data.class_courses.filter(c => c.class_id === current)
      .map(c => localized(data.courses.find(x => x.id === c.course_id)?.title, locale)).filter(Boolean).join(' · ') || pc.noLessons;
    // P4·C: focused 1-field teacher picker (the full 10-field settings form stays under "Edit all class settings").
    const teacherPickerForm = <form key={`${current}-${selected.teacher_id ?? ''}`} className="admin-class-teacher-form" onSubmit={e => {
      e.preventDefault();
      const chosen = String(new FormData(e.currentTarget).get('teacher') ?? '') || null;
      void run(async () => (await getSupabaseClient()).from('classes').update(classTeacherEdit(selected, chosen))
        .eq('id', current).eq('org_id', auth.profile!.org_id), copy.saved).then(ok => { if (ok) setEditing(null); });
    }}>
      <label className="ops-field">{t.assignedTeacher}<select name="teacher" defaultValue={selected.teacher_id ?? ''}>
        <option value="">{(locale === 'en' ? classBrowserEn : classBrowserTh).noTeacher}</option>
        {selected.teacher_id && !data.profiles.some(p => p.id === selected.teacher_id) && <option value={selected.teacher_id}>{detailCopy.teacherUnavailable}</option>}
        {data.profiles.filter(p => p.id === selected.teacher_id || teachers.some(teacher => teacher.id === p.id))
          .map(teacher => <option key={teacher.id} value={teacher.id}>{teacherOptionText(teacher, copy.frozen)}</option>)}
      </select></label>
      <p className="ops-muted admin-class-teacher-help">{detailCopy.clearTeacherHelp}</p>
      <button className="primary">{pc.overview.saveTeacher}</button>
    </form>;
    // P4·C: one quiet meta line under the class title (branch, dates, meetings, code, reports/calendar links), without
    // repeating teacher, weekly time or pupil count that already sit in the cards below.
    const meetingCount = data.sessions.filter(s => s.class_id === current && s.status !== 'cancelled').length;
    const metaLine = <div className="admin-class-meta">
      {selected.branch && <span className="admin-branch-chip" data-branch={String(selected.branch).toLowerCase()}>{selected.branch}</span>}
      {selected.code && <span><span className="ops-muted">{copy.classCode}</span> <strong>{selected.code}</strong></span>}
      {dateRange(selected.starts_on, selected.ends_on, locale, copy.from) && <span>{dateRange(selected.starts_on, selected.ends_on, locale, copy.from)}</span>}
      <span>{pc.overview.meetingsCount(meetingCount)}</span>
      <Link to={`${base}/logs?class=${encodeURIComponent(current)}`}>{t.openReports}</Link>
      <Link to={`${base}/calendar?class=${encodeURIComponent(current)}`}>{t.openCalendar}</Link>
    </div>;
    const page = (
      <>
        {admin ? areas(true) : shownClasses.length <= TEACHER_CLASS_BUTTONS
          // A row of buttons stops scanning well past a dozen classes; then the labelled drop-down stays.
          ? <div key="picker" className="admin-segments teacher-class-switch" role="group" aria-label={copy.classLabel}>
            {shownClasses.map((c) => <button type="button" key={c.id} aria-pressed={c.id === current} onClick={() => setClassId(c.id)}>
              {classLabel(c)}{(c.declined_at || c.needs_admin_review) && <span>{c.declined_at ? t.classDeclined : t.reviewPending}</span>}</button>)}
          </div>
          : <label key="picker" className="ops-field teacher-class-switch">
            {copy.classLabel}
            <select value={current} onChange={(e) => setClassId(e.target.value)}>
              {shownClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}{c.declined_at ? ` · ${t.classDeclined}` : c.needs_admin_review ? ` · ${t.reviewPending}` : ''}</option>)}
            </select>
          </label>}
        <section key="manage" className="ops-class-manage admin-class-page" aria-label={selected.name}>
          {admin && crumb}
          <div className="admin-class-head">{heading}{action}</div>
          {overviewCards && metaLine}
          {band}
          {parentLinksError}
          {!overviewCards && facts}
          {!overviewCards && hint}
          {reviewBlock}
          {declinedBlock}
          {declineDialog}
          {/* One-time codes (first passwords, parent invite) show above the tabs: seen wherever the action was pressed. */}
          <div role="tablist" aria-label={pc.sections} className="admin-class-tabs" onKeyDown={tabKeys}>
            {sections.map(([key, label]) => <button type="button" role="tab" key={key} id={`${ids}-tab-${key}`} aria-selected={section === key}
              aria-controls={`${ids}-panel-${key}`} tabIndex={section === key ? 0 : -1} onClick={() => pick(key)}>{label}</button>)}
          </div>
          <div {...panel('overview')}>
            {setupState ? <ClassOverview data={data} row={selected} locale={locale} today={today} algonova={algonova} algonovaNote={algonovaNote}
              state={setupState} pupilsId={`${ids}-pupils`} detailsId={`${ids}-details`} highlightPupil={highlightPupil}
              addWays={modes} adding={addingNow} onAdd={setAdding} canManage={canManageAccounts}
              addForm={addingNow === 'existing' ? addExistingForm : addingNow === 'accounts' ? createStudentsForm
                : addingNow === 'noLogin' ? <><p className="ops-muted">{copy.addNoLoginHelp}</p>{noLoginForm}</> : null}
              canLinkParent={admin} onNewPassword={resetPassword} onLinkParent={openParentLink}
              askView={id => <>{askView(id)}{cards.at === id && cardsBlock}{parentPanel(id)}</>}
              addResult={cards.at === 'add' && cardsBlock}
              lessons={lessons} lessonsGiven={lessonsGiven} onGiveLessons={giveLessons}
              teacherName={selected.teacher_id ? name(selected.teacher_id) || detailCopy.teacherUnavailable : ''}
              editing={editing} onEdit={editClass}
              teacherForm={teacherPickerForm}
              courseForm={<><ClassCoursePicker key={selected.id} data={data} classId={selected.id} admin={admin} />{assignCourseForm}</>}
              settingsForm={<><p className="ops-muted">{t.assignmentHelp}</p>{manageForm}</>}
              slotHint={hint}
              onChangeTimes={() => navigate(chosenDateBookingUrl(current))} />
            : <>
            <section className="admin-class-course kit-staff" aria-labelledby={`${ids}-course`}>
              <h3 id={`${ids}-course`}>{pc.course}</h3>
              <dl>
                <dt>{pc.course}</dt>
                <dd>{admin ? <CourseChip data={data} classId={current} today={today} locale={locale} empty={pc.problems.course} />
                  : courseNameFor(data, current, locale) || pc.problems.course}</dd>
                <dt>{pc.lessonsLabel}</dt><dd>{courseLessons}</dd>
                {!algonova && lessons.length > 0 && <><dt>{pc.overview.lessonsTitle}</dt><dd>{pc.overview.given(lessonsGiven, lessons.length)}</dd></>}
              </dl>
              {algonovaNote}
              <div className="admin-class-course-actions">
                {giveLessons && lessons.length > 0 && <WizardButton variant="outline" icon={<BookOpen size={20} strokeWidth={1.75} aria-hidden="true" />} onClick={giveLessons}>
                  {pc.overview.giveOrChange}</WizardButton>}
                {admin && <details ref={changeCourse} className="admin-class-edit"><summary ref={courseSummary} className="kit-wz-btn" data-variant="outline">
                  <span className="kit-wz-btn-icon" aria-hidden="true"><Pencil size={20} strokeWidth={1.75} /></span><span>{pc.changeCourse}</span></summary>
                  <ClassCoursePicker key={selected.id} data={data} classId={selected.id} admin={admin} />
                  {assignCourseForm}
                </details>}
              </div>
            </section>
            {detailsPanel}
            {admin && !declined && <details ref={editDetails} className="ops-panel admin-class-edit"><summary>{pc.editClass}</summary><p className="ops-muted">{t.assignmentHelp}</p>{manageForm}</details>}
            </>}
          </div>
          {has('people') && <div {...panel('people')}>
            {!admin && <><p className="ops-muted">{t.teacherRosterHelp}</p>
              {(canManageAccounts || eachLesson) && <div className="admin-roster-head"><p className="ops-muted">{canManageAccounts && (algonova ? copy.rosterAlgonovaHelp : t.rosterHelp)}</p>{eachLesson}</div>}</>}
            {admin && overviewCards && <div className="admin-roster-head"><p className="ops-muted">{algonova ? copy.rosterAlgonovaHelp : t.rosterHelp}</p>{eachLesson}</div>}
            {admin && !overviewCards && <><section className="admin-class-add" aria-labelledby={`${ids}-add`}>
              <h3 id={`${ids}-add`} tabIndex={-1}><Plus size={18} aria-hidden="true" />{pc.addPupils}</h3>
              <fieldset className="admin-class-modes"><legend>{pc.addHow}</legend>
                {modes.map((m) => <label key={m}><input type="radio" name={`${ids}-add-mode`} value={m} checked={mode === m} onChange={() => setAddMode(m)} />{pc.modes[m]}</label>)}
              </fieldset>
              <div hidden={mode !== 'existing'}>{addExistingForm}</div>
              <div hidden={mode !== 'noLogin'}><p className="ops-muted">{copy.addNoLoginHelp}</p>{noLoginForm}</div>
              {!algonova && <div hidden={mode !== 'accounts'}>{createStudentsForm}</div>}
            </section>
            <div className="admin-roster-head"><p className="ops-muted">{algonova ? copy.rosterAlgonovaHelp : t.rosterHelp}</p>
              {eachLesson}</div></>}
            {rosterTable}
            {!overviewCards && cardsBlock}
          </div>}
          {has('lessons') && <div {...panel('lessons')}>
            <h3 id="lesson-access" tabIndex={-1}>{copy.lessonAccess}</h3>
            <LessonAccessList key={current} lessons={lessons} locale={locale} copy={copy} title={copy.lessonAccess}
              access={data.class_lesson_access.filter(a => a.class_id === current)}
              save={rows => run(async () => (await getSupabaseClient()).from('class_lesson_access').upsert(rows.map(r => ({
                org_id: auth.profile!.org_id, class_id: current, course_id: r.lesson.course_id, lesson_id: r.lesson.id, state: r.state, open_at: r.open_at,
              }))))} />
            {/* G9 minor 2: with no lessons there is nothing to open on a date or change at once. */}
            {lessons.length > 0 && <details className="admin-class-edit"><summary>{pc.timedOpen}</summary>{lessonAccess}</details>}
          </div>}
          <div {...panel('meetings')}>
            {bookingLink}
            {/* With the new Overview, the class's round, meetings and copy-schedule tools live here, with its meetings. */}
            {overviewCards && detailsPanel}
            <MeetingsList data={data} classId={current} admin={admin} teacherId={auth.session?.user.id} locale={locale} />
          </div>
        </section>
      </>
    );
    // The teacher wrapper puts the new page's .admin-v2 rules on the teacher page too.
    return admin ? page : <div className="admin-v2 teacher-classes">{page}</div>;
  }

  return (
    <>
      {areas(true)}
      {!admin && <label key="picker" className="ops-field">
        {copy.classLabel}
        <select value={current} onChange={(e) => setClassId(e.target.value)}>
          {shownClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}{c.declined_at ? ` · ${t.classDeclined}` : c.needs_admin_review ? ` · ${t.reviewPending}` : ''}</option>)}
        </select>
      </label>}
      <section key="manage" className="ops-class-manage" aria-label={selected.name}>
      {admin && crumb}
      {heading}
      {admin && !declined && <nav className="ops-class-jump" aria-label={t.jump}><span aria-hidden="true">{t.jump}</span>
        {([['setup', t.groupSetup], ['people', t.groupPeople], ...(canManageAccounts && !algonova ? [['lessons', t.groupLessons]] : [])] as [string, string][]).map(([key, label], n) =>
          <button type="button" key={key} onClick={() => document.getElementById(`${ids}-${key}`)?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}><b>{n + 1}</b>{label}</button>)}</nav>}
      <h3 className="ops-class-group" id={`${ids}-setup`}><b>1</b>{t.groupSetup}</h3>
      <ClassCoursePicker key={selected.id} data={data} classId={selected.id} admin={admin} />
      {algonovaNote}
      {reviewBlock}
      {declinedBlock}
      {declineDialog}
      {facts}
      {bookingLink}
      {detailsPanel}
      {!declined && <>{admin && <h3 className="ops-class-group" id={`${ids}-people`}><b>2</b>{t.groupPeople}</h3>}{admin && <details className="ops-panel"><summary>{t.manageClass}</summary><p className="ops-muted">{t.assignmentHelp}</p>
        {manageForm}
        {addExistingForm}
      </details>}
      {admin && <details className="ops-panel">
        <summary>{copy.addNoLogin}</summary>
        <p className="ops-muted">{copy.addNoLoginHelp}</p>
        {noLoginForm}
      </details>}
      {assignCourseForm}

      {!admin && <p className="ops-muted">{t.teacherRosterHelp}</p>}
      {canManageAccounts && <p className="ops-muted">{algonova ? copy.rosterAlgonovaHelp : t.rosterHelp}</p>}
      {parentLinksError}
      {rosterTable}

      {admin && !algonova && <details className="ops-panel">
        <summary>{copy.createStudents}</summary>
        {createStudentsForm}
      </details>}

      {cardsBlock}

      {canManageAccounts && !algonova && <><h3 className="ops-class-group" id={`${ids}-lessons`}><b>{admin ? 3 : 1}</b>{t.groupLessons}</h3><h3 id="lesson-access" tabIndex={-1}>{copy.lessonAccess}</h3>
      {lessonAccess}</>}
      </>}
      </section>
    </>
  );
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { bangkokInputToIso } from './domain';
import { edge, localized, rpc, useOpsCopy, type OpsData } from './useOps';
import { workflowEn } from '../../i18n/workflow.en';
import { workflowTh } from '../../i18n/workflow.th';
import './workflow.css';
import { TeacherAccounts } from './TeacherAccounts';
import { DeclineClassDialog } from './DeclineClassDialog';
import {
  branchesOf, classLabel, dateRange, isAlgonova, matchesClass, newPersonRef, NO_FILTER, pupilChoice, shortRef, weeklyText, type ClassFilter,
} from './classFacts';

// D4 (Owner, 29 Sep): the four branches; classes and rooms share this canonical text (K3).
const BRANCHES = ['Samyan', 'Pinklao', 'Ekkamai', 'Online'] as const;

type Card = { username: string; temporary_password: string };
type Run = (fn: () => PromiseLike<{ error: { code?: string; message?: string } | null }>, success?: string, options?: { showFailureMessage?: boolean }) => Promise<boolean>;

export function ClassesTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const locale = auth.locale;
  const [params] = useSearchParams();
  const [classId, setClassId] = useState(params.get('class') ?? '');
  const t = locale === 'en' ? workflowEn : workflowTh;
  const base = admin ? '/admin' : '/teach';
  const [cards, setCards] = useState<Card[]>([]);
  const [invite, setInvite] = useState('');
  const [declining, setDeclining] = useState(false);
  const [declineError, setDeclineError] = useState('');
  const [declineCloses, setDeclineCloses] = useState(0);
  // R9: the class search lives in this component's state only, never in the URL (7.6).
  const [filter, setFilter] = useState<ClassFilter>(NO_FILTER);
  // One opaque new: ref per "Add pupil (no login)" form, kept until it succeeds, so a retry never makes a second pupil.
  const [personRef, setPersonRef] = useState(() => newPersonRef());
  const declineLauncher = useRef<HTMLButtonElement>(null);
  const classHeading = useRef<HTMLHeadingElement>(null);
  const closeDecline = () => { setDeclining(false); setDeclineCloses(count => count + 1); };
  // Focus in the commit that removes the dialog: a frame queued at close can run before it and find
  // the inert launcher. After a refreshed decline the launcher is gone and the class heading takes focus.
  useLayoutEffect(() => { if (declineCloses) (declineLauncher.current ?? classHeading.current)?.focus(); }, [declineCloses]);
  // One-time codes live only in memory and are dropped when the class or user changes.
  useEffect(() => { setCards([]); setInvite(''); setDeclining(false); setDeclineError(''); }, [classId, auth.session?.user.id]);
  useEffect(() => { setClassId(params.get('class') ?? ''); }, [params]);

  const visibleClasses = data.classes
    .filter(c => admin || (c.teacher_id === auth.session?.user.id && (['active','paused'].includes(c.status) || c.declined_at)))
    .sort((a, b) => {
      const rank = (c: typeof a) => c.declined_at ? 0 : admin && c.needs_admin_review === true ? 2 : 1;
      return rank(b) - rank(a);
    });
  const shownClasses = visibleClasses.filter((c) => matchesClass(c, filter));
  const selected = shownClasses.find((c) => c.id === classId) ?? shownClasses[0];
  const algonova = isAlgonova(selected);
  const declined = !!selected?.declined_at;
  const pendingReview = selected?.needs_admin_review === true && !declined;
  const canManageAccounts = !declined && (admin || !pendingReview);
  const teachers = data.profiles.filter((p) => p.status === 'active' && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'));
  // The class code, branch and platform fields appear once the backend has the ops-first columns (K1-K3).
  const opsFirst = data.classes.some((c) => Object.hasOwn(c, 'learning_platform'));
  const classFields = (current?: typeof selected) => opsFirst && <>
    <label className="ops-field">{copy.classCode}
      <input name="code" maxLength={60} pattern="[a-z0-9][a-z0-9._-]*" defaultValue={current?.code ?? ''} autoComplete="off" aria-describedby="class-code-help" />
      <small id="class-code-help" className="ops-muted">{copy.classCodeHelp}</small>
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
  const newClass = admin ? (
    <details className="ops-panel">
      <summary>{copy.newClass}</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void run(async () => {
            const c = await getSupabaseClient();
            return c.from('classes').insert({ org_id: auth.profile!.org_id, name: String(f.get('name')).trim(), teacher_id: f.get('teacher'), ...classValues(f) });
          });
        }}
      >
        <label className="ops-field">{copy.className}
          <input name="name" required maxLength={120} aria-describedby="class-name-help" />
          <small id="class-name-help" className="ops-muted">{copy.classNameHelp}</small>
        </label>
        <label className="ops-field">{copy.teacher}
          <select name="teacher" required>{teachers.map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select>
        </label>
        {classFields()}
        <button>{copy.createClass}</button>
      </form>
    </details>
  ) : null;
  const branches = branchesOf(visibleClasses);
  const searching = filter.query !== '' || filter.branch !== '' || filter.platform !== 'all';
  const finder = admin && visibleClasses.length > 1 ? (
    <div role="search" className="ops-class-finder" aria-label={copy.classFinder}>
      <label className="ops-field">{copy.classSearch}
        <input type="search" value={filter.query} maxLength={60} autoComplete="off" onChange={(e) => setFilter({ ...filter, query: e.target.value })} />
      </label>
      {branches.length > 0 && <label className="ops-field">{copy.classBranch}
        <select value={filter.branch} onChange={(e) => setFilter({ ...filter, branch: e.target.value })}>
          <option value="">{copy.allBranches}</option>
          {branches.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </label>}
      {opsFirst && <label className="ops-field">{copy.platformFilter}
        <select value={filter.platform} onChange={(e) => setFilter({ ...filter, platform: e.target.value as ClassFilter['platform'] })}>
          <option value="all">{copy.platformAll}</option>
          <option value="algonova">{copy.learnsOnAlgonova}</option>
          <option value="ours">{copy.platformOurs}</option>
        </select>
      </label>}
      <p className="ops-muted ops-class-count" aria-live="polite">{shownClasses.length} / {visibleClasses.length}</p>
    </div>
  ) : null;
  if (!selected) return <>{admin && <TeacherAccounts onCreated={() => run(async () => ({error:null}))} />}{newClass}{finder}
    {searching && visibleClasses.length ? <div className="ops-no-match" role="status"><p>{copy.noClassMatch}</p>
      <button type="button" onClick={() => setFilter(NO_FILTER)}>{copy.clearSearch}</button></div> : <p>{copy.noClasses}</p>}</>;
  const current = selected.id;
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const roster = data.class_members.filter((m) => m.class_id === current);
  // Pupils with a login and pupils without one (roster_only) can join a class; a paused account cannot.
  const availableStudents = data.student_profiles.filter(s => !roster.some(m => m.student_id === s.user_id)
    && data.profiles.some(p => p.id === s.user_id && ['active', 'roster_only'].includes(p.status)));
  const refOf = (id: string) => shortRef(data.person_refs?.find((r) => r.person_id === id)?.source_ref);
  // An Algonova class keeps its lessons and progress on learn.algonova.id (7.6): none are shown here.
  const lessons = algonova ? [] : data.lessons
    .filter((l) => data.class_courses.some((c) => c.class_id === current && c.course_id === l.course_id))
    .sort((a, b) => {
      const course = (l: typeof a) => data.courses.find((c) => c.id === l.course_id)?.slug ?? '';
      const module = (l: typeof a) => data.modules.find((m) => m.id === l.module_id)?.sort_order ?? 0;
      return course(a).localeCompare(course(b)) || module(a) - module(b) || a.sort_order - b.sort_order;
    });

  const resetPassword = (studentId: string, username: string) => {
    if (!canManageAccounts) return;
    if (!window.confirm(copy.resetConfirm)) return;
    void run(async () => {
      const r = await edge('reset-student-password', { student_id: studentId });
      setCards([{ username, temporary_password: r.temporary_password }]);
      return { error: null };
    });
  };
  const inviteParent = (studentId: string) => {
    if (!canManageAccounts) return;
    const email = window.prompt(copy.parentEmail);
    if (!email) return;
    void run(async () => {
      const r = await edge('invite-parent', { student_id: studentId, email });
      setInvite(r.token);
      return { error: null };
    });
  };
  const addPupilWithoutLogin = (form: HTMLFormElement) => {
    const displayName = String(new FormData(form).get('display_name') ?? '').trim();
    if (!displayName) return;
    void run(async () => {
      // E5 records the pupil (no login) under this form's new: ref; the class membership is an ordinary admin write.
      const recorded = await edge('bulk-people', { people: [{ source_ref: personRef, display_name: displayName }] });
      const person = recorded.people?.[0]?.person_id;
      if (typeof person !== 'string') return { error: { code: 'edge_failed' } };
      const client = await getSupabaseClient();
      const added = await client.from('class_members')
        .upsert({ org_id: auth.profile!.org_id, class_id: current, student_id: person }, { onConflict: 'org_id,class_id,student_id', ignoreDuplicates: true });
      if (!added.error) { setPersonRef(newPersonRef()); form.reset(); }
      return added;
    }, copy.pupilAdded);
  };
  const toggleFreeze = (userId: string, frozen: boolean) => {
    if (!window.confirm(copy.freezeConfirm)) return;
    void run(async () => {
      await edge('freeze-account', { user_id: userId, frozen });
      return { error: null };
    });
  };

  return (
    <>
      {finder}
      <label className="ops-field">
        {copy.classLabel}
        <select value={current} onChange={(e) => setClassId(e.target.value)}>
          {shownClasses.map((c) => <option key={c.id} value={c.id}>{classLabel(c)}{c.declined_at ? ` · ${t.classDeclined}` : c.needs_admin_review ? ` · ${t.reviewPending}` : ''}</option>)}
        </select>
      </label>
      {newClass}
      {admin && <TeacherAccounts onCreated={() => run(async () => ({error:null}))} />}
      <div className="ops-class-heading"><h2 ref={classHeading} tabIndex={declined ? -1 : undefined}>{selected.name}</h2><div className="ops-class-badges">
        <span className="ops-badge" data-status={selected.status}>{selected.status === 'active' ? t.active : selected.status === 'paused' ? t.paused : t.archived}</span>
        {pendingReview && <span className="ops-badge" data-status="pending-review">{t.reviewPending}</span>}
        {declined && <span className="ops-badge" data-status="declined">{t.classDeclined}</span>}
        {algonova && <span className="ops-badge" data-status="algonova">{copy.learnsOnAlgonova}</span>}
      </div></div>
      {algonova && <p className="ops-muted ops-class-note">{copy.algonovaHelp}</p>}
      {pendingReview && <section className="ops-class-review" aria-label={t.reviewPending}>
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
      </section>}
      {declined && <section className="ops-class-review ops-class-declined" aria-label={t.classDeclined}>
        <div><strong>{t.classDeclined}</strong><p>{t.declineHistoryHelp}</p>
          <p><strong>{t.declineReason}:</strong> {selected.decline_reason}</p>
        </div>
      </section>}
      {declining && pendingReview && admin && <DeclineClassDialog className={selected.name} locale={locale}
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
            else if (!result.error) setClassId(current);
            return result;
          }, t.declineSaved, { showFailureMessage: false });
          if (!ok && !invalidReason) setDeclineError(value => value || t.declineFailed);
          return { ok, invalidReason };
        }} />}
      <div className="ops-class-facts">
        {selected.code && <span><span className="ops-muted">{copy.classCode}</span> <strong>{selected.code}</strong></span>}
        {selected.branch && <span>{selected.branch}</span>}
        {Object.hasOwn(selected, 'weekly_pattern') && <span>{weeklyText(selected.weekly_pattern, locale) || copy.noWeekly}</span>}
        {dateRange(selected.starts_on, selected.ends_on, locale, copy.from) && <span>{dateRange(selected.starts_on, selected.ends_on, locale, copy.from)}</span>}
        <span>{name(selected.teacher_id)}</span><span>{roster.length} {roster.length === 1 ? t.student : t.students}</span>
        <Link to={`${base}/logs?class=${encodeURIComponent(current)}`}>{t.openReports}</Link>
        <Link to={`${base}/calendar?class=${encodeURIComponent(current)}`}>{t.openCalendar}</Link>
      </div>
      {!declined && <>{admin && <details className="ops-panel"><summary>{t.manageClass}</summary><p className="ops-muted">{t.assignmentHelp}</p>
        <form key={current + selected.teacher_id + selected.status + (selected.code ?? '') + (selected.branch ?? '') + (selected.learning_platform ?? '')} className="ops-form-grid" onSubmit={e=>{
          e.preventDefault(); const f=new FormData(e.currentTarget);
          void run(async()=>{const client=await getSupabaseClient();return client.from('classes').update({teacher_id:f.get('teacher'),status:f.get('status'),...classValues(f)}).eq('id',current).eq('org_id',auth.profile!.org_id);});
        }}>
          <label className="ops-field">{t.assignedTeacher}<select name="teacher" required defaultValue={selected.teacher_id}>{data.profiles.filter(p=>p.id===selected.teacher_id || teachers.some(teacher=>teacher.id===p.id)).map(teacher=><option key={teacher.id} value={teacher.id}>{teacher.display_name}{teacher.status!=='active'?` · ${copy.frozen}`:''}</option>)}</select></label>
          <label className="ops-field">{t.classStatus}<select name="status" defaultValue={selected.status}><option value="active">{t.active}</option><option value="paused">{t.paused}</option><option value="archived">{t.archived}</option></select></label>
          {classFields(selected)}
          <button>{t.saveClass}</button>
        </form>
        {availableStudents.length ? <form className="ops-inline" onSubmit={e=>{
          e.preventDefault();const f=new FormData(e.currentTarget);
          void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').insert({org_id:auth.profile!.org_id,class_id:current,student_id:f.get('student')});});
        }}><label>{t.addStudent}<select name="student" required>{availableStudents.map(s=><option key={s.user_id} value={s.user_id}>{pupilChoice(s.user_id, data)}</option>)}</select></label><button>{t.add}</button></form> : <p>{t.noStudent}</p>}
      </details>}
      {admin && <details className="ops-panel">
        <summary>{copy.addNoLogin}</summary>
        <p className="ops-muted">{copy.addNoLoginHelp}</p>
        <form className="ops-inline" onSubmit={(e) => { e.preventDefault(); addPupilWithoutLogin(e.currentTarget); }}>
          <label>{copy.addNoLoginName}<input name="display_name" required maxLength={100} autoComplete="off" /></label>
          <button>{copy.addNoLoginButton}</button>
        </form>
      </details>}
      {admin && !algonova && (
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
      )}

      {!admin && <p className="ops-muted">{t.teacherRosterHelp}</p>}
      {canManageAccounts && <p className="ops-muted">{t.rosterHelp}</p>}
      <div id="accounts" className="ops-scroll" tabIndex={0} role="region" aria-label={copy.progressGrid}>
        <table className="ops-grid">
          <thead>
            <tr>
              <th scope="col">{copy.student}</th>
              <th scope="col">{copy.account}</th>
              {lessons.map((l) => <th scope="col" key={l.id}>{localized(l.title, locale)}</th>)}
            </tr>
          </thead>
          <tbody>
            {roster.map((m) => {
              const s = data.student_profiles.find((sp) => sp.user_id === m.student_id);
              const status = data.profiles.find((p) => p.id === m.student_id)?.status;
              // A pupil without a login (K9) has no account to reset, invite for or pause (7.6).
              const frozen = status === 'frozen', noLogin = status === 'roster_only';
              return (
                <tr key={m.student_id}>
                  <th scope="row">{name(m.student_id)}<small>{noLogin ? refOf(m.student_id) : s?.username}</small>
                    {(canManageAccounts || admin) && <div className="ops-student-actions" role="group" aria-label={`${copy.actions}: ${name(m.student_id)}`}>
                      {canManageAccounts && !noLogin && <button type="button" onClick={() => resetPassword(m.student_id, s?.username ?? '')}>{copy.resetPassword}</button>}
                      {canManageAccounts && !noLogin && <button type="button" onClick={() => inviteParent(m.student_id)}>{copy.parentInvite}</button>}
                      {admin && !noLogin && <button type="button" onClick={() => toggleFreeze(m.student_id, !frozen)}>{frozen ? copy.unfreeze : copy.freeze}</button>}
                      {/* A pause whose ban step failed stays paused; this repeats it (freeze-account's retry path). */}
                      {admin && frozen && <button type="button" onClick={() => toggleFreeze(m.student_id, true)}>{copy.pauseAgain}</button>}
                      {admin && <button type="button" onClick={()=>{
                        if(!window.confirm(t.removeConfirm))return;
                        void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').delete().eq('org_id',auth.profile!.org_id).eq('class_id',current).eq('student_id',m.student_id);});
                      }}>{t.removeStudent}</button>}
                    </div>}
                  </th>
                  <td>{noLogin ? copy.noLogin : frozen ? copy.frozen : s?.must_change_password ? copy.firstPassword : copy.activated}</td>
                  {lessons.map((l) => {
                    const p = data.lesson_progress.find((x) => x.student_id === m.student_id && x.lesson_id === l.id);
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
      </div>

      {admin && !algonova && <details className="ops-panel">
        <summary>{copy.createStudents}</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const text = String(new FormData(e.currentTarget).get('students'));
            const students = text.split(/\r?\n/).filter((line) => line.trim()).map((line) => {
              const [username, ...names] = line.split(',');
              return { username: username.trim(), display_name: names.join(',').trim() };
            });
            void run(async () => {
              const r = await edge('provision-students', { class_id: current, students });
              setCards(r.cards);
              return { error: null };
            });
          }}
        >
          <label className="ops-field">{copy.createHelp}<textarea name="students" required rows={5} maxLength={5000} /></label>
          <button>{copy.createAccounts}</button>
        </form>
      </details>}

      {cards.length > 0 && (
        <section className="ops-cards" aria-live="polite">
          <h3>{copy.cardsTitle}</h3>
          <p>{copy.cardsHelp}</p>
          <div>{cards.map((c) => <article key={c.username}><strong>{c.username}</strong><code>{c.temporary_password}</code></article>)}</div>
          <button type="button" onClick={() => window.print()}>{copy.printCards}</button>
          <button type="button" onClick={() => setCards([])}>{copy.clearCodes}</button>
        </section>
      )}
      {invite && (
        <aside className="ops-cards" aria-live="polite">
          <p>{copy.inviteHelp}</p>
          <code>{invite}</code>
          <button type="button" onClick={() => void navigator.clipboard.writeText(invite)}>{copy.copyCode}</button>
          <button type="button" onClick={() => setInvite('')}>{copy.clear}</button>
        </aside>
      )}

      {canManageAccounts && !algonova && <><h3>{copy.lessonAccess}</h3>
      <p className="ops-muted">{t.accessHelp}</p>
      <div className="ops-list">
        {lessons.map((l) => {
          const access = data.class_lesson_access.find((a) => a.class_id === current && a.lesson_id === l.id);
          return (
            <form
              key={`${current}-${l.id}-${access?.state}`}
              className="ops-inline ops-lesson-access"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                const open = String(f.get('open') || '');
                void run(async () => {
                  const c = await getSupabaseClient();
                  return c.from('class_lesson_access').upsert({
                    org_id: auth.profile!.org_id, class_id: current, course_id: l.course_id, lesson_id: l.id,
                    state: f.get('state'), open_at: open ? bangkokInputToIso(open) : null,
                  });
                });
              }}
            >
              <span>{localized(l.title, locale)}</span>
              <select name="state" aria-label={localized(l.title, locale)} defaultValue={access?.state ?? 'locked'}>
                {(['hidden', 'locked', 'open'] as const).map((s) => <option key={s} value={s}>{copy.accessStates[s]}</option>)}
              </select>
              <label>{copy.openAt}<input type="datetime-local" name="open" /></label>
              <button>{copy.saveAccess}</button>
            </form>
          );
        })}
      </div></>}
      </>}
    </>
  );
}

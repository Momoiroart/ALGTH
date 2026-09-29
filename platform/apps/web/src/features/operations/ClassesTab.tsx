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
  const selected = visibleClasses.find((c) => c.id === classId) ?? visibleClasses[0];
  const declined = !!selected?.declined_at;
  const pendingReview = selected?.needs_admin_review === true && !declined;
  const canManageAccounts = !declined && (admin || !pendingReview);
  const teachers = data.profiles.filter((p) => p.status === 'active' && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'));
  const newClass = admin ? (
    <details className="ops-panel">
      <summary>{copy.newClass}</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void run(async () => {
            const c = await getSupabaseClient();
            return c.from('classes').insert({ org_id: auth.profile!.org_id, name: String(f.get('name')).trim(), teacher_id: f.get('teacher') });
          });
        }}
      >
        <label className="ops-field">{copy.className}<input name="name" required maxLength={120} /></label>
        <label className="ops-field">{copy.teacher}
          <select name="teacher" required>{teachers.map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select>
        </label>
        <button>{copy.createClass}</button>
      </form>
    </details>
  ) : null;
  if (!selected) return <>{admin && <TeacherAccounts onCreated={() => run(async () => ({error:null}))} />}{newClass}<p>{copy.noClasses}</p></>;
  const current = selected.id;
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const roster = data.class_members.filter((m) => m.class_id === current);
  const availableStudents = data.student_profiles.filter(s => !roster.some(m => m.student_id === s.user_id) && data.profiles.some(p => p.id === s.user_id && p.status === 'active'));
  const lessons = data.lessons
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
  const toggleFreeze = (userId: string, frozen: boolean) => {
    if (!window.confirm(copy.freezeConfirm)) return;
    void run(async () => {
      await edge('freeze-account', { user_id: userId, frozen });
      return { error: null };
    });
  };

  return (
    <>
      <label className="ops-field">
        {copy.classLabel}
        <select value={current} onChange={(e) => setClassId(e.target.value)}>
          {visibleClasses.map((c) => <option key={c.id} value={c.id}>{c.name}{c.declined_at ? ` · ${t.classDeclined}` : c.needs_admin_review ? ` · ${t.reviewPending}` : ''}</option>)}
        </select>
      </label>
      {newClass}
      {admin && <TeacherAccounts onCreated={() => run(async () => ({error:null}))} />}
      <div className="ops-class-heading"><h2 ref={classHeading} tabIndex={declined ? -1 : undefined}>{selected.name}</h2><div className="ops-class-badges">
        <span className="ops-badge" data-status={selected.status}>{selected.status === 'active' ? t.active : selected.status === 'paused' ? t.paused : t.archived}</span>
        {pendingReview && <span className="ops-badge" data-status="pending-review">{t.reviewPending}</span>}
        {declined && <span className="ops-badge" data-status="declined">{t.classDeclined}</span>}
      </div></div>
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
      <div className="ops-class-facts"><span>{name(selected.teacher_id)}</span><span>{roster.length} {roster.length === 1 ? t.student : t.students}</span>
        <Link to={`${base}/logs?class=${encodeURIComponent(current)}`}>{t.openReports}</Link>
        <Link to={`${base}/calendar?class=${encodeURIComponent(current)}`}>{t.openCalendar}</Link>
      </div>
      {!declined && <>{admin && <details className="ops-panel"><summary>{t.manageClass}</summary><p className="ops-muted">{t.assignmentHelp}</p>
        <form key={current + selected.teacher_id + selected.status} className="ops-form-grid" onSubmit={e=>{
          e.preventDefault(); const f=new FormData(e.currentTarget);
          void run(async()=>{const client=await getSupabaseClient();return client.from('classes').update({teacher_id:f.get('teacher'),status:f.get('status')}).eq('id',current).eq('org_id',auth.profile!.org_id);});
        }}>
          <label className="ops-field">{t.assignedTeacher}<select name="teacher" required defaultValue={selected.teacher_id}>{data.profiles.filter(p=>p.id===selected.teacher_id || teachers.some(teacher=>teacher.id===p.id)).map(teacher=><option key={teacher.id} value={teacher.id}>{teacher.display_name}{teacher.status!=='active'?` · ${copy.frozen}`:''}</option>)}</select></label>
          <label className="ops-field">{t.classStatus}<select name="status" defaultValue={selected.status}><option value="active">{t.active}</option><option value="paused">{t.paused}</option><option value="archived">{t.archived}</option></select></label>
          <button>{t.saveClass}</button>
        </form>
        {availableStudents.length ? <form className="ops-inline" onSubmit={e=>{
          e.preventDefault();const f=new FormData(e.currentTarget);
          void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').insert({org_id:auth.profile!.org_id,class_id:current,student_id:f.get('student')});});
        }}><label>{t.addStudent}<select name="student" required>{availableStudents.map(s=><option key={s.user_id} value={s.user_id}>{name(s.user_id)} · {s.username}</option>)}</select></label><button>{t.add}</button></form> : <p>{t.noStudent}</p>}
      </details>}
      {admin && (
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
              const frozen = data.profiles.find((p) => p.id === m.student_id)?.status === 'frozen';
              return (
                <tr key={m.student_id}>
                  <th scope="row">{name(m.student_id)}<small>{s?.username}</small>
                    {(canManageAccounts || admin) && <div className="ops-student-actions" role="group" aria-label={`${copy.actions}: ${name(m.student_id)}`}>
                      {canManageAccounts && <button type="button" onClick={() => resetPassword(m.student_id, s?.username ?? '')}>{copy.resetPassword}</button>}
                      {canManageAccounts && <button type="button" onClick={() => inviteParent(m.student_id)}>{copy.parentInvite}</button>}
                      {admin && <button type="button" onClick={() => toggleFreeze(m.student_id, !frozen)}>{frozen ? copy.unfreeze : copy.freeze}</button>}
                      {admin && <button type="button" onClick={()=>{
                        if(!window.confirm(t.removeConfirm))return;
                        void run(async()=>{const client=await getSupabaseClient();return client.from('class_members').delete().eq('org_id',auth.profile!.org_id).eq('class_id',current).eq('student_id',m.student_id);});
                      }}>{t.removeStudent}</button>}
                    </div>}
                  </th>
                  <td>{frozen ? copy.frozen : s?.must_change_password ? copy.firstPassword : copy.activated}</td>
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

      {admin && <details className="ops-panel">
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

      {canManageAccounts && <><h3>{copy.lessonAccess}</h3>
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

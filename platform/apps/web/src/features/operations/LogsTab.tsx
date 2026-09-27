import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../auth/AuthProvider';
import { formatBangkok } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row } from './useOps';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;

export function LogsTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const me = auth.session?.user.id;
  const teacher = auth.roles.includes('teacher');
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? '';
  const sessionOf = (id: string) => data.sessions.find((s) => s.id === id);
  const myLogs = data.teaching_logs.filter((l) => l.author_id === me).sort((a, b) => b.created_at.localeCompare(a.created_at));
  const toLog = data.sessions
    .filter((s) => s.teacher_id === me && s.status === 'scheduled' && new Date(s.starts_at).getTime() <= Date.now())
    .filter((s) => !myLogs.some((l) => l.session_id === s.id && l.status !== 'draft' && l.status !== 'rejected'))
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
    .slice(0, 10);
  const queue = data.teaching_logs.filter((l) => l.status === 'submitted' && l.author_id !== me);

  return (
    <>
      {teacher && (
        <>
          <h2>{copy.toLog}</h2>
          {toLog.length === 0 ? <p className="ops-muted">{copy.nothingToLog}</p> : toLog.map((s) => (
            <LogForm key={s.id} session={s} data={data} run={run} existing={myLogs.find((l) => l.session_id === s.id)} title={`${className(s.class_id)} · ${formatBangkok(s.starts_at, auth.locale)}`} />
          ))}
          <h2>{copy.myLogs}</h2>
          <ul className="ops-sessions">
            {myLogs.map((l) => {
              const s = sessionOf(l.session_id);
              return (
                <li key={l.id} data-status={l.status}>
                  <div>
                    <strong>{s ? className(s.class_id) : ''}</strong>
                    <span>{s && formatBangkok(s.starts_at, auth.locale)} · {copy.present}: {l.present}/{l.total}</span>
                    {l.review_reason && <span className="ops-flag">{copy.reason}: {l.review_reason}</span>}
                  </div>
                  <span className="ops-badge" data-status={l.status}>{copy.logStatus[l.status as keyof typeof copy.logStatus]}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {admin && (
        <>
          <h2>{copy.reviewQueue}</h2>
          {queue.length === 0 ? <p className="ops-muted">{copy.noReview}</p> : queue.map((l) => <ReviewCard key={l.id} log={l} data={data} run={run} />)}
        </>
      )}
    </>
  );
}

export function LogForm({ session, data, run, existing, title }: { session: Row; data: OpsData; run: Run; existing?: Row; title: string }) {
  const copy = useOpsCopy();
  const roster = data.class_members.filter((m) => m.class_id === session.class_id);
  const name = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const [open, setOpen] = useState(false);

  async function save(form: HTMLFormElement, submit: boolean) {
    const f = new FormData(form);
    const attendance = roster.map((m) => ({ student_id: m.student_id, present: f.getAll('present').includes(m.student_id), comment: data.attendance.find(a => a.log_id === existing?.id && a.student_id === m.student_id)?.comment ?? '' }));
    const lessons = String(f.get('lessons') || '').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean);
    await run(async () => {
      const saved = await rpc('save_teaching_log', {
        p_session: session.id, p_lessons: lessons, p_attendance: attendance, p_guests: Number(f.get('guests') || 0),
        p_note: String(f.get('note') || ''), p_english: f.get('english') === 'on', p_is_ta: f.get('ta') === 'on',
      });
      if (saved.error || !submit) return saved;
      return rpc('submit_teaching_log', { p_log: (saved.data as Row).id });
    });
  }

  return (
    <details className="ops-panel" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{copy.writeLog}: {title}{existing ? ` · ${copy.logStatus[existing.status as keyof typeof copy.logStatus]}` : ''}</summary>
      {existing?.review_reason && <p className="ops-flag">{copy.reason}: {existing.review_reason}</p>}
      <form key={existing?.updated_at ?? 'new'} onSubmit={(e) => { e.preventDefault(); void save(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'submit'); }}>
        <label className="ops-field">{copy.lessonsCovered}<input name="lessons" maxLength={400} defaultValue={existing?.lessons?.join(', ')} /></label>
        <fieldset className="ops-attendance">
          <legend>{copy.present}</legend>
          {roster.map((m) => (
            <label key={m.student_id}><input type="checkbox" name="present" value={m.student_id} defaultChecked={existing ? data.attendance.some(a => a.log_id === existing.id && a.student_id === m.student_id && a.present) : true} />{name(m.student_id)}</label>
          ))}
        </fieldset>
        <label className="ops-field">{copy.guests}<input type="number" name="guests" min={0} max={50} defaultValue={existing?.guests ?? 0} /></label>
        <label className="ops-check"><input type="checkbox" name="english" defaultChecked={existing?.english} />{copy.english}</label>
        <label className="ops-check"><input type="checkbox" name="ta" defaultChecked={existing?.is_ta} />{copy.ta}</label>
        <label className="ops-field">{copy.note}<textarea name="note" rows={3} maxLength={4000} defaultValue={existing?.note} /></label>
        <div className="ops-toolbar">
          <button name="action" value="draft">{copy.saveDraft}</button>
          <button name="action" value="submit" className="primary">{copy.submit}</button>
        </div>
      </form>
    </details>
  );
}

function ReviewCard({ log, data, run }: { log: Row; data: OpsData; run: Run }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const s = data.sessions.find((x) => x.id === log.session_id);
  const evidence = useQuery({
    queryKey: ['evidence', log.id, log.updated_at],
    queryFn: async () => {
      const r = await rpc('teaching_log_evidence', { p_log: log.id });
      if (r.error) throw r.error;
      return r.data as { matches: boolean; flags: string[] };
    },
  });
  return (
    <article className="ops-review">
      <header>
        <strong>{s ? data.classes.find((c) => c.id === s.class_id)?.name : ''}</strong>
        <span>{s && formatBangkok(s.starts_at, auth.locale)} · {data.profiles.find((p) => p.id === log.author_id)?.display_name}</span>
      </header>
      <p>{copy.present}: {log.present}/{log.total} · {log.lessons.join(', ')}{log.english ? ` · ${copy.english}` : ''}{log.is_ta ? ` · ${copy.ta}` : ''}</p>
      {log.note && <p className="ops-muted">{log.note}</p>}
      <div className="ops-evidence" role="status">
        <b>{copy.evidence}:</b>{' '}
        {evidence.data ? (evidence.data.matches ? copy.evidenceOk : evidence.data.flags.map((f) => copy.flags[f] ?? f).join(' · ')) : '…'}
      </div>
      <div className="ops-toolbar">
        <button className="primary" type="button" onClick={() => void run(() => rpc('review_teaching_log', { p_log: log.id, p_approve: true }))}>{copy.approve}</button>
        <button type="button" onClick={() => {
          const reason = window.prompt(copy.rejectReason);
          if (reason?.trim()) void run(() => rpc('review_teaching_log', { p_log: log.id, p_approve: false, p_reason: reason.trim() }));
        }}>{copy.reject}</button>
      </div>
    </article>
  );
}

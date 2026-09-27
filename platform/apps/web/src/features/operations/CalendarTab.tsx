import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { COURSE_RATES, bangkokInputToIso, downloadText, exportICS, formatBangkok } from './domain';
import { rpc, useOpsCopy, type OpsData, type Row } from './useOps';

type Run = (fn: () => PromiseLike<{ error: { code?: string } | null }>, success?: string) => Promise<boolean>;

export function CalendarTab({ data, run, admin }: { data: OpsData; run: Run; admin: boolean }) {
  const auth = useAuth();
  const copy = useOpsCopy();
  const now = Date.now();
  const className = (id: string) => data.classes.find((c) => c.id === id)?.name ?? '';
  const roomName = (id: string | null) => (id && data.rooms.find((r) => r.id === id)?.name) || copy.noRoom;
  const teacherName = (id: string) => data.profiles.find((p) => p.id === id)?.display_name ?? '';
  const visibleSessions = data.sessions.filter((s) => admin || s.teacher_id === auth.session?.user.id);
  const sorted = [...visibleSessions].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  const upcoming = sorted.filter((s) => new Date(s.ends_at).getTime() >= now).slice(0, 40);
  const past = sorted.filter((s) => new Date(s.ends_at).getTime() < now).reverse().slice(0, 20);
  const teachers = data.profiles.filter((p) => p.status === 'active' && data.user_roles.some((r) => r.user_id === p.id && r.role === 'teacher'));

  const exportCalendar = () => {
    const mine = upcoming.filter((s) => s.status === 'scheduled' && (admin || s.teacher_id === auth.session?.user.id));
    downloadText('algorithmics-classes.ics', exportICS(mine.map((s) => ({ id: s.id, starts_at: s.starts_at, ends_at: s.ends_at, name: className(s.class_id), room: roomName(s.room_id) }))), 'text/calendar');
  };

  const list = (rows: Row[]) =>
    rows.length === 0 ? <p className="ops-muted">{copy.noSessions}</p> : (
      <ul className="ops-sessions">
        {rows.map((s) => (
          <li key={s.id} data-status={s.status}>
            <div>
              <strong>{className(s.class_id)}</strong>
              <span>{formatBangkok(s.starts_at, auth.locale)} · {Math.round((new Date(s.ends_at).getTime() - new Date(s.starts_at).getTime()) / 60000)} {copy.minutes}</span>
              <span>{copy.room}: {roomName(s.room_id)} · {copy.teacher}: {teacherName(s.teacher_id)}</span>
              {s.status === 'cancelled' && <span className="ops-flag">{copy.cancelled}{s.cancel_reason ? ` · ${s.cancel_reason}` : ''}</span>}
            </div>
            {admin && s.status === 'scheduled' && new Date(s.starts_at).getTime() > now && (
              <button type="button" onClick={() => {
                const reason = window.prompt(copy.cancelReason);
                if (reason?.trim()) void run(() => rpc('cancel_session', { p_id: s.id, p_reason: reason.trim() }));
              }}>{copy.cancel}</button>
            )}
          </li>
        ))}
      </ul>
    );

  return (
    <>
      <div className="ops-toolbar"><button type="button" onClick={exportCalendar}>{copy.exportIcs}</button></div>
      {admin && (
        <details className="ops-panel">
          <summary>{copy.schedule}</summary>
          <form
            className="ops-form-grid"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const level = String(f.get('level') || '');
              void run(() => rpc('schedule_sessions', {
                p_class: f.get('class'), p_room: f.get('room') || null, p_teacher: f.get('teacher') || null,
                p_first_start: bangkokInputToIso(String(f.get('start'))), p_minutes: Number(f.get('minutes')), p_weeks: Number(f.get('weeks')),
                p_kind: f.get('kind'), p_pay_kind: f.get('payKind'), p_course_levels: level ? [level] : [],
              }));
            }}
          >
            <label className="ops-field">{copy.classLabel}<select name="class" required>{data.classes.filter((c) => c.status === 'active').map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="ops-field">{copy.teacher}<select name="teacher"><option value="">—</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.display_name}</option>)}</select></label>
            <label className="ops-field">{copy.room}<select name="room"><option value="">{copy.noRoom}</option>{data.rooms.filter((r) => r.active).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
            <label className="ops-field">{copy.firstStart}<input type="datetime-local" name="start" required /></label>
            <label className="ops-field">{copy.minutes}<input type="number" name="minutes" min={15} max={480} step={15} defaultValue={90} required /></label>
            <label className="ops-field">{copy.weeks}<input type="number" name="weeks" min={1} max={52} defaultValue={12} required /></label>
            <label className="ops-field">{copy.sessionType}<select name="kind" defaultValue="weekly">{Object.entries(copy.kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="ops-field">{copy.payKind}<select name="payKind">{Object.entries(copy.payKinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="ops-field">{copy.courseLevel}<select name="level"><option value="">—</option>{Object.keys(COURSE_RATES).map((k) => <option key={k} value={k}>{k}</option>)}</select></label>
            <button>{copy.addSessions}</button>
          </form>
        </details>
      )}
      {admin && (
        <details className="ops-panel">
          <summary>{copy.rooms}</summary>
          <ul className="ops-chips">{data.rooms.map((r) => <li key={r.id}>{r.name}{r.branch ? ` · ${r.branch}` : ''} · {r.capacity}</li>)}</ul>
          <form
            className="ops-inline"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void run(async () => {
                const c = await getSupabaseClient();
                return c.from('rooms').insert({ org_id: auth.profile!.org_id, name: String(f.get('name')).trim(), branch: String(f.get('branch')).trim(), capacity: Number(f.get('capacity')) });
              });
            }}
          >
            <label>{copy.roomName}<input name="name" required maxLength={60} /></label>
            <label>{copy.branch}<input name="branch" maxLength={60} /></label>
            <label>{copy.capacity}<input type="number" name="capacity" min={1} max={200} defaultValue={8} required /></label>
            <button>{copy.addRoom}</button>
          </form>
        </details>
      )}
      <h2>{copy.upcoming}</h2>
      {list(upcoming)}
      <h2>{copy.past}</h2>
      {list(past)}
    </>
  );
}

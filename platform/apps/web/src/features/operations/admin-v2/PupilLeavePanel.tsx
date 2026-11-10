import { useEffect, useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { InlineAsk } from './InlineAsk';
import { formatBangkok } from '../domain';
import { friendlyError, rpc, type Row } from '../useOps';
import type { OpsCopy } from '../../../i18n/ops.en';
import { readReplacements, type PupilLeave } from './replacementModel';
import { canHaveLeave, groupByClass, hostCandidates, leaveCandidates, leaveErrorKey, leavesFor, readVisitors } from './pupilLeaveModel';
import type { PupilLeaveCopy } from './pupilLeave.i18n';
import './replacement.css';

type RpcError = { code?: string; message?: string };
type Run = (fn: () => PromiseLike<{ error: RpcError | null }>, success?: string, options?: { showFailureMessage?: boolean; reloadOnFailure?: boolean }) => Promise<boolean>;
type Intent = 'record' | 'withdraw' | 'book' | 'unbook' | 'close' | 'reopen';
type Ask = { leave: string; which: 'close' | 'withdraw' | 'unbook' };

const rpcName: Record<Intent, string> = {
  record: 'record_pupil_leave', withdraw: 'withdraw_pupil_leave', book: 'book_pupil_makeup',
  unbook: 'unbook_pupil_makeup', close: 'close_pupil_leave', reopen: 'reopen_pupil_leave',
};

/**
 * 15c (L5, card 2): one pupil's leave from a booked class lesson, in the admin calendar. The admin records the leave,
 * books the pupil's make-up in a make-up meeting of the class or a lesson of another class, unbooks it, closes the leave
 * without a make-up (asked first), reopens it, or withdraws a leave recorded by mistake (asked first). The round is
 * charged in full either way (Owner 07:00). The server re-checks every rule; its refusals are worded here, never raw.
 * One operation UUID per intent, dropped once it succeeds, so a retry after a lost answer never doubles the write.
 */
export function PupilLeavePanel({ session, sessions, members, profiles, classLabel, orgId, locale, copy, opsCopy, run, disabled, now }: {
  session: Row; sessions: Row[]; members: Row[]; profiles: Row[]; classLabel: (classId: string) => string; orgId: string;
  locale: 'th' | 'en'; copy: PupilLeaveCopy; opsCopy: OpsCopy; run: Run; disabled: boolean; now: number;
}) {
  const id = useId(), client = useQueryClient();
  const query = useQuery({
    queryKey: ['class-replacements', orgId, session.class_id],
    enabled: canHaveLeave(session),
    staleTime: 0,
    queryFn: async () => {
      const result = await rpc('list_class_replacements', { p_class: session.class_id });
      if (result.error) throw result.error;
      return readReplacements(result.data);
    },
  });
  const [pupil, setPupil] = useState(''), [hosts, setHosts] = useState<Record<string, string>>({}), [asking, setAsking] = useState<Ask | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState('');
  const operations = useRef(new Map<string, string>());
  const section = useRef<HTMLElement>(null), alert = useRef<HTMLParagraphElement>(null), askFrom = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  const meetingLabel = (meeting: Row | undefined) => meeting
    ? `${(opsCopy.kinds as Record<string, string>)[meeting.kind] ?? meeting.kind} · ${formatBangkok(meeting.starts_at, locale)}`
    : copy.hostUnknown;
  const profileName = (studentId: string) => {
    const name = profiles.find(p => p.id === studentId)?.display_name;
    return typeof name === 'string' && name.trim() ? name : copy.unnamed;
  };
  const leaveName = (leave: PupilLeave) => leave.display_name?.trim() ? leave.display_name : profileName(leave.student_id);

  const write = async (intent: Intent, args: Record<string, unknown>, success: string) => {
    const key = JSON.stringify([intent, session.id, args.p_student ?? args.p_leave ?? null, args.p_host ?? null]);
    let operation = operations.current.get(key);
    if (!operation) { operation = crypto.randomUUID(); operations.current.set(key, operation); }
    // The pressed button is disabled while the write runs (and may then go away), so focus waits on the section.
    section.current?.focus(); setError(''); setDone(''); setBusy(true);
    try {
      const ok = await run(async () => {
        const result = await rpc(rpcName[intent], { ...args, p_operation: operation });
        if (result.error) {
          const known = leaveErrorKey(result.error);
          setError(known ? copy.errors[known] : friendlyError(result.error, opsCopy));
        }
        return result;
      }, success, { showFailureMessage: false, reloadOnFailure: true });
      // The page's own message sits behind the open dialog, so the success is said here too, where the admin is.
      if (ok) {
        operations.current.delete(key); setDone(success); section.current?.focus();
        if (intent === 'record') setPupil('');
        if (intent === 'book' && typeof args.p_leave === 'string') setHosts(value => ({ ...value, [args.p_leave as string]: '' }));
      } else setError(value => value || opsCopy.saveError);
    } finally {
      setBusy(false);
      // A refusal often means the leave or its meeting moved on: read the class again either way.
      void client.invalidateQueries({ queryKey: ['class-replacements'] });
      if (intent === 'book' || intent === 'unbook' || intent === 'close') void client.invalidateQueries({ queryKey: ['session-visitors'] });
    }
  };

  const heading = <h3 id={`${id}-title`}>{copy.title}</h3>;
  if (!canHaveLeave(session)) return null;
  if (query.isPending) return <section className="admin-replacement admin-leave" aria-labelledby={`${id}-title`}>{heading}<p role="status" className="ops-muted">{copy.loading}</p></section>;
  if (query.isError) return <section className="admin-replacement admin-leave" aria-labelledby={`${id}-title`}>{heading}
    <div role="alert" className="ops-flag"><p>{copy.loadError}</p><button type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div></section>;

  const leaves = leavesFor(session, query.data).filter(leave => leave.state !== 'superseded');
  const candidates = leaveCandidates(session, members, leaves);
  const locked = disabled || busy || query.isFetching;
  // A choice that left the list after a re-read (recorded elsewhere, left the class) is no choice.
  const pickedPupil = candidates.includes(pupil) ? pupil : '';
  const ask = (leave: string, which: Ask['which']) => (event: { currentTarget: HTMLButtonElement }) => {
    askFrom.current = event.currentTarget; setAsking({ leave, which }); setError(''); setDone('');
  };
  const closeAsk = () => { setAsking(null); askFrom.current?.focus(); };
  const asked = (leave: PupilLeave, which: Ask['which']) => asking?.leave === leave.id && asking.which === which;

  return <section ref={section} tabIndex={-1} className="admin-replacement admin-leave" aria-labelledby={`${id}-title`} aria-busy={busy || undefined}>
    <div className="admin-replacement-head">{heading}</div>
    <p className="ops-muted">{copy.help}</p>
    {leaves.length === 0 ? <p className="ops-muted" data-leave-empty="">{copy.empty}</p>
      : <ul className="admin-leave-list">{leaves.map(leave => {
        const name = leaveName(leave), state = leave.state === 'superseded' ? 'pending' : leave.state;
        const host = leave.host_id ? sessions.find(s => s.id === leave.host_id) : undefined;
        const options = state === 'pending' ? hostCandidates(leave, session, sessions, members, query.data, now) : [];
        const picked = options.some(m => m.id === hosts[leave.id]) ? hosts[leave.id] : '';
        return <li key={leave.id} className="admin-leave-item" data-leave={state} data-leave-id={leave.id}>
          <div className="admin-replacement-head">
            <strong>{name}</strong>
            <span className="admin-replacement-chip" data-replacement={state === 'booked' ? 'linked' : state}>{copy.states[state]}</span>
          </div>
          {leave.marked_present && <p className="admin-replacement-owed" role="note">{copy.present}</p>}
          {state === 'booked' && <>
            <p className="admin-replacement-meeting" data-host={leave.host_id ?? undefined}>{copy.bookedIn}{' '}
              <strong>{host && host.class_id !== session.class_id ? `${classLabel(String(host.class_id))} · ` : ''}{meetingLabel(host)}</strong></p>
            <div className="admin-replacement-actions">
              <button type="button" className="admin-replacement-quiet" disabled={locked} aria-expanded={asked(leave, 'unbook')} onClick={ask(leave.id, 'unbook')}>{copy.unbook}</button>
            </div>
            {asked(leave, 'unbook') && <InlineAsk danger busy={locked} text={copy.askUnbook(name, meetingLabel(host))} ok={copy.unbook} cancel={copy.cancel}
              onOk={() => { if (locked) return; section.current?.focus(); setAsking(null); void write('unbook', { p_leave: leave.id }, copy.unbookedDone); }}
              onCancel={closeAsk} />}
          </>}
          {state === 'closed' && <div className="admin-replacement-actions">
            <button type="button" disabled={locked} onClick={() => void write('reopen', { p_leave: leave.id }, copy.reopenedDone)}>{copy.reopen}</button>
          </div>}
          {state === 'pending' && <>
            {leave.host_id && <p className="admin-replacement-owed" role="note">{copy.hostCancelled}</p>}
            {options.length
              ? <form className="admin-replacement-link" onSubmit={event => {
                  event.preventDefault();
                  if (!picked || locked) return;
                  void write('book', { p_leave: leave.id, p_host: picked }, copy.bookedDone);
                }}>
                  <label className="ops-field">{copy.host}
                    <select value={picked} required aria-describedby={`${id}-${leave.id}-host-help`}
                      onChange={event => setHosts(value => ({ ...value, [leave.id]: event.target.value }))}>
                      <option value="" disabled>—</option>
                      {groupByClass(options).map(group => <optgroup key={group.classId}
                        label={group.classId === session.class_id ? `${copy.ownClass} · ${classLabel(group.classId)}` : classLabel(group.classId)}>
                        {group.meetings.map(meeting => <option key={meeting.id} value={meeting.id}>{meetingLabel(meeting)}</option>)}
                      </optgroup>)}
                    </select>
                  </label>
                  <p id={`${id}-${leave.id}-host-help`} className="ops-muted">{copy.hostHelp}</p>
                  <button type="submit" disabled={locked || !picked}>{copy.book}</button>
                </form>
              : <p className="admin-replacement-none">{copy.noHosts}</p>}
            <div className="admin-replacement-actions">
              {leave.host_id && <button type="button" className="admin-replacement-quiet" disabled={locked}
                onClick={() => void write('unbook', { p_leave: leave.id }, copy.unbookedDone)}>{copy.unbook}</button>}
              <button type="button" className="admin-replacement-quiet" disabled={locked} aria-expanded={asked(leave, 'close')} onClick={ask(leave.id, 'close')}>{copy.close}</button>
              <button type="button" className="admin-replacement-quiet" disabled={locked} aria-expanded={asked(leave, 'withdraw')} onClick={ask(leave.id, 'withdraw')}>{copy.withdraw}</button>
            </div>
            {asked(leave, 'close') && <InlineAsk danger busy={locked} text={copy.askClose(name)} ok={copy.close} cancel={copy.cancel}
              onOk={() => { if (locked) return; section.current?.focus(); setAsking(null); void write('close', { p_leave: leave.id }, copy.closedDone); }}
              onCancel={closeAsk} />}
            {asked(leave, 'withdraw') && <InlineAsk danger busy={locked} text={copy.askWithdraw(name)} ok={copy.withdraw} cancel={copy.cancel}
              onOk={() => { if (locked) return; section.current?.focus(); setAsking(null); void write('withdraw', { p_leave: leave.id }, copy.withdrawnDone); }}
              onCancel={closeAsk} />}
          </>}
        </li>;
      })}</ul>}
    {candidates.length
      ? <form className="admin-replacement-link" onSubmit={event => {
          event.preventDefault();
          if (!pickedPupil || locked) return;
          void write('record', { p_student: pickedPupil, p_original: session.id }, copy.recordedDone);
        }}>
          <label className="ops-field">{copy.pupil}
            <select value={pickedPupil} required onChange={event => setPupil(event.target.value)}>
              <option value="" disabled>—</option>
              {candidates.map(studentId => ({ studentId, name: profileName(studentId) }))
                .sort((a, b) => a.name.localeCompare(b.name, locale) || a.studentId.localeCompare(b.studentId))
                .map(({ studentId, name }) => <option key={studentId} value={studentId}>{name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={locked || !pickedPupil}>{copy.record}</button>
        </form>
      : leaves.length > 0 && <p className="ops-muted">{copy.noPupils}</p>}
    {error && <p ref={alert} tabIndex={-1} role="alert" className="ops-flag ops-form-note">{error}</p>}
    {/* Always in the page, so a screen reader hears the text when it arrives. */}
    <p role="status" className="admin-replacement-done" data-leave-done={done ? '' : undefined}>{done}</p>
  </section>;
}

/**
 * 15c (L6a, L6b): who joins this meeting for a make-up, for its admin or teacher. Shown only when someone does; a
 * meeting the reader may not see (or a failed read) shows nothing. Pupil names only: no class, leave or fee data.
 */
export function SessionVisitors({ session, orgId, copy }: { session: Row; orgId: string; copy: PupilLeaveCopy }) {
  const id = useId();
  const query = useQuery({
    queryKey: ['session-visitors', orgId, session.id],
    enabled: session.status === 'scheduled',
    staleTime: 0,
    retry: false,
    queryFn: async () => {
      const result = await rpc('list_session_visitors', { p_session: session.id });
      if (result.error) throw result.error;
      return readVisitors(result.data);
    },
  });
  if (session.status !== 'scheduled' || !query.data?.length) return null;
  return <section className="admin-leave-visitors" aria-labelledby={`${id}-title`} data-session-visitors="">
    <h3 id={`${id}-title`}>{copy.visitors}</h3>
    <ul>{query.data.map(v => <li key={v.student_id}>{v.display_name?.trim() ? v.display_name : copy.unnamed}</li>)}</ul>
    <p className="ops-muted">{copy.visitorsHint}</p>
  </section>;
}

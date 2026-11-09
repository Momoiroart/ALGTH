import { useEffect, useId, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { InlineAsk } from './InlineAsk';
import { formatBangkok } from '../domain';
import { friendlyError, rpc, type Row } from '../useOps';
import type { OpsCopy } from '../../../i18n/ops.en';
import { canHaveReplacement, readReplacements, replacementErrorKey, replacementState } from './replacementModel';
import type { ReplacementCopy } from './replacement.i18n';
import './replacement.css';

type RpcError = { code?: string; message?: string };
type Run = (fn: () => PromiseLike<{ error: RpcError | null }>, success?: string, options?: { showFailureMessage?: boolean; reloadOnFailure?: boolean }) => Promise<boolean>;
type Intent = 'link' | 'unlink' | 'close' | 'reopen';

/**
 * Card 1a (L4): the Replacement section of a cancelled lesson in the admin calendar. The lesson waits for its replacement
 * date; any admin who can cancel a lesson may link the meeting that replaces it, unlink it, close the lesson without one
 * (asked first) or reopen it. The server re-checks every rule; its refusals are worded here and never shown raw.
 * One operation UUID per intent, dropped once it succeeds, so a retry after a lost answer never doubles the write.
 */
export function ReplacementPanel({ session, sessions, orgId, locale, copy, opsCopy, run, disabled }: {
  session: Row; sessions: Row[]; orgId: string; locale: 'th' | 'en'; copy: ReplacementCopy; opsCopy: OpsCopy; run: Run; disabled: boolean;
}) {
  const id = useId(), client = useQueryClient();
  const query = useQuery({
    queryKey: ['class-replacements', orgId, session.class_id],
    staleTime: 0,
    queryFn: async () => {
      const result = await rpc('list_class_replacements', { p_class: session.class_id });
      if (result.error) throw result.error;
      return readReplacements(result.data);
    },
  });
  const [choice, setChoice] = useState(''), [asking, setAsking] = useState<'close' | 'unlink' | null>(null);
  const [error, setError] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState('');
  const operations = useRef(new Map<string, string>());
  const section = useRef<HTMLElement>(null), alert = useRef<HTMLParagraphElement>(null), askFrom = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (error) alert.current?.focus(); }, [error]);

  const label = (meeting: Row | undefined) => meeting
    ? `${(opsCopy.kinds as Record<string, string>)[meeting.kind] ?? meeting.kind} · ${formatBangkok(meeting.starts_at, locale)}`
    : copy.linkedUnknown;

  const write = async (intent: Intent, args: Record<string, unknown>, success: string) => {
    const key = JSON.stringify([intent, session.id, args.p_successor ?? null]);
    let operation = operations.current.get(key);
    if (!operation) { operation = crypto.randomUUID(); operations.current.set(key, operation); }
    const name = { link: 'link_replacement', unlink: 'unlink_replacement', close: 'close_replacement', reopen: 'reopen_replacement' }[intent];
    // The pressed button is disabled while the write runs (and may then go away), so focus waits on the section.
    section.current?.focus(); setError(''); setDone(''); setBusy(true);
    try {
      const ok = await run(async () => {
        const result = await rpc(name, { ...args, p_operation: operation });
        if (result.error) {
          const known = replacementErrorKey(result.error);
          setError(known ? copy.errors[known] : friendlyError(result.error, opsCopy));
        }
        return result;
      }, success, { showFailureMessage: false, reloadOnFailure: true });
      // The page's own message sits behind the open dialog, so the success is said here too, where the admin is.
      if (ok) { operations.current.delete(key); setChoice(''); setDone(success); section.current?.focus(); }
      else setError(value => value || opsCopy.saveError);
    } finally {
      setBusy(false);
      // A refusal often means the lesson moved on (linked, closed or charged elsewhere): read it again either way.
      void client.invalidateQueries({ queryKey: ['class-replacements'] });
    }
  };

  const heading = <h3 id={`${id}-title`}>{copy.title}</h3>;
  if (query.isPending) return <section className="admin-replacement" aria-labelledby={`${id}-title`}>{heading}<p role="status" className="ops-muted">{copy.loading}</p></section>;
  if (query.isError) return <section className="admin-replacement" aria-labelledby={`${id}-title`}>{heading}
    <div role="alert" className="ops-flag"><p>{copy.loadError}</p><button type="button" onClick={() => void query.refetch()}>{copy.retry}</button></div></section>;

  // A cancelled meeting that itself replaced another lesson (owed) is not an original: its lesson shows the link.
  if (!canHaveReplacement(session, query.data)) return null;
  const state = replacementState(session, sessions, query.data);
  const lesson = label(session), locked = disabled || busy || query.isFetching;
  // A choice that left the list after a re-read (linked elsewhere, cancelled) is no choice.
  const picked = state.kind === 'pending' && state.candidates.some(meeting => meeting.id === choice) ? choice : '';
  const ask = (which: 'close' | 'unlink') => (event: { currentTarget: HTMLButtonElement }) => { askFrom.current = event.currentTarget; setAsking(which); setError(''); setDone(''); };
  return <section ref={section} tabIndex={-1} className="admin-replacement" data-replacement={state.kind} aria-labelledby={`${id}-title`} aria-busy={busy || undefined}>
    <div className="admin-replacement-head">
      {heading}
      <span className="admin-replacement-chip" data-replacement={state.kind}>
        {state.kind === 'pending' ? copy.pending : state.kind === 'closed' ? copy.closed : copy.linked}
      </span>
    </div>
    {state.kind === 'linked' && <>
      <p className="admin-replacement-meeting" data-successor={state.successorId}><strong>{label(state.successor)}</strong></p>
      {state.owed && <p className="admin-replacement-owed">{copy.owed}</p>}
      {!state.owed && <div className="admin-replacement-actions">
        <button type="button" className="admin-replacement-quiet" disabled={locked} aria-expanded={asking === 'unlink'} onClick={ask('unlink')}>{copy.unlink}</button>
      </div>}
      {asking === 'unlink' && <InlineAsk danger busy={locked} text={copy.askUnlink(label(state.successor))} ok={copy.unlink} cancel={copy.cancel}
        // The ask and its button go away, so focus waits on the section instead of dropping to the page.
        onOk={() => { if (locked) return; section.current?.focus(); setAsking(null); void write('unlink', { p_successor: state.successorId }, copy.unlinkedDone); }}
        onCancel={() => { setAsking(null); askFrom.current?.focus(); }} />}
    </>}
    {state.kind === 'closed' && <>
      <p className="ops-muted">{copy.closedHelp}</p>
      <div className="admin-replacement-actions">
        <button type="button" disabled={locked} onClick={() => void write('reopen', { p_original: session.id }, copy.reopenedDone)}>{copy.reopen}</button>
      </div>
    </>}
    {state.kind === 'pending' && <>
      <p className="ops-muted">{copy.pendingHelp}</p>
      {state.candidates.length
        ? <form className="admin-replacement-link" onSubmit={event => {
            event.preventDefault();
            if (!picked || locked) return;
            void write('link', { p_original: session.id, p_successor: picked }, copy.linkedDone);
          }}>
            <label className="ops-field">{copy.choose}
              <select value={picked} required aria-describedby={`${id}-choose-help`} onChange={event => setChoice(event.target.value)}>
                <option value="" disabled>—</option>
                {state.candidates.map(meeting => <option key={meeting.id} value={meeting.id}>{label(meeting)}</option>)}
              </select>
            </label>
            <p id={`${id}-choose-help`} className="ops-muted">{copy.chooseHelp}</p>
            <button type="submit" disabled={locked || !picked}>{copy.link}</button>
          </form>
        : <p className="admin-replacement-none">{copy.none}</p>}
      <div className="admin-replacement-actions">
        <button type="button" className="admin-replacement-quiet" disabled={locked} aria-expanded={asking === 'close'} onClick={ask('close')}>{copy.close}</button>
      </div>
      {asking === 'close' && <InlineAsk danger busy={locked} text={copy.askClose(lesson)} ok={copy.close} cancel={copy.cancel}
        onOk={() => { if (locked) return; section.current?.focus(); setAsking(null); void write('close', { p_original: session.id }, copy.closedDone); }}
        onCancel={() => { setAsking(null); askFrom.current?.focus(); }} />}
    </>}
    {error && <p ref={alert} tabIndex={-1} role="alert" className="ops-flag ops-form-note">{error}</p>}
    {/* Always in the page, so a screen reader hears the text when it arrives (r2.7, Relief 02:32 #4). */}
    <p role="status" className="admin-replacement-done" data-replacement-done={done ? '' : undefined}>{done}</p>
  </section>;
}

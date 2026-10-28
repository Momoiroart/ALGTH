import { useCallback, useEffect, useRef, useState } from 'react';
import { getSupabaseClient } from '../../../lib/backend-client';
import { parseSetupDrafts, type SetupDraft, type SetupDraftPayload } from './setupDraftModel';

export type DraftSave = { ok: true; savedAt: string } | { ok: false; tooMany: boolean };

/** The admin's own saved setups. Saves and deletes run one after another, so a save still on its way can never
 *  bring back a draft that Create has just deleted. */
export function useSetupDrafts(enabled: boolean) {
  const [list, setList] = useState<SetupDraft[]>([]), [loadFailed, setLoadFailed] = useState(false);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const serial = useCallback(<T,>(op: () => Promise<T>) => { const next = queue.current.then(op, op); queue.current = next.catch(() => undefined); return next; }, []);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    void serial(async () => {
      try {
        const { data, error } = await (await getSupabaseClient()).rpc('class_setup_drafts');
        if (!live) return;
        if (error) setLoadFailed(true); else { setLoadFailed(false); setList(parseSetupDrafts(data)); }
      } catch { if (live) setLoadFailed(true); }
    });
    return () => { live = false; };
  }, [enabled, serial]);
  const save = useCallback((id: string, step: number, payload: SetupDraftPayload) => serial(async (): Promise<DraftSave> => {
    try {
      const { data, error } = await (await getSupabaseClient()).rpc('save_class_setup_draft', { p_id: id, p_step: step, p_payload: payload });
      if (error || typeof data !== 'string') return { ok: false, tooMany: !!error?.message?.includes('Too many drafts') };
      setList(previous => [{ id, step, savedAt: data, payload }, ...previous.filter(draft => draft.id !== id)]);
      return { ok: true, savedAt: data };
    } catch { return { ok: false, tooMany: false }; }
  }), [serial]);
  const remove = useCallback((id: string) => serial(async () => {
    try {
      const { error } = await (await getSupabaseClient()).rpc('delete_class_setup_draft', { p_id: id });
      if (error) return false;
      setList(previous => previous.filter(draft => draft.id !== id));
      return true;
    } catch { return false; }
  }), [serial]);
  return { list, loadFailed, save, remove };
}

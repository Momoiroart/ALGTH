import { useEffect, useMemo, useRef, useState } from 'react';
import { getSupabaseClient } from '../../../lib/backend-client';
import { familyLookupEmails, familyMatchState, parseFamilyMatches, type pupilFamilies } from './guidedSetupPupilsModel';

export type FamilyMatchSummary = { open: string[]; joined: string[]; checking: boolean };
const none: ReadonlyMap<string, number> = new Map();

/** Asks which family emails are already a family of this school. A failed lookup reads as no match:
 *  setup-class still links an existing parent by email, exactly as before this notice existed. */
export function useFamilyMatches(families: ReturnType<typeof pupilFamilies>, onSummary?: (summary: FamilyMatchSummary) => void) {
  const key = familyLookupEmails(families).join('\n');
  const [found, setFound] = useState<{ key: string; matches: ReadonlyMap<string, number> }>({ key: '', matches: none });
  const [accepted, setAccepted] = useState<string[]>([]);
  useEffect(() => {
    if (!key) return;
    let live = true;
    const timer = setTimeout(async () => {
      let matches = none;
      try {
        const { data, error } = await (await getSupabaseClient()).rpc('class_setup_family_matches', { p_emails: key.split('\n') });
        if (!error) matches = parseFamilyMatches(data);
      } catch { /* advisory only */ }
      if (live) setFound({ key, matches });
    }, 400);
    return () => { live = false; clearTimeout(timer); };
  }, [key]);
  // A choice belongs to an email still in the list; a removed and retyped email is asked again.
  useEffect(() => {
    setAccepted(previous => {
      const next = previous.filter(email => families.some(family => family.email === email));
      return next.length === previous.length ? previous : next;
    });
  }, [families]);
  const checking = !!key && found.key !== key;
  const state = useMemo(() => familyMatchState(families, found.matches, accepted), [families, found.matches, accepted]);
  const summary = useRef(onSummary);
  summary.current = onSummary;
  const signature = JSON.stringify([state.open, state.joined, checking]);
  useEffect(() => { summary.current?.({ ...state, checking }); }, [signature]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => summary.current?.({ open: [], joined: [], checking: false }), []);
  return { matches: found.matches, ...state, checking,
    accept: (email: string) => setAccepted(previous => previous.includes(email) ? previous : [...previous, email]) };
}

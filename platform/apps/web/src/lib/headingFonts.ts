import { useEffect, useSyncExternalStore } from 'react';

export type HeadingFont = 'nunito' | 'mitr';
type FontStatus = 'unloaded' | 'loading' | 'ready' | 'error';
const prefix = 'algth.heading-font.';

/** Local appearance only. No identity is sent to the font loader or any backend. */
export function createHeadingFonts(storage: () => Pick<Storage, 'getItem' | 'setItem'> | undefined, loadMitr: () => Promise<void>) {
  const choices = new Map<string, HeadingFont>();
  const temporary = new Map<string, boolean>();
  const listeners = new Set<() => void>();
  let status: FontStatus = 'unloaded'; let pending: Promise<boolean> | null = null;
  const emit = () => listeners.forEach(listener => listener());
  const get = (user: string | null): HeadingFont => {
    if (!user) return 'nunito';
    if (!choices.has(user)) {
      let choice: HeadingFont = 'nunito';
      try { const local = storage(); if (!local) throw new Error('Storage unavailable'); if (local.getItem(prefix + user) === 'mitr') choice = 'mitr'; temporary.set(user, false); }
      catch { temporary.set(user, true); /* default on a blocked first read */ }
      choices.set(user, choice);
    }
    return choices.get(user)!;
  };
  const set = (user: string, choice: HeadingFont) => {
    if (!user || (choice !== 'nunito' && choice !== 'mitr')) return;
    choices.set(user, choice);
    try { const local = storage(); if (!local) throw new Error('Storage unavailable'); local.setItem(prefix + user, choice); temporary.set(user, false); }
    catch { temporary.set(user, true); /* this page still remembers the choice */ }
    emit();
  };
  const ensureMitr = (): Promise<boolean> => {
    if (status === 'ready') return Promise.resolve(true);
    if (pending) return pending;
    pending = Promise.resolve().then(loadMitr).then(() => { status = 'ready'; return true; }, () => { status = 'error'; return false; })
      .then(ok => { pending = null; emit(); return ok; });
    status = 'loading'; emit(); return pending;
  };
  const outside = (key: string | null) => {
    if (key !== null && !key.startsWith(prefix)) return;
    if (key === null) choices.clear(); else choices.delete(key.slice(prefix.length));
    emit();
  };
  return { get, set, ensureMitr, outside, temporary: (user: string | null) => !!user && temporary.get(user) === true, status: () => status, subscribe: (listener: () => void) => {
    listeners.add(listener); return () => { listeners.delete(listener); };
  } };
}

export const headingFonts = createHeadingFonts(() => typeof localStorage === 'undefined' ? undefined : localStorage, async () => {
  await Promise.all([import('@fontsource/mitr/thai-600.css'), import('@fontsource/mitr/latin-600.css')]);
  // Wait for both Thai and Latin glyphs before changing geometry. CSS is self-hosted and imported only on selection.
  if (typeof document !== 'undefined' && document.fonts) {
    const faces = await document.fonts.load('600 1em "Mitr"', 'กA');
    if (!faces.length) throw new Error('Font unavailable');
  }
});
const subscribe = (listener: () => void) => {
  const onStorage = (event: StorageEvent) => headingFonts.outside(event.key);
  if (typeof window !== 'undefined') window.addEventListener('storage', onStorage);
  const unsubscribe = headingFonts.subscribe(listener);
  return () => { unsubscribe(); if (typeof window !== 'undefined') window.removeEventListener('storage', onStorage); };
};

export function useHeadingFont(user: string | null) {
  const choice = useSyncExternalStore(subscribe, () => headingFonts.get(user), () => 'nunito' as const);
  const status = useSyncExternalStore(subscribe, headingFonts.status, () => 'unloaded' as const);
  const temporary = useSyncExternalStore(subscribe, () => headingFonts.temporary(user), () => false);
  useEffect(() => { if (user && choice === 'mitr' && status === 'unloaded') void headingFonts.ensureMitr(); }, [user, choice, status]);
  const applied: HeadingFont = choice === 'mitr' && status === 'ready' ? 'mitr' : 'nunito';
  return { choice, applied, temporary, status: choice === 'mitr' ? status : 'ready' as FontStatus };
}

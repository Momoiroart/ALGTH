import { useSyncExternalStore } from 'react';

/** The admin phone layout's width, the same as the shell's phone rules in workspace.css. */
export const PHONE = '(max-width: 639px)';
// One list for the page, made on first use (Relief 14:47 nit 10).
let list: MediaQueryList | null | undefined;
const media = () => list === undefined ? (list = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(PHONE) : null) : list;
const subscribe = (listener: () => void) => { const phone = media(); phone?.addEventListener('change', listener); return () => phone?.removeEventListener('change', listener); };

/** True on a phone-width screen; the server markup (and the tests' static render) is the wide one. */
export function usePhone() {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
}

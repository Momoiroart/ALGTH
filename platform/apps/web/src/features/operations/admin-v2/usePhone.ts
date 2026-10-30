import { useSyncExternalStore } from 'react';

/** The admin phone layout's width, the same as the shell's phone rules in workspace.css. */
export const PHONE = '(max-width: 639px)';
const media = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(PHONE) : null;
const subscribe = (listener: () => void) => { const list = media(); list?.addEventListener('change', listener); return () => list?.removeEventListener('change', listener); };

/** True on a phone-width screen; the server markup (and the tests' static render) is the wide one. */
export function usePhone() {
  return useSyncExternalStore(subscribe, () => media()?.matches ?? false, () => false);
}

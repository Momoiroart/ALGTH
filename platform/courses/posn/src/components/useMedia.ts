// A live CSS media query. Server render (and tests) default to the narrow layout.
import { useSyncExternalStore } from 'react';

/** Three columns (code | working space | side panel) once the player has about 1200 px: 1200 + the host's 2 x 16 px padding. */
export const WIDE = '(min-width: 1232px)';
/** Two columns (code | work) from tablet portrait up. */
export const MEDIUM = '(min-width: 760px)';

const media = (query: string) => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query) : null);

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    notify => { const list = media(query); list?.addEventListener('change', notify); return () => list?.removeEventListener('change', notify); },
    () => media(query)?.matches ?? false,
    () => false,
  );
}

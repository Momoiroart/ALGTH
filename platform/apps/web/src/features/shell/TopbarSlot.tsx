// A4 (the 30 Oct lesson plan, "the top bar keeps only Lessons, the stepper and language"; Relief 30 Oct 18:45 #2): a place
// in the app's top bar for a page's own header. From 1024 px a lesson page puts its header there (LessonPage), so the top
// of the page is one row; the brand and the account step aside for it (student.css), the language stays.
import { createContext, useContext, useSyncExternalStore, type ReactNode } from 'react';

export const TopbarSlot = createContext<HTMLElement | null>(null);
/** The top bar's place for a page header, or null (no app shell around the page, as in a test). */
export const useTopbarSlot = () => useContext(TopbarSlot);
/** The app's language list (the top bar's), for a page header that hides the top bar's right end: on a phone the HKICO
 * lesson bar takes the whole top bar (mock/t1-lesson-phone.png) and offers the language inside its More menu. */
export const LanguagePicker = createContext<ReactNode>(null);
export const useLanguagePicker = () => useContext(LanguagePicker);

const WIDE = '(min-width: 1024px)';
const subscribe = (change: () => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => {};
  const list = window.matchMedia(WIDE);
  list.addEventListener?.('change', change);
  return () => list.removeEventListener?.('change', change);
};
/** True from 1024 px, where the lesson header sits in the top bar. */
export const useWide = () => useSyncExternalStore(subscribe, () => typeof window.matchMedia === 'function' && window.matchMedia(WIDE).matches, () => false);

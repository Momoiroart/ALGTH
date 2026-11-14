// The Owner 30 Oct 20:42 ("one side make the improvement revise it, and another rework on it"): two lesson page layouts in one
// build, picked with ?layout=revise or ?layout=rework and kept for the tab (sessionStorage); ?layout= with no value goes back
// to the default. The pick is html[data-lesson-layout], which lesson-revise.css and lesson-rework.css are scoped to; markup
// that differs reads useLessonLayout(). The Owner 31 Oct 06:42 picked REWORK as the lesson layout; ?layout=revise stays as a
// fallback.
import { useEffect, useState } from 'react';

export const LESSON_LAYOUTS = ['revise', 'rework'] as const;
export type LessonLayout = typeof LESSON_LAYOUTS[number];
export const DEFAULT_LESSON_LAYOUT: LessonLayout = 'rework';
export const LESSON_LAYOUT_KEY = 'lesson-layout';
/** P1 (13 Nov): the HKICO lesson flow's own mark on html. Neither layout sheet is scoped to it, so neither styles the flow. */
export const LESSON_FLOW_MARK = 'flow';

const known = (value: string | null | undefined): value is LessonLayout => (LESSON_LAYOUTS as readonly string[]).includes(value ?? '');

/** The layout for this address and tab: the query wins and is remembered; an empty ?layout= forgets it. */
export function readLessonLayout(search: string, store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null): LessonLayout {
  const query = new URLSearchParams(search);
  if (query.has('layout')) {
    const asked = query.get('layout');
    try { if (known(asked)) store?.setItem(LESSON_LAYOUT_KEY, asked); else store?.removeItem(LESSON_LAYOUT_KEY); } catch { /* storage blocked */ }
    if (known(asked)) return asked;
    return DEFAULT_LESSON_LAYOUT;
  }
  let kept: string | null = null;
  try { kept = store?.getItem(LESSON_LAYOUT_KEY) ?? null; } catch { /* storage blocked */ }
  return known(kept) ? kept : DEFAULT_LESSON_LAYOUT;
}

const session = (): Storage | null => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } };

/** The lesson page's layout; while mounted, html carries it as data-lesson-layout. */
export function useLessonLayout(): LessonLayout {
  const [layout] = useState<LessonLayout>(() => typeof location === 'undefined' ? DEFAULT_LESSON_LAYOUT : readLessonLayout(location.search, session()));
  useEffect(() => {
    const root = typeof document === 'undefined' ? null : document.documentElement;
    if (!root?.dataset) return;
    root.dataset.lessonLayout = layout;
    return () => { if (root.dataset.lessonLayout === layout || root.dataset.lessonLayout === LESSON_FLOW_MARK) delete root.dataset.lessonLayout; };
  }, [layout]);
  return layout;
}

/** While the lesson flow is on screen html carries its mark instead of the layout's; the layout comes back when it leaves. */
export function useLessonFlowMark(on: boolean, layout: LessonLayout): void {
  useEffect(() => {
    const root = typeof document === 'undefined' ? null : document.documentElement;
    if (!on || !root?.dataset) return;
    root.dataset.lessonLayout = LESSON_FLOW_MARK;
    return () => { if (root.dataset.lessonLayout === LESSON_FLOW_MARK) root.dataset.lessonLayout = layout; };
  }, [on, layout]);
}

import { Link, type LinkProps } from 'react-router';
import { calm, getDevicePrefs, useDevicePrefs } from '../../lib/devicePrefs';
import { players } from './players';

export const loadLessonPage = () => import('./LessonPage');
/** Code only: no lesson query, progress write or speculative navigation. */
export async function warmLesson(kind?: string) {
  await loadLessonPage();
  if (!calm(getDevicePrefs()) && kind && Object.hasOwn(players, kind)) await players[kind]!();
}

/** Native transitions preserve normal link semantics; unsupported browsers cut immediately. */
export function LearnerLink({ lessonKind, onPointerEnter, onFocus, ...props }: LinkProps & { lessonKind?: string }) {
  const prefs = useDevicePrefs();
  const warm = () => { if (lessonKind) void warmLesson(lessonKind).catch(() => undefined); };
  return <Link {...props} viewTransition={!calm(prefs)}
    onPointerEnter={event => { onPointerEnter?.(event); warm(); }}
    onFocus={event => { onFocus?.(event); warm(); }}/>;
}

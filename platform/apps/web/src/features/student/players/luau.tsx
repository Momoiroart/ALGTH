// The Luau studio lesson player (runtime, editor and 3D world): loaded only for lessons.kind = 'luau'.
import { useMemo } from 'react';
import { LessonPlayground, lessons } from '@algorithmics/luau';
import { useAuth } from '../../auth/AuthProvider';
import { useHighlights } from '../highlights';
import { unlockedUpgrades } from '../worldGrowth';
import type { PlayerModule, PlayerProps } from '../players';

// initialCompleted (the lesson was passed before this visit) is handed on by name: it opens the lesson's "Try a change"
// card at once (lesson idea 7); the name _completed is kept from when the player dropped it. learnerName (the display
// name) passes through: Thai lesson text addresses the learner by it only in a {learner} slot. finishSlot stays
// out: in Luau's one-screen layout the "You did it" card at the page's top already shows the next step, while the output box that would
// hold it scrolls and hides behind the phone and tablet tabs (Relief's 2 Oct 15:03 P3 #2).
// My world grows (idea 2): the places the learner's XP has opened appear in the lesson's world. The XP is Home's
// (useHighlights), refreshed after a finish, so a place opened by this lesson appears without a reload. The list keeps
// one identity while it is unchanged, so the world rebuilds the places only when one opens.
// The clean retry (initialCleanRetry, initialRetry, onRetry) stays out: Luau has no Practise again, and its passing
// code stays in the editor, so a re-run is no retry (the Owner's 5 Oct 14:24 decision leaves Luau as it is).
function LuauPlayer({ slug, initialCompleted: _completed, finishSlot: _finish, initialCleanRetry: _clean, initialRetry: _open, onRetry: _retry, ...props }: PlayerProps) {
  const auth = useAuth(); const highlights = useHighlights();
  const lesson = lessons.find(item => item.id === slug)!;
  const opened = unlockedUpgrades(highlights.data?.xp ?? 0).join(' ');
  const upgrades = useMemo(() => (opened ? opened.split(' ') : []), [opened]);
  return <LessonPlayground lesson={lesson} {...props} upgrades={upgrades} initialCompleted={_completed} cosmetics={{ shirt: auth.student?.theme_color || '#7652c8', pants: '#34415e', hat: null, props: [] }}/>;
}

export const player: PlayerModule = { find: slug => lessons.find(lesson => lesson.id === slug), Player: LuauPlayer };

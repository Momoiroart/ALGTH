// The Luau studio lesson player (runtime, editor and 3D world): loaded only for lessons.kind = 'luau'.
import { LessonPlayground, lessons } from '@algorithmics/luau';
import { useAuth } from '../../auth/AuthProvider';
import type { PlayerModule, PlayerProps } from '../players';

// initialCompleted is for players that use it; the Luau player does not yet. learnerName (the display
// name) passes through: Thai lesson text addresses the learner by it only in a {learner} slot. finishSlot stays
// out: in Luau's one-screen layout the "You did it" card at the page's top already shows the next step, while the output box that would
// hold it scrolls and hides behind the phone and tablet tabs (Relief's 2 Oct 15:03 P3 #2).
function LuauPlayer({ slug, initialCompleted: _completed, finishSlot: _finish, ...props }: PlayerProps) {
  const auth = useAuth();
  const lesson = lessons.find(item => item.id === slug)!;
  return <LessonPlayground lesson={lesson} {...props} cosmetics={{ shirt: auth.student?.theme_color || '#7652c8', pants: '#34415e', hat: null, props: [] }}/>;
}

export const player: PlayerModule = { find: slug => lessons.find(lesson => lesson.id === slug), Player: LuauPlayer };

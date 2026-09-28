// The Luau studio lesson player (runtime, editor and 3D world): loaded only for lessons.kind = 'luau'.
import { LessonPlayground, lessons } from '@algorithmics/luau';
import { useAuth } from '../../auth/AuthProvider';
import type { PlayerModule, PlayerProps } from '../players';

// initialCompleted and learnerName are for players that use them; the Luau player does not yet.
function LuauPlayer({ slug, initialCompleted: _completed, learnerName: _name, ...props }: PlayerProps) {
  const auth = useAuth();
  const lesson = lessons.find(item => item.id === slug)!;
  return <LessonPlayground lesson={lesson} {...props} cosmetics={{ shirt: auth.student?.theme_color || '#7652c8', pants: '#34415e', hat: null, props: [] }}/>;
}

export const player: PlayerModule = { find: slug => lessons.find(lesson => lesson.id === slug), Player: LuauPlayer };

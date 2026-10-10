// The POSN written-test player (lessons.kind = 'trace'): no runtime, editor or 3D code.
import { loadTrapDeck, TracePlayground, TrapDeckCard, traceLessons } from '@algorithmics/posn';
import type { PlayerModule, PlayerProps } from '../players';
import { useAuth } from '../../auth/AuthProvider';
import { Avatar } from '../Avatar';

function TracePlayer({ slug, ...props }: PlayerProps) {
  const lesson = traceLessons.find(item => item.id === slug)!;
  // The learner's own explorer walks the island scenes (Lantern Isles brief R8); decorative, the scene says what happens.
  const avatar = useAuth().student?.avatar;
  return <TracePlayground lesson={lesson} {...props} explorer={<Avatar value={avatar} decorative bare size={56}/>}/>;
}

// The result shows the finish card under its score (finishSlot), so the page does not show it at the top too.
export const player: PlayerModule = { find: slug => traceLessons.find(lesson => lesson.id === slug), Player: TracePlayer, finishInResult: true };

// The Trap deck on the lessons page (idea 6) loads its cards through this same lazy chunk, which already holds the lesson
// content: the lessons page itself never carries lesson text, and the deck adds no chunk of its own.
export const trapDeck = { load: (slugs: readonly string[]) => loadTrapDeck(slugs, traceLessons), Card: TrapDeckCard };
export type TrapDeckModule = typeof trapDeck;

// The POSN written-test player (lessons.kind = 'trace'): no runtime, editor or 3D code.
import { loadTrapDeck, PyStepsPlayer, pyStepLessons, TracePlayground, TrapDeckCard, traceLessons } from '@algorithmics/posn';
import type { PlayerModule, PlayerProps } from '../players';
import { useAuth } from '../../auth/AuthProvider';
import { Avatar } from '../Avatar';

function TracePlayer({ slug, ...props }: PlayerProps) {
  // A Python step lesson (fastx phase 1) has its own player; it shares this chunk, the trace lessons and the server calls.
  const steps = pyStepLessons.find(item => item.id === slug);
  if (steps) return <PyStepsPlayer lesson={steps} {...props}/>;
  const lesson = traceLessons.find(item => item.id === slug)!;
  // The learner's own explorer walks the island scenes (Lantern Isles brief R8); decorative, the scene says what happens.
  const avatar = useAuth().student?.avatar;
  return <TracePlayground lesson={lesson} {...props} explorer={<Avatar value={avatar} decorative bare size={56}/>}/>;
}

// The result shows the finish card under its score (finishSlot), so the page does not show it at the top too.
const findStep = (slug: string) => { const lesson = pyStepLessons.find(item => item.id === slug); return lesson && { title: lesson.title, starter: '' }; };
export const player: PlayerModule = { find: slug => traceLessons.find(lesson => lesson.id === slug) ?? findStep(slug), Player: TracePlayer, finishInResult: true };

// The Trap deck on the lessons page (idea 6) loads its cards through this same lazy chunk, which already holds the lesson
// content: the lessons page itself never carries lesson text, and the deck adds no chunk of its own.
export const trapDeck = { load: (slugs: readonly string[]) => loadTrapDeck(slugs, traceLessons, pyStepLessons), Card: TrapDeckCard };
export type TrapDeckModule = typeof trapDeck;

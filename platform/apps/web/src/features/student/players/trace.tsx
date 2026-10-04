// The POSN written-test player (lessons.kind = 'trace'): no runtime, editor or 3D code.
import { TracePlayground, traceLessons } from '@algorithmics/posn';
import type { PlayerModule, PlayerProps } from '../players';

function TracePlayer({ slug, ...props }: PlayerProps) {
  const lesson = traceLessons.find(item => item.id === slug)!;
  return <TracePlayground lesson={lesson} {...props}/>;
}

// The result shows the finish card under its score (finishSlot), so the page does not show it at the top too.
export const player: PlayerModule = { find: slug => traceLessons.find(lesson => lesson.id === slug), Player: TracePlayer, finishInResult: true };

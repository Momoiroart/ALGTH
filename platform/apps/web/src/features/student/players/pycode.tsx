// The POSN Python coding player (lessons.kind = 'pycode', B2): the editor and the Pyodide runtime live in this chunk only.
// LessonPage hands the case inputs and the server check (onCaseInputs, onCheckCases) from B3.
import { PyCodePlayer, pyCodeLessons } from '@algorithmics/posn/pycode';
import type { PlayerModule, PlayerProps } from '../players';

function PyCodeLessonPlayer({ slug, initialCleanRetry: _clean, initialRetry: _open, onPredict: _predict, initialPrediction: _prediction, onCheckStep: _step, ...props }: PlayerProps) {
  const lesson = pyCodeLessons.find(item => item.id === slug)!;
  return <PyCodePlayer lesson={lesson} {...props}/>;
}

// starter '': the player keeps its own draft (program and intro cards met) and opens on the lesson's starter.
const find = (slug: string) => { const lesson = pyCodeLessons.find(item => item.id === slug); return lesson && { title: lesson.title, starter: '' }; };
export const player: PlayerModule = { find, Player: PyCodeLessonPlayer, finishInResult: true };

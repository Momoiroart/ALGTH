// The Robotics lesson player (RB1: the robot frame, the CodeMirror editor and the web simulator's Pyodide worker): loaded
// only for lessons.kind = 'robotics'. A plan lesson (no program) starts from no draft: its Try is the Build sequence.
// Left out: learnerName (the lesson text is the source's English, no {learner} slot until RB2), onPredict (the Predict
// step is read, not chosen), finishSlot and the clean retry (as Luau), and the POSN step reveal and code cases.
import { isPlanLesson, robotLessons, RobotFrame } from '@algorithmics/robotics';
import type { PlayerModule, PlayerProps } from '../players';

function RoboticsPlayer({ slug, learnerName: _name, onPredict: _predict, finishSlot: _finish, initialCleanRetry: _clean, initialRetry: _open, onRetry: _retry, initialAnswerRevealed: _revealed, onRevealStep: _reveal, onCaseInputs: _inputs, onCheckCases: _cases, ...props }: PlayerProps) {
  const lesson = robotLessons.find(item => item.id === slug)!;
  return <RobotFrame lesson={lesson} {...props}/>;
}

export const player: PlayerModule = {
  find: slug => {
    const lesson = robotLessons.find(item => item.id === slug);
    return lesson && { title: { en: lesson.title, th: lesson.title }, starter: isPlanLesson(lesson) ? '' : lesson.steps.find(step => step.challenge)?.challenge?.starter ?? '' };
  },
  Player: RoboticsPlayer,
};

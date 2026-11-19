// @algorithmics/posn: POSN "find the output" written-test lessons.
// Every answer and replayed value comes from compiled C (src/traces/*.trace.json, see scripts/trace-build.ts).
export { TracePlayground } from './TracePlayground.tsx';
export type { Prediction, TracePlaygroundProps } from './TracePlayground.tsx';
export { traceLessons } from './lessons.ts';
// fastx phase 1: the Python step player and its lessons (format 'py-steps', still lessons.kind 'trace').
export { PyStepsPlayer, type StepVerdict } from './PyStepsPlayer.tsx';
export { pyStepLessons } from './pysteps/lessons.ts';
// Restricted test payloads are fetched after server authorization, never bundled here.
export type { PyStepsLesson, PyStep, PyMedia, TestAnswer, TestState, TestMarking } from './pysteps/types.ts';
export { POSN_CONTENT_VERSION, lessonSlugs } from './catalog.ts';
// Idea 6: the trap card after a pass, and the Trap deck's cards (the app loads them lazily, through the player's chunk).
export { trapCard, type TrapCard } from './trapCard.ts';
export { loadTrapDeck, TrapDeckCard, type TrapDeckEntry } from './components/TrapCard.tsx';
export type { CompiledTrace, Copy, Locale, TraceLesson, TraceResult, Worksheet } from './types.ts';

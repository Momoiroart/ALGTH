// Entirely invented test inputs, never derived from supplied exam content.
import type { PyMedia, PyStepsLesson } from './pysteps/types.ts';
const copy = (text: string) => ({ en: text, th: text });
export const syntheticMedia: PyMedia = { src: '/synthetic-reference.webp', width: 640, height: 320, alt: copy('Synthetic reference'), description: copy('Invented static input for component checks.') };
export const syntheticMediaLesson: PyStepsLesson = {
 format: 'py-steps', id: 'hkico-synthetic-media-session', module: 'synthetic', order: 1, language: 'scratch',
 title: copy('Synthetic session'), story: copy('Synthetic coverage note'), hints: [copy('Synthetic hint'), copy('Synthetic hint')],
 recap: copy('Synthetic recap'), notePrompt: copy(''), trap: { line: null, code: '', habit: null, trap: copy('Synthetic'), rule: copy('Synthetic') },
 steps: [1, 2, 3].map(n => ({
  id: `synthetic-q${n}`, phase: 'practise', points: 0, prompt: copy(`Synthetic prompt ${n}`), media: syntheticMedia,
  task: { chip: copy(`Synthetic ${n}`), look: 'blocks', goal: copy(`Synthetic prompt ${n}`), steps: [copy('Read the invented reference.')], done: copy('Choose a test option.'), why: copy('Test the interface.') },
  ask: { kind: 'choice', mode: 'true', options: ['a','b','c','d','e'].map(id => ({ id, text: copy(`Synthetic option ${id}`), note: copy('Synthetic note') })) },
 })),
};

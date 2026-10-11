import type { Cue } from '@algorithmics/course-sdk';

type Voice = {
  frequency: number; to?: number; duration: number; at?: number; gain: number;
  wave?: OscillatorType; partial?: number; noise?: boolean;
  filter?: { type: BiquadFilterType; frequency: number; to?: number; q?: number };
};
const tone = (frequency: number, duration: number, gain: number, extra: Partial<Voice> = {}): Voice => ({ frequency, duration, gain, ...extra });
const noise = (frequency: number, to: number, duration: number, gain: number): Voice => tone(frequency, duration, gain, { noise: true, filter: { type: 'bandpass', frequency, to, q: 1.2 } });
const fits = [noise(1400, 1000, 35, .025), tone(784, 70, .10, { at: 30, partial: .3 }), tone(988, 200, .10, { at: 100, partial: .3 })];
const select = [tone(520, 70, .06, { to: 780, partial: .2 })];
const sequence = (notes: number[], gain: number, wave: OscillatorType = 'sine') => notes.map((n, i) => tone(n, i === notes.length - 1 ? 200 : 70, gain, { at: i * 70, wave, partial: wave === 'sine' ? .25 : undefined }));

/** Milliseconds; original synthesised voices, never an audio download. Aliases keep older courses compatible. */
export const soundRecipes: Record<Cue, readonly Voice[]> = {
  tap: [tone(1100, 28, .06, { to: 700 })], select, pick: select,
  tab: [noise(2500, 2500, 45, .05), tone(1320, 15, .025)],
  focus: [tone(1570, 16, .03)], type: [tone(1760, 14, .035, { to: 1500, wave: 'triangle' })],
  lock: [noise(800, 2000, 90, .05)],
  step: [tone(180, 60, .05, { to: 120 }), noise(500, 300, 60, .025)],
  seed: [tone(1400, 35, .05, { to: 1000 })], clack: [noise(1800, 1800, 25, .05)],
  fits, right: fits,
  look: [tone(392, 110, .09, { wave: 'triangle', filter: { type: 'lowpass', frequency: 1300 } }), tone(330, 230, .09, { at: 110, to: 311, wave: 'triangle', filter: { type: 'lowpass', frequency: 1300 } })],
  saved: [tone(620, 90, .06, { to: 520 })],
  pattern: [tone(620, 45, .05), tone(620, 45, .05, { at: 75 })],
  hint: [tone(1050, 130, .05, { to: 1570 })],
  handin: [noise(500, 3000, 160, .05), tone(440, 80, .035, { at: 150, wave: 'triangle' })],
  pass: [...sequence([523, 659, 784, 1047], .08), tone(1319, 200, .04, { at: 210 })],
  fail: [tone(330, 110, .09, { wave: 'triangle', filter: { type: 'lowpass', frequency: 1300 } }), tone(294, 110, .09, { at: 110, wave: 'triangle', filter: { type: 'lowpass', frequency: 1300 } }), tone(262, 230, .09, { at: 220, to: 247, wave: 'triangle', filter: { type: 'lowpass', frequency: 1300 } })],
  slimeRound: sequence([784, 988, 1175], .06), row: sequence([784, 988, 1175], .06),
  whistle: sequence([1319, 1568], .05),
  win: [...sequence([523, 659, 784, 1047], .08), tone(1319, 200, .04, { at: 210 }), tone(1568, 200, .04, { at: 210 })],
  point: sequence([988, 1319], .08),
  // The student side in motion (plan §4.4), made in code like the rest: soft, short, never louder than a right value.
  dock: [tone(140, 120, .06, { to: 110, wave: 'triangle' }), noise(400, 250, 140, .03)],
  sail: [noise(300, 1600, 380, .035), tone(392, 240, .03, { at: 60, to: 440, partial: .2 })],
  enter: [tone(660, 70, .06, { to: 880, partial: .25 }), tone(990, 180, .05, { at: 70, partial: .25 })],
  stamp: [tone(110, 70, .09, { to: 70, wave: 'triangle', filter: { type: 'lowpass', frequency: 900 } }), tone(2200, 40, .04, { at: 40, noise: true, filter: { type: 'bandpass', frequency: 2200, to: 1200, q: 1.2 } })],
  levelUp: sequence([523, 659, 784, 1047, 1319], .07),
  place: [tone(880, 50, .05, { to: 660 }), noise(1500, 900, 50, .02)],
  beep: [tone(1568, 55, .04, { partial: .2 }), tone(2093, 70, .04, { at: 85, partial: .2 })],
  isle: [tone(784, 120, .05, { partial: .3 }), tone(1175, 260, .04, { at: 90, partial: .3 }), tone(1568, 320, .025, { at: 180 })],
};
export const brightCues: ReadonlySet<Cue> = new Set(['fits', 'right', 'row', 'slimeRound', 'whistle', 'pass', 'point', 'win', 'levelUp']);
// clack: the train's finished round (a feedback sound of its own, never dropped next to the fits whistle; Relief 19:06 P3).
export const feedbackCues: ReadonlySet<Cue> = new Set([...brightCues, 'look', 'fail', 'saved', 'pattern', 'clack']);

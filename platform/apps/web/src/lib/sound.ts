import { CUE_EVENT, type Cue, type CueSignal } from '@algorithmics/course-sdk';
import { getDevicePrefs } from './devicePrefs';

// Short, quiet tones made in the browser (no audio files to download). Sound is never the only signal: the words
// and icons that mark a right value stay. Browsers block audio before the first tap or key, so nothing plays until then.
// Actions get one soft note; a right value, a point, a pass and the win get a brighter run (the Owner, 9 Oct 20:40).
export type { Cue };
const tones: Record<Cue, { notes: number[]; gain: number; wave?: OscillatorType }> = {
  tap: { notes: [440], gain: 0.025 },
  pick: { notes: [494], gain: 0.03 },
  type: { notes: [587], gain: 0.015 },
  hint: { notes: [392, 523], gain: 0.03 },
  fits: { notes: [660, 880], gain: 0.05 },
  look: { notes: [330], gain: 0.03, wave: 'triangle' },
  right: { notes: [660, 880], gain: 0.06 },
  point: { notes: [523, 659, 784], gain: 0.06 },
  pass: { notes: [523, 659, 784, 1047], gain: 0.07 },
  fail: { notes: [392, 330], gain: 0.04, wave: 'triangle' },
  win: { notes: [523, 659, 784, 1047, 1319], gain: 0.07 },
  seed: { notes: [988, 740], gain: 0.05, wave: 'triangle' },
  row: { notes: [784, 988, 1175], gain: 0.05, wave: 'triangle' },
  clack: { notes: [220, 330], gain: 0.05, wave: 'square' },
  whistle: { notes: [1319, 1568], gain: 0.04 },
  // Stand-ins for the lesson's new hooks (Lantern S2 hooks on S8); GPT's S2 sound map replaces these.
  select: { notes: [494], gain: 0.03 }, tab: { notes: [440], gain: 0.025 }, focus: { notes: [587], gain: 0.012 },
  lock: { notes: [523, 659], gain: 0.035 }, step: { notes: [494, 587], gain: 0.03 }, handin: { notes: [440, 523], gain: 0.035 },
  saved: { notes: [494], gain: 0.03 }, pattern: { notes: [587, 698], gain: 0.04 }, slimeRound: { notes: [659, 784, 988], gain: 0.05 },
};
const NOTE = 0.09;

/** The learner's pages: home, course map, lessons, their own page and onboarding. */
const LEARNER_PAGES = '.student-home,.student-world,.lesson-page,.me-page,.onboarding-page';
let lastCue = 0;
let context: AudioContext | null = null;
let unlocked = false;

function unlock() {
  unlocked = true;
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  // A course's cue (course-sdk's cue()).
  window.addEventListener(CUE_EVENT, event => { const signal = (event as CustomEvent<CueSignal>).detail; const name = typeof signal === 'object' ? signal.texture ?? signal.name : signal; lastCue = Date.now(); if (name in tones) playCue(name); });
  // Every click on a learner's page gets a soft tap (the Owner, 9 Oct 20:40: a sound on every action), unless the same
  // click already sent its own cue (a hint, a right value): that one plays alone.
  document.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target.closest('button,a,summary,[role="button"],input[type="checkbox"]') : null;
    if (!target || !target.closest(LEARNER_PAGES) || target.matches(':disabled,[aria-disabled="true"]')) return;
    // React's own click handlers run first, so a cue they sent is a few milliseconds old here at most.
    window.setTimeout(() => { if (Date.now() - lastCue > 30) playCue('tap'); }, 0);
  });
}

export function playCue(cue: Cue): boolean {
  if (!unlocked || !getDevicePrefs().sound || typeof window === 'undefined') return false;
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return false;
  try {
    context ??= new Context();
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime; const { notes, gain: level, wave = 'sine' } = tones[cue];
    notes.forEach((frequency, i) => {
      const osc = context!.createOscillator(), gain = context!.createGain();
      const at = start + i * NOTE;
      osc.type = wave; osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(level, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + NOTE);
      osc.connect(gain).connect(context!.destination);
      osc.start(at); osc.stop(at + NOTE + 0.02);
    });
    return true;
  } catch { return false; }
}

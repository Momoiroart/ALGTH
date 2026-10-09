import { getDevicePrefs } from './devicePrefs';

// Short, quiet tones made in the browser (no audio files to download). Sound is never the only signal: the words
// and icons that mark a right value stay. Browsers block audio before the first tap or key, so nothing plays until then.
export type Cue = 'right' | 'point';
const notes: Record<Cue, number[]> = { right: [660, 880], point: [523, 659, 784] };
const GAIN = 0.06, NOTE = 0.09;

let context: AudioContext | null = null;
let unlocked = false;

function unlock() {
  unlocked = true;
  window.removeEventListener('pointerdown', unlock, true);
  window.removeEventListener('keydown', unlock, true);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

export function playCue(cue: Cue): boolean {
  if (!unlocked || !getDevicePrefs().sound || typeof window === 'undefined') return false;
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Context) return false;
  try {
    context ??= new Context();
    if (context.state === 'suspended') void context.resume();
    const start = context.currentTime;
    notes[cue].forEach((frequency, i) => {
      const osc = context!.createOscillator(), gain = context!.createGain();
      const at = start + i * NOTE;
      osc.type = 'sine'; osc.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(GAIN, at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + NOTE);
      osc.connect(gain).connect(context!.destination);
      osc.start(at); osc.stop(at + NOTE + 0.02);
    });
    return true;
  } catch { return false; }
}

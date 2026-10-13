import { CUE_EVENT, type Cue, type CueOptions, type CueSignal } from '@algorithmics/course-sdk';
import { getDevicePrefs, subscribeDevicePrefs } from './devicePrefs';
import { feedbackCues, soundRecipes } from './soundRecipes';
export type { Cue };

type Gates = { sound: boolean; typingSound: boolean; hidden: boolean };
/** One bounded audio engine. It never receives a key, input value, password or lesson answer. */
export class CuePlayer {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private unlocked = false;
  private action: ReturnType<typeof setTimeout> | undefined;
  private active = new Set<AudioScheduledSourceNode>();
  private feedbackAt = -Infinity;
  private typeAt = -Infinity;
  private marks = new Map<string, number>();
  constructor(private create: () => AudioContext | null, private gates: () => Gates, private now = () => performance.now()) {}
  /** Resume and the silent buffer must happen INSIDE trusted input, including on Safari. */
  unlock() {
    if (this.unlocked && this.context?.state === 'running') return;
    this.unlocked = true;
    try {
      this.context ??= this.create();
      const ctx = this.context;
      if (!ctx) return;
      if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
      const source = ctx.createBufferSource(); source.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      source.onended = () => source.disconnect();
      source.connect(ctx.destination); source.start();
    } catch { /* Audio being unavailable must never block an action. */ }
  }
  stop() {
    clearTimeout(this.action); this.action = undefined;
    for (const node of this.active) { try { node.stop(); } catch { /* already ended */ } }
    this.active.clear();
  }
  play(name: Cue, key = '', texture?: CueOptions['texture']): boolean {
    const gates = this.gates();
    if (!this.unlocked || !gates.sound || gates.hidden || (!gates.typingSound && (name === 'type' || name === 'focus'))) return false;
    const now = this.now();
    if (name === 'type') { if (now - this.typeAt < 45) return false; this.typeAt = now; }
    if (feedbackCues.has(name)) {
      const mark = `${name}:${key}`;
      if (now - (this.marks.get(mark) ?? -Infinity) < 250) return false;
      this.marks.set(mark, now);
      if (this.marks.size > 128) this.marks.delete(this.marks.keys().next().value!);
      this.feedbackAt = now; clearTimeout(this.action); this.action = undefined;
      return this.render(name, texture);
    }
    // Latest action wins in the 40 ms window. Feedback cancels it, avoiding tap + correct double sound.
    if (now - this.feedbackAt < 40) return false;
    clearTimeout(this.action);
    this.action = setTimeout(() => {
      this.action = undefined;
      const current = this.gates();
      if (current.sound && !current.hidden && (current.typingSound || (name !== 'type' && name !== 'focus'))) this.render(name);
    }, 40);
    return true;
  }
  private render(name: Cue, texture?: CueOptions['texture']): boolean {
    try {
      const ctx = this.context;
      if (!ctx || ctx.state !== 'running') return false;
      if (!this.master) {
        this.master = ctx.createGain(); this.master.gain.value = .9;
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -18; compressor.ratio.value = 8; compressor.attack.value = .003; compressor.release.value = .12;
        this.master.connect(compressor).connect(ctx.destination);
      }
      const start = ctx.currentTime;
      const voices = name === 'fits' && texture ? [...soundRecipes[texture], ...soundRecipes.fits.slice(1)] : soundRecipes[name];
      for (const voice of voices) {
        const at = start + (voice.at ?? 0) / 1000, duration = voice.duration / 1000;
        const envelope = ctx.createGain();
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(voice.gain, at + .004);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + duration);
        envelope.connect(this.master);
        let inlet: AudioNode = envelope;
        let filter: BiquadFilterNode | undefined;
        if (voice.filter) {
          filter = ctx.createBiquadFilter(); filter.type = voice.filter.type;
          filter.frequency.setValueAtTime(voice.filter.frequency, at); filter.Q.value = voice.filter.q ?? .7;
          if (voice.filter.to) filter.frequency.exponentialRampToValueAtTime(voice.filter.to, at + duration);
          filter.connect(envelope); inlet = filter;
        }
        let remaining = 0;
        const run = (node: AudioScheduledSourceNode, output: AudioNode = inlet, clean?: () => void) => {
          remaining++; this.active.add(node);
          node.connect(output);
          node.onended = () => {
            this.active.delete(node); node.disconnect(); clean?.();
            if (--remaining === 0) { filter?.disconnect(); envelope.disconnect(); }
          };
          node.start(at); node.stop(at + duration + .01);
        };
        if (voice.noise) {
          const node = ctx.createBufferSource(), buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
          const samples = buffer.getChannelData(0);
          for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
          node.buffer = buffer; run(node);
        } else {
          const osc = ctx.createOscillator(); osc.type = voice.wave ?? 'sine';
          osc.frequency.setValueAtTime(voice.frequency, at);
          if (voice.to) osc.frequency.exponentialRampToValueAtTime(voice.to, at + duration);
          run(osc);
          if (voice.partial) {
            const harmonic = ctx.createOscillator(), gain = ctx.createGain();
            harmonic.frequency.setValueAtTime(voice.frequency * 2, at);
            if (voice.to) harmonic.frequency.exponentialRampToValueAtTime(voice.to * 2, at + duration);
            gain.gain.value = voice.partial; gain.connect(inlet);
            run(harmonic, gain, () => gain.disconnect());
          }
          if (name === 'hint') {
            const lfo = ctx.createOscillator(), depth = ctx.createGain();
            lfo.frequency.value = 12; depth.gain.value = voice.gain * .2; depth.connect(envelope.gain);
            run(lfo, depth, () => depth.disconnect());
          }
        }
      }
      return true;
    } catch { return false; }
  }
}

// Scope is the active learner layout, not an account's possible roles. Adult login and staff/family layouts stay silent.
export const LEARNER_SOUND_SCOPE = '[data-learner-sound],.student-home,.student-world,.lesson-page,.me-page,.onboarding-page,.auth-page[data-login-kind="student"]';
const control = 'button,a[href],summary,[role="button"],[role="tab"],[role="switch"],[role="checkbox"],input,textarea,select,[contenteditable="true"]';
export function actionCue(target: Element): Cue | null {
  if (target.matches(':disabled,[aria-disabled="true"],[readonly]') || target.closest('[inert]')) return null;
  const named = target.getAttribute('data-cue');
  if (named === 'none') return null;
  if (named && Object.hasOwn(soundRecipes, named)) return named as Cue;
  if (target.matches('[role="tab"],.trace-tool')) return 'tab';
  if (target.matches('select,input[type="radio"],.auth-kind button,[data-choice]')) return 'select';
  return 'tap';
}
const player = new CuePlayer(() => {
  const Context = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return Context ? new Context() : null;
}, () => ({ ...getDevicePrefs(), sound: getDevicePrefs().sound && currentLearner(), hidden: typeof document === 'undefined' || document.hidden }));
const learner = (target: Element | null) => !!target?.closest(LEARNER_SOUND_SCOPE)
  || (!!target?.closest('.app-topbar,.skip-link') && !!document.querySelector('.auth-page[data-login-kind="student"]'));
const currentLearner = () => typeof document !== 'undefined' && !!document.querySelector(LEARNER_SOUND_SCOPE);
let interaction = 0, explicit = -1;
/** Explicit feedback stays role-scoped, including late async replies after navigating away. */
export function playCue(name: Cue, options?: CueOptions): boolean {
  if (!currentLearner()) return false;
  explicit = interaction;
  return player.play(name, options?.box ?? document.activeElement?.id ?? '', options?.texture);
}
/** A control entering learner scope must unlock inside its original trusted gesture (Safari included). */
export function unlockCues(event: Pick<Event, 'isTrusted'>): void {
  if (event.isTrusted && currentLearner()) player.unlock();
}
export const stopCues = () => player.stop();

if (typeof window !== 'undefined' && typeof document !== 'undefined' && document.addEventListener) {
  let pointer: Element | null = null;
  const clicks = new WeakMap<Event, { target: Element; learner: boolean; name: Cue | null }>();
  const element = (event: Event) => event.target instanceof Element ? event.target : null;
  window.addEventListener('pointerdown', event => { pointer = element(event); if (event.isTrusted && learner(pointer)) player.unlock(); }, true);
  window.addEventListener('keydown', event => { pointer = null; if (event.isTrusted && learner(element(event))) player.unlock(); }, true);
  // Capture establishes one interaction token BEFORE React's handler; fallback cannot duplicate its explicit cue.
  document.addEventListener('click', event => {
    interaction++;
    // Touch activation is available on click, before React can send explicit feedback.
    // Pointerdown alone does not unlock audio on every phone browser.
    if (event.isTrusted && learner(element(event))) player.unlock();
    const target = element(event)?.closest(control);
    // Save eligibility before React disables a submit button or unmounts a navigation link.
    if (target) clicks.set(event, { target, learner: learner(target), name: actionCue(target) });
  }, true);
  for (const type of ['input', 'change', 'keydown']) document.addEventListener(type, () => { interaction++; }, true);
  window.addEventListener(CUE_EVENT, event => {
    const signal = (event as CustomEvent<CueSignal>).detail;
    const name = typeof signal === 'string' ? signal : signal?.name;
    if (!name || !Object.hasOwn(soundRecipes, name)) return;
    const options = typeof signal === 'object' ? {
      texture: signal.texture === 'seed' || signal.texture === 'clack' || signal.texture === 'whistle' || signal.texture === 'beep' ? signal.texture : undefined,
      box: typeof signal.box === 'string' ? signal.box.slice(0, 160) : undefined,
    } : undefined;
    playCue(name, options);
  });
  document.addEventListener('click', event => {
    const before = clicks.get(event); const target = before?.target ?? element(event)?.closest(control);
    if (!target || !currentLearner() || !(before?.learner || learner(target)) || explicit === interaction) return;
    // Switching from Adult to Student enters the learner scope during React's click handler.
    if (event.isTrusted) player.unlock();
    if (target.matches('input:not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable="true"]')) return;
    const name = before?.learner ? before.name : actionCue(target); if (name) player.play(name);
  });
  document.addEventListener('input', event => {
    const target = element(event);
    if (!target || !learner(target) || explicit === interaction || !actionCue(target)) return;
    if (target.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,[contenteditable="true"]')) player.play('type');
    else if (target.matches('input[type="range"]')) player.play('select');
  });
  document.addEventListener('change', event => {
    const target = element(event);
    if (target?.matches('select') && learner(target) && explicit !== interaction && actionCue(target)) player.play('select');
  });
  document.addEventListener('focusin', event => {
    const target = element(event);
    if (target && pointer && (target === pointer || target.contains(pointer)) && learner(target) && actionCue(target) && target.matches('input,textarea,select,[contenteditable="true"]')) player.play('focus');
  });
  document.addEventListener('keydown', event => {
    const target = element(event)?.closest(control);
    if (!target || !learner(target) || !actionCue(target) || event.repeat || explicit === interaction) return;
    if (event.key === 'Escape') player.play('tap');
    else if (target.matches('[role="tab"]') && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) player.play('tab');
    else if (target.matches('.scene-stone,.trace-game-dot') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) player.play('tap');
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) player.stop(); });
  subscribeDevicePrefs(() => { if (!getDevicePrefs().sound) player.stop(); });
}

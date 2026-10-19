import { useEffect, useId, useState, type ReactNode } from 'react';
import { Feather, Keyboard, Move, Sparkles, Speech, Volume2, VolumeX } from 'lucide-react';
import { setDevicePref, setGraphics, useDevicePrefs, type Graphics } from '../../lib/devicePrefs';
import { playCue } from '../../lib/sound';
import { useAuth, useAuthCopy } from '../auth/AuthProvider';
import './shell.css';

/** Sound and lite mode for this device (kept on this device, not the account). */
export function DevicePreferences() {
  const t = useAuthCopy(); const id = useId(); const prefs = useDevicePrefs();
  const toggles = [
    { key: 'sound' as const, on: prefs.sound, label: t.deviceSound, hint: t.deviceSoundHint, icon: prefs.sound ? Volume2 : VolumeX },
    { key: 'typingSound' as const, on: prefs.typingSound, label: t.deviceTypingSound, hint: t.deviceTypingSoundHint, icon: Keyboard },
    { key: 'lite' as const, on: prefs.lite, label: t.deviceLite, hint: t.deviceLiteHint, icon: Feather },
  ];
  return <section className="theme-preferences device-preferences" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{t.deviceTitle}</h2><p>{t.deviceHint}</p>
    <ul>{toggles.map(({ key, on, label, hint, icon: Icon }) => <li key={key}>
      <button type="button" role="switch" aria-checked={on} aria-describedby={`${id}-${key}`} data-cue="select"
        onClick={() => { setDevicePref(key, !on); if (key === 'sound' && !on) playCue('select'); }}>
        <Icon size={20} aria-hidden="true"/><span>{label}</span><b aria-hidden="true">{on ? t.deviceOn : t.deviceOff}</b>
      </button><small id={`${id}-${key}`}>{hint}</small></li>)}</ul>
    {prefs.reducedMotion && <p className="device-note">{t.deviceReducedMotion}</p>}
  </section>;
}

/** Always reachable in the lesson header, with visible text and the same remembered master preference. */
export function LessonSoundToggle() {
  const t = useAuthCopy(); const { sound } = useDevicePrefs(); const Icon = sound ? Volume2 : VolumeX;
  return <button type="button" className="lesson-sound-toggle" role="switch" aria-checked={sound} data-cue="select"
    onClick={() => { setDevicePref('sound', !sound); if (!sound) playCue('select'); }}>
    <Icon size={20} aria-hidden="true"/>{t.deviceSound}: {sound ? t.deviceOn : t.deviceOff}
    {/* A3 (v2 plan 10.4): tiny level bars that move while sound is on; flat and still when off, in Lite and with reduced motion. */}
    <span className="lesson-sound-bars" data-on={sound || undefined} aria-hidden="true"><i/><i/><i/></span>
  </button>;
}

/** Student v2 (brief section 10): the per-device "Try the new look" switch, at the top of Me in both looks. */
export function NewLookCard() {
  const t = useAuthCopy(); const id = useId(); const { look } = useDevicePrefs();
  return <section className="theme-preferences new-look-card" aria-labelledby={`${id}-title`}>
    <div><h2 id={`${id}-title`}><Sparkles size={22} aria-hidden="true"/> {t.lookTitle}</h2><p id={`${id}-hint`}>{t.lookHint}</p></div>
    <button type="button" role="switch" aria-checked={look} aria-labelledby={`${id}-title`} aria-describedby={`${id}-hint`} data-cue="select"
      onClick={() => setDevicePref('look', !look)}><b aria-hidden="true">{look ? t.deviceOn : t.deviceOff}</b></button>
  </section>;
}

/** Whether the browser reports a voice on this device (localService) for the language; the Read aloud switch hides without one. */
function useLocalVoice(lang: string) {
  const [has, setHas] = useState(false);
  useEffect(() => {
    const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis;
    if (!synth) return;
    const check = () => setHas(synth.getVoices().some(voice => voice.localService && voice.lang.toLowerCase().startsWith(lang)));
    check(); synth.addEventListener?.('voiceschanged', check);
    return () => synth.removeEventListener?.('voiceschanged', check);
  }, [lang]);
  return has;
}

/** The new look's "On this device": Motion, Sound (typing nested), Read aloud and Graphics Auto / Full / Lite. */
export function DeviceSettings() {
  const t = useAuthCopy(); const { locale } = useAuth(); const id = useId(); const p = useDevicePrefs(); const voice = useLocalVoice(locale);
  const toggle = (key: 'motion' | 'sound' | 'typingSound' | 'readAloud', on: boolean, label: string, hint: string, icon: ReactNode, extra?: { disabled?: boolean; nested?: boolean }) =>
    <li key={key} className={extra?.nested ? 'device-nested' : undefined}>
      <button type="button" role="switch" aria-checked={on} aria-describedby={`${id}-${key}`} disabled={extra?.disabled} data-cue="select"
        onClick={() => { setDevicePref(key, !on); if (key === 'sound' && !on) playCue('select'); }}>
        {icon}<span>{label}</span><b aria-hidden="true">{on ? t.deviceOn : t.deviceOff}</b>
      </button><small id={`${id}-${key}`}>{hint}</small></li>;
  const target = p.graphics === 'lite' || (p.graphics === 'auto' && p.autoLite);
  const status = target !== p.lite ? t.graphicsNext : p.graphics === 'auto' ? (p.lite ? t.graphicsAutoLite : t.graphicsAutoFull) : '';
  const names: Record<Graphics, string> = { auto: t.graphicsAuto, full: t.graphicsFull, lite: t.graphicsLite };
  return <section className="theme-preferences device-preferences device-settings" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{t.deviceTitle}</h2><p>{t.deviceHint}</p>
    <ul>
      {/* Motion only turns toward calm: when the OS asks for less motion it stays off (brief section 10). */}
      {toggle('motion', p.motion && !p.osReducedMotion, t.deviceMotion, p.osReducedMotion ? t.deviceMotionOs : t.deviceMotionHint, <Move size={20} aria-hidden="true"/>, { disabled: p.osReducedMotion })}
      {toggle('sound', p.sound, t.deviceSound, t.deviceSoundHint, p.sound ? <Volume2 size={20} aria-hidden="true"/> : <VolumeX size={20} aria-hidden="true"/>)}
      {toggle('typingSound', p.typingSound, t.deviceTypingSound, t.deviceTypingSoundHint, <Keyboard size={20} aria-hidden="true"/>, { nested: true })}
      {voice && toggle('readAloud', p.readAloud, t.deviceReadAloud, t.deviceReadAloudHint, <Speech size={20} aria-hidden="true"/>)}
    </ul>
    <fieldset className="device-graphics" aria-describedby={`${id}-graphics`}>
      <legend>{t.deviceGraphics}</legend>
      <div className="device-segmented">{(['auto', 'full', 'lite'] as const).map(choice => <label key={choice}>
        <input type="radio" name={`${id}-graphics-choice`} value={choice} checked={p.graphics === choice} onChange={() => setGraphics(choice)}/><span>{names[choice]}</span></label>)}</div>
      <small id={`${id}-graphics`}>{t.deviceGraphicsHint}</small>
      <p className="device-note" role="status">{status}</p>
    </fieldset>
  </section>;
}

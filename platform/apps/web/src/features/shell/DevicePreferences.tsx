import { useId } from 'react';
import { Feather, Keyboard, Volume2, VolumeX } from 'lucide-react';
import { setDevicePref, useDevicePrefs } from '../../lib/devicePrefs';
import { playCue } from '../../lib/sound';
import { useAuthCopy } from '../auth/AuthProvider';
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

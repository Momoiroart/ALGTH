import { useId } from 'react';
import { Feather, Volume2, VolumeX } from 'lucide-react';
import { setDevicePref, useDevicePrefs } from '../../lib/devicePrefs';
import { playCue } from '../../lib/sound';
import { useAuthCopy } from '../auth/AuthProvider';
import './shell.css';

/** Sound and lite mode for this device (kept on this device, not the account). */
export function DevicePreferences() {
  const t = useAuthCopy(); const id = useId(); const prefs = useDevicePrefs();
  const toggles = [
    { key: 'sound' as const, on: prefs.sound, label: t.deviceSound, hint: t.deviceSoundHint, icon: prefs.sound ? Volume2 : VolumeX },
    { key: 'lite' as const, on: prefs.lite, label: t.deviceLite, hint: t.deviceLiteHint, icon: Feather },
  ];
  return <section className="theme-preferences device-preferences" aria-labelledby={`${id}-title`}>
    <h2 id={`${id}-title`}>{t.deviceTitle}</h2><p>{t.deviceHint}</p>
    <ul>{toggles.map(({ key, on, label, hint, icon: Icon }) => <li key={key}>
      <button type="button" role="switch" aria-checked={on} aria-describedby={`${id}-${key}`}
        onClick={() => { setDevicePref(key, !on); if (key === 'sound' && !on) playCue('right'); }}>
        <Icon size={20} aria-hidden="true"/><span>{label}</span><b aria-hidden="true">{on ? t.deviceOn : t.deviceOff}</b>
      </button><small id={`${id}-${key}`}>{hint}</small></li>)}</ul>
    {prefs.reducedMotion && <p className="device-note">{t.deviceReducedMotion}</p>}
  </section>;
}

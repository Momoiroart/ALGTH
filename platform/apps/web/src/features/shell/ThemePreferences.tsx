import { useEffect, useId, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth, useAuthCopy } from '../auth/AuthProvider';
import './shell.css';

const presets = [{ color: '#663bc4', name: 'purple' }, { color: '#126b83', name: 'ocean' }, { color: '#943a63', name: 'berry' }, { color: '#327451', name: 'forest' }] as const;
export function ThemePreferences() {
  const auth = useAuth(); const t = useAuthCopy(); const id = useId();
  const [color, setColor] = useState(auth.student?.theme_color || presets[0].color);
  const [mode, setMode] = useState(auth.student?.theme_mode || 'light');
  const [busy, setBusy] = useState(false); const [notice, setNotice] = useState('');
  useEffect(() => { setColor(auth.student?.theme_color || presets[0].color); setMode(auth.student?.theme_mode || 'light'); }, [auth.student?.theme_color, auth.student?.theme_mode]);
  if (!auth.student) return null;
  const save = async (event: FormEvent) => { event.preventDefault(); if (busy) return; setBusy(true); setNotice(''); try { const client = await getSupabaseClient(); const { error } = await client.rpc('update_my_preferences', { p_theme_color: color, p_theme_mode: mode }); if (error) throw error; await auth.refresh(); setNotice(t.saved); } catch { setNotice(t.failed); } finally { setBusy(false); } };
  return <section className="theme-preferences" aria-labelledby={`${id}-title`}><h2 id={`${id}-title`}>{t.theme}</h2><p>{t.themeHint}</p><form onSubmit={save}><fieldset><legend>{t.color}</legend><div className="account-theme-presets">{presets.map(preset => <button key={preset.color} type="button" aria-pressed={color === preset.color} onClick={() => setColor(preset.color)}><span style={{ background: preset.color }} aria-hidden="true"/>{t[preset.name]}{color === preset.color && <Check size={17} aria-hidden="true"/>}</button>)}</div></fieldset><label htmlFor={`${id}-mode`}>{t.mode}</label><select id={`${id}-mode`} value={mode} onChange={event => setMode(event.target.value as typeof mode)}><option value="light">{t.light}</option><option value="dark">{t.dark}</option><option value="system">{t.system}</option></select><button disabled={busy}>{busy ? t.saving : t.saveTheme}</button><p role="status">{notice}</p></form></section>;
}

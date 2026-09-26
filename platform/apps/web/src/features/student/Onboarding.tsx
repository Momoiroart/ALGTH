import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { Avatar, outfits, skins, type ExplorerAvatar } from './Avatar';
import { useStudentCopy } from './copy';
import './student.css';

export function Onboarding({ editing = false }: { editing?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const navigate = useNavigate();
  const [step, setStep] = useState(0); const [avatar, setAvatar] = useState<ExplorerAvatar>(auth.student?.avatar || {});
  const [color, setColor] = useState(auth.student?.theme_color || '#7652c8'); const [name, setName] = useState(auth.student?.world_name || '');
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false);
  const titles = t.onboardingTitles;
  const next = async () => {
    if (step < 4) { setStep(step + 1); return; }
    if (!name.trim() || busy) return;
    setBusy(true); setFailed(false);
    try {
      const client = await getSupabaseClient();
      const { error } = await client.rpc('complete_student_onboarding', { p_avatar: avatar, p_world_name: name.trim(), p_theme_color: color, p_theme_mode: auth.student?.theme_mode || 'system' });
      if (error) throw error;
      await auth.refresh(); navigate('/learn', { replace: true });
    } catch { setFailed(true); } finally { setBusy(false); }
  };
  if (!editing && auth.student?.onboarding_complete) return <Navigate to="/learn" replace/>;
  const choices = (key: keyof ExplorerAvatar, values: string[], labels: string[]) => <div className="avatar-options">{values.map((value, index) => <button key={value} className="avatar-choice" aria-pressed={(avatar[key] || values[0]) === value} onClick={() => setAvatar({ ...avatar, [key]: value })}><Avatar value={{ ...avatar, [key]: value }} label={labels[index]} size={88}/><span>{labels[index]}</span></button>)}</div>;
  return <section className="onboarding-page"><div className="onboarding-intro"><span className="eyebrow"><Sparkles size={18}/>{t.yourSpace}</span><h1>{titles[step]}</h1><div className="onboarding-dots" role="progressbar" aria-label={t.step(step + 1, titles.length)} aria-valuemin={1} aria-valuemax={titles.length} aria-valuenow={step + 1}>{titles.map((title, index) => <span key={title} data-current={index === step} data-done={index < step}/>)}</div><Avatar value={avatar} label={t.preview} size={260}/></div><div className="onboarding-choices">
    {step === 0 && <><h2>{t.shape}</h2>{choices('body', ['classic', 'round'], t.bodies)}<h2>{t.skinTone}</h2><div className="color-choices">{skins.map((skin, i) => <button key={skin} style={{ background: skin }} aria-label={`${t.skinTone} ${i + 1}`} aria-pressed={(avatar.skin || skins[1]) === skin} onClick={() => setAvatar({ ...avatar, skin })}>{(avatar.skin || skins[1]) === skin && <Check/>}</button>)}</div></>}
    {step === 1 && <>{choices('face', ['smile', 'happy', 'glasses'], t.faces)}{choices('hair', ['swoop', 'spiky', 'curly'], t.hairs)}</>}
    {step === 2 && choices('outfit', outfits, t.colors)}
    {step === 3 && <><div className="color-choices">{outfits.map((value, i) => <button key={value} style={{ background: value }} aria-label={t.colors[i]} aria-pressed={color === value} onClick={() => setColor(value)}>{color === value && <Check/>}</button>)}</div><label className="custom-color">{t.ownColor}<input type="color" value={color} onChange={event => setColor(event.target.value)}/></label></>}
    {step === 4 && <label className="world-name-label">{t.worldQuestion}<input autoFocus maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder={t.worldPlaceholder}/></label>}
    {failed && <p role="alert">{t.saveFailed}</p>}<div className="onboarding-actions"><button disabled={step === 0 || busy} onClick={() => setStep(step - 1)}><ArrowLeft size={18}/>{t.back}</button><button className="primary-button" disabled={busy || (step === 4 && !name.trim())} onClick={() => void next()}>{busy ? t.saving : step === 4 ? t.finish : t.next}<ArrowRight size={18}/></button></div>
  </div></section>;
}

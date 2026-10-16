import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { antennas, Avatar, earStyles, eyeCounts, faces, hairs, kinds, lowers, metals, outfits, screens, skins, tones, type ExplorerAvatar } from './Avatar';
import { useStudentCopy } from './copy';
import './student.css';
import './meMotion.css';

export function Onboarding({ editing = false }: { editing?: boolean }) {
  const auth = useAuth(); const t = useStudentCopy(); const navigate = useNavigate();
  const [step, setStep] = useState(editing ? 2 : 0); const [avatar, setAvatar] = useState<ExplorerAvatar>(auth.student?.avatar || {});
  const [draftColor, setColor] = useState<string | null>(null); const [name, setName] = useState(auth.student?.world_name || '');
  // ThemePreferences shares this page: an untouched wardrobe follows its latest saved colour.
  const color = draftColor ?? auth.student?.theme_color ?? '#7652c8';
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false);
  const [saved, setSaved] = useState(false);
  const titles = t.onboardingTitles; const kind = avatar.kind ?? 'human';
  const next = async () => {
    if (!editing && step < 4) { setStep(step + 1); return; }
    if (!name.trim() || busy) return;
    setBusy(true); setFailed(false); setSaved(false);
    try {
      const client = await getSupabaseClient();
      const { error } = await client.rpc('complete_student_onboarding', { p_avatar: avatar, p_world_name: name.trim(), p_theme_color: color, p_theme_mode: auth.student?.theme_mode || 'system' });
      if (error) throw error;
      await auth.refresh();
      setColor(null);
      if (editing) setSaved(true); else navigate('/learn', { replace: true });
    } catch { setFailed(true); } finally { setBusy(false); }
  };
  if (!editing && auth.student?.onboarding_complete) return <Navigate to="/learn" replace/>;
  const set = (patch: ExplorerAvatar) => { if (!busy) { setAvatar({ ...avatar, ...patch }); setSaved(false); } };
  // A row of avatar previews, one per option; the pressed one is the current choice.
  const choices = (key: keyof ExplorerAvatar, values: string[], labels: string[]) => <div className="avatar-options">{values.map((value, index) => <button type="button" key={value} className="avatar-choice" aria-disabled={busy || undefined} aria-pressed={(avatar[key] || values[0]) === value} onClick={() => set({ [key]: value })}><Avatar value={{ ...avatar, [key]: value }} decorative size={88}/><span>{labels[index]}</span></button>)}</div>;
  const swatches = (key: keyof ExplorerAvatar, values: string[], label: string, fallback = 0) => <div className="color-choices">{values.map((value, i) => <button type="button" key={value} style={{ background: value }} aria-label={`${label} ${i + 1}`} aria-disabled={busy || undefined} aria-pressed={(avatar[key] || values[fallback]) === value} onClick={() => set({ [key]: value })}>{(avatar[key] || values[fallback]) === value && <Check/>}</button>)}</div>;
  return <section className="onboarding-page" data-wardrobe={editing || undefined}><div className="onboarding-intro"><span className="eyebrow"><Sparkles size={18}/>{t.yourSpace}</span>{editing ? <h2>{t.preview}</h2> : <h1>{titles[step]}</h1>}{!editing && <div className="onboarding-dots" role="progressbar" aria-label={t.step(step + 1, titles.length)} aria-valuemin={1} aria-valuemax={titles.length} aria-valuenow={step + 1}>{titles.map((title, index) => <span key={title} data-current={index === step} data-done={index < step}/>)}</div>}<Avatar value={avatar} label={t.preview} size={260}/>{editing && <p>{t.wardrobeNote}</p>}</div><div className="onboarding-choices">
    {editing && <nav className="wardrobe-sections" aria-label={t.wardrobeSections}>{titles.map((title, index) => <button type="button" key={title} aria-pressed={step === index} aria-controls="wardrobe-section" aria-disabled={busy || undefined} onClick={() => { if (!busy) setStep(index); }}>{title}</button>)}</nav>}
    <div id={editing ? 'wardrobe-section' : undefined}>
    {step === 0 && <><h2>{t.explorerType}</h2>{choices('kind', kinds, t.kindNames)}
      {kind === 'human' && <><h2>{t.shape}</h2>{choices('body', ['classic', 'round'], t.bodies)}<h2>{t.skinTone}</h2>{swatches('skin', skins, t.skinTone, 1)}</>}
      {kind === 'robot' && <><h2>{t.robotColor}</h2>{swatches('metal', metals, t.robotColor)}</>}
      {kind === 'alien' && <><h2>{t.alienColor}</h2>{swatches('tone', tones, t.alienColor)}</>}</>}
    {step === 1 && kind === 'human' && <><h2>{t.faceLabel}</h2>{choices('face', faces, t.faces)}<h2>{t.hairLabel}</h2>{choices('hair', hairs, t.hairs)}</>}
    {step === 1 && kind === 'robot' && <><h2>{t.screenLabel}</h2>{choices('screen', screens, t.screenFaces)}<h2>{t.antennaLabel}</h2>{choices('antenna', antennas, t.antennaStyles)}</>}
    {step === 1 && kind === 'alien' && <><h2>{t.eyesLabel}</h2>{choices('eyes', eyeCounts, t.eyeStyles)}<h2>{t.earsLabel}</h2>{choices('ears', earStyles, t.earStyles)}</>}
    {step === 2 && <><h2>{t.outfitColor}</h2>{choices('outfit', outfits, t.colors)}{kind === 'human' && <><h2>{t.lowerLabel}</h2>{choices('lower', lowers, t.lowers)}</>}</>}
    {step === 3 && <><div className="color-choices">{outfits.map((value, i) => <button type="button" key={value} style={{ background: value }} aria-label={t.colors[i]} aria-disabled={busy || undefined} aria-pressed={color === value} onClick={() => { if (!busy) { setColor(value); setSaved(false); } }}>{color === value && <Check/>}</button>)}</div><label className="custom-color">{t.ownColor}<input type="color" value={color} disabled={busy} onChange={event => { setColor(event.target.value); setSaved(false); }}/></label></>}
    {step === 4 && <label className="world-name-label">{t.worldQuestion}<input autoFocus={!editing} disabled={busy} maxLength={80} value={name} onChange={event => { setName(event.target.value); setSaved(false); }} placeholder={t.worldPlaceholder}/></label>}
    </div>
    {failed && <p role="alert">{t.saveFailed}</p>}<p className="wardrobe-save-status" role="status">{editing && (busy ? t.saving : saved ? t.saved : '')}</p>
    <div className="onboarding-actions">{editing ? <button type="button" aria-disabled={busy || undefined} onClick={() => { if (!busy) { setAvatar(auth.student?.avatar || {}); setColor(null); setName(auth.student?.world_name || ''); setSaved(false); setFailed(false); } }}>{t.wardrobeReset}</button> : <button disabled={step === 0 || busy} onClick={() => setStep(step - 1)}><ArrowLeft size={18}/>{t.back}</button>}
    <button type="button" className="primary-button" aria-disabled={busy || ((editing || step === 4) && !name.trim())} onClick={() => void next()}>{busy ? t.saving : editing ? t.wardrobeSave : step === 4 ? t.finish : t.next}{editing ? <Check size={18}/> : <ArrowRight size={18}/>}</button></div>
  </div></section>;
}

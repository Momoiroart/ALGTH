import { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Navigate, useNavigate } from 'react-router';
import { getSupabaseClient } from '../../lib/backend-client';
import { useAuth } from '../auth/AuthProvider';
import { Avatar, outfits, skins, type ExplorerAvatar } from './Avatar';
import './student.css';

export function Onboarding({ editing = false }: { editing?: boolean }) {
  const auth = useAuth(); const navigate = useNavigate(); const en = auth.locale === 'en';
  const [step, setStep] = useState(0); const [avatar, setAvatar] = useState<ExplorerAvatar>(auth.student?.avatar || {});
  const [color, setColor] = useState(auth.student?.theme_color || '#7652c8'); const [name, setName] = useState(auth.student?.world_name || '');
  const [busy, setBusy] = useState(false); const [failed, setFailed] = useState(false);
  const titles = en ? ['Make your explorer', 'A face like you', 'Pick an outfit', 'Your favorite color', 'Name your world'] : ['สร้างนักสำรวจของเธอ', 'เลือกหน้าตาที่ชอบ', 'เลือกชุดของเธอ', 'สีโปรดของเธอ', 'ตั้งชื่อโลกของเธอ'];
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
  return <section className="onboarding-page"><div className="onboarding-intro"><span className="eyebrow"><Sparkles size={18}/>{en ? 'This is your space' : 'พื้นที่นี้เป็นของเธอ'}</span><h1>{titles[step]}</h1><div className="onboarding-dots" aria-label={`${step + 1} / 5`}>{titles.map((title, index) => <span key={title} data-current={index === step} data-done={index < step}/>)}</div><Avatar value={avatar} label={en ? 'Your explorer preview' : 'ตัวอย่างนักสำรวจของเธอ'} size={260}/></div><div className="onboarding-choices">
    {step === 0 && <><h2>{en ? 'Shape' : 'รูปร่าง'}</h2>{choices('body', ['classic', 'round'], en ? ['Classic', 'Round'] : ['คลาสสิก', 'กลม'])}<h2>{en ? 'Skin tone' : 'สีผิว'}</h2><div className="color-choices">{skins.map((skin, i) => <button key={skin} style={{ background: skin }} aria-label={`${en ? 'Skin tone' : 'สีผิว'} ${i + 1}`} aria-pressed={(avatar.skin || skins[1]) === skin} onClick={() => setAvatar({ ...avatar, skin })}>{(avatar.skin || skins[1]) === skin && <Check/>}</button>)}</div></>}
    {step === 1 && <>{choices('face', ['smile', 'happy', 'glasses'], en ? ['Smile', 'Happy', 'Glasses'] : ['ยิ้ม', 'ร่าเริง', 'แว่นตา'])}{choices('hair', ['swoop', 'spiky', 'curly'], en ? ['Swoop', 'Spiky', 'Curly'] : ['ปัดข้าง', 'ผมตั้ง', 'ผมหยิก'])}</>}
    {step === 2 && choices('outfit', outfits, en ? ['Purple', 'Ocean', 'Berry', 'Forest', 'Sunshine'] : ['ม่วง', 'ทะเล', 'เบอร์รี', 'ป่าไม้', 'แสงแดด'])}
    {step === 3 && <><div className="color-choices">{outfits.map((value, i) => <button key={value} style={{ background: value }} aria-label={(en ? ['Purple', 'Ocean', 'Berry', 'Forest', 'Sunshine'] : ['ม่วง', 'ทะเล', 'เบอร์รี', 'ป่าไม้', 'แสงแดด'])[i]} aria-pressed={color === value} onClick={() => setColor(value)}>{color === value && <Check/>}</button>)}</div><label className="custom-color">{en ? 'Make your own color' : 'เลือกสีของตัวเอง'}<input type="color" value={color} onChange={event => setColor(event.target.value)}/></label></>}
    {step === 4 && <label className="world-name-label">{en ? 'What will you call your world?' : 'โลกของเธอชื่ออะไรดี?'}<input autoFocus maxLength={80} value={name} onChange={event => setName(event.target.value)} placeholder={en ? 'My wonder garden' : 'สวนมหัศจรรย์ของฉัน'}/></label>}
    {failed && <p role="alert">{en ? 'We could not save yet. Please try again.' : 'ยังบันทึกไม่ได้ ลองอีกครั้งนะ'}</p>}<div className="onboarding-actions"><button disabled={step === 0 || busy} onClick={() => setStep(step - 1)}><ArrowLeft size={18}/>{en ? 'Back' : 'กลับ'}</button><button className="primary-button" disabled={busy || (step === 4 && !name.trim())} onClick={() => void next()}>{busy ? (en ? 'Saving…' : 'กำลังบันทึก…') : step === 4 ? (en ? 'Let’s explore' : 'ไปสำรวจกัน') : (en ? 'Next' : 'ต่อไป')}<ArrowRight size={18}/></button></div>
  </div></section>;
}

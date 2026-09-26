import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { getSupabaseClient } from '../../lib/backend-client';
import './family.css';

/** Authenticated, including adults without a role; Edge verifies confirmed invite recipient. */
export function AcceptInvitePage() {
 const auth=useAuth();const en=auth.locale==='en';const [token,setToken]=useState('');const [busy,setBusy]=useState(false);const [state,setState]=useState<'idle'|'success'|'error'>('idle');
 const submit=async(event:FormEvent)=>{event.preventDefault();setBusy(true);setState('idle');try{const client=await getSupabaseClient();const {data,error}=await client.functions.invoke('accept-parent-invite',{body:{token:token.trim()}});if(error||data?.ok!==true)throw new Error('invite');setToken('');await auth.refresh();setState('success');}catch{setState('error');}finally{setBusy(false);}};
 return <main className="family-page family-accept"><h1>{en?'Join your child’s learning journey':'ร่วมติดตามการเรียนรู้ของบุตรหลาน'}</h1><p>{en?'Use the invitation code from your teacher. Your confirmed account email must match the invitation.':'ใช้รหัสคำเชิญจากครู อีเมลบัญชีที่ยืนยันแล้วต้องตรงกับคำเชิญ'}</p>{auth.status==='loading'?<p role="status">{en?'Checking your account…':'กำลังตรวจสอบบัญชี…'}</p>:!auth.session?<><p>{en?'Sign in with the adult account named in your invitation first.':'กรุณาเข้าสู่ระบบด้วยบัญชีผู้ใหญ่ที่ระบุในคำเชิญก่อน'}</p><Link to="/login">{en?'Sign in':'เข้าสู่ระบบ'}</Link></>:state==='success'?<div role="status"><p>{en?'Your child is linked.':'เชื่อมโยงบุตรหลานแล้ว'}</p><Link to="/family">{en?'Open family space':'เปิดพื้นที่ครอบครัว'}</Link></div>:<form onSubmit={event=>void submit(event)}><label>{en?'Invitation code':'รหัสคำเชิญ'}<input required pattern="[a-f0-9]{48}" value={token} onChange={event=>setToken(event.target.value)} autoComplete="off" spellCheck={false}/></label><button disabled={busy}>{busy?(en?'Linking…':'กำลังเชื่อมโยง…'):(en?'Accept invitation':'รับคำเชิญ')}</button>{state==='error'&&<p role="alert">{en?'This invitation could not be accepted. Check the code and confirmed account, or ask your teacher for a new invitation.':'ไม่สามารถรับคำเชิญได้ โปรดตรวจสอบรหัสและบัญชีที่ยืนยันแล้ว หรือติดต่อครูเพื่อขอคำเชิญใหม่'}</p>}</form>}</main>;
}

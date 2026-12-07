/**
 * Owner #11777 Q3 a: invite codes are retired. An old invite email or a bookmark still opens /invite, so this page says
 * what to do now: the school makes the parent account and gives the email and password; sign in with them. Nothing is
 * read from the address (an old code in it is ignored) and nothing is sent.
 */
import { Link } from 'react-router';
import { KeyRound } from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import './parent-invite.css';

const copy = {
  en: { title: 'Invite codes are no longer used', body: 'The school now makes your parent account and links your child for you. They give you an email and a password, on paper or in LINE.',
    next: 'Sign in with that email and password. No account yet? Ask the school office.', signIn: 'Go to sign in', family: 'Go to my child’s page' },
  th: { title: 'ไม่ใช้รหัสเชิญแล้ว', body: 'ตอนนี้โรงเรียนจะสร้างบัญชีผู้ปกครองและเชื่อมบุตรหลานให้ แล้วให้อีเมลกับรหัสผ่านแก่คุณ ทางกระดาษหรือ LINE',
    next: 'เข้าสู่ระบบด้วยอีเมลและรหัสผ่านนั้น ถ้ายังไม่มีบัญชี ติดต่อโรงเรียน', signIn: 'ไปหน้าเข้าสู่ระบบ', family: 'ไปหน้าบุตรหลานของฉัน' },
};
export const inviteRetiredCopy = copy;

export function InviteRetiredPage() {
  const auth = useAuth(), t = auth.locale === 'en' ? copy.en : copy.th;
  const parent = !!auth.session && auth.roles.includes('parent');
  return <main className="pi-page pi-retired">
    <section className="pi-main" aria-labelledby="pi-retired-title">
      <KeyRound size={32} aria-hidden="true" />
      <h1 id="pi-retired-title" className="pi-title">{t.title}</h1>
      <p>{t.body}</p>
      <p>{t.next}</p>
      <Link className="pi-primary" to={parent ? '/family' : '/login'}>{parent ? t.family : t.signIn}</Link>
    </section>
  </main>;
}

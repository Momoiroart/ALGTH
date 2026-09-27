import { lazy, Suspense, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router';
import { Blocks, BookOpen, CalendarDays, Globe2, Heart, Home, LayoutDashboard, Palette, Users, type LucideIcon } from 'lucide-react';
import { AuthProvider, useAuth, type Role } from './features/auth/AuthProvider';
import { RoleGate } from './features/auth/RoleGate';
import { LoginPage } from './features/auth/LoginPage';
import { FirstPasswordPage } from './features/auth/FirstPasswordPage';
import { AccountControls } from './features/shell/AccountControls';
import { ThemeSync } from './features/shell/ThemeSync';
import { Onboarding } from './features/student/Onboarding';
import { DataState, StudentHome, StudentMe, StudentWorld } from './features/student/StudentHome';
import { SchoolOverview, FamilyOverview } from './features/school/Overview';
import { OperationsPage } from './features/operations/OperationsPage';
import { usePlatformHealth } from './lib/backend';
import { en } from './i18n/en';
import { th } from './i18n/th';
import './features/shell/platform-shell.css';

// The Luau runtime, editor and 3D world load only when a lesson opens.
const LessonPage = lazy(() => import('./features/student/LessonPage'));

type Language = 'th' | 'en';
function Shell({ language, setLanguage }: { language: Language; setLanguage: (value: Language) => void }) {
  const auth = useAuth(); const location = useLocation(); const health = usePlatformHealth(); const t = language === 'en' ? en : th; const english = language === 'en';
  const workspace = location.pathname.includes('/lesson/') || location.pathname.startsWith('/studio');
  const scenePage = location.pathname === '/login';
  const activeRole: Role = location.pathname.startsWith('/admin') ? 'admin' : location.pathname.startsWith('/teach') ? 'teacher' : location.pathname.startsWith('/family') ? 'parent' : 'student';
  const nav: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = activeRole === 'student' ? [
    { to: '/learn', label: english ? 'Home' : 'หน้าแรก', icon: Home, end: true },
    { to: '/learn/courses', label: english ? 'Learn' : 'บทเรียน', icon: BookOpen },
    { to: '/learn/world', label: english ? 'World' : 'โลกของฉัน', icon: Globe2 },
    { to: '/learn/me', label: english ? 'Me' : 'ตัวฉัน', icon: Palette },
  ] : activeRole === 'parent' ? [{ to: '/family', label: english ? 'My family' : 'ครอบครัวของฉัน', icon: Heart }] : [
    { to: activeRole === 'admin' ? '/admin' : '/teach', label: english ? 'Overview' : 'ภาพรวม', icon: LayoutDashboard, end: true },
    { to: activeRole === 'admin' ? '/admin/classes' : '/teach/classes', label: english ? 'Classes' : 'ชั้นเรียน', icon: Users },
    { to: activeRole === 'admin' ? '/admin/calendar' : '/teach/calendar', label: english ? 'Calendar' : 'ตารางเรียน', icon: CalendarDays },
    { to: activeRole === 'admin' ? '/admin/accounts' : '/teach/students', label: english ? 'Accounts' : 'บัญชีผู้ใช้', icon: Users },
  ];
  const showNavigation = !!auth.profile && auth.roles.includes(activeRole) && !['/login','/first-password','/onboarding'].includes(location.pathname);
  return <div className={`app-frame${workspace ? ' workspace' : ''}${scenePage ? ' scene-page' : ''}`}><ThemeSync/><a className="skip-link" href="#main-content">{t.skip}</a><header className="app-topbar"><NavLink to={auth.session ? '/learn' : '/login'} className="brand"><span className="brand-symbol" aria-hidden="true"><Blocks size={24}/></span><span><b>Algorithmics</b><small>{t.country}</small></span></NavLink><div className="topbar-right"><label className="language-switch"><span>{t.language}</span><select aria-label={t.language} value={language} onChange={event => setLanguage(event.target.value as Language)}><option value="th" lang="th">ไทย</option><option value="en" lang="en">English</option></select></label><AccountControls/></div></header><div className="app-body">{showNavigation && <nav className="app-navigation" aria-label={english ? 'Main navigation' : 'เมนูหลัก'}>{nav.map(({ icon: Icon, ...item }) => <NavLink key={item.to} to={item.to} end={item.end}><Icon size={22} aria-hidden="true"/><span>{item.label}</span></NavLink>)}</nav>}<main className="app-content" id="main-content" tabIndex={-1}><Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/first-password" element={<RoleGate roles={['student']} allowPasswordChange><FirstPasswordPage/></RoleGate>}/>
    <Route path="/onboarding" element={<RoleGate roles={['student']} allowOnboarding><Onboarding/></RoleGate>}/>
    <Route path="/learn" element={<RoleGate roles={['student']}><StudentHome/></RoleGate>}/>
    <Route path="/learn/courses" element={<RoleGate roles={['student']}><StudentHome courseList/></RoleGate>}/>
    <Route path="/learn/lesson/:lessonId" element={<RoleGate roles={['student']}><Suspense fallback={<DataState loading/>}><LessonPage/></Suspense></RoleGate>}/>
    <Route path="/learn/world" element={<RoleGate roles={['student']}><StudentWorld/></RoleGate>}/>
    <Route path="/learn/me" element={<RoleGate roles={['student']}><StudentMe/></RoleGate>}/>
    <Route path="/family/*" element={<RoleGate roles={['parent']}><FamilyOverview/></RoleGate>}/>
    <Route path="/teach" element={<RoleGate roles={['teacher']}><SchoolOverview/></RoleGate>}/>
    <Route path="/teach/*" element={<RoleGate roles={['teacher']}><OperationsPage/></RoleGate>}/>
    <Route path="/admin" element={<RoleGate roles={['admin']}><SchoolOverview admin/></RoleGate>}/>
    <Route path="/admin/*" element={<RoleGate roles={['admin']}><OperationsPage admin/></RoleGate>}/>
    <Route path="*" element={<Navigate to={auth.roles.includes('student') ? '/learn' : auth.roles.includes('admin') ? '/admin' : auth.roles.includes('teacher') ? '/teach' : auth.roles.includes('parent') ? '/family' : '/login'} replace/>}/>
  </Routes></main></div>{import.meta.env.DEV && <footer className="app-footer"><div className="backend-status" data-testid="platform-health" data-state={health.status} aria-label={t.health}><span role="status">{t[health.status]}</span><button onClick={health.retry} disabled={health.checking}>{t.retry}</button></div></footer>}</div>;
}
export default function PlatformApp() {
  const [language, setLanguage] = useState<Language>(() => { try { return localStorage.getItem('algorithmics.language') === 'en' ? 'en' : 'th'; } catch { return 'th'; } });
  useEffect(() => { document.documentElement.lang = language; document.title = language === 'en' ? 'Algorithmics Thailand' : 'Algorithmics ประเทศไทย'; try { localStorage.setItem('algorithmics.language',language); } catch { /* In-memory preference remains usable. */ } }, [language]);
  return <AuthProvider locale={language}><Shell language={language} setLanguage={setLanguage}/></AuthProvider>;
}

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes, useLocation, useMatch } from 'react-router';
import { Anchor, Blocks, ClipboardList, Sun, FileClock, History, Import, Receipt, Coins, Inbox, ChevronDown, Ellipsis, BookOpen, CalendarDays, Globe2, GraduationCap, Heart, Home, KeyRound, LayoutDashboard, Map as MapIcon, Palette, UserRound, Users, Wallet, type LucideIcon } from 'lucide-react';
import { liteCeiling } from '@algorithmics/stage3d';
import { AuthProvider, STAFF_PASSWORD_PATH, heldWhileSaving, staffPasswordStep, staffReturn, useAuth, type Role } from './features/auth/AuthProvider';
import { AuthLoading, RoleGate } from './features/auth/RoleGate';
import { LessonOpening } from './features/student/LessonOpening';
import { LoginPage } from './features/auth/LoginPage';
import { FirstPasswordPage } from './features/auth/FirstPasswordPage';
import { StaffPasswordPage } from './features/auth/StaffPasswordPage';
import { TotpCodePage } from './features/auth/TotpCodePage';
import { TwoStepPage } from './features/auth/TwoStepPage';
import { ADMIN_CODE_PATH, TWO_STEP_PATH } from './features/auth/totp';
import { AccountControls, AccountMenuLinks } from './features/shell/AccountControls';
import { usePhone } from './features/operations/admin-v2/usePhone';
import { ScrollToTop } from './features/shell/ScrollToTop';
import { ThemeSync } from './features/shell/ThemeSync';
import { LanguagePicker, TopbarSlot } from './features/shell/TopbarSlot';
import { useHeadingFont } from './lib/headingFonts';
import { Onboarding } from './features/student/Onboarding';
import { HarborNavigation } from './features/student/HarborNavigation';
import { HkicoAtlasRedirect } from './features/student/atlas/HkicoAtlasRedirect';
import { DataState, StudentHome, StudentMe, StudentWorld } from './features/student/StudentHome';
import { SchoolOverview } from './features/school/Overview';
import { FamilyPage } from './features/family';
import { InviteRetiredPage } from './features/parent-invite/InviteRetiredPage';
import { StudentSchedule } from './features/schedule/StudentSchedule';
import { OperationsPage } from './features/operations/OperationsPage';
import { teacherIncomeShown } from './features/operations/classFacts';
import { AdminToday } from './features/operations/admin-v2/AdminToday';
import { AdminQueue } from './features/operations/admin-v2/AdminQueue';
import { AdminFees } from './features/operations/admin-v2/AdminFees';
import { AdminHistory } from './features/operations/admin-v2/AdminHistory';
import { useQuery } from '@tanstack/react-query';
import { getSupabaseClient } from './lib/backend-client';
import { schoolShellEn, schoolShellTh } from './features/operations/admin-v2/school-shell.i18n';
import { usePlatformHealth } from './lib/backend';
import { en } from './i18n/en';
import { th } from './i18n/th';
import './features/shell/platform-shell.css';
import { calm, screenChange, useDevicePrefs } from './lib/devicePrefs';
import { loadLessonPage } from './features/student/LearnerLink';
import { stopCues } from './lib/sound';
import { AdminWorkspaceContext, useAdminWorkspace } from './features/operations/admin-v2/useAdminWorkspace';
import { adminHubEn, adminHubTh } from './i18n/admin-hub';
import { opsEn } from './i18n/ops.en';
import { opsTh } from './i18n/ops.th';
import { areaOf } from './features/operations/areaPairs';
import { PageTourProvider, TourHelp } from './features/shell/PageTour';

// The Luau runtime, editor and 3D world load only when a lesson opens.
const LessonPage = lazy(loadLessonPage);
// Rule 38h: the public registration page is not routed in production builds until the Owner's gates are done.
const RegisterPage = import.meta.env.DEV ? lazy(() => import('./features/registration/RegisterPage').then(m => ({ default: m.RegisterPage }))) : null;

type Language = 'th' | 'en';
const roleHome: Record<Role, string> = { student: '/learn', parent: '/family', teacher: '/teach', admin: '/admin' };
const homeFor = (roles: Role[]) => roles.includes('student') ? '/learn' : roles.includes('admin') ? '/admin' : roles.includes('teacher') ? '/teach' : roles.includes('parent') ? '/family' : '/login';

/**
 * Where the brand leads: the login page when no one is signed in; the password step while the card password still has
 * to be replaced (C4), keeping the router state of the password page itself, so Cancel, Back and Continue still lead
 * where the person came from (Relief's 09:18 P3 #8); otherwise the home of the space shown.
 */
export function brandTarget(signedIn: boolean, flagged: boolean, roles: Role[], activeRole: Role, location: { pathname: string; state?: unknown }): { to: string; state?: unknown } {
  if (!signedIn) return { to: '/login' };
  if (flagged) return location.pathname === STAFF_PASSWORD_PATH ? { to: STAFF_PASSWORD_PATH, state: location.state } : { to: STAFF_PASSWORD_PATH };
  return { to: roles.includes(activeRole) ? roleHome[activeRole] : homeFor(roles) };
}
export function adminSecondaryRoute(pathname: string, hash: string) {
  return pathname === '/admin' || ['/admin/courses', '/admin/audit', '/admin/imports', '/admin/fees', '/admin/history'].includes(pathname)
    || (pathname === '/admin/classes' && hash === '#accounts');
}
/** The admin phone's bottom tabs are Today, Schedule, Classes and More: More is the current tab on every other page. */
export function adminPhoneMoreRoute(pathname: string, hash: string) {
  return !(pathname.startsWith('/admin/today') || pathname.startsWith('/admin/calendar')
    || (pathname === '/admin/classes' && !['#accounts', '#staff-accounts'].includes(hash)));
}
/** Scroll to the element named by the URL hash once it has rendered (pages load their data first). */
function useHashScroll() {
  // Keyed on the navigation itself, so choosing the same link again scrolls back to the target.
  const { hash, key } = useLocation();
  useEffect(() => {
    if (!hash) return;
    let frame = 0; const until = performance.now() + 4000;
    const look = () => {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) { target.scrollIntoView({ block: 'start' }); if (target.tabIndex >= 0) target.focus({ preventScroll: true }); return; }
      if (performance.now() < until) frame = requestAnimationFrame(look);
    };
    frame = requestAnimationFrame(look);
    return () => cancelAnimationFrame(frame);
  }, [hash, key]);
}
function Shell({ language, setLanguage }: { language: Language; setLanguage: (value: Language) => void }) {
  const prefs = useDevicePrefs();
  const auth = useAuth(); const location = useLocation(); const health = usePlatformHealth(); const t = language === 'en' ? en : th;
  const workspace = location.pathname.includes('/lesson/') || location.pathname.startsWith('/studio');
  const scenePage = location.pathname === '/login'; useHashScroll();
  // The staff password page (C4) belongs to no role's space: there the shell shows the space the person came from
  // (the top-bar link passes it), else the staff home space.
  // O52: so do the two-step section and the sign-in code page.
  const accountPage = [STAFF_PASSWORD_PATH, TWO_STEP_PATH, ADMIN_CODE_PATH].includes(location.pathname);
  // Owner 14b: Office vs Teaching comes from one helper (areaOf), shared with the area switcher.
  const activeRole: Role = accountPage ? (areaOf(staffReturn(location.state, auth.roles)) === 'office' ? 'admin' : staffReturn(location.state, auth.roles).startsWith('/family') ? 'parent' : 'teacher') : areaOf(location.pathname) === 'office' ? 'admin' : location.pathname.startsWith('/teach') ? 'teacher' : location.pathname.startsWith('/family') ? 'parent' : 'student';
  const adminWorkspace = useAdminWorkspace(auth.session?.user.id, activeRole === 'admin' && auth.roles.includes('admin') && !auth.codeNeeded);
  const adminCopy = language === 'en' ? adminHubEn : adminHubTh;
  const operationsCopy = language === 'en' ? opsEn : opsTh;
  const schoolCopy = language === 'en' ? schoolShellEn : schoolShellTh;
  // Rule 41: the Fees link shows for finance admins only; the page itself checks again.
  const feeAccess = useQuery({ queryKey: ['fee-access', auth.session?.user.id], enabled: adminWorkspace.enabled, queryFn: async () => {
    const { data, error } = await (await getSupabaseClient()).rpc('my_fee_access'); if (error) throw error; return data as { finance: boolean; can_correct: boolean };
  } });
  // Admin phone (Relief 30 Oct, mock redesign-admin-2026-10-25 shell()): bottom tabs Today, Schedule, Classes, More;
  // More opens a sheet above the tabs with the other pages and the account links, closed on every page change.
  const phone = usePhone(), adminPhone = adminWorkspace.enabled && phone;
  const [adminMenuOpen, setAdminMenuOpen] = useState(() => adminWorkspace.enabled && !adminPhone && adminSecondaryRoute(location.pathname, location.hash));
  const adminMenuButton = useRef<HTMLButtonElement>(null), adminNav = useRef<HTMLElement>(null);
  useEffect(() => { setAdminMenuOpen(adminWorkspace.enabled && !adminPhone && adminSecondaryRoute(location.pathname, location.hash)); }, [location.key, location.pathname, location.hash, adminWorkspace.enabled, adminPhone]);
  // A press anywhere outside the menu closes the phone sheet.
  useEffect(() => {
    if (!adminPhone || !adminMenuOpen) return;
    const close = (event: PointerEvent) => { if (!adminNav.current?.contains(event.target as Node)) setAdminMenuOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [adminPhone, adminMenuOpen]);
  const headingUser = activeRole === 'student' && !scenePage && !accountPage && auth.roles.includes('student') ? auth.session?.user.id ?? null : null;
  const headingFont = useHeadingFont(headingUser);
  useEffect(() => { if (activeRole !== 'student') stopCues(); }, [activeRole]);
  // Student v2: a Graphics choice (and Auto's Lite) applies only when the screen changes, never mid-screen.
  useEffect(() => { screenChange(liteCeiling()); }, [location.pathname]);
  // The new look's stylesheet and font load only once someone turns it on; its rules are all scoped to html[data-look=v2].
  useEffect(() => { if (prefs.look) void import('./features/student/v2/look'); }, [prefs.look]);
  // While the card password still has to be replaced, every link leads to the password step, the brand included; also
  // while that forced change is on its way (Relief's 09:18 P3 #4: a focus refresh may already read the flag as false).
  const flagged = staffPasswordStep(auth);
  // O52: until an admin with a device types the code, the brand leads to the code page too.
  const brand = auth.codeNeeded ? { to: ADMIN_CODE_PATH, state: location.pathname === ADMIN_CODE_PATH ? location.state : undefined } : brandTarget(!!auth.session, flagged, auth.roles, activeRole, location);
  const pickedClass = activeRole === 'student' ? new URLSearchParams(location.search).get('class') : null;
  const classQuery = pickedClass ? `?class=${encodeURIComponent(pickedClass)}` : '';
  const base = activeRole === 'admin' ? '/admin' : '/teach'; const onAccounts = location.hash === '#accounts';
  const nav: { to: string; label: string; short?: string; icon: LucideIcon; end?: boolean; active?: boolean }[] = activeRole === 'student' ? prefs.look ? [
    // Student v2 (brief section 4): the same five places in this order, with pronoun-free Thai labels.
    { to: `/learn${classQuery}`, label: t.nav.home, icon: Home, end: true },
    { to: `/learn/courses${classQuery}`, label: t.nav.map, icon: MapIcon },
    { to: '/learn/world', label: t.nav.worldShort, icon: Globe2 },
    { to: '/learn/schedule', label: t.nav.schedule, icon: CalendarDays },
    { to: '/learn/me', label: t.nav.profile, icon: UserRound },
  ] : [
    { to: `/learn${classQuery}`, label: t.nav.home, icon: Home, end: true },
    { to: `/learn/courses${classQuery}`, label: t.nav.learn, icon: BookOpen },
    // A phone shows one short word per tab (fix pass 8: Thai ตารางเรียน / โลกของฉัน wrapped to two lines at 375); the full
    // name stays for screen readers and wider screens.
    { to: '/learn/schedule', label: t.nav.schedule, short: t.nav.scheduleShort, icon: CalendarDays },
    { to: '/learn/world', label: t.nav.world, short: t.nav.worldTabShort, icon: Globe2 },
    { to: '/learn/me', label: t.nav.me, icon: Palette },
  ] : activeRole === 'parent' ? [{ to: '/family', label: t.nav.family, icon: Heart }] : activeRole === 'teacher' ? [
    // The teacher's pages in the school look: the side menu carries what the old tab strip held, in the admin order.
    { to: '/teach', label: schoolCopy.today, icon: Sun, end: true },
    { to: '/teach/calendar', label: schoolCopy.schedule, icon: CalendarDays },
    { to: '/teach/classes', label: schoolCopy.classes, icon: Users, active: location.pathname === '/teach/classes' && !onAccounts },
    { to: '/teach/logs', label: operationsCopy.tabs.logs, icon: ClipboardList },
    ...(teacherIncomeShown() ? [{ to: '/teach/income', label: operationsCopy.tabs.pay, icon: Receipt }] : []),
    { to: '/teach/classes#accounts', label: t.nav.studentAccounts, icon: KeyRound, active: location.pathname === '/teach/classes' && onAccounts },
  ] : [
    { to: base, label: t.nav.overview, icon: LayoutDashboard, end: true },
    { to: `${base}/classes`, label: t.nav.classes, icon: Users, active: location.pathname === `${base}/classes` && !onAccounts },
    { to: `${base}/calendar`, label: t.nav.calendar, icon: CalendarDays },
    // Account controls (reset password, new student cards) live in each class roster, so this opens that section.
    { to: `${base}/classes#accounts`, label: t.nav.studentAccounts, icon: KeyRound, active: location.pathname === `${base}/classes` && onAccounts },
  ];
  if (adminWorkspace.enabled) nav.splice(0, nav.length,
    { to: '/admin/today', label: schoolCopy.today, icon: Sun },
    { to: '/admin/calendar', label: schoolCopy.schedule, icon: CalendarDays },
    { to: '/admin/classes', label: schoolCopy.classes, icon: Users, active: location.pathname === '/admin/classes' && !['#accounts', '#staff-accounts'].includes(location.hash) },
    // Card a7-families: Families has its own page; Teachers, Reports and Pay move up from More tools.
    { to: '/admin/families', label: schoolCopy.families, icon: Heart },
    { to: '/admin/classes#staff-accounts', label: schoolCopy.teachers, icon: GraduationCap, active: location.pathname === '/admin/classes' && location.hash === '#staff-accounts' },
    { to: '/admin/logs', label: schoolCopy.reports, icon: ClipboardList },
    { to: '/admin/pay', label: schoolCopy.pay, icon: Coins },
    { to: '/admin/queue', label: schoolCopy.queue, icon: Inbox },
    { to: '/admin/courses', label: adminCopy.catalog, icon: BookOpen },
    { to: '/admin/audit', label: operationsCopy.tabs.audit, icon: FileClock },
    { to: '/admin/imports', label: operationsCopy.tabs.imports, icon: Import },
    { to: '/admin/classes#accounts', label: t.nav.studentAccounts, icon: KeyRound, active: location.pathname === '/admin/classes' && onAccounts },
    { to: '/admin/history', label: schoolCopy.history, icon: History },
  );
  if (adminWorkspace.enabled && feeAccess.data?.finance) nav.push({ to: '/admin/fees', label: schoolCopy.fees, icon: Wallet });
  // While a staff password change is on its way, the menu and the brand are held like Sign out (C4): leaving would hide
  // the result (review of 31f699e).
  // Only the lesson player can take over this row. Loading, errors and other courses keep the normal shell.
  const lessonRoute = useMatch('/learn/lesson/:lessonId');
  const [topbarSlot, setTopbarSlot] = useState<HTMLDivElement | null>(null);
  const held = heldWhileSaving(auth.passwordSaving);
  // Teachers always have the school look; admins only once they turn the new view on.
  const teacherFrame = activeRole === 'teacher' && auth.roles.includes('teacher'), schoolFrame = adminWorkspace.enabled || teacherFrame;
  // No navigation while a teacher or admin still has the card password: every page leads to the password step.
  const showNavigation = !!auth.profile && auth.roles.includes(activeRole) && !['/login','/first-password','/onboarding'].includes(location.pathname) && !flagged && !auth.codeNeeded;
  const lessonPlay = lessonRoute && activeRole === 'student' && showNavigation;
  // Harbor-immersive student pages carry the masthead navigation and no left sidebar: the Harbor lobby (/learn) and the
  // Quest Picker (/learn/courses?course=… — Owner verdict: the old student sidebar leaves the Quest Picker; the 3D
  // module chart keeps its own full-screen treatment).
  const questPickerRoute = /^\/learn\/courses/i.test(location.pathname) && new URLSearchParams(location.search).has('course')
    && new URLSearchParams(location.search).get('view') !== '3d';
  const harborMasthead = showNavigation && activeRole === 'student' && (/^\/learn\/?$/i.test(location.pathname) || questPickerRoute);
  const tabLabel = (item: { label: string; short?: string }) => item.short && item.short !== item.label
    ? <span><span className="learner-tab-full">{item.label}</span><span className="learner-tab-short" aria-hidden="true">{item.short}</span></span>
    : <span>{item.label}</span>;
  const navTransition = activeRole === 'student' && !calm(prefs);
  const navLinks = nav.map(({ icon: Icon, active, ...item }) => {
    if (harborMasthead && item.end) {
      return <Link key={item.to} to={item.to} viewTransition={navTransition} aria-current="page" {...held}>
        <Anchor size={22} aria-hidden="true"/><span>{t.nav.harbor}</span>
      </Link>;
    }
    return active === undefined
      ? <NavLink key={item.to} to={item.to} viewTransition={navTransition} end={item.end} {...held}><Icon size={22} aria-hidden="true"/>{tabLabel(item)}</NavLink>
      : <Link key={item.to} to={item.to} viewTransition={navTransition} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined} {...held}><Icon size={22} aria-hidden="true"/><span>{item.label}</span></Link>;
  });
  const languagePicker = <label className="language-switch"><span>{t.language}</span><select aria-label={t.language} value={language} onChange={event => setLanguage(event.target.value as Language)}><option value="th" lang="th">ไทย</option><option value="en" lang="en">English</option></select></label>;
  return <TopbarSlot.Provider value={topbarSlot}><LanguagePicker.Provider value={languagePicker}><AdminWorkspaceContext.Provider value={adminWorkspace}><PageTourProvider enabled={showNavigation} learner={activeRole === 'student'} userId={auth.session?.user.id}><div data-heading-font={headingUser ? headingFont.applied : undefined} data-learner-sound={activeRole === 'student' && !scenePage && !accountPage && auth.roles.includes('student') ? '' : undefined} className={`app-frame${workspace ? ' workspace' : ''}${lessonPlay ? ' lesson-play' : ''}${scenePage ? ' scene-page' : ''}${schoolFrame ? ' admin-v2-frame' : ''}${adminWorkspace.enabled && showNavigation ? ' admin-v2-admin' : ''}`}><ThemeSync/><ScrollToTop/><a className="skip-link" href="#main-content">{t.skip}</a><header className={harborMasthead ? 'app-topbar harbor-masthead' : 'app-topbar'}><NavLink to={brand.to} state={brand.state} className="brand" {...held}><span className="brand-symbol" aria-hidden="true"><Blocks size={24}/></span><span><b>Algorithmics</b><small>{t.country}</small></span></NavLink><div className="topbar-page" ref={setTopbarSlot}/>{harborMasthead && <HarborNavigation label={t.nav.main} currentLabel={t.nav.harbor}>{navLinks}</HarborNavigation>}<div className="topbar-right"><TourHelp/>{languagePicker}<AccountControls/></div></header><div className="app-body">{showNavigation && !harborMasthead && <nav ref={adminNav} className={`app-navigation${schoolFrame ? ' admin-v2-navigation' : ''}`} aria-label={t.nav.main} onKeyDown={event => { if (adminWorkspace.enabled && adminMenuOpen && event.key === 'Escape') { event.preventDefault(); setAdminMenuOpen(false); adminMenuButton.current?.focus(); } }}>{adminWorkspace.enabled ? <>
      <p className="admin-v2-school-title">{schoolCopy.title}</p>
      <div className="admin-v2-primary-links">{navLinks.slice(0, adminPhone ? 3 : 8)}</div>
      {adminPhone
        ? <button ref={adminMenuButton} type="button" className={`admin-v2-menu-toggle${adminPhoneMoreRoute(location.pathname, location.hash) ? ' active' : ''}`} aria-expanded={adminMenuOpen} aria-controls="admin-v2-links" onClick={() => setAdminMenuOpen(!adminMenuOpen)}><Ellipsis size={22} aria-hidden="true"/><span>{schoolCopy.moreShort}</span></button>
        : <button ref={adminMenuButton} type="button" className="admin-v2-menu-toggle" aria-expanded={adminMenuOpen} aria-controls="admin-v2-links" onClick={() => setAdminMenuOpen(!adminMenuOpen)}>{schoolCopy.more}<ChevronDown size={18} aria-hidden="true"/></button>}
      <div id="admin-v2-links" className="admin-v2-nav-links" hidden={!adminMenuOpen} onClick={event => { if (!event.defaultPrevented && !auth.passwordSaving && adminMenuOpen && (event.target as HTMLElement).closest('a')) { setAdminMenuOpen(false); adminMenuButton.current?.focus(); } }}>{navLinks.slice(adminPhone ? 3 : 8)}{adminPhone && <AccountMenuLinks label={schoolCopy.account}/>}</div>
    </> : teacherFrame ? <><p className="admin-v2-school-title">{schoolCopy.teaching}</p><div className="admin-v2-primary-links">{navLinks}</div></> : navLinks}</nav>}<main data-learner={activeRole === 'student' && showNavigation || undefined} className="app-content" id="main-content" tabIndex={-1}><Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/first-password" element={<RoleGate roles={['student']} allowPasswordChange><FirstPasswordPage/></RoleGate>}/>
    <Route path="/onboarding" element={<RoleGate roles={['student']} allowOnboarding><Onboarding/></RoleGate>}/>
    <Route path={STAFF_PASSWORD_PATH} element={<RoleGate roles={['teacher','admin','parent']} allowPasswordChange><StaffPasswordPage/></RoleGate>}/>
    <Route path={ADMIN_CODE_PATH} element={<RoleGate roles={['admin']} allowCode><TotpCodePage/></RoleGate>}/>
    <Route path={TWO_STEP_PATH} element={<RoleGate roles={['admin']}><TwoStepPage/></RoleGate>}/>
    <Route path="/learn" element={<RoleGate roles={['student']}><StudentHome/></RoleGate>}/>
    <Route path="/learn/courses" element={<RoleGate roles={['student']}><StudentHome courseList/></RoleGate>}/>
    <Route path="/learn/hkico-road" element={<RoleGate roles={['student']}><HkicoAtlasRedirect/></RoleGate>}/>
    <Route path="/learn/lesson/:lessonId" element={<RoleGate roles={['student']} opening={<LessonOpening fallback={<AuthLoading/>}/>}><Suspense fallback={<LessonOpening fallback={<DataState loading/>}/>}><LessonPage/></Suspense></RoleGate>}/>
    <Route path="/learn/schedule" element={<RoleGate roles={['student']}><StudentSchedule/></RoleGate>}/>
    <Route path="/learn/world" element={<RoleGate roles={['student']}><StudentWorld/></RoleGate>}/>
    <Route path="/learn/me" element={<RoleGate roles={['student']}><StudentMe/></RoleGate>}/>
    <Route path="/family/*" element={<RoleGate roles={['parent']}><FamilyPage/></RoleGate>}/>
    <Route path="/invite" element={<InviteRetiredPage/>}/>
    {RegisterPage && <Route path="/register" element={<Suspense fallback={<DataState loading/>}><RegisterPage/></Suspense>}/>}
    <Route path="/teach" element={<RoleGate roles={['teacher']}><SchoolOverview/></RoleGate>}/>
    <Route path="/teach/*" element={<RoleGate roles={['teacher']}><OperationsPage/></RoleGate>}/>
    <Route path="/admin" element={<RoleGate roles={['admin']}><SchoolOverview admin/></RoleGate>}/>
    <Route path="/admin/today" element={<RoleGate roles={['admin']}><AdminToday/></RoleGate>}/>
    <Route path="/admin/queue" element={<RoleGate roles={['admin']}><AdminQueue/></RoleGate>}/>
    <Route path="/admin/fees" element={<RoleGate roles={['admin']}><AdminFees/></RoleGate>}/>
    <Route path="/admin/history" element={<RoleGate roles={['admin']}><AdminHistory/></RoleGate>}/>
    <Route path="/admin/*" element={<RoleGate roles={['admin']}><OperationsPage admin/></RoleGate>}/>
    <Route path="*" element={<Navigate to={homeFor(auth.roles)} replace/>}/>
  </Routes></main></div>{import.meta.env.DEV && <footer className="app-footer"><div className="backend-status" data-testid="platform-health" data-state={health.status} aria-label={t.health}><span role="status">{t[health.status]}</span><button onClick={health.retry} disabled={health.checking}>{t.retry}</button></div></footer>}</div></PageTourProvider></AdminWorkspaceContext.Provider></LanguagePicker.Provider></TopbarSlot.Provider>;
}
export default function PlatformApp() {
  const [language, setLanguage] = useState<Language>(() => { try { return localStorage.getItem('algorithmics.language') === 'en' ? 'en' : 'th'; } catch { return 'th'; } });
  useEffect(() => { document.documentElement.lang = language; document.title = language === 'en' ? 'Algorithmics Thailand' : 'Algorithmics ประเทศไทย'; try { localStorage.setItem('algorithmics.language',language); } catch { /* In-memory preference remains usable. */ } }, [language]);
  return <AuthProvider locale={language}><Shell language={language} setLanguage={setLanguage}/></AuthProvider>;
}

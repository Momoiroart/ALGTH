import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { createProbeClient, getSupabaseClient } from '../../lib/backend-client';
import { flushPendingSaves } from '../../lib/pending-saves';
import { changeFirstPassword as submitFirstPassword, changeOwnPassword as submitOwnPassword, type OwnPasswordPlan, type OwnPasswordResult } from './password';
import { forgetOwnPasswordMemory } from './own-password-memory';
import { adminCodeNeeded } from './totp';
import { authEn } from '../../i18n/auth.en';
import { authTh } from '../../i18n/auth.th';

export type Role = 'student' | 'parent' | 'teacher' | 'admin';
// roster_only: a pupil on a class roster with no login (ops-first migration, 20260930010000). Only 'active' may use the app.
export type ProfileStatus = 'active' | 'frozen' | 'roster_only';
// must_change_password (C4, K20): a teacher or admin still has the card password and must choose a new one first.
// Migration 20260930050000 adds the column. A build that reaches a database without it still signs everyone in
// (selectProfile reads the profile again without the column, and nobody can be flagged there), and offers no password
// change (change-own-password needs the same migration: passwordChangeAvailable is false).
export type Profile = { id: string; org_id: string; display_name: string; locale: 'th' | 'en'; status: ProfileStatus; must_change_password: boolean };
// username is NULL until a login is given; a signed-in student always has one.
export type StudentProfile = { user_id: string; org_id: string; username: string | null; must_change_password: boolean; onboarding_complete: boolean; avatar: Record<string, unknown>; theme_color: string; theme_mode: 'light' | 'dark' | 'system'; world_name: string };
export const rolePaths: Record<Role, string> = { student: '/learn', parent: '/family', teacher: '/teach', admin: '/admin' };
/** Teachers and admins are staff: they change the own password on /account/password (C4). */
export const isStaff = (roles: readonly Role[]) => roles.includes('teacher') || roles.includes('admin');
/** Adult self-service; this does not grant parents any staff permissions. */
export const canChangeOwnPassword = (roles: readonly Role[]) => isStaff(roles) || roles.includes('parent');
/** Where a member of staff lands: the admin space first, as the shell's home does. */
export const staffHome = (roles: readonly Role[]) => roles.includes('admin') ? '/admin' : roles.includes('teacher') ? '/teach' : roles.includes('parent') ? '/family' : '/teach';
/**
 * The staff space a person came from to /account/password: the top-bar link and RoleGate's redirect pass {from: <path,
 * query and hash>} as router state. A path in the teaching or admin space that the person may use is kept, with its
 * query and hash (so a teacher who opened a link to a day or a section lands there, and a teacher+admin who came from
 * teaching goes back there); anything else falls back to staffHome.
 */
export function staffReturn(state: unknown, roles: readonly Role[]): string {
  const from = (state as { from?: unknown } | null)?.from;
  if (typeof from === 'string' && /^\/(teach|admin|family)(?=[/?#]|$)/.test(from)) {
    if (from.startsWith('/teach') ? roles.includes('teacher') : from.startsWith('/admin') ? roles.includes('admin') : roles.includes('parent')) return from;
  }
  return staffHome(roles);
}
/** A router location as one path with its query and hash (what staffReturn keeps). */
export const locationPath = (location: { pathname: string; search?: string; hash?: string }) => `${location.pathname}${location.search ?? ''}${location.hash ?? ''}`;
/**
 * Where Cancel, Back and Continue go (Relief's P3 #11). The top-bar link pushes the page with {from, back: true}: one
 * step back returns to that page and leaves no copy of the form ahead in the history. Otherwise (RoleGate's redirect,
 * the login page, a link opened in a new tab) the page is replaced by the return path, so the browser's Back never
 * reopens an empty form. `key` is the router location's key ('default' for the first entry of a tab).
 */
export function staffLeave(state: unknown, key: string, roles: readonly Role[]): { back: true } | { to: string } {
  const to = staffReturn(state, roles);
  const record = state as { from?: unknown; back?: unknown } | null;
  return record?.back === true && key !== 'default' && record.from === to ? { back: true } : { to };
}
/** A flagged teacher or admin still has the card password: the forced first change comes before anything else. */
export const needsStaffPassword = (profile: Profile | null, roles: readonly Role[]) => !!profile?.must_change_password && canChangeOwnPassword(roles);
/**
 * What the shell hides for the forced step (the menu, the space switcher, "Change my password"; the brand leads to the
 * password page): the flag, and also a forced change on its way (Relief's 09:18 P3 #4). A focus refresh can read the
 * flag as false before the page shows the result, and the menu must not come back while the form still says "Saving…".
 * A voluntary change hides nothing: its links are held instead (heldWhileSaving).
 */
export const staffPasswordStep = (auth: { profile: Profile | null; roles: readonly Role[]; passwordSavingForced?: boolean }) =>
  needsStaffPassword(auth.profile, auth.roles) || (auth.passwordSavingForced === true && canChangeOwnPassword(auth.roles));
export const STAFF_PASSWORD_PATH = '/account/password';
/**
 * While a staff password change is on its way (C4), every link that would leave the page is held like Sign out: it keeps
 * the focus (aria-disabled, never `disabled`), looks paused, and a press or Enter does nothing, so the page is there to
 * show the result (Relief's P3 #9; the menu, the brand, the space switcher and "Change my password" too, review of
 * 31f699e). Spread onto a Link or NavLink; nothing while not saving.
 */
export function heldWhileSaving(saving: boolean | undefined): { 'aria-disabled'?: true; onClick?: (event: { preventDefault: () => void }) => void } {
  return saving === true ? { 'aria-disabled': true, onClick: event => event.preventDefault() } : {};
}
/** A confirmed staff password change, kept by the provider until a staff password page shows it: the page that saved,
 * or the next one if that page was left while saving (the browser's Back). `forced`: the flag when the Save began. */
export type OwnPasswordDone = OwnPasswordResult & { userId: string; forced: boolean; at: number };
// codeNeeded (O52): an admin who added an authenticator app has not typed its code in this session (adminCodeNeeded).
type State = { session: Session | null; profile: Profile | null; student: StudentProfile | null; roles: Role[]; status: 'loading' | 'ready' | 'error'; codeNeeded?: boolean };
export type AuthState = State;
type AuthContextValue = State & {
  locale: 'th' | 'en'; refresh: () => Promise<boolean>; signIn: (kind: 'student' | 'adult', identifier: string, password: string) => Promise<void>; signOut: () => Promise<void>;
  changeFirstPassword: (password: string) => Promise<void>; changeOwnPassword: (current: string, password: string, plan?: OwnPasswordPlan) => Promise<OwnPasswordResult>;
  passwordSaving: boolean; passwordSavingForced: boolean; passwordChangeAvailable: boolean; ownPasswordDone: OwnPasswordDone | null; ownPasswordDoneSeen: (done: OwnPasswordDone) => void;
  /** 'offline': the last Sign out ended this device's session, but its request to end the account's sessions failed (signOutOutcome). */
  signOutNotice?: 'offline' | null;
};
const Context = createContext<AuthContextValue | null>(null);
const empty: State = { session: null, profile: null, student: null, roles: [], status: 'loading' };
const validRoles: Role[] = ['student', 'parent', 'teacher', 'admin'];
/** The order a person's roles are offered in; the first is the home after sign-in. The user_roles read has no order,
 * so without this an admin who also teaches could land on either space (Relief's 2 Oct 01:00 P3 #3). */
const roleOrder: readonly Role[] = ['admin', 'teacher', 'parent', 'student'];
export function orderedRoles(roles: readonly Role[]): Role[] { return roleOrder.filter(role => roles.includes(role)); }
/**
 * What a Sign out did (Relief's 2 Oct 01:00 P3 #2). When POST /logout fails, auth-js 2.117.2 still removes this device's
 * session and announces SIGNED_OUT, so the sign-out happened here and only the request to end the sessions failed: that is
 * said on the sign-in page, which outlives the account controls the error used to be thrown to (they are gone by then).
 * But with an expired access token auth-js only tries the refresh and sends no /logout, and keeps the session stored;
 * getSession() then answers no session WITH an error. So a read that fails counts as still signed in here (Relief's
 * 01:39 P1), as does a session read back: nothing changed here, and the person tries again ("We could not connect").
 */
export function signOutOutcome(failed: boolean, stillSignedInHere: boolean): 'signedOut' | 'signedOutOffline' | 'retry' {
  if (!failed) return 'signedOut';
  return stillSignedInHere ? 'retry' : 'signedOutOffline';
}
/**
 * Why a sign-in failed, in the sign-in page's words (Relief's 2 Oct 03:38 review: a network failure read as a wrong
 * password). 429: too many tries from this device. Any other 4xx is the server's answer about the account or password.
 * No answer at all (auth-js reports status 0, and turns 502, 503 and 504 into the same retryable fetch error), another
 * 5xx or no status is the connection or the server, not the person's typing.
 */
export function signInFailure(status: number | undefined): 'busy' | 'invalid' | 'network' {
  if (status === 429) return 'busy';
  return status !== undefined && status >= 400 && status < 500 ? 'invalid' : 'network';
}
/**
 * After a failed profile load. A reload of the same signed-in user keeps what is on screen (RLS stays authoritative,
 * and the next focus or sign-in reloads again), so a short outage right after saving never replaces a confirmation
 * with the error view. Only a first load, or another user's, shows the error.
 */
export function afterFailedLoad(current: State, session: Session): State {
  return current.status === 'ready' && current.session?.user.id === session.user.id ? current : { ...empty, session, status: 'error' };
}
/** After change-own-password and a read-back of false: the flag is cleared on screen at once (C4), so a failed reload
 * cannot send the person back to the forced step. */
export function withStaffPasswordChanged(current: State, userId: string): State {
  return current.profile && current.profile.id === userId ? { ...current, profile: { ...current.profile, must_change_password: false } } : current;
}
const PROFILE_COLUMNS = 'id,org_id,display_name,locale,status';
/** PostgREST's answers for a column the database does not have: 42703 (undefined column) and PGRST204. */
const missingColumn = (error: unknown) => ['42703', 'PGRST204'].includes(String((error as { code?: unknown } | null)?.code));
/**
 * The signed-in person's profile (Relief's P2 #2). Until migration 20260930050000 is installed, must_change_password
 * does not exist and PostgREST refuses a select that names it, which would stop every sign-in, in every role. So on
 * 42703 or PGRST204 the profile is read again without the column and the flag counts as false: without that migration
 * nobody can be flagged. `flagColumn` says which it was: without the column change-own-password cannot work either (it
 * needs the same migration), so the page is not offered (review of 31f699e). Any other error is returned as it is.
 */
export async function selectProfile(client: SupabaseClient, userId: string): Promise<{ data: Profile | null; error: unknown; flagColumn: boolean }> {
  const full = await client.from('profiles').select(`${PROFILE_COLUMNS},must_change_password`).eq('id', userId).maybeSingle();
  if (!full.error || !missingColumn(full.error)) return { data: full.data as Profile | null, error: full.error, flagColumn: true };
  const older = await client.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle();
  if (older.error) return { data: null, error: older.error, flagColumn: false };
  return { data: older.data ? { ...(older.data as Omit<Profile, 'must_change_password'>), must_change_password: false } : null, error: null, flagColumn: false };
}

export function AuthProvider({ children, locale = 'th' }: { children: ReactNode; locale?: 'th' | 'en' }) {
  const [state, setState] = useState<State>(empty);
  // A staff password change is on its way (C4): Sign out and every link that leaves the page wait for its answer
  // (Relief's P3 #9). 'forced': the flag was up when the Save began, so the shell keeps the forced step (staffPasswordStep).
  const [passwordSaving, setPasswordSaving] = useState<false | 'forced' | 'voluntary'>(false);
  // False once the profile had to be read without must_change_password (no migration 20260930050000 yet).
  const [passwordChangeAvailable, setPasswordChangeAvailable] = useState(true);
  // A confirmed change that no page has shown yet (see OwnPasswordDone).
  const [ownPasswordDone, setOwnPasswordDone] = useState<OwnPasswordDone | null>(null);
  // Set by a Sign out that ended this device's session while its request to end the sessions failed (signOutOutcome); shown by
  // the sign-in page until the next sign-in.
  const [signOutNotice, setSignOutNotice] = useState<'offline' | null>(null);
  const generation = useRef(0);
  // Says whether the person's space is there afterwards: false only when this load's own read failed (a newer load
  // answers for itself). signIn uses it; the other callers ignore it.
  const load = useCallback(async (session: Session | null): Promise<boolean> => {
    const ticket = ++generation.current;
    // Someone is signed in again (this tab or another): the offline sign-out notice is over (Relief's 01:39 P3 #1).
    if (session) setSignOutNotice(null);
    // The staff page's memory of an unconfirmed change belongs to the person signed in: gone at sign-out, and never
    // handed to another person's session (review of 31f699e).
    forgetOwnPasswordMemory(session?.user.id ?? null);
    if (!session) { setOwnPasswordDone(null); setState({ ...empty, status: 'ready' }); return true; }
    // Reloading the same signed-in user (after saving settings) keeps the page on screen; only a new
    // or different session starts from a loading state.
    setState(current => (current.status === 'ready' && current.session?.user.id === session.user.id ? { ...current, session } : { ...empty, session, status: 'loading' }));
    try {
      const client = await getSupabaseClient();
      const [profileResult, rolesResult] = await Promise.all([
        selectProfile(client, session.user.id),
        client.from('user_roles').select('role,org_id').eq('user_id', session.user.id),
      ]);
      if (profileResult.error || rolesResult.error) throw new Error('profile');
      const profile = profileResult.data;
      const roles = orderedRoles((rolesResult.data || []).filter(row => row.org_id === profile?.org_id && validRoles.includes(row.role as Role)).map(row => row.role as Role));
      let student: StudentProfile | null = null;
      if (roles.includes('student')) {
        const result = await client.from('student_profiles').select('user_id,org_id,username,must_change_password,onboarding_complete,avatar,theme_color,theme_mode,world_name').eq('user_id', session.user.id).maybeSingle();
        if (result.error) throw new Error('student');
        if (result.data?.org_id === profile?.org_id) student = result.data as StudentProfile;
      }
      // O52: only admins are checked; a failed check fails closed (the error view), never into the admin space.
      let codeNeeded = false;
      if (roles.includes('admin')) {
        // With the token, auth-js asks the server for the factors instead of trusting the cached session (Relief's O52 N1).
        const aal = await client.auth.mfa.getAuthenticatorAssuranceLevel(session.access_token);
        if (aal.error) throw new Error('aal');
        codeNeeded = adminCodeNeeded(roles, aal.data);
      }
      if (generation.current === ticket) { setPasswordChangeAvailable(profileResult.flagColumn); setState({ session, profile, roles, student, status: 'ready', codeNeeded }); }
      return true;
    } catch {
      if (generation.current !== ticket) return true;
      setState(current => afterFailedLoad(current, session)); return false;
    }
  }, []);
  // Says, like load, whether the reload worked (false: the screen was kept as it was); most callers ignore it.
  const refresh = useCallback(async () => { const client = await getSupabaseClient(); const { data, error } = await client.auth.getSession(); if (error) throw error; return load(data.session); }, [load]);
  useEffect(() => {
    let cancelled = false; let unsubscribe: (() => void) | undefined;
    void getSupabaseClient().then(async client => {
      if (cancelled) return;
      const { data } = client.auth.onAuthStateChange((_event, session) => { if (!cancelled) queueMicrotask(() => { if (!cancelled) void load(session); }); });
      unsubscribe = () => data.subscription.unsubscribe();
      const result = await client.auth.getSession();
      if (!cancelled) { if (result.error) setState({ ...empty, status: 'error' }); else await load(result.data.session); }
    }).catch(() => { if (!cancelled) setState({ ...empty, status: 'error' }); });
    return () => { cancelled = true; generation.current++; unsubscribe?.(); };
  }, [load]);
  // Refresh role/frozen state on return to the app; RLS remains authoritative between refreshes.
  useEffect(() => { const focus = () => { void refresh().catch(() => setState(old => ({ ...old, status: 'error' }))); }; window.addEventListener('focus', focus); return () => window.removeEventListener('focus', focus); }, [refresh]);
  const signIn = async (kind: 'student' | 'adult', identifier: string, password: string) => {
    const normalized = identifier.trim().toLowerCase();
    if (kind === 'student' && !/^[a-z0-9][a-z0-9._-]{2,39}$/.test(normalized)) throw new Error('invalid');
    const email = kind === 'student' ? `${normalized}@students.algorithmics.invalid` : normalized;
    const client = await getSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    // Too many tries from this device, or no answer from the server, is not a wrong password: say which (signInFailure).
    if (error) throw new Error(signInFailure(error.status));
    // The password was accepted, but the person's space could not be read (a 503 at class start, or Wi-Fi dropping
    // between the token and the profile reads): say "We could not connect" instead of nothing (Relief's 15:37 P2 #2).
    if (!(await load(data.session))) throw new Error('network');
  };
  const signOut = async () => {
    await flushPendingSaves(); const client = await getSupabaseClient(); const { error } = await client.auth.signOut();
    let stillHere = false;
    if (error) {
      try { const read = await client.auth.getSession(); stillHere = !!read.data.session || !!read.error; } catch { stillHere = true; }
    }
    const outcome = signOutOutcome(!!error, stillHere);
    if (outcome === 'retry') throw new Error('network');
    generation.current++; forgetOwnPasswordMemory(null); setOwnPasswordDone(null);
    setSignOutNotice(outcome === 'signedOutOffline' ? 'offline' : null);
    setState({ ...empty, status: 'ready' });
  };
  // The password rules (MIN_PASSWORD_LENGTH for every role, 72 UTF-8 bytes, no control characters) run before any
  // network call; GoTrue's weak_password reasons come back as PasswordChangeError problems ('short', 'pwned',
  // 'weak'), anything else as 'passwordPending'.
  const changeFirstPassword = async (password: string) => {
    await submitFirstPassword(getSupabaseClient, state.session?.user.id || '', password);
    await refresh();
  };
  // Staff (C4): the same rules, then change-own-password. The read-back has confirmed that the flag is false, so the flag
  // is cleared here at once (a failed reload cannot then send the person back to the forced step), and the page shows
  // the result at once: the reload of the profile is not awaited (Relief's P3 #6), so the menu never comes back while
  // the form still says "Saving…". `plan`: an earlier unconfirmed form to test first, or a read-back after a reload.
  // The result is also kept (ownPasswordDone) until a page shows it, in case the page was left while saving.
  const changeOwnPassword = async (current: string, password: string, plan: OwnPasswordPlan = {}) => {
    const userId = state.session?.user.id || ''; const forced = !!state.profile?.must_change_password;
    setPasswordSaving(forced ? 'forced' : 'voluntary');
    try {
      // Every sign-in with the new password runs on a throwaway client (Relief's 09:18 P1; see OwnPasswordClients).
      const result = await submitOwnPassword({ app: getSupabaseClient, probe: createProbeClient }, { id: userId, email: state.session?.user.email }, current, password, plan);
      setState(old => withStaffPasswordChanged(old, userId));
      setOwnPasswordDone({ ...result, userId, forced, at: Date.now() });
      void refresh().catch(() => {});
      return result;
    } finally { setPasswordSaving(false); }
  };
  const ownPasswordDoneSeen = useCallback((done: OwnPasswordDone) => { setOwnPasswordDone(old => old === done ? null : old); }, []);
  return <Context.Provider value={{ ...state, locale, refresh, signIn, signOut, signOutNotice, changeFirstPassword, changeOwnPassword, passwordSaving: passwordSaving !== false, passwordSavingForced: passwordSaving === 'forced', passwordChangeAvailable, ownPasswordDone, ownPasswordDoneSeen }}>{children}</Context.Provider>;
}
export function useAuth() { const value = useContext(Context); if (!value) throw new Error('AuthProvider required'); return value; }
/** The auth state when the view may run without the provider (a lesson player in the kit page or a test), else null. */
export function useOptionalAuth() { return useContext(Context); }
export function useAuthCopy() { return useAuth().locale === 'en' ? authEn : authTh; }

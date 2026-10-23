import { useEffect, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { themeColors } from './themeColors';

type Theme = { user: string; color: string | null | undefined; mode: string | null | undefined };
// The last light/dark this device showed each person, so a reload does not flash light while their account loads
// (Relief 09:48 P3: staff on a dark device saw a light flash). Only light/dark and the user id; no profile data.
const LAST = 'algorithmics.theme.last';
const lastDark = (user: string) => { try { const last = JSON.parse(localStorage.getItem(LAST) || 'null') as { user?: string; dark?: boolean } | null; return last?.user === user ? last.dark === true : null; } catch { return null; } };
const rememberDark = (user: string, dark: boolean) => { try { localStorage.setItem(LAST, JSON.stringify({ user, dark })); } catch { /* Optional on restricted devices. */ } };

export function ThemeSync() {
  const auth = useAuth();
  const user = auth.session?.user.id ?? null; const student = auth.student;
  // A load of the same signed-in person after an error clears the student until it ends (Try again, or a reload on focus
  // while the space could not load; a reload while it is open keeps the student): meanwhile, and after a failed try, the
  // page keeps that person's last theme instead of turning light (Relief's 2 Oct 22:29 P3 #3; 3 Oct 12:11, the comment).
  // Signing out, another person, or a person loaded without a student profile go back to the default.
  const [kept, setKept] = useState<Theme | null>(null);
  useEffect(() => {
    if (student && user) setKept({ user, color: student.theme_color, mode: student.theme_mode });
    else if (!user || auth.status === 'ready') setKept(null);
  }, [user, student, auth.status]);
  const theme = student ? { color: student.theme_color, mode: student.theme_mode } : kept && kept.user === user && auth.status !== 'ready' ? kept : null;
  const themeColor = theme?.color; const themeMode = theme?.mode;
  // Staff and parents (signed in, loaded, no student profile) have no saved theme: they follow the device's light or dark
  // (Relief 08:53 P3 via GPT 09:10: staff dark never came on). A student's own choice and the signed-out pages stay as before.
  const followDevice = !theme && !!user && auth.status === 'ready';
  // Still loading with nothing kept yet (a fresh page load): this device's last theme for the same person, if any.
  const loading = !theme && !!user && auth.status !== 'ready' ? user : null;
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = loading ? lastDark(loading) ?? false : themeMode === 'dark' || ((themeMode === 'system' || followDevice) && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      if (user && !loading && (theme || followDevice)) rememberDark(user, dark);
      const color = themeColor || '#663bc4';
      if (!/^#[0-9a-f]{6}$/i.test(color)) return;
      root.style.setProperty('--color-accent', color);
      // Keep reading and button contrast (AA) for any colour a child picks, pale or dark.
      const { primary, onPrimary, soft } = themeColors(color, dark);
      root.style.setProperty('--color-primary', primary);
      root.style.setProperty('--color-on-primary', onPrimary);
      root.style.setProperty('--color-primary-soft', soft);
    };
    apply(); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
  }, [themeColor, themeMode, followDevice, loading, user]);
  return null;
}

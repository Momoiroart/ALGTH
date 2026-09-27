import { useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { themeColors } from './themeColors';

export function ThemeSync() {
  const auth = useAuth();
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const dark = auth.student?.theme_mode === 'dark' || (auth.student?.theme_mode === 'system' && media.matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      const color = auth.student?.theme_color || '#663bc4';
      if (!/^#[0-9a-f]{6}$/i.test(color)) return;
      root.style.setProperty('--color-accent', color);
      // Keep reading and button contrast (AA) for any colour a child picks, pale or dark.
      const { primary, onPrimary, soft } = themeColors(color, dark);
      root.style.setProperty('--color-primary', primary);
      root.style.setProperty('--color-on-primary', onPrimary);
      root.style.setProperty('--color-primary-soft', soft);
    };
    apply(); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
  }, [auth.student?.theme_color, auth.student?.theme_mode]);
  return null;
}

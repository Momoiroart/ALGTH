import { useEffect } from 'react';
import { useAuth } from '../auth/AuthProvider';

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
      const rgb = [1,3,5].map(index => parseInt(color.slice(index,index+2),16)/255).map(value => value <= .04045 ? value/12.92 : ((value+.055)/1.055)**2.4);
      const luminance = rgb[0]*.2126 + rgb[1]*.7152 + rgb[2]*.0722;
      root.style.setProperty('--color-accent', color);
      // Keep reading and button contrast even when a child chooses a very pale color.
      root.style.setProperty('--color-primary', dark ? `color-mix(in srgb, ${color} 45%, white)` : luminance > .2 ? `color-mix(in srgb, ${color} 55%, #15213a)` : color);
      root.style.setProperty('--color-on-primary', dark ? '#15213a' : '#ffffff');
      root.style.setProperty('--color-primary-soft', `color-mix(in srgb, ${color} ${dark ? '22%' : '11%'}, var(--color-surface))`);
    };
    apply(); media.addEventListener('change', apply); return () => media.removeEventListener('change', apply);
  }, [auth.student?.theme_color, auth.student?.theme_mode]);
  return null;
}

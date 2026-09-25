import { useEffect, useRef, useState } from 'react';
import { Palette, Check, X, Rocket, Waves, Sun, Flower2 } from 'lucide-react';

export const themes = [
  { id: 'space', label: 'Space', description: 'For big ideas and little discoveries.', icon: Rocket, colors: ['#7d42ce', '#ddc9f6', '#fff4d8'] },
  { id: 'ocean', label: 'Ocean', description: 'Dive into something new.', icon: Waves, colors: ['#147494', '#c6e6e9', '#e4f5f2'] },
  { id: 'sunshine', label: 'Sunshine', description: 'A bright place to build and play.', icon: Sun, colors: ['#b46348', '#f4d4bd', '#fff3d4'] },
  { id: 'berry', label: 'Berry', description: 'A little pink. A lot of possibility.', icon: Flower2, colors: ['#a4848d', '#fec8d2', '#f3e7eb'] },
];

export default function ThemeChooser() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('momoiro.theme.v1'));
      return themes.some(t => t.id === saved) ? saved : 'space';
    } catch { return 'space'; }
  });
  const [open, setOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    document.documentElement.dataset.palette = theme;
    try { localStorage.setItem('momoiro.theme.v1', JSON.stringify(theme)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [theme]);
  useEffect(() => { open ? dialog.current?.showModal() : dialog.current?.close(); }, [open]);

  return <>
    <button className="theme-trigger" aria-label="Choose your theme" onClick={() => setOpen(true)}>
      <Palette size={20} aria-hidden="true" /><span>Theme</span>
    </button>
    <dialog ref={dialog} className="theme-dialog" aria-labelledby="theme-title" onCancel={() => setOpen(false)} onClose={() => setOpen(false)}>
      <div className="dialog-heading"><div><span className="eyebrow">A little more you</span><h2 id="theme-title">Make it your space</h2></div><button className="icon-button" aria-label="Close themes" onClick={() => setOpen(false)}><X size={22} aria-hidden="true" /></button></div>
      <p>Pick colors you love. You can change them anytime!</p>
      <div className="theme-options" aria-label="Color themes">
        {themes.map(({ id, label, description, icon: Symbol, colors }) => <button key={id} className={`theme-option ${theme === id ? 'chosen' : ''}`} aria-label={label} aria-pressed={theme === id} onClick={() => setTheme(id)}>
          <span className="theme-preview" style={{ background: colors[1], color: colors[0] }} aria-hidden="true"><Symbol size={32} /><span className="theme-swatches">{colors.map(color => <i key={color} style={{ background: color }} />)}</span></span>
          <span className="theme-option-title">{label}{theme === id && <Check size={18} aria-hidden="true" />}</span><small>{description}</small>
        </button>)}
      </div>
      <p className="theme-save-note" role="status">{storageError ? 'This theme works for this visit. Your browser could not save it.' : 'Your theme is saved. Your lessons and progress stay the same.'}</p>
      <button className="primary theme-done" onClick={() => setOpen(false)}>Let’s go!<Check size={18} aria-hidden="true" /></button>
    </dialog>
  </>;
}

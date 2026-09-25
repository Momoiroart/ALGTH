import { useEffect, useRef, useState } from 'react';
import { Palette, Check, X, Rocket, Waves, Sun, Flower2 } from 'lucide-react';

export const themes = [
  { id: 'space', label: 'Space', description: 'For big ideas and little discoveries.', icon: Rocket, colors: ['#7d42ce', '#ddc9f6', '#fff4d8'] },
  { id: 'ocean', label: 'Ocean', description: 'Dive into something new.', icon: Waves, colors: ['#147494', '#c6e6e9', '#e4f5f2'] },
  { id: 'sunshine', label: 'Sunshine', description: 'A bright place to build and play.', icon: Sun, colors: ['#b46348', '#f4d4bd', '#fff3d4'] },
  { id: 'berry', label: 'Berry', description: 'A little pink. A lot of possibility.', icon: Flower2, colors: ['#a4848d', '#fec8d2', '#f3e7eb'] },
];

const CUSTOM_KEY = 'momoiro.custom-theme.v1';
const DEFAULT_CUSTOM = { main: '#7d42ce', background: '#ddc9f6' };
const validColor = value => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
function readCustom() {
  try {
    const value = JSON.parse(localStorage.getItem(CUSTOM_KEY));
    if (validColor(value?.main) && validColor(value?.background)) return { main: value.main, background: value.background };
  } catch { /* Use the readable default when storage is unavailable. */ }
  return DEFAULT_CUSTOM;
}
const rgb = hex => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
const mix = (color, target, amount) => '#' + rgb(color).map((channel, i) => Math.round(channel + (rgb(target)[i] - channel) * amount).toString(16).padStart(2, '0')).join('');
const luminance = color => rgb(color).reduce((total, channel, i) => {
  const value = channel / 255;
  return total + (value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4) * [.2126, .7152, .0722][i];
}, 0);
const contrast = (a, b) => (Math.max(luminance(a), luminance(b)) + .05) / (Math.min(luminance(a), luminance(b)) + .05);
function readable(color, backgrounds) {
  let result = color;
  for (let step = 0; step <= 100; step++) {
    result = mix(color, '#000000', step / 100);
    if (backgrounds.every(background => contrast(result, background) >= 4.5)) break;
  }
  return result;
}
export function customThemeTokens(value) {
  const main = validColor(value?.main) ? value.main : DEFAULT_CUSTOM.main;
  const background = validColor(value?.background) ? value.background : DEFAULT_CUSTOM.background;
  const paper = mix(background, '#ffffff', .94), panel = mix(background, '#ffffff', .86);
  const blush = mix(main, '#ffffff', .9), mid = mix(main, '#ffffff', .78);
  const surfaces = ['#ffffff', paper, panel, blush, mid];
  const accent = readable(main, surfaces), ink = readable(mix(main, '#000000', .78), surfaces);
  const muted = readable(mix(main, '#555555', .75), surfaces);
  return {
    '--ink': ink, '--ink-deep': mix(ink, '#000000', .25), '--brand': accent, '--brand-light': mid,
    '--blush': blush, '--blush-mid': mid, '--wine': accent, '--muted': muted,
    '--accent': accent, '--paper': paper, '--surface': '#ffffff', '--panel-2': panel,
    '--line': mix(background, '#777777', .4), '--action-bg': accent, '--action-text': '#ffffff',
    '--focus': accent, '--shadow': mix(background, '#aaaaaa', .4),
    '--goal-bg': blush, '--goal-ink': ink, '--daily-bg': panel, '--daily-ink': ink,
    '--challenge-bg': panel, '--challenge-ink': ink, '--editor-bg': mix(main, '#000000', .85),
    '--art-halo': mid, '--art-line': mix(main, '#ffffff', .5), '--art-shadow': panel,
    '--art-screen': '#ffffff', '--art-ink': ink, '--art-cheek': mid,
    '--sun': panel, '--sun-ink': ink,
  };
}

export default function ThemeChooser() {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('momoiro.theme.v1'));
      return saved === 'custom' || themes.some(t => t.id === saved) ? saved : 'space';
    } catch { return 'space'; }
  });
  const [custom, setCustom] = useState(readCustom);
  const [draft, setDraft] = useState(readCustom);
  const [customOpen, setCustomOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.palette = theme;
    const tokens = customThemeTokens(custom);
    for (const [key, value] of Object.entries(tokens)) {
      if (theme === 'custom') root.style.setProperty(key, value);
      else root.style.removeProperty(key);
    }
    try { localStorage.setItem('momoiro.theme.v1', JSON.stringify(theme)); localStorage.setItem(CUSTOM_KEY, JSON.stringify(custom)); setStorageError(false); }
    catch { setStorageError(true); }
  }, [theme, custom]);
  useEffect(() => { open ? dialog.current?.showModal() : dialog.current?.close(); }, [open]);

  const draftTokens = customThemeTokens(draft);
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
      <section className="custom-theme-section" aria-label="Custom colors">
        <button className="custom-theme-toggle" aria-expanded={customOpen} aria-controls="custom-theme-editor" onClick={() => setCustomOpen(value => !value)}><Palette size={19} aria-hidden="true" />My colors{theme === 'custom' && <Check size={18} aria-label="Active theme" />}</button>
        <div id="custom-theme-editor" hidden={!customOpen}>
          <p>Mix your own colors. We soften backgrounds and adjust text to keep your words easy to read.</p>
          <div className="custom-theme-fields">
            <label>Main color<input type="color" value={draft.main} onChange={event => setDraft(value => ({ ...value, main: event.target.value }))} /><span>{draft.main.toUpperCase()}</span></label>
            <label>Background tint<input type="color" value={draft.background} onChange={event => setDraft(value => ({ ...value, background: event.target.value }))} /><span>{draft.background.toUpperCase()}</span></label>
          </div>
          <div className="custom-theme-preview" style={{ background: draftTokens['--paper'], color: draftTokens['--ink'], borderColor: draftTokens['--line'] }} aria-label="Custom theme preview">
            <span style={{ color: draftTokens['--accent'] }}><Rocket size={24} aria-hidden="true" />Your next discovery</span>
            <p style={{ color: draftTokens['--muted'] }}>A little color. A new idea. A place to learn.</p>
            <span className="custom-theme-example" style={{ background: draftTokens['--action-bg'], color: draftTokens['--action-text'] }}>Let's build!</span>
          </div>
          <div className="custom-theme-actions"><button className="primary" onClick={() => { setCustom({ ...draft }); setTheme('custom'); }}>Apply my colors</button><button onClick={() => setDraft({ ...DEFAULT_CUSTOM })}>Reset custom colors</button></div>
          <small>Reset changes the preview. Apply when you are ready, or choose any preset above.</small>
        </div>
      </section>
      <p className="theme-save-note" role="status">{storageError ? 'This theme works for this visit. Your browser could not save it.' : 'Your theme is saved. Your lessons and progress stay the same.'}</p>
      <button className="primary theme-done" onClick={() => setOpen(false)}>Let’s go!<Check size={18} aria-hidden="true" /></button>
    </dialog>
  </>;
}

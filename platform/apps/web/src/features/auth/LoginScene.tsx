import { useState } from 'react';
import { Moon, Play, RotateCcw, Sun } from 'lucide-react';
import { Avatar, type ExplorerAvatar } from '../student/Avatar';
import { useAuthCopy } from './AuthProvider';

// A small world to play with while signing in: tap the sun for night, tap an explorer to say hi,
// and run one line of code to make the bridge solid (a taste of the first Luau lesson).
// Purely playful: it stores nothing and never touches the sign-in form.
const explorers: { avatar: ExplorerAvatar; left: string }[] = [
  { avatar: { kind: 'human', hair: 'curly', face: 'happy', outfit: '#d78326' }, left: '8%' },
  { avatar: { kind: 'robot', metal: '#8fd0c5', antenna: 'single', screen: 'smile', outfit: '#7652c8' }, left: '30%' },
  { avatar: { kind: 'alien', tone: '#b89cf0', eyes: 'three', ears: 'feelers', outfit: '#147d92' }, left: '52%' },
];

export function LoginScene() {
  const t = useAuthCopy();
  const [night, setNight] = useState(false); const [solid, setSolid] = useState(false); const [waving, setWaving] = useState<number | null>(null);
  const wave = (index: number) => { setWaving(index); window.setTimeout(() => setWaving(current => (current === index ? null : current)), 1600); };
  return <div className="login-scene" data-night={night} data-solid={solid} role="group" aria-label={t.sceneLabel}>
    <svg className="login-scene-art" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="sky-top"/><stop offset="1" className="sky-bottom"/></linearGradient>
      </defs>
      <rect width="800" height="600" fill="url(#scene-sky)"/>
      <g className="login-scene-stars">{[[90, 70], [180, 140], [300, 60], [420, 120], [520, 50], [600, 170], [720, 230], [60, 230], [250, 210]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#fff"/>)}</g>
      <g className="login-scene-orbit"><ellipse cx="250" cy="150" rx="120" ry="32" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="2" strokeDasharray="6 8"/><circle className="login-scene-planet" cx="370" cy="150" r="14" fill="#f59ac1"/></g>
      <path d="M0 470Q180 380 360 450T800 430V600H0Z" fill="#9ad3a3"/>
      <path d="M0 520Q230 450 470 510T800 500V600H0Z" fill="#7cc38b"/>
      <g className="login-scene-islands">
        <path d="M430 395h110l-12 34h-86Z" fill="#8a6a4f"/><rect x="430" y="380" width="110" height="18" rx="8" fill="#9ad3a3"/>
        <path d="M640 395h110l-12 34h-86Z" fill="#8a6a4f"/><rect x="640" y="380" width="110" height="18" rx="8" fill="#9ad3a3"/>
        <rect className="login-scene-bridge" x="540" y="384" width="100" height="12" rx="4"/>
        <path d="M705 380V330" stroke="#6b7890" strokeWidth="4"/><path d="M707 332h26l-8 9 8 9h-26Z" fill="#ca506d"/>
      </g>
    </svg>
    <button type="button" className="login-scene-sun" onClick={() => setNight(value => !value)} aria-label={t.dayNight} aria-pressed={night}>{night ? <Moon size={40}/> : <Sun size={44}/>}</button>
    {explorers.map((explorer, index) => <button key={index} type="button" className="login-scene-explorer" style={{ left: explorer.left }} data-waving={waving === index} onClick={() => wave(index)} aria-label={t.waveTo[index]}>
      {waving === index && <span className="login-scene-bubble" role="status">{t.hello[index]}</span>}
      <Avatar value={explorer.avatar} decorative size={110}/>
    </button>)}
    <div className="login-scene-code">
      <code><span className="k">local</span> bridge = workspace.Bridge{'\n'}bridge.Transparency = <b>0</b></code>
      <button type="button" onClick={() => setSolid(value => !value)} aria-pressed={solid}>{solid ? <RotateCcw size={16}/> : <Play size={16}/>}{solid ? t.resetBridge : t.runBridge}</button>
    </div>
  </div>;
}

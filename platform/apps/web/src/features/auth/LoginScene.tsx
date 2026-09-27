import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Play, RotateCcw, Sun } from 'lucide-react';
import { Avatar, type ExplorerAvatar } from '../student/Avatar';
import { useAuthCopy } from './AuthProvider';

// The sign-in page's background: a small world the child can change with real-looking code.
// Each code line has its own Run button and changes the picture behind the form; the sun and the
// explorers can be tapped too. Purely playful: it stores nothing and never touches the form.
const explorers: ExplorerAvatar[] = [
  { kind: 'human', hair: 'curly', face: 'happy', outfit: '#d78326' },
  { kind: 'robot', metal: '#8fd0c5', antenna: 'single', screen: 'smile', outfit: '#7652c8' },
  { kind: 'alien', tone: '#b89cf0', eyes: 'three', ears: 'feelers', outfit: '#147d92' },
];
type Line = 'bridge' | 'night' | 'jump';
const lines: { id: Line; code: string }[] = [
  { id: 'bridge', code: 'bridge.Transparency = 0' },
  { id: 'night', code: 'Lighting.ClockTime = 20' },
  { id: 'jump', code: 'robot:Jump()' },
];

function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => { const media = window.matchMedia(query); const update = () => setReduce(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  return reduce;
}

export function LoginScene() {
  const t = useAuthCopy();
  const [night, setNight] = useState(false); const [solid, setSolid] = useState(false); const [waving, setWaving] = useState<number | null>(null);
  const [ran, setRan] = useState<Line[]>([]);
  const still = useReducedMotion();
  // The planet circles the sun once every 14 seconds. It is moved by script (not SMIL) so it follows the sun
  // box wherever the layout puts it; with reduced motion it stays still at the right of the orbit.
  const planet = useRef<SVGCircleElement>(null);
  useEffect(() => {
    const dot = planet.current; if (still || !dot) return;
    let frame = 0; const start = performance.now();
    const step = (now: number) => { const angle = ((now - start) / 14000) * Math.PI * 2; dot.setAttribute('cx', (112 * Math.cos(angle)).toFixed(1)); dot.setAttribute('cy', (62 * Math.sin(angle)).toFixed(1)); frame = requestAnimationFrame(step); };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [still]);
  const wave = (index: number) => { setWaving(index); window.setTimeout(() => setWaving(current => (current === index ? null : current)), 1600); };
  const run = (line: Line) => {
    if (line === 'bridge') setSolid(true);
    if (line === 'night') setNight(true);
    if (line === 'jump') wave(1);
    setRan(current => (current.includes(line) ? current : [...current, line]));
  };
  const reset = () => { setSolid(false); setNight(false); setWaving(null); setRan([]); };
  return <div className="login-scene" data-night={night} data-solid={solid} role="group" aria-label={t.sceneLabel}>
    <svg className="login-scene-sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="sky-top"/><stop offset="1" className="sky-bottom"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#scene-sky)"/>
      <g className="login-scene-stars">{[[120, 80], [260, 170], [420, 70], [560, 150], [700, 60], [860, 180], [980, 90], [1120, 160], [1260, 70], [1400, 140], [1520, 60], [340, 260], [780, 280]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#fff"/>)}</g>
      <path d="M0 700Q300 580 640 660T1300 630T1600 650V900H0Z" fill="#9ad3a3"/>
      <path d="M0 780Q380 690 820 760T1600 740V900H0Z" fill="#7cc38b"/>
    </svg>
    <svg className="login-scene-islands" viewBox="0 0 340 120" aria-hidden="true">
      <path d="M0 50h110l-12 34H12Z" fill="#8a6a4f"/><rect x="0" y="35" width="110" height="18" rx="8" fill="#9ad3a3"/>
      <path d="M230 50h110l-12 34h-86Z" fill="#8a6a4f"/><rect x="230" y="35" width="110" height="18" rx="8" fill="#9ad3a3"/>
      <rect className="login-scene-bridge" x="110" y="39" width="120" height="12" rx="4"/>
      <path d="M300 35V-5" stroke="#6b7890" strokeWidth="4"/><path d="M302 -3h26l-8 9 8 9h-26Z" fill="#ca506d"/>
    </svg>
    {/* The sun with its own orbit: a still dashed oval centred on the sun, and a planet moving along it
        (standing still for reduced motion). The orbit is decoration; the sun is the button. */}
    <div className="login-scene-sunbox">
      <svg className="login-scene-orbit-svg" viewBox="-120 -72 240 144" aria-hidden="true">
        <ellipse className="login-scene-orbit" cx="0" cy="0" rx="112" ry="62" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeDasharray="6 7"/>
        <circle ref={planet} className="login-scene-planet" r="9" fill="#f59ac1" cx="112" cy="0"/>
      </svg>
      <button type="button" className="login-scene-sun" onClick={() => setNight(value => !value)} aria-label={t.dayNight} aria-pressed={night}>{night ? <Moon size={40}/> : <Sun size={44}/>}</button>
    </div>
    <div className="login-scene-crew">{explorers.map((avatar, index) => <button key={index} type="button" className="login-scene-explorer" data-waving={waving === index} onClick={() => wave(index)} aria-label={t.waveTo[index]}>
      {waving === index && <span className="login-scene-bubble" role="status">{t.hello[index]}</span>}
      <Avatar value={avatar} decorative size={120}/>
    </button>)}</div>
    <div className="login-scene-code">
      <p className="login-scene-code-title">{t.tryCode}</p>
      {lines.map(line => <div key={line.id} className="login-scene-line" data-ran={ran.includes(line.id)}>
        <code>{line.code}</code>
        <button type="button" onClick={() => run(line.id)} aria-label={`${t.runBridge}: ${line.code}`}>{ran.includes(line.id) ? <Check size={16}/> : <Play size={16}/>}</button>
      </div>)}
      <button type="button" className="login-scene-reset" onClick={reset} disabled={!ran.length && !night && !solid}><RotateCcw size={16}/>{t.resetBridge}</button>
    </div>
  </div>;
}

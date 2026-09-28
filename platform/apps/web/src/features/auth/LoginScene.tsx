import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Check, Moon, Play, RotateCcw, Star, Sun } from 'lucide-react';
import { Avatar, type ExplorerAvatar } from '../student/Avatar';
import { useAuthCopy } from './AuthProvider';

// The sign-in page's background is a tiny rescue story the child can play with real-looking code:
// Beep the robot is stuck on the far island because the bridge is invisible. The three code lines
// are the mission (make the bridge solid → walk Beep home → star party). Lines can run in any order;
// running them out of order shows why order matters. Purely playful: stores nothing, never touches the form.
const friends: ExplorerAvatar[] = [
  { kind: 'human', hair: 'curly', face: 'happy', outfit: '#d78326' },
  { kind: 'alien', tone: '#b89cf0', eyes: 'three', ears: 'feelers', outfit: '#147d92' },
];
const beep: ExplorerAvatar = { kind: 'robot', metal: '#8fd0c5', antenna: 'single', screen: 'smile', outfit: '#7652c8' };
type Line = 'bridge' | 'walk' | 'night';
const lines: { id: Line; code: string }[] = [
  { id: 'bridge', code: 'bridge.Transparency = 0' },
  { id: 'walk', code: 'beep:MoveTo(home)' },
  { id: 'night', code: 'Lighting.ClockTime = 20' },
];

function useReducedMotion() {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => { const media = window.matchMedia(query); const update = () => setReduce(media.matches); media.addEventListener('change', update); return () => media.removeEventListener('change', update); }, []);
  return reduce;
}

export function LoginScene() {
  const t = useAuthCopy();
  const [night, setNight] = useState(false); const [solid, setSolid] = useState(false); const [home, setHome] = useState(false);
  const [blocked, setBlocked] = useState(false); const [waving, setWaving] = useState<number | null>(null);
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
  const done = (line: Line) => setRan(current => (current.includes(line) ? current : [...current, line]));
  const run = (line: Line) => {
    if (line === 'bridge') { setSolid(true); setBlocked(false); done(line); }
    if (line === 'night') { setNight(true); done(line); }
    if (line === 'walk') {
      // The lesson in the story: code runs against the world as it is right now.
      if (!solid) { setBlocked(true); return; }
      setHome(true); setBlocked(false); done(line);
    }
  };
  const reset = () => { setSolid(false); setNight(false); setHome(false); setBlocked(false); setWaving(null); setRan([]); };
  // The mission is the three code lines; the sun only changes the sky, so it can neither finish nor undo it.
  const complete = ran.length === lines.length;
  const next = lines.find(line => !ran.includes(line.id))?.id;
  const status = complete ? t.missionStatus.done : blocked ? t.missionStatus.blocked : home ? t.missionStatus.home
    : night ? t.missionStatus.lonelyNight : solid ? t.missionStatus.bridge : t.missionStatus.start;
  const beepSays = blocked ? t.beepSays.blocked : home ? (complete ? null : t.beepSays.home) : t.beepSays.stuck;

  return <div className="login-scene" data-night={night} data-solid={solid} data-home={home} data-complete={complete} role="group" aria-label={t.sceneLabel}>
    <svg className="login-scene-sky" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs><linearGradient id="scene-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="sky-top"/><stop offset="1" className="sky-bottom"/></linearGradient></defs>
      <rect width="1600" height="900" fill="url(#scene-sky)"/>
      <g className="login-scene-stars">{[[120, 80], [260, 170], [420, 70], [560, 150], [700, 60], [860, 180], [980, 90], [1120, 160], [1260, 70], [1400, 140], [1520, 60], [340, 260], [780, 280]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3.5" fill="#fff"/>)}</g>
      {/* Clouds drift slowly across the sky (still for reduced motion). */}
      <g className="login-scene-clouds" fill="#fff">
        <g className="login-scene-cloud" opacity=".85"><ellipse cx="260" cy="330" rx="70" ry="24"/><ellipse cx="300" cy="312" rx="46" ry="28"/><ellipse cx="226" cy="318" rx="34" ry="20"/></g>
        <g className="login-scene-cloud slow" opacity=".7"><ellipse cx="1000" cy="250" rx="80" ry="26"/><ellipse cx="1046" cy="230" rx="50" ry="30"/><ellipse cx="962" cy="236" rx="36" ry="22"/></g>
        <g className="login-scene-cloud" opacity=".6"><ellipse cx="640" cy="440" rx="60" ry="20"/><ellipse cx="674" cy="424" rx="38" ry="24"/></g>
      </g>
      <path d="M0 700Q300 580 640 660T1300 630T1600 650V900H0Z" fill="#9ad3a3"/>
      <path d="M0 780Q380 690 820 760T1600 740V900H0Z" fill="#7cc38b"/>
    </svg>
    {/* The sun with its own orbit: a still dashed oval centred on the sun, and a planet moving along it.
        The orbit is decoration; the sun is the button that switches day and night. */}
    <div className="login-scene-sunbox">
      <svg className="login-scene-orbit-svg" viewBox="-120 -72 240 144" aria-hidden="true">
        <ellipse className="login-scene-orbit" cx="0" cy="0" rx="112" ry="62" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeDasharray="6 7"/>
        <circle ref={planet} className="login-scene-planet" r="9" fill="#f59ac1" cx="112" cy="0"/>
      </svg>
      <button type="button" className="login-scene-sun" onClick={() => setNight(value => !value)} aria-label={t.dayNight} aria-pressed={night}>{night ? <Moon size={40}/> : <Sun size={44}/>}</button>
    </div>
    {/* Two islands: the friends wait on the near one (left); Beep is stuck on the far one (right, by the flag). */}
    <div className="login-scene-world">
      <svg className="login-scene-islands" viewBox="0 0 400 160" aria-hidden="true">
        <path d="M0 106h170l-16 44H14Z" fill="#8a6a4f"/><rect x="0" y="92" width="170" height="20" rx="9" fill="#9ad3a3"/>
        <path d="M260 106h140l-14 44h-112Z" fill="#8a6a4f"/><rect x="260" y="92" width="140" height="20" rx="9" fill="#9ad3a3"/>
        <rect className="login-scene-bridge" x="170" y="96" width="90" height="12" rx="4"/>
        <path d="M392 92V40" stroke="#6b7890" strokeWidth="4"/><path d="M390 42h-30l8 9-8 9h30Z" fill="#ca506d"/>
      </svg>
      {friends.map((avatar, index) => <button key={index} type="button" className={`login-scene-explorer friend-${index}`} data-waving={waving === index} onClick={() => wave(index)} aria-label={t.friendsLabel[index]}>
        {waving === index && <span className="login-scene-bubble" role="status">{t.hello[index === 0 ? 0 : 2]}</span>}
        <Avatar value={avatar} decorative bare size={140}/>
      </button>)}
      <button type="button" className="login-scene-explorer login-scene-beep" data-waving={waving === 2} onClick={() => wave(2)} aria-label={t.beepLabel}>
        {(waving === 2 || beepSays) && <span className="login-scene-bubble" data-kind={blocked ? 'alert' : undefined}>{waving === 2 ? t.hello[1] : beepSays}</span>}
        <Avatar value={beep} decorative bare size={140}/>
      </button>
    </div>
    <section className="login-scene-code" aria-labelledby="mission-title">
      <header className="login-scene-mission">
        <p id="mission-title" className="login-scene-code-title">{t.missionTitle}</p>
        <span className="login-scene-progress" role="img" aria-label={t.missionStep(ran.length)}>{lines.map(line => <Star key={line.id} size={16} aria-hidden="true" fill={ran.includes(line.id) ? 'currentColor' : 'none'}/>)}</span>
      </header>
      {lines.map((line, index) => <div key={line.id} className="login-scene-line" data-ran={ran.includes(line.id)} data-next={next === line.id && !still || undefined} data-blocked={line.id === 'walk' && blocked || undefined}>
        <span className="login-scene-why">{t.missionWhy[index]}</span>
        <code>{line.code}</code>
        <button type="button" onClick={() => run(line.id)} aria-label={`${t.runBridge}: ${line.code}`}>{ran.includes(line.id) ? <Check size={16}/> : line.id === 'walk' && blocked ? <AlertTriangle size={16}/> : <Play size={16}/>}<span aria-hidden="true">{t.runBridge}</span></button>
      </div>)}
      <p className="login-scene-status" role="status">{status}</p>
      <button type="button" className="login-scene-reset" onClick={reset} disabled={!ran.length && !night && !solid && !blocked}><RotateCcw size={16}/>{t.resetBridge}</button>
    </section>
  </div>;
}

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Circle, Expand, Heart, Pause, Play, RotateCcw, RotateCw, SkipBack, SkipForward, Square, Triangle, X } from 'lucide-react';

export const PLAYGROUND_DEMO = 'print_data("Let\'s go!")\nlight_on("front", "green", 60)\nmove("forward", 30, speed=20)\nturn(90, speed=20)\nmove("forward", 20, speed=20)\nlight_on("rear", "purple", 60)\nturn(-90, speed=20)\nmove("forward", 15, speed=20)\ndisplay("heart")\nplay_sound("happy")\nprint("My route is complete!")\n';

const WHEELS = ['FL', 'FR', 'RL', 'RR'];
const INITIAL = {
  screen: { text: '', pattern: null, size: 'S', fontColor: 'white', bgColor: 'black' },
  lights: Object.fromEntries(WHEELS.map(name => [name, { on: false, rgb: [255,255,255], luminance: 0 }])),
  pose: { x: 0, y: 0, heading: 0 }, cameraOn: false,
  motors: { mode: 'stopped', direction: null, speed: 0 },
};
const PATTERNS = { heart: Heart, tick: Check, cross: X, circle: Circle, square: Square, triangle: Triangle, up: ArrowUp, down: ArrowDown, left: ArrowLeft, right: ArrowRight, clockwise: RotateCw, 'anti-clockwise': RotateCcw };
const modulo = angle => ((angle % 360) + 360) % 360;
const number = value => (Math.abs(value) < .05 ? 0 : value).toFixed(1);

function useMediaQuery(queryString) {
  const [reduced, setReduced] = useState(() => window.matchMedia(queryString).matches);
  useEffect(() => {
    const query = window.matchMedia(queryString);
    const change = () => setReduced(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, [queryString]);
  return reduced;
}

function RobotDrawing({ state, inputs }) {
  const Pattern = PATTERNS[state.screen.pattern];
  return <g>
    {[-55,38].flatMap(x => [-42,22].map(y => <g key={`${x}-${y}`}>
      <rect x={x} y={y} width="17" height="34" rx="6" fill="#203248" />
      {[7,14,21,28].map(offset => <path key={offset} d={`M${x+3} ${y+offset}h11`} stroke="#718698" strokeWidth="2" />)}
    </g>))}
    <rect x="-42" y="-62" width="84" height="128" rx="25" fill="#dcecf0" stroke="#273e51" strokeWidth="3" />
    <rect x="-34" y="-45" width="68" height="96" rx="12" fill="#18594f" stroke="#74bea2" strokeWidth="2" />
    <g fill="none" stroke="#d5bb72" strokeWidth="1.5"><path d="M-29 8h11v16h9M29 8H18v16H9M-25 42v-8h16M25 42v-8H9M0 5v9" /><circle cy="9" r="2" /></g>
    <rect x="-13" y="15" width="26" height="21" rx="3" fill="#202e3b" stroke="#9cb3af" />
    <path d="M-9 21H9M-9 27H9" stroke="#8daca7" strokeWidth="2" />
    <rect x="-30" y="-36" width="60" height="40" rx="6" fill={state.screen.bgColor} stroke="#adc8ce" strokeWidth="2" />
    {Pattern ? <Pattern x={-14} y={-30} width={28} height={28} color={state.screen.fontColor} strokeWidth={2} /> : <text x="0" y="-12" textAnchor="middle" fill={state.screen.fontColor} fontSize="9" fontFamily="monospace">{(state.screen.text || state.screen.pattern || '').slice(0,10)}</text>}
    {[-15,15].map(x => <g key={x}><circle cx={x} cy="-60" r="10" fill="#b8cbd3" stroke="#385269" strokeWidth="2" /><circle cx={x} cy="-60" r="5" fill="#314b60" /><circle cx={x-1} cy="-62" r="2" fill="#8ba8b9" /></g>)}
    <circle cy="-46" r="4" fill={state.cameraOn ? '#5edbea' : '#243844'} stroke="#c3ece7" />
    <path d="M0 -83l-7 9h14Z" fill="var(--wine)" />
    {WHEELS.map((name,index) => {
      const lamp = state.lights[name], x = index%2 ? 36 : -36, y = index < 2 ? -46 : 49;
      return <g key={name}>{lamp.on && <circle cx={x} cy={y} r="9" fill={`rgb(${lamp.rgb.join(',')})`} opacity=".2" />}<circle cx={x} cy={y} r="4" fill={lamp.on ? `rgb(${lamp.rgb.join(',')})` : '#687c87'} fillOpacity={lamp.on ? .3 + .7 * lamp.luminance/100 : 1} stroke="#ffffff" strokeWidth="1.5" /></g>;
    })}
    {['A','B'].map((name,index) => <g key={name}><circle cx={index ? 25 : -25} cy="22" r="7" fill={inputs[`button${name}`] ? '#fae59c' : '#edf6f4'} /><text x={index ? 25 : -25} y="25" textAnchor="middle" fill="#193e3c" fontSize="9" fontWeight="bold">{name}</text></g>)}
    <rect x="-29" y="55" width="58" height="10" rx="4" fill="#243844" />
    {inputs.lineSensors.map((value,index) => <circle key={index} cx={-24+index*8} cy="60" r="2.5" fill={value ? '#141a23' : '#f4f5eb'} stroke="#a0b7bd" strokeWidth=".7" />)}
    <rect x="-7" y="41" width="14" height="8" rx="2" fill="#c3d2d8" /><path d="M-4 45h8" stroke="#283848" strokeWidth="2" />
  </g>;
}

function PracticeMat({ frames, step, pose, rotation, state, inputs }) {
  const gridId = useId();
  const geometry = useMemo(() => {
    const xs = frames.map(frame => frame.pose.x), ys = frames.map(frame => frame.pose.y);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const scale = Math.min(450/Math.max(80,maxX-minX), 190/Math.max(60,maxY-minY));
    const rawGrid = 50/scale, power = 10**Math.floor(Math.log10(rawGrid));
    const grid = [1,2,5,10].find(value => value*power >= rawGrid)*power;
    return { scale, grid, x: x => 320+(x-(maxX+minX)/2)*scale, y: y => 190-(y-(maxY+minY)/2)*scale };
  }, [frames]);
  const points = [...frames.slice(0,step+1).map(frame => `${geometry.x(frame.pose.x)},${geometry.y(frame.pose.y)}`),`${geometry.x(pose.x)},${geometry.y(pose.y)}`].join(' ');
  return <svg className="playground-scene playground-mat" viewBox="0 0 640 420" role="img" aria-label="Robot practice mat">
    <title>Practice mat: {number(pose.x)}, {number(pose.y)} centimeters, heading {number(modulo(rotation))} degrees</title>
    <defs><pattern id={gridId} width={geometry.grid*geometry.scale} height={geometry.grid*geometry.scale} patternUnits="userSpaceOnUse" x={geometry.x(0)} y={geometry.y(0)}><path d={`M ${geometry.grid*geometry.scale} 0 H 0 V ${geometry.grid*geometry.scale}`} fill="none" stroke="var(--line)" strokeWidth="1" /></pattern></defs>
    <rect width="640" height="420" rx="24" fill="var(--paper)" /><rect x="12" y="12" width="616" height="396" rx="18" fill={`url(#${gridId})`} />
    <polyline points={points} fill="none" stroke="var(--accent)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" opacity=".7" />
    <circle cx={geometry.x(0)} cy={geometry.y(0)} r="8" fill="var(--surface)" stroke="var(--wine)" strokeWidth="3" /><text x={geometry.x(0)} y={geometry.y(0)+26} textAnchor="middle" fill="var(--wine)" fontSize="17" fontWeight="bold">Start</text>
    <g transform={`translate(${geometry.x(pose.x)} ${geometry.y(pose.y)}) rotate(${rotation})`}><RobotDrawing state={state} inputs={inputs} /></g>
    <rect x="18" y="372" width="292" height="30" rx="15" fill="var(--surface)" /><text x="32" y="393" fill="var(--muted)" fontSize="17">{geometry.grid} cm / square · route fits the mat</text>
  </svg>;
}

function RobotBoard({ state, inputs }) {
  return <svg className="playground-scene playground-board" viewBox="0 0 440 300" role="img" aria-label="Robot board replay">
    <title>Learning sketch of the robot board, with screen, lights, motors, camera, buttons and seven line sensors</title>
    <rect width="440" height="300" rx="24" fill="var(--paper)" />
    <ellipse cx="220" cy="254" rx="94" ry="12" fill="var(--line)" opacity=".65" />
    <g transform="translate(220 150) scale(1.35)"><RobotDrawing state={state} inputs={inputs} /></g>
    <g fill="none" stroke="var(--muted)" strokeWidth="1.4"><path d="M80 42h48l40 47M80 112h56l44 12M107 190h52l46-7M82 258h41l24-48M300 45h-44l-30 42M348 178h-43l-49 1M306 266h-40l-43-34" /></g>
    <g fill="var(--ink)" fontSize="16" fontWeight="bold"><text x="25" y="38">Lights</text><text x="18" y="108">Screen</text><text x="12" y="186">Controller</text><text x="20" y="279">Motors</text><text x="304" y="49">Camera</text><text x="340" y="174">A / B</text><text x="301" y="287">7 sensors</text></g>
  </svg>;
}

function PlaygroundContent({ simulation, frames, position, rotations, playing, speed, reduced, view, setView, seek, toggle, setSpeed, inputs, onLoadDemo, busy }) {
  const id = useId(), count = frames.length-1, step = Math.min(count,Math.floor(position));
  const fraction = position-step, nextStep = Math.min(step+1,count), event = simulation?.events[Math.min(count-1, Math.ceil(position)-1)];
  const state = frames[step], next = frames[nextStep], nextEvent = simulation?.events[step];
  const progress = reduced ? 0 : fraction;
  const pose = nextEvent?.type === 'move' ? { x: state.pose.x+(next.pose.x-state.pose.x)*progress, y: state.pose.y+(next.pose.y-state.pose.y)*progress } : state.pose;
  const rotation = rotations[step]+(nextEvent?.type === 'turn' ? (rotations[nextStep]-rotations[step])*progress : 0);
  const heading = modulo(rotation);
  return <>
    <div className="playground-views" role="group" aria-label="Playground view"><button aria-pressed={view==='mat'} onClick={() => setView('mat')}>Play mat</button><button aria-pressed={view==='board'} onClick={() => setView('board')}>Robot board</button></div>
    {view==='mat' ? <PracticeMat frames={frames} step={step} pose={pose} rotation={rotation} state={state} inputs={inputs} /> : <RobotBoard state={state} inputs={inputs} />}
    <div className="playground-action"><span>{count ? `${playing ? 'Playing' : position>=count ? 'Replay complete' : 'Replay'} · action ${Math.ceil(position)} of ${count}` : 'Your robot is ready'}</span><p>{event?.message || (count ? 'Start here. Watch the run, or take one action at a time.' : busy ? 'Your code is running. The recorded actions will appear here.' : 'Run your code to see what your robot does, or load the moving demo below.')}</p></div>
    <div className="playground-controls"><button className="playground-play" onClick={toggle} disabled={!count}>{playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}{playing ? 'Pause replay' : 'Watch run'}</button><button onClick={() => seek(0)} disabled={!position}><RotateCcw size={16} aria-hidden="true" />Back to start</button><button onClick={() => seek(Math.max(0,Math.ceil(position)-1))} disabled={!position}><SkipBack size={16} aria-hidden="true" />Previous action</button><button onClick={() => seek(Math.min(count,Math.floor(position)+1))} disabled={position>=count}><SkipForward size={16} aria-hidden="true" />Next action</button></div>
    <div className="playground-timeline"><label htmlFor={`${id}-action`}>Replay action <b>{step} / {count}</b></label><input id={`${id}-action`} type="range" min="0" max={count} step="1" value={step} disabled={!count} aria-valuetext={`${step} of ${count} actions complete`} onChange={event => seek(Number(event.target.value))} /><label htmlFor={`${id}-speed`}>Playback speed</label><select id={`${id}-speed`} value={speed} onChange={event => setSpeed(Number(event.target.value))}><option value="0.5">Slow</option><option value="1">Normal</option><option value="2">Fast</option></select></div>
    <section className="playground-state" aria-label="Replay state"><h3>Replay state</h3><dl>
      <div><dt>Position</dt><dd>{number(pose.x)}, {number(pose.y)} cm</dd></div><div><dt>Heading</dt><dd>{number(heading)}°</dd></div>
      <div><dt>Screen</dt><dd>{state.screen.text || state.screen.pattern || 'Blank'}</dd></div><div><dt>Camera</dt><dd>{state.cameraOn ? 'On' : 'Off'}</dd></div>
      <div><dt>Lights</dt><dd>{WHEELS.map(name => `${name}: ${state.lights[name].on ? 'on' : 'off'}`).join(' · ')}</dd></div><div><dt>Motors</dt><dd>{state.motors.mode==='continuous' ? `Request: ${state.motors.direction} at ${state.motors.speed}` : 'Stopped'}</dd></div>
    </dl></section>
    <details className="playground-sensors"><summary>Sensor settings for this run</summary><p>Distance: {inputs.distanceMm===3001 ? 'out of range' : `${inputs.distanceMm} mm`}. Button A: {inputs.buttonA ? 'pressed' : 'released'}. Button B: {inputs.buttonB ? 'pressed' : 'released'}.</p><p>Line sensors 0–6: {inputs.lineSensors.join(', ')}. Camera color: {inputs.cameraColor || 'none'}.</p><p>These readings stay fixed. The mat does not detect obstacles or lines.</p></details>
    {!!simulation?.eventsDropped && <p className="playground-notice">Only the first {count} actions are shown. {simulation.eventsDropped} later actions were omitted. See Final result for the ending state.</p>}
    {simulation && !count && <p className="playground-notice">This run made no robot actions. Python print output appears in the console.</p>}
    <p className="playground-caption">A learning model of Buggy Ultra. Follow each action at your own pace. Continuous moves show the motor command; use move() to see a measured route. Replay timing differs from a real robot.{reduced ? ' Reduced motion is on: actions jump between recorded states.' : ''}</p>
    <button className="playground-demo" onClick={onLoadDemo} disabled={busy}>Load moving demo<ArrowRight size={17} aria-hidden="true" /></button><p className="playground-demo-help">Loads a short program into the editor. Choose Run code to try it.</p>
  </>;
}

export default function RobotPlayground({ simulation, inputs, onLoadDemo, busy = false, runStatus, workspaceVisible = true }) {
  const frames = useMemo(() => [INITIAL,...(simulation?.events || []).map(event => event.state)], [simulation]);
  const rotations = useMemo(() => {
    const values=[0];
    for (const event of simulation?.events || []) {
      const last=values.at(-1), requested=last+event.turnDegrees;
      // Follow the actual snapshot even if Python changed its own model state.
      values.push(Math.abs(modulo(requested)-event.state.pose.heading)<.0001 ? requested : last+modulo(event.state.pose.heading-modulo(last)+180)-180);
    }
    return values;
  }, [simulation]);
  const [playback, setPlayback] = useState({ source: simulation, position: 0, playing: false });
  const wideLayout = useMediaQuery('(min-width: 1200px)');
  const active = workspaceVisible || wideLayout;
  const sameSource = playback.source===simulation;
  const position = sameSource ? Math.min(playback.position,frames.length-1) : 0;
  const playing = sameSource && playback.playing && active;
  const [speed, setSpeed] = useState(1), [view, setView] = useState('mat'), [expanded, setExpanded] = useState(false);
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)'), dialog = useRef(null), enlargeButton = useRef(null);
  useEffect(() => { if (!active) { setPlayback(old => ({...old,playing:false})); setExpanded(false); } }, [active]);
  const seek = position => setPlayback({ source: simulation, position, playing: false });
  const toggle = () => setPlayback({ source: simulation, position: position>=frames.length-1 ? 0 : position, playing: !playing });
  useEffect(() => {
    if (!playing) return;
    let frame, previous=performance.now(), elapsed=0;
    const tick = now => {
      elapsed += Math.min(now-previous,250); previous=now;
      if (elapsed>=1000/30) {
        const advance=elapsed/(900/speed); elapsed=0;
        setPlayback(old => {
          if (old.source!==simulation || !old.playing) return old;
          const position=Math.min(frames.length-1,old.position+advance);
          return { ...old, position, playing: position<frames.length-1 };
        });
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const pauseWhenHidden = () => { if (document.hidden) setPlayback(old => ({...old,playing:false})); };
    document.addEventListener('visibilitychange',pauseWhenHidden);
    return () => { cancelAnimationFrame(frame); document.removeEventListener('visibilitychange',pauseWhenHidden); };
  }, [playing,simulation,frames.length,speed]);
  useEffect(() => { if (expanded) dialog.current?.showModal(); else dialog.current?.close(); }, [expanded]);
  const close = () => { setExpanded(false); setPlayback(old => ({...old,playing:false})); requestAnimationFrame(() => enlargeButton.current?.focus()); };
  const content = <PlaygroundContent {...{simulation,frames,position,rotations,playing,speed,reduced,view,setView,seek,toggle,setSpeed,inputs,busy}} onLoadDemo={() => { if (expanded) close(); onLoadDemo(); }} />;
  return <section className="robot-playground" aria-label="Robot playground">
    <header className="playground-heading"><div><span className="eyebrow">See your code move</span><h2>Robot playground</h2></div><button ref={enlargeButton} onClick={() => setExpanded(true)} aria-label="Enlarge playground"><Expand size={19} aria-hidden="true" /></button></header>
    {runStatus==='error' && simulation && <p className="playground-notice">Your program stopped with an error. Replay shows the actions recorded before it stopped.</p>}
    {!expanded && content}
    <dialog ref={dialog} className="playground-dialog" aria-label="Robot playground enlarged" onCancel={close} onClose={() => { if(expanded) close(); }}><header className="playground-heading"><div><span className="eyebrow">Room to explore</span><h2>Robot playground</h2></div><button aria-label="Close playground" onClick={close}><X size={22} aria-hidden="true" /></button></header>{expanded && content}</dialog>
  </section>;
}

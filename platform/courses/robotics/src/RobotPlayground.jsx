import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Expand, Pause, Play, RotateCcw, SkipBack, SkipForward, Volume2, VolumeX, X } from 'lucide-react';
import { RobotTop, RobotReplica } from './RobotReplica';
import { wheelReplay, WHEEL_NAMES } from './runtime/robot-playback';
import { createRobotAudio, SOUND_PRESETS } from './runtime/robot-audio';

export const PLAYGROUND_DEMO = 'print_data("Let\'s go!")\nlight_on("front", "green", 60)\nmove("forward", 30, speed=20)\nturn(90, speed=20)\nmove("forward", 20, speed=20)\nlight_on("rear", "purple", 60)\nturn(-90, speed=20)\nmove("forward", 15, speed=20)\ndisplay("heart")\nplay_sound("happy")\nprint("My route is complete!")\n';

const WHEELS = ['FL', 'FR', 'RL', 'RR'];
const INITIAL = {
  screen: { text: '', pattern: null, size: 'S', fontColor: 'white', bgColor: 'black' },
  lights: Object.fromEntries(WHEELS.map(name => [name, { on: false, rgb: [255,255,255], luminance: 0 }])),
  pose: { x: 0, y: 0, heading: 0 }, cameraOn: false,
  motors: { mode: 'stopped', direction: null, speed: 0 },
};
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

function PracticeMat({ frames, step, pose, rotation, state, inputs, wheels }) {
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
    <g transform={`translate(${geometry.x(pose.x)} ${geometry.y(pose.y)}) rotate(${rotation})`}><RobotTop state={state} inputs={inputs} wheels={wheels} /></g>
    <rect x="18" y="372" width="145" height="30" rx="15" fill="var(--surface)" /><text x="32" y="393" fill="var(--muted)" fontSize="17">{geometry.grid} cm / square</text>
  </svg>;
}

function PlaygroundContent({simulation,frames,position,rotations,playing,speed,reduced,view,setView,seek,toggle,setSpeed,inputs,busy,onLoadDemo,wheels,soundEnabled,toggleSound,previewSound,soundChoice,setSoundChoice,volume,setVolume,audioError,motorSource,simple,enlarge,inspectOpen,setInspectOpen,expanded,inspectButton}) {
  const id=useId(), count=frames.length-1, step=Math.min(count,Math.floor(position));
  const fraction=position-step, nextStep=Math.min(step+1,count), event=simulation?.events[Math.min(count-1,Math.ceil(position)-1)];
  const state=frames[step], next=frames[nextStep], nextEvent=simulation?.events[step];
  const progress=reduced ? 0 : fraction;
  const pose=nextEvent?.type==='move' ? {x:state.pose.x+(next.pose.x-state.pose.x)*progress,y:state.pose.y+(next.pose.y-state.pose.y)*progress} : state.pose;
  const rotation=rotations[step]+(nextEvent?.type==='turn' ? (rotations[nextStep]-rotations[step])*progress : 0);
  const moving=playing && wheels.signs.some(Boolean) && wheels.speed>0;
  const activeSound=playing ? nextEvent?.sound : event?.sound;
  const action=event?.motion ? `${event.motion.direction || 'Stop'}${event.motion.distanceCm!==null ? ` ${event.motion.distanceCm} cm` : event.motion.angleDegrees!==null ? ` ${Math.abs(event.motion.angleDegrees)} degrees` : ''}` : event?.sound ? `${event.sound} sound` : event?.message;
  const timeline = <div className="playground-timeline"><input type="range" min="0" max={count} step="1" value={step} disabled={!count} aria-label="Replay action" aria-valuetext={`${step} of ${count} actions complete`} onChange={event=>seek(Number(event.target.value))}/><select aria-label="Playback speed" value={speed} onChange={event=>setSpeed(Number(event.target.value))}><option value="0.5">0.5x</option><option value="1">1x</option><option value="2">2x</option></select></div>;
  const controls = <div className="playground-controls">
      <button className="playground-play" onClick={toggle} disabled={!count}>{playing ? <Pause size={17} aria-hidden="true"/> : <Play size={17} aria-hidden="true"/>}{playing?'Pause replay':'Watch run'}</button>
      <button onClick={()=>seek(0)} disabled={!position} aria-label="Back to start" title="Back to start"><RotateCcw size={17}/></button>
      <button onClick={()=>seek(Math.max(0,Math.ceil(position)-1))} disabled={!position} aria-label="Previous action" title="Previous action"><SkipBack size={17}/></button>
      <button onClick={()=>seek(Math.min(count,Math.floor(position)+1))} disabled={position>=count} aria-label="Next action" title="Next action"><SkipForward size={17}/></button>
      <button role="switch" aria-checked={soundEnabled} aria-label="Sound previews" onClick={toggleSound} title={soundEnabled?'Mute sound previews':'Enable sound previews'}>{soundEnabled?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
    </div>;
  return <>
    <div className="playground-toolbar">{simple && <select className="simple-robot-view" aria-label="Robot view" value={view} onChange={event=>setView(event.target.value)}><option value="board">Robot board</option><option value="mat">Movement track</option></select>}<div className="playground-views" role="group" aria-label="Playground view"><button aria-pressed={view==='mat'} onClick={()=>setView('mat')}>Play mat</button><button aria-pressed={view==='board'} onClick={()=>setView('board')}>Robot board</button></div>{(!simple || expanded) && enlarge}{simple && controls}</div>
    <div className="playground-stage">
      {view==='mat' ? <PracticeMat {...{frames,step,pose,rotation,state,inputs,wheels}}/> : <RobotReplica {...{state,inputs,wheels}}/>}
      <div className="playground-position" aria-label="Current robot position">{number(pose.x)}, {number(pose.y)} cm <span>{number(modulo(rotation))}&deg;</span></div>
      <details className="playground-inspect" open={inspectOpen} hidden={!inspectOpen}><summary onClick={event => { event.preventDefault(); setInspectOpen(false); }}>Close robot details</summary>
        {simple && <div className="playground-advanced-tools"><div className="playground-step-controls"><button onClick={()=>seek(0)} disabled={!position} aria-label="Back to start" title="Back to start"><RotateCcw size={17}/></button><button onClick={()=>seek(Math.max(0,Math.ceil(position)-1))} disabled={!position} aria-label="Previous action" title="Previous action"><SkipBack size={17}/></button><button onClick={()=>seek(Math.min(count,Math.floor(position)+1))} disabled={position>=count} aria-label="Next action" title="Next action"><SkipForward size={17}/></button>{!expanded && enlarge}<button onClick={onLoadDemo} disabled={busy}>Load moving demo</button></div>{timeline}</div>}
        <section className="playground-state" aria-label="Replay state"><h3>Replay state</h3><dl>
          <div><dt>Position</dt><dd>{number(pose.x)}, {number(pose.y)} cm</dd></div><div><dt>Heading</dt><dd>{number(modulo(rotation))}&deg;</dd></div>
          <div><dt>Screen</dt><dd>{state.screen.text||state.screen.pattern||'Blank'}</dd></div><div><dt>Camera</dt><dd>{state.cameraOn?'On':'Off'}</dd></div>
          <div><dt>Lights</dt><dd>{WHEELS.map(name=>`${name}: ${state.lights[name].on?'on':'off'}`).join(' · ')}</dd></div><div><dt>Motors</dt><dd>{state.motors.mode==='continuous'?`Request: ${state.motors.direction} at ${state.motors.speed}`:'Stopped'}</dd></div>
        </dl></section>
        <div className="playground-sound-picker"><label htmlFor={`${id}-sound`}>Try a sound</label><div><select id={`${id}-sound`} value={soundChoice} onChange={event=>setSoundChoice(event.target.value)}>{Object.keys(SOUND_PRESETS).map(name=><option key={name}>{name}</option>)}</select><button onClick={()=>previewSound(soundChoice)} disabled={busy} aria-label="Preview selected sound"><Volume2 size={17}/>Hear</button></div><label htmlFor={`${id}-volume`}>Volume</label><input id={`${id}-volume`} type="range" min="0" max="100" value={volume} onChange={event=>setVolume(Number(event.target.value))}/><small>Motor: a real electric-motor recording, not an AlphaPi recording. Named sound effects are synthesized.</small></div>
        <details className="playground-sensors"><summary>Sensor settings for this run</summary><p>Distance: {inputs.distanceMm===3001?'out of range':`${inputs.distanceMm} mm`}. A: {inputs.buttonA?'pressed':'released'}. B: {inputs.buttonB?'pressed':'released'}.</p><p>Line sensors: {inputs.lineSensors.join(', ')}. Camera: {inputs.cameraColor||'none'}.</p></details>
        <p className="playground-caption">Visual model of Buggy Ultra. Wheel rotation and motor hum illustrate commands, not measured hardware speed. Sensor readings stay fixed; no collisions are modeled. Continuous commands turn wheels without inventing a distance.{reduced?' Reduced motion: replay jumps between actions.':''}</p>
        {simulation&&!count&&<p className="playground-caption">No robot actions in this run. Check the Python output.</p>}
      </details>
    </div>
    <div className="playground-action"><span>{count ? `${Math.ceil(position)} / ${count}` : 'Ready'}</span><p title={action || ''}>{action || (busy ? 'Running your code...' : count ? 'Watch or step through your run.' : onLoadDemo ? 'Run code, or try the moving demo.' : 'Run code to see the robot move.')}</p></div>
    <div className="playground-wheel-strip" role="group" aria-label="Wheel activity" data-moving={moving}>
      <b>{!playing && state.motors.mode==='continuous' ? 'Motion requested' : moving ? 'Wheels turning' : playing ? 'Wheels stopped' : position>0 && position<count ? 'Replay paused' : 'Wheels stopped'}</b>
      {WHEEL_NAMES.map((name,i)=><span key={name} aria-label={`${name} wheel ${moving && wheels.signs[i] ? wheels.signs[i]>0?'forward':'reverse':'stopped'}`}><small>{name}</small><i>{moving && wheels.signs[i] ? wheels.signs[i]>0?'\u2191':'\u2193':'\u2014'}</i></span>)}
      <span className="playground-sound-now" title="Synthesized sound preview">{activeSound ? `${activeSound}${soundEnabled?'':' (muted)'}` : soundEnabled ? 'Preview audio' : 'Muted'}</span>
    </div>
    {!simple && controls}
    {!simple && timeline}
    {audioError && <p className="playground-notice" role="status">Sound unavailable. Try enabling it again.</p>}
    {!!simulation?.eventsDropped && <p className="playground-notice">First {count} actions shown; {simulation.eventsDropped} omitted. See Final result.</p>}
    <p className="playground-audio-note">{motorSource === 'recording' ? 'Recorded motor / preview sounds' : motorSource === 'synthetic' ? 'Motor recording unavailable / synthetic fallback' : 'Sound off / tap the speaker to listen'}</p>
    <div className="playground-bottom">
      <button ref={inspectButton} className="playground-inspect-trigger" aria-expanded={inspectOpen} onClick={() => setInspectOpen(value => !value)}>Inspect robot</button>
      {onLoadDemo && <button className="playground-demo" onClick={onLoadDemo} disabled={busy}>Load moving demo</button>}
    </div>
  </>;
}

export default function RobotPlayground({simulation,inputs,onLoadDemo,busy=false,runStatus,workspaceVisible=true,resetKey,defaultView='mat',autoPlay=false,simple=false}) {
  const events=simulation?.events||[];
  const frames=useMemo(()=>[INITIAL,...(simulation?.events||[]).map(event=>event.state)],[simulation]);
  const rotations=useMemo(()=>{
    const values=[0];
    for(const event of simulation?.events||[]) {
      const last=values.at(-1),requested=last+event.turnDegrees;
      values.push(Math.abs(modulo(requested)-event.state.pose.heading)<.0001?requested:last+modulo(event.state.pose.heading-modulo(last)+180)-180);
    }
    return values;
  },[simulation]);
  const [playback,setPlayback]=useState({source:simulation,position:0,playing:false});
  const wideLayout=useMediaQuery('(min-width: 1200px)'),active=workspaceVisible||wideLayout;
  const sameSource=playback.source===simulation,position=sameSource?Math.min(playback.position,frames.length-1):0;
  const playing=sameSource&&playback.playing&&active;
  useEffect(() => {
    if (autoPlay && simulation?.events?.length && runStatus === 'success') {
      setPlayback({ source: simulation, position: 0, playing: true });
    }
  }, [simulation, autoPlay, runStatus]);
  const [inspectOpen,setInspectOpen]=useState(false);
  const [speed,setSpeed]=useState(1),[view,setView]=useState(defaultView),[expanded,setExpanded]=useState(false);
  const [soundEnabled,setSoundEnabled]=useState(false),[soundChoice,setSoundChoice]=useState('happy'),[volume,setVolume]=useState(25),[audioError,setAudioError]=useState(false);
  const [manualSound,setManualSound]=useState(null);
  const [motorSource,setMotorSource]=useState('pending');
  const volumeRef=useRef(volume);volumeRef.current=volume;
  const reduced=useMediaQuery('(prefers-reduced-motion: reduce)'),dialog=useRef(null),enlargeButton=useRef(null),inspectButton=useRef(null),audio=useRef(null),audioRequest=useRef(0);
  const wheels=wheelReplay(events,position,reduced);
  const stopAudio=()=>{audioRequest.current++;audio.current?.stop();setManualSound(null);};
  const unlockAudio=()=>{
    audio.current ||= createRobotAudio();
    const ticket=audioRequest.current;
    return audio.current.unlock().then(()=>{if(ticket===audioRequest.current){audio.current?.volume(volumeRef.current/100);setMotorSource(audio.current.motorSource());setAudioError(false);}}).catch(()=>{if(ticket===audioRequest.current)setAudioError(true);throw new Error('Audio unavailable');});
  };
  const seek=position=>{stopAudio();setPlayback({source:simulation,position,playing:false});};
  const toggle=()=>{
    stopAudio();
    if(!playing&&soundEnabled) unlockAudio().catch(()=>{});
    setPlayback({source:simulation,position:position>=frames.length-1?0:position,playing:!playing});
  };
  const toggleSound=()=>{
    stopAudio();
    if(soundEnabled){setSoundEnabled(false);}
    else {const ticket=audioRequest.current;unlockAudio().then(()=>{if(ticket===audioRequest.current)setSoundEnabled(true);}).catch(()=>{});}
  };
  const previewSound=name=>{
    stopAudio();setPlayback(old=>({...old,playing:false}));setSoundEnabled(true);
    const ticket=audioRequest.current;
    unlockAudio().then(()=>{if(ticket===audioRequest.current)setManualSound({name,ticket});}).catch(()=>{});
  };
  useEffect(()=>{audio.current?.volume(volume/100);},[volume]);
  useEffect(()=>{if(!active){stopAudio();setPlayback(old=>({...old,playing:false}));setExpanded(false);}},[active]);
  useEffect(()=>{stopAudio();},[simulation,resetKey,inputs,busy]);
  useEffect(()=>()=>{audioRequest.current++;audio.current?.dispose();audio.current=null;},[]);
  const audioStep=Math.floor(position),sound=events[audioStep]?.sound;
  useEffect(()=>{
    audio.current?.stop();
    if(!soundEnabled||!active)return;
    if(!playing&&manualSound?.ticket===audioRequest.current)audio.current?.play(manualSound.name).catch(()=>setAudioError(true));
    else if(playing&&sound)audio.current?.play(sound).catch(()=>setAudioError(true));
    audio.current?.motor(playing&&wheels.signs.some(Boolean)?wheels.speed:0);
    return()=>audio.current?.stop();
  },[playing,soundEnabled,audioStep,sound,simulation,manualSound,active,wheels.speed,wheels.direction]);
  useEffect(()=>{
    if(!playing)return;
    let frame,previous=performance.now(),elapsed=0;
    const tick=now=>{
      elapsed+=Math.min(now-previous,250);previous=now;
      if(elapsed>=1000/30){const advance=elapsed/(900/speed);elapsed=0;setPlayback(old=>{
        if(old.source!==simulation||!old.playing)return old;
        const position=Math.min(frames.length-1,old.position+advance);
        return {...old,position,playing:position<frames.length-1};
      });}
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(frame);
  },[playing,simulation,frames.length,speed]);
  useEffect(()=>{const hidden=()=>{if(document.hidden){stopAudio();setPlayback(old=>({...old,playing:false}));}};document.addEventListener('visibilitychange',hidden);return()=>document.removeEventListener('visibilitychange',hidden);},[]);
  useEffect(()=>{if(expanded)dialog.current?.showModal();else dialog.current?.close();},[expanded]);
  const close=()=>{stopAudio();setExpanded(false);setPlayback(old=>({...old,playing:false}));requestAnimationFrame(()=>{ const target=enlargeButton.current; (target?.getClientRects().length ? target : inspectButton.current)?.focus(); });};
  const content=enlarge=><PlaygroundContent {...{simulation,frames,position,rotations,playing,speed,reduced,view,setView,seek,toggle,setSpeed,inputs,busy,wheels,soundEnabled,toggleSound,previewSound,soundChoice,setSoundChoice,volume,setVolume,audioError,motorSource,simple,enlarge,inspectOpen,setInspectOpen,expanded,inspectButton}} onLoadDemo={()=>{stopAudio();if(expanded)close();onLoadDemo();}}/>;
  return <section className="robot-playground" aria-label="Robot playground">
    <h2 className="visually-hidden">Robot playground</h2>
    {runStatus==='error'&&simulation&&<p className="playground-notice">Program stopped. Replay shows actions before the error.</p>}
    {!expanded&&content(<button ref={enlargeButton} onClick={()=>setExpanded(true)} aria-label="Enlarge playground" title="Enlarge playground"><Expand size={18}/></button>)}
    <dialog ref={dialog} className="playground-dialog" aria-label="Robot playground enlarged" onCancel={close} onClose={()=>{if(expanded)close();}}>{expanded&&content(<button aria-label="Close playground" onClick={close}><X size={20}/></button>)}</dialog>
  </section>;
}

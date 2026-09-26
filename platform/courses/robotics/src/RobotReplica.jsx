import { useId } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Circle, Heart, RotateCcw, RotateCw, Square, Triangle, X } from 'lucide-react';
import { WHEEL_NAMES } from './runtime/robot-playback';

const PICTURES={heart:Heart,tick:Check,cross:X,circle:Circle,square:Square,triangle:Triangle,up:ArrowUp,down:ArrowDown,left:ArrowLeft,right:ArrowRight,clockwise:RotateCw,'anti-clockwise':RotateCcw};
function Screen({screen,x,y,width,height}) {
  const Picture=PICTURES[screen.pattern];
  return <g><rect {...{x,y,width,height}} rx="3" fill={screen.bgColor}/>{Picture ? <Picture x={x+width*.25} y={y+height*.15} width={width*.5} height={height*.7} color={screen.fontColor} strokeWidth={2}/> : <text x={x+width/2} y={y+height*.58} textAnchor="middle" fill={screen.fontColor} fontSize={width*.115} fontFamily="monospace">{(screen.text||screen.pattern||'').slice(0,10)}</text>}</g>;
}
function lampColor(lamp) { return lamp.on ? `rgb(${lamp.rgb.join(',')})` : '#617079'; }

// Original vector reconstruction from the vendor's Ultra product reference.
// It shows visible assemblies; it is not a measured CAD/wiring model.
export function RobotTop({state,inputs,wheels}) {
  const id=useId();
  return <g className="robot-top-model">
    <defs>{WHEEL_NAMES.map((name,i)=><clipPath key={name} id={`${id}-${name}`}><rect x={i%2 ? 36 : -61} y={i<2 ? -47 : 20} width="25" height="42" rx="8"/></clipPath>)}</defs>
    {WHEEL_NAMES.map((name,i)=>{
      const x=i%2 ? 36 : -61,y=i<2 ? -47 : 20,offset=((wheels.phases[i]%360)+360)%360/360*24;
      return <g key={name} data-wheel={name} data-phase={wheels.phases[i].toFixed(2)} data-direction={wheels.signs[i]}>
        <rect x={x-2} y={y-2} width="29" height="46" rx="10" fill="#20272d" stroke="#10171c" strokeWidth="2"/>
        <g clipPath={`url(#${id}-${name})`}>{[-24,-12,0,12,24,36,48,60].map(n=><path key={n} d={`M${x-4} ${y+n+offset}l33 ${i===0||i===3 ? 14 : -14}`} stroke="#6a7378" strokeWidth="7" strokeLinecap="round"/>)}</g>
        <path d={`M${x+12} ${y+6}v30`} stroke="#181f24" strokeWidth="2"/>
      </g>;
    })}
    <path d="M-40 -52H40V56Q40 66 29 66H-29Q-40 66-40 56Z" fill="#2c333a" stroke="#101821" strokeWidth="2"/>
    <path d="M-38 -51H38V-16H-38Z" fill="#d8dde0" stroke="#7c898e"/>
    {[-17,17].map(x=><g key={x}><circle cx={x} cy="-53" r="10" fill="#e5e9ec" stroke="#829198" strokeWidth="2"/><circle cx={x} cy="-53" r="6" fill="#293e48"/><path d={`M${x-4} -53h8`} stroke="#8fa7b0"/></g>)}
    <path d="M-32 10L-24-1H27L35 11V55H-32Z" fill="#abb7bf" stroke="#75858f"/>
    <path d="M-21 7H24V48H-21Z" fill="#374949"/><path d="M-16 18H20M-16 36H20" stroke="#d1b474" strokeWidth="2"/>
    <rect x="-12" y="21" width="23" height="12" rx="2" fill="#141e28"/>
    <rect x="-28" y="39" width="57" height="17" rx="3" fill="#c3cbd1"/>
    {[-18,-6,6,18].map(x=><path key={x} d={`M${x} 43v8`} stroke="#586a75" strokeWidth="3"/>)}
    {[-22,18].map(x=><g key={x}><rect x={x} y="3" width="8" height="33" rx="3" fill="#f07827"/>{[8,17,26].map(y=><circle key={y} cx={x+4} cy={y} r="2.2" fill="#9f401b"/>)}</g>)}
    <path d="M-29 -34H29V-17H-29Z" fill="#ec742a"/>
    <rect x="-31" y="-47" width="62" height="32" rx="5" fill="#bdc8ce" stroke="#596b75" strokeWidth="2"/>
    <Screen screen={state.screen} x={-25} y={-39} width={50} height={20}/>
    <circle cy="-44" r="2" fill={state.cameraOn?'#39ccdf':'#263945'}/>
    {WHEEL_NAMES.map((name,i)=><circle key={name} cx={i%2 ? 32 : -32} cy={i<2?-8:56} r="3.5" fill={lampColor(state.lights[name])} stroke="#f4f6f7"/>)}
    {['A','B'].map((name,i)=><circle key={name} cx={i?13:-13} cy="61" r="3" fill={inputs[`button${name}`]?'#ffd470':'#e2e9ee'}/>)}
    <path d="M0 -78l-6 8H6Z" fill="var(--wine)"/>
  </g>;
}

function MecanumWheel({x,y,phase,name,direction,far=false}) {
  return <g transform={`translate(${x} ${y}) matrix(1 .12 -.18 .91 0 0)`} data-wheel={name} data-phase={phase.toFixed(2)} data-direction={direction}>
    <ellipse cx="-5" cy="-4" rx="34" ry="37" fill="#131a20"/>
    <g transform={`rotate(${phase})`}>
      <circle r="33" fill="#343d43" stroke="#101b23" strokeWidth="3"/>
      {Array.from({length:8},(_,i)=><g key={i} transform={`rotate(${i*45})`}><rect x="-10" y="-35" width="20" height="15" rx="7" transform="rotate(-28 0 -28)" fill={far?'#414c52':'#535f65'} stroke="#243038" strokeWidth="2"/><path d="M0-21V-8" stroke="#202e36" strokeWidth="4"/></g>)}
      <circle r="16" fill="#202e38" stroke="#74828b" strokeWidth="2"/>
      {[0,60,120,180,240,300].map(a=><path key={a} transform={`rotate(${a})`} d="M0 -13V-5" stroke="#83939b" strokeWidth="2"/>)}
      <circle r="5" fill="#172631"/>
    </g>
  </g>;
}

export function RobotReplica({state,inputs,wheels}) {
  const id=useId();
  return <svg className="playground-scene playground-board" viewBox="0 -15 460 350" role="img" aria-label="Robot board replay">
    <title>Buggy Ultra replica: upright screen and camera, silver chassis, orange beams, and four animated Mecanum wheels</title>
    <defs><linearGradient id={`${id}-silver`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#f3f6f8"/><stop offset=".48" stopColor="#bdc9d2"/><stop offset="1" stopColor="#718494"/></linearGradient><linearGradient id={`${id}-side`}><stop stopColor="#637583"/><stop offset="1" stopColor="#b9c8d2"/></linearGradient></defs>
    <rect y="-15" width="460" height="350" rx="18" fill="var(--paper)"/>
    <ellipse cx="253" cy="289" rx="178" ry="23" fill="var(--line)" opacity=".6"/>
    <MecanumWheel x={100} y={212} phase={-wheels.phases[0]} name="FL" direction={wheels.signs[0]} far/>
    <MecanumWheel x={263} y={164} phase={-wheels.phases[2]} name="RL" direction={wheels.signs[2]} far/>
    <path d="M97 215L221 268 402 204 279 153Z" fill={`url(#${id}-silver)`} stroke="#647786" strokeWidth="2"/>
    <path d="M97 215V253L221 307V268Z" fill="#c7d2d9" stroke="#788b97" strokeWidth="2"/>
    <path d="M221 268L402 204V249L221 307Z" fill="#273842" stroke="#101e28" strokeWidth="2"/>
    {Array.from({length:5},(_,i)=><circle key={i} cx={281+i*18} cy={254-i*6.4} r="4" fill="#0e202b" stroke="#465966"/>)}
    <path d="M247 202L328 174 383 198 303 227Z" fill="#233e40" stroke="#bed0d0"/>
    {[0,1].map(i=><g key={i}><path d={`M${257+i*71} ${207-i*23}v35`} stroke="#b8986c" strokeWidth="7"/><rect x={270+i*53} y={192-i*17} width="19" height="10" rx="2" fill="#101f29" stroke="#afc1ca"/></g>)}
    <path d="M225 198L246 147 335 116 393 145 370 194 309 214 308 186 274 197 273 228Z" fill={`url(#${id}-silver)`} stroke="#5c7080" strokeWidth="2"/>
    <path d="M246 147L332 166 393 145 335 116Z" fill="#dce4e9" stroke="#8fa0ac"/>
    {[0,1,2,3].map(i=><path key={i} d={`M${320+i*12} ${132+i*3}l-13 7`} stroke="#445b6c" strokeWidth="3"/>)}
    {[[266,132],[299,122],[122,207],[154,195]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) skewY(20)`}><rect width="59" height="12" y="-10" rx="3" fill="#ed742b" stroke="#ad421c"/>{[7,18,29,40,51].map(n=><ellipse key={n} cx={n} cy="-7" rx="3.5" ry="2" fill="#9c3c1d"/>)}</g>)}
    <path d="M131 128V210M206 157V242" stroke="#374d5e" strokeWidth="13"/>
    <path d="M131 128V210M206 157V242" stroke="#8b9eaa" strokeWidth="3"/>
    <g transform="matrix(1 .39 0 1 116 -9)">
      <rect width="108" height="142" rx="9" x="4" y="0" fill="#536b7b"/>
      <rect width="105" height="142" rx="8" fill={`url(#${id}-silver)`} stroke="#8196a4" strokeWidth="2"/>
      <circle cx="52" cy="17" r="6" fill="#172c3a" stroke="#6f8999" strokeWidth="2"/>
      <circle cx="53" cy="16" r="2" fill={state.cameraOn?'#58dae9':'#526d80'}/>
      <circle cx="68" cy="17" r="1.5" fill="#293e4b"/>
      <Screen screen={state.screen} x={12} y={33} width={80} height={88}/>
      <path d="M18 130H84" stroke="#8095a4"/>
    </g>
    {[[137,243],[168,257]].map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) skewY(23)`}><ellipse rx="13" ry="15" fill="#e9eff2" stroke="#8299a9" strokeWidth="2"/><ellipse rx="8" ry="10" fill="#425b6c"/><path d="M-5-4H5M-5 0H5M-5 4H5" stroke="#a7bdc9" strokeWidth="1.5"/></g>)}
    <MecanumWheel x={236} y={274} phase={wheels.phases[1]} name="FR" direction={wheels.signs[1]}/>
    <MecanumWheel x={389} y={222} phase={wheels.phases[3]} name="RR" direction={wheels.signs[3]}/>
    {[[106,223],[214,268],[282,157],[398,210]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r="4" fill={lampColor(state.lights[WHEEL_NAMES[i]])} stroke="#e8f1f5"/>)}
    <text x="18" y="24" fill="var(--wine)" fontWeight="900" fontSize="13">BUGGY ULTRA</text>
    <g transform="translate(19 45)"><text fill="var(--muted)" fontSize="11">A / B</text>{['A','B'].map((name,i)=><circle key={name} cx={7+i*20} cy="15" r="6" fill={inputs[`button${name}`]?'var(--accent)':'var(--surface)'} stroke="var(--muted)"/>)}</g>
    <g transform="translate(20 309)"><text fill="var(--muted)" fontSize="11">Line sensors</text>{inputs.lineSensors.map((v,i)=><circle key={i} cx={83+i*12} cy="-4" r="4" fill={v?'#243544':'#fff'} stroke="#8495a2"/>)}</g>
  </svg>;
}

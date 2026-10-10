import { useId, type ReactNode } from 'react';

// Original vector masters. Named groups are attachment points for later rigs;
// this module has no animation, sound, lesson data, correctness or trace imports.
export type Friend = 'wun' | 'young' | 'mok' | 'tumtum' | 'tao';
export type Pose = 'idle' | 'fits' | 'look' | 'retreat' | 'away';
export type Island = 'meadow' | 'garden' | 'train';
const ink = '#293442';

function Eyes({ pose, y = 94 }: { pose: Pose; y?: number }) {
  return <g data-part="eyes" fill={ink} stroke={ink} strokeWidth="4" strokeLinecap="round">
    {pose === 'fits' ? <path d={`M78 ${y}q6-10 12 0m20 0q6-10 12 0`} fill="none"/>
      : <><ellipse cx="84" cy={y} rx="4" ry="6"/><ellipse cx="116" cy={y} rx="4" ry="6"/>
        <circle cx="85" cy={y - 2} r="1.5" fill="white" stroke="none"/><circle cx="117" cy={y - 2} r="1.5" fill="white" stroke="none"/></>}
    <path data-part="mouth" d={pose === 'look' ? `M94 ${y + 22}q6-4 12 0` : `M93 ${y + 18}q7 8 14 0`} fill="none" strokeWidth="3"/>
  </g>;
}

export function LanternMark({ label, size = 64 }: { label?: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 100 100" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
    <path d="M38 24C38 5 62 5 62 24" fill="none" stroke="#293442" strokeWidth="5"/>
    <path d="M29 27Q50 15 71 27L77 68Q50 85 23 68Z" fill="#f5bc55" stroke="#8f5924" strokeWidth="3"/>
    <path d="M29 27Q50 35 71 27M23 68Q50 58 77 68" fill="none" stroke="#8f5924" strokeWidth="3"/>
    <path d="M40 31 36 65M60 31l4 34" stroke="#fff3cc" strokeWidth="4"/>
    <path d="M50 44c-17 15-8 24 0 24s17-9 0-24" fill="#fff8d8"/>
    <path d="M50 78v12m-8-9v6m16-6v6" stroke="#8f5924" strokeWidth="3" strokeLinecap="round"/>
  </svg>;
}

export function FriendArt({ friend, pose = 'idle', label, className }: { friend: Friend; pose?: Pose; label?: string; className?: string }) {
  const id = useId().replace(/:/g, '');
  const jelly = friend === 'wun' || friend === 'young';
  return <svg className={className} viewBox="0 0 200 200" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} data-friend={friend} data-pose={pose}>
    <defs><linearGradient id={`${id}-jelly`} x2=".3" y2="1"><stop stopColor={friend === 'young' ? '#dbd4ff' : '#b9eed3'}/><stop offset="1" stopColor={friend === 'young' ? '#9e8bd4' : '#60bb98'}/></linearGradient></defs>
    <ellipse cx="100" cy="181" rx={friend === 'mok' ? 53 : 63} ry="8" fill="#293442" opacity=".12"/>
    <g data-part="body" transform={pose === 'look' ? 'rotate(-5 100 130)' : pose === 'retreat' ? 'translate(8 6) rotate(9 100 130)' : pose === 'away' ? 'translate(20 -10) rotate(18 100 130)' : undefined}>
      {jelly && <>
        <path d="M36 148C31 116 44 61 100 61s69 55 64 87q-3 27-32 24q-32 9-64 0q-29 3-32-24Z" fill={`url(#${id}-jelly)`} stroke="#398269" strokeWidth="3"/>
        <path d="M55 115q3-26 26-35" stroke="#fff" opacity=".65" strokeWidth="9" strokeLinecap="round" fill="none"/>
        <g data-part="sprout"><path d="M100 64V42" stroke="#398269" strokeWidth="5"/><path d="M101 49Q67 46 75 25q28-1 26 24M100 49q-4-28 25-30q9 23-25 30" fill="#5fa45a" stroke="#356c43" strokeWidth="2"/></g>
        <Eyes pose={pose} y={109}/><ellipse cx="66" cy="127" rx="9" ry="5" fill="#e98c86" opacity=".55"/><ellipse cx="134" cy="127" rx="9" ry="5" fill="#e98c86" opacity=".55"/>
        {friend === 'wun' && <g data-part="basket"><path d="M116 153q0-44 40-12" fill="none" stroke="#80532f" strokeWidth="5"/><path d="M112 145h56l-7 31h-42Z" fill="#d1a167" stroke="#80532f" strokeWidth="3"/><path d="M117 154h46m-44 10h42m-32-17 2 26m12-26v26m12-26-2 26" stroke="#9d6d40" strokeWidth="2"/>
          <circle cx="128" cy="141" r="8" fill="#c6a05c" stroke="#886733" strokeWidth="2"/><circle cx="144" cy="139" r="8" fill="#ddbb7d" stroke="#886733" strokeWidth="2"/><circle cx="155" cy="144" r="7" fill="#c6a05c"/></g>}
      </>}
      {friend === 'mok' && <>
        <g data-part="fog-tail" fill="#c2cddd"><path d="M40 142q-34-13-26-27q6-15 26-7q-17-30 3-39q14-6 27 8L59 130ZM151 103q34-26 37-7q1 11-17 24q27 3 16 19q-10 13-34 0Z"/><path d="M56 149q-23 18-5 24q15 5 27-10m45-2q32 21 39 5q6-15-14-22"/></g>
        <path d="M46 134Q34 89 65 78q-3-25 19-30q28-9 36 16q35-10 39 22q27 16 6 49q-3 33-30 27q-29 14-53-2q-29 7-36-26Z" fill="#dce4ed" stroke="#7e91ab" strokeWidth="3"/>
        <path d="M60 101q-4-17 11-18" stroke="white" strokeWidth="8" opacity=".65" fill="none" strokeLinecap="round"/>
        <Eyes pose={pose === 'idle' ? 'look' : pose} y={109}/><path d="M75 94 88 98m24 0 13-4" stroke="#556881" strokeWidth="3" strokeLinecap="round"/>
        {pose === 'away' && <g data-part="wind" fill="none" stroke="#7e91ab" strokeWidth="3" strokeLinecap="round"><path d="M5 57h47q17 0 10-13M4 73h27M13 155h28"/></g>}
      </>}
      {friend === 'tumtum' && <>
        <g data-part="feet" fill="#715348"><ellipse cx="74" cy="174" rx="21" ry="9"/><ellipse cx="126" cy="174" rx="21" ry="9"/></g>
        <ellipse cx="100" cy="129" rx="53" ry="47" fill="#9b7867" stroke="#715348" strokeWidth="3"/>
        <path data-part="apron" d="M68 111h64l11 57H57Z" fill="#e2b36b" stroke="#936635" strokeWidth="3"/>
        <path d="M87 137h27v23H87Z" fill="#c48a48"/>
        <circle cx="59" cy="82" r="13" fill="#9b7867"/><circle cx="141" cy="82" r="13" fill="#9b7867"/>
        <ellipse cx="100" cy="95" rx="44" ry="35" fill="#b99782"/>
        <ellipse cx="100" cy="115" rx="18" ry="11" fill="#e3c8ae"/><ellipse cx="100" cy="108" rx="7" ry="5" fill="#715348"/>
        <Eyes pose={pose} y={92}/>
        <g data-part="hat"><ellipse cx="100" cy="68" rx="63" ry="13" fill="#ebcc8e" stroke="#936635" strokeWidth="3"/><path d="M65 66q2-43 35-43t35 43" fill="#ebcc8e" stroke="#936635" strokeWidth="3"/><path d="M65 58q35 9 70 0" stroke="#629172" strokeWidth="8"/><path d="M81 33 77 52m23-23v24m19-20 4 19" stroke="#c69e58" strokeWidth="2"/></g>
        <g data-part="trowel"><path d="M146 141 165 111" stroke="#80532f" strokeWidth="9" strokeLinecap="round"/><path d="m160 113 16-25q17 18-6 33Z" fill="#a7bbc1" stroke="#556b73" strokeWidth="3"/><ellipse cx="143" cy="145" rx="13" ry="9" fill="#b99782"/></g>
      </>}
      {friend === 'tao' && <>
        <g data-part="feet" fill="#78a384"><ellipse cx="70" cy="173" rx="20" ry="9"/><ellipse cx="132" cy="173" rx="20" ry="9"/></g>
        <ellipse data-part="shell" cx="111" cy="126" rx="57" ry="47" fill="#486958" stroke="#293f35" strokeWidth="3"/><path d="m101 87 27 21-8 36-30 5-20-26 10-26Z" stroke="#88ad8c" strokeWidth="3" fill="none"/>
        <path data-part="coat" d="M59 112h67l11 51H53Z" fill="#5d7c92" stroke="#354c61" strokeWidth="3"/><path d="M86 115v45" stroke="#f5d28a" strokeWidth="3"/><circle cx="94" cy="131" r="3" fill="#f5d28a"/><circle cx="94" cy="148" r="3" fill="#f5d28a"/>
        <path d="M62 138 39 147m89-13 23 12" stroke="#82b38e" strokeWidth="15" strokeLinecap="round"/>
        <rect x="57" y="58" width="84" height="62" rx="29" fill="#9bc9a0" stroke="#527b5b" strokeWidth="3"/><Eyes pose={pose} y={87}/>
        <g data-part="cap"><path d="M58 62q-11-36 40-38q46-2 43 35" fill="#5d7c92" stroke="#354c61" strokeWidth="3"/><path d="M55 58q48-9 91 0v10H55Z" fill="#354c61"/><ellipse cx="96" cy="67" rx="42" ry="7" fill="#354c61"/><circle cx="101" cy="44" r="8" fill="#f5d28a"/><path d="M97 44h8m-4-4v8" stroke="#8f5924" strokeWidth="2"/></g>
        <g data-part="signal-lamp" transform="translate(142 119) scale(.28)"><LanternMark size={100}/></g>
      </>}
    </g>
  </svg>;
}

export function PlaceFriend({ friend, x, y, size, pose }: { friend: Friend; x: number; y: number; size: number; pose?: Pose }) {
  return <svg x={x} y={y} width={size} height={size} viewBox="0 0 200 200"><FriendArt friend={friend} pose={pose}/></svg>;
}
function Explorer({ x, y, size, explorer }: { x: number; y: number; size: number; explorer?: ReactNode }) {
  return explorer == null ? null : <svg x={x} y={y} width={size} height={size} viewBox="0 0 200 200" data-explorer-slot="true">{explorer}</svg>;
}
export function Tree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${scale})`}><path d="M0 150 6 52" stroke="#7f6e51" strokeWidth="14"/><path d="m5 90-28-20m30-3 25-22" stroke="#7f6e51" strokeWidth="8"/><path d="M-48 49q-17-38 19-42q9-31 41-12q36-8 39 25q30 22-1 47q-21 22-48 4q-29 11-50-22" fill="#83b590"/><path d="M-31 27q-5-19 13-24M15 11q22-4 26 14" stroke="#b4d7ac" strokeWidth="8" fill="none" strokeLinecap="round"/></g>;
}

export type IslandArtProps = { island: Island; mobile?: boolean; label: string; explorer?: ReactNode; showActors?: boolean };

export function IslandArt({ island, mobile = false, label, explorer, showActors = true }: IslandArtProps) {
  const id = useId().replace(/:/g, '');
  const w = mobile ? 358 : 1100; const h = mobile ? 240 : 480;
  const person = mobile ? 82 : 150;
  return <svg className="island-art" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label} data-island={island} data-zero-rows={island === 'garden' ? true : undefined}>
    <defs><linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor={island === 'train' ? '#a2b5d4' : '#cde3db'}/><stop offset="1" stopColor={island === 'train' ? '#ede0cd' : '#f2edcf'}/></linearGradient>
      <linearGradient id={`${id}-fog`}><stop stopColor="#eef1ef" stopOpacity="0"/><stop offset="1" stopColor="#eef1ef" stopOpacity=".95"/></linearGradient></defs>
    <rect width={w} height={h} fill={`url(#${id}-sky)`}/>
    <circle cx={w * .81} cy={h * .16} r={h * .08} fill="#fff2c8"/>
    <path data-layer="distant-hills" d={`M0 ${h * .36}Q${w * .18} ${h * .08} ${w * .38} ${h * .34}Q${w * .7} ${h * .1} ${w} ${h * .3}V${h}H0Z`} fill={island === 'train' ? '#9daeba' : '#a7c8aa'}/>
    <path data-layer="near-hills" d={`M0 ${h * .54}Q${w * .28} ${h * .25} ${w * .51} ${h * .49}T${w} ${h * .4}V${h}H0Z`} fill={island === 'train' ? '#839c99' : '#83ad8b'}/>
    <path data-layer="grass" d={`M0 ${h * .61}Q${w * .4} ${h * .4} ${w} ${h * .59}V${h}H0Z`} fill="#b5ce99"/>
    {island === 'meadow' && <>
      <Tree x={w * .05} y={h * .08} scale={mobile ? .7 : 1.6}/><Tree x={w * .93} y={h * .11} scale={mobile ? .6 : 1.4}/>
      <path data-layer="path" d={`M${w * .1} ${h}Q${w * .05} ${h * .78} ${w * .43} ${h * .77}T${w * .78} ${h * .57}`} fill="none" stroke="#dfd0ac" strokeWidth={mobile ? 38 : 65}/>
      {[.29, .47, .65].map((x, i) => <g key={x} transform={`translate(${w * x} ${h * (.73 - i * .055)})`}>
        <ellipse rx={mobile ? 22 : 44} ry={mobile ? 8 : 14} fill="#9a9b83"/><path d="M-11-2v-25h22V0" fill="#f4e6c4" stroke="#af936c" strokeWidth="2"/><path d={mobile ? 'M-24-24Q0-52 24-24Z' : 'M-43-25Q0-72 43-25Z'} fill={i % 2 ? '#bd7c79' : '#d6a16c'} stroke="#936657" strokeWidth="2"/>
        <rect x={mobile ? -16 : -27} y={mobile ? -43 : -67} width={mobile ? 32 : 54} height={mobile ? 18 : 26} rx="5" fill="#fff3d6" stroke="#af936c" strokeWidth="2"/>
      </g>)}
      <g data-part="storehouse" transform={`translate(${w * .76} ${h * .31})`}><path d={`M0 0h${w * .17}v${h * .32}H0Z`} fill="#bd9b6d" stroke="#7d684c" strokeWidth="3"/><path d={`M-10 3 ${w * .085} ${-h * .09} ${w * .17 + 10} 3Z`} fill="#627e69" stroke="#405d50" strokeWidth="3"/><path d={`M${w * .05} ${h * .32}v${-h * .2}q${w * .035} ${-h * .06} ${w * .07} 0v${h * .2}`} fill="#675f50"/><path d={`M${w * .085} ${h * .15}v${h * .17}`} stroke="#baa580" strokeWidth="3"/></g>
      <rect x={w * .70} y={h * .37} width={w * .3} height={h * .35} fill={`url(#${id}-fog)`}/>
      {showActors && <><Explorer x={w * .06} y={h * .56} size={person} explorer={explorer}/><PlaceFriend friend="wun" x={w * .25} y={h * .55} size={person}/><PlaceFriend friend="mok" x={w * .78} y={h * .38} size={person * .75}/></>}
      <path d={`M0 ${h * .92}q${w * .18} ${-h * .05} ${w * .3} ${h * .08}H0Z`} fill="#749c72"/>
    </>}
    {island === 'garden' && <>
      <g data-part="tower" transform={`translate(${w * .83} ${h * .04})`}><path d={`M0 ${h * .35} ${w * .01} ${h * .06}h${w * .06}l${w * .01} ${h * .29}Z`} fill="#e5d5b7" stroke="#9b8562" strokeWidth="2"/><path d={`M-5 ${h * .07} ${w * .04} 0 ${w * .08 + 5} ${h * .07}Z`} fill="#637e69"/><rect x={w * .025} y={h * .11} width={w * .03} height={h * .055} rx="3" fill="#f7cc6c"/></g>
      <path d={`M0 ${h * .24}H${w * .78}`} stroke="#e5d5b7" strokeWidth="7"/>
      {Array.from({length: mobile ? 6 : 14}, (_, i) => <path key={i} d={`M${i * (mobile ? 51 : 62)} ${h * .21}v${h * .1}`} stroke="#e5d5b7" strokeWidth="4"/>)}
      <rect data-layer="empty-soil" x={w * .19} y={h * .27} width={w * .63} height={h * .62} rx="10" fill="#c79a6b" stroke="#8a6440" strokeWidth="1.5"/>
      <g data-layer="tilling-texture" stroke="#ae7e52" strokeWidth="2" opacity=".5">
        {[.37, .48, .59, .7, .81].map(y => <path key={y} d={`M${w * .23} ${h * y}q${w * .27} -7 ${w * .55} 0`} fill="none"/>)}
      </g>
      <path d={`M${w * .41} ${h * .3}q${w * .17} ${-h * .1} ${w * .4} 0v${h * .22}H${w * .41}Z`} fill={`url(#${id}-fog)`}/>
      {showActors && <><Explorer x={mobile ? -6 : 5} y={h * .55} size={person} explorer={explorer}/><PlaceFriend friend="tumtum" x={w * .78} y={h * .56} size={person}/><PlaceFriend friend="mok" x={w * .64} y={h * .23} size={person * .7}/></>}
      <g data-part="seed-packets" transform={`translate(${w * .21} ${h * .87})`}><rect x="-5" y="-15" width={mobile ? 27 : 44} height={mobile ? 34 : 52} rx="4" fill="#fff3d6" stroke="#936635" strokeWidth="2"/><path d={mobile ? 'M-4-7h25' : 'M-4-7h42'} stroke="#d59270" strokeWidth="8"/></g>
    </>}
    {island === 'train' && <>
      <g data-layer="fair-lanterns" stroke="#586e76" strokeWidth="1.5"><path d={`M0 ${h * .17}Q${w * .5} ${h * .35} ${w} ${h * .15}`} fill="none"/>
        {[.12, .32, .55, .75, .94].map(x => <g key={x} transform={`translate(${w * x} ${h * (.20 + .07 * Math.sin(x * 3.14))})`}><path d="M0 0v12"/><rect x="-7" y="10" width="14" height="21" rx="5" fill="#f8d687" stroke="#a47742"/></g>)}</g>
      <g data-layer="track"><path d={`M0 ${h * .78}H${w}M0 ${h * .83}H${w}`} stroke="#62706b" strokeWidth="4"/>
        {Array.from({length: mobile ? 12 : 31}, (_, i) => <path key={i} d={`M${i * (mobile ? 32 : 37)} ${h * .76}l-7 ${h * .1}`} stroke="#9a7f61" strokeWidth="5"/>)}</g>
      <g data-part="locomotive" transform={`translate(${mobile ? 12 : 75} ${h * .58}) scale(${mobile ? .65 : 1})`}>
        <path d="M0 69h165l12-12H0Z" fill="#354b59"/><rect x="13" y="18" width="85" height="42" rx="15" fill="#658c88" stroke="#354b59" strokeWidth="3"/>
        <path d="M96-15h62v75H96Z" fill="#668e89" stroke="#354b59" strokeWidth="3"/><path d="M89-15h77v-10H89Z" fill="#354b59"/><rect x="105" y="-7" width="42" height="31" rx="4" fill="#f8df9f" stroke="#354b59" strokeWidth="3"/>
        <path d="M32 18V-7H24v-12h30v12h-7v25" fill="#354b59"/><path d="M26 43h67" stroke="#f4c66e" strokeWidth="6"/>
        <circle cx="33" cy="66" r="19" fill="#e2bc78" stroke="#354b59" strokeWidth="5"/><circle cx="130" cy="66" r="24" fill="#e2bc78" stroke="#354b59" strokeWidth="5"/><path d="M33 66h97m-97-12v24m85-12h24m-12-12v24" stroke="#354b59" strokeWidth="4"/>
        <g data-part="steam" fill="#f5f2e8" opacity=".85"><ellipse cx="33" cy="-41" rx="13" ry="9"/><ellipse cx="57" cy="-61" rx="20" ry="13"/><ellipse cx="91" cy="-80" rx="27" ry="15"/></g>
      </g>
      {(mobile ? [147, 244] : [300, 408, 516, 624, 732]).map(x => <g data-part="blank-art-carriage" key={x} transform={`translate(${x} ${h * .6})`}>
        <path d="M-12 47h110" stroke="#354b59" strokeWidth="4"/><rect width="92" height={mobile ? 41 : 66} rx="8" fill="#d6a76d" stroke="#8b6642" strokeWidth="3"/>
        <rect x="12" y="9" width="68" height={mobile ? 22 : 40} rx="5" fill="#fff3d6" stroke="#a98c60" strokeWidth="2"/>
        <circle cx="19" cy={mobile ? 48 : 73} r={mobile ? 9 : 12} fill="#62716d" stroke="#354b59" strokeWidth="3"/><circle cx="74" cy={mobile ? 48 : 73} r={mobile ? 9 : 12} fill="#62716d" stroke="#354b59" strokeWidth="3"/>
      </g>)}
      {showActors && <><Explorer x={mobile ? 266 : 860} y={h * (mobile ? .18 : .45)} size={mobile ? 74 : person} explorer={explorer}/></>}
      {showActors && <><PlaceFriend friend="tao" x={mobile ? 5 : 880} y={h * (mobile ? .18 : .17)} size={person}/></>}
      <rect x={w * .94} y={h * .53} width={w * .06} height={h * .33} fill={`url(#${id}-fog)`}/>
      <path d={`M0 ${h * .94}q${w * .4} ${-h * .09} ${w} 0v${h * .06}H0Z`} fill="#789b83"/>
    </>}
  </svg>;
}

/** Static approved composition without characters; never a lesson progress/count model. */
export function IslandBackdrop(props: Omit<IslandArtProps, 'explorer' | 'showActors'>) {
  return <IslandArt {...props} showActors={false}/>;
}

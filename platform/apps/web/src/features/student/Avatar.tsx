// The student's explorer: a human, a robot or an alien. Choices are free (no gender labels);
// old avatars without a kind are humans, so nothing a child made before changes.
export type ExplorerKind = 'human' | 'robot' | 'alien';
export type ExplorerAvatar = {
  kind?: ExplorerKind;
  skin?: string; hair?: string; face?: string; outfit?: string; body?: string; lower?: string;
  metal?: string; antenna?: string; screen?: string;
  tone?: string; eyes?: string; ears?: string;
};
export const kinds: ExplorerKind[] = ['human', 'robot', 'alien'];
export const skins = ['#f6d0ae', '#e9ac81', '#bd7855', '#8c5139', '#593729'];
export const outfits = ['#7652c8', '#147d92', '#ca506d', '#397c54', '#d78326'];
export const metals = ['#b8c4d6', '#8fd0c5', '#e3b95c', '#e28b8b', '#9aa7bd'];
export const tones = ['#8fd694', '#7cc6f0', '#b89cf0', '#f59ac1', '#f7b267'];
export const hairs = ['swoop', 'spiky', 'curly', 'long', 'bun'];
export const faces = ['smile', 'happy', 'glasses'];
export const lowers = ['trousers', 'skirt'];
export const antennas = ['single', 'double', 'dish'];
export const screens = ['smile', 'visor', 'pixel'];
export const eyeCounts = ['two', 'one', 'three'];
export const earStyles = ['feelers', 'fins', 'round'];

const pick = (list: string[], value: string | undefined, fallback = 0) => (value && list.includes(value) ? value : list[fallback]);
const ink = '#34334b';
const legs = '#34415e';

function Human({ value, shirt }: { value: ExplorerAvatar; shirt: string }) {
  const skin = pick(skins, value.skin, 1); const hair = pick(hairs, value.hair); const face = pick(faces, value.face);
  const hairPath = hair === 'spiky' ? 'M60 56 54 27 73 34 85 17 99 31 116 19 128 35 145 35 140 59 121 42 77 45Z'
    : hair === 'curly' ? 'M58 58Q43 40 62 33Q60 14 83 22Q96 6 109 23Q136 12 135 34Q154 39 141 60L128 46H75Z'
    : 'M59 57Q53 18 100 23Q146 20 141 58L125 43Q102 61 75 43Z';
  return <>
    {pick(lowers, value.lower) === 'skirt'
      ? <><rect x="79" y="150" width="13" height="26" rx="5" fill={skin}/><rect x="108" y="150" width="13" height="26" rx="5" fill={skin}/><path d="M66 134h68l9 26H57Z" fill={legs}/></>
      : <path d="M69 136h62l-5 40h-23l-3-22-3 22H74Z" fill={legs}/>}
    <path d={value.body === 'round' ? 'M59 103Q100 85 141 103L143 141Q100 155 57 141Z' : 'M63 102Q100 85 137 102L132 146H68Z'} fill={shirt}/>
    <path d="M63 108 47 139M137 108l16 31" stroke={skin} strokeWidth="16" strokeLinecap="round"/>
    {hair === 'long' && <path d="M57 58Q50 22 100 22Q150 22 143 58L148 114Q131 121 126 100L124 52H76L74 100Q69 121 52 114Z" fill="#46354a"/>}
    <rect x="85" y="82" width="30" height="24" rx="8" fill={skin}/>
    <rect x="61" y="36" width="78" height="63" rx="30" fill={skin}/>
    {hair === 'bun' && <circle cx="100" cy="21" r="15" fill="#46354a"/>}
    <path d={hairPath} fill="#46354a"/>
    {face === 'glasses' && <g fill="none" stroke={ink} strokeWidth="3"><rect x="71" y="58" width="24" height="18" rx="6"/><rect x="105" y="58" width="24" height="18" rx="6"/><path d="M95 65h10"/></g>}
    <g data-life="eyes"><circle cx="83" cy="65" r="3" fill={ink}/><circle cx="117" cy="65" r="3" fill={ink}/></g>
    <path d={face === 'happy' ? 'M88 78q12 17 24 0Z' : 'M90 79q10 9 20 0'} stroke="#723c46" fill={face === 'happy' ? '#fff' : 'none'} strokeWidth="3" strokeLinecap="round"/>
  </>;
}

function Robot({ value, shirt }: { value: ExplorerAvatar; shirt: string }) {
  const metal = pick(metals, value.metal); const antenna = pick(antennas, value.antenna); const screen = pick(screens, value.screen);
  const glow = '#7ef0e0';
  return <>
    <rect x="74" y="146" width="18" height="30" rx="6" fill="#6b7890"/><rect x="108" y="146" width="18" height="30" rx="6" fill="#6b7890"/>
    <path d="M62 112 46 138M138 112l16 26" stroke="#6b7890" strokeWidth="12" strokeLinecap="round"/>
    <circle cx="45" cy="140" r="8" fill={metal}/><circle cx="155" cy="140" r="8" fill={metal}/>
    <rect x="60" y="100" width="80" height="50" rx="16" fill={shirt}/>
    <rect x="90" y="92" width="20" height="12" rx="4" fill="#6b7890"/>
    {antenna === 'single' && <><path d="M100 36V16" stroke="#6b7890" strokeWidth="4"/><circle cx="100" cy="14" r="6" fill="#f7c948"/></>}
    {antenna === 'double' && <><path d="M82 38 72 16M118 38l10-22" stroke="#6b7890" strokeWidth="4"/><circle cx="71" cy="14" r="5" fill="#f7c948"/><circle cx="129" cy="14" r="5" fill="#f7c948"/></>}
    {antenna === 'dish' && <><path d="M100 36V24" stroke="#6b7890" strokeWidth="4"/><path d="M84 22q16 12 32 0" fill="#f7c948" stroke="#6b7890" strokeWidth="3"/></>}
    <rect x="56" y="34" width="88" height="62" rx="20" fill={metal}/>
    <rect x="66" y="44" width="68" height="42" rx="12" fill="#1f2440"/>
    {screen === 'visor' && <><g data-life="eyes"><rect x="74" y="57" width="52" height="12" rx="6" fill={glow}/></g><path d="M92 77h16" stroke={glow} strokeWidth="3" strokeLinecap="round"/></>}
    {screen === 'pixel' && <><g data-life="eyes"><rect x="80" y="54" width="8" height="8" fill={glow}/><rect x="112" y="54" width="8" height="8" fill={glow}/></g><path d="M86 72h4v4h20v-4h4" stroke={glow} strokeWidth="4" fill="none"/></>}
    {screen === 'smile' && <><g data-life="eyes"><circle cx="85" cy="60" r="5" fill={glow}/><circle cx="115" cy="60" r="5" fill={glow}/></g><path d="M88 72q12 10 24 0" stroke={glow} strokeWidth="3" fill="none" strokeLinecap="round"/></>}
  </>;
}

function Alien({ value, shirt }: { value: ExplorerAvatar; shirt: string }) {
  const tone = pick(tones, value.tone); const eyes = pick(eyeCounts, value.eyes); const ears = pick(earStyles, value.ears);
  const eye = (cx: number, cy: number, r: number) => <g key={cx} data-life="eyes"><circle cx={cx} cy={cy} r={r} fill="#fff"/><circle cx={cx + r * .2} cy={cy + r * .15} r={r * .5} fill={ink}/></g>;
  return <>
    <path d="M69 136h62l-5 40h-23l-3-22-3 22H74Z" fill={legs}/>
    <path d="M63 102Q100 85 137 102L132 146H68Z" fill={shirt}/>
    <path d="M63 108 47 139M137 108l16 31" stroke={tone} strokeWidth="14" strokeLinecap="round"/>
    <rect x="88" y="84" width="24" height="20" rx="8" fill={tone}/>
    {ears === 'feelers' && <><path d="M84 36Q74 14 64 12M116 36q10-22 20-24" stroke={tone} strokeWidth="5" fill="none" strokeLinecap="round"/><circle cx="63" cy="12" r="6" fill="#f7c948"/><circle cx="137" cy="12" r="6" fill="#f7c948"/></>}
    {ears === 'fins' && <path d="M60 56 38 40 56 76ZM140 56l22-16-18 36Z" fill={tone} opacity=".85"/>}
    {ears === 'round' && <><circle cx="56" cy="62" r="12" fill={tone}/><circle cx="144" cy="62" r="12" fill={tone}/></>}
    <ellipse cx="100" cy="62" rx="44" ry="38" fill={tone}/>
    {eyes === 'one' ? eye(100, 58, 14) : eyes === 'three' ? [eye(78, 60, 8), eye(100, 50, 9), eye(122, 60, 8)] : [eye(84, 58, 10), eye(116, 58, 10)]}
    <path d="M90 80q10 8 20 0" stroke={ink} strokeWidth="3" fill="none" strokeLinecap="round"/>
  </>;
}

/** `bare` draws the explorer standing on its own (no round badge behind it), for scenes. */
export function Avatar({ value = {}, label = 'Explorer', size = 160, decorative = false, bare = false }: { value?: ExplorerAvatar; label?: string; size?: number; decorative?: boolean; bare?: boolean }) {
  const shirt = pick(outfits, value.outfit);
  const kind = kinds.includes(value.kind as ExplorerKind) ? value.kind : 'human';
  return <svg width={size} height={size} viewBox="0 0 200 200" {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label })} className="explorer-avatar" data-kind={kind} data-bare={bare || undefined}>
    {!bare && <circle cx="100" cy="100" r="94" fill="var(--color-primary-soft)"/>}
    <ellipse cx="100" cy="180" rx="53" ry="9" fill="#000" opacity=".09"/>
    {kind === 'robot' ? <Robot value={value} shirt={shirt}/> : kind === 'alien' ? <Alien value={value} shirt={shirt}/> : <Human value={value} shirt={shirt}/>}
    <path d="m100 111 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z" fill="#fff" opacity=".85"/>
  </svg>;
}

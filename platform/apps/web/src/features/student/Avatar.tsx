export type ExplorerAvatar = { skin?: string; hair?: string; face?: string; outfit?: string; body?: string };
export const skins = ['#f6d0ae', '#e9ac81', '#bd7855', '#8c5139', '#593729'];
export const outfits = ['#7652c8', '#147d92', '#ca506d', '#397c54', '#d78326'];
export function Avatar({ value = {}, label = 'Explorer', size = 160 }: { value?: ExplorerAvatar; label?: string; size?: number }) {
  const skin = skins.includes(value.skin || '') ? value.skin! : skins[1];
  const shirt = outfits.includes(value.outfit || '') ? value.outfit! : outfits[0];
  return <svg width={size} height={size} viewBox="0 0 200 200" role="img" aria-label={label} className="explorer-avatar">
    <circle cx="100" cy="100" r="94" fill="var(--color-primary-soft)"/>
    <ellipse cx="100" cy="180" rx="53" ry="9" fill="#000" opacity=".09"/>
    <path d="M69 136h62l-5 40h-23l-3-22-3 22H74Z" fill="#34415e"/>
    <path d={value.body === 'round' ? 'M59 103Q100 85 141 103L143 141Q100 155 57 141Z' : 'M63 102Q100 85 137 102L132 146H68Z'} fill={shirt}/>
    <path d="M63 108 47 139M137 108l16 31" stroke={skin} strokeWidth="16" strokeLinecap="round"/>
    <rect x="85" y="82" width="30" height="24" rx="8" fill={skin}/>
    <rect x="61" y="36" width="78" height="63" rx="30" fill={skin}/>
    <path d={value.hair === 'spiky' ? 'M60 56 54 27 73 34 85 17 99 31 116 19 128 35 145 35 140 59 121 42 77 45Z' : value.hair === 'curly' ? 'M58 58Q43 40 62 33Q60 14 83 22Q96 6 109 23Q136 12 135 34Q154 39 141 60L128 46H75Z' : 'M59 57Q53 18 100 23Q146 20 141 58L125 43Q102 61 75 43Z'} fill="#46354a"/>
    {value.face === 'glasses' && <g fill="none" stroke="#34334b" strokeWidth="3"><rect x="71" y="58" width="24" height="18" rx="6"/><rect x="105" y="58" width="24" height="18" rx="6"/><path d="M95 65h10"/></g>}
    <circle cx="83" cy="65" r="3" fill="#34334b"/><circle cx="117" cy="65" r="3" fill="#34334b"/>
    <path d={value.face === 'happy' ? 'M88 78q12 17 24 0Z' : 'M90 79q10 9 20 0'} stroke="#723c46" fill={value.face === 'happy' ? '#fff' : 'none'} strokeWidth="3" strokeLinecap="round"/>
    <path d="m100 109 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1Z" fill="#fff" opacity=".85"/>
  </svg>;
}

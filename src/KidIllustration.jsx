export default function KidIllustration({ variant = 0, hero = false }) {
  return <svg className={hero ? 'robot-art hero-art' : 'robot-art'} viewBox="0 0 400 260" aria-hidden="true">
    <ellipse cx="206" cy="230" rx="113" ry="13" fill="var(--art-shadow)" />
    {hero && <>
      <circle cx="202" cy="132" r="107" fill="var(--art-halo)" />
      <ellipse cx="202" cy="132" rx="165" ry="55" transform="rotate(-23 202 132)" fill="none" stroke="var(--art-line)" strokeWidth="2" strokeDasharray="5 9" />
      <circle cx="60" cy="159" r="10" fill="var(--sun)" />
      <circle cx="342" cy="90" r="7" fill="var(--brand-light)" />
      <path d="m76 53 4 10 11 2-9 7 1 11-8-6-10 4 3-10-7-8 11 1z" fill="var(--sun)" />
      <path d="m320 181 3 8 9 1-7 6 1 8-7-4-7 3 2-8-5-6 8-1z" fill="var(--sun)" />
    </>}
    {!hero && <><circle cx="88" cy="88" r="37" fill="var(--art-halo)"/><circle cx="300" cy="142" r="58" fill="var(--art-halo)"/><path d="M54 160h12m-6-6v12m272-82h12m-6-6v12" stroke="var(--art-line)" strokeWidth="3" strokeLinecap="round"/></>}
    {variant % 3 === 1 ? <g>
      <rect x="95" y="53" width="214" height="151" rx="18" fill="var(--art-ink)" />
      <rect x="105" y="65" width="194" height="126" rx="11" fill="var(--art-screen)" />
      <circle cx="119" cy="78" r="3" fill="var(--blush-mid)"/><circle cx="130" cy="78" r="3" fill="var(--blush-mid)"/><circle cx="141" cy="78" r="3" fill="var(--blush-mid)"/>
      <path d="m151 111-18 18 18 18m99-36 18 18-18 18m-37-45-21 53" fill="none" stroke="var(--brand)" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M98 204h208l24 16H73z" fill="var(--brand-light)"/><path d="M73 220h257v3a8 8 0 0 1-8 8H81a8 8 0 0 1-8-8z" fill="var(--art-ink)"/>
      <rect x="178" y="207" width="45" height="6" rx="3" fill="var(--art-ink)"/>
      <circle cx="299" cy="55" r="22" fill="var(--sun)"/><path d="m289 55 7 7 12-13" fill="none" stroke="var(--sun-ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>
    </g> : <g>
      <rect x="130" y="183" width="36" height="47" rx="13" fill="var(--art-ink)"/><rect x="237" y="183" width="36" height="47" rx="13" fill="var(--art-ink)"/>
      <path d="M140 191h16m-16 10h16m-16 10h16m90-20h16m-16 10h16m-16 10h16" stroke="var(--brand-light)" strokeWidth="3" strokeLinecap="round"/>
      <rect x="151" y="155" width="103" height="62" rx="22" fill="var(--brand)"/><rect x="168" y="170" width="70" height="27" rx="12" fill="var(--art-screen)"/>
      <circle cx="187" cy="184" r="5" fill="var(--brand)"/><rect x="202" y="181" width="22" height="6" rx="3" fill="var(--brand-light)"/>
      <path d="M203 61V43" stroke="var(--art-ink)" strokeWidth="7" strokeLinecap="round"/><circle cx="203" cy="36" r="10" fill="var(--sun)"/>
      <rect x="122" y="66" width="163" height="101" rx="35" fill="var(--brand)"/>
      <rect x="114" y="98" width="17" height="34" rx="8" fill="var(--brand-light)"/><rect x="276" y="98" width="17" height="34" rx="8" fill="var(--brand-light)"/>
      <rect x="135" y="78" width="136" height="74" rx="25" fill="var(--art-screen)"/>
      <path d="M164 111q8-14 16 0m44 0q8-14 16 0" fill="none" stroke="var(--art-ink)" strokeWidth="6" strokeLinecap="round"/>
      <path d="M191 124q12 15 24 0" fill="none" stroke="var(--art-ink)" strokeWidth="4" strokeLinecap="round"/>
      <ellipse cx="157" cy="127" rx="8" ry="4" fill="var(--art-cheek)"/><ellipse cx="248" cy="127" rx="8" ry="4" fill="var(--art-cheek)"/>
      <path d={hero ? 'M252 172q43-3 45-36' : 'M252 174q23 4 29 24'} fill="none" stroke="var(--brand)" strokeWidth="12" strokeLinecap="round"/>
      <path d="M153 174q-22 3-26 20" fill="none" stroke="var(--brand)" strokeWidth="12" strokeLinecap="round"/>
      {hero && <path d="m291 134 6 5 11-9m-11 9 1-16" fill="none" stroke="var(--brand)" strokeWidth="7" strokeLinecap="round"/>}
      {variant % 3 === 2 && <><path d="M102 83q-17 28 0 58m-17-72q-25 41 0 82m218-68q17 28 0 58m17-72q25 41 0 82" fill="none" stroke="var(--brand-light)" strokeWidth="5" strokeLinecap="round"/><circle cx="295" cy="202" r="20" fill="var(--sun)"/><path d="m286 202 6 6 12-13" fill="none" stroke="var(--sun-ink)" strokeWidth="4" strokeLinecap="round"/></>}
    </g>}
  </svg>;
}

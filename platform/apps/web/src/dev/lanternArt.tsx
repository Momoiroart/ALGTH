import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@algorithmics/ui/tokens.css';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/noto-sans-thai/thai-400.css';
import '@fontsource/noto-sans-thai/thai-700.css';
import '@fontsource/mitr/thai-600.css';
import '@fontsource/mitr/latin-600.css';
import { Avatar, kinds, type ExplorerKind } from '../features/student/Avatar';
import { FriendArt, IslandArt, LanternMark, type Friend, type Island, type Pose } from '../features/lantern/art';
import { lanternArtCopy } from '../i18n/lantern-art';
import '../../art/lantern-art.css';

function ArtSheet() {
  const [lang, setLang] = useState<'en' | 'th'>(() => new URLSearchParams(location.search).get('lang') === 'th' ? 'th' : 'en');
  const [kind, setKind] = useState<ExplorerKind>('human');
  const t = lanternArtCopy[lang];
  useEffect(() => { document.documentElement.lang = lang; document.title = t.pageTitle; }, [lang, t]);
  const names: Record<Friend, string> = { wun: t.wun, young: t.young, mok: t.mok, tumtum: t.tumtum, tao: t.tao };
  const descriptions: Record<Friend, string> = { wun: t.wunDesc, young: t.youngDesc, mok: t.mokDesc, tumtum: t.tumtumDesc, tao: t.taoDesc };
  const poseNames: Record<Pose, string> = { idle: t.idle, fits: t.fits, look: t.look, retreat: t.retreat, away: t.away };
  const story: Record<Island, string> = { meadow: t.meadowStory, garden: t.gardenStory, train: t.trainStory };
  return <>
    <header className="art-header"><a href="#top" className="art-brand"><LanternMark/><span><strong>{t.brand}</strong><small>{t.brandThai}</small></span></a>
      <fieldset className="art-language"><legend>{t.language}</legend>{(['en', 'th'] as const).map(l => <button key={l} type="button" lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{l === 'en' ? 'English' : 'ไทย'}</button>)}</fieldset>
    </header>
    <main id="top">
      <section className="art-hero"><div><p className="art-eyebrow">{t.eyebrow}</p><h1>{t.title}</h1><p className="art-intro">{t.intro}</p><p className="art-badge">{t.badge}</p>
        <nav aria-label={t.pageTitle}><a href="#islands">{t.jump}<span aria-hidden="true"> ↗</span></a><a href="#companions">{t.castJump}</a><a href="#fonts">{t.fontsJump}</a></nav></div>
        <div className="art-hero-picture" aria-hidden="true"><span className="art-orbit"/><LanternMark size={160}/><FriendArt friend="wun"/><FriendArt friend="mok"/></div>
      </section>
      <aside className="art-disclaimer">{t.note}</aside>
      <section id="islands" className="art-section"><div className="art-section-title"><p className="art-eyebrow">01 / {t.brand}</p><h2>{t.islands}</h2><p>{t.islandsIntro}</p></div>
        <fieldset className="explorer-choice"><legend>{t.chooseExplorer}</legend>{kinds.map(k => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}><Avatar value={{ kind: k }} size={44} decorative bare/>{t[k]}</button>)}</fieldset>
        {(['meadow', 'garden', 'train'] as const).map((island, index) => <article className={`art-island art-island-${island}`} key={island}>
          <header><span className="art-number" aria-hidden="true">0{index + 1}</span><div><h3>{t[island]}</h3><p>{story[island]}</p></div></header>
          <figure className="art-desktop" tabIndex={0} aria-label={`${t[island]} · ${t.desktop}`}><IslandArt island={island} label={`${t[island]} · ${t.desktop}`} kind={kind}/><figcaption>{t.desktop}{island === 'garden' && <span>{t.zero}</span>}</figcaption></figure>
          <figure className="art-phone"><IslandArt island={island} mobile label={`${t[island]} · ${t.phone}`} kind={kind}/><figcaption>{t.phone}{island === 'garden' && <span>{t.zero}</span>}</figcaption></figure>
        </article>)}
      </section>
      <section id="companions" className="art-section"><div className="art-section-title"><p className="art-eyebrow">02 / {t.castJump}</p><h2>{t.cast}</h2><p>{t.castIntro}</p></div>
        <div className="art-cast">{(['wun', 'young', 'mok', 'tumtum', 'tao'] as const).map(friend => <article className="art-character" key={friend}><h3>{names[friend]}</h3><p>{descriptions[friend]}</p><div className="art-poses">{(friend === 'mok' ? ['idle', 'retreat', 'away'] as const : ['idle', 'fits', 'look'] as const).map(pose => <figure key={pose}><FriendArt friend={friend} pose={pose} label={`${names[friend]} · ${poseNames[pose]}`}/><figcaption>{poseNames[pose]}</figcaption></figure>)}</div></article>)}</div>
        <article className="art-explorers"><div><h3>{t.explorer}</h3><p>{t.explorerDesc}</p></div><div>{kinds.map(k => <figure key={k}><Avatar value={{ kind: k }} size={120} label={t[k]} bare/><figcaption>{t[k]}</figcaption></figure>)}</div></article>
      </section>
      <section id="fonts" className="art-section"><div className="art-section-title"><p className="art-eyebrow">03 / {t.fontsJump}</p><h2>{t.fonts}</h2><p>{t.fontsIntro}</p></div>
        <div className="art-font-grid">{(['nunito', 'mitr'] as const).map(font => <article className={`art-font art-font-${font}`} key={font}><span className="art-badge">{t[font]}</span><LanternMark size={60}/><h3 lang="en">{t.fontExample}</h3><h3 lang="th">{t.fontThai}</h3><p>{t.fontBody}</p><code>sum = sum + i;</code></article>)}</div><p className="art-font-note">{t.fontMeta}</p>
      </section>
      <section className="art-decision"><LanternMark size={80}/><div><h2>{t.decision}</h2><p>{t.decisionText}</p></div></section>
    </main><footer>{t.original}</footer>
  </>;
}

createRoot(document.getElementById('root')!).render(<ArtSheet/>);

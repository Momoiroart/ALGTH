// An introduction card (Relief's clarity list 16 Oct §3): 2-3 panels, Wun says one line over a static code / boxes /
// screen / cards mock, with 'Next' and 'Got it'. Answer-type demos show once per learner, concept cards each time the
// step opens (one line once seen); the player decides when. Keyboard: the buttons; a screen reader hears each panel.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { fill, shownValue } from '../trace-core.ts';
import { CodeBlock } from './LineRunner.tsx';
import { OrderLines } from './OrderLines.tsx';
import { Prose } from './Prose.tsx';
import { WunHelper } from './WunHelper.tsx';
import type { Locale } from '../types.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyIntro } from '../pysteps/types.ts';

// navTo (Relief 30 Oct 19:17): under 1024 px the card's Back and Next sit in the foot bar, so they are on the screen.
export function IntroCard({ intro, locale, t, onDone, focus = false, navTo = null }: { intro: PyIntro; locale: Locale; t: PyCopy; onDone: () => void; focus?: boolean; navTo?: HTMLElement | null }) {
  const [at, setAt] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { if (focus) heading.current?.focus(); }, [focus]);
  const panel = intro.panels[Math.min(at, intro.panels.length - 1)]!;
  const last = at >= intro.panels.length - 1;
  const titleId = `py-intro-${intro.id}`;
  const boxes = Object.entries(panel.boxes ?? {});
  const nav = (
    <div className="py-intro-nav" role="group" aria-labelledby={titleId}>
      <span className="py-intro-count">{fill(t.introPanel, { n: at + 1, total: intro.panels.length })}</span>
      {at > 0 && <button type="button" className="trace-btn" onClick={() => setAt(at - 1)}>{t.back}</button>}
      {/* One button for Next and Got it, so keyboard focus stays on it between panels. */}
      <button type="button" className="trace-btn primary" onClick={last ? onDone : () => setAt(at + 1)}>{last ? t.introDone : t.introNext}</button>
    </div>
  );
  return (
    <section className="py-intro" data-kind={intro.kind} aria-labelledby={titleId}>
      <h3 id={titleId} ref={heading} tabIndex={-1}>{intro.title[locale]}</h3>
      <div className="py-intro-panel" key={at} aria-live="polite">
        <p className="py-intro-say"><span className="py-intro-wun" aria-hidden="true"><WunHelper step={at} mood="idle"/></span><Prose text={panel.say[locale]}/></p>
        {panel.code && <><CodeBlock code={panel.code} label={t.code}/><OrderLines code={panel.code} t={t}/></>}
        {boxes.length > 0 && <div className="py-boxes"><h4>{t.boxes}</h4><ul translate="no" lang="en" dir="ltr">{boxes.map(([name, value]) => <li key={name}><span className="py-box-name">{name}</span><span className="py-box-value">{shownValue(value)}</span></li>)}</ul></div>}
        {panel.cards && <ul className="py-intro-cards">{panel.cards.map(card => (
          <li key={card} data-picked={card === panel.pick || undefined}>{card ? <code translate="no" lang="en" dir="ltr">{card}</code> : <span>{t.introNothing}</span>}
            {card === panel.pick && <span className="trace-sr"> ({t.picked})</span>}</li>))}</ul>}
        {panel.screen !== undefined && <div className="py-output"><h4>{t.output}</h4><pre translate="no" lang="en" dir="ltr">{panel.screen || t.noOutput}</pre></div>}
      </div>
      {navTo ? createPortal(nav, navTo) : nav}
    </section>
  );
}

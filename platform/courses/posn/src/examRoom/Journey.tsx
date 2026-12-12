import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Locale } from '../types.ts';
import { journeyCopy } from './journeyCopy.ts';
import lamp from './hkico-exam-lantern.svg';
import './journey.css';

export type Subject = 'scratch' | 'blockly' | 'python';
type Moment = 'course' | 'sample-lock' | 'playground' | 'result' | 'paused-set';
export interface Journey {
  seen: (moment: Moment) => boolean;
  mark: (moment: Moment) => void;
  firstStop: (language: Subject, locale: Locale) => ReactNode;
}

export const subjects = { scratch: 'Scratch', blockly: 'Blockly', python: 'Python' };
const portraits = import.meta.glob<string>(['./sage-guide.webp', './sage-celebrate.webp', './qilin-idle.webp', './qilin-cheer.webp',
  './sage-guide-lg.webp', './qilin-peek.webp', './qilin-peek-advise.webp'], {
  eager: true, query: '?url', import: 'default',
});

export function Companion({ role, cheer = false }: { role: 'sage' | 'qilin'; cheer?: boolean }) {
  const pose = role === 'sage' ? cheer ? 'sage-celebrate' : 'sage-guide' : cheer ? 'qilin-cheer' : 'qilin-idle';
  const portrait = portraits['./' + pose + '.webp'];
  return <img className="hk-companion" data-companion={pose} data-fallback={!portrait || undefined}
    src={portrait || lamp} width="96" height="96" alt="" draggable={false}/>;
}

export function GuideArt({ pose }: { pose: 'sage-guide-lg' | 'qilin-peek' | 'qilin-peek-advise' }) {
  const fallback = pose === 'sage-guide-lg' ? 'sage-guide' : pose === 'qilin-peek' ? 'qilin-idle' : 'qilin-cheer';
  const src = portraits['./' + pose + '.webp'];
  return <img alt="" draggable={false} data-companion={src ? pose : fallback}
    src={src || portraits['./' + fallback + '.webp']} width="240" height="240"/>;
}

export function Coach({ children, locale, onSkip, role = 'sage', cheer }: {
  children: ReactNode; locale: Locale; onSkip?: () => void; role?: 'sage' | 'qilin'; cheer?: boolean;
}) {
  return <div className="hk-coach">
    <Companion role={role} cheer={cheer}/>
    <div>{children}</div>
    {onSkip && <button type="button" onClick={onSkip}>{journeyCopy[locale].skip}</button>}
  </div>;
}

export type Mark = 'right' | 'wrong' | 'unmarked' | 'draft' | 'blank';
const isLit = (mark?: Mark) => !!mark && mark !== 'draft' && mark !== 'blank';

export function Lanterns({ marks, index, locale, active }: {
  marks: readonly (Mark | undefined)[]; index?: number; locale: Locale; active: boolean;
}) {
  const t = journeyCopy[locale];
  const count = marks.filter(isLit).length;
  const previous = useRef(count);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    const last = previous.current;
    previous.current = count;
    if (!active || count !== last + 1 || count % 5 || marks.length !== 20) return;
    setPulse(count);
    const id = window.setTimeout(() => setPulse(0), 3200);
    return () => window.clearTimeout(id);
  }, [active, count, marks.length]);
  const cheering = active && pulse === count && pulse > 0;
  return <div className="hk-string" data-cheer={cheering || undefined}>
    <ol aria-label={t.locked}>
      {marks.map((mark, i) => <li key={i} data-lit={isLit(mark) || undefined}
        aria-current={i === index ? 'step' : undefined}>
        <span className="hk-sr">{t.question} {i + 1} · {isLit(mark) ? t.locked : mark === 'draft' ? t.draft : t.blank}</span>
        <svg viewBox="0 0 24 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
          <path d="M12 0v5M8 5h8M8 24h8m-4 0v5"/>
          <rect x="3" y="7" width="18" height="15" rx="7" fill={isLit(mark) ? 'currentColor' : 'none'}/>
          {isLit(mark) && <path d="m8 14 3 3 5-6" stroke="var(--hk-paper)"/>}
        </svg>
      </li>)}
    </ol>
    <div aria-live="polite" aria-atomic="true">
      {cheering && <><Companion role="qilin" cheer/><span>{t.cheers[count / 5 - 1]}</span></>}
      <strong>{t.locked} {count}/{marks.length}</strong>
    </div>
  </div>;
}

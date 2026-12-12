import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import './trial.css';

type Signal = 'select' | 'lock' | 'next';
type Respond = (kind: Signal) => void;
export type TrialProps = { trial?: Ref<Respond> };

// Compare committed UI state, not button presses. No option ID, verdict or
// score is sent to the scenery. No mounted receiver means no queued effects.
export function useTrialSignal(index: number, picked: ReadonlySet<string>, locked: boolean, live: boolean) {
  const trial = useRef<Respond>(null);
  const prior = useRef({ index, picked, locked, live });
  useEffect(() => {
    const prev = prior.current;
    prior.current = { index, picked, locked, live };
    if (!live || !prev.live) return;
    if (index !== prev.index) {
      if (index === prev.index + 1) trial.current?.('next');
    } else if (locked && !prev.locked) trial.current?.('lock');
    else if (!locked && picked.size && [...picked].some(item => !prev.picked.has(item))) trial.current?.('select');
  }, [index, picked, locked, live]);
  return trial;
}

function Spirit() {
  return <svg className="hk-spirit" viewBox="0 0 24 32" focusable="false">
    <path d="M9 4h6M9 23h6M12 24v5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M12 5C1 5 0 21 12 22C24 21 23 5 12 5Z" fill="currentColor"/>
    <path d="M8 9q2-3 6-2" fill="none" stroke="var(--hk-paper)" strokeLinecap="round"/>
    <path d="M8 13v1m8-1v1m-6 2q2 2 4 0" stroke="var(--hk-nav)" fill="none" strokeWidth="1.4" strokeLinecap="round"/>
  </svg>;
}

function LotusSeal() {
  return <svg className="hk-lotus" viewBox="0 0 64 64" fill="none" stroke="currentColor" focusable="false">
    <circle cx="32" cy="32" r="25" strokeDasharray="34 5.27" strokeWidth="1.5"/>
    <path d="M32 10l3-4-3-4-3 4zM32 54l3 4-3 4-3-4zM10 32l-4-3-4 3 4 3zM54 32l4-3 4 3-4 3z" fill="currentColor"/>
    <path d="M32 44Q20 32 32 18Q44 32 32 44ZM32 44Q18 44 15 28Q28 29 32 44ZM32 44Q46 44 49 28Q36 29 32 44Z"
      strokeWidth="2" strokeLinejoin="round"/>
    <path d="M32 27l3 5-3 5-3-5z" fill="var(--hk-mint)" stroke="none"/>
  </svg>;
}

export function TrialEffects() {
  return <div className="hk-trial" aria-hidden="true">
    {['left', 'right'].map(side => <div key={side} className="hk-trial-edge" data-edge={side}>
      <i className="hk-wisp"/>
      <i className="hk-embers"/>
      <Spirit/>
    </div>)}
  </div>;
}

export function TrialSeals({ trial }: TrialProps) {
  const [pulse, setPulse] = useState<{ kind: Signal; id: number }>();
  useImperativeHandle(trial, () => kind => {
    setPulse(prev => ({ kind, id: (prev?.id ?? 0) + 1 }));
  }, []);
  return <div className="hk-sockets" data-trial-event={pulse?.kind}>
    {['left', 'right'].map(side => <div key={side} className="hk-seal" data-edge={side}>
      <LotusSeal/>
      {pulse && <i key={pulse.id} className="hk-echo" onAnimationEnd={side === 'left'
        ? event => {
          if (event.animationName === 'hk-echo') setPulse(current => current === pulse ? undefined : current);
        } : undefined}/>}
    </div>)}
  </div>;
}

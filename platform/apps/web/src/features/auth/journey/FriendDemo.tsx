import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, Play, Pause } from 'lucide-react';
import { PauseMotionButton } from '@algorithmics/ui';
import { demoCount, demoLines, demoTotal, demoStepMs, type DemoFrame } from './demo';
import type { JourneyCopy } from './copy';

export function FriendDemo({ station, t, locale, calm, paused, unavailable = false, onPause, onFrame }: { station: number; t: JourneyCopy; locale: string; calm: boolean; paused: boolean; unavailable?: boolean; onPause: () => void; onFrame: (frame: DemoFrame | null) => void }) {
  const [count, setCount] = useState(3), [completed, setCompleted] = useState(0), [running, setRunning] = useState(false), [run, setRun] = useState(0);
  const [title, setTitle] = useState(calm ? t.friends[station]! : '');
  const [hidden, setHidden] = useState(false), frozen = useRef(paused);
  frozen.current = paused || hidden;
  const frame = useRef(onFrame); frame.current = onFrame;
  const total = demoTotal(station, count);
  useEffect(() => {
    if (typeof document === 'undefined' || !document.addEventListener) return;
    const visibility = () => setHidden(document.hidden);
    visibility(); document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, []);
  useEffect(() => {
    const text = t.friends[station]!;
    if (calm || typeof Intl.Segmenter !== 'function') { setTitle(text); return; }
    // Thai tone/vowel clusters are never split; the full name is available to AT immediately.
    const parts = Array.from(new Intl.Segmenter(locale, { granularity: 'grapheme' }).segment(text), p => p.segment);
    let length = 0; setTitle('');
    const timer = setInterval(() => { if (frozen.current) return; length++; setTitle(parts.slice(0, length).join('')); if (length >= parts.length) clearInterval(timer); }, 29);
    return () => clearInterval(timer);
  }, [station, t, locale, calm]);
  useEffect(() => { frame.current({ station, count, completed, running, run }); }, [station, count, completed, running, run]);
  useEffect(() => () => frame.current(null), []);
  useEffect(() => {
    if (!running || paused || hidden || unavailable) return;
    if (calm) { setCompleted(total); setRunning(false); return; }
    const timer = setTimeout(() => { const next = completed + 1; setCompleted(next); if (next >= total) setRunning(false); }, demoStepMs(station));
    return () => clearTimeout(timer);
  }, [station, running, completed, total, calm, paused, hidden, unavailable]);
  const change = (delta: number) => { setRunning(false); setCompleted(0); setCount(n => demoCount(n + delta)); };
  return <section className="journey-friend-sheet" aria-labelledby="journey-friend-title">
    <small>{t.concepts[station]}</small><h2 id="journey-friend-title" aria-label={t.friends[station]}><span aria-hidden="true">{title || '\u00a0'}</span></h2>
    <span className="auth-sr-only" role="status">{t.friends[station]}</span>
    <p>{t.friendStories[station]}</p>
    {/* Mok's mist moves, so Mok's panel has its Pause too (gate S #18). */}
    {station === 4 ? <><p>{t.fogClear}</p>{!calm && <PauseMotionButton paused={paused} label={t.pause} onToggle={onPause}/>}</> : <>
      <div className="journey-demo-actions"><div className="journey-stepper" role="group" aria-label={t.number}>
        <button type="button" className="journey-demo-control" aria-label={t.less} aria-disabled={count === 1} onClick={() => { if (count > 1) change(-1); }}><Minus size={18} strokeWidth={2.25} aria-hidden="true"/></button>
        <output aria-label={t.number}>{count}</output>
        <button type="button" className="journey-demo-control" aria-label={t.more} aria-disabled={count === 5} onClick={() => { if (count < 5) change(1); }}><Plus size={18} strokeWidth={2.25} aria-hidden="true"/></button>
      </div>
      <button type="button" className="journey-primary journey-demo-control" disabled={unavailable} aria-disabled={running || unavailable} onClick={() => { if (running || unavailable) return; setRun(n => n + 1); setCompleted(calm ? total : 0); setRunning(!calm); }}><Play size={18} strokeWidth={2.25} aria-hidden="true"/>{running ? t.running : completed ? t.runAgain : t.run}</button>
      {!calm && <button type="button" aria-label={paused ? t.resume : t.pause} onClick={onPause}>{paused ? <Play size={18} strokeWidth={2.25} aria-hidden="true"/> : <Pause size={18} strokeWidth={2.25} aria-hidden="true"/>}</button>}
      </div><p role="status" aria-live="polite" aria-atomic="true">{completed === total ? t.done : running ? station === 3 ? `${t.checking} ${completed + 1} / ${total}` : `${t.running} · ${completed} / ${total}` : t.tryNumber}</p>
      <details className="journey-code-details"><summary>{t.code}</summary>
      <ol className="journey-code" aria-label={t.code}>
        {locale === 'th' && <li className="journey-code-comment">// {t.demoComment}</li>}
        {demoLines(station, count).map((line, i) => <li key={i} data-running={running && i === (station === 2 ? 2 : 1) || undefined}>
          <span aria-hidden="true">{running && i === (station === 2 ? 2 : 1) ? '▶' : completed === total ? '●' : ' '}</span><code>{line}</code>
          <span className="auth-sr-only">{running && i === (station === 2 ? 2 : 1) ? t.running : completed === total ? t.done : ''}</span>
        </li>)}
      </ol>
        <p className="journey-demo-note">{t.demoNote}</p>
      </details>
    </>}
  </section>;
}

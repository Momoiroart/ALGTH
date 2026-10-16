// The line runner (fastx phase 1): step through a program line by line, its variable boxes as CPython held them before
// each line (text keeps its quotes, so '5' and 5 look different), the input tape and what it has printed so far. Every
// state is recorded by scripts/py-run-steps.py; nothing here evaluates Python.
import { useState } from 'react';
import { fill } from '../trace-core.ts';
import type { PyCopy } from '../pysteps/copy.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';

export function CodeBlock({ code, current, label }: { code: string; current?: number; label: string }) {
  const lines = code.replace(/\n$/, '').split('\n');
  return (
    <figure className="py-code" aria-label={label}>
      <ol translate="no" lang="en" dir="ltr">
        {lines.map((text, i) => <li key={i} aria-current={current === i + 1 ? 'step' : undefined}><code>{text || ' '}</code></li>)}
      </ol>
    </figure>
  );
}

export function LineRunner({ code, steps, input = [], t, onStep }: { code: string; steps: readonly PyRunnerStep[]; input?: readonly string[]; t: PyCopy; onStep?: (at: number) => void }) {
  const [at, setAt] = useState(0);
  const state = steps[Math.min(at, steps.length - 1)]!;
  const go = (next: number) => { setAt(next); onStep?.(next); };
  const names = Object.entries(state.vars);
  return (
    <section className="py-runner" aria-label={t.code}>
      <CodeBlock code={code} current={state.line || undefined} label={t.code}/>
      <div className="py-runner-side">
        {input.length > 0 && <div className="py-tape"><h4>{t.input}</h4><ol translate="no" lang="en">{input.map((value, i) => <li key={i}><kbd>{value}</kbd></li>)}</ol></div>}
        <div className="py-boxes"><h4>{t.boxes}</h4>
          {names.length ? <ul translate="no" lang="en" dir="ltr">{names.map(([name, value]) => <li key={name}><span className="py-box-name">{name}</span><span className="py-box-value">{value}</span></li>)}</ul>
            : <p className="trace-help">{t.boxesEmpty}</p>}
        </div>
        <div className="py-output"><h4>{t.output}</h4><pre translate="no" lang="en" dir="ltr">{state.out || t.noOutput}</pre></div>
        <p className="py-runner-now" role="status" aria-live="polite">{state.line ? fill(t.line, { n: state.line }) : t.end}</p>
        <div className="py-runner-controls">
          <button type="button" className="trace-btn" disabled={at === 0} onClick={() => go(at - 1)}>{t.back}</button>
          <button type="button" className="trace-btn primary" disabled={at >= steps.length - 1} onClick={() => go(at + 1)}>{t.forward}</button>
        </div>
      </div>
    </section>
  );
}

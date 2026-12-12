import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, CodeXml, Play, StepForward, Terminal } from 'lucide-react';
import type { Locale } from '../types.ts';
import { practiceIssue, practiceTip, type PracticeTip } from './practiceCoach.ts';
import { GuideArt, type Journey } from './Journey.tsx';
import { journeyCopy } from './journeyCopy.ts';
import { RoomDialog } from './RoomDialog.tsx';
import { executePractice, inspectRun, type Replay, type Subject } from './practiceRun.ts';

const Blocks = lazy(() => import('./PracticeBlocks.tsx'));
const Sprite = lazy(() => import('../blocks/SpriteStage.tsx').then(m => ({ default: m.SpriteStage })));
const notes = new Map<number, string>();
const starter = 'word = "lotus"\nprint(word.upper())\n';

// A tiny editable demonstration, independent of the current question.
function example(language: Subject) {
  if (language === 'python') return 'lanterns = 2 * 3\nprint(lanterns)\n';
  const number = { block: { type: 'math_number', fields: { NUM: 6 } } };
  const block = language === 'scratch'
    ? { type: 'sprite_say', inputs: { MESSAGE: number } }
    : { type: 'text_print', inputs: { TEXT: number } };
  return JSON.stringify({ blocks: { languageVersion: 0, blocks: [{ ...block, x: 12, y: 12 }] }, variables: [] });
}

class PracticeBoundary extends Component<{ children: ReactNode; failure: string }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p role="alert">{this.props.failure}</p> : this.props.children; }
}

// No prompt, exam choice, persistence callback, lesson identifier or marking object is accepted.
export function Practice({ language, locale, question, onDismiss, journey }: {
  journey?: Journey;
  language: Subject; locale: Locale; question: number; onDismiss: () => void;
}) {
  const en = locale === 'en';
  const python = language === 'python';
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState(() => !!journey && !journey.seen('playground'));
  const [tip, setTip] = useState<PracticeTip>();
  const [ran, setRan] = useState(false);
  const [code, setCode] = useState(() => guide ? example(language) : python ? starter : '{}');
  const dismissGuide = () => { journey?.mark('playground'); setGuide(false); };
  const [input, setInput] = useState('');
  const [replay, setReplay] = useState<Replay>();
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  const pending = useRef(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const view = replay && inspectRun(replay);
  const result = replay?.result;
  const trace = en ? 'Execution trace' : 'ลำดับการทำงาน';
  const output = en ? 'Practice output' : 'ผลรันโค้ดฝึก';
  const nothing = en ? 'No output' : 'ไม่มีผลลัพธ์';
  const unavailable = en ? 'Practice unavailable. Close and try again.' : 'เปิดสนามทดลองไม่ได้ ปิดแล้วลองใหม่';
  const waiting = en ? 'Run or step through your code.' : 'กดรันหรือไล่ทีละบรรทัด';
  const progress = en ? 'Running…' : 'กำลังรัน…';
  const error = failed || result?.kind === 'unavailable' ? unavailable
    : !view?.end ? null : result?.kind === 'timeout' ? (en ? 'Time limit reached.' : 'หมดเวลาการรัน') : result?.error;
  // Invalidate a late result without clearing the learner's editable draft.
  useEffect(() => {
    setTip(undefined);
    pending.current = false;
    setRunning(false);
    return () => { generation.current++; };
  }, [question]);

  const invalidate = () => {
    generation.current++;
    pending.current = false;
    setRunning(false);
    setFailed(false);
    setRan(false);
    setReplay(undefined);
  };
  const run = async (step: boolean) => {
    if (pending.current) return;
    if (step && replay && view?.count) {
      setReplay({ ...replay, position: view.end ? 1 : replay.position + 1 });
      return;
    }
    const ticket = ++generation.current;
    pending.current = true;
    setRunning(true);
    setFailed(false);
    setRan(false);
    setReplay(undefined);
    try {
      const next = await executePractice(language, code, input, step);
      if (generation.current === ticket) {
        setReplay(next);
        if (!step && next.result.kind !== 'unavailable') {
          const issue = practiceIssue(next, language);
          setTip(previous => issue ? { issue, repeated: !!previous } : undefined);
          if (guide && !issue) {
            dismissGuide();
            setRan(true);
          }
        }
      }
    } catch {
      if (generation.current === ticket) setFailed(true);
    } finally {
      if (generation.current === ticket) { pending.current = false; setRunning(false); }
    }
  };
  const close = () => { onDismiss(); setOpen(false); };
  const current = view?.rows.at(-1);
  const summary = running ? progress : error === unavailable ? (en ? 'Unavailable · Retry' : 'ไม่พร้อม · ลองใหม่')
    : error ? (en ? 'Check practice code' : 'ตรวจโค้ดฝึก')
    : view ? view.output || nothing : (en ? 'No run yet' : 'ยังไม่ได้รัน');
  const languageName = python ? 'Python' : language === 'scratch' ? 'Scratch' : 'Blockly';
  useEffect(() => {
    const area = editor.current;
    if (!area || !current || !open) return;
    const height = parseFloat(getComputedStyle(area).lineHeight);
    if (!Number.isFinite(height)) return;
    area.scrollTop = Math.max(0, (current.number - 1) * height - area.clientHeight / 2 + height);
  }, [current?.number, open]);
  return <>
    <aside className="hk-practice" aria-label={output}>
      <div>
        <h2><Terminal size={20} aria-hidden="true"/>{output}</h2>
        <span>{en ? 'Does not affect score' : 'ไม่มีผลต่อคะแนน'}</span>
        <pre translate="no" role="status">{summary}</pre>
      </div>
      <div className="hk-preview">
        <h3>{trace}</h3>
        {view?.rows.length ? view.rows.slice(-2).map((row,i) => <pre key={i} translate="no">{row.number}   {row.code}</pre>)
          : <span>{waiting}</span>}
      </div>
      <button type="button" className="hk-open" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <CodeXml aria-hidden="true"/>{en ? 'Open Playground' : 'เปิดสนามทดลอง'}
      </button>
    </aside>
    {open && <RoomDialog practice title={en ? 'Playground' : 'สนามทดลอง'} locale={locale} onClose={close}>
      <p className="hk-separate">{en ? 'Practice won’t change your answer or score.' : 'โค้ดฝึกไม่เปลี่ยนคำตอบหรือคะแนน'}</p>
      <div className="hk-lab" data-advice={tip?.repeated || undefined}>
        <div className="hk-watch">
          <GuideArt pose={tip?.repeated ? 'qilin-peek-advise' : 'qilin-peek'}/>
          <div className="hk-tip" role="status" aria-atomic="true">
            {tip?.repeated ? <p>{practiceTip(tip, locale)}</p> : guide ? <>
              <strong>{journeyCopy[locale].lab}</strong>
              <p>{language === 'scratch' ? journeyCopy[locale].runScratch : journeyCopy[locale].run}</p>
            </> : <p>{waiting}</p>}
          </div>
          {guide && <button type="button" onClick={dismissGuide}>{journeyCopy[locale].skip}</button>}
        </div>
        <div className="hk-panel-label"><b>{languageName}</b>{python && <code>practice.py</code>}</div>
      </div>
      <PracticeBoundary failure={unavailable}>
        {python ? <div className="hk-editor" dir="ltr" translate="no">
          <pre ref={gutter} aria-hidden="true">{code.split('\n').map((_,i) => <span key={i} data-active={current?.number === i+1 || undefined}>{i+1}</span>)}</pre>
          <textarea ref={editor} lang="en" spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off"
            aria-label={en ? 'Practice code' : 'โค้ดฝึก'} value={code}
            onChange={e => { invalidate(); setCode(e.target.value); }}
            onScroll={() => { if (gutter.current && editor.current) gutter.current.scrollTop = editor.current.scrollTop; }}
            onKeyDown={e => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) void run(false); }
            }}/>
        </div> : <Suspense fallback={<p role="status">{en ? 'Loading blocks…' : 'กำลังโหลดบล็อก…'}</p>}>
          <div className="hk-blocks" data-flow="">
            <Blocks look={language} locale={locale} value={code} onChange={value => {
              if (value !== code) { invalidate(); setCode(value); }
            }} onRun={() => void run(false)} debug={current ? { line: current.number, notes } : null}
              errorLine={error ? result?.line : null}/>
          </div>
        </Suspense>}
      </PracticeBoundary>
      {((python && /\binput\s*\(/.test(code)) || (!python && code.includes('text_prompt'))) &&
        <label className="hk-input">{en ? 'Input (one value per line)' : 'ข้อมูลเข้า บรรทัดละหนึ่งค่า'}
          <textarea value={input} rows={2} onChange={e => { invalidate(); setInput(e.target.value); }}/>
        </label>}
      <div className="hk-run">
        <button type="button" disabled={running} onClick={() => void run(false)}><Play aria-hidden="true"/>{en ? 'Run code' : 'รันโค้ด'}</button>
        <button type="button" disabled={running} onClick={() => void run(true)}><StepForward aria-hidden="true"/>{en ? 'Step' : 'ทีละบรรทัด'}</button>
      </div>
      <section className="hk-trace" aria-label={trace}>
        <div className="hk-panel-label"><h3>{trace}</h3>
          {view && replay && view.count > 0 && <span role="status">{en ? 'Step' : 'ขั้นที่'} {replay.position} / {view.count}
            {' · '}{en ? 'Line' : 'บรรทัด'} {current?.number}</span>}
        </div>
        {view?.rows.map((row, i) => <div key={i} aria-current={row === current ? 'step' : undefined}><b>{row.number}</b><code translate="no">{row.code}</code></div>)}
        {view && Object.keys(view.vars).length > 0 && <pre translate="no">{Object.entries(view.vars).map(([key,v]) => key + ' = ' + v).join('\n')}</pre>}
        {view?.frame && <PracticeBoundary failure={unavailable}><Suspense fallback={null}>
          <Sprite compact run={view.frame} label={en ? 'Practice stage' : 'เวทีฝึก'} locale={locale}/>
        </Suspense></PracticeBoundary>}
      </section>
      <div className="hk-output" role="status">
        <strong>{en ? 'Output' : 'ผลลัพธ์'}</strong>
        <pre translate="no">{running ? progress : error || (view ? view.output || nothing : waiting)}</pre>
      </div>
      {ran && <p role="status">{journeyCopy[locale].ran}</p>}
      {(result?.truncated || result?.traceCut) && <p>{en ? 'Only part of the run is shown.' : 'แสดงผลการรันเพียงบางส่วน'}</p>}
      <button type="button" className="hk-return" onClick={close}>
        <ChevronLeft aria-hidden="true"/>{en ? `Return to question ${question}` : `กลับไปข้อ ${question}`}
      </button>
    </RoomDialog>}
  </>;
}

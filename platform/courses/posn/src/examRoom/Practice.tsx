import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ChevronLeft, CodeXml, Maximize2, Minimize2, Pause, Play,
  RotateCcw, SkipBack, SkipForward, StepForward, Terminal,
} from 'lucide-react';
import type { Locale } from '../types.ts';
import { practiceIssue, practiceTip, type PracticeTip } from './practiceCoach.ts';
import { GuideArt, type Journey } from './Journey.tsx';
import { journeyCopy } from './journeyCopy.ts';
import { RoomDialog } from './RoomDialog.tsx';
import { countSteps, executePractice, inspectRun, type Replay, type Subject } from './practiceRun.ts';

const Blocks = lazy(() => import('./PracticeBlocks.tsx'));
const Sprite = lazy(() => import('../blocks/SpriteStage.tsx').then(m => ({ default: m.SpriteStage })));
const starter = 'word = "lotus"\nprint(word.upper())\n';
const STEP_MS = 700;
const CALM_STEP_MS = 900;

type SheetMode = 'closed' | 'drawer' | 'fullscreen';

// A tiny editable demonstration, independent of the current question.
function example(language: Subject) {
  if (language === 'python') return 'lanterns = 2 * 3\nprint(lanterns)\n';
  const number = { block: { type: 'math_number', fields: { NUM: 6 } } };
  const block = language === 'scratch'
    ? { type: 'sprite_say', inputs: { MESSAGE: number } }
    : { type: 'text_print', inputs: { TEXT: number } };
  return JSON.stringify({ blocks: { languageVersion: 0, blocks: [{ ...block, x: 12, y: 12 }] }, variables: [] });
}

function isCalmMotion() {
  if (typeof window === 'undefined') return false;
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    || document.documentElement.matches('[data-lite],[data-reduced],[data-motion="calm"]');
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
  const [mode, setMode] = useState<SheetMode>('closed');
  const open = mode !== 'closed';
  const fullscreen = mode === 'fullscreen';
  const [guide, setGuide] = useState(() => !!journey && !journey.seen('playground'));
  const [tip, setTip] = useState<PracticeTip>();
  const [ran, setRan] = useState(false);
  const [code, setCode] = useState(() => guide ? example(language) : python ? starter : '{}');
  const dismissGuide = () => { journey?.mark('playground'); setGuide(false); };
  const [input, setInput] = useState('');
  const [replay, setReplay] = useState<Replay>();
  const [autoPlaying, setAutoPlaying] = useState(false);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const generation = useRef(0);
  const pending = useRef(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const traceList = useRef<HTMLOListElement>(null);

  const view = useMemo(() => (replay ? inspectRun(replay) : undefined), [replay]);
  const result = replay?.result;
  const current = view?.current;
  const changedSet = useMemo(() => new Set(view?.changedVars ?? []), [view?.changedVars]);
  const debugNotes = useMemo(() => {
    const map = new Map<number, string>();
    if (!view) return map;
    for (const row of view.rows) {
      const parts = [
        ...row.changes.map(c => (c.removed ? `${c.name} -` : `${c.name} = ${c.value}`)),
        ...(row.printed ? [row.printed] : []),
      ];
      if (parts.length) map.set(row.number, parts.join(', ').slice(0, 48));
    }
    return map;
  }, [view]);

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
    setAutoPlaying(false);
    pending.current = false;
    setRunning(false);
    return () => { generation.current++; };
  }, [question]);

  const invalidate = () => {
    generation.current++;
    pending.current = false;
    setAutoPlaying(false);
    setRunning(false);
    setFailed(false);
    setRan(false);
    setReplay(undefined);
  };

  const stepTo = (nextPos: number, keepPlaying = false) => {
    if (!keepPlaying) setAutoPlaying(false);
    setReplay(prev => {
      if (!prev) return prev;
      const total = countSteps(prev.result);
      if (!total) return prev;
      const clamped = Math.max(1, Math.min(nextPos, total));
      return { ...prev, position: clamped, reached: Math.max(prev.reached ?? prev.position, clamped) };
    });
  };

  const resetSteps = () => {
    setAutoPlaying(false);
    setReplay(prev => (prev && countSteps(prev.result) > 0 ? { ...prev, position: 1, reached: 1 } : prev));
  };

  const togglePlay = () => {
    if (autoPlaying) {
      setAutoPlaying(false);
      return;
    }
    if (!replay || !view?.count) return;
    if (view.end) {
      setReplay(prev => (prev ? { ...prev, position: 1, reached: Math.max(prev.reached ?? 1, 1) } : prev));
    }
    setAutoPlaying(true);
  };

  useEffect(() => {
    if (!autoPlaying || !replay || !open) return;
    const total = countSteps(replay.result);
    if (replay.position >= total) {
      setAutoPlaying(false);
      return;
    }
    const timer = setTimeout(() => {
      stepTo(replay.position + 1, true);
    }, isCalmMotion() ? CALM_STEP_MS : STEP_MS);
    return () => clearTimeout(timer);
  }, [autoPlaying, replay, open]);

  const run = async (step: boolean) => {
    if (pending.current) return;
    setAutoPlaying(false);
    if (step && replay && view?.count) {
      if (view.end) {
        setReplay({ ...replay, position: 1, reached: 1 });
      } else {
        const nextPos = replay.position + 1;
        setReplay({ ...replay, position: nextPos, reached: Math.max(replay.reached ?? replay.position, nextPos) });
      }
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

  const close = () => {
    setAutoPlaying(false);
    onDismiss();
    setMode('closed');
  };
  const toggleFullscreen = () => setMode(prev => (prev === 'fullscreen' ? 'drawer' : 'fullscreen'));
  const handleEscape = () => {
    if (fullscreen) setMode('drawer');
    else close();
  };

  const summary = running ? progress : error === unavailable ? (en ? 'Unavailable · Retry' : 'ไม่พร้อม · ลองใหม่')
    : error ? (en ? 'Check practice code' : 'ตรวจโค้ดฝึก')
    : view ? view.output || nothing : (en ? 'No run yet' : 'ยังไม่ได้รัน');
  const languageName = python ? 'Python' : language === 'scratch' ? 'Scratch' : 'Blockly';
  const varEntries = view ? Object.entries(view.vars) : [];
  const printWord = language === 'scratch' ? (en ? 'Said' : 'พูด') : (en ? 'Printed' : 'พิมพ์');

  useEffect(() => {
    const area = editor.current;
    if (!area || !current || !open) return;
    const height = parseFloat(getComputedStyle(area).lineHeight);
    if (!Number.isFinite(height)) return;
    area.scrollTop = Math.max(0, (current.number - 1) * height - area.clientHeight / 2 + height);
  }, [current?.number, open]);

  useEffect(() => {
    const box = traceList.current;
    if (!box || !current || !open) return;
    const row = box.children[current.step - 1] as HTMLElement | undefined;
    if (!row) return;
    if (row.offsetTop < box.scrollTop) box.scrollTop = row.offsetTop;
    else if (row.offsetTop + row.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = row.offsetTop + row.offsetHeight - box.clientHeight;
    }
  }, [current?.step, open, fullscreen]);

  const fsButtonLabel = fullscreen
    ? (en ? 'Back to drawer' : 'ย่อกลับแถบข้าง')
    : (en ? 'Fullscreen' : 'เต็มจอ');

  return <>
    <aside className="hk-practice" aria-label={output}>
      <div>
        <h2><Terminal size={20} aria-hidden="true"/>{output}</h2>
        <span>{en ? 'Does not affect score' : 'ไม่มีผลต่อคะแนน'}</span>
        <pre translate="no" role="status">{summary}</pre>
      </div>
      <div className="hk-preview">
        <h3>{trace}</h3>
        {view?.rows.length ? view.rows.slice(-2).map((row, i) => <pre key={i} translate="no">{row.number}   {row.code}</pre>)
          : <span>{waiting}</span>}
      </div>
      <button type="button" className="hk-open" aria-haspopup="dialog" onClick={() => setMode('drawer')}>
        <CodeXml aria-hidden="true"/>{en ? 'Open Playground' : 'เปิดสนามทดลอง'}
      </button>
    </aside>
    {open && <RoomDialog
      practice
      fullscreen={fullscreen}
      title={en ? 'Playground' : 'สนามทดลอง'}
      subtitle={<p className="hk-separate">{en ? 'Practice won’t change your answer or score.' : 'โค้ดฝึกไม่เปลี่ยนคำตอบหรือคะแนน'}</p>}
      headerAction={
        <button type="button" className="hk-fs-toggle" data-action="fullscreen" aria-pressed={fullscreen}
          onClick={toggleFullscreen} aria-label={fsButtonLabel} title={fsButtonLabel}>
          {fullscreen ? <Minimize2 aria-hidden="true"/> : <Maximize2 aria-hidden="true"/>}
          <span>{fsButtonLabel}</span>
        </button>
      }
      locale={locale}
      onEscape={handleEscape}
      onClose={close}>
      <div className="hk-practice-body">
        <div className="hk-practice-work">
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
            <div className="hk-panel-label">
              <b>{languageName}</b>
              {python && <code>practice.py</code>}
              {current && <span className="hk-line-badge">{en ? `Line ${current.number}` : `บรรทัด ${current.number}`}</span>}
            </div>
          </div>
          <PracticeBoundary failure={unavailable}>
            {python ? <div className="hk-editor" dir="ltr" translate="no">
              <pre ref={gutter} aria-hidden="true">{code.split('\n').map((_, i) => (
                <span key={i} data-active={current?.number === i + 1 || undefined}>{i + 1}</span>
              ))}</pre>
              <textarea ref={editor} lang="en" spellCheck={false} autoCapitalize="off" autoCorrect="off" wrap="off"
                aria-label={en ? 'Practice code' : 'โค้ดฝึก'} value={code}
                onChange={e => { invalidate(); setCode(e.target.value); }}
                onScroll={() => { if (gutter.current && editor.current) gutter.current.scrollTop = editor.current.scrollTop; }}
                onKeyDown={e => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); if (!e.repeat) void run(false); }
                }}/>
            </div> : <Suspense fallback={<p role="status">{en ? 'Loading blocks…' : 'กำลังโหลดบล็อก…'}</p>}>
              <div className="hk-blocks" data-flow="">
                <Blocks look={language} locale={locale} value={code}
                  fullscreen={fullscreen}
                  onToggleFullscreen={toggleFullscreen}
                  onChange={value => {
                    if (value !== code) { invalidate(); setCode(value); }
                  }}
                  onRun={() => void run(false)}
                  debug={current ? { line: current.number, notes: debugNotes } : null}
                  errorLine={error ? result?.line : null}/>
              </div>
            </Suspense>}
          </PracticeBoundary>
          {((python && /\binput\s*\(/.test(code)) || (!python && code.includes('text_prompt'))) &&
            <label className="hk-input">{en ? 'Input (one value per line)' : 'ข้อมูลเข้า บรรทัดละหนึ่งค่า'}
              <textarea value={input} rows={2} onChange={e => { invalidate(); setInput(e.target.value); }}/>
            </label>}
        </div>

        <div className="hk-practice-inspect">
          <div className="hk-run">
            <button type="button" disabled={running} onClick={() => void run(false)}>
              <Play aria-hidden="true"/>{en ? 'Run code' : 'รันโค้ด'}
            </button>
            <button type="button" disabled={running} onClick={() => void run(true)}>
              <StepForward aria-hidden="true"/>{en ? 'Step' : 'ทีละบรรทัด'}
            </button>
          </div>

          {view && replay && view.count > 0 && (
            <div className="hk-stepper" role="group" aria-label={en ? 'Step controls' : 'ควบคุมทีละขั้น'}>
              <div className="hk-stepper-head">
                <span className="hk-stepper-status" role="status">
                  {en ? `Step ${view.position} / ${view.count} · Line ${current?.number ?? '-'}`
                    : `ขั้นที่ ${view.position} / ${view.count} · บรรทัด ${current?.number ?? '-'}`}
                </span>
              </div>
              <div className="hk-stepper-btns">
                <button type="button" data-step="prev" disabled={view.position <= 1}
                  onClick={() => stepTo(view.position - 1)}>
                  <SkipBack aria-hidden="true"/><span>{en ? 'Prev' : 'ก่อนหน้า'}</span>
                </button>
                <button type="button" data-step="next" disabled={view.end}
                  onClick={() => stepTo(view.position + 1)}>
                  <SkipForward aria-hidden="true"/><span>{en ? 'Next' : 'ถัดไป'}</span>
                </button>
                <button type="button" data-step="play" aria-pressed={autoPlaying}
                  disabled={view.count <= 1} onClick={togglePlay}>
                  {autoPlaying ? <Pause aria-hidden="true"/> : <Play aria-hidden="true"/>}
                  <span className="hk-play-swap">
                    <span data-on={autoPlaying || undefined} aria-hidden={!autoPlaying || undefined}>
                      {en ? 'Pause' : 'หยุดชั่วคราว'}
                    </span>
                    <span data-on={!autoPlaying || undefined} aria-hidden={autoPlaying || undefined}>
                      {en ? 'Auto-play' : 'เล่นอัตโนมัติ'}
                    </span>
                  </span>
                </button>
                <button type="button" data-step="reset" disabled={view.position <= 1 && !autoPlaying}
                  onClick={resetSteps}>
                  <RotateCcw aria-hidden="true"/><span>{en ? 'Reset' : 'เริ่มใหม่'}</span>
                </button>
              </div>
            </div>
          )}

          {varEntries.length > 0 && (
            <section className="hk-vars" aria-label={en ? 'Variables' : 'ค่าตัวแปร'}>
              <h3>{en ? 'Variables' : 'ตัวแปรปัจจุบัน'}</h3>
              <ul className="hk-var-list">
                {varEntries.map(([name, val]) => {
                  const isChanged = changedSet.has(name);
                  return (
                    <li key={name} className="hk-var-chip" data-changed={isChanged ? 'true' : undefined}>
                      <code translate="no" dir="ltr">{name} = {val}</code>
                      {isChanged && <span className="hk-var-badge">{en ? 'updated' : 'เปลี่ยน'}</span>}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {view?.frame && (
            <div className="hk-stage-wrap">
              <PracticeBoundary failure={unavailable}><Suspense fallback={null}>
                <Sprite compact run={view.frame} label={en ? 'Practice stage' : 'เวทีฝึก'} locale={locale}/>
              </Suspense></PracticeBoundary>
            </div>
          )}

          <section className="hk-trace" aria-label={trace}>
            <div className="hk-panel-label">
              <h3>{trace}</h3>
              {view && view.count > 0 && (
                <span>{en ? `${view.history.length} of ${view.count} lines` : `แสดง ${view.history.length} / ${view.count} ขั้น`}</span>
              )}
            </div>
            {view && view.history.length > 0 ? (
              <ol className="hk-trace-list" ref={traceList}>
                {view.history.map(row => {
                  const isCurrent = row.step === current?.step;
                  const isAhead = current ? row.step > current.step : false;
                  return (
                    <li key={row.step} data-ahead={isAhead ? 'true' : undefined} data-kind={row.kind}>
                      <button type="button" className="hk-trace-row"
                        aria-current={isCurrent ? 'step' : undefined}
                        onClick={() => stepTo(row.step)}>
                        <span className="hk-trace-step">{row.step}</span>
                        <span className="hk-trace-ln">{en ? `L${row.number}` : `บ.${row.number}`}</span>
                        <code className="hk-trace-code" translate="no" dir="ltr">{row.code || '—'}</code>
                        {(row.changes.length > 0 || row.printed || row.kind) && (
                          <span className="hk-trace-effects">
                            {row.changes.map((c, idx) => (
                              <code key={idx} className="hk-trace-chip" data-chip="var" translate="no" dir="ltr">
                                {c.removed ? `${c.name} (${en ? 'removed' : 'ลบ'})` : `${c.name} = ${c.value}`}
                              </code>
                            ))}
                            {row.printed && (
                              <span className="hk-trace-chip" data-chip="out">
                                {printWord}: <code translate="no" dir="ltr">{row.printed}</code>
                              </span>
                            )}
                            {row.kind && (
                              <span className="hk-trace-chip" data-chip="err">
                                {row.kind === 'timeout' ? (en ? 'Time limit' : 'หมดเวลา') : (en ? 'Error' : 'ผิดพลาด')}
                              </span>
                            )}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="hk-trace-empty">{waiting}</p>
            )}
          </section>

          <div className="hk-output" data-error={error ? 'true' : undefined} role="status">
            <strong>{en ? 'Output' : 'ผลลัพธ์'}</strong>
            <pre translate="no" dir="ltr">{running ? progress : error || (view ? view.output || nothing : waiting)}</pre>
          </div>
          {ran && <p className="hk-notice" role="status">{journeyCopy[locale].ran}</p>}
          {(result?.truncated || result?.traceCut) && (
            <p className="hk-notice">{en ? 'Only part of the run is shown.' : 'แสดงผลการรันเพียงบางส่วน'}</p>
          )}
          <button type="button" className="hk-return" onClick={close}>
            <ChevronLeft aria-hidden="true"/>{en ? `Return to question ${question}` : `กลับไปข้อ ${question}`}
          </button>
        </div>
      </div>
    </RoomDialog>}
  </>;
}

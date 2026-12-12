import { createPortal } from 'react-dom';
import { useId, useRef, useState, type ReactNode, type Ref } from 'react';
import { ChevronLeft, ChevronRight, List, LockKeyhole } from 'lucide-react';
import type { Locale } from '../types.ts';
import type { PyStep, PyStepsLesson, PyOption } from '../pysteps/types.ts';
import { useMedia } from '../components/useMedia.ts';
import { Prose } from '../components/Prose.tsx';
import { ExamFigure } from './ExamFigure.tsx';
import { RoomDialog, useTapGuard } from './RoomDialog.tsx';
import { Practice } from './Practice.tsx';
import { SidePanels } from './SidePanels.tsx';
import { useTrialSignal } from './TrialEffects.tsx';
import { journeyCopy } from './journeyCopy.ts';
import { Coach, Lanterns, type Journey } from './Journey.tsx';
import './room.css';
import './art.css';
import './practice.css';

export interface ExamRoomConfig {
  journey?: Journey;
  slimSlot?: HTMLElement | null;
  set: number;
  map: ReactNode;
  languagePicker: ReactNode;
  pausedNote: string;
}

type Props = {
  config: ExamRoomConfig; language: PyStepsLesson['language']; locale: Locale;
  headingRef: Ref<HTMLHeadingElement>; step: PyStep; options: readonly PyOption[];
  index: number; total: number; picked: ReadonlySet<string>; onPick: (value: Set<string>) => void;
  locked?: { choice: string; correct: boolean | null }; frozen: boolean; unmarked: boolean;
  busy: boolean; problem: string; closed: boolean; paused: boolean; finished: boolean;
  reviewSaved?: boolean;
  onConfirm: () => Promise<boolean>; onNext: () => void; onShow: (index: number) => void;
  marks: readonly ('right' | 'wrong' | 'unmarked' | 'draft' | undefined)[];
};
const subject = { python: 'Python', scratch: 'Scratch', blockly: 'Blockly' };

export default function ExamRoom(props: Props) {
  const { config, language, locale, step, options, index, total, picked, locked, busy,
    closed, frozen, unmarked, finished, paused, problem } = props;
  const en = locale === 'en';
  const [list, setList] = useState(false);
  const [saveGuide, showSaveGuide] = useState(() => paused && config.journey && !config.journey.seen('paused-set'));
  const group = useId();
  const protect = useTapGuard();
  const sending = useRef(false);
  const question = index + 1;
  const last = question === total;
  const choice = locked?.choice ?? [...picked][0];
  const live = !closed && !finished && !paused;
  const trial = useTrialSignal(index, picked, !!locked, live);
  const lockedText = paused || unmarked || locked?.correct === null
    ? (en ? 'Saved · Not scored' : 'บันทึกแล้ว · ไม่คิดคะแนน')
    : locked?.correct ? (en ? 'Correct · Locked' : 'ถูก · ล็อกแล้ว') : (en ? 'Incorrect · Locked' : 'ผิด · ล็อกแล้ว');
  const status = closed ? (en ? 'This test is closed.' : 'ปิดรับคำตอบแล้ว')
    : locked ? lockedText : finished ? (en ? 'Unanswered' : 'ไม่ได้ตอบ')
    : choice ? (en ? `${choice.toUpperCase()} selected` : `เลือก ${choice.toUpperCase()} แล้ว`)
    : (en ? 'No answer selected' : 'ยังไม่ได้เลือกคำตอบ');
  const advance = frozen || closed;
  const review = finished || closed || props.reviewSaved;
  const action = busy ? (en ? 'Please wait…' : 'กรุณารอสักครู่…')
    : !advance ? (en ? 'Confirm answer' : 'ยืนยันคำตอบ')
    : review ? (en ? 'View summary' : 'ดูสรุป')
    : !last ? (en ? 'Next question' : 'ข้อถัดไป')
    : paused ? journeyCopy[locale].save : (en ? 'Mark my test' : 'ตรวจข้อสอบทั้งชุด');
  const submit = async () => {
    if (sending.current || busy || (!advance && !choice)) return;
    protect.arm();
    if (review) { props.onShow(total); return; }
    if (advance) { props.onNext(); return; }
    sending.current = true;
    try { await props.onConfirm(); } finally { sending.current = false; }
  };
  const detail = step.prompt[locale] || step.prompt.en;
  const prompt = step.task?.goal[locale] || detail;
  const topic = step.task?.chip[locale] || step.task?.chip.en;
  const origin = step.source?.[locale] || step.source?.en;
  const position = en ? `Question ${question} of ${total}` : `ข้อ ${question} จาก ${total}`;
  // The compact host dedicates only 23px to progress. Keep the 48px control on the paper.
  const compactBar = useMedia('(max-width: 820px)');
  const listButton = <button type="button" className="hk-list" onClick={() => setList(true)} aria-haspopup="dialog"
    aria-label={en ? 'All questions' : 'ข้อสอบทุกข้อ'} disabled={busy}>
    <List aria-hidden="true"/>{!config.slimSlot && <span>{en ? 'All items' : 'ทุกข้อ'}</span>}
  </button>;
  const pictures = [...(step.media ? [step.media] : []), ...(step.additionalMedia ?? [])];
  const compact = options.every(o => !o.media && !o.code && !o.text?.[locale].includes('\n') && (o.text?.[locale].length ?? 0) <= 14);
  const names = en
    ? { unmarked: 'Saved', right: 'Correct', wrong: 'Incorrect', draft: 'Draft', empty: 'Blank' }
    : { unmarked: 'บันทึกแล้ว', right: 'ถูก', wrong: 'ผิด', draft: 'รอยืนยัน', empty: 'ว่าง' };
  return <div className="hk-room" lang={locale} data-testid="exam-room"
    onClickCapture={protect.capture} onKeyDownCapture={protect.key}>
    {config.slimSlot ? createPortal(<>
      <span data-lesson-current={question} data-lesson-total={total} aria-label={position}>{question}/{total}</span>
      {!compactBar && listButton}
    </>, config.slimSlot) : <header className="hk-head" data-trial-live={live || undefined}>
      {config.map}
      <span className="hk-emblem" aria-hidden="true"/>
      <b>HKICO</b>
      <span className="hk-road">{en ? 'The Scholar’s Road' : 'เส้นทางสอบหลวง'}</span>
      <div className="hk-lang">{config.languagePicker}</div>
      {listButton}
    </header>}
    <div className="hk-desk">
      <SidePanels trial={trial}/>
      <div className="hk-stack">
        {/* RankCompanion observes this anchor through the question-to-report transition. */}
        {config.slimSlot && <div className="hk-head hk-rank-anchor" data-trial-live={live || undefined}/>}
        <article className="hk-sheet" aria-labelledby={group}>
          <div className="hk-folio"><b>{subject[language]}</b>
            <strong>{en ? 'Set' : 'ชุดที่'} {config.set}</strong>
            {!config.slimSlot && <span>{position}</span>}
            {topic && <div className="hk-topic">{topic}</div>}
            {config.slimSlot && compactBar && listButton}
          </div>
          {paused && <p role="note">{config.pausedNote}</p>}
          {origin && <div className="hk-provenance">
            <strong>{en ? 'Source' : 'ที่มา'}</strong> {origin}
          </div>}
          <h1 ref={props.headingRef} id={group} tabIndex={-1}>
            <span className={topic ? 'hk-sr' : undefined}>{question}. </span><span><Prose text={prompt}/></span>
          </h1>
          {detail && detail.trim() !== prompt.trim() && detail.trim() !== topic?.trim() &&
            <p className="hk-context"><Prose text={detail}/></p>}
          {pictures.map((media, i) => <ExamFigure key={media.src + i} media={media} locale={locale} onDismiss={protect.arm}/>)}
          {step.task && step.task.steps.length > 0 && <section className="hk-instructions">
            <h2>{en ? 'Instructions' : 'วิธีทำ'}</h2>
            <ol>{step.task.steps.map((s,i) => <li key={i}><Prose text={s[locale] || s.en}/></li>)}</ol>
          </section>}
          <fieldset disabled={busy || frozen || closed}>
            <legend>{en ? 'Choose one answer' : 'เลือกคำตอบเดียว'}
              {unmarked && !paused && <span> · {en ? 'Not scored' : 'ไม่คิดคะแนน'}</span>}
            </legend>
            <div className="hk-options" data-compact={compact || undefined}>
              {options.map(option => {
                const letter = option.id.toUpperCase();
                const label = option.text?.[locale];
                return <div className="hk-option" key={option.id} data-picked={choice === option.id || undefined}>
                  <label>
                    <input type="radio" name={group} value={option.id} data-testid={`choice-${option.id}`}
                      checked={choice === option.id} onChange={() => props.onPick(new Set([option.id]))}/>
                    <span className="hk-letter">{letter}</span>
                    <span className="hk-value">
                      {label && label.trim() !== letter && <Prose text={label}/>}
                      {option.code && <code>{option.code}</code>}
                      {option.media && <img src={option.media.src} alt={option.media.alt[locale]} width={option.media.width} height={option.media.height}/>}
                      {option.description && <span className="hk-sr">{option.description[locale]}</span>}
                    </span>
                  </label>
                </div>;
              })}
            </div>
          </fieldset>
          {options.some(o => o.media) && <div className="hk-option-zoom">
            {options.map(o => o.media && <ExamFigure key={o.id} media={o.media} locale={locale}
              option={o.id.toUpperCase()} onDismiss={protect.arm}/>)}
          </div>}
          {problem && <p role="alert">{problem}</p>}
          <Lanterns marks={props.marks} index={index} locale={locale} active={!closed && !finished}/>
          {saveGuide && !review && (index === 0 || last) &&
            <Coach locale={locale} onSkip={() => { config.journey?.mark('paused-set'); showSaveGuide(false); }}>
              {journeyCopy[locale].heldGuide}
            </Coach>}
          <footer className="hk-actions">
            <div role="status" data-testid="question-status">
              <strong>{status}</strong>
              {!advance && <span>{en ? 'Editable until confirmed' : 'เปลี่ยนได้ก่อนยืนยัน'}</span>}
            </div>
            <button type="button" disabled={!index || busy} onClick={() => { protect.arm(); props.onShow(index - 1); }}>
              <ChevronLeft aria-hidden="true"/>{en ? 'Previous' : 'ข้อก่อนหน้า'}
            </button>
            <button type="button" className="hk-primary" data-testid={advance ? 'test-next' : 'question-check'}
              disabled={busy || (!advance && !choice)} onClick={() => void submit()}>
              {advance ? <ChevronRight aria-hidden="true"/> : <LockKeyhole aria-hidden="true"/>}{action}
            </button>
          </footer>
        </article>
        <Practice journey={config.journey} language={language} locale={locale} question={question} onDismiss={protect.arm}/>
      </div>
    </div>
    {list && <RoomDialog title={en ? 'All questions' : 'ข้อสอบทุกข้อ'} locale={locale}
      onClose={() => { setList(false); protect.arm(); }}>
      <p>{en ? 'Locked' : 'ยืนยันแล้ว'} {props.marks.filter(m => m && m !== 'draft').length} / {total}
        {paused && (en ? ' · Not scored' : ' · ไม่คิดคะแนน')}</p>
      <div className="hk-index">
        {props.marks.map((mark,i) => {
          const note = names[mark ?? 'empty'];
          return <button key={i} type="button" aria-current={index === i ? 'step' : undefined}
            aria-label={`${en ? 'Question' : 'ข้อ'} ${i + 1} ${note}`}
            onClick={() => { setList(false); protect.arm(); props.onShow(i); }}>
            {i + 1}<span>{note}</span>
          </button>;
        })}
      </div>
      <button type="button" onClick={() => { setList(false); protect.arm(); props.onShow(total); }}>
        {en ? 'View summary' : 'ดูสรุป'}
      </button>
    </RoomDialog>}
  </div>;
}

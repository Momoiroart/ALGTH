import { useEffect, useRef, useState, type Ref } from 'react';
import { Check, BookmarkCheck, CircleDashed, BookOpen, ScrollText, LockKeyhole, ChevronRight } from 'lucide-react';
import type { Locale } from '../types.ts';
import type { ExamRoomConfig } from './ExamRoom.tsx';
import { SidePanels } from './SidePanels.tsx';
import { Coach, Companion, GuideArt, Lanterns, subjects, type Journey, type Mark, type Subject } from './Journey.tsx';
import { journeyCopy } from './journeyCopy.ts';
import { useTapGuard } from './RoomDialog.tsx';
import './room.css';
import './art.css';
import './journey.css';

type Hall = {
  config: ExamRoomConfig; locale: Locale; language: Subject; questions: number;
  paused: boolean; journey: Journey; headingRef: Ref<HTMLHeadingElement>;
};
type Report = {
  score: number | null; total: number; best: number | null; finished: boolean; savedAll: boolean;
  marks: readonly Mark[]; busy: boolean; problem: string;
  review: (index: number) => void; submit: () => Promise<void>; restart: () => Promise<void>;
};

type Entry = { destination: 'start' | 'resume' | 'summary' | 'result'; enter: () => void };

export default function TrialHall(props: Hall & (Entry | { report: Report })) {
  const { config, locale, language } = props;
  const t = journeyCopy[locale];
  const title = subjects[language] + ' · ' + t.set + ' ' + config.set;
  const guard = useTapGuard();
  return <div className="hk-room hk-hall" lang={locale} onClickCapture={guard.capture} onKeyDownCapture={guard.key}>
    {!config.slimSlot && <header className="hk-hall-bar">
      {config.map}<b>HKICO</b>
      <span className="hk-road">{t.road}</span><div className="hk-lang">{config.languagePicker}</div>
    </header>}
    <div className="hk-desk">
      <SidePanels/>
      {'enter' in props
        ? <Arrival {...props} title={title}/>
        : <Proclamation {...props} title={title}/>}
    </div>
  </div>;
}

function Arrival({ journey, locale, language, questions, title, paused, destination, enter }: Hall & Entry & { title: string }) {
  const t = journeyCopy[locale];
  const [scene, setScene] = useState<'course' | 'sample-lock' | 'gate'>('gate');
  const [route, setRoute] = useState(language);
  const heading = useRef<HTMLHeadingElement>(null);
  const gate = scene === 'gate';
  const action = { start: t.start, resume: t.resume, summary: t.summary, result: t.result }[destination];
  const message = { start: t.goal(questions), resume: t.resumeNote, summary: t.summaryNote, result: t.resultNote }[destination];
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }, [scene]);
  function advance() {
    if (scene === 'gate') return;
    journey.mark(scene);
    setScene(scene === 'course' ? 'sample-lock' : 'gate');
  }
  return <>
    <div key={scene} className="hk-clouds" aria-hidden="true">
      {[0, 1].map(side => <svg key={side} viewBox="0 0 420 200" fill="currentColor">
        <path d="M0 166V50q36-62 91 2 59-61 111 13 62-11 77 54 79-3 128 52Q229 206 0 166Z"/>
        <path d="M0 102q60-82 117 5c-63-60-72 63 26 20 50-22 67-4 86 17q-39-26-82 1-90 39-147-5Z" fill="var(--hk-paper)"/>
      </svg>)}
    </div>
    {gate && <div className="hk-sage"><GuideArt pose="sage-guide-lg"/></div>}
    <section key={'page-' + scene} className="hk-scroll hk-gate" data-scene={scene}>
      <h1 ref={heading} tabIndex={-1}>{gate ? title : scene === 'course' ? t.welcome : t.sample}</h1>
      {!gate && <strong>{title}</strong>}
      {paused && <p className="hk-ink-note">{t.held}</p>}
      {scene === 'course' && <>
        <Coach locale={locale} onSkip={() => setScene('gate')}>{t.routes}</Coach>
        <div className="hk-routes">
          {(Object.keys(subjects) as Subject[]).map(id =>
            <button type="button" key={id} aria-pressed={route === id} onClick={() => setRoute(id)}>{subjects[id]}</button>)}
        </div>
        <div className="hk-first-stop">{t.first} {journey.firstStop(route, locale)}</div>
        <button type="button" className="hk-go" onClick={advance}>{t.here} {title}<ChevronRight aria-hidden="true"/></button>
      </>}
      {scene === 'sample-lock' && <Rehearsal locale={locale} next={advance}/>}
      {gate && <div className="hk-mission">
        <div className="hk-speech"><strong>{t.gate}</strong><p>{message}</p></div>
      </div>}
      {gate && <button type="button" className="hk-go" onClick={enter}>{action}</button>}
      {gate && destination === 'start' && <button type="button" className="hk-warmup"
        onClick={() => setScene(journey.seen('course') ? 'sample-lock' : 'course')}>{t.warmup}</button>}
    </section>
  </>;
}

// Team-written counting puzzle. No access to a paper, learner, lock callback, or runner.
function Rehearsal({ locale, next }: { locale: Locale; next: () => void }) {
  const t = journeyCopy[locale];
  const [pick, choose] = useState<number>();
  const [locked, lock] = useState(false);
  return <>
    <Coach locale={locale} onSkip={next}>{t.safe}</Coach>
    <p>{t.prompt}</p>
    <div className="hk-routes">
      {[4, 6, 8].map(n => <button key={n} type="button" disabled={locked}
        aria-pressed={pick === n} onClick={() => choose(n)}>{n} {t.unit}</button>)}
    </div>
    {!locked ? <button type="button" className="hk-go" disabled={!pick} onClick={() => lock(true)}>
      <LockKeyhole aria-hidden="true"/>{t.lock}
    </button> : <>
      <div role="status" className="hk-demo-light">
        <Companion role="qilin"/>
        <div><strong>{pick === 6 ? t.right : t.wrong}</strong><p>{t.explain}</p></div>
      </div>
      {pick !== 6 && <button type="button" onClick={() => { choose(undefined); lock(false); }}>{t.retry}</button>}
      <button type="button" className="hk-go" onClick={next}>{t.continue}</button>
    </>}
  </>;
}

const markIcons = { right: Check, wrong: BookOpen, blank: CircleDashed, unmarked: BookmarkCheck, draft: CircleDashed };

function Proclamation({ locale, paused, title, journey, headingRef, report }: Hall & { title: string; report: Report }) {
  const t = journeyCopy[locale];
  const { marks, score, total, best, finished, savedAll, busy, problem } = report;
  const [confirm, setConfirm] = useState(false);
  const [guide, setGuide] = useState(() => !journey.seen(paused ? 'paused-set' : 'result'));
  const sealed = paused ? savedAll && !problem && !busy : finished && score !== null;
  const firstMiss = marks.findIndex(m => m === 'wrong' || m === 'blank');
  const open = marks.findIndex(m => m === 'blank' || m === 'draft');
  const names = { right: t.correct, wrong: t.review, unmarked: paused ? t.saved : t.unmarked, blank: t.blank, draft: t.draft };
  const dismiss = () => {
    journey.mark(paused ? 'paused-set' : 'result');
    setGuide(false);
  };
  const review = (i: number) => {
    if (sealed) dismiss();
    report.review(i);
  };
  useEffect(() => {
    if (sealed) journey.mark(paused ? 'paused-set' : 'result');
  }, [paused, sealed, journey]);

  return <section className="hk-scroll hk-report" data-testid="test-result">
    <h2 ref={headingRef} tabIndex={-1}>{sealed ? paused ? t.savedRound : t.scroll : t.check}</h2>
    <strong>{title}</strong>
    {sealed && <div className="hk-award">
      {paused ? <p>{t.held}</p> : <>
        <div data-testid="test-score">{t.round}<strong>{score} / {total}</strong></div>
        <div>{t.best}<strong>{best === null ? t.none : best + ' / ' + total}</strong></div>
      </>}
      <span className="hk-imprint" data-seal={paused ? 'paused' : 'complete'}>
        {paused ? <BookmarkCheck aria-hidden="true"/> : <ScrollText aria-hidden="true"/>}
        {paused ? t.saved : t.pass}
      </span>
    </div>}
    {sealed && !paused && <small>{t.sealNote}</small>}
    {!sealed && <><Lanterns marks={marks} locale={locale} active={!finished}/><p>{paused ? t.beforeSave : t.before}</p></>}
    {guide && (paused || sealed) && <Coach locale={locale} cheer={sealed} onSkip={dismiss}>
      {paused ? sealed ? t.sealed : t.held + ' ' + t.heldGuide : firstMiss >= 0 ? t.guide : t.guideAll}
    </Coach>}
    {sealed && (guide ? <p>{t.see}</p> : <Coach locale={locale} cheer>{t.see}</Coach>)}
    <div className="hk-legend">
      {(Object.keys(markIcons) as Mark[]).filter(k => marks.includes(k)).map(k => {
        const Icon = markIcons[k];
        return <span key={k} data-mark={k}><Icon aria-hidden="true"/>{names[k]}</span>;
      })}
    </div>
    <ol className="hk-review" data-tour="result-marks" aria-label={t.review}>
      {marks.map((mark, i) => {
        const Icon = markIcons[mark];
        return <li key={i}><button type="button" disabled={busy} data-mark={mark}
          aria-label={t.question + ' ' + (i + 1) + ' · ' + names[mark]} onClick={() => review(i)}>
          {i + 1}<Icon aria-hidden="true"/>
        </button></li>;
      })}
    </ol>
    {problem && <p role="alert">{problem}</p>}
    {sealed && !paused && firstMiss >= 0 && !confirm &&
      <button type="button" className="hk-go" disabled={busy} onClick={() => review(firstMiss)}>{t.reviewFirst}</button>}
    {!sealed && open >= 0 && <button type="button" disabled={busy} onClick={() => review(open)}>{t.edit}</button>}
    {!sealed && !finished && <button type="button" className="hk-go" data-testid="test-mark-all" disabled={busy}
      onClick={() => void report.submit()}>{busy ? t.waiting : paused ? t.save : t.mark}</button>}
    {!paused && sealed && (confirm ? <>
      <p role="status">{t.confirm}</p>
      <button type="button" disabled={busy} onClick={() => setConfirm(false)}>{t.cancel}</button>
      <button type="button" className="hk-go" disabled={busy} onClick={() => { dismiss(); void report.restart(); }}>
        {busy ? t.waiting : t.again}
      </button>
    </> : <button type="button" disabled={busy} onClick={() => setConfirm(true)}>{t.again}</button>)}
  </section>;
}

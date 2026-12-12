import { useEffect, useState, type ComponentProps, type ReactNode } from 'react';
import { Check, CircleSlash, Minus, X } from 'lucide-react';
import type { PyStepsPlayer } from '@algorithmics/posn';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { LearnerLink } from '../LearnerLink';
import { hkicoAtlasLink } from '../atlas/HkicoAtlasRedirect';
import { ROAD_GATES, SET4, type RoadLocale } from './roadModel';
import hall from './lantern-hall.png';
import './lanternHall.css';

type Result = Parameters<NonNullable<ComponentProps<typeof PyStepsPlayer>['renderTestResult']>>[0];
const title = ROAD_GATES['d1-hall'].title;

function HallFrame({ locale, children, result = false, opening = false }: {
  locale: RoadLocale; children: ReactNode; result?: boolean; opening?: boolean;
}) {
  const en = locale === 'en';
  return <section className="lantern-hall" data-result={result || undefined} data-opening={opening || undefined}>
    <header>
      <LearnerLink to={hkicoAtlasLink('', SET4)}>{en ? 'Back to map' : 'กลับแผนที่'}</LearnerLink>
      <strong>{en ? 'Scratch Set 4' : 'Scratch ชุด 4'}</strong>
    </header>
    <div className="hall-layout">
      <div className="hall-picture">
        <img src={hall} alt="" width={914} height={424}/>
        {result && <div>
          <h3>{title[locale]}</h3>
          <p>{en ? 'Select a question to review your answer.' : 'เลือกข้อจากตารางเพื่อทบทวนคำตอบ'}</p>
        </div>}
      </div>
      {children}
    </div>
  </section>;
}

export function LanternEntry({ locale, questions, onEnter }: {
  locale: RoadLocale; questions: number; onEnter: () => void;
}) {
  const en = locale === 'en';
  const prefs = useDevicePrefs();
  const [opening, setOpening] = useState(false);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(onEnter, 3000);
    return () => clearTimeout(timer);
  }, [opening, onEnter]);
  return <HallFrame locale={locale} opening={opening}>
    <div className="hall-entry">
      <h2>{title[locale]}</h2>
      <strong>{questions} {en ? 'questions' : 'ข้อ'}</strong>
      <p>{en ? 'Change your pick before you confirm.' : 'เปลี่ยนคำตอบได้ก่อนกดยืนยัน'}<br/>
        {en ? 'Once confirmed, it’s locked for this round.' : 'ยืนยันแล้วจะแก้ข้อนั้นไม่ได้ในรอบนี้'}</p>
      <button type="button" className="hall-start" aria-disabled={opening}
        onClick={() => { if (!opening) { if (prefs.reducedMotion || prefs.lite) onEnter(); else setOpening(true); } }}>
        {opening ? (en ? 'Entering the hall…' : 'กำลังเข้าหอสอบ…') : (en ? 'Start test' : 'เริ่มทำข้อสอบ')}
      </button>
      <button type="button" onClick={onEnter}>{en ? 'Skip intro' : 'ข้ามฉากเปิด'}</button>
    </div>
  </HallFrame>;
}

const marksKey = {
  right: { icon: Check, en: 'Correct', th: 'ถูก' },
  wrong: { icon: X, en: 'Incorrect', th: 'ผิด' },
  blank: { icon: Minus, en: 'Unanswered', th: 'ไม่ได้ตอบ' },
  unmarked: { icon: CircleSlash, en: 'Not scored', th: 'ไม่คิดคะแนน' },
};

export function LanternResult({ locale, headingRef, score, total, best, marks, review, restart, busy, problem }:
  Result & { locale: RoadLocale }) {
  const en = locale === 'en';
  const missed = marks.flatMap((mark, i) => mark === 'wrong' || mark === 'blank' ? [i + 1] : []);
  return <HallFrame locale={locale} result>
    <div className="hall-result" data-testid="test-result">
      <h2 ref={headingRef} tabIndex={-1}>{en ? 'Test result' : 'ผลสอบ'}</h2>
      <div className="hall-scores">
        {score !== null && <span data-testid="test-score">{en ? 'This round' : 'รอบนี้'}<strong>{score} / {total}</strong></span>}
        {best !== null && <span>{en ? 'Best' : 'ดีที่สุด'}<strong>{best} / {total}</strong></span>}
      </div>
      {missed.length > 0 && <p className="hall-missed">{en ? 'Review ' : 'ทบทวนข้อ '}{missed.join(', ')}</p>}
      <ol data-tour="result-marks" aria-label={en ? 'Review questions' : 'ทบทวนคำตอบ'}>
        {marks.map((mark, i) => {
          const { icon: Icon } = marksKey[mark];
          return <li key={i} data-mark={mark}>
            <button type="button" disabled={busy} onClick={() => review(i)}
              aria-label={`${en ? 'Question' : 'ข้อ'} ${i + 1} ${marksKey[mark][locale]}`}>
              {i + 1}<Icon size={16} strokeWidth={2.5} aria-hidden="true"/>
            </button>
          </li>;
        })}
      </ol>
      {problem && <p role="alert">{problem}</p>}
      <button type="button" className="hall-start" disabled={busy} onClick={restart}>
        {busy ? (en ? 'Please wait…' : 'กรุณารอสักครู่…') : (en ? 'Start a new round' : 'เริ่มรอบใหม่')}
      </button>
    </div>
  </HallFrame>;
}

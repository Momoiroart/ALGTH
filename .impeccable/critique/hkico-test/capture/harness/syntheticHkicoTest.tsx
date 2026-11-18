// Capture-only harness for Claude's D1-D5 self-score (Relief 18 Nov 11:27). Entirely invented content in the restricted
// payload's shape (restrictedLessonClient.ts): 20 withheld questions, a long English + Thai prompt, a tall reference
// picture, five options (some pictures). No auth, backend, saves or exam text. Synthetic, not live.
import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { MemoryRouter, Link } from 'react-router';
import { ChevronLeft, Ellipsis } from 'lucide-react';
import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-600.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import '@fontsource/sarabun/thai-400.css';
import '@fontsource/sarabun/thai-600.css';
import '@fontsource/sarabun/thai-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@algorithmics/ui/tokens.css';
import '../app.css';
import '../lantern.css';
import '../features/shell/platform-shell.css';
import '../features/student/student.css';
import { IslandBadge, LessonTopBar, SaveState } from '@algorithmics/ui';
import { PyStepsPlayer, type PyStepsLesson } from '@algorithmics/posn';
import { studentEn } from '../i18n/student.en';
import { studentTh } from '../i18n/student.th';
import { AuthProvider } from '../features/auth/AuthProvider';
import { RestrictedTestPlayer } from '../features/student/players/RestrictedTestPlayer';

const params = new URLSearchParams(location.search);
const locale = params.get('lang') === 'en' ? 'en' : 'th';
const ready = params.get('ready') !== '0';
// ?closed=1: the real RestrictedTestPlayer with nobody signed in, which fails closed by itself (D5 card). No fetch is made.
const closed = params.get('closed') === '1';
const copy = (text: string) => ({ en: text, th: text });
const svg = (w: number, h: number, rows: number, tint: string) => `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="#ffffff"/>${
    Array.from({ length: rows }, (_, i) => `<rect x="${24 + (i % 3) * 24}" y="${24 + i * Math.floor((h - 48) / rows)}" width="${w - 120 - (i % 3) * 24}" height="${Math.floor((h - 48) / rows) - 10}" rx="8" fill="${tint}"/>`).join('')}</svg>`)}`;
const picture = (w: number, h: number, rows: number, tint: string, n: string) => ({ src: svg(w, h, rows, tint), width: w, height: h, alt: { en: `Synthetic script picture ${n}`, th: `ภาพสคริปต์สมมุติ ${n}` }, description: { en: 'Invented blocks for a layout check.', th: 'บล็อกสมมุติสำหรับตรวจหน้าจอ' } });
const ask = (n: number) => `Synthetic question ${n}: the invented cat sprite runs the blocks in the picture when the green flag is clicked. After the script ends, which synthetic value does the variable show? ข้อสมมุติ ${n}: แมวสมมุติทำบล็อกในภาพเมื่อกดธงเขียว เมื่อสคริปต์ทำงานจบ ตัวแปรสมมุติจะแสดงค่าอะไร`;
const lesson: PyStepsLesson = {
  format: 'py-steps', id: 'hkico-synthetic-full-test', module: 'synthetic', order: 1, language: 'scratch', navigation: 'full-test',
  title: { en: 'HKICO Scratch Set 6', th: 'HKICO Scratch Set 6' }, story: { en: 'Answer all 20 synthetic questions.', th: 'ตอบข้อสมมุติให้ครบ 20 ข้อ' },
  hints: [copy(''), copy('')], recap: copy(''), notePrompt: copy(''), trap: { line: null, code: '', habit: null, trap: copy(''), rule: copy('') },
  steps: Array.from({ length: 20 }, (_, i) => {
    const n = i + 1; const pictures = n % 4 === 0;
    return {
      id: `synthetic-q${n}`, phase: 'practise' as const, points: 0, assessment: 'withheld' as const,
      prompt: copy(ask(n)), source: copy(`Synthetic source ${n}`), media: picture(560, n % 2 ? 760 : 420, n % 2 ? 9 : 5, '#e6dcf7', String(n)),
      task: { chip: copy(`Q${n}`), look: 'blocks' as const, goal: copy(ask(n)), steps: [], done: { en: 'Pick one answer.', th: 'เลือกคำตอบหนึ่งข้อ' }, why: { en: 'Read a script.', th: 'อ่านสคริปต์' } },
      ask: { kind: 'choice' as const, mode: 'true' as const, options: ['a', 'b', 'c', 'd', 'e'].map((id, k) => pictures
        ? { id, media: picture(240, 120, 2, '#d8eee9', `${n}${id}`), note: copy('') }
        : { id, text: { en: `Synthetic value ${k * 3 + n}`, th: `ค่าสมมุติ ${k * 3 + n} (sprite)` }, note: copy('') }) },
    };
  }),
};
const t = locale === 'en' ? studentEn : studentTh;

function Harness() {
  const [steps, setSteps] = useState<HTMLElement | null>(null);
  const [topbar, setTopbar] = useState<HTMLDivElement | null>(null);
  const language = <label className="language-switch"><span>{locale === 'th' ? 'ภาษา' : 'Language'}</span><select aria-label="Language" defaultValue={locale}><option value="th" lang="th">ไทย</option><option value="en" lang="en">English</option></select></label>;
  const bar = <LessonTopBar label={t.lessonBar}
    start={<><Link className="kit-exit" to="/learn"><ChevronLeft size={22} strokeWidth={2.25} aria-hidden="true"/><span className="kit-exit-label">{t.exitLesson}</span></Link><h1 className="kit-lesson-title"><IslandBadge island="desert">{lesson.title[locale]}</IslandBadge></h1></>}
    steps={<div className="lesson-steps" ref={setSteps}/>}
    end={<>{ready && !closed && <SaveState status="saved">{t.saved}</SaveState>}<details className="lesson-more"><summary aria-label={t.lessonMore}><Ellipsis size={22} strokeWidth={2.25} aria-hidden="true"/></summary><div><div className="lesson-more-language">{language}</div></div></details><button type="button" className="lf-btn kit-next" aria-disabled="true"><span className="lf-btn-label">{t.nextLesson}</span></button></>}/>;
  return <div className="app-frame workspace" data-learner-sound="">
    <header className="app-topbar"><a className="brand" href="#"><b>Algorithmics</b></a><div className="topbar-page" ref={setTopbar}>{topbar && bar}</div><div className="topbar-right">{language}</div></header>
    <div className="app-body"><main data-learner className="app-content" id="main-content" tabIndex={-1}>
      <div className="lesson-page" data-tour-course="trace">{closed ? <AuthProvider locale={locale}><RestrictedTestPlayer {...({ slug: 'synthetic-closed', locale, initialCode: '', onProgress: () => undefined, topSlot: steps, backTo: '/learn' } as unknown as React.ComponentProps<typeof RestrictedTestPlayer>)}/></AuthProvider> : ready && <PyStepsPlayer lesson={lesson} locale={locale} initialCode="" onProgress={() => undefined} topSlot={steps}/>}</div>
    </main></div>
  </div>;
}
document.documentElement.lang = locale;
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><MemoryRouter><Harness/></MemoryRouter></React.StrictMode>);

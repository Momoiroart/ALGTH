import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LEARNER_SLOT } from '@algorithmics/course-sdk';
import { copyStrings, thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import { authEn } from '../../i18n/auth.en.ts';
import { authTh } from '../../i18n/auth.th.ts';
import { studentEn } from '../../i18n/student.en.ts';
import { studentTh } from '../../i18n/student.th.ts';
import { th } from '../../i18n/th.ts';
import { LearnerText } from './LearnerText.tsx';
import { LessonCelebration } from './LessonCelebration.tsx';

// Owner decision (28 September 2026): Thai text written to a learner addresses the child by display name
// only where direct address matters ({learner} slot) and is pronoun-free everywhere else. English keeps "you".
const html = (text: string, name?: string | null, max?: number) => renderToStaticMarkup(createElement(LearnerText, { text, name, max }));
const name = (value: string) => `<span class="learner-name" translate="no">${value}</span>`;
const award = { completed: true, alreadyCompleted: false, xpAwarded: 50, totalXp: 50, level: 1 };
const banner = (t: typeof studentEn, learner?: string | null) =>
  renderToStaticMarkup(createElement(MemoryRouter, null, createElement(LessonCelebration, { award, t, name: learner })));

describe('student shell text and the learner’s display name', () => {
  it('greets by name on Home, and says only สวัสดี without one', () => {
    expect(html(studentTh.hello(LEARNER_SLOT), '  น้องมิว ')).toBe(`สวัสดี ${name('น้องมิว')}`);
    for (const none of ['', null, undefined, '   ']) expect(html(studentTh.hello(LEARNER_SLOT), none)).toBe('สวัสดี');
    expect(studentTh.hello('')).toBe('สวัสดี');
    expect(studentTh.hello('น้องมิว')).toBe('สวัสดี น้องมิว');
    expect(html(studentEn.hello(LEARNER_SLOT), 'Demo Student Ready')).toBe(`Hello, ${name('Demo Student Ready')}`);
  });
  it('shows the whole name in the Home heading (max Infinity, as StudentHome passes); sentences cut at 40', () => {
    const long = 'เด็กหญิงทดสอบ ชื่อยาวมากสำหรับทดสอบระบบหน้าแรก (น้องมิว)';
    expect(html(studentTh.hello(LEARNER_SLOT), long, Infinity)).toBe(`สวัสดี ${name(long)}`);
    expect(html(studentEn.hello(LEARNER_SLOT), 'Demo Student With A Rather Long Display Name', Infinity)).toBe(`Hello, ${name('Demo Student With A Rather Long Display Name')}`);
    expect(html(studentTh.didIt, 'Demo Student With A Rather Long Display Name')).toBe(`ทำได้แล้ว ${name('Demo Student With A Rather Long Display')}!`);
  });
  it('praises by name when a lesson is finished, and reads naturally without one', () => {
    expect(html(studentTh.didIt, 'น้องมิว')).toBe(`ทำได้แล้ว ${name('น้องมิว')}!`);
    expect(html(studentTh.didIt, '')).toBe('ทำได้แล้ว!');
    expect(html(studentEn.didIt, 'Mew')).toBe('You did it!');
  });
  it('the lesson-complete banner renders the praise through LearnerText, never the raw slot', () => {
    expect(banner(studentTh, 'น้องมิว')).toContain(`ทำได้แล้ว ${name('น้องมิว')}! +50 XP`);
    for (const none of ['', null, undefined, '   ']) {
      expect(banner(studentTh, none)).toContain('ทำได้แล้ว! +50 XP');
      expect(banner(studentTh, none)).not.toContain('learner-name');
    }
    expect(banner(studentEn, 'Mew')).toContain('You did it! +50 XP');
    expect(banner(studentEn, 'Mew')).not.toContain('Mew');
    for (const t of [studentTh, studentEn]) for (const learner of ['น้องมิว', '', null]) expect(banner(t, learner)).not.toContain(LEARNER_SLOT);
    expect(banner(studentTh, 'น้องมิว')).toContain('class="lesson-celebration" data-kind="award">');
    // The whole sentence sits in one inline span, so the flex row never spaces the name as its own item.
    expect(banner(studentTh, 'น้องมิว')).toContain(`<span class="lesson-celebration-text">ทำได้แล้ว ${name('น้องมิว')}! +50 XP</span>`);
  });
  it('treats the name as text, never HTML', () => {
    expect(html(studentTh.didIt, '<img src=x onerror=alert(1)>')).toBe(`ทำได้แล้ว ${name('&lt;img src=x onerror=alert(1)&gt;')}!`);
  });
  it('uses the slot only in the Thai strings rendered with the name, never in English', () => {
    const slotted = (copy: object) => copyStrings(copy).filter(([, text]) => text.includes(LEARNER_SLOT)).map(([path]) => path);
    expect(slotted(studentTh)).toEqual(['didIt']);
    expect([...slotted(studentEn), ...slotted(authTh), ...slotted(authEn), ...slotted(th)]).toEqual([]);
  });
});

describe('Thai address words in learner-facing shell text', () => {
  // Kept on purpose: นักเรียน as a role name (login choice, preview role), and teacher-facing text.
  const allowed = new Set([
    'authTh.student: นักเรียน', // login choice "I am a student": a role name, not address
    'th.learn: นักเรียน', // preview role label
    // Place name "Student Harbor" in the Owner-approved round-2 mock (#7055/#7064); Director S1-LOBBY-MOCK-89023 (b). Not address.
    'studentTh.harborTitle: นักเรียน',
    'th.nav.studentAccounts: นักเรียน', // staff nav "student accounts"
    'th.teachEmpty: คุณ', // teacher-facing (ห้องเรียนของคุณ), outside the learner scope
  ]);
  it('no student or login text calls the learner คุณ, เธอ or นักเรียน', () => {
    const found = [...copyStrings(studentTh, 'studentTh'), ...copyStrings(authTh, 'authTh'), ...copyStrings(th, 'th')]
      .flatMap(([path, text]) => thaiAddressWords(text).map(word => `${path}: ${word}`));
    expect(found.filter(entry => !allowed.has(entry))).toEqual([]);
    expect([...allowed].filter(entry => !found.includes(entry))).toEqual([]);
  });
  it('seeded Thai the learner sees (Home compliments, unit, lesson, badge and item names) is pronoun-free too', () => {
    // Loaded from the database, so the i18n scan above never sees it: the compliments show on Home one per day.
    const seed = readFileSync(new URL('../../../../../supabase/seed/20_learning.sql', import.meta.url), 'utf8');
    const thai = (sql: string) => [...sql.matchAll(/"th":"((?:[^"\\]|\\.)*)"/g), ...sql.matchAll(/'th','([^']*)'/g)].map(match => match[1]);
    const compliments = seed.slice(seed.indexOf('insert into public.compliments'));
    expect(thai(compliments.slice(0, compliments.indexOf(';')))).toHaveLength(3);
    const found = thai(seed).flatMap(text => thaiAddressWords(text).map(word => `${text}: ${word}`));
    expect(thai(seed).length).toBeGreaterThan(30);
    expect(found).toEqual([]);
  });
  it('onboarding step titles stay unique (they are React keys)', () => {
    expect(new Set(studentTh.onboardingTitles).size).toBe(studentTh.onboardingTitles.length);
  });
});

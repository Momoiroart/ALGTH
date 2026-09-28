import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LEARNER_SLOT } from '@algorithmics/course-sdk';
import { copyStrings, thaiAddressWords } from '../../../../../packages/course-sdk/src/thai-address.ts';
import { authEn } from '../../i18n/auth.en.ts';
import { authTh } from '../../i18n/auth.th.ts';
import { studentEn } from '../../i18n/student.en.ts';
import { studentTh } from '../../i18n/student.th.ts';
import { th } from '../../i18n/th.ts';
import { LearnerText } from './LearnerText.tsx';

// Owner decision (28 September 2026): Thai text written to a learner addresses the child by display name
// only where direct address matters ({learner} slot) and is pronoun-free everywhere else. English keeps "you".
const html = (text: string, name?: string | null) => renderToStaticMarkup(createElement(LearnerText, { text, name }));
const name = (value: string) => `<span class="learner-name" translate="no">${value}</span>`;

describe('student shell text and the learner’s display name', () => {
  it('greets by name on Home, and says only สวัสดี without one', () => {
    expect(html(studentTh.hello(LEARNER_SLOT), '  น้องมิว ')).toBe(`สวัสดี ${name('น้องมิว')}`);
    for (const none of ['', null, undefined, '   ']) expect(html(studentTh.hello(LEARNER_SLOT), none)).toBe('สวัสดี');
    expect(studentTh.hello('')).toBe('สวัสดี');
    expect(studentTh.hello('น้องมิว')).toBe('สวัสดี น้องมิว');
    expect(html(studentEn.hello(LEARNER_SLOT), 'Demo Student Ready')).toBe(`Hello, ${name('Demo Student Ready')}`);
  });
  it('praises by name when a lesson is finished, and reads naturally without one', () => {
    expect(html(studentTh.didIt, 'น้องมิว')).toBe(`ทำได้แล้ว ${name('น้องมิว')}!`);
    expect(html(studentTh.didIt, '')).toBe('ทำได้แล้ว!');
    expect(html(studentEn.didIt, 'Mew')).toBe('You did it!');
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
    'th.nav.studentAccounts: นักเรียน', // staff nav "student accounts"
    'th.teachEmpty: คุณ', // teacher-facing (ห้องเรียนของคุณ), outside the learner scope
  ]);
  it('no student or login text calls the learner คุณ, เธอ or นักเรียน', () => {
    const found = [...copyStrings(studentTh, 'studentTh'), ...copyStrings(authTh, 'authTh'), ...copyStrings(th, 'th')]
      .flatMap(([path, text]) => thaiAddressWords(text).map(word => `${path}: ${word}`));
    expect(found.filter(entry => !allowed.has(entry))).toEqual([]);
    expect([...allowed].filter(entry => !found.includes(entry))).toEqual([]);
  });
  it('onboarding step titles stay unique (they are React keys)', () => {
    expect(new Set(studentTh.onboardingTitles).size).toBe(studentTh.onboardingTitles.length);
  });
});

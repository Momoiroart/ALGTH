import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEARNER_SLOT } from '@algorithmics/course-sdk';
import { copyStrings, decodeEscapes, thaiAddressWords } from '../../../packages/course-sdk/src/thai-address.ts';
import { LearnerText } from './components/LearnerText.tsx';
import { playgroundCopy } from './copy.ts';
import { LessonPlayground, type LessonPlaygroundProps } from './LessonPlayground.tsx';
import { lessons } from './lessons.ts';
import type { Copy, Language, Lesson } from './types.ts';

// Owner decision (28 September 2026): Thai text written to a learner addresses the child by display name
// only where direct address matters ({learner} slot) and is pronoun-free everywhere else. English keeps "you".
const render = (lesson: Lesson, locale: Language, learnerName?: string | null, extra: Partial<LessonPlaygroundProps> = {}) =>
  renderToStaticMarkup(createElement(LessonPlayground, { lesson, locale, learnerName, initialHints: lesson.hints.length, onNoteChange: () => {}, ...extra }));
const text = (value: string, name?: string | null) => renderToStaticMarkup(createElement(LearnerText, { text: value, name }));
const name = (value: string) => `<span class="learner-name" translate="no">${value}</span>`;
/** Every Copy in a lesson with its field path: rendered today or not (recap, adapt.success, stage, short). */
const lessonCopy = (lesson: Lesson): [string, Copy][] => {
  const out: [string, Copy][] = [];
  const walk = (value: unknown, path: string) => {
    if (value && typeof value === 'object' && 'en' in value && 'th' in value) out.push([path, value as Copy]);
    else if (Array.isArray(value)) value.forEach((item, i) => walk(item, `${path}[${i}]`));
    else if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) walk(item, `${path}.${key}`);
  };
  walk(lesson, lesson.id);
  return out;
};
const allCopy = lessons.flatMap(lessonCopy);
const byId = (id: string) => lessons.find(lesson => lesson.id === id)!;
const names = ['น้องมิว', '', null, '   ', '<img src=x onerror=alert(1)>', 'Demo Student Ready'];

describe('Luau lesson text and the learner’s display name', () => {
  it('uses the slot only in Thai, only where the learner is addressed', () => {
    const slotted = allCopy.filter(([, copy]) => copy.th.includes(LEARNER_SLOT)).map(([path]) => path);
    expect(slotted).toEqual(['find-the-platform.adapt.success', 'build-the-route.description', 'build-the-route.adapt.success']);
    expect(allCopy.filter(([, copy]) => copy.en.includes(LEARNER_SLOT))).toEqual([]);
    expect(Object.entries(playgroundCopy.th).filter(([, value]) => value.includes(LEARNER_SLOT)).map(([key]) => key)).toEqual(['reflection']);
    expect(Object.values(playgroundCopy.en).filter(value => value.includes(LEARNER_SLOT))).toEqual([]);
  });

  it('addresses the learner by name in the capstone and the notebook prompt', () => {
    const html = render(byId('build-the-route'), 'th', '  น้องมิว  ');
    expect(html).toContain(`<p>ถึงตา ${name('น้องมิว')} แล้ว! ซ่อมสะพานทั้งสองชิ้น`);
    expect(html).toContain('placeholder="น้องมิว เห็นอะไรเปลี่ยนไปบ้าง แล้วเปลี่ยนเพราะอะไร?"');
  });

  it('without a name the same sentences read naturally without a pronoun', () => {
    for (const learnerName of ['', null, undefined, '   ']) {
      const html = render(byId('build-the-route'), 'th', learnerName);
      expect(html).toContain('<p>ถึงตาแล้ว! ซ่อมสะพานทั้งสองชิ้น');
      expect(html).toContain('placeholder="เห็นอะไรเปลี่ยนไปบ้าง แล้วเปลี่ยนเพราะอะไร?"');
      expect(html).not.toContain('learner-name');
    }
    expect(text(byId('find-the-platform').adapt!.success.th)).toBe('สลับค่าได้แล้ว! วัตถุเดิมแต่ผลต่างออกไป');
    expect(text(byId('build-the-route').adapt!.success.th, 'น้องมิว')).toBe(`${name('น้องมิว')} ออกแบบเส้นทางใหม่ทั้งหมดได้ด้วยตัวเอง! นี่คือการแก้ปัญหาจริง ๆ`);
  });

  it('never leaves {learner} in any rendered lesson, with or without a name', () => {
    for (const lesson of lessons) for (const locale of ['th', 'en'] as const) for (const learnerName of names) {
      expect(render(lesson, locale, learnerName), `${lesson.id} ${locale} ${learnerName}`).not.toContain(LEARNER_SLOT);
    }
    // Fields the player does not show today (recap, adapt.success, stage, short) go through the same renderer when shown.
    for (const [path, copy] of allCopy) for (const learnerName of names) {
      expect(text(copy.th, learnerName), path).not.toContain(LEARNER_SLOT);
      expect(text(copy.en, learnerName), path).toBe(text(copy.en));
    }
  }, 30_000); // renders every lesson with and without a name (server-side); slow on a busy machine

  it('treats the name as text: escaped in the page and in the placeholder, never HTML', () => {
    const html = render(byId('build-the-route'), 'th', '<img src=x onerror=alert(1)>');
    expect(html).not.toMatch(/<img/);
    expect(html).toContain(name('&lt;img src=x onerror=alert(1)&gt;'));
    expect(html).toContain('placeholder="&lt;img src=x onerror=alert(1)&gt; เห็นอะไรเปลี่ยนไปบ้าง แล้วเปลี่ยนเพราะอะไร?"');
  });

  it('keeps English on "you": a name never appears in an English lesson', () => {
    for (const lesson of lessons) expect(render(lesson, 'en', 'Mew')).not.toContain('Mew');
    expect(render(byId('build-the-route'), 'en', 'Mew')).toContain('<p>Your turn! Repair both bridge platforms');
  });
});

describe('Thai address words in the Luau course', () => {
  it('no Thai lesson or player text calls the learner คุณ, เธอ or นักเรียน', () => {
    const found = [
      ...allCopy.map(([path, copy]) => [path, copy.th] as const),
      ...copyStrings(playgroundCopy.th, 'playgroundCopy.th'),
    ].flatMap(([path, value]) => thaiAddressWords(value).map(word => `${path}: ${word}`));
    expect(found).toEqual([]);
  });
  it('no source file in courses/luau/src has an address word in any Thai string (escaped Thai included)', () => {
    const dir = new URL('./', import.meta.url);
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter(file => /\.(ts|tsx|mjs)$/.test(file) && !file.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(10);
    const found = files.flatMap(file => decodeEscapes(readFileSync(new URL(file.replace(/\\/g, '/'), dir), 'utf8')).split('\n')
      .flatMap((line, i) => thaiAddressWords(line).map(word => `${file}:${i + 1}: ${word}`)));
    expect(found).toEqual([]);
  });
});

// Relief's 2 Oct 11:47 review, P1: the app's next step after a finished lesson (finishSlot) is shown in the output,
// under the run that passed, where the learner is; the page's banner may be above the screen.
describe('the app’s next step in the output', () => {
  it('is shown inside the output section when given, and nothing extra without it', () => {
    const finishSlot = createElement('p', { className: 'synthetic-next-step' }, 'Next lesson (synthetic)');
    const output = (html: string) => html.match(/<section class="luau-output"[\s\S]*?<\/section>/)?.[0] ?? '';
    expect(output(render(lessons[0]!, 'en', null, { finishSlot }))).toContain('<p class="synthetic-next-step">Next lesson (synthetic)</p>');
    expect(render(lessons[0]!, 'en', null)).not.toContain('synthetic-next-step');
  });
});

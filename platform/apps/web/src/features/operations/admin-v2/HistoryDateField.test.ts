import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, expect, it } from 'vitest';
import { dom, find, reactProps, removeDom, resetDom } from '../payDialogTestDom';
import { HistoryDateField } from './HistoryDateField';

let root: Root | undefined;
async function render(initialValue = '2026-11-09', locale: 'en' | 'th' = 'th', key = 'range') {
  root ??= createRoot(dom.document.body.appendChild(dom.document.createElement('div')) as unknown as HTMLElement);
  await act(async () => root!.render(createElement(HistoryDateField, { key, name: 'from', label: 'From', initialValue, locale, helpId: 'range-help' })));
}
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; resetDom(); });
afterAll(removeDom);

it('pairs the native ISO date with an accessible Thai Buddhist-year caption', async () => {
  await render();
  const input = find(e => e.tagName === 'INPUT')!, caption = find(e => e.tagName === 'TIME')!;
  // React writes native input properties; this harness does not reflect them into attributes.
  const native = input as unknown as HTMLInputElement;
  expect(native.value).toBe('2026-11-09');
  expect(native.name).toBe('from');
  expect(native.type).toBe('date');
  expect(input.getAttribute('min')).toBe('2000-01-01');
  expect(input.getAttribute('max')).toBe('2099-12-31');
  expect(caption.textContent).toBe('9 พฤศจิกายน 2569');
  expect(caption.getAttribute('dateTime')).toBe('2026-11-09');
  // A1-D1/D2: the words line says "Chosen:" before the date, in the app language, and is what the input points to.
  const words = find(e => e.tagName === 'P')!;
  expect(words.getAttribute('class')).toBe('admin-history-date-words');
  expect(words.textContent).toBe('วันที่เลือก: 9 พฤศจิกายน 2569');
  expect(caption.parentElement).toBe(words);
  expect(input.getAttribute('aria-describedby')).toBe(`range-help ${words.getAttribute('id')}`);
  expect(find(e => e.tagName === 'LABEL')?.getAttribute('for')).toBe(input.getAttribute('id'));
});

it('updates captions with unsaved edits and locale switches without changing the ISO value', async () => {
  await render();
  await act(async () => reactProps(find(e => e.tagName === 'INPUT')).onChange({ target: { value: '2024-02-29' } }));
  expect(find(e => e.tagName === 'TIME')?.textContent).toBe('29 กุมภาพันธ์ 2567');
  await render('2026-11-09', 'en');
  expect(find(e => e.tagName === 'TIME')?.textContent).toBe('29 February 2024');
  expect(reactProps(find(e => e.tagName === 'INPUT')).value).toBe('2024-02-29');
  // Parent form changes its key when URL range changes (Show, Back, Forward).
  await render('2026-12-01', 'en', 'next-range');
  expect(find(e => e.tagName === 'TIME')?.textContent).toBe('1 December 2026');
});

for (const value of ['', 'bad', '2026-02-30', '1999-12-31', '2100-01-01']) it(`says "No date chosen" for an empty or invalid value, keeping the line: ${JSON.stringify(value)}`, async () => {
  await render(value);
  expect(find(e => e.tagName === 'TIME')).toBeNull();
  const words = find(e => e.tagName === 'P')!;
  expect(words.textContent).toBe('ยังไม่ได้เลือกวันที่');
  expect(find(e => e.tagName === 'INPUT')?.getAttribute('aria-describedby')).toBe(`range-help ${words.getAttribute('id')}`);
});

it('replaces the previous caption with "No date chosen" when the native input is cleared', async () => {
  await render('2026-11-09', 'en');
  await act(async () => reactProps(find(e => e.tagName === 'INPUT')).onChange({ target: { value: '' } }));
  expect(find(e => e.tagName === 'TIME')).toBeNull();
  expect(find(e => e.tagName === 'P')?.textContent).toBe('No date chosen');
});

it('A1-D1/D2/D5/D6: the words line keeps its height, Show lines up with the inputs and the page keeps its 24px gaps', async () => {
  const { readFileSync } = await import('node:fs');
  const css = readFileSync(new URL('./history.css', import.meta.url), 'utf8');
  expect(css).toMatch(/\.admin-history-date-words \{[^}]*min-block-size: 1\.6em;[^}]*font-size: max\(14px, 0\.875rem\);[^}]*color: var\(--color-muted\);/);
  expect(css).toMatch(/\.admin-history-range \{ align-items: start; \}/);
  expect(css).toMatch(/\.admin-history-range \.admin-history-date > label \{ font-size: 1rem; line-height: 1\.5rem; \}/);
  expect(css).toMatch(/\.admin-history-range > button \{ margin-block-start: calc\(1\.5rem \+ 4px\); \}/);
  expect(css).toMatch(/\.ops-page\.admin-v2\.admin-history \{ display: grid; gap: 24px; \}/);
});

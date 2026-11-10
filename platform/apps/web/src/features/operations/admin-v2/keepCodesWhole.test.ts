import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en', roles: ['admin'] }) }));
vi.mock('../../../lib/backend-client', () => ({ backendConfig: null, getSupabaseClient: async () => ({}) }));
const { keepCodesWhole } = await import('./AdminToday');

const html = (text: string, codes: string[]) => renderToStaticMarkup(createElement(Fragment, null, keepCodesWhole(text, codes)));

describe('Admin Today issue cards keep class codes whole', () => {
  it('wraps each class code in a no-wrap span and leaves the words as they are', () => {
    expect(html('No teacher · Pinklao C-00000001', ['C-00000001'])).toBe('No teacher · Pinklao <span class="school-today-code">C-00000001</span>');
    expect(html('10:30–12:00 · C-00000001 + C-00000002 · two classes in one room', ['C-00000001', 'C-00000002']))
      .toBe('10:30–12:00 · <span class="school-today-code">C-00000001</span> + <span class="school-today-code">C-00000002</span> · two classes in one room');
  });

  it('treats a code as plain text, not a pattern, and leaves text with no code alone', () => {
    expect(html('Room clash · A.1 (x)', ['A.1 (x)'])).toBe('Room clash · <span class="school-today-code">A.1 (x)</span>');
    expect(html('ยังไม่มีครู · ปิ่นเกล้า', [])).toBe('ยังไม่มีครู · ปิ่นเกล้า');
  });
});

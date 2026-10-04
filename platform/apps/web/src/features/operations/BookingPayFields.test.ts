import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { BookingPayFields } from './BookingPayFields';
import { coursePayEn as copy } from '../../i18n/course-pay.en';
import type { Row } from './useOps';
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ locale: 'en' }) }));
const render = (rates?: Row[]) => renderToStaticMarkup(createElement(BookingPayFields, {
  choice: { kind: 'regular', levels: ['python-pro'], useCourse: false }, rates, day: '2026-10-04', onChange() {}, onReset() {},
}));
describe('booking rate evidence', () => {
  it('distinguishes unqueried rates from a confirmed missing rate', () => {
    const html = render(); expect(html).toContain('Check confirmed rates in Income &amp; pay.');
    expect(html).not.toContain(copy.noRate); expect(html).not.toContain(copy.pending);
    expect(render([])).toContain(copy.noRate);
  });
  it('preserves the confirmed summary where rates have been loaded', () => {
    const html = render([{ id: 'synthetic-rate', pay_kind: 'regular', course_level: 'python-pro', amount: 450, per_minutes: 90,
      valid_from: '2026-01-01', confirmed_at: '2026-01-01T00:00:00Z' }]);
    expect(html).toContain('450'); expect(html).not.toContain(copy.noRate); expect(html).not.toContain(copy.pending);
  });
});

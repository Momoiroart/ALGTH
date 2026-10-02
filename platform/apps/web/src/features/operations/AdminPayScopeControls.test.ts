import { createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { adminPayEn } from '../../i18n/adminPay.en';
import { adminPayTh } from '../../i18n/adminPay.th';
import { AdminPayScopeControls } from './AdminPayScopeControls';
import { UNASSIGNED_BRANCH } from './adminPayScope';

type Props = Parameters<typeof AdminPayScopeControls>[0];
const defaults = (): Props => ({
  filters: { start: '2026-10-01', end: '2026-10-15', branch: '', teacherId: '', classId: '' },
  branches: ['Samyan', 'Pinklao', 'Eakamai', UNASSIGNED_BRANCH],
  teachers: [{ id: 'teacher-one', name: 'Synthetic Teacher One' }],
  classes: [{ id: 'class-one', name: 'Synthetic Class One' }],
  locale: 'en', invalidFilter: false, onChange: vi.fn(), onReset: vi.fn(),
});
const locales = [{ locale: 'en', copy: adminPayEn }, { locale: 'th', copy: adminPayTh }] as const;
const render = (patch: Partial<Props> = {}) => renderToStaticMarkup(createElement(AdminPayScopeControls, { ...defaults(), ...patch }));
const select = (html: string, id: string) => html.match(new RegExp(`<select\\b[^>]*id="${id}"[^>]*>.*?<\\/select>`))?.[0] ?? '';

it.each(locales)('gives every filter a visible connected label and explains the common scope in $locale', ({ locale, copy }) => {
  const html = render({ locale });
  expect(html).toContain(`<h2 id="admin-pay-filters-title">${copy.title}</h2>`);
  expect(html).toContain(copy.scopeHelp);
  for (const [id, label] of [['payroll-start', copy.from], ['payroll-end', copy.to], ['admin-pay-branch', copy.branch], ['admin-pay-teacher', copy.teacher], ['admin-pay-class', copy.classLabel]]) {
    expect(html).toContain(`for="${id}"`);
    expect(html).toContain(`>${label}<`);
    expect(html).toContain(`id="${id}"`);
  }
  for (const id of ['admin-pay-branch', 'admin-pay-teacher', 'admin-pay-class']) expect(select(html, id)).toMatch(/<option value="" selected="">/);
  expect(html).toContain(copy.allBranches); expect(html).toContain(copy.allTeachers); expect(html).toContain(copy.allClasses);
  expect(html).toContain('type="button" class="admin-pay-reset"');
  expect(html).toContain(copy.reset);
  expect(html).not.toContain('role="alert"');
});

it.each(locales)('renders the date help referenced by both controls in $locale', ({ locale }) => {
  const html = render({ locale });
  const help = html.match(/<p\b[^>]*id="payroll-date-help"[^>]*>.*?<\/p>/)?.[0] ?? '';
  expect(help).toContain('1–15');
  expect(help).toContain(locale === 'en' ? '16–month end' : '16–วันสิ้นเดือน');
  expect(help).not.toContain('Report filters below do not change this export');
  for (const id of ['payroll-start', 'payroll-end']) {
    const control = html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`))?.[0] ?? '';
    expect(control).toContain('aria-describedby="payroll-date-help payroll-error"');
    expect(control).not.toContain('aria-invalid');
  }
});

it.each(locales)('exposes invalid date state without mislabelling the branch or teacher in $locale', ({ locale }) => {
  const html = render({ locale, invalidDates: true });
  for (const id of ['payroll-start', 'payroll-end']) {
    const control = html.match(new RegExp(`<input\\b[^>]*id="${id}"[^>]*>`))?.[0] ?? '';
    expect(control).toContain('aria-invalid="true"');
    expect(control).toContain('aria-describedby="payroll-date-help payroll-error"');
  }
  expect(select(html, 'admin-pay-branch')).not.toContain('aria-invalid');
  expect(select(html, 'admin-pay-teacher')).not.toContain('aria-invalid');
});

it.each(locales)('keeps full selected names and dates visible in the scope summary in $locale', ({ locale, copy }) => {
  const name = 'Synthetic Teacher with a long display name and an equally long branch assignment';
  const className = 'Synthetic Class with a very long label that must remain readable';
  const html = render({ locale, teachers: [{ id: 'teacher-one', name }], classes: [{ id: 'class-one', name: className }],
    filters: { ...defaults().filters, branch: 'Samyan', teacherId: 'teacher-one', classId: 'class-one' } });
  const summary = html.match(/<dl class="admin-pay-scope-values">.*?<\/dl>/)?.[0] ?? '';
  expect(summary).toContain(`<dt>${copy.branch}</dt><dd>Samyan</dd>`);
  expect(summary).toContain(`<dt>${copy.teacher}</dt><dd>${name}</dd>`);
  expect(summary).toContain(`<dt>${copy.classLabel}</dt><dd>${className}</dd>`);
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : 'th-TH', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
  expect(summary).toContain(date.format(new Date('2026-10-01T12:00:00Z')));
  expect(summary).toContain(date.format(new Date('2026-10-15T12:00:00Z')));
  expect(select(html, 'admin-pay-teacher')).toContain(`<option value="teacher-one" selected="">${name}</option>`);
  expect(html).not.toContain('...');
});

it.each(locales)('shows unavailable selections explicitly instead of silently selecting All in $locale', ({ locale, copy }) => {
  const html = render({ locale, invalidFilter: true, filters: { ...defaults().filters, branch: 'Missing branch', teacherId: 'missing-teacher', classId: 'missing-class' } });
  expect(html).toContain('<p id="admin-pay-filter-error" class="ops-flag" role="alert">');
  expect(html).toContain(copy.invalidFilter);
  for (const [id, value] of [['admin-pay-branch', 'Missing branch'], ['admin-pay-teacher', 'missing-teacher'], ['admin-pay-class', 'missing-class']]) {
    const control = select(html, id);
    expect(control).toContain('aria-invalid="true"');
    expect(control).toContain('aria-describedby="admin-pay-filter-error"');
    expect(control).toContain(`<option value="${value}" selected="">${copy.unavailable}: ${value}</option>`);
    expect(control).not.toContain('<option value="" selected="">');
  }
});

it('does not require a parent validation flag before preserving an unknown selected option', () => {
  const html = render({ invalidFilter: false, filters: { ...defaults().filters, teacherId: 'no-longer-listed' } });
  expect(html).toContain(adminPayEn.invalidFilter);
  expect(select(html, 'admin-pay-teacher')).toContain('aria-invalid="true"');
  expect(select(html, 'admin-pay-branch')).not.toContain('aria-invalid');
});

it('preserves a nonblank branch identity exactly as the scope model supplied it', () => {
  const html = render({ branches: [' Samyan '], filters: { ...defaults().filters, branch: ' Samyan ' } });
  expect(select(html, 'admin-pay-branch')).toContain('<option value=" Samyan " selected=""> Samyan </option>');
  expect(html).not.toContain('aria-invalid');
});

it.each(locales)('uses one unassigned-branch option for blank values and does not confuse it with All in $locale', ({ locale, copy }) => {
  const html = render({ locale, branches: ['', '  ', UNASSIGNED_BRANCH, 'Samyan'], filters: { ...defaults().filters, branch: UNASSIGNED_BRANCH } });
  const control = select(html, 'admin-pay-branch');
  expect(control.match(new RegExp(`value="${UNASSIGNED_BRANCH}"`, 'g'))).toHaveLength(1);
  expect(control).toContain(`<option value="${UNASSIGNED_BRANCH}" selected="">${copy.unassigned}</option>`);
  expect(control).toContain(`<option value="">${copy.allBranches}</option>`);
  expect(html).not.toContain('aria-invalid');
  expect(html).toContain(`<dd>${copy.unassigned}</dd>`);
});

it.each(locales)('keeps historical teacher and class identifiers readable when names are absent in $locale', ({ locale, copy }) => {
  const html = render({ locale, teachers: [{ id: 'historical-teacher-123', name: ' ' }], classes: [{ id: 'historical-class-456', name: '' }],
    filters: { ...defaults().filters, teacherId: 'historical-teacher-123', classId: 'historical-class-456' } });
  expect(html).toContain(`${copy.teacher} · historical-teacher-123`);
  expect(html).toContain(`${copy.classLabel} · historical-class-456`);
  expect(html).not.toContain('aria-invalid');
});

it('escapes display names and unknown selections as text', () => {
  const html = render({ branches: ['<branch>'], teachers: [{ id: 'teacher-one', name: '<img src=x onerror="bad()">' }],
    filters: { ...defaults().filters, branch: '<branch>', teacherId: 'teacher-one', classId: '<unknown>' } });
  expect(html).toContain('&lt;branch&gt;'); expect(html).toContain('&lt;img src=x onerror=&quot;bad()&quot;&gt;');
  expect(html).toContain('&lt;unknown&gt;'); expect(html).not.toContain('<img');
});

it('does not turn an impossible date into a different, apparently valid teaching day', () => {
  const html = render({ filters: { ...defaults().filters, start: '2026-02-31', end: '' } });
  expect(html).toContain(`<dd>${adminPayEn.unavailable}: 2026-02-31</dd>`);
  expect(html).toContain(`<dd>${adminPayEn.unavailable}</dd>`);
});

function elements(node: ReactNode): ReactElement<Record<string, unknown>>[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement<Record<string, unknown>>(node)) return [];
  return [node, ...elements(node.props.children as ReactNode)];
}

describe('controlled filter callbacks', () => {
  it.each([
    ['payroll-start', 'start', '2026-10-03'], ['payroll-end', 'end', '2026-10-14'],
    ['admin-pay-branch', 'branch', UNASSIGNED_BRANCH], ['admin-pay-teacher', 'teacherId', 'teacher-one'],
    ['admin-pay-class', 'classId', 'class-one'],
  ])('changes only the field connected to %s', (id, field, value) => {
    const props = defaults();
    const control = elements(AdminPayScopeControls(props)).find(element => element.props.id === id);
    expect(control).toBeDefined();
    const onChange = control!.props.onChange as (event: { target: { value: string } }) => void;
    onChange({ target: { value } });
    expect(props.onChange).toHaveBeenCalledExactlyOnceWith({ [field]: value });
    expect(props.onReset).not.toHaveBeenCalled();
    expect(props.filters).toEqual(defaults().filters);
  });

  it('delegates reset without inventing a new period or changing input props', () => {
    const props = defaults();
    const reset = elements(AdminPayScopeControls(props)).find(element => element.props.className === 'admin-pay-reset');
    (reset!.props.onClick as () => void)();
    expect(props.onReset).toHaveBeenCalledExactlyOnceWith();
    expect(props.onChange).not.toHaveBeenCalled();
  });
});

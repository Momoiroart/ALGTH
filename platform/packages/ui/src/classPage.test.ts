import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CourseCard, DetailRow, PupilRow, SectionCard, StatusBand } from './classPage';
import { ChoiceGroup, WizardButton } from './wizard';

const make = createElement as unknown as (type: unknown, props: object, ...children: unknown[]) => ReactElement;
const html = (type: unknown, props: object, ...children: unknown[]) => renderToStaticMarkup(make(type, props, ...children));
const css = readFileSync(new URL('./classPage.css', import.meta.url), 'utf8');
const button = (label: string) => make(WizardButton, { variant: 'outline' }, label);

describe('StatusBand', () => {
  const steps = [
    { key: 'lessons', name: 'Lessons', sub: '12 lessons given', state: 'done', stateLabel: 'done' },
    { key: 'parents', name: 'Parents', sub: '1 of 2 linked', state: 'todo', stateLabel: 'still to do' },
  ];
  it('draws each part with its state for a screen reader, how many are left and ONE next button', () => {
    const out = html(StatusBand, { label: 'This class', steps, left: '1 thing left', doneIcon: 'v', todoIcon: '!',
      next: make(WizardButton, { variant: 'primary', big: true }, 'Next: link a parent') });
    expect(out).toContain('aria-label="This class"');
    expect(out).toContain('data-state="todo"');
    expect(out).toContain('Parents<span class="kit-sr">, still to do</span>');
    expect(out).toContain('1 thing left');
    expect(out.match(/class="kit-wz-btn"/g)).toHaveLength(1);
  });
  it('uses amber for a to-do part, never the error red', () => {
    const band = css.slice(css.indexOf('/* Status band'), css.indexOf('/* Section card'));
    expect(band).toContain('var(--color-look)');
    expect(band).not.toContain('--color-danger');
  });
  it('supports a done tone for left when the class is ready (GPT REQUEST 20:53)', () => {
    const out = html(StatusBand, { label: 'This class', steps, left: 'Class is ready', leftTone: 'done', doneIcon: 'v', todoIcon: '!' });
    expect(out).toContain('<p class="kit-cp-band-left" data-tone="done">Class is ready</p>');
  });
});

describe('SectionCard and DetailRow', () => {
  it('heads the card with its own buttons, and gives each detail its own Change button', () => {
    const out = html(SectionCard, { title: 'Class details', sub: 'One line', actions: button('Add a pupil') },
      make(DetailRow, { label: 'Teacher', value: 'Demo Teacher A', button: button('Change teacher') }),
      make(DetailRow, { label: 'Room', value: 'PK3', button: button('Change room') }));
    expect(out).toMatch(/<section class="kit-cp-card" aria-labelledby="([^"]+)">.*<h2 id="\1"/);
    expect(out).toContain('<dt>Teacher</dt><dd>Demo Teacher A</dd>');
    expect(out.match(/Change (teacher|room)/g)).toHaveLength(2);
    expect(html(SectionCard, { title: 'x', level: 3 })).toContain('<h3');
  });
});

describe('PupilRow', () => {
  const base = { initial: 'B', name: 'Demo Pupil B', usernameLabel: 'Username:', username: 'demo.pupil.b' };
  it('shows a linked parent with its pill', () => {
    const out = html(PupilRow, { ...base, state: { label: 'Signed in', tone: 'fits' },
      parent: { label: 'Parent', linked: { name: 'Demo Parent A', email: 'parent.a@example.test', chipLabel: 'Linked' }, button: button('Change parent') } });
    expect(out).toContain('Demo Parent A · parent.a@example.test');
    expect(out).toContain('data-tone="fits">Linked');
    expect(out).not.toContain('data-missing');
  });
  it('shows a linked parent by name alone when the email is not known (no trailing dot)', () => {
    const out = html(PupilRow, { ...base, state: { label: 'Signed in', tone: 'fits' },
      parent: { label: 'Parent', linked: { name: 'Demo Parent A', chipLabel: 'Linked' } } });
    expect(out).toContain('class="kit-cp-parent-who">Demo Parent A</p>');
    expect(out).not.toContain(' · ');
  });
  it('shows a missing parent in amber with what it means and the Link button, ringed when the band points to it', () => {
    const out = html(PupilRow, { ...base, highlight: true, state: { label: 'First password not used yet', tone: 'todo' }, action: button('Show first password'),
      parent: { label: 'Parent', missing: { text: 'No parent linked yet.', hint: 'Find or make the parent account' }, button: button('Link a parent') } });
    expect(out).toContain('data-highlight="true"');
    expect(out).toContain('data-missing=""');
    expect(out).toContain('class="kit-cp-parent-missing">No parent linked yet.');
    expect(out).toContain('data-tone="todo"');
    expect(out).toContain('Show first password');
    expect(out).toContain('<span class="kit-cp-pupil-username">demo.pupil.b</span>');
  });
});

describe('CourseCard', () => {
  it('is a choice card with its count and pay line, or what is missing with a button outside its label', () => {
    const out = html(ChoiceGroup, { legend: 'Course', name: 'c', layout: 'cards', tick: 'v' },
      make(CourseCard, { value: 'py', checked: true, onChange: vi.fn(), title: 'HKICO Python', count: '12 lessons', ready: { text: 'Pay: ฿500 / 90 min · 2 teachers', icon: 'v' } }),
      make(CourseCard, { value: 'bl', checked: false, onChange: vi.fn(), title: 'HKICO Blockly', count: '10 lessons', missing: { text: 'Pay and teachers not set up yet', button: button('Set up pay and teachers') } }));
    expect(out).toContain('type="radio"');
    expect(out).toContain('12 lessons');
    expect(out).toContain('Pay: ฿500 / 90 min · 2 teachers');
    // The fix button is not inside the label, so pressing it never picks the course.
    expect(out).toMatch(/<\/label><div class="kit-cp-course-button"><button[^>]*>.*Set up pay and teachers/);
  });
});

describe('class page sheet', () => {
  it('keeps staff targets at 44 px through the wizard button, and stacks on phones', () => {
    expect(css).toMatch(/\.kit-cp-pupil-badge \{[^}]*width: 44px; height: 44px/);
    expect(css).toMatch(/@media \(max-width: 899px\) \{\s*\.kit-cp-band \{ grid-template-columns: minmax\(0, 1fr\); \}/);
    expect(css).toMatch(/\.kit-cp-band-next > \.kit-wz-btn \{ width: 100%/);
  });
});

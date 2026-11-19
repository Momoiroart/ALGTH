import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ChoiceCard, ChoiceChip, ChoiceGroup, ClashWarning, CodeField, Confirmation, DateField, formatKitDate, formatKitTime, kitTimes, MeetingList, ModeCard, NumberField, PayPreview, SelectField, StepRail, SummaryPanel, TextField, TimeField, WizardButton, WizardFrame, WizardNav } from './wizard';
import type { ChoiceGroupProps } from './wizard';

const css = readFileSync(new URL('./wizard.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const tokens = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
const pic = (name: string) => createElement('svg', { 'data-pic': name });
const noop = () => undefined;
const group = (props: Omit<ChoiceGroupProps, 'children'>, ...children: ReactNode[]) => createElement(ChoiceGroup, { ...props, children });
/** The body of the first rule whose selector is exactly `selector`. */
function rule(selector: string, from = bare): string {
  const at = from.indexOf(`\n${selector} {`);
  const start = at >= 0 ? at + 1 : from.startsWith(`${selector} {`) ? 0 : -1;
  if (start < 0) throw new Error(`no rule ${selector}`);
  return from.slice(start, from.indexOf('}', start) + 1);
}
/** A media block's text, from its query to the matching close. */
function media(query: string): string {
  const start = bare.indexOf(`@media (${query}) {`);
  if (start < 0) throw new Error(`no media ${query}`);
  let depth = 0;
  for (let at = bare.indexOf('{', start); at < bare.length; at += 1) {
    if (bare[at] === '{') depth += 1;
    if (bare[at] === '}') { depth -= 1; if (depth === 0) return bare.slice(start, at + 1); }
  }
  return bare.slice(start);
}

const steps = [
  { key: 'course', name: 'Course & campus', sub: 'What and where', state: 'done', stateLabel: 'Done' },
  { key: 'schedule', name: 'Schedule', sub: 'Days and times', state: 'now', stateLabel: 'This step' },
  { key: 'teacher', name: 'Teacher', state: 'ahead', stateLabel: 'Not yet' },
  { key: 'pay', name: 'Pay & confirm', state: 'ahead', stateLabel: 'Not yet' },
] as const;

describe('StepRail', () => {
  const html = renderToStaticMarkup(createElement(StepRail, { label: 'Steps to make a class', steps, count: 'Step 2 of 4', doneIcon: pic('tick'), onGo: noop }));
  it('is a named nav with an ordered list, one item per step, in order, sized by the step count', () => {
    expect(html).toMatch(/^<nav class="kit-wz-rail" aria-label="Steps to make a class"><p class="kit-wz-rail-count" aria-hidden="true">Step 2 of 4<\/p><ol class="kit-wz-steps" style="--kit-wz-count:4">/);
    expect(html.match(/<li class="kit-wz-step"/g)).toHaveLength(4);
    expect(html.indexOf('Course &amp; campus')).toBeLessThan(html.indexOf('Schedule')); expect(html.indexOf('Teacher')).toBeLessThan(html.indexOf('Pay &amp; confirm'));
  });
  it('marks only the current step, and says where you are on it', () => {
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toContain('data-state="now" aria-current="step"');
    expect(html.match(/class="kit-wz-count"/g)).toHaveLength(1); expect(html).toContain('<span class="kit-wz-count">Step 2 of 4</span>');
  });
  it('says each state in words as well as by the circle', () => {
    for (const word of ['Done', 'This step', 'Not yet']) expect(html).toContain(`<span class="kit-sr">${word}</span>`);
    expect(html).toContain('data-pic="tick"'); expect(html).toContain('<span class="kit-wz-dot" aria-hidden="true">3</span>');
  });
  it('lets you go back to a done step, never jump ahead', () => {
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toMatch(/data-state="done"><button type="button" class="kit-wz-step-go">/);
    const still = renderToStaticMarkup(createElement(StepRail, { label: 'Steps', steps, count: 'Step 2 of 4', doneIcon: pic('tick') }));
    expect(still).not.toContain('<button');
  });
  it('keeps every step name on screen: under 760 px the rail goes two by two, nothing hidden (gate-P4 aa3525ae #1)', () => {
    expect(bare).not.toMatch(/kit-wz-step[^{]*\{[^}]*display: none/);
    const phone = media('max-width: 760px');
    expect(phone).toContain('.kit-wz-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }');
    // No name or step text is clipped away on a phone; only the sub line goes (and it is still read), from 1024 px.
    expect(phone).not.toMatch(/kit-wz-step-(text|name)[^{]*\{[^}]*(clip-path|position: absolute)/);
    expect(phone).toContain('min-height: calc(var(--target-size) + 12px)');
    // "Step 2 of 4" gets its own line over the rail on a tablet or phone (hidden from a screen reader there, so it is
    // read once), so a narrow Thai cell never splits it as "Step 4 of / 4" (768 r4).
    const tablet = media('max-width: 1024px');
    expect(rule('.kit-wz-rail-count')).toContain('display: none');
    expect(tablet).toContain('.kit-wz-rail-count { display: block;');
    expect(tablet).toContain('.kit-wz-count { position: absolute; width: 1px;');
    expect(tablet).toContain('.kit-wz-step-sub { position: absolute;');
  });
  it('lands the current circle on the 420 ms elastic step and grows its bar, from the motion tokens (gate P4 kit 9)', () => {
    expect(rule('.kit-wz-step[data-state=now] .kit-wz-dot')).toContain('animation: kit-wz-land var(--duration-land) var(--ease-land) both;');
    expect(rule('.kit-wz-step[data-state=now]::after')).toContain('animation: kit-wz-bar var(--duration-land) var(--ease-land) both;');
    expect(rule('.kit-wz-done-badge')).toContain('animation: kit-wz-land var(--duration-land) var(--ease-land) both;');
    expect(bare).not.toMatch(/cubic-bezier\(|\d+ms/);
    expect(tokens).toContain('--ease-land: cubic-bezier(.34, 1.56, .64, 1);'); expect(tokens).toContain('--duration-land: 420ms;');
    expect(rule(':root[data-motion=calm]', tokens)).toContain('--duration-land: .01ms;');
  });
  it('keeps the done steps on screen but not pressable while the class is being made (gate P4 kit 1)', () => {
    const busy = renderToStaticMarkup(createElement(StepRail, { label: 'Steps', steps, count: 'Step 2 of 4', doneIcon: pic('tick'), onGo: noop, disabled: true }));
    expect(busy).toContain('<button type="button" class="kit-wz-step-go" disabled="">');
    expect(rule('button.kit-wz-step-go:disabled')).toContain('cursor: not-allowed');
    expect(rule('button.kit-wz-step-go:disabled:hover')).toContain('background: transparent');
  });
});

describe('ChoiceGroup with chips, cards and the four modes', () => {
  const chips = renderToStaticMarkup(group({ legend: 'Which days?', name: 'days', multiple: true, layout: 'chips', tick: pic('tick'), hint: 'Pick every day the class meets' },
    createElement(ChoiceChip, { label: 'Sat', fullLabel: 'Saturday', value: 'sat', checked: true, onChange: noop }),
    createElement(ChoiceChip, { label: 'Sun', fullLabel: 'Sunday', value: 'sun', checked: false, onChange: noop })));
  it('is a fieldset whose question is the legend, with the hint read by every choice', () => {
    expect(chips).toMatch(/^<fieldset class="kit-wz-group"><legend class="kit-wz-legend">Which days\?<\/legend><p class="kit-wz-hint" id="([^"]+)">/);
    const hintId = chips.match(/class="kit-wz-hint" id="([^"]+)"/)?.[1];
    expect(chips.match(new RegExp(`aria-describedby="${hintId}"`, 'g'))).toHaveLength(2);
    expect(chips).toContain('<div class="kit-wz-options" data-layout="chips">');
  });
  it('uses real checkboxes for many and radios for one, so the keyboard works as usual (no drop-down)', () => {
    expect(chips.match(/<input class="kit-wz-input" type="checkbox"[^>]* name="days"/g)).toHaveLength(2);
    expect(chips).not.toContain('<select');
    const one = renderToStaticMarkup(group({ legend: 'Campus', name: 'campus', layout: 'chips', tick: pic('tick') },
      createElement(ChoiceChip, { label: 'Samyan', value: 'samyan', checked: false, onChange: noop })));
    expect(one).toContain('type="radio" name="campus" value="samyan"');
  });
  it('shows a pick with a tick, never by colour alone, and reads a short chip by its full name', () => {
    expect(chips.match(/class="kit-wz-tick"/g)).toHaveLength(1);
    expect(chips).toContain('<span aria-hidden="true">Sat</span><span class="kit-sr">Saturday</span>');
  });
  it('marks the cause of a problem invalid and links it to the problem beside it', () => {
    const bad = renderToStaticMarkup(group({ legend: 'Room', name: 'room', layout: 'chips', tick: pic('tick'), invalid: true, problemId: 'room-clash' },
      createElement(ChoiceChip, { label: 'Room 3', value: 'r3', checked: true, onChange: noop })));
    expect(bad).toContain('<fieldset class="kit-wz-group" data-invalid="true">');
    expect(bad).toContain('aria-invalid="true" aria-describedby="room-clash"');
  });
  it('shows its own short problem under the choices, only while invalid, and the choices read it', () => {
    const need = renderToStaticMarkup(group({ legend: 'Which days?', name: 'days', multiple: true, layout: 'chips', tick: pic('tick'), invalid: true, problemId: 'need-day', problem: 'Pick at least one day' },
      createElement(ChoiceChip, { label: 'Mon', value: '0', checked: false, onChange: noop })));
    // Its own line has its own id; an outside clash named by problemId is read as well, never sharing that id (gate P4 kit 9).
    const ownId = need.match(/<p class="kit-wz-problem" id="([^"]+)">/)?.[1];
    expect(ownId).toBeTruthy(); expect(ownId).not.toBe('need-day');
    expect(need).toContain(`aria-invalid="true" aria-describedby="${ownId} need-day"`);
    expect(need).toMatch(/<\/div><p class="kit-wz-problem" id="[^"]+">Pick at least one day<\/p><\/fieldset>$/);
    expect(need.match(/id="need-day"/g)).toBeNull();
    const fine = renderToStaticMarkup(group({ legend: 'Which days?', name: 'days', multiple: true, layout: 'chips', tick: pic('tick'), problem: 'Pick at least one day' },
      createElement(ChoiceChip, { label: 'Mon', value: '0', checked: true, onChange: noop })));
    expect(fine).not.toContain('kit-wz-problem');
    expect(rule('.kit-wz-problem')).toContain('color: var(--color-look)');
    expect(rule('.kit-wz-problem')).toContain('border: 1px solid var(--color-look)');
    // No side-stripe accent (Impeccable side-tab): a full edge on both the problem line and the no-rule pay line.
    expect(rule('.kit-wz-problem')).not.toContain('border-inline-start');
    expect(rule('.kit-wz-pay-missing')).toContain('border: 1px solid var(--color-look)');
  });
  it('throws when a choice sits outside its group', () => {
    expect(() => renderToStaticMarkup(createElement(ChoiceChip, { label: 'x', value: 'x', checked: false, onChange: noop }))).toThrow('ChoiceChip sits inside a ChoiceGroup');
  });
  it('builds a course card with a toned kicker, a title and a line', () => {
    const card = renderToStaticMarkup(group({ legend: 'Course', name: 'course', layout: 'cards', tick: pic('tick') },
      createElement(ChoiceCard, { kicker: 'HKICO', kickerTone: 'fits', title: 'Python Start', line: 'Ages 10-14', value: 'py', checked: true, onChange: noop })));
    expect(card).toContain('<label class="kit-wz-card"><input class="kit-wz-input" type="radio" name="course" checked="" value="py"');
    expect(card).toContain('<span class="kit-wz-kicker" data-tone="fits">HKICO</span><span class="kit-wz-card-title">Python Start</span><span class="kit-wz-card-line">Ages 10-14</span>');
  });
  it('builds the four schedule modes with their picture, words and example', () => {
    const modes = (['weekly', 'oneDay', 'intensive', 'flexible'] as const).map(mode => createElement(ModeCard, { key: mode, mode, icon: pic(mode), title: mode, line: `${mode} line`, example: mode === 'intensive' ? 'e.g. 180 min a day' : undefined, checked: mode === 'weekly', onChange: noop }));
    const html = renderToStaticMarkup(group({ legend: 'How does it meet?', name: 'mode', layout: 'modes', tick: pic('tick') }, ...modes));
    expect(html.match(/<label class="kit-wz-card" data-mode="/g)).toHaveLength(4);
    for (const mode of ['weekly', 'oneDay', 'intensive', 'flexible']) expect(html).toContain(`value="${mode}"`);
    expect(html).toContain('<span class="kit-wz-mode-icon" aria-hidden="true"><svg data-pic="weekly"></svg></span>');
    expect(html).toContain('<span class="kit-wz-card-example">e.g. 180 min a day</span>');
  });
  it('lays the modes 4 across, 2 by 2 under 1180 px and 1 per row on a phone', () => {
    expect(rule('.kit-wz-options[data-layout=modes]')).toContain('repeat(4, minmax(0, 1fr))');
    expect(media('max-width: 1180px')).toContain('repeat(2, minmax(0, 1fr))');
    expect(media('max-width: 480px')).toContain('grid-template-columns: 1fr;');
  });
  it('draws the focus ring on the chip or card, in the primary colour', () => {
    expect(bare).toContain('.kit-wz-chip:has(.kit-wz-input:focus-visible), .kit-wz-card:has(.kit-wz-input:focus-visible) { outline: 3px solid var(--color-primary); outline-offset: var(--focus-offset); }');
  });
  it('keeps a picked card the same size (the 2 px edge is always there)', () => {
    expect(rule('.kit-wz-card')).toContain('border: 2px solid var(--color-border)');
    expect(rule('.kit-wz-card:has(.kit-wz-input:checked)')).not.toMatch(/border-width|border:/);
  });
});

describe('WizardButton and WizardNav', () => {
  it('is a 44 px button with control radius 14 in three looks', () => {
    const html = renderToStaticMarkup(createElement(WizardButton, { variant: 'primary', iconAfter: pic('arrow'), big: true, children: 'Next: Teacher' }));
    expect(html).toBe('<button class="kit-wz-btn" data-variant="primary" data-big="true" type="button"><span>Next: Teacher</span><span class="kit-wz-btn-icon" aria-hidden="true"><svg data-pic="arrow"></svg></span></button>');
    expect(rule('.kit-wz-btn')).toContain('min-height: var(--target-size)'); expect(rule('.kit-wz-btn')).toContain('border-radius: var(--radius-control)');
    for (const look of ['primary', 'outline', 'quiet']) expect(bare).toContain(`.kit-wz-btn[data-variant=${look}] {`);
  });
  it('says it is working and cannot be pressed twice, but keeps the focus (aria-disabled, not disabled; gate P4 kit 4)', () => {
    const busy = renderToStaticMarkup(createElement(WizardButton, { variant: 'primary', busy: true, type: 'submit', children: 'Make the class' }));
    expect(busy).toBe('<button class="kit-wz-btn" data-variant="primary" type="button" aria-disabled="true" aria-busy="true"><span>Make the class</span></button>');
    expect(busy).not.toContain('disabled=""');
    // A plain disabled button is still natively disabled.
    expect(renderToStaticMarkup(createElement(WizardButton, { variant: 'outline', disabled: true, children: 'Back' }))).toContain('type="button" disabled=""');
    expect(bare).toContain('.kit-wz-btn:disabled, .kit-wz-btn[aria-disabled=true]:not([aria-busy=true]) {');
    expect(bare).toContain('.kit-wz-btn:active:not(:disabled):not([aria-disabled=true])');
  });
  it('can be a link, and a link that cannot be followed yet has no href (gate P4 kit 9)', () => {
    expect(renderToStaticMarkup(createElement(WizardButton, { variant: 'outline', href: '/admin/classes/1', children: 'Open the class' }))).toMatch(/^<a class="kit-wz-btn" data-variant="outline" href="\/admin\/classes\/1">/);
    const off = renderToStaticMarkup(createElement(WizardButton, { variant: 'outline', href: '/admin/classes/1', disabled: true, children: 'Open the class' }));
    expect(off).toBe('<a class="kit-wz-btn" data-variant="outline" role="link" tabindex="0" aria-disabled="true"><span>Open the class</span></a>');
  });
  it('puts Save and the status on one side, Back and Next on the other, the status read when it changes', () => {
    const html = renderToStaticMarkup(createElement(WizardNav, { sticky: true, save: 'SAVE', status: 'Step 1 is filled in', back: 'BACK', next: 'NEXT' }));
    expect(html).toBe('<div class="kit-wz-nav" data-sticky="true"><div class="kit-wz-nav-side">SAVE<p class="kit-wz-status" role="status">Step 1 is filled in</p></div><div class="kit-wz-nav-main">BACKNEXT</div></div>');
    expect(rule('.kit-wz-nav[data-sticky]')).toContain('bottom: var(--kit-wz-nav-bottom, 0)');
  });
  it('keeps the status region in the page while empty, so "Making the class…" is read when it comes (gate P4 kit 2)', () => {
    const empty = renderToStaticMarkup(createElement(WizardNav, { save: 'SAVE', status: null, next: 'NEXT' }));
    expect(empty).toContain('<p class="kit-wz-status" role="status"></p>');
    const status = rule('.kit-wz-status:empty');
    expect(status).not.toContain('display: none'); expect(status).toContain('clip-path: inset(50%)');
    const busy = renderToStaticMarkup(createElement(WizardNav, { save: 'SAVE', status: 'Making the class…', statusTone: 'busy', next: 'NEXT' }));
    expect(busy).toContain('<p class="kit-wz-status" role="status" data-tone="busy">Making the class…</p>');
    expect(rule('.kit-wz-status[data-tone=busy]')).toContain('color: var(--color-ink)');
  });
  it('stacks Back over Next, each the full width, on a phone, in the order a keyboard visits', () => {
    const phone = media('max-width: 560px');
    expect(phone).toContain('.kit-wz-nav-main { display: grid; grid-template-columns: 1fr;');
    expect(phone).toContain('.kit-wz-nav-main .kit-wz-btn { width: 100%;');
    expect(phone).not.toMatch(/order:|reverse/);
  });
  it('says what is still missing in the look tone, not the done green', () => {
    const html = renderToStaticMarkup(createElement(WizardNav, { status: 'Pick at least one day', statusTone: 'missing', next: 'NEXT' }));
    expect(html).toContain('<p class="kit-wz-status" role="status" data-tone="missing">Pick at least one day</p>');
    expect(rule('.kit-wz-status[data-tone=missing]')).toContain('color: var(--color-look)');
  });
  it('frames a step as one card: the rail on top, the questions, the footer last', () => {
    const html = renderToStaticMarkup(createElement(WizardFrame, { rail: 'RAIL', nav: 'NAV', children: 'QUESTIONS' }));
    expect(html).toBe('<div class="kit-wz-frame">RAIL<div class="kit-wz-body">QUESTIONS</div>NAV</div>');
    expect(rule('.kit-wz-frame')).toContain('border-radius: var(--radius-card)');
  });
  it('locks the questions while the class is being made, and says the card is busy (gate P4 kit 1)', () => {
    const html = renderToStaticMarkup(createElement(WizardFrame, { rail: 'RAIL', nav: 'NAV', children: 'QUESTIONS', busy: true }));
    expect(html).toBe('<div class="kit-wz-frame" aria-busy="true">RAIL<div class="kit-wz-body" inert="">QUESTIONS</div>NAV</div>');
  });
});

describe('SummaryPanel, PayPreview, ClashWarning, Confirmation', () => {
  it('lists every answer with a named Change link, a list as pills', () => {
    const html = renderToStaticMarkup(createElement(SummaryPanel, { title: 'Check before you make the class', editIcon: pic('pencil'), rows: [
      { key: 'days', label: 'Days', value: ['Sat', 'Sun'], note: 'Skips 2 days off', editLabel: 'Change', editName: 'Change the days', onEdit: noop },
      { key: 'room', label: 'Room', value: 'Room 3' },
    ] }));
    expect(html).toMatch(/^<section class="kit-wz-summary" aria-labelledby="([^"]+)"><h3 class="kit-wz-title" id="\1">Check before you make the class<\/h3><dl class="kit-wz-sum-list">/);
    expect(html).toContain('<ul class="kit-wz-pills"><li>Sat</li><li>Sun</li></ul><span class="kit-wz-sum-note">Skips 2 days off</span>');
    expect(html).toContain('aria-label="Change the days"'); expect(html.match(/kit-wz-sum-edit/g)).toHaveLength(1);
  });
  it('takes the heading level the page needs', () => {
    expect(renderToStaticMarkup(createElement(SummaryPanel, { title: 'T', rows: [], level: 2 }))).toContain('<h2 class="kit-wz-title"');
  });
  it('shows pay as written lines and a total, with where it comes from', () => {
    const html = renderToStaticMarkup(createElement(PayPreview, { title: 'Teacher pay', source: 'From the pay rules', lines: [{ key: 'a', label: '12 meetings', amount: 'A1' }], total: { label: 'Total', amount: 'T1' } }));
    expect(html).toContain('<div class="kit-wz-pay-row"><dt>12 meetings</dt><dd class="kit-wz-amount">A1</dd></div><div class="kit-wz-pay-row" data-total=""><dt>Total</dt><dd class="kit-wz-amount">T1</dd></div>');
    expect(html).toContain('<p class="kit-wz-pay-source">From the pay rules</p>');
  });
  it('shows no number at all when there is no pay rule, and never works one out', () => {
    const html = renderToStaticMarkup(createElement(PayPreview, { title: 'Teacher pay', source: 'From the pay rules', missing: 'No pay rule yet: ask the office', lines: [{ key: 'a', label: '12 meetings', amount: 'A1' }], total: { label: 'Total', amount: 'T1' } }));
    expect(html).toContain('<p class="kit-wz-pay-missing">No pay rule yet: ask the office</p>');
    expect(html).not.toContain('A1'); expect(html).not.toContain('T1'); expect(html).not.toContain('kit-wz-amount');
    // No rule, no numbers: the line about where the numbers come from goes too, so the panel never contradicts itself.
    expect(html).not.toContain('kit-wz-pay-source');
    expect(rule('.kit-wz-pay-missing')).toContain('display: flex');
    const source = readFileSync(new URL('./wizard.tsx', import.meta.url), 'utf8');
    expect(source).not.toMatch(/amount\s*[*+\-/]|rate\s*[*+\-/]/);
  });
  it('takes the pay heading level the page needs (gate P4 kit 9)', () => {
    const html = renderToStaticMarkup(createElement(PayPreview, { title: 'Teacher pay', source: 'S', lines: [], level: 4 }));
    expect(html).toMatch(/<h4 class="kit-wz-title" id="[^"]+">Teacher pay<\/h4>/);
    expect(renderToStaticMarkup(createElement(PayPreview, { title: 'Teacher pay', source: 'S', lines: [] }))).toContain('<h3 class="kit-wz-title"');
  });
  it('puts a clash in words beside its cause, with the way out; quiet when it is there on load (gate P4 kit 5)', () => {
    const props = { id: 'room-clash', title: 'Room 3 is taken', meeting: 'Sat 22 Nov, 10:00 to 11:30', cause: 'Scratch B is in Room 3 then', fix: 'FIX', icon: pic('alert') };
    const html = renderToStaticMarkup(createElement(ClashWarning, props));
    expect(html).toBe('<div class="kit-wz-clash" id="room-clash"><span class="kit-wz-clash-icon" aria-hidden="true"><svg data-pic="alert"></svg></span><div class="kit-wz-clash-body"><p class="kit-wz-clash-title">Room 3 is taken</p><p class="kit-wz-clash-line">Sat 22 Nov, 10:00 to 11:30</p><p class="kit-wz-clash-line">Scratch B is in Room 3 then</p><div class="kit-wz-clash-fix">FIX</div></div></div>');
    // Read out at once only when it has just appeared after a pick.
    expect(renderToStaticMarkup(createElement(ClashWarning, { ...props, announce: true }))).toMatch(/^<div class="kit-wz-clash" id="room-clash" role="alert">/);
  });
  it('lands on a focusable heading that names what was made, with the next steps', () => {
    const html = renderToStaticMarkup(createElement(Confirmation, { icon: pic('tick'), title: 'Class made', line: '12 meetings', actions: 'ADD PUPILS' }));
    expect(html).toMatch(/^<section class="kit-wz-done" aria-labelledby="([^"]+)"><span class="kit-wz-done-badge" aria-hidden="true">/);
    expect(html).toMatch(/<h2 class="kit-wz-done-title" id="[^"]+" tabindex="-1">Class made<\/h2>/);
    expect(html).toContain('<div class="kit-wz-done-actions">ADD PUPILS</div>');
    // The done screen takes the step's place: focus lands without the page jumping (gate P4 kit 9).
    const source = readFileSync(new URL('./wizard.tsx', import.meta.url), 'utf8');
    expect(source).toContain('heading.current?.focus({ preventScroll: true })');
  });
});

describe('fields: TextField, DateField, CodeField (gate P4 kit 8)', () => {
  it('writes a date in the page language: Thai with the Buddhist year, English day month year', () => {
    expect(formatKitDate('2026-11-15', 'th')).toBe('15 พ.ย. 2569');
    expect(formatKitDate('2026-11-15', 'en')).toBe('15 Nov 2026');
    expect(formatKitDate('2026-01-01', 'th-TH')).toBe('1 ม.ค. 2569');
    expect(formatKitDate('', 'th')).toBe(''); expect(formatKitDate('15/11/2026', 'en')).toBe(''); expect(formatKitDate('2026-13-40', 'en')).toBe('');
  });
  it('labels a text box, reads its help, and shows a problem in words with a picture', () => {
    const fine = renderToStaticMarkup(createElement(TextField, { label: 'Class name', requiredLabel: '(needed)', value: 'Scratch Sat', onChange: noop, help: 'Parents see this name' }));
    const id = fine.match(/<label class="kit-wz-label" for="([^"]+)">/)?.[1];
    expect(fine).toContain(`<label class="kit-wz-label" for="${id}">Class name<span class="kit-wz-need">(needed)</span></label>`);
    const helpId = fine.match(/<p class="kit-wz-help" id="([^"]+)">Parents see this name<\/p>/)?.[1];
    expect(fine).toContain(`<input class="kit-wz-box" id="${id}" type="text" autoComplete="off" aria-required="true" aria-describedby="${helpId}" value="Scratch Sat"/>`);
    expect(fine).not.toContain('aria-invalid'); expect(fine).not.toContain('kit-wz-field-error');
    const bad = renderToStaticMarkup(createElement(TextField, { label: 'Class name', value: '', onChange: noop, help: 'H', error: 'Give the class a name', errorIcon: pic('alert') }));
    const errorId = bad.match(/<p class="kit-wz-field-error" id="([^"]+)">/)?.[1];
    expect(bad).toMatch(new RegExp(`aria-invalid="true" aria-describedby="[^" ]+ ${errorId}"`));
    expect(bad).toContain('<span aria-hidden="true"><svg data-pic="alert"></svg></span><span>Give the class a name</span>');
  });
  it('shows a picked day in the page language and opens the device calendar from the box or a named 44 px button', () => {
    const html = renderToStaticMarkup(createElement(DateField, { label: 'Start date', value: '2026-11-15', onChange: noop, locale: 'th', pickLabel: 'เลือกวันเริ่ม', icon: pic('calendar'), min: '2026-11-01' }));
    expect(html).toMatch(/<input class="kit-wz-box" id="[^"]+" type="text" readOnly="" data-pick="" value="15 พ.ย. 2569"\/>/);
    const picker = html.match(/<button\b[^>]*>[\s\S]*?<\/button>/)?.[0] ?? '';
    expect(picker).toMatch(/type="button"/);
    expect(picker).toContain('<span class="kit-wz-btn-icon" aria-hidden="true"><svg data-pic="calendar"></svg></span><span>เลือกวันเริ่ม</span>');
    expect(html).toContain('<input class="kit-wz-date-native" type="date" tabindex="-1" aria-hidden="true" min="2026-11-01" value="2026-11-15"/>');
    const empty = renderToStaticMarkup(createElement(DateField, { label: 'Start date', value: '', onChange: noop, locale: 'en', pickLabel: 'Pick', icon: pic('c'), placeholder: 'Pick a day' }));
    expect(empty).toContain('readOnly="" data-pick="" placeholder="Pick a day" value=""/>');
    expect(empty).toContain('<span>Pick</span></button>');
    expect(html.match(/type="date"/g)).toHaveLength(1);
    expect(html.match(/data-pick=""/g)).toHaveLength(1);
    expect(rule('.kit-wz-btn')).toContain('min-height: var(--target-size)');
    expect(html).toContain('<div class="kit-wz-field-row" data-stack="">');
    expect(bare).toContain('@media (max-width: 480px) {\n  .kit-wz-field-row[data-stack] { flex-direction: column; }');
    expect(rule('.kit-wz-date-native')).toContain('pointer-events: none');
  });
  it('shows a made code read-only in the code font, with a named Copy button and a "copied" line kept in the page', () => {
    const html = renderToStaticMarkup(createElement(CodeField, { label: 'Class code', value: 'SCR-SAT-26B', help: 'Pupils type this code', copyLabel: 'Copy', copyName: 'Copy the class code', copiedText: 'Copied', failedText: 'Could not copy', icon: pic('copy') }));
    expect(html).toMatch(/<input class="kit-wz-box" id="[^"]+" type="text" readOnly="" data-code="" spellCheck="false" aria-describedby="[^"]+" value="SCR-SAT-26B"\/>/);
    expect(html).toContain('<div class="kit-wz-field-row" data-stack="">');
    expect(html).toContain('aria-label="Copy the class code"><span class="kit-wz-btn-icon" aria-hidden="true"><svg data-pic="copy"></svg></span><span>Copy</span></button>');
    expect(html).toMatch(/<p class="kit-wz-field-said" role="status"><\/p><\/div>$/);
    expect(rule('.kit-wz-field-said:empty')).toContain('clip-path: inset(50%)');
    expect(rule('.kit-wz-box[data-code]')).toContain('font-family: var(--font-code)');
  });
  it('builds every box 44 px high at the control radius with a 3:1 edge and the primary focus ring', () => {
    const box = rule('.kit-wz-box');
    expect(box).toContain('min-height: var(--target-size)'); expect(box).toContain('border-radius: var(--radius-control)'); expect(box).toContain('border: 1px solid var(--color-input-border)');
    expect(rule('.kit-wz-box:focus-visible')).toContain('outline: 3px solid var(--color-primary)');
    expect(bare).toContain('.kit-wz-field-row[data-stack] .kit-wz-btn { width: 100%; }');
  });
});

describe('wizard.css', () => {
  it('uses tokens only: no raw colour, no gradient', () => {
    expect(bare).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(|gradient\(/i);
  });
  it('sets every font size from a type token (no raw px fonts) and never uses the code font (gate-P4 aa3525ae)', () => {
    const sizes = [...bare.matchAll(/font-size: ([^;]+);/g)].map(match => match[1]);
    expect(sizes.length).toBeGreaterThan(10);
    for (const size of sizes) expect(size).toMatch(/^var\(--type-(small|body|h3|h2|h1)\)$/);
    // The code font only on a made code (CodeField), never on names or amounts.
    expect(bare.match(/--font-code/g)).toHaveLength(1);
    expect(rule('.kit-wz-box[data-code]')).toContain('var(--font-code)');
  });
  it('keeps instructions, help, errors and outcome messages at the 16 px body floor with Thai-safe 1.7 leading', () => {
    expect(rule(':root', tokens)).toContain('--type-body: 16px;');
    for (const selector of ['.kit-wz-hint', '.kit-wz-card-line', '.kit-wz-card-example', '.kit-wz-sum-note', '.kit-wz-pay-source', '.kit-wz-help', '.kit-wz-field-error', '.kit-wz-status', '.kit-wz-field-said']) {
      expect(rule(selector), selector).toContain('font-size: var(--type-body);');
      expect(rule(selector), selector).toContain('line-height: 1.7;');
    }
  });
  it('rounds buttons and fills at the control radius and cards at the card radius', () => {
    expect(rule('.kit-wz-card')).toContain('border-radius: var(--radius-card)');
    expect(rule('.kit-wz-mode-icon')).toContain('border-radius: var(--radius-control)');
    expect(bare).not.toMatch(/border-radius: \d+px/);
  });
  it('keeps body lines at 1.5 or more and headings at 1.35 or more, Thai headings at 1.5 (design.md)', () => {
    const lines = [...bare.matchAll(/([^{}]+)\{[^}]*line-height: ([\d.]+)/g)].map(match => ({ selector: match[1].trim(), height: Number(match[2]) }));
    const headings = /kit-wz-(legend|card-title|title|done-title|amount)|kit-wz-dot/;
    for (const { selector, height } of lines) {
      if (headings.test(selector)) expect(height, selector).toBeGreaterThanOrEqual(selector.includes('kit-wz-dot') ? 1 : 1.35);
      else expect(height, selector).toBeGreaterThanOrEqual(1.5);
    }
    expect(bare).toContain(':lang(th) .kit-wz-legend, :lang(th) .kit-wz-card-title, :lang(th) .kit-wz-title, :lang(th) .kit-wz-done-title { line-height: 1.5; }');
    expect(bare).not.toMatch(/letter-spacing|text-transform: uppercase/);
  });
  it('rings every focus in the primary colour', () => {
    const outlines = [...bare.matchAll(/outline: ([^;]+);/g)].map(match => match[1]).filter(value => value !== 'none');
    expect(outlines.length).toBeGreaterThanOrEqual(4);
    for (const value of outlines) expect(value).toBe('3px solid var(--color-primary)');
  });
  it('keeps every target 44 px or more: on a phone the 32 px circle sits in a 56 px step cell, the cell is the target (gate P4 kit 10)', () => {
    for (const selector of ['.kit-wz-chip', '.kit-wz-btn', '.kit-wz-box']) expect(rule(selector)).toContain('min-height: var(--target-size)');
    expect(rule('.kit-wz-step-go')).toContain('min-height: calc(var(--target-size) + 28px)');
    const phone = media('max-width: 760px');
    expect(phone).toContain('.kit-wz-dot { width: 32px; height: 32px;');
    expect(phone).toContain('.kit-wz-step-go { gap: 10px; padding: 10px 12px; min-height: calc(var(--target-size) + 12px); }');
  });
  it('stops the landing and the press when the device or the page asks for calm', () => {
    expect(media('prefers-reduced-motion: reduce')).toContain('.kit-wz-done-badge { animation: none; }');
    expect(bare).toContain(':root[data-motion=calm] .kit-wz-step[data-state=now] .kit-wz-dot, :root[data-motion=calm] .kit-wz-step[data-state=now]::after, :root[data-motion=calm] .kit-wz-done-badge { animation: none; }');
  });
});

describe('the staff look (.kit-staff in tokens.css)', () => {
  const light = rule('.kit-staff', tokens);
  const dark = rule(':root[data-theme=dark] .kit-staff', tokens);
  it('turns the pieces Forest Scholar Pine', () => {
    expect(light).toContain('--color-primary: #195b4e;'); expect(light).toContain('--color-on-primary: #ffffff;');
  });
  it('gives every pill tone and danger its own dark pair (gate-P4 aa3525ae: dark pills 1.1:1)', () => {
    for (const name of ['fits', 'fits-bg', 'look', 'look-bg', 'saved', 'saved-bg', 'danger', 'danger-soft', 'primary', 'primary-soft', 'on-primary', 'input-border']) expect(dark).toContain(`--color-${name}:`);
  });
});

describe('select, time, number and meetings (GPT REQUEST 19 Nov 21:04)', () => {
  const html = (node: ReturnType<typeof createElement>) => renderToStaticMarkup(node);
  it('SelectField: a labelled device list in the kit box, a placeholder that cannot be picked back, help and problem read by the box', () => {
    const out = html(createElement(SelectField, { label: 'Day', value: '', onChange: noop, placeholder: 'Pick a day', help: 'The day it meets', error: 'Pick a day first', errorIcon: pic('alert'), requiredLabel: '(needed)',
      options: [{ value: 'sat', label: 'Saturday' }, { value: 'sun', label: 'Sunday' }] }));
    expect(out).toMatch(/<label class="kit-wz-label" for="([^"]+)">Day<span class="kit-wz-need">\(needed\)<\/span><\/label><span class="kit-wz-select"><select class="kit-wz-box" id="\1"/);
    expect(out).toContain('<option value="" disabled="" selected="">Pick a day</option><option value="sat">Saturday</option><option value="sun">Sunday</option>');
    expect(out).toContain('aria-invalid="true"'); expect(out).toContain('aria-required="true"');
    const [, described] = out.match(/aria-describedby="([^"]+)"/)!;
    expect(described.split(' ')).toHaveLength(2);
    expect(out).toContain('<p class="kit-wz-field-error"');
  });
  it('SelectField compact + labelHidden: as wide as its box, the label read but not shown (a phone row of day + length)', () => {
    const out = html(createElement(SelectField, { label: 'Length', value: '90', onChange: noop, compact: true, labelHidden: true, options: [{ value: '90', label: '90 min' }] }));
    expect(out).toContain('<div class="kit-wz-field" data-compact="true"><label class="kit-sr"');
    expect(out).not.toContain('aria-invalid');
  });
  it('TimeField: 06:00 to 22:00 every 15 minutes (65 times), Thai "10:00 น.", English "10:00"', () => {
    expect(kitTimes('en')).toHaveLength(65);
    expect(kitTimes('en')[0]).toEqual({ value: '06:00', label: '06:00' });
    expect(kitTimes('en').at(-1)).toEqual({ value: '22:00', label: '22:00' });
    expect(kitTimes('th').find(time => time.value === '10:00')?.label).toBe('10:00 น.');
    expect(kitTimes('en', '09:00', '10:00', 30).map(time => time.value)).toEqual(['09:00', '09:30', '10:00']);
    expect(formatKitTime('24:00', 'en')).toBe(''); expect(kitTimes('en', 'x', '10:00')).toEqual([]);
    const out = html(createElement(TimeField, { label: 'Start time', value: '10:00', onChange: noop, locale: 'th', placeholder: 'เลือกเวลา' }));
    expect(out.match(/<option /g)).toHaveLength(66);
    expect(out).toContain('<option value="10:00" selected="">10:00 น.</option>');
  });
  it('NumberField: digits only with the number pad, the unit read with the box, 44 px − / + named and stopped at min and max', () => {
    const out = html(createElement(NumberField, { label: 'Meetings', value: 1, onChange: noop, min: 1, max: 40, unit: 'meetings',
      less: { label: 'One fewer', icon: pic('minus') }, more: { label: 'One more', icon: pic('plus') } }));
    expect(out).toContain('type="text" inputMode="numeric" pattern="[0-9]*"');
    expect(out).toContain('maxLength="2"'); expect(out).toContain('value="1"');
    expect(out).toMatch(/aria-label="One fewer" disabled=""/);
    expect(out).toMatch(/aria-label="One more"><span/);
    const [, described] = out.match(/<input[^>]*aria-describedby="([^"]+)"/)!;
    expect(out).toContain(`<span class="kit-wz-unit" id="${described}">meetings</span>`);
    expect(rule('.kit-wz-step-btn')).toContain('width: var(--target-size)');
    expect(html(createElement(NumberField, { label: 'Meetings', value: null, onChange: noop }))).toContain('value=""');
  });
  it('MeetingList: the plan in words, then the first 6 meetings as day | time | length, then "and N more"', () => {
    const rows = Array.from({ length: 12 }, (_, i) => ({ key: `m${i}`, day: `Sat ${i + 1} Nov`, time: '10:00 – 11:30', length: '90 min' }));
    const out = html(createElement(MeetingList, { title: 'The meetings', line: '12 meetings, 1 Nov to 14 Feb', columns: { day: 'Day', time: 'Time', length: 'Length' }, rows, more: left => `and ${left} more` }));
    expect(out).toContain('<th scope="col">Day</th><th scope="col">Time</th><th scope="col">Length</th>');
    expect(out.match(/<tr>/g)).toHaveLength(7);
    expect(out).toContain('<p class="kit-wz-meet-more">and 6 more</p>');
    const few = html(createElement(MeetingList, { title: 'The meetings', line: '2 meetings', columns: { day: 'Day', time: 'Time', length: 'Length' }, rows: rows.slice(0, 2), more: left => `and ${left} more` }));
    expect(few).not.toContain('kit-wz-meet-more');
  });
  it('draws the select chevron from borders (no icon in the kit) and keeps help-like lines at 16 px with 1.7 leading', () => {
    expect(rule('.kit-wz-select::after')).toContain('border-right: 2px solid var(--color-ink)');
    expect(rule('.kit-wz-select > .kit-wz-box')).toContain('appearance: none');
    for (const selector of ['.kit-wz-unit', '.kit-wz-meet-line', '.kit-wz-meet-more']) {
      expect(rule(selector), selector).toContain('font-size: var(--type-body);');
      expect(rule(selector), selector).toContain('line-height: 1.7;');
    }
  });
});

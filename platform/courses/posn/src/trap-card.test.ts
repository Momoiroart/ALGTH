// Lesson idea 6 (the Owner, 5 Oct 06:07): the POSN trap card after a pass, and the Trap deck's cards. Truth is every
// shipped lesson with its committed MSVC trace: each card's text must be that lesson's own quiz stop, habit or line note,
// filled from the run, with no {placeholder} left and no known wrong answer; and nothing shows before a pass.
// Server-rendered markup of the real player (no browser).
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BOX, boxed } from './box.ts';
import { trapCardSlugs } from './catalog.ts';
import { loadTrapDeck, TrapDeckCard } from './components/TrapCard.tsx';
import { traceCopy } from './copy.ts';
import { traceLessons } from './lessons.ts';
import { pyStepLessons } from './pysteps/lessons.ts';
import { TracePlayground, type TracePlaygroundProps } from './TracePlayground.tsx';
import { answerFacts } from './sets.ts';
import { fill, lessonLines, serializeWorksheet, show, states } from './trace-core.ts';
import { TRAP_LINES, TRAP_RULES, trapCard, type TrapCard } from './trapCard.ts';
import type { CompiledTrace, Copy, TraceLesson } from './types.ts';

const all = await Promise.all(traceLessons.map(async lesson => ({ lesson, trace: await lesson.trace() })));
const cards = new Map(all.map(({ lesson, trace }) => [lesson.id, trapCard(lesson, trace)]));
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The text a template becomes once its {placeholders} are filled with anything (at least one character each). */
const shape = (template: string) => new RegExp(`^${template.split(/\{\w+\}/).map(escape).join('.+?')}$`, 's');
/** The text as a whole word or number (not part of a longer one), as lessons.test.ts checks the forbidden answers. */
const word = (text: string) => new RegExp(`(^|[^\\w])${escape(text)}([^\\w]|$)`);
const decode = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
const texts = (card: TrapCard) => [card.code, card.trap.en, card.trap.th, card.rule.en, card.rule.th];

describe('which lessons have a trap card', () => {
  it('every lesson with a quiz stop has one, and only those: the four without a stop have none', () => {
    expect(all.filter(({ lesson }) => !cards.get(lesson.id)).map(({ lesson }) => lesson.id)).toEqual(['posn-2566m-q4', 'posn-2564-q3', 'posn-2562-q3', 'posn-2566m-q1']);
    for (const { lesson } of all) expect(!!cards.get(lesson.id), lesson.id).toBe(lesson.quiz.length > 0);
    expect([...cards.values()].filter(Boolean)).toHaveLength(34);
  });
  it('TRAP_RULES names a rule for exactly the lessons with a quiz stop, each one the lesson has', () => {
    expect(Object.keys(TRAP_RULES).sort()).toEqual(all.filter(({ lesson }) => lesson.quiz.length).map(({ lesson }) => lesson.id).sort());
    for (const { lesson, trace } of all) {
      const pick = TRAP_RULES[lesson.id]; if (pick === undefined) continue;
      if (pick === 'note') expect(lesson.lineNotes[trace.steps[lesson.quiz[0].at].line], lesson.id).toBeDefined();
      else expect(Number.isInteger(pick) && pick >= 0 && pick < lesson.habits.length, `${lesson.id}: habit ${pick}`).toBe(true);
      expect(cards.get(lesson.id)!.habit, lesson.id).toBe(pick === 'note' ? null : pick);
    }
  });
  it('TRAP_LINES moves only 2561 Q5, to a later line with a note of its own, and its rule is a habit', () => {
    expect(TRAP_LINES).toEqual({ 'posn-2561-q5': 10 });
    for (const [id, line] of Object.entries(TRAP_LINES)) {
      const { lesson, trace } = all.find(item => item.lesson.id === id)!;
      expect(line, id).toBeGreaterThan(trace.steps[lesson.quiz[0].at].line);
      expect(lesson.lineNotes[line], id).toBeDefined();
      expect(typeof TRAP_RULES[id], id).toBe('number');
    }
  });
  it('the light catalog lists the same lessons, so the lessons page counts the deck without lesson text', () => {
    // Card 8 (the Owner 27 Oct: the whole course): the trace lessons with a card, and every Python and block step lesson.
    const traced = [...cards].filter(([, card]) => card).map(([id]) => id);
    expect([...trapCardSlugs].sort()).toEqual([...traced, ...pyStepLessons.map(lesson => lesson.id)].sort());
    expect(pyStepLessons).toHaveLength(87);
    expect(readFileSync(new URL('./catalog.ts', import.meta.url), 'utf8')).not.toMatch(/^\s*import /m);
  });
  it('no card without a quiz stop, a rule entry or a rule the lesson has', () => {
    const { lesson, trace } = all.find(item => item.lesson.id === 'posn-2560-q1')!;
    expect(trapCard({ ...lesson, quiz: [] }, trace)).toBeNull();
    expect(trapCard({ ...lesson, id: 'posn-2599-q1' }, trace)).toBeNull();
    expect(trapCard({ ...lesson, lineNotes: {} }, trace)).toBeNull();
    const q2 = all.find(item => item.lesson.id === 'posn-2560-q2')!;
    expect(trapCard({ ...q2.lesson, habits: q2.lesson.habits.slice(0, 2) }, q2.trace)).toBeNull();
    // A stop past the end of the run has no step to point at.
    expect(trapCard({ ...lesson, quiz: [{ ...lesson.quiz[0], at: trace.steps.length }] }, trace)).toBeNull();
    // A moved card needs its line's note (its trap text) and a habit for its rule, never the same note twice.
    const q5 = all.find(item => item.lesson.id === 'posn-2561-q5')!;
    expect(trapCard(q5.lesson, q5.trace)).not.toBeNull();
    expect(trapCard({ ...q5.lesson, lineNotes: { 12: q5.lesson.lineNotes[12] } }, q5.trace)).toBeNull();
    expect(trapCard({ ...q5.lesson, habits: [] }, q5.trace)).toBeNull();
  });
});

for (const { lesson, trace } of all) {
  const card = cards.get(lesson.id); if (!card) continue;
  describe(`${lesson.id}: the trap card comes from the lesson's own tested content`, () => {
    const stop = lesson.quiz[0]; const pick = TRAP_RULES[lesson.id]!; const moved = TRAP_LINES[lesson.id];
    it('the line is the step the quiz stop asks about (or its TRAP_LINES line), and its code is that line as the player prints it', () => {
      expect(card.line).toBe(moved ?? trace.steps[stop.at].line);
      expect(card.code).toBe(lessonLines(boxed(lesson, trace).lesson)[card.line - 1].trim());
      expect(card.code.length).toBeGreaterThan(0);
    });
    it(moved ? 'the trap is its line’s own note' : 'the trap is the stop’s “why”, filled with each variable just before that step, as the replay fills it', () => {
      if (moved) { expect(card.trap).toEqual(lesson.lineNotes[moved]); return; }
      const before = states(trace)[stop.at - 1] ?? {};
      const values: Record<string, string> = { ...Object.fromEntries(trace.vars.map(name => [name, show(before[name])])), before: show(before[stop.var]) };
      for (const locale of ['en', 'th'] as const) {
        expect(card.trap[locale]).toMatch(shape(stop.why[locale]));
        expect(card.trap[locale]).toBe(stop.why[locale].replace(/\{(\w+)\}/g, (all, key: string) => values[key] ?? all));
      }
    });
    it(`the rule is ${pick === 'note' ? 'the line’s own note' : `exam habit ${pick + 1}`}, filled from the run`, () => {
      const source: Copy = pick === 'note' ? lesson.lineNotes[card.line]! : lesson.habits[pick];
      for (const locale of ['en', 'th'] as const) expect(card.rule[locale]).toMatch(shape(source[locale]));
    });
    it('no {placeholder} is left, the Thai is Thai, and no known wrong answer appears', () => {
      for (const text of texts(card)) expect(text).not.toMatch(/\{\w+\}/);
      for (const copy of [card.trap, card.rule]) { expect(copy.th).toMatch(/[฀-๿]/); expect(copy.th).not.toBe(copy.en); }
      for (const wrong of lesson.forbidden) for (const text of texts(card)) expect(text, wrong).not.toMatch(word(wrong));
    });
  });
}

describe('the rule picked for each trap (TRAP_RULES), as it reads', () => {
  // Each pairing was chosen by reading the stop's "why" beside the lesson's habits; this pins them, so a changed index
  // or a reordered habit list shows here.
  const starts: Record<string, string> = {
    'posn-2560-q1': 'Whatever was in y before is replaced.', 'posn-2560-q2': 'The loop variable does not have to appear in the body.',
    'posn-2560-q3': 'An if without { } controls only the next statement: line 9', 'posn-2562-q2': 'Two lines that look the same are not a misprint',
    'posn-2567m-q1': 'for(x = -1;x<=100;x++) runs 102 rounds', 'posn-2560-q9': 'A char is stored as a number (its ASCII code)',
    'posn-2566m-q3': 'A straight line with slope m', 'posn-2566m-q7': 'An if without { } controls only the next statement: line 7',
    'posn-2564-q6': 'When the body changes the loop variable', 'posn-2566e-q6': 'A for without { } repeats only the one statement after it',
    'posn-2566m-q6': 'When a line puts a new value in a box', 'posn-2567m-q4': 'mx = my; runs before my = fib;',
    'posn-2567m-q6': 'A char is a number: ch1 = ch1+2', 'posn-2564-q7': 'Line 7 has just changed x, so ch adds the new x.',
    'posn-2567m-q3': 'The order of the lines matters', 'posn-2564-q1': 'Look for a line that resets a value inside the outer loop',
    'posn-2565-q9': '&& is true only when both sides are true.', 'posn-2561-q5': 'On a paper, = = with a space is a misprint',
    'posn-2562-q8': '(x%6) == (y%6) compares two remainders.', 'posn-2563-q2': 'In ASCII, the letter code computers use, capital letters are numbered in order, so \'B\'+x+y',
    'posn-2564-q4': 'An if/else that sets the same variable on both paths', 'posn-2565-q1': 'When a line sets a box again at the start of every round',
    'posn-2566m-q2': 'm = m - (x+y) right after m = x+y leaves 0.', 'posn-2566m-q5': '% gives the remainder after dividing. A number %26',
    'posn-2567m-q5': 'A char is a number: dis = dis+y', 'posn-2567m-q7': 'A box keeps its value until a line writes a new one.',
    'posn-2567m-q9': 'm = x+y+1 and then m = m - (x+y) leave 1', 'posn-2560-q4': '(x*y)%3 == 0 is true when x*y is a multiple of 3',
    'posn-2563-q3': 'In ASCII, the letter code computers use, capital letters are numbered in order, so ch1 = \'B\'+x+y',
    'posn-2565-q2': 'for(y = (x*2); y > 0; y--) counts down', 'posn-2565-q3': 'A variable set on only one path keeps its old value',
    'posn-2567m-q8': 'm keeps its value until line 15 runs again', 'posn-2564-q2': 'In ASCII, the letter code computers use, capital letters are numbered in order (A, B, C, …), so \'K\'-\'A\'',
    'posn-py2568-q33': 'continue skips the rest of the round and goes straight back to the while check.',
  };
  it('every card’s rule starts as listed', () => {
    expect(Object.keys(starts).sort()).toEqual([...cards].filter(([, card]) => card).map(([id]) => id).sort());
    for (const [id, start] of Object.entries(starts)) expect(cards.get(id)!.rule.en.startsWith(start), `${id}: ${cards.get(id)!.rule.en}`).toBe(true);
  });
  it('2560 Q1 in full: line 8, its code, the trap filled from the run (y was 1), and the line’s note', () => {
    expect(cards.get('posn-2560-q1')).toEqual({
      line: 8, code: 'y = x*2;',
      trap: { en: 'Line 8 puts a brand-new value in y. The old 1 is gone.', th: 'บรรทัด 8 ใส่ค่าใหม่ลงใน y ค่าเดิม 1 หายไปแล้ว' },
      rule: { en: 'Whatever was in y before is replaced.', th: 'ค่าเดิมใน y ถูกแทนที่' }, habit: null,
    });
  });
  it('2561 Q5 in full: the misprinted line 10 (not the stop’s line 9), its note as the trap, and habit 1 as the rule', () => {
    expect(cards.get('posn-2561-q5')).toEqual({
      line: 10, code: 'if((z+x)%4 = = 1)',
      trap: { en: 'The paper prints “= =”: the program reads ==.', th: 'ข้อสอบพิมพ์เป็น “= =” โปรแกรมอ่านเป็น ==' },
      rule: { en: 'On a paper, = = with a space is a misprint: C has only ==. Read it as == and go on.', th: 'ในข้อสอบ = = ที่มีช่องว่างคั่นคือการพิมพ์ผิด ภาษา C มีแต่ == ให้อ่านเป็น == แล้วทำต่อ' },
      habit: 0,
    });
  });
  it('2564 Q7: line 8’s add, with line 8’s own note as the rule (not line 10’s check)', () => {
    const card = cards.get('posn-2564-q7')!;
    expect([card.line, card.code, card.habit]).toEqual([8, 'ch = ch+x;', null]);
    expect(card.trap.en.startsWith('Line 8 adds the x that line 7 has just made')).toBe(true);
    expect(card.rule).toEqual({ en: 'Line 7 has just changed x, so ch adds the new x.', th: 'บรรทัด 7 เพิ่งเปลี่ยน x ไป ch จึงบวก x ค่าใหม่' });
  });
  it('a habit with run facts is filled: 2567m Q1’s for runs 102 rounds, x = -1 … 100', () => {
    expect(cards.get('posn-2567m-q1')!.rule.en).toBe('for(x = -1;x<=100;x++) runs 102 rounds: x = -1 … 100. Check both ends: the start can be below 0, and <= lets the last value in.');
  });
  it('a line with the paper’s box shows the box, never its value (2566m Q3’s y = □;)', () => {
    const card = cards.get('posn-2566m-q3')!;
    expect(card.code).toBe(`y = ${BOX};`);
    for (const text of texts(card)) expect(text).not.toContain('3*x - 5');
  });
});

// ---- The player: nothing before a pass, the card in Explain after it ----------------------------------------------------
const render = (lesson: TraceLesson, trace: CompiledTrace, extra: Partial<TracePlaygroundProps> = {}) =>
  renderToStaticMarkup(createElement(TracePlayground, { lesson, locale: 'en', trace, ...extra }));
const tile = (html: string) => html.match(/<div class="review-card trace-trap" data-kind="trap" role="group"[\s\S]*?<\/div><\/div><\/div>/)?.[0] ?? '';

describe('the player shows the trap card only after a pass', () => {
  const wrong = serializeWorksheet({ v: 1, answer: '0', rows: [], last: { answer: '0', rows: [] }, trap: '', watched: false });
  it('in no state before a pass: fresh, both hints, a wrong hand-in, or the answer shown but not yet passed', () => {
    for (const { lesson, trace } of all) for (const extra of [{}, { initialHints: 2 }, { initialAttempts: 1, initialCode: wrong }, { initialHints: 2, initialAnswerRevealed: true, initialAttempts: 1, initialCode: wrong }]) {
      const html = render(lesson, trace, extra);
      expect(html, lesson.id).not.toContain('trace-trap');
      expect(html, lesson.id).not.toContain(`${lesson.id}-trap-title`);
    }
  }, 60_000);
  it('after a pass: in Explain, as Watch out after Rule and example and before Try at home (card 8), for every lesson with a card', () => {
    for (const { lesson, trace } of all) {
      const html = render(lesson, trace, { initialCompleted: true, initialAttempts: 1 });
      const card = cards.get(lesson.id);
      if (!card) { expect(html, lesson.id).not.toContain('trace-trap'); continue; }
      const explain = html.slice(html.indexOf(`id="${lesson.id}-explain"`));
      expect(explain.indexOf('trace-trap'), lesson.id).toBeGreaterThan(explain.indexOf(`<h3>${traceCopy.en.ruleTitle}</h3>`));
      expect(explain.indexOf('trace-trap'), lesson.id).toBeLessThan(explain.indexOf(`<h3>${traceCopy.en.tryAtHome}</h3>`));
      const text = decode(tile(html));
      expect(text, lesson.id).toContain(`${traceCopy.en.watchOutTitle}${traceCopy.en.trapLabel}Line ${card.line}`);
      expect(text, lesson.id).toContain(card.trap.en);
      expect(text, lesson.id).toContain(`${traceCopy.en.trapRuleLabel}${card.rule.en}`);
    }
  }, 60_000);
  it('the exam habits leave out the one the card shows as its rule, and list every other habit (never none)', () => {
    for (const { lesson, trace } of all) {
      const html = render(lesson, trace, { initialCompleted: true, initialAttempts: 1 });
      const items = (html.match(/<ul class="trace-habits">([\s\S]*?)<\/ul>/)?.[1].match(/<li>[\s\S]*?<\/li>/g) ?? []).map(decode);
      const habit = cards.get(lesson.id)?.habit ?? null;
      expect(items.length, lesson.id).toBe(lesson.habits.length - (habit === null ? 0 : 1));
      expect(items.length, lesson.id).toBeGreaterThan(0);
      if (habit !== null) expect(items, lesson.id).not.toContain(cards.get(lesson.id)!.rule.en);
    }
  }, 60_000);
});

describe('the trap card’s markup, in English and Thai', () => {
  const { lesson, trace } = all.find(item => item.lesson.id === 'posn-2560-q1')!;
  const passed = (locale: 'en' | 'th') => tile(render(lesson, trace, { locale, initialCompleted: true, initialAttempts: 1 }));
  it('a group named by its heading, two tiles each named by an icon and a word, the line’s code never translated', () => {
    const html = passed('en');
    expect(html.startsWith('<div class="review-card trace-trap" data-kind="trap" role="group" aria-labelledby="posn-2560-q1-trap-title"><h3 id="posn-2560-q1-trap-title">Watch out</h3><div class="trace-trap-tiles">')).toBe(true);
    expect(html).toMatch(/<div class="trace-trap-tile" data-kind="trap"><h4><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>The trap<\/h4><p class="trace-trap-line"><span>Line 8<\/span><code translate="no" lang="en" dir="ltr">y = x\*2;<\/code><\/p><p>/);
    expect(html).toMatch(/<div class="trace-trap-tile" data-kind="rule"><h4><svg[^>]*aria-hidden="true"[^>]*>[\s\S]*?<\/svg>The rule<\/h4><p>Whatever was in <code translate="no" lang="en" dir="ltr">y<\/code> before is replaced.<\/p><\/div>/);
    // The trap tile comes first (the bug first, then the rule), and the card has no button of its own.
    expect(html.indexOf('data-kind="trap"')).toBeLessThan(html.indexOf('data-kind="rule"'));
    expect(html).not.toContain('<button');
  });
  it('in Thai: the Thai words, the code still Latin and untranslated', () => {
    const html = passed('th');
    expect(html).toContain('<h3 id="posn-2560-q1-trap-title">ระวัง</h3>');
    expect(html).toMatch(/<\/svg>กับดัก<\/h4><p class="trace-trap-line"><span>บรรทัด 8<\/span><code translate="no" lang="en" dir="ltr">y = x\*2;<\/code><\/p>/);
    expect(html).toContain('</svg>กฎที่ต้องจำ</h4>');
    expect(decode(html)).toContain('ค่าเดิมใน y ถูกแทนที่');
    expect([traceCopy.th.watchOutTitle, traceCopy.th.trapLabel, traceCopy.th.trapRuleLabel, traceCopy.th.trapLine]).toEqual(['ระวัง', 'กับดัก', 'กฎที่ต้องจำ', 'บรรทัด {n}']);
  });
  it('the box is drawn as the paper’s box, with its name for a screen reader (2566m Q3)', () => {
    const q3 = all.find(item => item.lesson.id === 'posn-2566m-q3')!;
    const html = tile(render(q3.lesson, q3.trace, { initialCompleted: true, initialAttempts: 1 }));
    expect(html).toContain('<code translate="no" lang="en" dir="ltr">y = <span class="trace-box"><span class="trace-sr" lang="en">the box</span></span>;</code>');
    expect(decode(html)).not.toContain('3*x - 5');
  });
});

// ---- The Trap deck's cards (the app loads them lazily, through the player's chunk) ------------------------------------
describe('the Trap deck’s cards', () => {
  it('loads the cards of the slugs given, in that order, and skips a slug with no lesson or no card', async () => {
    const entries = await loadTrapDeck(['posn-2564-q2', 'posn-2564-q3', 'posn-2599-q1', 'posn-2560-q1'], traceLessons);
    expect(entries.map(entry => entry.slug)).toEqual(['posn-2564-q2', 'posn-2560-q1']);
    expect(entries[1].card).toEqual(cards.get('posn-2560-q1'));
    expect(entries[1].title).toEqual(traceLessons.find(lesson => lesson.id === 'posn-2560-q1')!.title);
    expect(entries[1].words?.test('y')).toBe(true);
    expect(await loadTrapDeck([], traceLessons)).toEqual([]);
  });
  it('rejects when a lesson’s trace cannot be loaded, so the deck can say so', async () => {
    const broken = traceLessons.map(lesson => (lesson.id === 'posn-2560-q1' ? { ...lesson, trace: () => Promise.reject(new Error('offline')) } : lesson));
    await expect(loadTrapDeck(['posn-2560-q1'], broken)).rejects.toThrow('offline');
  });
  it('card 8 (the Owner 27 Oct, the whole course): a Python or block step lesson gives its own Remember and trap, with no line', async () => {
    const step = pyStepLessons.find(lesson => lesson.id === 'hkico-bl1-l1')!;
    const entries = await loadTrapDeck(['posn-py1-l1', 'hkico-bl1-l1', 'posn-2560-q1'], traceLessons, pyStepLessons);
    expect(entries.map(entry => entry.slug)).toEqual(['posn-py1-l1', 'hkico-bl1-l1', 'posn-2560-q1']);
    expect(entries[1]).toEqual({ slug: 'hkico-bl1-l1', title: step.title, recap: step.recap, card: step.trap, words: null });
    // Without the step lessons, a step slug has no lesson and is left out.
    expect((await loadTrapDeck(['posn-py1-l1'], traceLessons)).length).toBe(0);
  });
  it('every card of the whole deck has its Remember filled in both languages: no {slot} left but the learner’s name', async () => {
    const entries = await loadTrapDeck([...trapCardSlugs], traceLessons, pyStepLessons);
    expect(entries.map(entry => entry.slug).sort()).toEqual([...trapCardSlugs].sort());
    for (const { slug, recap } of entries) for (const locale of ['en', 'th'] as const) {
      expect(recap[locale].replace(/\{learner\}/g, ''), `${slug} ${locale}`).not.toMatch(/\{\w+\}/);
      expect(recap[locale].trim().length, `${slug} ${locale}`).toBeGreaterThan(0);
    }
  });
  it('a deck card: its heading (the app’s link), then the numbered Remember and Watch out cards, the lesson’s code words marked in English', async () => {
    const [entry] = await loadTrapDeck(['posn-2560-q1'], traceLessons);
    const { lesson, trace } = all.find(item => item.lesson.id === 'posn-2560-q1')!;
    // Remember is the lesson's big idea as its review shows it, filled with the run's answer facts.
    const facts = answerFacts(lesson, trace);
    expect(entry.recap).toEqual({ en: fill(lesson.recap.bigIdea.en, facts), th: fill(lesson.recap.bigIdea.th, facts) });
    const html = renderToStaticMarkup(createElement(TrapDeckCard, { entry, locale: 'en', heading: createElement('a', { href: '/learn/lesson/x' }, 'POSN 2560 · Question 1'), headingId: 'trap-deck-posn-2560-q1' }));
    expect(html.startsWith('<article class="review-deck-card" aria-labelledby="trap-deck-posn-2560-q1" lang="en"><h3 id="trap-deck-posn-2560-q1"><a href="/learn/lesson/x">POSN 2560 · Question 1</a></h3><div class="review-cards"><div class="review-card" data-kind="remember"><h4>Remember</h4><p>')).toBe(true);
    expect(html).toContain('</p></div><div class="review-card trace-trap" data-kind="trap"><h4>Watch out</h4><div class="trace-trap-tiles">');
    expect(html).toContain('<p>Whatever was in <code translate="no" lang="en" dir="ltr">y</code> before is replaced.</p>');
    const th = renderToStaticMarkup(createElement(TrapDeckCard, { entry, locale: 'th', learner: 'น้องมิว', heading: 'สอวน. 2560 ข้อ 1', headingId: 'trap-deck-posn-2560-q1' }));
    expect(th).toContain('lang="th"');
    expect(th).toContain('<span>บรรทัด 8</span>');
    expect(th).toContain('</svg>กฎที่ต้องจำ</h4>');
    expect(th).not.toContain('{learner}');
  });
});

describe('the trap card’s stylesheet', () => {
  const css = readFileSync(new URL('./trace.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  // Every rule of the card: the lines that start with .trace-trap (none of them sits inside an @media block).
  const block = css.split('\n').filter(line => line.startsWith('.trace-trap')).join('\n');
  it('two tiles side by side where two fit, stacked on a phone; theme tokens only; no focus, motion or white-space rule of its own', () => {
    expect(block).toContain('.trace-trap-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:12px}');
    expect(block).toContain('.trace-trap-tile{display:grid;gap:8px;align-content:start;min-width:0;');
    expect(block).toContain('.trace-trap-tile[data-kind=rule]{background:var(--color-primary-soft)}');
    expect(block.split('\n').length).toBeGreaterThanOrEqual(10);
    expect(block.match(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/gi)).toBeNull();
    expect(block).not.toMatch(/:focus|animation|transition|white-space/);
  });
});

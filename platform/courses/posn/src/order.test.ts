import { spawnSync } from 'node:child_process';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PyStepsPlayer, orderWaits } from './PyStepsPlayer.tsx';
import { IntroCard } from './components/IntroCard.tsx';
import { pyCopy } from './pysteps/copy.ts';
import { orderLine, orderLines } from './pysteps/order.ts';
import { pyPrograms, pyStepLessons } from './pysteps/lessons.ts';
import { posnPy1Final } from './pysteps/posn-py1-final.ts';
import { posnPy1L3 } from './pysteps/posn-py1-l3.ts';

// The Owner 18 Oct (via Relief 06:34): under shown code, a line that mixes operators gets an Order line with brackets for
// what Python works out first. Brackets follow Python's own precedence, and every shown program still prints the same in
// CPython with its Order lines put in place of the original lines.

describe('orderLine', () => {
  it('the 2569 Q29 line: ** from the right, then *, then +', () => {
    expect(orderLine('x = a + c *2 **a**b')).toBe('x = a + (c * (2 ** (a ** b)))');
  });
  it('** binds tighter than a unary minus on its left; its right side may be unary', () => {
    expect(orderLine('y = -2**2')).toBe('y = -(2 ** 2)');
    expect(orderLine('y = 2**-1')).toBe('y = 2 ** (-1)');
    expect(orderLine('print(-x // 5)')).toBe('print((-x) // 5)');
  });
  it('spaces never change the result', () => {
    expect(orderLine('x=2*3**3+10/2')).toBe(orderLine('x = 2 * 3 ** 3 + 10 / 2'));
    expect(orderLine('x = 2*3**3+10/2')).toBe('x = (2 * (3 ** 3)) + (10 / 2)');
  });
  it('* / // % and + - work from the left', () => {
    expect(orderLine('a * 2 // 3 % 4')).toBe('((a * 2) // 3) % 4');
    expect(orderLine('ans = ans * 2*i+1')).toBe('ans = ((ans * 2) * i) + 1');
    expect(orderLine('a - b + c')).toBe('(a - b) + c');
  });
  it('a comparison chain stays one; not, and, or come after the arithmetic', () => {
    expect(orderLine('a < b < c + 1')).toBe('a < b < (c + 1)');
    expect(orderLine('q = x % 2 == 1')).toBe('q = (x % 2) == 1');
    expect(orderLine('print(not x * 2 < y + 2 or x - y > 0)')).toBe('print((not ((x * 2) < (y + 2))) or ((x - y) > 0))');
  });
  it('call arguments, redundant brackets and augmented assignment', () => {
    expect(orderLine('print(a + b * c, end="")')).toBe('print(a + (b * c), end="")');
    expect(orderLine('pi  = (6*s)**1/2 ')).toBe('pi = ((6 * s) ** 1) / 2');
    expect(orderLine('y = ((a + b * c))')).toBe('y = ((a + (b * c)))');
    expect(orderLine('x += a*b+c')).toBe('x += (a * b) + c');
  });
  it('no Order line for one operation, nothing to bracket, no arithmetic, or syntax it does not read', () => {
    for (const line of ['print(a + b)', 'a = -7', 'count = count + (n % 2)', 'print(x * 2, y + 2)', 'print(2 < 3 and 5 < 4)', '5 > 3 == 2 > 4', '# c = 2 * 3 ** 2',
      'x = lambda: 1 + 2 * 3', "print(f'{a+b*c}')", 'a[1:2] + b * c', '(a, b) + c * d', 'x = a + b * c if d else 0', 'while k * 2 <= n + 1:', "x = 'a#' + b * c", 'x = a | b + c * d', 'print(17 ____ 5)'])
      expect(orderLine(line), line).toBeNull();
  });
});

// Every program a step shows: its program (code block or line runner) and a pick-the-program option's code.
const shown = pyStepLessons.flatMap(lesson => {
  const programs = pyPrograms[lesson.id] ?? {};
  const byCode = new Map(Object.values(programs).map(p => [p.code.trimEnd(), p]));
  return lesson.steps.flatMap(step => [
    ...[step.program, step.runner].filter((key): key is string => !!key).map(key => ({ where: `${lesson.id} ${step.id}`, code: programs[key]!.code, input: programs[key]!.input })),
    ...(step.ask.kind === 'choice' ? step.ask.options.filter(o => o.code).map(o => ({ where: `${lesson.id} ${step.id} ${o.id}`, code: o.code!, input: byCode.get(o.code!.trimEnd())?.input })) : []),
  ]);
});

describe('the Order lines in the lessons', () => {
  it('every shown line that gets one (code -> order)', () => {
    const lines = new Set(shown.flatMap(({ code }) => orderLines(code).map(({ line, text }) => `${code.split('\n')[line - 1]!.trim()} -> ${text}`)));
    expect([...lines]).toEqual([
      'print(-x // 5) -> print((-x) // 5)',
      'print(2 + 3 * 4) -> print(2 + (3 * 4))',
      'c = b + 10 / 2 -> c = b + (10 / 2)',
      'print(2 ** 3 ** 2) -> print(2 ** (3 ** 2))',
      'ans = ans * 2*i+1 -> ans = ((ans * 2) * i) + 1',
      'ans = ans * (2*i+1) -> ans = ans * ((2 * i) + 1)',
      'ans = 2*i+1 -> ans = (2 * i) + 1',
      'x = 2*3**3+10/2 -> x = (2 * (3 ** 3)) + (10 / 2)',
      'print(x - 2**1**3) -> print(x - (2 ** (1 ** 3)))',
      'q = x % 2 == 1 -> q = (x % 2) == 1',
      'print(x * 2 < y + 2) -> print((x * 2) < (y + 2))',
      'print(x * 2 < y + 2 and x > y) -> print(((x * 2) < (y + 2)) and (x > y))',
      'print(not x * 2 < y + 2 or x - y > 0) -> print((not ((x * 2) < (y + 2))) or ((x - y) > 0))',
      'print(9 ** 1/2) -> print((9 ** 1) / 2)',
      's = s + 1/k -> s = s + (1 / k)',
      'print((x % 2 > 0) != (x > 0)) -> print(((x % 2) > 0) != (x > 0))',
      'print(16 ** 1/2) -> print((16 ** 1) / 2)',
      'print(2 + 16 ** (1/2) * 3) -> print(2 + ((16 ** (1 / 2)) * 3))',
      's = s + 1/k**2 -> s = s + (1 / (k ** 2))',
      'pi  = 6*s**(1/2) -> pi = 6 * (s ** (1 / 2))',
      'pi  = (6*s)**1/2 -> pi = ((6 * s) ** 1) / 2',
      's = 1/k**2 -> s = 1 / (k ** 2)',
      'x = a + c *2 **a**b -> x = a + (c * (2 ** (a ** b)))',
      // module 2 (PY2 L3 flags): the only shown line outside an if that mixes operators
      'even = x % 2 == 0 -> even = (x % 2) == 0',
      // module 4 (loop patterns): the accumulator lines, 2569 Q28, 2568 Q41 and 2569 Q45
      'ans = ans * x + 1 -> ans = (ans * x) + 1',
      'water = water + (2 * day + 1) -> water = water + ((2 * day) + 1)',
      'ans = ans * (2 * x -1) -> ans = ans * ((2 * x) - 1)',
      's = s + i * i -> s = s + (i * i)',
      'ans = ans + (i+1)*(i+1) -> ans = ans + ((i + 1) * (i + 1))',
      'ans = ans + i * i -> ans = ans + (i * i)',
      'total = total + (2*n + 1) -> total = total + ((2 * n) + 1)',
      'total = total + (2*(n-1) + 1) -> total = total + ((2 * (n - 1)) + 1)',
      // module 5 (nested loops): 2569 Q46's programs (PY5 L5)
      'ans = ans + i +2*j -> ans = (ans + i) + (2 * j)',
      'ans = i +2*j -> ans = i + (2 * j)',
      'n = n // 3 + 1 -> n = (n // 3) + 1',
      'n = n * 5 + 1 -> n = (n * 5) + 1',
      // module 7 (strings): PY7 L2's build program and L3's tile
      'out = out + s[i].upper() + "-" -> out = (out + s[i].upper()) + "-"',
      'out = out + chr((n + ____) % 26 + ord("A")) -> out = out + chr(((n + ____) % 26) + ord("A"))',
      // module 9 (functions and toolkit): the final's check digit
      'print(s, (10 - s % 10) % 10) -> print(s, (10 - (s % 10)) % 10)',
      // HKICO Python module 1 (operators and strings): its 5-card steps hold these back until answered (orderWaits)
      'print(q * b + r) -> print((q * b) + r)',
      'print(2 + 3 * 4 ** 2 // 5) -> print(2 + ((3 * (4 ** 2)) // 5))',
      'print(-7 // 2, -7 % 2, -2 ** 2) -> print((-7) // 2, (-7) % 2, -(2 ** 2))',
      'b = x % 2 == 0 -> b = (x % 2) == 0',
      'print(True + True * 3, 3 > 2 > 1, 3 > 2 == True) -> print(True + (True * 3), 3 > 2 > 1, 3 > 2 == True)',
      'line = word * 3 + "!" -> line = (word * 3) + "!"',
      'print("ab" * 2 * 2 + "c", 2 * "ab" + "c") -> print((("ab" * 2) * 2) + "c", (2 * "ab") + "c")',
      'print(s, "n=" + "3" * 2) -> print(s, "n=" + ("3" * 2))',
      'var = "James" * 2  * 3 -> var = ("James" * 2) * 3',
      's = s + i * v -> s = s + (i * v)',
    ]);
  });
  const python = spawnSync(process.env.PYTHON ?? 'python', ['-I', '-c', 'print(1)'], { encoding: 'utf8' }).stdout?.trim() === '1';
  it.skipIf(!python)('CPython prints the same with the Order lines in place (every shown program)', () => {
    const run = (code: string, input?: readonly string[]) => {
      const out = spawnSync(process.env.PYTHON ?? 'python', ['-I', '-c', code], { input: (input ?? []).join('\n') + '\n', encoding: 'utf8' });
      return { out: out.stdout, err: out.stderr, status: out.status };
    };
    let checked = 0;
    // also every recorded program (a tile's filled-in versions); a tile shown with its ____ gap does not run
    const recorded = Object.entries(pyPrograms).flatMap(([lesson, programs]) => Object.entries(programs).map(([key, p]) => ({ where: `${lesson} ${key}`, ...p })));
    for (const { where, code, input } of [...shown, ...recorded]) {
      const rows = orderLines(code);
      if (!rows.length || code.includes('____')) continue;
      const lines = code.split('\n');
      for (const { line, text } of rows) lines[line - 1] = lines[line - 1]!.match(/^\s*/)![0] + text;
      const before = run(code, input); const after = run(lines.join('\n'), input);
      expect(before.status, `${where}: ${before.err}`).toBe(0);
      expect(after, where).toEqual(before);
      checked++;
    }
    expect(checked).toBeGreaterThanOrEqual(15);
  }, 60_000); // about 90 CPython runs: over 5 s on a loaded PC (it timed out at 6.5 s on 5c4e3dd8 too)
});

describe('the Order panel', () => {
  const right = (...ids: string[]) => JSON.stringify({ v: 1, answers: Object.fromEntries(ids.map(id => [id, { answer: 'a', correct: true, points: 0 }])) });
  // The Owner 18 Oct: on an exam-style step (orderWaits) the panel waits until the step is answered, right or wrong.
  const wrongAt = (ids: string[], id: string, answer = 'zzz') => JSON.stringify({ ...JSON.parse(right(...ids)), answers: { ...JSON.parse(right(...ids)).answers, [id]: { answer, correct: false, points: 0 } }, wrong: { [id]: 1 } });
  it('the exam-style steps: every Challenge and every pick-the-program step, nothing else', () => {
    const waits = pyStepLessons.flatMap(lesson => lesson.steps.filter(orderWaits).map(s => `${lesson.id} ${s.id}`));
    expect(waits).toContain('posn-py1-final challenge');
    expect(waits).toContain('posn-py1-l3 brackets');
    expect(waits).toContain('posn-py1-l5 challenge');
    for (const lesson of pyStepLessons) for (const s of lesson.steps) if (s.phase !== 'challenge' && !(s.ask.kind === 'choice' && (s.ask.mode === 'program' || s.ask.options.length === 5))) expect(orderWaits(s)).toBe(false);
    // HKICO paper-style steps (5 cards) wait too: L1's precedence card would show its brackets before the answer.
    expect(waits).toContain('hkico-py1-l1 order');
  });
  it('the final (2569 Q29): no Order line before answering; after a wrong answer it shows, in English and Thai, the code unchanged', () => {
    const before = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1Final, locale: 'en', initialCode: right('predict', 'learn') }));
    expect(before).toContain('<code>x = a + c *2 **a**b</code>');
    expect(before).not.toContain('py-order');
    const en = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1Final, locale: 'en', initialCode: wrongAt(['predict', 'learn'], 'challenge') }));
    expect(en).toContain('<code>x = a + c *2 **a**b</code>');
    expect(en).toContain('aria-label="Order of calculation"');
    expect(en).toContain('Line 4</span><code translate="no" lang="en" dir="ltr">x = a + (c * (2 ** (a ** b)))</code>');
    expect(en.indexOf('py-order')).toBeLessThan(en.indexOf('py-choice'));
    const th = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1Final, locale: 'th', initialCode: wrongAt(['predict', 'learn'], 'challenge') }));
    expect(th).toContain('ลำดับการคำนวณ');
    expect(th).toContain('บรรทัดที่ 4</span><code translate="no" lang="en" dir="ltr">x = a + (c * (2 ** (a ** b)))</code>');
  });
  it('a Practise step with a shown program keeps its Order line before answering (L3)', () => {
    const at = posnPy1L3.steps.findIndex(s => !orderWaits(s) && s.program && orderLines(pyPrograms[posnPy1L3.id]![s.program]!.code).length);
    expect(at).toBeGreaterThanOrEqual(0);
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L3, locale: 'en', initialCode: right(...posnPy1L3.steps.slice(0, at).map(s => s.id)) }));
    expect(page).toContain('class="py-order"');
  });
  it('none when no shown line mixes operators (the final predict step has no program)', () => {
    expect(renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1Final, locale: 'en' }))).not.toContain('py-order');
  });
  it('a pick-the-program option: no Order lines before answering; after a wrong pick each card shows its own, with no Line label', () => {
    const at = posnPy1L3.steps.findIndex(s => s.ask.kind === 'choice' && s.ask.mode === 'program');
    const ids = posnPy1L3.steps.slice(0, at).map(s => s.id); const stepId = posnPy1L3.steps[at]!.id;
    const before = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L3, locale: 'en', initialCode: right(...ids) }));
    expect(before).not.toContain('py-order');
    const page = renderToStaticMarkup(createElement(PyStepsPlayer, { lesson: posnPy1L3, locale: 'en', initialCode: wrongAt(ids, stepId, 'p1') }));
    expect(page).toContain('ans = ((ans * 2) * i) + 1');
    expect(page).toContain('ans = ans * ((2 * i) + 1)');
    expect(page.match(/class="py-order"/g)?.length).toBe(4);
    expect(page).not.toContain('py-order-line');
  });
  it('an intro card shows the Order line under code that mixes operators (L3 CC-3: 3 ** 1 ** 2)', () => {
    const cc3 = posnPy1L3.intros!.find(each => each.id === 'CC-3')!;
    const card = renderToStaticMarkup(createElement(IntroCard, { intro: cc3, locale: 'en', t: pyCopy.en, onDone: () => undefined }));
    expect(card).toContain('Line 1</span><code translate="no" lang="en" dir="ltr">3 ** (1 ** 2)</code>');
    const th = renderToStaticMarkup(createElement(IntroCard, { intro: cc3, locale: 'th', t: pyCopy.th, onDone: () => undefined }));
    expect(th).toContain('ลำดับการคำนวณ');
  });
});

// The scene's beats (the Owner 19 Oct P1): what each stepped line did, from the recorded steps only.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { pyCopy } from '../pysteps/copy.ts';
import { pyPrograms, pyRunners } from '../pysteps/lessons.ts';
import type { PyRunnerStep } from '../pysteps/types.ts';
import { shownValue } from '../trace-core.ts';
import { actorBeat, actorKey, SceneBeat, sceneBeat, signLabel, SIGN_CHARS, signText } from './SceneBeat.tsx';

// n = 1 / while n <= 2: / if n == 2: / print(n) / n = n + 1 / print('end')
const code = "n = 1\nwhile n <= 2:\n    if n == 2:\n        print(n)\n    n = n + 1\nprint('end')\n";
const s = (line: number, n: string | undefined, out = ''): PyRunnerStep => ({ line, vars: n ? { n } : {}, out });
const steps = [s(1, undefined), s(2, '1'), s(3, '1'), s(5, '1'), s(2, '2'), s(3, '2'), s(4, '2'), s(5, '2', '2\n'), s(2, '3', '2\n'), s(6, '3', '2\n'), s(0, '3', '2\nend\n')];

describe('sceneBeat', () => {
  it('nothing has run on the first step', () => expect(sceneBeat(code, steps, 0)).toEqual({ changes: [] }));
  it('a box that changes shows its name and new value', () => {
    expect(sceneBeat(code, steps, 1).changes).toEqual([{ name: 'n', value: '1' }]);
    expect(sceneBeat(code, steps, 4).changes).toEqual([{ name: 'n', value: '2' }]);
  });
  it('an assignment that keeps its value still shows its box (p = p * k with k = 1)', () => {
    const keep: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { p: '1', k: '1' }, out: '' }, { line: 3, vars: { p: '1', k: '1' }, out: '' }];
    expect(sceneBeat('p = 1; k = 1\np = p * k\nprint(p)\n', keep, 2).changes).toEqual([{ name: 'p', value: '1' }]);
    expect(sceneBeat('p = 1; k = 1\nif p == k:\nprint(p)\n', keep, 2).changes).toEqual([]);
  });
  it('a condition is True when the trace goes into its block, False when it skips it', () => {
    expect(sceneBeat(code, steps, 2).test).toEqual({ ok: true, code: 'n <= 2' });
    expect(sceneBeat(code, steps, 3).test).toEqual({ ok: false, code: 'n == 2' });
    expect(sceneBeat(code, steps, 6).test).toEqual({ ok: true, code: 'n == 2' });
    expect(sceneBeat(code, steps, 9).test).toEqual({ ok: false, code: 'n <= 2' });
    // a jump into the else block is deeper too, but not the if's own block
    const branch = 'k = 1\nif k == 2:\n    k = 10\nelse:\n    k = 0\n';
    const run = [s(1, undefined), s(2, '1'), s(5, '1'), s(0, '0')];
    expect(sceneBeat(branch, run, 2).test).toEqual({ ok: false, code: 'k == 2' });
  });
  it('counts the rounds: the loop line runs once more than the rounds', () => {
    expect(sceneBeat(code, steps, 1).round).toBeUndefined();
    expect(sceneBeat(code, steps, 2).round).toEqual({ n: 1, of: 2 });
    expect(sceneBeat(code, steps, 4).round).toEqual({ n: 1, of: 2 });
    expect(sceneBeat(code, steps, 5).round).toEqual({ n: 2, of: 2 });
    expect(sceneBeat(code, steps, 9).round).toEqual({ n: 2, of: 2 });
    expect(sceneBeat(code, steps, 10).round).toBeUndefined();
  });
  it('a print shows the new line only', () => {
    expect(sceneBeat(code, steps, 7).printed).toBe('2');
    expect(sceneBeat(code, steps, 10).printed).toBe('end');
    expect(sceneBeat(code, steps, 8).printed).toBeUndefined();
  });
  it('a loop in a function called twice: each call counts its own rounds; the caller shows no rounds', () => {
    // def f(): / k = 0 / while k < 2: / k = k + 1 / a = f() / b = f()  (the loop is the call's last line)
    const fn = 'def f():\n    k = 0\n    while k < 2:\n        k = k + 1\na = f()\nb = f()\n';
    const f = (line: number, frame: number, vars: Record<string, string>): PyRunnerStep => ({ line, vars, out: '', frame, depth: frame === 1 ? 1 : 2 });
    const call = (frame: number) => [f(2, frame, {}), f(3, frame, { k: '0' }), f(4, frame, { k: '0' }), f(3, frame, { k: '1' }), f(4, frame, { k: '1' }), f(3, frame, { k: '2' })];
    const run = [f(1, 1, { x: '1' }), f(5, 1, { x: '1' }), ...call(2), f(6, 1, { x: '1', a: 'None' }), ...call(3), f(0, 1, { x: '1', a: 'None', b: 'None' })];
    expect(sceneBeat(fn, run, 4).round).toEqual({ n: 1, of: 2 }); // first call, k < 2 checked once
    expect(sceneBeat(fn, run, 8).round).toEqual({ n: 2, of: 2 }); // its last (False) check: still 2 rounds, not 3
    expect(sceneBeat(fn, run, 9).round).toBeUndefined(); // b = f() in the caller
    expect(sceneBeat(fn, run, 11).round).toEqual({ n: 1, of: 2 }); // the second call has its own rounds
    // the return shows the caller's new box only, not x again nor the call's k; the call shows its own boxes
    expect(sceneBeat(fn, run, 8).changes).toEqual([{ name: 'a', value: 'None' }]);
    expect(sceneBeat(fn, run, 3).changes).toEqual([{ name: 'k', value: '0' }]);
  });
  it('one-line if and while: the condition without its statement or comment, and the right ✓/✗', () => {
    const one = 'n = 0\nwhile n < 2: n = n + 1  # count\nif n == 2: print(n)\nif n == 5: print(0)\n';
    const run = [s(1, undefined), s(2, '0'), s(2, '1'), s(2, '2'), s(3, '2'), s(4, '2', '2\n'), s(0, '2', '2\n')];
    expect(sceneBeat(one, run, 2).test).toEqual({ ok: true, code: 'n < 2' });
    expect(sceneBeat(one, run, 4).test).toEqual({ ok: false, code: 'n < 2' });
    expect(sceneBeat(one, run, 5).test).toEqual({ ok: true, code: 'n == 2' });
    expect(sceneBeat(one, run, 6).test).toBeUndefined(); // nothing to show it ran or not
    expect(sceneBeat('d = {1: 2}\nif d[1] == 2:  # ok: yes\n    d = 0\n', [s(1, undefined), s(2, '1'), s(3, '1')], 2).test?.code).toBe('d[1] == 2');
  });
  it('every M1 to M4 replay gives sound beats on every step', () => {
    const ids = Object.keys(pyRunners).filter(id => /^posn-py[1-4]-/.test(id));
    expect(ids.length).toBeGreaterThan(15);
    for (const id of ids) for (const [name, run] of Object.entries(pyRunners[id]!)) {
      const program = pyPrograms[id]![name]!;
      let rounds = 0;
      for (let at = 0; at < run.length; at++) {
        const beat = sceneBeat(program.code, run, at);
        if (beat.round) { expect(beat.round.n, `${id} ${name} ${at}`).toBeLessThanOrEqual(beat.round.of); rounds++; }
      }
      if (/^\s*(while|for)\b/m.test(program.code) && run.length > 4 && /^posn-py[34]-/.test(id)) expect(rounds, `${id} ${name}`).toBeGreaterThan(0);
    }
  });
});

describe('SceneBeat', () => {
  it('draws the beats with symbol and words (never colour alone), hidden from screen readers, and nothing before a line ran', () => {
    const html = (at: number) => renderToStaticMarkup(createElement(SceneBeat, { code, steps, at, t: pyCopy.en }));
    expect(html(0)).toBe('');
    const round2 = html(6);
    expect(round2).toContain('aria-hidden="true"');
    expect(round2).toContain('Round 2');
    expect(round2.match(/<i data-on="true"/g)).toHaveLength(2);
    expect(round2).toMatch(/data-ok="true"><b>✓<\/b><code[^>]*>n == 2<\/code><span[^>]*>True<\/span>/);
    expect(html(3)).toMatch(/<b>✗<\/b>.*False/);
    expect(html(7)).toContain('class="beat-print"');
    expect(html(1)).toContain('n = 1');
  });
});

describe('actorBeat (the Owner 20 Oct P1: the cast acts every stepped line)', () => {
  const key = (at: number, error = false) => actorKey(actorBeat(code, steps, at, error));
  it('a box change: its slime by first appearance, cycling over 3; a condition True/False; a print; a round; nothing ran', () => {
    expect(key(0)).toBe('idle');
    expect(key(1)).toBe('var:n@0');
    expect(key(2)).toBe('test:true');
    expect(key(3)).toBe('test:false');
    expect(key(7)).toBe('print');
    expect(key(9)).toBe('test:false');
    const many: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { a: '1', b: '2', c: '3', d: '4' }, out: '' }, { line: 3, vars: { a: '1', b: '2', c: '3', d: '5' }, out: '' }];
    expect(actorKey(actorBeat(`a, b, c, d = 1, 2, 3, 4
d = 5
print(d)
`, many, 2))).toBe('var:d@0');
    expect(actorKey(actorBeat(`a, b, c, d = 1, 2, 3, 4
d = 5
print(d)
`, many, 1))).toBe('var:a@0');
    // a line in a loop that changes nothing and prints nothing: the round moves the focus
    const loop = `for i in range(2):
    pass
`;
    const run: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { i: '0' }, out: '' }, { line: 1, vars: { i: '0' }, out: '' }, { line: 2, vars: { i: '1' }, out: '' }, { line: 1, vars: { i: '1' }, out: '' }];
    expect(actorKey(actorBeat(loop, run, 4))).toBe('round:2');
  });
  it('an error: only on the last step of a Run that stopped', () => {
    expect(key(10, true)).toBe('error');
    expect(key(9, true)).toBe('test:false');
  });
  it('Relief 06:28: a one-step stopped run (a SyntaxError) acts its error; every line in a loop carries its round, one new slime a round', () => {
    expect(actorKey(actorBeat('print(1', [{ line: 1, vars: {}, out: '' }], 0, true))).toBe('error');
    const loop = 'total = 0\nfor i in range(2):\n    total += i\n';
    const run: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { total: '0' }, out: '' }, { line: 3, vars: { total: '0', i: '0' }, out: '' },
      { line: 2, vars: { total: '0', i: '0' }, out: '' }, { line: 3, vars: { total: '0', i: '1' }, out: '' }, { line: 2, vars: { total: '1', i: '1' }, out: '' }];
    expect(actorBeat(loop, run, 3)).toMatchObject({ kind: 'var', name: 'total', round: { n: 1, slime: 0 } });
    expect(actorBeat(loop, run, 5)).toMatchObject({ kind: 'var', name: 'total', round: { n: 2, slime: 1 } });
    expect(actorBeat(loop, run, 1).round).toBeUndefined();
  });
  it('Relief 07:48: a box change carries the value for the sign; a stop keeps the box its last line changed', () => {
    expect(actorBeat(code, steps, 1)).toMatchObject({ kind: 'var', name: 'n', value: steps[1]!.vars.n });
    const stop: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { sampleList: '[1, 2]' }, out: '' }];
    expect(actorBeat('sampleList = [1, 2]\nsampleList.add(3)\n', stop, 1, true)).toEqual({ kind: 'error', name: 'sampleList', slime: 0, value: '[1, 2]' });
    // Relief 09:33 P2 2: See it run repeats the stopping step; the stop still shows the box the line before changed.
    expect(actorBeat('sampleList = [1, 2]\nsampleList.add(3)\n', [...stop, stop[1]!], 2, true)).toMatchObject({ kind: 'error', name: 'sampleList', value: '[1, 2]' });
    // Relief 09:33 P2 1: the line's own box leads (x = c.pop() changes c and x), and the sign names it.
    const pop: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 2, vars: { c: '[1, 2]' }, out: '' }, { line: 2, vars: { c: '[1]', x: '2' }, out: '' }];
    expect(actorBeat('c = [1, 2]\nx = c.pop()\n', pop, 2)).toMatchObject({ kind: 'var', name: 'x', value: '2' });
    expect(signLabel('x', '2')).toBe('x = 2');
    // Relief 12:58 P2 1: in 3D the box sign is DOM at its own slime's projected head (clamped by CSS); flat has no DOM sign.
    const layout = { wun: { x: 200, y: 60 }, slimes: [{ x: 40, y: 120 }, { x: 260, y: 120 }, { x: 360, y: 120 }] };
    const withSign = renderToStaticMarkup(createElement(SceneBeat, { code, steps, at: 1, t: pyCopy.en, layout }));
    expect(withSign).toContain('class="beat-sign"');
    expect(withSign).toContain('--x:40px');
    expect(withSign).toContain('n = 1');
    expect(renderToStaticMarkup(createElement(SceneBeat, { code, steps, at: 1, t: pyCopy.en }))).not.toContain('beat-sign');
    // Relief 11:25 P3: a function box reads "function down", not its address.
    expect(shownValue('<function down at 0x7f3a9c2b1e40>')).toBe('function down');
    expect(shownValue("'<function>'")).toBe("'<function>'");
    // Relief 14:56 #3: a def line acts even when the runtime lists no box for the function.
    const def: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 3, vars: {}, out: '' }];
    expect(actorBeat('def short(s):\n    return s\nprint(1)\n', def, 1)).toMatchObject({ kind: 'var', name: 'short', value: 'function short' });
    expect(shownValue("<class '__main__.Boat'>")).toBe('class Boat');
    // Relief 14:56 P3s: a long sign shows where it changed (insert at the front), and a long name leaves room to read.
    expect(signText("['oar', 'rope', 'box']", "['rope', 'box']")).toBe("…oar', '…");
    expect(signText("['rope', 'box', 'oar']", "['rope', 'box']")).toBe("…, 'oar']");
    // Round 7 P3: a sign fits its tag whole (cut once, here): a long name ends in …, the value keeps its end.
    expect(signLabel('sampleList', '[1, 2, 3, 4, 5]')).toBe('sample… = … 5]');
    expect(signLabel('c', "['rope', 'net', 'oar']")).toBe("c = …', 'oar']");
    expect(signLabel('lanterns', "'17'")).toBe("lanter… = '17'");
    for (const [name, value] of [['x', '2'], ['sampleList', '[1, 2, 3, 4, 5]'], ['total_score', '123456789'], ['c', "['rope', 'net', 'oar']"]])
      expect(signLabel(name!, value!).length, name).toBeLessThanOrEqual(SIGN_CHARS);
    // M5 checker: an object box reads "Boat object", not its changing address.
    expect(shownValue('<__main__.Boat object at 0x000001F7F802AA50>')).toBe('Boat object');
    expect(shownValue("'<__main__.Boat object at 0x1>'")).toBe("'<__main__.Boat object at 0x1>'");
    // Relief 08:37 P3: a long sign shows the end that changes.
    expect(signText("['rope', 'oar', 'box']")).toBe("…, 'box']");
    expect(signText('17')).toBe('17');
  });
  it('every py-steps replay (POSN M1 to M4, HKICO): a beat on every step that has a chip', () => {
    const ids = Object.keys(pyRunners).filter(id => /^(posn-py[1-4]|hkico-py[1-5])-/.test(id));
    expect(ids.some(id => id.startsWith('hkico-py1-'))).toBe(true);
    for (const id of ids) for (const [name, run] of Object.entries(pyRunners[id]!)) {
      const program = pyPrograms[id]![name]!;
      for (let at = 1; at < run.length; at++) {
        const { changes, test, round, printed } = sceneBeat(program.code, run, at);
        if (changes.length || test || round || printed !== undefined) expect(actorKey(actorBeat(program.code, run, at)), `${id} ${name} ${at}`).not.toBe('idle');
      }
    }
  });
});

describe('attribute sets act (Relief 18:14 P3: HKICO M5 lines that set an attribute stood idle)', () => {
  it('y.colour = "blue" and Lamp.colour = "green": the owner\'s slime holds up obj.attr = value', () => {
    const code = "class Lamp:\n    colour = 'red'\n\nx = Lamp()\ny = Lamp()\ny.colour = 'blue'\nLamp.colour = 'green'\nprint(x.colour, y.colour)\n";
    const obj = (at: string) => `<__main__.Lamp object at ${at}>`, cls = "<class '__main__.Lamp'>";
    const steps: PyRunnerStep[] = [
      { line: 1, vars: {}, out: '' }, { line: 4, vars: { Lamp: cls }, out: '' }, { line: 5, vars: { Lamp: cls, x: obj('0x1') }, out: '' },
      { line: 6, vars: { Lamp: cls, x: obj('0x1'), y: obj('0x2') }, out: '' }, { line: 7, vars: { Lamp: cls, x: obj('0x1'), y: obj('0x2') }, out: '' },
      { line: 8, vars: { Lamp: cls, x: obj('0x1'), y: obj('0x2') }, out: '' }, { line: 0, vars: { Lamp: cls, x: obj('0x1'), y: obj('0x2') }, out: 'green blue\n' },
    ];
    expect(actorBeat(code, steps, 4)).toEqual({ kind: 'var', name: 'y.colour', slime: 2, value: "'blue'" });
    expect(actorBeat(code, steps, 5)).toEqual({ kind: 'var', name: 'Lamp.colour', slime: 0, value: "'green'" });
    expect(actorKey(actorBeat(code, steps, 6))).toBe('print');
    // self.n = n: the box's value, not the name.
    const init = 'class C:\n    def __init__(self, n):\n        self.n = n\n\nc = C(4)\n';
    const inner: PyRunnerStep[] = [{ line: 5, vars: {}, out: '' }, { line: 3, vars: { self: obj('0x3'), n: '4' }, out: '' }, { line: 3, vars: { self: obj('0x3'), n: '4' }, out: '' }];
    expect(actorBeat(init, inner, 2)).toMatchObject({ kind: 'var', name: 'self.n', value: '4' });
  });
});

// G2 item 5 (no cut text): the lesson-flow stage's sign has room (up to 220 px, it wraps), so it shows the box's whole name
// and up to 20 characters of its value; the meadow's 120 px tag keeps the 14-character sign above. HKICO Scratch read
// "x posi… = …" at 1366-3840 before this.
describe('the sign on the lesson-flow stage keeps whole words', () => {
  it('a long name shows whole, a value up to 20 characters shows whole, a longer one keeps its end', () => {
    expect(signLabel('x position', '100', undefined, true)).toBe('x position = 100');
    expect(signLabel('total_score', '123456789', undefined, true)).toBe('total_score = 123456789');
    expect(signLabel('sampleList', '[1, 2, 3, 4, 5, 6, 7, 8, 9]', undefined, true)).toBe('sampleList = …, 4, 5, 6, 7, 8, 9]');
    // The meadow sign is unchanged.
    expect(signLabel('x position', '100')).toBe('x posi… = 100');
  });
  it('SceneBeat draws the whole sign when its layout says the stage has room', () => {
    const long = 'x_position = 1\n';
    const run: PyRunnerStep[] = [{ line: 1, vars: {}, out: '' }, { line: 0, vars: { x_position: '100' }, out: '' }];
    const layout = { slimes: [{ x: 40, y: 120 }], whole: true };
    // Only the sign (the chips under it always name the box whole).
    const sign = (whole: boolean) => /<p class="beat-sign"[^>]*>([\s\S]*?)<\/p>/.exec(renderToStaticMarkup(createElement(SceneBeat, { code: long, steps: run, at: 1, t: pyCopy.en, layout: { ...layout, whole } })))?.[1] ?? '';
    expect(sign(true)).toContain('x_position = 100');
    expect(sign(false)).toContain('x_posi… = 100');
  });
});

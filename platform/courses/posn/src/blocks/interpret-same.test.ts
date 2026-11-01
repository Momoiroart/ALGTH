import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import type { Keys } from '../../scripts/py-steps-build.ts';
import { pyStepLessons } from '../pysteps/lessons.ts';
import { blockRunner, runProgram } from './program.ts';
import { runBlocks, traceBlocks, type BlockProgram } from './run.ts';
import { chain, get, num, print, program, set, text } from './samples.ts';
import { runSprite, traceSprite } from './sprite.ts';

// HOTFIX-E: block code ran by compiling it, which the site's content security policy refuses; interpret.ts runs it now.
// Every block run here goes both ways through the real run paths: the old way (Node compiles the code, only in this test)
// and interpret. The results must be the same. Failures name the run only, so no lesson output or answer is printed.
const mode = vi.hoisted(() => ({ old: false, calls: 0 }));
vi.mock('./interpret.ts', async importOriginal => {
  const real = await importOriginal<typeof import('./interpret.ts')>();
  const { runInThisContext } = await import('node:vm');
  return {
    interpret: (code: string, globals: Record<string, unknown> = {}) => {
      if (mode.old) return runInThisContext(`(function (${Object.keys(globals).join(', ')}) {\n${code}\n})`)(...Object.values(globals));
      mode.calls++;
      return real.interpret(code, globals);
    },
  };
});

type Json = Record<string, unknown>;
type Look = 'blockly' | 'scratch';
const read = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const settle = (run: () => unknown) => {
  try {
    return JSON.stringify({ value: run() });
  } catch (error) {
    return JSON.stringify({ thrown: String(error) });
  }
};
/** The run's result the old way, after checking interpret gives the same. */
function same(label: string, run: () => unknown) {
  let before: string;
  try {
    mode.old = true;
    before = settle(run);
  } finally {
    mode.old = false;
  }
  expect(settle(run) === before, label).toBe(true);
  return JSON.parse(before) as { value?: unknown; thrown?: string };
}
const runs = (look: Look, label: string, blocks: BlockProgram, input: readonly string[] = []) => look === 'scratch'
  ? [same(`${label} runSprite`, () => runSprite(blocks, input)), same(`${label} traceSprite`, () => traceSprite(blocks, input))]
  : [same(`${label} runBlocks`, () => runBlocks(blocks, input)), same(`${label} traceBlocks`, () => traceBlocks(blocks, input))];
/** A code step's program as the lesson page runs it: Run (traced) and Check (untraced, the case runner). */
function asPage(look: Look, label: string, code: string, input: readonly string[]) {
  same(`${label} Run`, () => runProgram(code, input.join('\n'), look, true));
  same(`${label} Check`, () => runProgram(code, input.join('\n'), look, false));
  same(`${label} case runner`, () => ({ ...blockRunner(look)(code, input), ms: 0 }));
}

describe('interpret gives the same block runs as compiling the code did', () => {
  it('is the runner the block engine calls (the old way is only this test\'s)', () => {
    const blocks = program(['n'], set('n', num(2)), print(get('n')));
    const calls = mode.calls;
    same('sanity', () => runBlocks(blocks));
    expect(mode.calls).toBe(calls + 1);
    expect(runBlocks(blocks).output).toEqual(['2']);
  });

  const lessons = pyStepLessons.filter(lesson => /^hkico-(bl|sc)/.test(lesson.id));
  it('covers the HKICO Blockly and Scratch lessons', () => {
    expect(lessons.some(lesson => lesson.language === 'blockly')).toBe(true);
    expect(lessons.some(lesson => lesson.language === 'scratch')).toBe(true);
  });
  for (const lesson of lessons) describe(lesson.id, () => {
    const look = lesson.language as Look;
    it('every lesson program runs and traces the same', () => {
      const programs = read(`../pysteps/${lesson.id}.programs.json`) as Record<string, { blocks: BlockProgram; input?: string[] }>;
      expect(Object.keys(programs).length).toBeGreaterThan(0);
      for (const [id, each] of Object.entries(programs)) runs(look, id, each.blocks, each.input ?? []);
    }, 120_000);
    it('every code step (fix, write, challenge) runs the same on each case: its reference, model, starter and plan', () => {
      const keys = read(`../../pysteps-keys/${lesson.id}.json`) as Keys;
      let cases = 0;
      for (const [step, each] of Object.entries(keys.code ?? {})) {
        const ask = lesson.steps.find(one => one.id === step)?.ask as { starter?: string; skeleton?: string } | undefined;
        const programs = { reference: each.reference, how: each.how, starter: ask?.starter, skeleton: ask?.skeleton };
        for (const one of each.cases) for (const [name, code] of Object.entries(programs)) {
          if (code) asPage(look, `${step} ${one.id} ${name}`, code, one.input);
        }
        cases += each.cases.length;
      }
      expect(cases).toBeGreaterThanOrEqual(Object.keys(keys.code ?? {}).length);
    }, 300_000);
  });

  it('every lesson set has code steps with cases to compare', () => {
    let steps = 0, cases = 0;
    for (const lesson of lessons) for (const each of Object.values((read(`../../pysteps-keys/${lesson.id}.json`) as Keys).code ?? {})) {
      steps++; cases += each.cases.length;
    }
    expect(steps).toBeGreaterThan(0);
    expect(cases).toBeGreaterThanOrEqual(steps);
  });

  // Seeded random programs over the lesson palettes (the same programs every run).
  let seed = 20261101;
  const rand = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; };
  const pick = <T,>(list: readonly T[]) => list[rand(list.length)]!;
  const VARS = ['n', 'w', 'my score', 'i'];
  const NUMBERS = [0, 1, 2, 3, -2, 2.5, 10, 0.1];
  const TEXTS = ['', 'a', 'hi', '3', 'x y', "it's", 'c\\d"e', 'line\nbreak', 'ไทย'];
  const INPUTS = ['3', '7', 'hi', '', '2.5', '-4'];
  const block = (type: string, fields: Json = {}, inputs: Json = {}, extra: Json = {}) => ({ block: { type, fields, inputs, ...extra } });
  /** A value block that fits an input Blockly checks for `kind` (Blockly will not load a text block in a number input). */
  function value(look: Look, depth: number, kind?: 'Number' | 'Boolean' | 'String'): Json {
    const fits = (output: string) => kind === undefined || kind === output;
    // Blockly connects a block before it reads its fields, so the prompt's type comes in its saved mutation, as Blockly saves it
    const ask = (type: string) => () => block('text_prompt_ext', { TYPE: type }, { TEXT: text(pick(['n?', 'name?', ''])) }, { extraState: `<mutation type="${type}"></mutation>` });
    const leaves: (() => Json)[] = [() => get(pick(VARS))];
    if (fits('Number')) leaves.push(() => num(pick(NUMBERS)));
    if (fits('String')) leaves.push(() => text(pick(TEXTS)));
    if (fits('Boolean')) leaves.push(() => block('logic_boolean', { BOOL: pick(['TRUE', 'FALSE']) }));
    if (fits('Number') && look === 'scratch') leaves.push(() => block(pick(['sprite_x', 'sprite_y', 'sprite_direction'])));
    if (depth <= 0 || rand(3) === 0) return pick(leaves)();
    const sub = (inner?: 'Number' | 'Boolean' | 'String') => value(look, depth - 1, inner);
    const makers: (() => Json)[] = [];
    if (fits('Number')) makers.push(
      () => block('math_arithmetic', { OP: pick(['ADD', 'MINUS', 'MULTIPLY', 'DIVIDE', 'POWER']) }, { A: sub('Number'), B: sub('Number') }),
      () => block('math_modulo', {}, { DIVIDEND: sub('Number'), DIVISOR: sub('Number') }),
      () => block('math_round', { OP: pick(['ROUND', 'ROUNDUP', 'ROUNDDOWN']) }, { NUM: sub('Number') }),
      () => block('text_length', {}, { VALUE: sub('String') }),
      ask('NUMBER'));
    if (fits('Boolean')) makers.push(
      () => block('logic_compare', { OP: pick(['EQ', 'NEQ', 'LT', 'LTE', 'GT', 'GTE']) }, { A: sub(), B: sub() }),
      () => block('logic_operation', { OP: pick(['AND', 'OR']) }, { A: sub('Boolean'), B: sub('Boolean') }),
      () => block('logic_negate', {}, { BOOL: sub('Boolean') }));
    if (fits('String')) makers.push(() => {
      const count = 1 + rand(3);
      return block('text_join', {}, Object.fromEntries(Array.from({ length: count }, (_, at) => [`ADD${at}`, sub()])), { extraState: { itemCount: count } });
    }, ask('TEXT'));
    return pick(makers)();
  }
  const SPRITE: [string, string[]][] = [['sprite_move', ['STEPS']], ['sprite_turn_right', ['DEGREES']], ['sprite_turn_left', ['DEGREES']],
    ['sprite_go_to', ['X', 'Y']], ['sprite_point', ['DIRECTION']], ['sprite_change_x', ['DX']], ['sprite_change_y', ['DY']],
    ['sprite_say', ['MESSAGE']], ['sprite_pen_down', []], ['sprite_pen_up', []]];
  const body = (look: Look, depth: number) => ({ block: chain(...statements(look, depth - 1, 1 + rand(2))) });
  function statement(look: Look, depth: number): Json[] {
    const writable = ['n', 'w', 'my score'];
    switch (rand(depth > 0 ? 8 : 4)) {
      case 0: return [{ type: 'text_print', inputs: { TEXT: value(look, 2) } }];
      case 1: return [set(pick(writable), value(look, 2))];
      case 2: return [{ type: 'math_change', fields: { VAR: { id: pick(writable) } }, inputs: { DELTA: value(look, 1, 'Number') } }];
      case 3: {
        if (look !== 'scratch') return [print(value(look, 2))];
        const [type, names] = pick(SPRITE);
        return [{ type, inputs: Object.fromEntries(names.map(name => [name, value(look, 1, name === 'MESSAGE' ? undefined : 'Number')])) }];
      }
      case 4: {
        const elseIfCount = rand(2), hasElse = rand(2) === 1;
        const inputs: Json = {};
        for (let at = 0; at <= elseIfCount; at++) { inputs[`IF${at}`] = value(look, 2, 'Boolean'); inputs[`DO${at}`] = body(look, depth); }
        if (hasElse) inputs.ELSE = body(look, depth);
        return [{ type: 'controls_if', extraState: { elseIfCount, hasElse }, inputs }];
      }
      case 5: return [{ type: 'controls_repeat_ext', inputs: { TIMES: num(rand(4)), DO: body(look, depth) } }];
      case 6: return [{ type: 'controls_for', fields: { VAR: { id: 'i' } }, inputs: { FROM: num(pick([1, 3, -1])), TO: num(pick([1, 4, -2])), BY: num(pick([1, 2])), DO: body(look, depth) } }];
      // a while that ends: only it changes k
      default: return [set('k', num(0)), { type: 'controls_whileUntil', fields: { MODE: pick(['WHILE', 'UNTIL']) }, inputs: {
        BOOL: block('logic_compare', { OP: 'LT' }, { A: get('k'), B: num(1 + rand(3)) }),
        DO: { block: chain({ type: 'math_change', fields: { VAR: { id: 'k' } }, inputs: { DELTA: num(1) } }, ...statements(look, depth - 1, 1)) } } }];
    }
  }
  function statements(look: Look, depth: number, count: number): Json[] {
    return Array.from({ length: count }, () => statement(look, depth)).flat();
  }
  for (const look of ['blockly', 'scratch'] as const) it(`200 seeded random ${look} programs run, trace and Check the same`, () => {
    let stopped = 0;
    for (let at = 0; at < 200; at++) {
      const blocks = program([...VARS, 'k'], ...statements(look, 2, 2 + rand(4)));
      const input = Array.from({ length: rand(4) }, () => pick(INPUTS));
      const [run] = runs(look, `${look} random ${at}`, blocks, input);
      expect(run!.thrown, `${look} random ${at} loads`).toBeUndefined();
      if ((run!.value as { error?: string }).error) stopped++;
      asPage(look, `${look} random ${at}`, JSON.stringify(blocks), input);
    }
    // some stop (no input left, a bad call), most run to the end
    expect(stopped).toBeGreaterThan(0);
    expect(stopped).toBeLessThan(150);
  }, 300_000);

  it('runs the helper functions Blockly writes for its other blocks the same', () => {
    const list = (...items: Json[]) => block('lists_create_with', {}, Object.fromEntries(items.map((item, at) => [`ADD${at}`, item])), { extraState: { itemCount: items.length } });
    const numbers = () => list(num(3), num(10), num(3), num(2.5), num(-2));
    const shown = (value: Json) => print(value);
    const blocks = program(['x'],
      shown(block('text_count', {}, { SUB: text('a'), TEXT: text('banana') })),
      shown(block('text_replace', {}, { FROM: text('a.'), TO: text('$1'), TEXT: text('a.b a.c axd') })),
      shown(block('text_reverse', {}, { TEXT: text('stressed') })),
      shown(block('text_changeCase', { CASE: 'TITLECASE' }, { TEXT: text('hello big world') })),
      shown(block('text_indexOf', { END: 'LAST' }, { VALUE: text('banana'), FIND: text('an') })),
      shown(block('text_trim', { MODE: 'BOTH' }, { TEXT: text('  pad  ') })),
      shown(block('text_isEmpty', {}, { VALUE: text('') })),
      ...['SUM', 'MIN', 'MAX', 'AVERAGE', 'MEDIAN', 'MODE', 'STD_DEV'].map(op => shown(block('math_on_list', { OP: op }, { LIST: numbers() }))),
      shown(block('lists_sort', { TYPE: 'NUMERIC', DIRECTION: '-1' }, { LIST: numbers() })),
      shown(block('lists_sort', { TYPE: 'IGNORE_CASE', DIRECTION: '1' }, { LIST: list(text('b'), text('A'), text('c')) })),
      shown(block('math_number_property', { PROPERTY: 'PRIME' }, { NUMBER_TO_CHECK: num(97) })),
      shown(block('math_constrain', {}, { VALUE: num(15), LOW: num(1), HIGH: num(10) })),
      ...['ROOT', 'ABS', 'NEG', 'LN', 'LOG10', 'EXP', 'POW10'].map(op => shown(block('math_single', { OP: op }, { NUM: num(-2.5) }))),
      shown(block('math_trig', { OP: 'SIN' }, { NUM: num(30) })),
      shown(block('logic_ternary', {}, { IF: block('logic_boolean', { BOOL: 'FALSE' }), THEN: text('yes'), ELSE: text('no') })),
      { type: 'controls_forEach', fields: { VAR: { id: 'x' } }, inputs: { LIST: numbers(), DO: { block: chain(
        { type: 'controls_if', inputs: { IF0: block('logic_compare', { OP: 'LT' }, { A: get('x'), B: num(0) }), DO0: { block: { type: 'controls_flow_statements', fields: { FLOW: 'BREAK' } } } } },
        print(get('x')),
      ) } } },
    );
    const [run] = runs('blockly', 'helpers', blocks);
    const done = run!.value as { output: string[]; error?: string; code: string };
    expect(done.error).toBeUndefined();
    expect(done.output.length).toBeGreaterThan(20);
    expect(done.code).toMatch(/function \w+\(/);
  });

  it('stops a loop that never ends with the same message, after the same output', () => {
    const forever = (...inner: Json[]) => ({ type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: block('logic_boolean', { BOOL: 'TRUE' }), DO: { block: chain(...inner) } } });
    const counting = program(['n'], set('n', num(0)), forever({ type: 'math_change', fields: { VAR: { id: 'n' } }, inputs: { DELTA: num(1) } }));
    const [counted] = runs('blockly', 'loop guard', counting);
    expect((counted!.value as { error?: string }).error).toBe('The loop ran more than 10000 times.');
    runs('scratch', 'loop guard (stage)', program([], forever({ type: 'sprite_move', inputs: { STEPS: num(1) } })));
    const printing = program(['n'], set('n', num(0)), forever(print(get('n'))));
    const run = same('loop guard printing', () => runBlocks(printing)).value as { output: string[]; error?: string };
    expect(run.error).toBe('The loop ran more than 10000 times.');
    expect(run.output).toHaveLength(10_000);
    const repeat = (times: number, ...inner: Json[]) => ({ type: 'controls_repeat_ext', inputs: { TIMES: num(times), DO: { block: chain(...inner) } } });
    const nested = program(['n'], set('n', num(0)), repeat(200, repeat(100, { type: 'math_change', fields: { VAR: { id: 'n' } }, inputs: { DELTA: num(1) } })), print(get('n')));
    expect((same('loop guard nested', () => runBlocks(nested)).value as { error?: string }).error).toBe('The loop ran more than 10000 times.');
    asPage('blockly', 'loop guard page', JSON.stringify(counting), []);
  }, 120_000);

  it('reads the case input for prompts in order and stops the same when none is left', () => {
    const ask = (type: string) => ({ block: { type: 'text_prompt_ext', fields: { TYPE: type }, inputs: { TEXT: text('n?') } } });
    const blocks = program(['a', 'b'], set('a', ask('NUMBER')), set('b', ask('TEXT')), print(get('a')), print(get('b')));
    expect((same('prompt two', () => runBlocks(blocks, ['5', '7'])).value as { output: string[] }).output).toEqual(['5', '7']);
    const short = same('prompt short', () => runBlocks(blocks, ['5'])).value as { output: string[]; error?: string };
    expect(short).toMatchObject({ output: [], error: 'No input left for a prompt.' });
    runs('blockly', 'prompt short', blocks, ['5']);
    runs('scratch', 'prompt (stage)', program(['a'], set('a', ask('NUMBER')), { type: 'sprite_move', inputs: { STEPS: get('a') } }, { type: 'sprite_say', inputs: { MESSAGE: get('a') } }), ['12']);
    asPage('blockly', 'prompt page', JSON.stringify(blocks), ['5']);
  });
});

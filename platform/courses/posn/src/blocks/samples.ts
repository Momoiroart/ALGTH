// Our own sample block programs (HKICO style, not from any paper) for the block engine's tests and preview page.
import type { BlockProgram } from './run.ts';

type Json = Record<string, unknown>;
export const num = (value: number) => ({ block: { type: 'math_number', fields: { NUM: value } } });
export const text = (value: string) => ({ block: { type: 'text', fields: { TEXT: value } } });
export const get = (id: string) => ({ block: { type: 'variables_get', fields: { VAR: { id } } } });
export const set = (id: string, value: Json) => ({ type: 'variables_set', fields: { VAR: { id } }, inputs: { VALUE: value } });
export const print = (value: Json) => ({ type: 'text_print', inputs: { TEXT: value } });
export const chain = (...blocks: Json[]): Json =>
  blocks.reduceRight<Json | undefined>((next, block) => (next ? { ...block, next: { block: next } } : block), undefined)!;
export const program = (variables: string[], ...blocks: Json[]): BlockProgram => ({
  blocks: { languageVersion: 0, blocks: [{ ...chain(...blocks), x: 0, y: 0 }] },
  variables: variables.map(name => ({ name, id: name })),
});
const compare = (op: string, a: Json, b: Json) => ({ block: { type: 'logic_compare', fields: { OP: op }, inputs: { A: a, B: b } } });
const arithmetic = (op: string, a: Json, b: Json) => ({ block: { type: 'math_arithmetic', fields: { OP: op }, inputs: { A: a, B: b } } });

export const samples: { id: string; title: string; program: BlockProgram; output: string[] }[] = [
  {
    id: 'count-odd', title: 'Count with i and an if inside',
    program: program(['i', 'total'], set('total', num(0)), {
      type: 'controls_for', fields: { VAR: { id: 'i' } }, inputs: { FROM: num(1), TO: num(7), BY: num(2), DO: { block: chain(
        { type: 'math_change', fields: { VAR: { id: 'total' } }, inputs: { DELTA: get('i') } },
        { type: 'controls_if', inputs: { IF0: compare('GT', get('total'), num(8)), DO0: { block: print(get('total')) } } },
      ) } },
    }),
    output: ['9', '16'],
  },
  {
    id: 'join-repeat', title: 'Join text in a repeat',
    program: program(['word'], set('word', text('')), {
      type: 'controls_repeat_ext', inputs: { TIMES: num(3), DO: { block: set('word', { block: { type: 'text_join', extraState: { itemCount: 2 }, inputs: { ADD0: get('word'), ADD1: text('ab') } } }) } },
    }, print({ block: { type: 'text_length', inputs: { VALUE: get('word') } } })),
    output: ['6'],
  },
  {
    id: 'while-halve', title: 'Halve until small',
    program: program(['n', 'steps'], set('n', num(40)), set('steps', num(0)), {
      type: 'controls_whileUntil', fields: { MODE: 'WHILE' }, inputs: { BOOL: compare('GTE', get('n'), num(5)), DO: { block: chain(
        set('n', arithmetic('DIVIDE', get('n'), num(2))),
        { type: 'math_change', fields: { VAR: { id: 'steps' } }, inputs: { DELTA: num(1) } },
      ) } },
    }, print(get('n')), print(get('steps'))),
    output: ['2.5', '4'],
  },
];

// Sprite stage samples (H0 part 2): our own programs for the stage engine's tests and the preview page.
const sprite = (type: string, inputs: Record<string, Json> = {}) => ({ type, inputs });
const repeat = (times: number, ...body: Json[]) => ({ type: 'controls_repeat_ext', inputs: { TIMES: num(times), DO: { block: chain(...body) } } });
export const spriteSamples: { id: string; title: string; program: BlockProgram; end: { x: number; y: number; direction: number; saying: string } }[] = [
  {
    id: 'square', title: 'Draw a square with the pen',
    program: program([], sprite('sprite_pen_down'), repeat(4, sprite('sprite_move', { STEPS: num(100) }), sprite('sprite_turn_right', { DEGREES: num(90) })), sprite('sprite_say', { MESSAGE: text('done') })),
    end: { x: 0, y: 0, direction: 90, saying: 'done' },
  },
  {
    id: 'say-x', title: 'Go, point down, move and say x',
    program: program([], sprite('sprite_go_to', { X: num(-100), Y: num(50) }), sprite('sprite_point', { DIRECTION: num(180) }),
      sprite('sprite_move', { STEPS: num(30) }), sprite('sprite_change_x', { DX: num(40) }), sprite('sprite_say', { MESSAGE: { block: { type: 'sprite_x' } } })),
    end: { x: -60, y: 20, direction: 180, saying: '-60' },
  },
];

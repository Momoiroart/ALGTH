import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker as NodeWorker } from 'node:worker_threads';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ERROR_MAX_CHARS, readSteps, runPython, runPythonCases, type WorkerLike } from './client.ts';
import { execute, executeCases, type CasesMessage, type CasesPyodide, type PyodideLike, type WorkerMessage } from './execute.ts';
import { NETWORK_GLOBALS, OUTPUT_MAX_CHARS, OUTPUT_MAX_LINES, PYODIDE_VERSION, capOutput, inputLines, scrubNetwork } from './sandbox.ts';
import { posnPy1L1 } from '../../pysteps/posn-py1-l1.ts';
import { posnPy1L2 } from '../../pysteps/posn-py1-l2.ts';
import { pyCopy } from '../../pysteps/copy.ts';
import { fill } from '../../trace-core.ts';
import { explain } from '../explain.ts';
import { PYODIDE_VERSION as ROBOTICS_PYODIDE_VERSION } from '../../../../robotics/src/runtime/python-client.js';

// The same self-hosted Pyodide that prepare-python.mjs copies into public/python.
const pyodideDir = dirname(createRequire(new URL('../../../../robotics/package.json', import.meta.url)).resolve('pyodide')) + sep;

class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  posted: unknown[] = [];
  terminated = 0;
  constructor(private readonly reply: (worker: FakeWorker, request: unknown) => void = () => {}) {}
  postMessage(request: unknown) { this.posted.push(request); this.reply(this, request); }
  terminate() { this.terminated += 1; }
  send(data: unknown) { this.onmessage?.({ data } as MessageEvent); }
}
const asWorker = (fake: FakeWorker) => () => fake as unknown as WorkerLike;

afterEach(() => { vi.useRealTimers(); });

describe('client protocol (fake worker)', () => {
  it('posts code, input and runtime base, returns the result and terminates the worker', async () => {
    const fake = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '7\n', truncated: false, error: null, line: null }); });
    const result = await runPython('print(3+4)', '3\n4', { createWorker: asWorker(fake), runtimeBase: '/python/' });
    expect(fake.posted).toEqual([{ code: 'print(3+4)', input: '3\n4', runtimeBase: '/python/' }]);
    expect(result).toEqual({ kind: 'ok', out: '7\n', error: null, line: null, timedOut: false, truncated: false });
    expect(fake.terminated).toBe(1);
  });

  it('reports a Python error with its line', async () => {
    const fake = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '', truncated: false, error: 'ZeroDivisionError: division by zero', line: 2 }); });
    const result = await runPython('x', '', { createWorker: asWorker(fake), runtimeBase: '/python/' });
    expect(result).toMatchObject({ kind: 'error', error: 'ZeroDivisionError: division by zero', line: 2, timedOut: false });
    // E3: a long child traceback reaches the page whole up to 16000 characters (it was cut at 4000)
    const long = `Traceback (most recent call last):\n${'  File "my_program.py", line 2, in f\n    return g(n)\n'.repeat(150)}RecursionError: x`;
    const big = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '', truncated: false, error: long + 'y'.repeat(20000), line: 2 }); });
    const cut = await runPython('x', '', { createWorker: asWorker(big), runtimeBase: '/python/' });
    expect(cut.error).toHaveLength(ERROR_MAX_CHARS);
    expect(cut.error!.startsWith(long)).toBe(true);
    expect(ERROR_MAX_CHARS).toBe(16000);
  });

  it("ends a run that never answers after the time limit with kind 'timeout' and terminates the worker", async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker((worker) => worker.send({ type: 'running' }));
    const pending = runPython('while True: pass', '', { createWorker: asWorker(fake), runtimeBase: '/python/' });
    await vi.advanceTimersByTimeAsync(1999);
    expect(fake.terminated).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toMatchObject({ kind: 'timeout', timedOut: true, out: '' });
    expect(fake.terminated).toBe(1);
    fake.send({ type: 'result', out: 'late', truncated: false, error: null, line: null });
    expect(fake.terminated).toBe(1);
  });

  it('honours a configured time limit', async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker((worker) => worker.send({ type: 'running' }));
    const pending = runPython('', '', { createWorker: asWorker(fake), runtimeBase: '/python/', timeLimitMs: 500 });
    await vi.advanceTimersByTimeAsync(500);
    expect((await pending).kind).toBe('timeout');
  });

  it("gives up with 'unavailable' when Python does not start in 30 s, and on load errors", async () => {
    vi.useFakeTimers();
    const silent = new FakeWorker();
    const pending = runPython('', '', { createWorker: asWorker(silent), runtimeBase: '/python/' });
    await vi.advanceTimersByTimeAsync(29999);
    expect(silent.terminated).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(await pending).toMatchObject({ kind: 'unavailable', timedOut: false });
    expect(silent.terminated).toBe(1);
    vi.useRealTimers();
    const failed = new FakeWorker((worker) => worker.send({ type: 'failed' }));
    expect((await runPython('', '', { createWorker: asWorker(failed), runtimeBase: '/python/' })).kind).toBe('unavailable');
    const broken = new FakeWorker((worker) => worker.onerror?.({} as ErrorEvent));
    expect((await runPython('', '', { createWorker: asWorker(broken), runtimeBase: '/python/' })).kind).toBe('unavailable');
    expect(broken.terminated).toBe(1);
  });

  it('ignores a result before running and malformed messages; re-caps oversized output', async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker((worker) => {
      worker.send({ type: 'result', out: 'early', truncated: false, error: null, line: null });
      worker.send(null);
      worker.send('running');
      worker.send({ type: 'running' });
      worker.send({ type: 'result', out: 'x'.repeat(OUTPUT_MAX_CHARS + 5), truncated: false, error: 42, line: -1 });
    });
    const result = await runPython('', '', { createWorker: asWorker(fake), runtimeBase: '/python/' });
    expect(result).toMatchObject({ kind: 'ok', truncated: true, error: null, line: null });
    expect(result.out).toHaveLength(OUTPUT_MAX_CHARS);
  });
  it('a traced Run posts trace: true and turns each step\'s out position into the output so far; stepCap is its own kind', async () => {
    const steps = [{ line: 1, vars: {}, out: 0 }, { line: 2, vars: { a: "'5'" }, out: 2 }, { line: 0, vars: { a: "'5'" }, out: 4 }];
    const fake = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '5\n6\n', truncated: false, error: null, line: null, steps, traceCut: false }); });
    const result = await runPython('x', '', { createWorker: asWorker(fake), runtimeBase: '/python/', trace: true });
    expect(fake.posted).toEqual([{ code: 'x', input: '', runtimeBase: '/python/', trace: true }]);
    expect(result.steps).toEqual([{ line: 1, vars: {}, out: '' }, { line: 2, vars: { a: "'5'" }, out: '5\n' }, { line: 0, vars: { a: "'5'" }, out: '5\n6\n' }]);
    expect(result.traceCut).toBe(false);
    const capped = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '', truncated: false, error: 'RuntimeError: STEP_CAP', line: 2, steps: [], traceCut: false, stepCap: true }); });
    expect(await runPython('x', '', { createWorker: asWorker(capped), runtimeBase: '/python/', trace: true })).toMatchObject({ kind: 'stepCap', line: 2, steps: [] });
    // untraced: steps from the worker are ignored
    const plain = new FakeWorker((worker) => { worker.send({ type: 'running' }); worker.send({ type: 'result', out: '', truncated: false, error: null, line: null, steps }); });
    expect(await runPython('x', '', { createWorker: asWorker(plain), runtimeBase: '/python/' })).not.toHaveProperty('steps');
  });

  it('malformed steps drop the replay but keep the Run', () => {
    expect(readSteps([{ line: 1, vars: { a: '1' }, out: 9 }], 'ab')).toEqual([{ line: 1, vars: { a: '1' }, out: 'ab' }]);
    expect(readSteps([{ line: 1, vars: {}, out: 0, frame: 2, depth: 2 }], '')).toEqual([{ line: 1, vars: {}, out: '', frame: 2, depth: 2 }]);
    // E3 review: a call's code name is kept when it looks like one, dropped (not the replay) otherwise
    for (const name of ['double', '_f2', '<genexpr>', '<module>']) expect(readSteps([{ line: 1, vars: {}, out: 0, frame: 2, depth: 2, name }], '')![0]!.name).toBe(name);
    for (const name of ['', '2x', 'a b', '<Gen>', 'x'.repeat(42), 7, '<a>b']) expect(readSteps([{ line: 1, vars: {}, out: 0, frame: 2, depth: 2, name }], ''), String(name)).toEqual([{ line: 1, vars: {}, out: '', frame: 2, depth: 2 }]);
    expect(readSteps([{ line: 1, vars: {}, out: 0, name: 'f' }], '')).toEqual([{ line: 1, vars: {}, out: '' }]);
    for (const bad of [{ frame: 0, depth: 1 }, { frame: 1 }, { frame: 1, depth: 'x' }, { frame: 1.5, depth: 1 }, { depth: 1 }]) {
      expect(readSteps([{ line: 1, vars: {}, out: 0, ...bad }], ''), JSON.stringify(bad)).toBeUndefined();
    }
    for (const bad of [null, {}, [{ line: -1, vars: {}, out: 0 }], [{ line: 1.5, vars: {}, out: 0 }], [{ line: 1, vars: [], out: 0 }],
      [{ line: 1, vars: { a: 1 }, out: 0 }], [{ line: 1, vars: { a: 'x'.repeat(61) }, out: 0 }], [{ line: 1, vars: {}, out: -2 }], [null],
      Array.from({ length: 1001 }, () => ({ line: 1, vars: {}, out: 0 }))]) expect(readSteps(bad, ''), JSON.stringify(bad)?.slice(0, 80)).toBeUndefined();
  });
});

describe('one worker per Check (fake worker)', () => {
  it('posts every input to ONE worker, collects each case in order and terminates it once', async () => {
    const fake = new FakeWorker((worker) => {
      worker.send({ type: 'running', index: 0 }); worker.send({ type: 'result', index: 0, out: '5\n', truncated: false, error: null, line: null });
      worker.send({ type: 'running', index: 1 }); worker.send({ type: 'result', index: 1, out: '', truncated: false, error: 'EOFError', line: 2 });
    });
    const results = await runPythonCases('x', ['2\n3', '7'], { createWorker: asWorker(fake), runtimeBase: '/python/' });
    expect(fake.posted).toEqual([{ code: 'x', inputs: ['2\n3', '7'], runtimeBase: '/python/' }]);
    expect(results.map((each) => each.kind)).toEqual(['ok', 'error']);
    expect(results[1]).toMatchObject({ error: 'EOFError', line: 2, timedOut: false });
    expect(fake.terminated).toBe(1);
  });
  it('a case past its limit times out, the rest are not run, and the worker is terminated', async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker((worker) => worker.send({ type: 'running', index: 0 }));
    const pending = runPythonCases('while True: pass', ['1', '2', '3'], { createWorker: asWorker(fake), runtimeBase: '/python/', timeLimitMs: 500 });
    await vi.advanceTimersByTimeAsync(500);
    expect((await pending).map((each) => [each.kind, each.timedOut])).toEqual([['timeout', true], ['notRun', false], ['notRun', false]]);
    expect(fake.terminated).toBe(1);
  });
  it('Python that fails to start makes every case unavailable', async () => {
    const fake = new FakeWorker((worker) => worker.send({ type: 'failed' }));
    expect((await runPythonCases('x', ['1', '2'], { createWorker: asWorker(fake), runtimeBase: '/python/' })).map((each) => each.kind)).toEqual(['unavailable', 'unavailable']);
  });
});

describe('sandbox helpers', () => {
  it('scrubs every network global from the scope and its prototype chain', () => {
    const proto: Record<string, unknown> = { fetch: () => {}, importScripts: () => {} };
    const scope: Record<string, unknown> = Object.create(proto);
    for (const name of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'caches', 'WebTransport']) scope[name] = function Network() {};
    Object.defineProperty(scope, 'WebSocketStream', { value: () => {}, writable: true, configurable: false });
    scope.setTimeout = setTimeout;
    expect(scrubNetwork(scope)).toEqual([]);
    for (const name of NETWORK_GLOBALS) expect(scope[name], name).toBeUndefined();
    expect('fetch' in proto).toBe(false);
    expect(scope.setTimeout).toBe(setTimeout);
  });

  it('reports a network global it cannot remove', () => {
    const scope = {};
    Object.defineProperty(scope, 'fetch', { value: () => {}, writable: false, configurable: false });
    expect(scrubNetwork(scope)).toEqual(['fetch']);
  });

  it('both Python clients load the installed Pyodide version folder that prepare-python writes', () => {
    const installed = JSON.parse(readFileSync(join(pyodideDir, 'package.json'), 'utf8')).version;
    expect(PYODIDE_VERSION).toBe(installed);
    expect(ROBOTICS_PYODIDE_VERSION).toBe(installed);
  });

  it('splits input into lines', () => {
    expect(inputLines('')).toEqual([]);
    expect(inputLines('3\r\n4\n')).toEqual(['3', '4']);
    expect(inputLines('a\n\nb')).toEqual(['a', '', 'b']);
  });

  it(`caps output at ${OUTPUT_MAX_LINES} lines and ${OUTPUT_MAX_CHARS} characters`, () => {
    const lines = capOutput();
    for (let i = 0; i < OUTPUT_MAX_LINES; i++) lines.write(`${i}\n`);
    expect(lines.truncated()).toBe(false);
    lines.write('more');
    expect(lines.truncated()).toBe(true);
    expect(lines.text().split('\n')).toHaveLength(OUTPUT_MAX_LINES + 1);
    const chars = capOutput();
    chars.write('a'.repeat(OUTPUT_MAX_CHARS - 1));
    chars.write('bc');
    expect(chars.text()).toHaveLength(OUTPUT_MAX_CHARS);
    expect(chars.truncated()).toBe(true);
    const mid = capOutput();
    mid.write('x\n'.repeat(OUTPUT_MAX_LINES + 3));
    expect(mid.text()).toBe('x\n'.repeat(OUTPUT_MAX_LINES));
    expect(mid.truncated()).toBe(true);
  });
});

// Real Pyodide 314.0.7 in this Node process (scope = a fake global; Node's own fetch stays for vitest).
describe('real Pyodide', () => {
  let shared: Promise<(indexURL: string) => Promise<PyodideLike>> | undefined;
  const loader = () => (shared ??= import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href).then((m) => (indexURL: string) => m.loadPyodide({ indexURL })));
  const run = async (code: string, input = '') => {
    const messages: WorkerMessage[] = [];
    const scope = { fetch: () => {}, XMLHttpRequest: class {}, WebSocket: class {}, importScripts: () => {} };
    await execute({ code, input, runtimeBase: pyodideDir }, await loader(), scope, (message) => messages.push(message));
    expect(scope).toEqual({});
    expect(messages[0]).toEqual({ type: 'running' });
    return messages[1] as Extract<WorkerMessage, { type: 'result' }>;
  };

  it('blocks import js, pyodide_js and pyodide.http, even after deleting the cached entry', async () => {
    const result = await run([
      'import sys',
      'for stmt in ("import js", "import pyodide_js", "import pyodide.http", "from pyodide.http import pyfetch"):',
      '    try:',
      '        exec(stmt); print("IMPORTED", stmt)',
      '    except ImportError:',
      '        print("blocked")',
      "del sys.modules['js']",
      'try:',
      '    import js; print("IMPORTED js")',
      'except ImportError:',
      '    print("blocked")',
    ].join('\n'));
    expect(result).toMatchObject({ out: 'blocked\n'.repeat(5), error: null });
  }, 60000);

  it('the JsFinder reached through _pyodide._importhook no longer finds js or pyodide_js (no live globalThis)', async () => {
    const result = await run([
      'import _pyodide._importhook as h, importlib.util',
      "for name in ('js', 'pyodide_js'):",
      '    s = h.jsfinder.find_spec(name, None)',
      '    if s is None:',
      '        print("None")',
      '    else:',
      '        m = importlib.util.module_from_spec(s); s.loader.exec_module(m); print("REACHED", name)',
    ].join('\n'));
    expect(result).toMatchObject({ out: 'None\nNone\n', error: null });
  }, 60000);

  it('a proxy cannot build JavaScript from text: to_js(...).constructor.constructor is gone (no Function route to globalThis)', async () => {
    const result = await run(['from pyodide.ffi import to_js', 'print(to_js([1]).constructor.constructor)'].join('\n'));
    expect(result).toMatchObject({ out: 'None\n', error: null });
    expect(await run('import json, math\nprint(json.dumps(math.pi > 3))')).toMatchObject({ out: 'true\n', error: null });
  }, 60000);

  it('lists the network globals left after the run only when the request asks to diagnose (none are left)', async () => {
    const messages: WorkerMessage[] = [];
    const scope = { fetch: () => {}, WebSocket: class {} };
    await execute({ code: 'print(1)', input: '', runtimeBase: pyodideDir, diagnose: true }, await loader(), scope, (message) => messages.push(message));
    expect(messages[1]).toMatchObject({ type: 'result', out: '1\n', network: [] });
    expect(await run('print(1)')).not.toHaveProperty('network');
  }, 60000);

  it('feeds input() the given lines, then raises EOFError as CPython does', async () => {
    const result = await run('a = int(input())\nb = int(input("b? "))\nprint(a + b)\ninput()', '3\n4\n');
    expect(result.out).toBe('b? 7\n');
    expect(result.error).toMatch(/EOFError/);
    expect(result.line).toBe(4);
  }, 60000);

  it('keeps output exact (no newline added) and caps it', async () => {
    expect((await run("print('a', end='')")).out).toBe('a');
    const result = await run('for i in range(1000):\n    print(i)');
    expect(result).toMatchObject({ truncated: true, error: null });
    expect(result.out.split('\n')).toHaveLength(OUTPUT_MAX_LINES + 1);
  }, 60000);

  it('reports the line of a runtime error', async () => {
    const result = await run('x = 1\nprint(1 / 0)');
    expect(result.error).toMatch(/ZeroDivisionError: division by zero$/);
    expect(result.line).toBe(2);
  }, 60000);

  it('a runtime error shows only the child\'s frames, never Pyodide\'s own', async () => {
    const result = await run('coins = input()\ngift = int(input())\ntotal = coins + gift\nprint(total)', '12\n8');
    expect(result.line).toBe(3);
    expect(result.error).not.toMatch(/_pyodide|python3\d+\.zip|<\d+ lines>|run_async/);
    const lines = result.error!.split('\n');
    expect(lines.slice(0, 3)).toEqual(['Traceback (most recent call last):', '  File "my_program.py", line 3, in <module>', '    total = coins + gift']);
    expect(lines.at(-1)).toMatch(/^TypeError: /);
  }, 60000);

  it('a SyntaxError keeps its my_program.py line, the caret and the message', async () => {
    const result = await run('x = 1\nprint(x +)\nprint(x)');
    expect(result.line).toBe(2);
    expect(result.error).not.toMatch(/_pyodide|python3\d+\.zip|<\d+ lines>/);
    const lines = result.error!.split('\n');
    expect(lines[0]).toBe('Traceback (most recent call last):');
    expect(lines[1]).toBe('  File "my_program.py", line 2');
    expect(lines[2]).toBe('    print(x +)');
    expect(lines[3]).toMatch(/^\s+\^/);
    expect(lines.at(-1)).toMatch(/^SyntaxError: /);
  }, 60000);
});

// D1: a traced Run records only the child's own program (my_program.py), in the same sandbox.
describe('real Pyodide, a traced Run (D1)', () => {
  let shared: Promise<(indexURL: string) => Promise<PyodideLike>> | undefined;
  const loader = () => (shared ??= import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href).then((m) => (indexURL: string) => m.loadPyodide({ indexURL })));
  const traced = async (code: string, input = '') => {
    const messages: WorkerMessage[] = [];
    const at: number[] = [];
    await execute({ code, input, runtimeBase: pyodideDir, trace: true }, await loader(), {}, (message) => { at.push(Date.now()); messages.push(message); });
    expect(messages[0]).toEqual({ type: 'running' });
    return { ...(messages[1] as Extract<WorkerMessage, { type: 'result' }>), ms: at[1]! - at[0]! };
  };
  const vars = (result: { steps?: { vars: Record<string, string> }[] }) => result.steps!.at(-1)!.vars;

  it('steps the L1 fix starter to the TypeError on line 3, coins shown as the text \'12\'', async () => {
    const fix = posnPy1L1.steps.map((step) => step.ask).find((ask) => ask.kind === 'code' && ask.mode === 'fix') as { starter: string };
    const result = await traced(fix.starter, '12\n8');
    expect(result.steps!.map((step) => step.line)).toEqual([1, 2, 3]);
    expect(result.steps!.map((step) => step.vars)).toEqual([{}, { coins: "'12'" }, { coins: "'12'", gift: '8' }]);
    expect(result).toMatchObject({ line: 3, traceCut: false, out: '' });
    expect(result.error).toMatch(/\nTypeError: can only concatenate str \(not "int"\) to str$/);
    expect(result).not.toHaveProperty('stepCap');
  }, 60000);

  it('a finished program ends on line 0 with the boxes after its last line; function frames show their own boxes; out = output so far', async () => {
    const result = await traced('def double(n):\n    m = n * 2\n    return m\nx = double(3)\nprint(x)\nprint(x + 1)');
    expect(result.error).toBeNull();
    expect(result.steps!.map((step) => [step.line, step.vars, step.out])).toEqual([
      [1, {}, 0], [4, {}, 0], [2, { n: '3' }, 0], [3, { n: '3', m: '6' }, 0], [5, { x: '6' }, 0], [6, { x: '6' }, 2], [0, { x: '6' }, 4],
    ]);
    // E3: which call runs each line (frame) and how many calls are open (depth), so the run log tells a call from a return
    expect(result.steps!.map((step) => [step.frame, step.depth])).toEqual([[1, 1], [1, 1], [2, 2], [2, 2], [1, 1], [1, 1], [1, 1]]);
    const twice = await traced('def f(n):\n    return n * 2\nprint(f(1) + f(2))');
    expect(twice.steps!.map((step) => [step.line, step.frame, step.depth])).toEqual([[1, 1, 1], [3, 1, 1], [2, 2, 2], [2, 3, 2], [0, 1, 1]]);
    expect((await traced("print('a', end='')\nb = 1")).steps!.map((step) => step.out)).toEqual([0, 1, 1]);
  }, 60000);

  it('E3 review: names from f_code.co_name; a resumed generator keeps its frame; a comments-only program starts on line 0', async () => {
    const at = (result: { steps?: { line: number; frame?: number; depth?: number; name?: string }[] }) => result.steps!.map((step) => [step.line, step.frame, step.depth, step.name]);
    expect(at(await traced('# write here\n# and here\n'))).toEqual([[0, 1, 1, '<module>'], [0, 1, 1, undefined]]);
    expect(at(await traced('print(sum(x*x for x in range(3)))'))).toEqual([
      [1, 1, 1, '<module>'], [1, 2, 2, '<genexpr>'], [1, 2, 2, '<genexpr>'], [1, 2, 2, '<genexpr>'], [1, 2, 2, '<genexpr>'], [0, 1, 1, undefined],
    ]);
    expect(at(await traced('class Box:\n    size = 2\n    def grow(self):\n        return 3\nb = Box()\nprint(b.grow())'))).toEqual([
      [1, 1, 1, '<module>'], [1, 2, 2, 'Box'], [2, 2, 2, 'Box'], [3, 2, 2, 'Box'], [5, 1, 1, '<module>'], [6, 1, 1, '<module>'], [4, 3, 2, 'grow'], [0, 1, 1, undefined],
    ]);
    const gen = await traced('def gen():\n    yield 1\n    yield 2\nfor v in gen():\n    print(v)');
    expect(at(gen)).toEqual([
      [1, 1, 1, '<module>'], [4, 1, 1, '<module>'], [2, 2, 2, 'gen'], [5, 1, 1, '<module>'], [4, 1, 1, '<module>'], [3, 2, 2, 'gen'], [5, 1, 1, '<module>'], [4, 1, 1, '<module>'], [0, 1, 1, undefined],
    ]);
    expect(gen.out).toBe('1\n2\n');
  }, 60000);

  it('boxes leave out modules, functions, classes, objects, _names, nested and long lists; text is cut to 60 characters', async () => {
    const result = await traced([
      'import math', 'class Box: pass', 'def f(): pass', '_hidden = 1', "y = [1, 'a', None]", "z = {'a': 1.5}", 'w = [[1]]',
      'many = list(range(21))', "s = 'x' * 100", 'b = Box()', 't = (True,)', 'big = 10 ** 5000', 'print(len(s))',
    ].join('\n'));
    expect(vars(result)).toEqual({ y: "[1, 'a', None]", z: "{'a': 1.5}", s: `'${'x'.repeat(58)}…`, t: '(True,)' });
    expect(result.out).toBe('100\n');
  }, 60000);

  it('while True stops at 1000 steps with RuntimeError STEP_CAP (stepCap), well inside the 2 s limit', async () => {
    const result = await traced('n = 0\nwhile True:\n    n += 1');
    expect(result.stepCap).toBe(true);
    expect(result.error).toMatch(/\nRuntimeError: STEP_CAP$/);
    expect(result.error).not.toMatch(/<exec>|_pyodide/);
    expect([2, 3]).toContain(result.line);
    expect(result.steps).toHaveLength(1000);
    expect(result.ms).toBeLessThan(2000);
  }, 60000);

  it('past 256 KB of boxes the program still runs to the end but the trace stops (traceCut)', async () => {
    const names = Array.from({ length: 30 }, (_, i) => `a${i} = 'x' * 70`);
    const result = await traced([...names, 'for i in range(300):', '    pass', "print('done')"].join('\n'));
    expect(result).toMatchObject({ out: 'done\n', error: null, traceCut: true });
    expect(result.steps!.length).toBeGreaterThan(30);
    expect(result.steps!.length).toBeLessThan(300);
    expect(JSON.stringify(result.steps).length).toBeLessThan(256 * 1024 + 50000);
  }, 60000);

  it('the child reaches the tracer only as functions: no recorded step is in reach; push only adds to its own replay; no route to JavaScript', async () => {
    const result = await traced([
      'import sys',
      'seen, found = set(), []',
      'def walk(fn, depth):',
      "    for cell in (getattr(fn, '__closure__', None) or ()):",
      '        value = cell.cell_contents',
      '        seen.add(type(value).__name__)',
      "        if type(value).__name__.startswith('Js'):",
      '            found.append(value)',
      '        elif callable(value) and depth < 4:',
      '            walk(value, depth + 1)',
      'walk(sys.gettrace(), 0)',
      'walk(sys._getframe().f_trace, 0)',
      "print(sorted(seen))",
      'push = found[0]',
      'print(push.constructor)',
      "push(99, '{\"forged\": \"1\"}')",
      'sys.settrace(None)',
      'after = 1',
    ].join('\n'));
    expect(result.error).toBeNull();
    const seen = result.out.split('\n')[0]!;
    expect(seen).not.toMatch(/'list'|'dict'|'set'/);
    expect(seen).toMatch(/'Js\w+'/);
    expect(result.out.split('\n')[1]).toBe('None');
    // the forged step lands in the child's own replay; after settrace(None) nothing more is recorded (no end step)
    expect(result.steps!.some((step) => step.line === 99)).toBe(true);
    expect(result.steps!.some((step) => 'after' in step.vars || step.line === 0)).toBe(false);
  }, 60000);

  it('child words for the real Pyodide 3.14 messages (explain), TH and EN; anything else keeps the plain line', async () => {
    const cases: [string, string, keyof typeof pyCopy.en.why | null][] = [
      ['coins = input()\nprint(coins + 8)', '12', 'textNumber'],
      ['print(8 + input())', '12', 'textNumber'],
      ['print(input() < 5)', '12', 'textNumber'],
      ['print(totl)', '', 'name'],
      ['n = int(input())', 'abc', 'intLiteral'],
      ['print(10 // int(input()))', '0', 'zero'],
      ['if True:\nprint(1)', '', 'indent'],
      ['if True:\n    a = 1\n\tb = 2', '', 'indent'],
      ['print("hi"', '', 'syntax'],
      ['if 1 > 0\n    print(1)', '', 'syntax'],
      ['print("hi)', '', 'syntax'],
      ['a = input()\nb = input()', 'only one', 'eof'],
      ['n = 0\nwhile True:\n    n += 1', '', 'stepCap'],
      ['print([1][5])', '', null],
    ];
    for (const [code, input, why] of cases) {
      const result = await traced(code, input);
      expect(result.error, code).not.toBeNull();
      for (const t of [pyCopy.en, pyCopy.th]) {
        const said = explain(result.error, result.line, t);
        if (why) expect(said, `${code}\n${result.error}`).toBe(fill(t.why[why], { name: 'totl', value: "'abc'" }));
        else expect(said).toBe(fill(t.errorAt, { n: 1 }));
      }
    }
  }, 120000);
  it('the L2 fix starter stops on its / with text and a number: the textNumber sentence does not say "added"', async () => {
    const fix = posnPy1L2.steps.map((step) => step.ask).find((ask) => ask.kind === 'code' && ask.mode === 'fix') as { starter: string };
    const result = await traced(fix.starter, '17\n5');
    expect(result.line).toBe(3);
    expect(result.error).toMatch(/\nTypeError: unsupported operand type\(s\) for \/: 'str' and 'int'$/);
    for (const t of [pyCopy.en, pyCopy.th]) expect(explain(result.error, result.line, t)).toBe(t.why.textNumber);
    expect(pyCopy.en.why.textNumber).not.toMatch(/add/i);
    expect(pyCopy.th.why.textNumber).not.toContain('บวก');
  }, 60000);
  it('the tracer never changes what a program does: a closed sys.stdout runs the same traced and untraced', async () => {
    const code = 'import sys\nsys.stdout.close()\nx = 1';
    const messages: WorkerMessage[] = [];
    await execute({ code, input: '', runtimeBase: pyodideDir }, await loader(), {}, (message) => messages.push(message));
    const plain = messages[1] as Extract<WorkerMessage, { type: 'result' }>;
    const result = await traced(code);
    expect(plain.error).toBeNull();
    expect([result.out, result.error, result.line]).toEqual([plain.out, plain.error, plain.line]);
  }, 60000);
  it('a program that catches the step cap goes on untraced: its last step shows the whole real screen, the replay marked cut', async () => {
    const result = await traced('n = 0\ntry:\n    while True:\n        n += 1\nexcept RuntimeError:\n    pass\nprint("done")\nprint(n > 0)');
    expect(result.error).toBeNull();
    expect(result.out).toBe('done\nTrue\n');
    expect(result.steps).toHaveLength(1000);
    expect(result.steps!.at(-1)!.out).toBe(result.out.length);
    expect(result.traceCut).toBe(true);
    expect(result).not.toHaveProperty('stepCap');
  }, 60000);
  it('E3: a 31-call child traceback is kept whole (child frames only, no Pyodide lines)', async () => {
    // two functions call each other, so Python does not fold repeated lines ("[Previous line repeated ...]")
    const code = 'def a(n):\n    if n == 0:\n        return 1 // n\n    return b(n - 1)\ndef b(n):\n    return a(n - 1)\na(30)';
    const result = await traced(code);
    const lines = result.error!.split('\n');
    expect(lines[0]).toBe('Traceback (most recent call last):');
    expect(lines.filter((text) => text.startsWith('  File "my_program.py"'))).toHaveLength(32); // the program + 31 calls
    expect(lines.length).toBeGreaterThan(60);
    expect(result.error).not.toMatch(/\/lib\/python|_pyodide|python314\.zip|<\d+ lines>|run_async/);
    expect(lines.at(-1)).toBe('ZeroDivisionError: division by zero');
    expect(result.line).toBe(3);
    expect(result.error!.length).toBeLessThan(16000);
  }, 60000);

  it('the sandbox holds with the trace on: js imports blocked, no Function route, Check path untraced', async () => {
    const blocked = await traced('for stmt in ("import js", "import pyodide_js", "import pyodide.http"):\n    try:\n        exec(stmt); print("IMPORTED")\n    except ImportError:\n        print("blocked")');
    expect(blocked.out).toBe('blocked\n'.repeat(3));
    expect((await traced('from pyodide.ffi import to_js\nprint(to_js([1]).constructor.constructor)')).out).toBe('None\n');
    expect((await traced('import sys\nprint(sys.gettrace() is not None)')).out).toBe('True\n');
    const pyodide = await import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href);
    const messages: CasesMessage[] = [];
    await executeCases({ code: 'import sys\nprint(sys.gettrace())', inputs: [''], runtimeBase: pyodideDir }, (indexURL) => pyodide.loadPyodide({ indexURL }) as Promise<CasesPyodide>, {}, (message) => messages.push(message));
    expect(messages.find((message) => message.type === 'result')).toMatchObject({ out: 'None\n' });
    expect(messages.find((message) => message.type === 'result')).not.toHaveProperty('steps');
  }, 60000);
});

// B3: a Check runs every case in one Pyodide, each in a fresh namespace with its own stdin.
describe('real Pyodide, one Check', () => {
  it('two cases in one worker share no variables and no leftover input', async () => {
    const pyodide = await import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href);
    const messages: CasesMessage[] = [];
    const code = 'print(seen if "seen" in globals() else "fresh", __name__)\nseen = input()\nprint(seen)';
    await executeCases({ code, inputs: ['a\nleft over', 'b'], runtimeBase: pyodideDir }, (indexURL) => pyodide.loadPyodide({ indexURL }) as Promise<CasesPyodide>, {}, (message) => messages.push(message));
    const results = messages.filter((message) => message.type === 'result');
    expect(results.map((each) => each.out)).toEqual(['fresh __main__\na\n', 'fresh __main__\nb\n']);
    expect(results.map((each) => each.error)).toEqual([null, null]);
  }, 60000);
  it('a case\'s error shows only the child\'s frames too', async () => {
    const pyodide = await import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href);
    const messages: CasesMessage[] = [];
    await executeCases({ code: 'n = int(input())\nprint(10 // n)', inputs: ['0'], runtimeBase: pyodideDir }, (indexURL) => pyodide.loadPyodide({ indexURL }) as Promise<CasesPyodide>, {}, (message) => messages.push(message));
    const result = messages.find((message) => message.type === 'result') as Extract<CasesMessage, { type: 'result' }>;
    expect(result.line).toBe(2);
    expect(result.error!.split('\n')).toEqual(['Traceback (most recent call last):', '  File "my_program.py", line 2, in <module>', '    print(10 // n)', '          ~~~^^~~', 'ZeroDivisionError: division by zero']);
  }, 60000);
  it('case 1 replacing builtins.input, print, sys.stdout and sys.stdin does not reach case 2', async () => {
    const pyodide = await import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href);
    const messages: CasesMessage[] = [];
    const code = [
      'import builtins, io, sys',
      "print('got', input())",
      "builtins.input = lambda *a: 'HIJACK'",
      'builtins.print = lambda *a, **k: None',
      'sys.stdout = io.StringIO()',
      "sys.stdin = io.StringIO('x')",
    ].join('\n');
    await executeCases({ code, inputs: ['a', 'b'], runtimeBase: pyodideDir }, (indexURL) => pyodide.loadPyodide({ indexURL }) as Promise<CasesPyodide>, {}, (message) => messages.push(message));
    const results = messages.filter((message) => message.type === 'result');
    // Without the reset case 2 reads 'HIJACK' and prints into the StringIO (out '').
    expect(results.map((each) => each.out)).toEqual(['got a\n', 'got b\n']);
    expect(results.map((each) => each.error)).toEqual([null, null]);
  }, 60000);
  it('case 1 replacing or deleting sys.__stdout__ does not reach case 2', async () => {
    const pyodide = await import(pathToFileURL(join(pyodideDir, 'pyodide.mjs')).href);
    for (const spoil of ['sys.__stdout__ = io.StringIO()', 'del sys.__stdout__']) {
      const messages: CasesMessage[] = [];
      const code = ['import io, sys', "print('got', input())", spoil].join('\n');
      await executeCases({ code, inputs: ['a', 'b'], runtimeBase: pyodideDir }, (indexURL) => pyodide.loadPyodide({ indexURL }) as Promise<CasesPyodide>, {}, (message) => messages.push(message));
      const results = messages.filter((message) => message.type === 'result');
      expect(results.map((each) => each.out), spoil).toEqual(['got a\n', 'got b\n']);
      expect(messages.some((message) => message.type === 'failed'), spoil).toBe(false);
    }
  }, 120000);
});

// Real Pyodide in a Node worker thread driven by the real client: the scrub runs on a real global, and an endless
// loop is ended by terminate() at the time limit.
describe('real Pyodide in a worker, through the client', () => {
  const nodeWorker = (): WorkerLike => {
    const thread = new NodeWorker(new URL('./node-worker.mjs', import.meta.url));
    const adapter = {
      onmessage: null as ((event: MessageEvent) => void) | null,
      onerror: null as ((event: ErrorEvent) => void) | null,
      postMessage: (message: unknown) => thread.postMessage(message),
      terminate: () => { adapter.terminated = true; void thread.terminate(); },
      terminated: false,
    };
    thread.on('message', (data) => adapter.onmessage?.({ data } as MessageEvent));
    thread.on('error', () => adapter.onerror?.({} as ErrorEvent));
    workers.push(adapter);
    return adapter as unknown as WorkerLike;
  };
  const workers: { terminated: boolean }[] = [];

  it('runs code with the network scrubbed from the worker global', async () => {
    const result = await runPython('print(input()[::-1])', 'abc', { createWorker: nodeWorker, runtimeBase: pyodideDir });
    expect(result).toEqual({ kind: 'ok', out: 'cba\n', error: null, line: null, timedOut: false, truncated: false });
    expect(workers.at(-1)!.terminated).toBe(true);
  }, 60000);

  it("stops while True at the 2 s limit with kind 'timeout'", async () => {
    let started = 0;
    const result = await runPython('while True:\n    pass', '', {
      createWorker: () => { const worker = nodeWorker(); const original = worker.postMessage.bind(worker); worker.postMessage = (m: unknown) => { started = Date.now(); original(m); }; return worker; },
      runtimeBase: pyodideDir,
    });
    expect(result).toMatchObject({ kind: 'timeout', timedOut: true });
    expect(Date.now() - started).toBeGreaterThanOrEqual(2000);
    expect(workers.at(-1)!.terminated).toBe(true);
  }, 60000);
  it('a traced Run of while True ends at the step cap (kind stepCap) before the 2 s limit, with the steps', async () => {
    const result = await runPython('n = 0\nwhile True:\n    n += 1', '', { createWorker: nodeWorker, runtimeBase: pyodideDir, trace: true });
    expect(result.kind).toBe('stepCap');
    expect(result.steps).toHaveLength(1000);
    expect(result.steps!.at(-1)!.vars).toHaveProperty('n');
    expect(workers.at(-1)!.terminated).toBe(true);
  }, 60000);
  it('one worker per Check: a timeout in case 1 marks the rest not run and ends the worker', async () => {
    let created = 0;
    const make = () => { created += 1; return nodeWorker(); };
    const results = await runPythonCases('n = int(input())\nwhile n == 1:\n    pass\nprint(n)', ['1', '2', '3'], { createWorker: make, runtimeBase: pyodideDir, timeLimitMs: 1000 });
    expect(results.map((each) => each.kind)).toEqual(['timeout', 'notRun', 'notRun']);
    expect(created).toBe(1);
    expect(workers.at(-1)!.terminated).toBe(true);
    const ok = await runPythonCases('print(int(input()) * 2)', ['2', '3'], { createWorker: make, runtimeBase: pyodideDir });
    expect(ok.map((each) => each.out)).toEqual(['4\n', '6\n']);
    expect(created).toBe(2);
  }, 60000);
});

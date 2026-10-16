import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { Worker as NodeWorker } from 'node:worker_threads';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { runPython, runPythonCases, type WorkerLike } from './client.ts';
import { execute, executeCases, type CasesMessage, type CasesPyodide, type PyodideLike, type WorkerMessage } from './execute.ts';
import { NETWORK_GLOBALS, OUTPUT_MAX_CHARS, OUTPUT_MAX_LINES, PYODIDE_VERSION, capOutput, inputLines, scrubNetwork } from './sandbox.ts';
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

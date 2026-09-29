import { writeSync } from 'node:fs';
import type { Code } from './codes.ts';
import { MigrationError, mapError } from './errors.ts';
import { failureLine, isSafeLine } from './output.ts';

export type Io = {
  /** Prints one safe line (see isSafeLine) on stdout. Any other line fails the run without being printed. */
  out(line: string): void;
};
export type RunOptions = {
  /** A database raise's exact fixed text mapped to its code (K21). The text itself is never printed. */
  messages?: ReadonlyMap<string, Code>;
};

type Write = (chunk: unknown, ...rest: unknown[]) => boolean;
const CONSOLE = ['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir', 'dirxml', 'table', 'group',
  'groupCollapsed', 'assert', 'count', 'timeLog', 'timeEnd'] as const;

/**
 * The one top-level handler for scripts that read real data (DATA_RULES rule 25). A script's entry imports
 * only this module statically, calls runMain at once and loads its real work inside `main` with import(), so a
 * failure while loading is mapped too. From the call on:
 * - console output and process warnings are dropped and only counted;
 * - a stdout or stderr write that is not made wholly of safe lines is dropped and counted;
 * - an uncaught exception or unhandled rejection stops the process at once;
 * - a failure prints "error <code> [sqlstate X] [row n] [column n]" on stderr and nothing else: never a
 *   message, stack, cause, Postgres DETAIL or hint, or an API error body.
 * Counters print on stderr as "suppressed.<kind> <n>", then "ok" on stdout or the error line. Output is written
 * synchronously and the process then exits (0 ok, 1 failed), so no later work can run or print.
 */
export async function runMain(main: (io: Io) => Promise<void>, options: RunOptions = {}): Promise<never> {
  const dropped = { console: 0, warnings: 0, writes: 0 };
  let counted = false;
  const print = (fd: 1 | 2, lines: string[]) => { if (lines.length) writeSync(fd, lines.join('\n') + '\n'); };
  const counters = () => {
    if (counted) return [];
    counted = true;
    return Object.entries(dropped).filter(([, n]) => n > 0).map(([kind, n]) => `suppressed.${kind} ${n}`);
  };
  const guard = (raw: Write): Write => (chunk, ...rest) => {
    const callback = rest.find(value => typeof value === 'function') as ((error?: Error | null) => void) | undefined;
    const text = typeof chunk === 'string' ? chunk : chunk instanceof Uint8Array ? Buffer.from(chunk).toString('utf8') : null;
    const lines = text === null ? [] : text.split('\n');
    if (lines.at(-1) === '') lines.pop();
    if (text !== null && lines.length > 0 && lines.every(isSafeLine)) return raw(text, callback);
    dropped.writes++;
    if (callback) queueMicrotask(() => callback(null));
    return true;
  };
  const fatal = (error: unknown) => {
    try { print(2, [...counters(), failureLine(mapError(error, options.messages))]); }
    catch { try { writeSync(2, 'error internal_error\n'); } catch { /* nothing safe is left to print */ } }
    // An 'exit' listener that throws would be printed by Node's fatal printer, outside this guard.
    process.removeAllListeners('exit');
    process.exit(1);
  };
  process.on('uncaughtException', fatal);
  process.on('unhandledRejection', fatal);
  process.stdout.write = guard(process.stdout.write.bind(process.stdout) as Write) as typeof process.stdout.write;
  process.stderr.write = guard(process.stderr.write.bind(process.stderr) as Write) as typeof process.stderr.write;
  // end(chunk) writes too. Direct fd writes (fs.writeSync(1|2)) and child processes with inherited stdio are not
  // guarded: the migration code never uses them (the README says so), and reviews check it (rule 25).
  for (const stream of [process.stdout, process.stderr]) {
    const end = stream.end.bind(stream) as (...args: unknown[]) => unknown;
    const write = stream.write;
    stream.end = ((chunk?: unknown, ...rest: unknown[]) => {
      if (chunk !== undefined && typeof chunk !== 'function') write.call(stream, chunk as string);
      return end(...(typeof chunk === 'function' ? [chunk] : rest.filter(value => typeof value === 'function')));
    }) as typeof stream.end;
  }
  for (const method of CONSOLE) (console as unknown as Record<string, unknown>)[method] = () => { dropped.console++; };
  // Node prints warnings through a 'warning' listener; replacing it keeps their text off stderr.
  process.removeAllListeners('warning');
  process.on('warning', () => { dropped.warnings++; });
  let code: 0 | 1 = 0;
  try {
    await main({ out: line => { if (!isSafeLine(line)) throw new MigrationError('unsafe_output'); print(1, [line]); } });
    print(2, counters());
    print(1, ['ok']);
  } catch (error) {
    code = 1;
    print(2, [...counters(), failureLine(mapError(error, options.messages))]);
  }
  process.removeAllListeners('exit');
  process.exit(code);
}

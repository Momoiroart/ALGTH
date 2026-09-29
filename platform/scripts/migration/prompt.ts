import { writeSync } from 'node:fs';
import { MigrationError } from './errors.ts';

export type Credentials = { email: string; password: string };

/** One line from the terminal; hidden input is read in raw mode and never echoed. Prompts are fixed text on stderr. */
function ask(prompt: string, hidden: boolean): Promise<string> {
  const stdin = process.stdin;
  writeSync(2, prompt);
  return new Promise((resolve, reject) => {
    let value = '';
    const done = (error?: MigrationError) => {
      stdin.off('data', onData);
      if (hidden) { stdin.setRawMode(false); writeSync(2, '\n'); }
      stdin.pause();
      if (error) reject(error); else resolve(value.trim());
    };
    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === '\u0003') return done(new MigrationError('aborted'));
        if (char === '\r' || char === '\n') return done();
        if (char === '\u007f' || char === '\b') value = value.slice(0, -1);
        else value += char;
      }
    };
    if (hidden) stdin.setRawMode(true);
    stdin.setEncoding('utf8');
    stdin.on('data', onData);
    stdin.resume();
  });
}

/** Two piped lines (synthetic runs only: tests and the R17 rehearsal with its synthetic test admin). */
async function piped(): Promise<Credentials> {
  let text = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) { text += chunk; if (text.length > 1024) break; }
  const [email = '', password = ''] = text.split(/\r?\n/);
  return { email: email.trim(), password };
}

/**
 * The admin's sign-in, held in memory only (MIGRATION_PLAN 7.7). A real run needs an interactive terminal, so a
 * password can never come from a file, a pipe, an argument or an environment variable (DATA_RULES rule 8).
 */
export async function askCredentials(real: boolean): Promise<Credentials> {
  if (!process.stdin.isTTY) {
    if (real) throw new MigrationError('terminal_required');
    return piped();
  }
  const email = await ask('Admin email: ', false);
  const password = await ask('Admin password (not shown): ', true);
  return { email, password };
}

/** Production only: the admin types the project ref, which must equal the listed one. */
export async function confirmProjectRef(expected: string) {
  if (!process.stdin.isTTY) throw new MigrationError('terminal_required');
  if (await ask('Type the production project ref to continue: ', false) !== expected) throw new MigrationError('target_ref_mismatch');
}

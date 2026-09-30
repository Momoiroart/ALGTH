import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { isSafeLine } from './output.ts';

// Canary test (DATA_RULES rule 25): each scenario runs in its own process under the top-level handler with a
// fresh synthetic marker (Thai and Latin) in every place a value could leak. Nothing of it may reach stdout,
// stderr or a file or folder name, and every printed line must be a safe line.
const harness = fileURLToPath(new URL('./testing/canary-harness.ts', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'migration-test-'));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

function run(scenario: string) {
  const token = randomUUID();
  const result = spawnSync(process.execPath, [harness, scenario, `canary-ทดสอบ-${token}`, folder],
    { encoding: 'utf8', env: { ...process.env, NODE_OPTIONS: '' }, timeout: 30_000 });
  const lines = (text: string) => text.split('\n').filter(Boolean);
  expect(result.stdout + result.stderr).not.toContain(token);
  expect(result.stdout + result.stderr).not.toContain('ทดสอบ');
  for (const line of [...lines(result.stdout), ...lines(result.stderr)]) expect(isSafeLine(line), line).toBe(true);
  return { status: result.status, out: lines(result.stdout), err: lines(result.stderr) };
}

const failed = (line: string) => ({ status: 1, out: [], err: [line] });
const passed = (err: string[] = [], out: string[] = []) => ({ status: 0, out: [...out, 'ok'], err });

describe('canary: synthetic values never reach the output', () => {
  it.each([
    ['counts', passed([], ['files 1', 'rows 2', 'rows.2026-10-06 <5', 'rows.2026-10-07 7'])],
    ['migration-error', failed('error csv_unclosed_quote row 4 column 2')],
    ['unregistered-code', failed('error unregistered_code row 1')],
    ['error-message', failed('error internal_error')],
    ['csv-error', failed('error csv_unclosed_quote row 2 column 1')],
    ['db-error', failed('error db_unique_violation')],
    ['db-unmapped', failed('error db_error sqlstate 22008')],
    ['db-fixed-message', failed('error db_check_violation')],
    ['db-raise', failed('error db_raised')],
    ['auth-error', failed('error auth_email_exists')],
    ['auth-unknown', failed('error auth_failed')],
    ['file-error', failed('error file_not_found')],
    ['rejection', failed('error internal_error')],
    ['uncaught', failed('error internal_error')],
    ['console', passed(['suppressed.console 5'])],
    ['raw-writes', passed(['suppressed.writes 3'])],
    ['warning', passed(['suppressed.warnings 2'])],
    ['unsafe-out', failed('error unsafe_output')],
    ['unsafe-key', failed('error unsafe_output')],
    ['unsafe-name', failed('error unsafe_name')],
    ['throw-string', failed('error internal_error')],
    ['throw-object', failed('error internal_error')],
    ['load-failure', failed('error internal_error')],
    ['syntax', failed('error syntax_error')],
    ['exit-listener', passed()],
    ['end-write', passed(['suppressed.writes 2'])],
    ['digit-count', failed('error unsafe_output')],
    ['run-folder', passed([], ['files 1'])],
    ['no-such-scenario', failed('error usage')],
  ])('%s', (scenario, expected) => {
    expect(run(scenario)).toEqual(expected);
  });

  it('never names a file or folder after a value', () => {
    const names = readdirSync(folder, { recursive: true, encoding: 'utf8' });
    expect(names).toContain(join('out', 'migration', '20261001-1930-01', 'workbook.csv'));
    for (const name of names) expect(name).not.toMatch(/canary|ทดสอบ/);
  });
});

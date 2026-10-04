import { parseArgs } from 'node:util';
import { MigrationError } from './errors.ts';

/**
 * Every command's options, strict: `--name value` for each name, and `--flag` for each flag. An unknown option, a
 * positional, a missing value, or an option given twice is `usage`. A repeat is refused because parseArgs keeps only
 * the last value: `--user A --user B` would act on B without a word (Relief's check of purge-pupil, 30 Sep).
 */
export function options(args: readonly string[], names: readonly string[], flags: readonly string[] = []) {
  try {
    const { values, tokens } = parseArgs({ args: [...args], strict: true, allowPositionals: false, tokens: true, options: Object.fromEntries([
      ...names.map(name => [name, { type: 'string' }]), ...flags.map(name => [name, { type: 'boolean' }])]) });
    const given = tokens.filter(token => token.kind === 'option').map(token => token.name);
    if (new Set(given).size !== given.length) throw new MigrationError('usage');
    return values as Record<string, string | boolean | undefined> as Record<string, string | undefined>;
  } catch {
    throw new MigrationError('usage');
  }
}

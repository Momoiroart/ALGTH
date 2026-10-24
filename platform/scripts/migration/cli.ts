// Migration CLI (MIGRATION_PLAN 7.7, 8.6, R17): `node scripts/migration/cli.ts project|apply|verify|undo|cutover|health|sweep-orphans|sweep-classless|purge-pupil|nologin-check|synthetic-*|r19 ...`.
// Only the handler is imported statically, so even a failure while loading prints a mapped code (rule 25).
import { runMain } from './handler.ts';

// K21 and R5 fixed raise texts that deserve their own code; the text itself is never printed.
const messages = new Map([['Run has reports', 'run_has_reports'], ['Run unavailable', 'run_unavailable'], ['Ref key changed', 'ref_key_changed'],
  ['Run open', 'run_open']] as const);

await runMain(async io => {
  const [command, ...args] = process.argv.slice(2);
  const { MigrationError } = await import('./errors.ts');
  if (command === 'project') return (await import('./commands.ts')).projectCommand(io, args);
  if (command === 'create-ref-key') return (await import('./commands.ts')).createRefKeyCommand(io, args);
  if (command === 'apply') return (await import('./run-commands.ts')).applyCommand(io, args);
  if (command === 'verify') return (await import('./run-commands.ts')).verifyCommand(io, args);
  if (command === 'undo') return (await import('./run-commands.ts')).undoCommand(io, args);
  if (command === 'health') return (await import('./run-commands.ts')).healthCommand(io, args);
  if (command === 'cutover') return (await import('./run-commands.ts')).cutoverCommand(io, args);
  if (command === 'sweep-orphans') return (await import('./run-commands.ts')).sweepOrphansCommand(io, args);
  if (command === 'sweep-classless') return (await import('./run-commands.ts')).sweepClasslessCommand(io, args);
  if (command === 'purge-pupil') return (await import('./run-commands.ts')).purgePupilCommand(io, args);
  if (command === 'nologin-check') return (await import('./run-commands.ts')).nologinCheckCommand(io, args);
  if (command === 'synthetic-exports') return (await import('./synthetic.ts')).syntheticExportsCommand(io, args);
  if (command === 'synthetic-decide') return (await import('./synthetic.ts')).syntheticDecideCommand(io, args);
  if (command === 'r19') return (await import('./r19.ts')).r19Command(io, args);
  throw new MigrationError('usage');
}, { messages });

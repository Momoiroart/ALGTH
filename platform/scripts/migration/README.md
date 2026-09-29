# Migration tools

Counts-only tooling for the move off the old system (MIGRATION_PLAN r2 sections 7.7-7.8; DATA_RULES rules 23-25). Everything here is synthetic-tested. No real file is opened by tests, and nothing here contacts a database.

## R3 toolkit

- `handler.ts` · `runMain(main)`: the one top-level handler every script that reads real data runs under. From the call on, console output and process warnings are dropped and counted. A stdout or stderr write that is not made wholly of safe lines is dropped and counted. An uncaught exception or unhandled rejection stops the process at once. A failure prints only `error <code> [sqlstate X] [row n] [column n]`: never a message, stack, cause, Postgres DETAIL or hint, or an API body. Output is synchronous; the process exits 0 (`ok`) or 1.
- `output.ts`: the only line shapes (`<key> <count>`, `ok`, the error line) and `Counts`. Keys are registered codes joined by dots. In a by-date breakdown, counts 1-4 print as `<5` (rule 23).
- `codes.ts`: the registry of every printable code. A code is never built from data.
- `errors.ts`: `MigrationError(code, {row, column})` and `mapError`. `mapError` maps SQLSTATE, PostgREST, Auth, Node system and parse errors to fixed codes. A database raise's exact fixed text maps through the caller's table (K21).
- `refs.ts`: `keyedRef('reg' | 'app', id, key)` gives the K11 refs `reg:<16 hex>` / `app:<16 hex>` (HMAC-SHA256 over kind NUL id after NFC, trim and upper-case). `parseRefKey` reads the 64-hex key file kept in `D:/algth-realdata`.
- `files.ts`:
  - `sha256File`;
  - `safeName` (folder and file names are fixed words, dates and counters);
  - `runName` (`YYYYMMDD-HHmm-NN`, Bangkok);
  - `checkOutputRoot` and `openRunFolder`. These check real paths, so links are resolved. Real inputs write only under `D:/algth-realdata`, synthetic runs never write there, and nothing is written inside the repository.

An entry imports only the handler statically and loads its work inside `main`, so a failure while loading is mapped too:

```ts
import { runMain } from './handler.ts';
await runMain(async io => {
  const { project } = await import('./project.ts');
  await project(io, process.argv.slice(2));
});
```

## Tests

```powershell
cd platform
npx vitest run scripts/migration
```

- `toolkit.test.ts` covers the unit behaviour.
- `canary.test.ts` runs 26 scenarios, each in its own process through `testing/canary-harness.ts`, with a fresh Thai and Latin marker in every channel. The channels are thrown messages, causes, DB DETAIL and hints, Auth codes, file paths, console, raw writes, warnings, rejections, uncaught exceptions, module load, unsafe keys and names. No trace of the marker may reach stdout, stderr or a file or folder name, and every printed line must be safe.
- Mutation check, 29 Sep: the canary failed for each of four handler breaks (console kept, write guard removed, default warning printer kept, fatal printing the error text).

Next: R4 adds the projection and workbook (`project`), with its own canary over every field type. R8 adds `apply` and `verify` with targets and sign-in.

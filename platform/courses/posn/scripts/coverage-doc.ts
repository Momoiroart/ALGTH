// Rewrites the generated part of docs/posn-coverage.md from src/coverage.ts (P1), keeping the hand-written text and
// the file's line endings. Run from platform/ after changing the ledger:
//   pnpm --filter @algorithmics/posn coverage-doc
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { updateCoverageDoc } from '../src/coverage-doc.ts';

const path = fileURLToPath(new URL('../../../../docs/posn-coverage.md', import.meta.url));
const doc = readFileSync(path, 'utf8');
const crlf = doc.includes('\r\n');
const next = updateCoverageDoc(doc.replace(/\r\n/g, '\n'));
writeFileSync(path, crlf ? next.replace(/\n/g, '\r\n') : next);
console.log(`updated ${path}`);

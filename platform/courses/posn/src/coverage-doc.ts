// The generated part of docs/posn-coverage.md (P1): totals, the module lineup, per-paper tables and the notes, all
// from coverage.ts. After changing the ledger, regenerate it from platform/:
//   pnpm --filter @algorithmics/posn coverage-doc
// coverage.test.ts fails while the doc and the ledger differ.
import { items, papers, playerOf, topics, type Kind, type SourceItem, type SourcePaper, type Topic } from './coverage.ts';

export const DOC_START = '<!-- coverage:start (generated from platform/courses/posn/src/coverage.ts; do not edit by hand) -->';
export const DOC_END = '<!-- coverage:end -->';

const paperById = new Map(papers.map(paper => [paper.id, paper]));
export const paperOf = (item: SourceItem): SourcePaper => paperById.get(item.paper)!;
/** Items counted once: a 'same' item is taught through the item it repeats. */
export const counted: readonly SourceItem[] = items.filter(item => item.review !== 'same');
/** What the course teaches: the counted items the Owner did not leave out. */
export const taught: readonly SourceItem[] = counted.filter(item => item.review !== 'excluded');
/** Question numbers per paper (a question with sub-parts counts once). */
export const questionsOf = (paper: string): number[] => [...new Set(items.filter(item => item.paper === paper).map(item => item.number))];
/** The marks a paper prints: per question, its own mark, or the one mark its sub-parts share. */
export const marksOf = (paper: string): number => questionsOf(paper).reduce((sum, number) => {
  const parts = items.filter(item => item.paper === paper && item.number === number);
  return sum + (parts[0].questionPoints ?? parts.reduce((total, part) => total + (part.points ?? 0), 0));
}, 0);

/** A module's lanes: reading code, then writing it, then the optional puzzles with no code (Owner, 2 Oct). */
export type Lane = 'read' | 'write' | 'practice';
export const lanes: readonly Lane[] = ['read', 'write', 'practice'];
const laneOf = (kind: Kind): Lane =>
  (kind === 'write-program' || kind === 'program-answer' ? 'write' : kind === 'puzzle' ? 'practice' : 'read');
const laneTitle: Record<Lane, string> = { read: 'Read code:', write: 'Write code:', practice: 'Optional practice (no code):' };
/** The difficulty of an item's whole question (its hardest part), so that a question's parts stay together. */
export const questionDifficulty = (item: SourceItem): number =>
  Math.max(...counted.filter(other => other.paper === item.paper && other.number === item.number).map(other => other.difficulty));
/**
 * A module's items easy to hard (the Owner's request, 2 Oct), lane by lane; within a lane by the question's
 * difficulty, then year and number, with a question's parts together and in order. Left-out items are not listed.
 */
export const moduleItems = (topic: Topic, lane: Lane): SourceItem[] => taught
  .filter(item => item.topic === topic && laneOf(item.kind) === lane)
  .sort((a, b) => questionDifficulty(a) - questionDifficulty(b) || paperOf(a).year - paperOf(b).year || a.paper.localeCompare(b.paper)
    || a.number - b.number || (a.part ?? '').localeCompare(b.part ?? ''));

const count = (list: readonly SourceItem[], review: SourceItem['review']) => list.filter(item => item.review === review).length;
const pages = (item: SourceItem) => item.pages.join(', ');
const marks = (item: SourceItem) => (item.points ?? (item.questionPoints === undefined ? '–' : `(${item.questionPoints} shared)`));
const state = (item: SourceItem) =>
  item.review === 'shipped' ? `shipped: ${item.lesson}` : item.review === 'same' ? `same as ${item.sameAs}` : item.review;
const cell = (text: string) => text.replace(/\|/g, '\\|');

function moduleTable(list: readonly SourceItem[]): string[] {
  return [
    '| # | Item | Kind | Difficulty | Review | Family | Summary |',
    '|---|---|---|---|---|---|---|',
    ...list.map((item, i) => `| ${i + 1} | ${item.id} | ${item.kind} | ${questionDifficulty(item)} | ${state(item)} | ${item.family ?? ''} | ${cell(item.summary)} |`),
  ];
}

export function renderCoverageTables(): string {
  const files = new Set(papers.map(paper => paper.file));
  const filePages = [...files].reduce((sum, file) => sum + papers.find(paper => paper.file === file)!.filePages, 0);
  const questions = papers.reduce((sum, paper) => sum + questionsOf(paper.id).length, 0);
  const kinds = Object.keys(playerOf) as Kind[];
  const out: string[] = [
    DOC_START,
    '',
    '### Totals',
    '',
    '| What | Count |',
    '|---|---|',
    `| PDF files | ${files.size} |`,
    `| Pages | ${filePages} |`,
    `| Papers (the 2566 file holds three) | ${papers.length}: ${papers.filter(paper => paper.kind === 'theory').length} theory, ${papers.filter(paper => paper.kind === 'practical').length} practical |`,
    `| Questions | ${questions} |`,
    `| Items (a separately answered sub-part is its own item) | ${items.length} |`,
    `| Items that repeat another source (same) | ${count(items, 'same')} |`,
    `| Items, each counted once | ${counted.length} |`,
    `| Left out by an Owner decision | ${count(counted, 'excluded')} |`,
    `| Items to teach | ${taught.length} |`,
    // Items, not lessons: a question with parts (2566m Q4.1-4.3) is one lesson but one item per part (Relief's 22:29 P3).
    `| Shipped items | ${count(taught, 'shipped')} |`,
    `| Shipped lessons (a question with parts is one lesson) | ${new Set(taught.filter(item => item.review === 'shipped').map(item => item.lesson)).size} |`,
    `| To do | ${count(taught, 'todo')} |`,
    `| Waiting for a decision | ${count(taught, 'decision')} |`,
    '',
    '### Items by kind',
    '',
    '| Kind | Player | To teach | Shipped | To do | Decision | Left out |',
    '|---|---|---|---|---|---|---|',
    ...kinds.map(kind => {
      const list = counted.filter(item => item.kind === kind);
      return `| ${kind} | ${playerOf[kind]} | ${list.length - count(list, 'excluded')} | ${count(list, 'shipped')} | ${count(list, 'todo')} | ${count(list, 'decision')} | ${count(list, 'excluded')} |`;
    }),
    '',
    '### Items by module',
    '',
    '| Module | To teach | Read code | Write code | Optional practice | Shipped | To do | Decision | Left out |',
    '|---|---|---|---|---|---|---|---|---|',
    ...topics.map((name, i) => {
      const topic = (i + 1) as Topic;
      const list = counted.filter(item => item.topic === topic);
      const sizes = lanes.map(lane => moduleItems(topic, lane).length);
      return `| ${topic}. ${name} | ${sizes.reduce((sum, size) => sum + size, 0)} | ${sizes.join(' | ')} | ${count(list, 'shipped')} | ${count(list, 'todo')} | ${count(list, 'decision')} | ${count(list, 'excluded')} |`;
    }),
    '',
    '### Modules, easy to hard',
    '',
    'Each module lists the questions that read code first, then the tasks that write it, then any optional puzzles with no code, each easy to hard. A question\'s parts stay together, at the difficulty of its hardest part. An item repeated in another source is listed once, and the items left out by an Owner decision are listed after the modules.',
  ];
  topics.forEach((name, i) => {
    const topic = (i + 1) as Topic;
    out.push('', `#### ${topic}. ${name}`);
    const parts = lanes.map(lane => [lane, moduleItems(topic, lane)] as const).filter(([, list]) => list.length);
    if (!parts.length) out.push('', 'No paper item needs only this topic: the module needs original lessons.');
    for (const [lane, list] of parts) out.push('', laneTitle[lane], '', ...moduleTable(list));
  });
  const left = counted.filter(item => item.review === 'excluded');
  if (left.length) {
    out.push('', '#### Left out by an Owner decision', '', '| Item | Module | Kind | Why |', '|---|---|---|---|',
      ...left.map(item => `| ${item.id} | ${item.topic} | ${item.kind} | ${cell(item.note!)} |`));
  }
  out.push('', '### Papers');
  for (const paper of papers) {
    const list = items.filter(item => item.paper === paper.id);
    const cover = [
      paper.cover.questions === null ? null : `${paper.cover.questions} questions`,
      paper.cover.points === null ? null : `${paper.cover.points} points`,
      paper.cover.minutes === null ? null : `${paper.cover.minutes} minutes`,
    ].filter(Boolean).join(', ') || 'none';
    out.push(
      '',
      `#### ${paper.id}`,
      '',
      `${paper.kind === 'theory' ? 'Theory' : 'Practical'}, ${paper.year}. File: ${paper.folder}/${paper.file}, pages ${paper.pages[0]}-${paper.pages[1]} of ${paper.filePages}${paper.photo ? ' (photographs)' : ''}. ` +
        `Printed on the cover: ${cover}. Questions: ${questionsOf(paper.id).length}; printed marks: ${marksOf(paper.id) || 'none'}.`,
      '',
      paper.note,
      '',
      '| Item | Pages | Marks | Kind | Answer | Module | Difficulty | Review |',
      '|---|---|---|---|---|---|---|---|',
      ...list.map(item => `| ${item.id}${item.label ? ` (${item.label})` : ''} | ${pages(item)} | ${marks(item)} | ${item.kind} | ${item.answer} | ${item.topic} | ${item.difficulty} | ${state(item)} |`),
    );
  }
  out.push('', '### Notes', '', '| Item | Review | Note |', '|---|---|---|',
    ...items.filter(item => item.note).map(item => `| ${item.id} | ${item.review} | ${cell(item.note!)} |`));
  const families = [...new Set(items.flatMap(item => (item.family ? [item.family] : [])))];
  out.push('', '### Families (one template, changed numbers or rules)', '', '| Family | Items |', '|---|---|',
    ...families.map(family => `| ${family} | ${items.filter(item => item.family === family).map(item => item.id).join(', ')} |`));
  out.push('', DOC_END);
  return out.join('\n');
}

/** The doc with its generated part replaced; the text around the markers is kept. */
export function updateCoverageDoc(doc: string): string {
  const start = doc.indexOf(DOC_START);
  const end = doc.indexOf(DOC_END);
  if (start < 0 || end < start) throw new Error('docs/posn-coverage.md: the coverage markers are missing');
  return doc.slice(0, start) + renderCoverageTables() + doc.slice(end + DOC_END.length);
}

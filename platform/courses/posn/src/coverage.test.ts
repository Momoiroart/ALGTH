// POSN P1 (2 Oct 2026): the coverage ledger (coverage.ts) checked against itself, the shipped lessons and the doc
// docs/posn-coverage.md. The counts come from two independent readings of every page (the papers are not in git).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { lessonSlugs } from './catalog.ts';
import { concepts, items, papers, playerOf, topics, type Answer, type Kind, type Topic } from './coverage.ts';
import {
  counted, DOC_END, DOC_START, lanes, marksOf, moduleItems, paperOf, questionDifficulty, questionsOf, renderCoverageTables, taught,
} from './coverage-doc.ts';
import { traceLessons } from './lessons.ts';

const byId = new Map(items.map(item => [item.id, item]));
const THAI = /[฀-๿]/;
const doc = readFileSync(new URL('../../../../docs/posn-coverage.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('papers', () => {
  it('14 PDF files and 114 pages hold 16 papers; the photographed 2566 file is three parts that do not overlap', () => {
    const files = new Map(papers.map(paper => [paper.file, paper.filePages]));
    expect(files.size).toBe(14);
    expect([...files.values()].reduce((sum, pages) => sum + pages, 0)).toBe(114);
    expect(papers).toHaveLength(16);
    expect(new Set(papers.map(paper => paper.id)).size).toBe(16);
    const bundle = papers.filter(paper => paper.file === '2566 posncom66.pdf');
    expect(bundle.map(paper => [paper.id, ...paper.pages])).toEqual([['midcamp2566', 2, 8], ['endcamp2566', 9, 15], ['practical2566', 16, 21]]);
    expect(bundle.every(paper => paper.photo)).toBe(true);
    for (const paper of papers) {
      expect(paper.pages[0]).toBeGreaterThanOrEqual(1);
      expect(paper.pages[1]).toBeLessThanOrEqual(paper.filePages);
      expect(paper.id).toMatch(/^(theory\d{4}m?|practical\d{4}|midcamp2566|endcamp2566)$/);
      expect(paper.note.length).toBeGreaterThan(0);
    }
  });
  it('each paper numbers its questions 1 … n, and n and the printed marks match its cover', () => {
    for (const paper of papers) {
      const numbers = questionsOf(paper.id);
      expect(numbers, paper.id).toEqual(numbers.map((_, i) => i + 1));
      if (paper.cover.questions !== null) expect(numbers.length, paper.id).toBe(paper.cover.questions);
      if (paper.cover.points === null) continue;
      // 2564: the cover counts the 50 printed marks as 25 (page 2 says so).
      if (paper.scaled) expect(paper.cover.points, paper.id).toBeLessThan(marksOf(paper.id));
      else expect(marksOf(paper.id), paper.id).toBe(paper.cover.points);
    }
  });
  it('pins the question count of every paper (72 in the 8 theory files, 17 in the 2566 theory parts, 32 practical)', () => {
    expect(Object.fromEntries(papers.map(paper => [paper.id, questionsOf(paper.id).length]))).toEqual({
      theory2560: 9, theory2561: 7, theory2562: 8, theory2563: 7, theory2564: 12, theory2565: 11, theory2566m: 8, theory2567m: 10,
      midcamp2566: 8, endcamp2566: 9, practical2560: 5, practical2561: 5, practical2562: 5, practical2563: 6, practical2564: 6, practical2566: 5,
    });
    expect(Object.fromEntries(papers.map(paper => [paper.id, marksOf(paper.id)]))).toEqual({
      theory2560: 31, theory2561: 30, theory2562: 30, theory2563: 42, theory2564: 50, theory2565: 30, theory2566m: 30, theory2567m: 20,
      midcamp2566: 30, endcamp2566: 30, practical2560: 40, practical2561: 0, practical2562: 0, practical2563: 0, practical2564: 50, practical2566: 0,
    });
  });
});

describe('items', () => {
  it('ids are unique and stable: paper-qN, or paper-qN-part for a separately answered sub-part, parts a, b, c in order', () => {
    expect(byId.size).toBe(items.length);
    for (const item of items) {
      expect(item.id).toBe(`${item.paper}-q${item.number}${item.part ? `-${item.part}` : ''}`);
      expect(papers.some(paper => paper.id === item.paper), item.id).toBe(true);
    }
    for (const paper of papers) for (const number of questionsOf(paper.id)) {
      const parts = items.filter(item => item.paper === paper.id && item.number === number).map(item => item.part);
      if (parts.length > 1) expect(parts, `${paper.id} Q${number}`).toEqual(parts.map((_, i) => 'abcdefgh'[i]));
      else expect(parts, `${paper.id} Q${number}`).toEqual([undefined]);
    }
  });
  it('pages lie inside the paper; a sub-part has its own mark or shares the one mark of its question', () => {
    for (const item of items) {
      const paper = paperOf(item);
      expect(item.pages.length, item.id).toBeGreaterThan(0);
      for (const page of item.pages) {
        expect(page, item.id).toBeGreaterThanOrEqual(paper.pages[0]);
        expect(page, item.id).toBeLessThanOrEqual(paper.pages[1]);
      }
      if (item.questionPoints !== undefined) {
        expect(item.part, item.id).toBeDefined();
        expect(item.points, item.id).toBeNull();
        const siblings = items.filter(other => other.paper === item.paper && other.number === item.number);
        expect(siblings.every(other => other.questionPoints === item.questionPoints), item.id).toBe(true);
      }
    }
  });
  it('an item sits in a module at least as high as each thing it needs; a puzzle needs no C and sits in module 9', () => {
    for (const item of items) {
      expect(item.needs.length, item.id).toBeGreaterThan(0);
      expect(new Set(item.needs).size, item.id).toBe(item.needs.length);
      for (const need of item.needs) expect(item.topic, `${item.id} needs ${need}`).toBeGreaterThanOrEqual(concepts[need]);
      if (item.kind === 'puzzle') {
        expect(item.topic, item.id).toBe(9);
        expect(item.needs.every(need => need === 'math-number-theory' || need === 'integer-division-modulo'), item.id).toBe(true);
      }
    }
  });
  it('the answer fits the kind, and every kind has a player', () => {
    const allowed: Record<Kind, readonly Answer[]> = {
      trace: ['output'], 'trace-answer': ['value', 'set', 'matrix'], 'find-missing': ['value', 'values'],
      'write-program': ['program'], 'program-answer': ['values'], puzzle: ['value', 'placement', 'choice'],
    };
    for (const item of items) expect(allowed[item.kind], item.id).toContain(item.answer);
    expect(Object.keys(playerOf).sort()).toEqual(Object.keys(allowed).sort());
    for (const paper of papers) {
      const kinds = new Set(items.filter(item => item.paper === paper.id).map(item => item.kind));
      if (paper.kind === 'practical') expect([...kinds].every(kind => kind === 'write-program' || kind === 'program-answer'), paper.id).toBe(true);
      else expect(kinds.has('write-program'), paper.id).toBe(false);
    }
  });
  it('summaries and notes are our own short English: at most 25 words, no Thai and no code from the paper', () => {
    for (const item of items) {
      expect(item.summary.split(/\s+/).length, item.id).toBeLessThanOrEqual(25);
      for (const text of [item.summary, item.note ?? '']) {
        expect(text, item.id).not.toMatch(THAI);
        expect(text, item.id).not.toMatch(/[{}]|printf\(|scanf\(|#include/);
      }
    }
  });
  it('a same item points at a counted item with the same kind, answer, module and difficulty', () => {
    for (const item of items) {
      expect(item.review === 'same', item.id).toBe(item.sameAs !== undefined);
      if (!item.sameAs) continue;
      const twin = byId.get(item.sameAs)!;
      expect(twin, item.id).toBeDefined();
      expect(twin.review, item.id).not.toBe('same');
      expect(twin.paper, item.id).not.toBe(item.paper);
      expect([twin.kind, twin.answer, twin.topic, twin.difficulty], item.id).toEqual([item.kind, item.answer, item.topic, item.difficulty]);
      // The 2566 mid-camp paper is the Thai original of theory2566m: the same question numbers and marks.
      if (item.paper === 'midcamp2566') {
        expect([twin.paper, twin.number, twin.part, twin.points, twin.questionPoints]).toEqual(['theory2566m', item.number, item.part, item.points, item.questionPoints]);
      }
    }
    expect(items.filter(item => item.paper === 'midcamp2566').every(item => item.review === 'same')).toBe(true);
  });
  it('a family has two or more items; a decision or a left-out item always says why, and only a shipped item names a lesson', () => {
    const families = new Map<string, number>();
    for (const item of items) if (item.family) families.set(item.family, (families.get(item.family) ?? 0) + 1);
    for (const [family, size] of families) expect(size, family).toBeGreaterThanOrEqual(2);
    for (const item of items) {
      if (item.review === 'decision' || item.review === 'excluded') expect(item.note, item.id).toBeTruthy();
      expect(item.review === 'shipped', item.id).toBe(item.lesson !== undefined);
    }
  });
});

// The ledger covers the POSN C camp papers. The fastxpson Python lessons (the Owner 12 Oct: their own section) come from
// the posn1-68/69 tests, catalogued in docs/proposals/FASTXPSON_INVENTORY.md, not here.
const cLessons = traceLessons.filter(lesson => !lesson.language);

describe('the shipped lessons', () => {
  it('every lesson in lessons.ts is one shipped item, or every part of one question, with the same paper, number, marks and page', () => {
    const shipped = items.filter(item => item.review === 'shipped');
    expect([...new Set(shipped.map(item => item.lesson))].sort()).toEqual(cLessons.map(lesson => lesson.id).sort());
    for (const lesson of cLessons) {
      const mine = shipped.filter(candidate => candidate.lesson === lesson.id);
      // A question with parts (2566m Q4: 4.1-4.3) is one lesson; its shipped items are all of its parts, in order.
      const question = items.filter(item => item.paper === mine[0].paper && item.number === mine[0].number);
      expect(mine.length === 1 ? 1 : question.length, lesson.id).toBe(mine.length);
      expect(lessonSlugs.has(lesson.id)).toBe(true);
      // A printed answer is a 'trace' item about the output; a sets answer (E16) is a 'trace-answer' item about sets,
      // one part per item; E17: the box's value is a 'find-missing' item about a value, and a printed sum a
      // 'trace-answer' item about a value; E19: a grid answer is a 'trace-answer' item about a value, one part per item
      // too. Parts share their question's marks.
      const answer = lesson.answer;
      // E20: a product answer is a 'trace-answer' item about a matrix; E21: a boxes answer a 'find-missing' item about values.
      const kind = !answer ? ['trace', 'output'] : answer.kind === 'sets' ? ['trace-answer', 'set'] : answer.kind === 'blank' ? ['find-missing', 'value']
        : answer.kind === 'boxes' ? ['find-missing', 'values'] : answer.kind === 'product' ? ['trace-answer', 'matrix'] : ['trace-answer', 'value'];
      for (const item of mine) expect([item.paper, item.number, item.points ?? item.questionPoints, item.kind, item.answer], lesson.id)
        .toEqual([lesson.paper.id, lesson.number, lesson.points, ...kind]);
      if (answer?.kind === 'sets' || answer?.kind === 'grid') expect(answer.parts.map(part => part.label), lesson.id).toEqual(mine.map(item => item.label ?? ''));
      const page = Number(/page (\d+)/.exec(lesson.citation.en)?.[1]);
      for (const item of mine) expect(item.pages, lesson.id).toContain(page);
      expect(lesson.citation.en.startsWith(paperOf(mine[0]).file), lesson.id).toBe(true);
    }
  });
  it('each lesson paper agrees with the ledger: question count, printed marks and time (0 = not printed)', () => {
    for (const paper of new Set(cLessons.map(lesson => lesson.paper))) {
      const ledger = papers.find(candidate => candidate.id === paper.id)!;
      expect([questionsOf(paper.id).length, marksOf(paper.id), ledger.cover.minutes ?? 0], paper.id).toEqual([paper.questions, paper.points, paper.minutes]);
    }
  });
});

describe('totals', () => {
  it('pins the counts the doc reports', () => {
    const review = (state: string) => counted.filter(item => item.review === state).length;
    expect(papers.reduce((sum, paper) => sum + questionsOf(paper.id).length, 0)).toBe(121);
    expect([items.length, items.length - counted.length, counted.length, taught.length]).toEqual([129, 13, 116, 107]);
    // P3.1 ships 2564 Q7 (stage 1), 2566 end-of-camp Q6 (stage 2a), then 2566m Q4's three parts and 2567m Q6 (2b), then
    // the box questions 2566m Q3, 2567m Q3 and 2567m Q4 (2c), then module 5's output traces 2564 Q3, 2564 Q4 and 2565 Q3
    // (3a, with 2561 Q5 and its misprints, E18), then the grid questions 2566m Q2 (two parts), 2567m Q5 (two) and 2567m
    // Q9 (3b, E19), then the matrix product 2566m Q1 (3c, E20) and the inner-loop box 2567m Q8 (3c), then the three boxes
    // of 2562 Q3 (3d, E21).
    expect([review('shipped'), review('todo'), review('decision'), review('excluded')]).toEqual([41, 66, 0, 9]);
    // Shipped items and shipped lessons are counted apart: a question with parts is one lesson (Relief's 22:29 P3).
    expect(new Set(counted.filter(item => item.review === 'shipped').map(item => item.lesson)).size).toBe(cLessons.length);
    const perTopic = topics.map((_, i) => taught.filter(item => item.topic === i + 1).length);
    expect(perTopic).toEqual([0, 3, 1, 26, 27, 35, 8, 0, 7]);
  });
  it('the Owner\'s decisions of 2 Oct: the traces with undefined output are left out, the puzzles are optional practice', () => {
    const left = counted.filter(item => item.review === 'excluded');
    expect(left.map(item => item.id).sort()).toEqual([
      'endcamp2566-q3', 'endcamp2566-q4', 'endcamp2566-q5', 'theory2560-q7', 'theory2561-q4', 'theory2562-q4', 'theory2563-q7', 'theory2565-q4', 'theory2567m-q2',
    ]);
    for (const item of left) expect([item.kind, item.note?.startsWith('Undefined behaviour')], item.id).toEqual(['trace', true]);
    for (const item of counted.filter(entry => entry.kind === 'puzzle')) {
      expect([item.review, item.note?.startsWith('Not C: optional exam practice in module 9 (Owner, 2 Oct).')], item.id).toEqual(['todo', true]);
    }
  });
});

describe('docs/posn-coverage.md', () => {
  it('its generated part is exactly what renderCoverageTables() makes from the ledger (pnpm --filter @algorithmics/posn coverage-doc)', () => {
    const start = doc.indexOf(DOC_START);
    const end = doc.indexOf(DOC_END);
    expect(start).toBeGreaterThan(0);
    expect(doc.slice(start, end + DOC_END.length)).toBe(renderCoverageTables());
  });
  it('the module lineup lists every item to teach exactly once: reading, writing, then the optional puzzles, each easy to hard, parts together', () => {
    const lineup = topics.flatMap((_, i) => lanes.flatMap(lane => moduleItems((i + 1) as Topic, lane)));
    expect(lineup.map(item => item.id).sort()).toEqual(taught.map(item => item.id).sort());
    for (const [i] of topics.entries()) for (const lane of lanes) {
      const list = moduleItems((i + 1) as Topic, lane);
      const levels = list.map(questionDifficulty);
      expect(levels).toEqual([...levels].sort((a, b) => a - b));
      for (const item of list.filter(entry => entry.part)) {
        const parts = list.filter(other => other.paper === item.paper && other.number === item.number);
        const at = list.indexOf(parts[0]);
        expect(list.slice(at, at + parts.length), item.id).toEqual(parts);
        expect(parts.map(part => part.part), item.id).toEqual([...parts.map(part => part.part)].sort());
      }
    }
    // 2566m Q4: 4.2 and 4.3 are easier than 4.1 on their own, but the three stay together, in order.
    expect(moduleItems(4, 'read').filter(item => item.paper === 'theory2566m' && item.number === 4).map(item => item.part)).toEqual(['a', 'b', 'c']);
    // The no-code puzzles are optional practice: never in the read or write lane, so none sits ahead of a graded question.
    for (const [i] of topics.entries()) {
      expect(moduleItems((i + 1) as Topic, 'practice').every(item => item.kind === 'puzzle')).toBe(true);
      expect([...moduleItems((i + 1) as Topic, 'read'), ...moduleItems((i + 1) as Topic, 'write')].some(item => item.kind === 'puzzle')).toBe(false);
    }
  });
});

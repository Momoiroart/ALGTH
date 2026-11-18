// A synthetic two-page PDF drawn here (coloured boxes, no text). No exam paper, no DB.
import { afterEach, describe, expect, it } from 'vitest';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBoxes, recutPictures } from './recut-restricted-media.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const roots = [];
afterEach(async () => { for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }); });
const tempRoot = async () => { const root = await mkdtemp(join(tmpdir(), 'recut-')); roots.push(root); return root; };
const MAKE = `import sys,pymupdf
d=pymupdf.open()
for i in range(2):
  p=d.new_page(width=595,height=842)
  p.draw_rect(pymupdf.Rect(100,100,300,200),color=(0,0,1),fill=(0.8,0.8,1))
d.save(sys.argv[1])`;
const paperIn = async root => { const file = join(root, 'paper.pdf'); execFileSync('python', ['-P', '-E', '-c', MAKE, file]); return file; };
const list = pictures => ({ schema: 1, scale: 3, pictures });

describe('box list', () => {
 it('takes ids, pages and boxes only', () => {
  expect(checkBoxes(list([{ id: 's6-q01', page: 1, box: [100, 100, 300, 200] }, { id: 's7-q04-c', page: 2, box: [0, 0, 50, 50] }])).pictures).toHaveLength(2);
  expect(checkBoxes({ schema: 1, pictures: [{ id: 's6-q01', page: 1, box: [0, 0, 20, 20] }] }).scale).toBe(3);
 });
 it('refuses words, a bad id, a repeat, a bad page or box, and a bad scale', () => {
  for (const [bad, message] of [
   [list([{ id: 's6-q01', page: 1, box: [0, 0, 20, 20], note: 'x' }]), 'only id, page and box'],
   [list([{ id: 'question one', page: 1, box: [0, 0, 20, 20] }]), 'id must look like'],
   [list([{ id: 's8-q01', page: 1, box: [0, 0, 20, 20] }]), 'id must look like'],
   [list([{ id: 's6-q01-f', page: 1, box: [0, 0, 20, 20] }]), 'id must look like'],
   [list([{ id: 's6-q01', page: 1, box: [0, 0, 20, 20] }, { id: 's6-q01', page: 2, box: [0, 0, 20, 20] }]), 'twice'],
   [list([{ id: 's6-q01', page: 0, box: [0, 0, 20, 20] }]), 'page must'],
   [list([{ id: 's6-q01', page: 1, box: [0, 0, 20] }]), 'four numbers'],
   [list([{ id: 's6-q01', page: 1, box: [20, 20, 22, 60] }]), 'at least 8 x 8'],
   [{ schema: 1, scale: 9, pictures: [{ id: 's6-q01', page: 1, box: [0, 0, 20, 20] }] }, 'Scale'],
   [{ schema: 2, pictures: [] }, 'schema 1'],
  ]) expect(() => checkBoxes(bad), JSON.stringify(bad)).toThrow(message);
 });
});

describe('recutPictures', () => {
 it('cuts each box at the scale into lossless WebP in a new folder outside the repository', async () => {
  const root = await tempRoot(); const paper = await paperIn(root); const outputRoot = join(root, 'cuts');
  const result = await recutPictures({ paper, boxes: list([{ id: 's6-q01', page: 1, box: [100, 100, 300, 200] }, { id: 's6-q02-a', page: 2, box: [100, 100, 150, 140] }]), outputRoot, repositoryRoot });
  expect(result.sizes).toEqual([{ id: 's6-q01', width: 600, height: 300 }, { id: 's6-q02-a', width: 150, height: 120 }]);
  expect((await readdir(outputRoot)).sort()).toEqual(['s6-q01.webp', 's6-q02-a.webp']);
  const bytes = await readFile(join(outputRoot, 's6-q01.webp'));
  expect(bytes.subarray(0, 4).toString()).toBe('RIFF'); expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
 }, 30000);
 it('refuses an output inside the repository or one that exists, a box off the page and a page past the paper', async () => {
  const root = await tempRoot(); const paper = await paperIn(root); const one = list([{ id: 's6-q01', page: 1, box: [100, 100, 300, 200] }]);
  await expect(recutPictures({ paper, boxes: one, outputRoot: join(repositoryRoot, 'recut-should-not-exist'), repositoryRoot })).rejects.toThrow('outside the repository');
  await writeFile(join(root, 'taken'), '');
  await expect(recutPictures({ paper, boxes: one, outputRoot: join(root, 'taken'), repositoryRoot })).rejects.toThrow();
  await expect(recutPictures({ paper, boxes: list([{ id: 's6-q01', page: 1, box: [500, 800, 700, 900] }]), outputRoot: join(root, 'off'), repositoryRoot })).rejects.toThrow();
  await expect(recutPictures({ paper, boxes: list([{ id: 's6-q01', page: 3, box: [0, 0, 20, 20] }]), outputRoot: join(root, 'past'), repositoryRoot })).rejects.toThrow();
 }, 30000);
});

// Offline only (Owner 18 Nov 23:12 "lesson pic need to be more clear too if some are not fully shown").
// Cuts each full-test picture again from the exam paper (opened read only) at a high scale, as lossless WebP, into a NEW
// private folder outside the checkout. The box list holds only ids, page numbers and box numbers: no exam text, no answer.
// Trial cuts go in the system temp folder and are deleted after; Relief does the final run into the private export.
import { mkdir, readFile, realpath } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const inside = (root, child) => { const rel = relative(root, child); return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel)); };
// Set 6 question 1 is s6-q01; a picture answer adds its letter (s6-q04-c).
const ID = /^s[67]-q\d{2}(-[a-e])?$/;
const num = value => typeof value === 'number' && Number.isFinite(value);

export function checkBoxes(list) {
 if (!list || list.schema !== 1 || !Array.isArray(list.pictures) || !list.pictures.length) throw Error('Box list must be schema 1 with pictures');
 const scale = list.scale ?? 3;
 if (!num(scale) || scale < 1 || scale > 6) throw Error('Scale must be 1-6');
 const seen = new Set();
 const pictures = list.pictures.map((each, i) => {
  const where = `picture ${i + 1}`;
  if (!each || typeof each !== 'object') throw Error(`${where}: not an object`);
  const extra = Object.keys(each).filter(key => !['id', 'page', 'box'].includes(key));
  if (extra.length) throw Error(`${where}: only id, page and box are allowed`);
  if (typeof each.id !== 'string' || !ID.test(each.id)) throw Error(`${where}: id must look like s6-q01 or s6-q01-a`);
  if (seen.has(each.id)) throw Error(`${where}: id ${each.id} twice`);
  seen.add(each.id);
  if (!Number.isInteger(each.page) || each.page < 1) throw Error(`${each.id}: page must be a whole number from 1`);
  const box = each.box;
  if (!Array.isArray(box) || box.length !== 4 || !box.every(num)) throw Error(`${each.id}: box must be four numbers`);
  const [x0, y0, x1, y1] = box;
  if (x0 < 0 || y0 < 0 || x1 - x0 < 8 || y1 - y0 < 8) throw Error(`${each.id}: box must be at least 8 x 8 points inside the page`);
  return { id: each.id, page: each.page, box };
 });
 return { scale, pictures };
}

// PyMuPDF renders each box (page points, top-left origin) at the scale; Pillow writes lossless WebP. -P -E keep Python from
// loading code beside the paper or from PYTHON* settings (-I would also drop the user site where pymupdf is installed).
// It prints only ids and pixel sizes.
const CUT = `import sys,json,io,pymupdf
from PIL import Image
job=json.loads(sys.stdin.read())
doc=pymupdf.open(job['paper'])
out=[]
for p in job['pictures']:
  if p['page']>doc.page_count: raise SystemExit(p['id']+': page '+str(p['page'])+' is past the paper')
  page=doc[p['page']-1]
  r=pymupdf.Rect(p['box'])
  if not page.rect.contains(r): raise SystemExit(p['id']+': box is outside its page')
  pix=page.get_pixmap(matrix=pymupdf.Matrix(job['scale'],job['scale']),clip=r,alpha=False)
  img=Image.open(io.BytesIO(pix.tobytes('png')))
  path=job['output']+'/'+p['id']+'.webp'
  img.save(path,'WEBP',lossless=True,method=6)
  out.append({'id':p['id'],'width':img.width,'height':img.height})
sys.stdout.write(json.dumps(out))`;

export async function recutPictures({ paper, boxes, outputRoot, repositoryRoot, python = 'python' }) {
 const repo = await realpath(repositoryRoot);
 const source = await realpath(paper);
 if (!source.toLowerCase().endsWith('.pdf')) throw Error('The paper must be a PDF');
 const requested = resolve(outputRoot);
 const output = join(await realpath(dirname(requested)), basename(requested));
 if (inside(repo, output) || inside(output, repo) || inside(output, source)) throw Error('Output must be a new folder outside the repository');
 const { scale, pictures } = checkBoxes(boxes);
 // Nonrecursive: the folder must not exist yet and its parent must.
 await mkdir(output);
 const job = JSON.stringify({ paper: source, output: output.replaceAll('\\', '/'), scale, pictures });
 const sizes = JSON.parse(execFileSync(python, ['-P', '-E', '-c', CUT], { input: job, maxBuffer: 4 * 1024 * 1024, stdio: ['pipe', 'pipe', 'pipe'] }).toString('utf8'));
 return { scale, sizes };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 const [paper, boxFile, outputRoot, ...extra] = process.argv.slice(2);
 if (!paper || !boxFile || !outputRoot || extra.length) throw Error('Usage: node recut-restricted-media.mjs PAPER.pdf BOXES.json NEW_OUTPUT_FOLDER');
 const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
 const boxes = JSON.parse(await readFile(boxFile, 'utf8'));
 const { scale, sizes } = await recutPictures({ paper, boxes, outputRoot, repositoryRoot });
 console.log(`Cut ${sizes.length} pictures at ${scale}x (lossless WebP):`);
 for (const { id, width, height } of sizes) console.log(`${id} ${width}x${height}`);
}

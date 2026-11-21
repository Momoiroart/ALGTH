// G2 review item 5 (Relief 07:56): every learner target in the lesson players is at least 48 px (design.md: 44 px staff,
// 48 px learners). This reads every stylesheet of the POSN/HKICO players and fails on any rule that styles a control
// (button, summary, input, select, textarea, link, or a class named like one) with a height or width under 48 px.
// The rendered sizes are measured in the browser by .impeccable/critique/G2/capture.cjs; this keeps the CSS from going back.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = fileURLToPath(new URL('.', import.meta.url));
const cssFiles = (dir: string): string[] => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? cssFiles(path) : name.endsWith('.css') ? [path] : [];
});

// The subject of a selector is its last compound; a control is an element or a class that is clicked or typed in.
const control = /(^|[\s>+~(,])(button|summary|input|select|textarea|label|a)(?=[.[:#\s>+~),]|$)|btn|-link\b|-pick\b|toggle|trigger|-stone\b|-tool\b|stage-line\b/;
// Classes the players put on a control in their markup (e.g. trace-run on a button), so a rule naming only the class counts.
const tsxFiles = (dir: string): string[] => readdirSync(dir).flatMap(name => {
  const path = join(dir, name);
  return statSync(path).isDirectory() ? tsxFiles(path) : /\.tsx$/.test(name) && !/\.test\./.test(name) ? [path] : [];
});
const controlClasses = new Set(tsxFiles(root).flatMap(file => [...readFileSync(file, 'utf8')
  .matchAll(/<(?:button|summary|label|select|input|textarea|a)\b[^>]*?className=\{?["'`]([^"'`$]+)/g)]
  .flatMap(([, names]) => names.split(/\s+/).filter(Boolean))));
const subject = (selector: string) => selector.trim().split(/\s*[\s>+~]\s*(?![^(]*\))/).pop() ?? '';
const isControl = (selector: string) => {
  const last = subject(selector);
  if (control.test(last)) return true;
  // Every child of a tool row is a control (".trace-answer-tools>*").
  if (/^\*/.test(last) && /-tools\s*>\s*\*\s*$/.test(selector.trim())) return true;
  return [...last.matchAll(/\.([\w-]+)/g)].some(([, name]) => controlClasses.has(name));
};
const small = /(?:^|;)\s*(min-height|min-width|height|width|block-size|inline-size)\s*:\s*([1-9]|[1-3]\d|4[0-7])px\b/g;

// Sizes that are not targets even though the rule names a control: a radio or checkbox drawn inside a label that is the
// 48 px target, and the visually hidden skip links (1 px until focused). Each one is named with its reason.
const notTargets = [
  /input\[type=(radio|checkbox)\]/, // the label around it is the target (measured with the label in capture.cjs)
  /trace-skip|kit-skip/,            // visually hidden until focused
  /-label\s*$/,                     // a visually hidden name inside a button that is itself the target
  /\.trace-check input/,            // the checkbox inside label.trace-check, whose label is the target
];

function findSmallTargets() {
  const found: string[] = [];
  for (const file of cssFiles(root)) {
    const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, selectors, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const targets = selectors.split(/,(?![^(]*\))/).filter(sel => !/::(before|after)|::-webkit|::placeholder/.test(sel) && isControl(sel) && !notTargets.some(re => re.test(sel)));
      if (!targets.length) continue;
      for (const [, prop, px] of body.matchAll(small)) found.push(`${relative(root, file)}: ${targets[0].trim().slice(0, 140)} { ${prop}: ${px}px }`);
    }
  }
  return found;
}

describe('G2 item 5: learner targets in the lesson players are at least 48 px', () => {
  it('no stylesheet gives a control a height or width under 48 px', () => {
    expect(findSmallTargets()).toEqual([]);
  });
  it('the trace game\'s slot buttons keep 48 px of width (min-width 0 let them shrink to 28 px at 1920 and wider)', () => {
    const css = readFileSync(join(root, 'trace.css'), 'utf8');
    expect(css).toMatch(/\.trace-player \.trace-game-slot\{[^}]*min-width:48px;[^}]*min-height:48px/);
  });
  it('both players set the shared target size to 48 px (the kit token is the 44 px staff size)', () => {
    // trace.css is loaded by both TracePlayground and PyStepsPlayer; rules that size controls with var(--target-size) use it.
    const css = readFileSync(join(root, 'trace.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    expect(css).toMatch(/(^|\})\s*\.trace-player\s*,\s*\.py-player\s*\{[^}]*--target-size:\s*48px/);
  });
});

// A4 (Relief 30 Oct 18:45 #2): from 1024 px a step lesson's top is one row, the lesson header (with the stepper) in the app
// bar; the brand and the account step aside while it is there, the language stays.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('A4: the lesson header in the app bar', () => {
  it('has a place in the top bar before the language and the account', () => {
    const app = read('../../PlatformApp.tsx');
    expect(app).toContain('<div className="topbar-page" ref={setTopbarSlot}/><div className="topbar-right">');
    expect(app).toMatch(/return <TopbarSlot\.Provider value=\{topbarSlot\}>[\s\S]*<\/TopbarSlot\.Provider>;/);
  });
  it('puts only a step lesson\'s header there, from 1024 px, with the stepper\'s place in it', () => {
    const page = read('../student/LessonPage.tsx');
    expect(page).toContain("{topbar && wide && saved.kind === 'trace' ? createPortal(header, topbar) : header}");
    expect(page.match(/<div className="lesson-steps" ref=\{setSteps\}\/>/g)).toHaveLength(2);
    // Relief 30 Oct 20:20 #1: only from 1024 px; under it the stepper stays in the player, so a phone never scrolls sideways.
    expect(page).toContain('topSlot={wide ? steps : null}/>');
    const map = read('../../../../../courses/posn/src/components/lesson-map.css');
    expect(map).toMatch(/@media \(min-width:1024px\)\{\r?\n\.lesson-steps \.py-map ol\{flex-wrap:nowrap;gap:4px\}/);
    expect(map).toContain('@media (max-width:1023px){.py-map li:has(.py-map-dots){flex:1 1 auto}}');
    expect(read('../student/student.css')).toContain('@media (min-width:1024px){.lesson-steps{flex:none;min-width:0}}');
  });
  it('hides the brand and the account while a page header is in the bar, and shows an empty place as nothing', () => {
    const css = read('../student/student.css');
    expect(css).toContain('.topbar-page:empty,.lesson-steps:empty{display:none}');
    expect(css).toContain('.app-topbar:has(>.topbar-page:not(:empty))>.brand,.app-topbar:has(>.topbar-page:not(:empty)) .account-controls{display:none}');
    // (0,3,0) over the v2 sticky header (html[data-look=v2] .lesson-header-v2, 0,2,1): in the bar it is in the row.
    expect(css).toMatch(/\.app-topbar>\.topbar-page>\.lesson-header\{position:static;flex-wrap:nowrap;/);
  });
});

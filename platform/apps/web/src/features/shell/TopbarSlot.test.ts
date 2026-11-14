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
    // One steps place, used by each of the three headers (the kit top bar, v2 and the classic one).
    expect(page.match(/<div className="lesson-steps" ref=\{setSteps\}\/>/g)).toHaveLength(1);
    expect(page.match(/steps=\{stepsSlot\}|\{stepsSlot\}/g)).toHaveLength(3);
    expect(page).toContain('topSlot={steps}/>');
  });
  it('hides the brand and the account while a page header is in the bar, and shows an empty place as nothing', () => {
    const css = read('../student/student.css');
    expect(css).toContain('.topbar-page:empty,.lesson-steps:empty{display:none}');
    expect(css).toContain('.app-topbar:has(>.topbar-page:not(:empty))>.brand,.app-topbar:has(>.topbar-page:not(:empty)) .account-controls{display:none}');
    // (0,3,0) over the v2 sticky header (html[data-look=v2] .lesson-header-v2, 0,2,1): in the bar it is in the row.
    expect(css).toMatch(/\.app-topbar>\.topbar-page>\.lesson-header\{position:static;flex-wrap:nowrap;/);
  });
  it('keeps a learner\'s app bar at 48 px targets and 16 px text on a phone (Relief 14 Nov P1 #3, #4)', () => {
    const css = read('../student/student.css');
    // Over the shell's phone rule (.account-signout{...min-width:44px}): Sign out was 46 wide at 375.
    expect(css).toContain('.app-frame[data-learner-sound] .app-topbar .account-signout{min-width:48px;');
    // (0,5,1) over the workspace frame's 14 px brand name (.app-frame.workspace .app-topbar .brand b, 0,4,1).
    expect(css).toContain('.app-frame.workspace[data-learner-sound] .app-topbar .brand b{font-size:16px}');
    expect(read('./platform-shell.css')).toContain('.app-frame.workspace .app-topbar .brand b{font-size:14px}');
  });
});

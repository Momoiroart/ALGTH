// A4 (Relief 30 Oct 18:45 #2): from 1024 px a step lesson's top is one row, the lesson header (with the stepper) in the app
// bar; the brand and the account step aside while it is there, the language stays.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('A4: the lesson header in the app bar', () => {
  it('has a place in the top bar before the language and the account', () => {
    const app = read('../../PlatformApp.tsx');
    // The /learn harbour masthead (HARBOR-10558) puts its own navigation between the page header and the tools.
    expect(app).toMatch(/<div className="topbar-page" ref=\{setTopbarSlot\}\/>(\{harborMasthead && <HarborNavigation [^}]*\}[^}]*\}>\{navLinks\}<\/HarborNavigation>\})?<div className="topbar-right">/);
    expect(app).toMatch(/return <TopbarSlot\.Provider value=\{topbarSlot\}>[\s\S]*<\/TopbarSlot\.Provider>;/);
  });
  it('keeps one stepper slot for the slim players and the existing trace header', () => {
    const page = read('../student/LessonPage.tsx');
    expect(page).toContain("const slim = saved.kind === 'grid' || saved.kind === 'mars' || fullTest;");
    expect(page).toContain("{topbar && (slim || saved.kind === 'trace') ? createPortal(header, topbar) : header}");
    // One steps place, used by each of the slim, kit, v2 and classic headers.
    expect(page.match(/<div className="lesson-steps" ref=\{setSteps\}\/>/g)).toHaveLength(1);
    expect(page.match(/steps=\{stepsSlot\}|\{stepsSlot\}/g)).toHaveLength(4);
    expect(page).toContain('topSlot={steps}/>');
  });
  it('puts the HKICO kit bar there at every width; on a phone it is the only bar and the language moves into More (Relief 14 Nov P1 #8)', () => {
    const page = read('../student/LessonPage.tsx');
    // All trace lessons and the Coding Knight grid lessons get the kit bar (48 px targets).
    expect(page).toContain("const kitBar = saved.kind === 'trace' || saved.kind === 'grid';");
    expect(page).toContain('const more = <LessonMore language={kitBar}/>;');
    const opening = read('../student/LessonOpening.tsx');
    expect(opening).toContain('{language && languagePicker && <div className="lesson-more-language">{languagePicker}</div>}');
    // The wait before the lesson (P1·B) holds the same single bar at every width, More and all (P1 re-gate #5).
    expect(opening).toContain('{topbar ? createPortal(header, topbar) : header}');
    expect(opening).toContain('end={<LessonMore language/>}');
    const app = read('../../PlatformApp.tsx');
    expect(app).toContain('<LanguagePicker.Provider value={languagePicker}>');
    expect(app).toContain('<TourHelp/>{languagePicker}<AccountControls/>');
    const css = read('../student/student.css');
    expect(css).toContain('.kit-topbar .lesson-more-language{display:none}');
    expect(css).toMatch(/@media\(max-width:767px\)\{\n\.app-topbar:has\(>\.topbar-page>\.kit-topbar\)\{padding-inline:0\}\n\.app-topbar:has\(>\.topbar-page>\.kit-topbar\)>\.topbar-right\{display:none\}\n\.kit-topbar \.lesson-more-language\{display:block;/);
    expect(css).toContain('.kit-topbar .lesson-more-language select{min-height:48px;');
    // The dev footer and main's foot padding leave a kit lesson: the dock is its foot (P1 #8 foot gap).
    expect(css).toContain('.app-frame:has(.kit-workspace) .app-footer{display:none}');
  });
  it('reserves the same loading frame for only the two new supplied-paper UUID routes', () => {
    const opening = read('../student/LessonOpening.tsx');
    const expression = opening.match(/export const HKICO_LESSON = (\/[^\n]+\/);/)?.[1];
    expect(expression).toBeDefined();
    const match = new RegExp(expression!.slice(1, -1));
    for (const id of ['f1800000-0000-4000-8000-000000000006', 'f1800000-0000-4000-8000-000000000007', 'hkico-sc1-l1', 'f160-existing', 'f150-existing']) expect(match.test(id), id).toBe(true);
    for (const id of ['f1800000-0000-4000-8000-000000000008', 'f1800000-0000-4000-8000-000000000006-extra', 'posn-py1-l1', 'luau-intro']) expect(match.test(id), id).toBe(false);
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

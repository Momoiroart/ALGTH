import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { trayFocusTarget } from './trayFocus';

describe('side-quest tray focus (Relief 13 Nov 09:44)', () => {
  it('opening moves focus into the tray, to its close button', () => {
    expect(trayFocusTarget(true, false)).toBe('close');
  });
  it('closing, any way, gives focus back to the Side quests button', () => {
    expect(trayFocusTarget(false, true)).toBe('toggle');
  });
  it('the first render and a re-render without a change leave focus alone', () => {
    expect(trayFocusTarget(false, false)).toBeNull();
    expect(trayFocusTarget(true, true)).toBeNull();
  });
  it('the lobby wires it: the close button and the toggle carry the refs the effect focuses', () => {
    const src = readFileSync(new URL('./StudentLobby.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain("const target = trayFocusTarget(trayOpen, trayWasOpen.current);");
    expect(src).toContain("if (target === 'close') closeBtnRef.current?.focus();");
    expect(src).toContain("else if (target === 'toggle') toggleBtnRef.current?.focus();");
    expect(src).toMatch(/<button\n\s*ref=\{closeBtnRef\}\n\s*type="button"\n\s*className="side-quest-close-btn"/);
    expect(src).toMatch(/ref=\{toggleBtnRef\}\n\s*type="button"\n\s*className="side-quest-toggle"/);
  });
});

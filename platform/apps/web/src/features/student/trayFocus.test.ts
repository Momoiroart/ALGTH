import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { inertOutside, trayFocusTarget, type InertNode } from './trayFocus';

// A small fake page: body > root > [skip, frame > [nav, main > lobby > [scrim, tray, toggle]]], footer already inert.
type Fake = InertNode & { attrs: Set<string>; name: string; children: Fake[] };
const node = (name: string, kids: Fake[] = [], tagName = 'DIV'): Fake => {
  const self: Fake = {
    name, tagName, parentElement: null, children: kids, attrs: new Set(),
    hasAttribute: attr => self.attrs.has(attr), setAttribute: attr => void self.attrs.add(attr), removeAttribute: attr => void self.attrs.delete(attr),
  };
  for (const kid of kids) kid.parentElement = self;
  return self;
};
const page = () => {
  const tray = node('tray', [node('close')]), scrim = node('scrim'), toggle = node('toggle'), footer = node('footer');
  scrim.attrs.add('data-tray-backdrop'); footer.attrs.add('inert');
  const lobby = node('lobby', [scrim, tray, toggle]), main = node('main', [lobby]), nav = node('nav'), frame = node('frame', [nav, main]);
  const skip = node('skip'), root = node('root', [skip, frame]), body = node('body', [root, footer], 'BODY'), html = node('html', [node('head'), body], 'HTML');
  return { html, tray, scrim, toggle, footer, nav, skip, all: [html, body, root, skip, frame, nav, main, lobby, scrim, tray, toggle, footer] };
};
const inert = (all: Fake[]) => all.filter(each => each.attrs.has('inert')).map(each => each.name).sort();

describe('side-quest tray is modal while open (Relief 13 Nov 10:37, WCAG 2.4.11)', () => {
  it('everything outside the tray up to <body> goes inert, but not the backdrop, the tray, its parents or <head>', () => {
    const { tray, all } = page();
    inertOutside(tray, each => each.hasAttribute('data-tray-backdrop'));
    expect(inert(all)).toEqual(['footer', 'nav', 'skip', 'toggle']);
  });
  it('closing frees only what it made inert; a part that was inert before stays inert', () => {
    const { tray, all } = page();
    const free = inertOutside(tray, each => each.hasAttribute('data-tray-backdrop'));
    free();
    expect(inert(all)).toEqual(['footer']);
  });
  it('the lobby wires it: a dialog with aria-modal, the backdrop spared, the page freed by the effect cleanup', () => {
    const src = readFileSync(new URL('./StudentLobby.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
    expect(src).toContain("const free = trayOpen && trayRef.current ? inertOutside(trayRef.current, node => node.hasAttribute('data-tray-backdrop')) : undefined;");
    expect(src).toContain('return free;\n  }, [trayOpen]);');
    expect(src).toContain('<div className="side-quest-scrim" data-tray-backdrop onClick={closeTray} aria-hidden="true" />');
    expect(src).toMatch(/className="side-quest-tray"\n\s*role="dialog"\n\s*aria-modal="true"\n\s*aria-label=\{t\.sideQuests\}/);
    expect(src).toContain('aria-label={t.friendsGrownTitle(grownCount, 5)}');
  });
});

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

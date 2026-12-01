import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { GridBoard, MoveDock, ProgramControls, ProgramStrip, TaskTrail } from './grid';

const css = readFileSync(new URL('./grid.css', import.meta.url), 'utf8');
const art = { lantern: 'l.webp', flag: 'f.webp', rock: 'r.webp' };

describe('grid kit', () => {
  it('keeps a queued action icon decorative beside its localized label', () => {
    const html = renderToStaticMarkup(createElement(ProgramStrip, {
      steps: [{ id: 'sword-0', key: 'sword', label: 'ดาบ', icon: createElement('svg', { 'data-action-icon': 'sword' }) }],
      label: 'โปรแกรม', playLabel: 'เล่น', clearLabel: 'ล้าง', onPlay: vi.fn(), onClear: vi.fn(), onRemove: vi.fn(),
    }));
    expect(html).toContain('data-action-icon="sword"');
    expect(html).toContain('class="kit-program-action-icon" aria-hidden="true"');
    expect(html).toContain('<span>ดาบ</span>');
  });
  it('GridBoard draws every tile, the lit lantern, and one reading for a screen reader', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'sand' }, { kind: 'lantern', lit: true }], [{ kind: 'rock' }, { kind: 'flag' }]],
      at: { x: 1, y: 0 }, knight: createElement('i', null, 'P'), art, label: 'Camp', reading: 'Pong is on row 1, column 2.',
    }));
    expect(html).toContain('role="img" aria-label="Camp. Pong is on row 1, column 2."');
    expect(html.match(/class="kit-grid-tile"/g)).toHaveLength(4);
    expect(html).toContain('data-kind="lantern" data-lit=""');
    expect(html).toContain('--x:1;--y:0');
  });
  it('MoveDock names each of its five buttons', () => {
    const keys = Object.fromEntries(['left', 'right', 'up', 'down', 'light'].map((k) => [k, { name: `go ${k}`, icon: 'i' }]));
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn() }));
    for (const k of ['left', 'right', 'up', 'down', 'light']) expect(html).toContain(`aria-label="go ${k}"`);
  });
  it('renders Push and Sword as clearly labelled, accessible action controls', () => {
    const keys = { right: { name: 'Right', icon: '→' }, push: { name: 'Push crate', icon: 'P' }, sword: { name: 'Sword', icon: '⚔' } };
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn(), show: ['right', 'push', 'sword'] }));
    expect(html).toContain('aria-label="Push crate"');
    expect(html).toContain('aria-label="Sword"');
    expect(html).toContain('<span class="kit-move-action-word">Push crate</span>');
    expect(html).toContain('<span class="kit-move-action-word">Sword</span>');
    expect(css).toContain('.kit-move-action-word { min-width:0; font-size:16px; font-weight:800; line-height:1.25; white-space:nowrap; text-align:center; }');
    expect(css).toContain('@media (max-width:420px) { .kit-move-dock { flex-wrap:wrap; } .kit-move-key[data-key=push], .kit-move-key[data-key=sword] { flex:1 0 100%; max-width:none; height:48px; } }');
  });
  it('MoveDock does not render Push when the stage omits it from the key set', () => {
    const keys = { right: { name: 'Right', icon: '→' }, push: { name: 'Push', icon: 'P' } };
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn(), show: ['right'] }));
    expect(html).toContain('data-key="right"');
    expect(html).not.toContain('data-key="push"');
  });
  it('MoveDock shows only the buttons a stage gives', () => {
    const keys = Object.fromEntries(['left', 'right', 'up', 'down', 'light'].map((k) => [k, { name: `go ${k}`, icon: 'i' }]));
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn(), show: ['right'] }));
    expect(html.match(/class="kit-move-key"/g)).toHaveLength(1);
  });
  it('distinguishes intact guardian depth from low rubble shape with token-driven states', () => {
    expect(css).toMatch(/\[data-kind=guardian\]\[data-guardian-state=intact\][^{]*\{[^}]*0 4px 0 var\(--map-stone-dark\)/);
    expect(css).toMatch(/\[data-kind=guardian\]\[data-guardian-state=intact\][^{]*\{[^}]*inset 0 0 0 3px var\(--map-stone-dark\)/);
    expect(css).toMatch(/\[data-kind=rubble\]\[data-guardian-state=rubble\][^{]*\{[^}]*outline:1px dotted var\(--map-stone-dark\)/);
    expect(css).toMatch(/\[data-kind=rubble\]\[data-guardian-state=rubble\] \.kit-rubble-art \{[^}]*height:64%/);
    const guardianRules = css.slice(css.indexOf('.kit-grid-tile[data-kind=guardian][data-guardian-state=intact]'));
    expect(guardianRules.slice(0, guardianRules.indexOf('@media (prefers-reduced-motion:reduce)'))).not.toMatch(/#(?:[0-9a-fA-F]{3}){1,2}\b/);
  });
  it('uses 620ms crab scuttle and tile-level bed spring FX', () => {
    expect(css).toMatch(/kit-grid-scuttle 620ms/);
    expect(css).toContain('kit-bed-spring');
    expect(css).toContain('data-growth=sprout');
  });
  it('anchors an action effect to the specified grid tile', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'sand' }, { kind: 'bed', bedKind: 'palm', planted: true }]],
      at: { x: 0, y: 0 }, knight: 'K', art: { ...art, seed: 's.webp' }, label: 'Oasis', reading: 'r',
      effect: { kind: 'seed', at: { x: 1, y: 0 }, beat: 2 },
    }));
    expect(html).toContain('class="kit-grid-effect" data-effect="seed" data-effect-x="1" data-effect-y="0"');
  });
  it('renders a full spanning stone-plank bridge only on a freshly filled gap', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, { cells: [[{ kind: 'sand', fresh: true }, { kind: 'sand' }]], at: { x: 0, y: 0 }, knight: 'P', art, label: 'b', reading: 'r' }));
    expect(html).toContain('data-fresh=""');
    expect(html).toContain('class="kit-grid-bridge-mark"');
    expect(html).toContain('class="kit-grid-bridge-support"');
    expect(html.match(/class="kit-grid-bridge-plank"/g)).toHaveLength(3);
    expect(html.match(/class="kit-grid-bridge-support"/g)).toHaveLength(2);
    expect(html.match(/class="kit-grid-bridge-mark"/g)).toHaveLength(1);
    expect(html.match(/kit-grid-bridge-mark/g)).toHaveLength(1);
    expect(css).toContain('left:4%; right:4%; bottom:8%; height:30%');
    expect(css).toContain('.kit-grid-bridge-support { flex:0 0 12%;');
    expect(css).toContain('var(--map-stone-dark)');
  });
  it('styles the trail overflow cue without blocking scroll interaction', () => {
    expect(css).toContain('.kit-trail[data-overflow]::after');
    expect(css).toMatch(/\.kit-trail-overflow-hint \{[^}]*pointer-events:none/);
  });
  it('TaskTrail rings the current stop, shows stars on done stops and locks stops ahead', () => {
    const html = renderToStaticMarkup(createElement(TaskTrail, {
      label: 'Tasks', onPick: vi.fn(), stateName: (s: { state: string }) => s.state,
      stops: [{ id: 'a', label: '1', state: 'done', stars: 2 }, { id: 'b', label: '2', state: 'now' }, { id: 'c', label: '3', state: 'ahead' }],
    }));
    expect(html).toContain('★★☆');
    expect(html).toContain('aria-current="step"');
    expect(html).toMatch(/disabled=""[^>]*aria-label="3, ahead"|aria-label="3, ahead"[^>]*disabled=""/);
  });
  it('MoveDock supports plant action button alongside directional arrows', () => {
    const keys = Object.fromEntries(['left', 'right', 'up', 'down', 'light', 'plant'].map((k) => [k, { name: `action ${k}`, icon: 'i' }]));
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn(), show: ['right', 'plant'] }));
    expect(html).toContain('data-key="plant"');
    expect(html).toContain('aria-label="action plant"');
  });
  it('GridBoard renders the intermediate growing sprout state', () => {
    const fullArt = { ...art, seed: 'seed.webp', palm: 'palm.webp' };
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'bed', bedKind: 'palm', planted: true, growth: 'sprout' }]],
      at: { x: 0, y: 0 }, knight: 'K', art: fullArt, label: 'Oasis', reading: 'r',
    }));
    expect(html).toContain('data-growth="sprout"');
    expect(html).toContain('class="kit-bed-sprout" src="seed.webp"');
    expect(html).toContain('class="kit-grid-growth-overlay" data-growing="" aria-hidden="true"');
    expect(html).toContain('src="palm.webp"');
  });
  it('GridBoard draws seed beds with unplanted and planted states', () => {
    const fullArt = { ...art, palm: 'p.webp', flower: 'fl.webp', well: 'w.webp', seed: 's.webp' };
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [
        [{ kind: 'bed', bedKind: 'palm', planted: false }, { kind: 'bed', bedKind: 'palm', planted: true }],
        [{ kind: 'bed', bedKind: 'flower', planted: true }, { kind: 'bed', bedKind: 'well', planted: true }],
      ],
      at: { x: 0, y: 0 }, knight: 'K', art: fullArt, label: 'Oasis', reading: '0 of 4 planted',
    }));
    expect(html).toContain('data-kind="bed" data-bed="palm"');
    expect(html).toContain('data-kind="bed" data-bed="palm" data-planted=""');
    expect(html).toContain('data-bed="flower" data-planted=""');
    expect(html).toContain('data-bed="well" data-planted=""');
  });
  it('MoveDock shows the torch button with its word', () => {
    const keys = Object.fromEntries(['left', 'right', 'torch'].map((k) => [k, { name: `do ${k}`, icon: 'i' }]));
    const html = renderToStaticMarkup(createElement(MoveDock, { keys: keys as never, onTap: vi.fn(), show: ['right', 'torch'] }));
    expect(html).toContain('data-key="torch"');
    expect(html).toContain('<span class="kit-move-action-word">do torch</span>');
  });
  it('GridBoard exposes intact guardian versus friendly rubble as distinct visual states', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'guardian', guardianState: 'intact' }, { kind: 'rubble', guardianState: 'rubble' }]], at: { x: 0, y: 0 }, knight: 'K',
      art: { ...art, rock: 'stone.webp' }, label: 'Guardians', reading: 'r',
    }));
    expect(html).toContain('data-kind="guardian" data-guardian-state="intact"');
    expect(html).toContain('data-kind="rubble" data-guardian-state="rubble"');
    expect(html).toContain('class="kit-guardian-art"');
    expect(html).toContain('class="kit-rubble-art"');
    expect(html).toContain('class="kit-guardian-stone"');
    expect(html).toContain('class="kit-guardian-face"');
    expect(html).toContain('class="kit-rubble-stone"');
    expect(html).not.toContain('src="stone.webp"');
  });
  it('GridBoard renders a Level 4 crate with its authored prop image', () => {
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'crate' }]], at: { x: 0, y: 0 }, knight: 'K',
      art: { ...art, crate: 'crate.webp' }, label: 'Plan', reading: 'r',
    }));
    expect(html).toContain('data-kind="crate"');
    expect(html).toContain('src="crate.webp"');
  });
  it('GridBoard draws a crab (scared or not) and a dark pit', () => {
    const fullArt = { ...art, crab: 'c.webp', pit: 'o.webp' };
    const html = renderToStaticMarkup(createElement(GridBoard, {
      cells: [[{ kind: 'crab' }, { kind: 'crab', scared: true }, { kind: 'pit' }]],
      at: { x: 0, y: 0 }, knight: 'K', art: fullArt, label: 'Cave', reading: 'r',
    }));
    expect(html).toContain('data-kind="crab"');
    expect(html).toContain('data-kind="crab" data-scared=""');
    expect(html).toContain('data-kind="pit"');
    expect(html).toContain('src="c.webp"');
    expect(html).toContain('src="o.webp"');
  });
  it('renders queued steps and Play/Clear controls from the program-strip kit', () => {
    const html = renderToStaticMarkup(createElement(ProgramStrip, {
      steps: [{ id: '1', label: '→', key: 'right' }, { id: '2', label: 'Push crate', key: 'push' }, { id: '3', label: '→', key: 'right' }],
      active: 1, playing: true, label: 'Program', playLabel: 'Play', clearLabel: 'Clear',
      onPlay: vi.fn(), onClear: vi.fn(), onRemove: vi.fn(),
    }));
    expect(html).toContain('class="kit-program-strip"');
    expect(html).toContain('data-step="active"');
    expect(html).toContain('Play');
    expect(html).toContain('Clear');
  });
  it('fix pass 14 (r15 item 2): Play / Clear can leave the strip for the bottom dock (ProgramControls)', () => {
    const strip = renderToStaticMarkup(createElement(ProgramStrip, {
      steps: [{ id: '1', label: '→', key: 'right' }], controls: false, label: 'Program', playLabel: 'Play', clearLabel: 'Clear',
      onPlay: vi.fn(), onClear: vi.fn(), onRemove: vi.fn(),
    }));
    expect(strip).not.toContain('kit-program-play');
    const dock = renderToStaticMarkup(createElement(ProgramControls, { count: 1, playing: false, playLabel: 'Play', clearLabel: 'Clear', onPlay: vi.fn(), onClear: vi.fn() }));
    expect(dock).toContain('class="kit-program-controls"');
    expect(dock).toContain('class="kit-program-play"');
    expect(dock).toContain('class="kit-program-clear"');
  });
  it('fix pass 14 (r15 item 7): trail arrows are 48 px and the trail states use tokens, not raw hex or radii', () => {
    expect(css).toMatch(/\.kit-trail-nav \{[^}]*width: 48px; height: 48px/);
    const lines = css.split('\n');
    expect(lines.filter(line => /#[0-9a-f]{3,8}\b/i.test(line))).toEqual([]);
    expect(lines.filter(line => /border-radius:\s*\d+px/.test(line))).toEqual([]);
  });
  it('keeps learners\' 48 px targets and a calm branch', () => {
    expect(css).toMatch(/\.kit-move-key \{[^}]*min-width:48px; max-width:60px; height:56px/);
    expect(css).toMatch(/\.kit-trail-stop \{[^}]*width:48px; height:48px/);
    expect(css).toContain('kit-bed-spring');
    expect(css).toMatch(/kit-grid-effect\[data-effect=seed\]/);
    expect(css).toMatch(/kit-grid-scuttle 620ms/);
    expect(css).toMatch(/prefers-reduced-motion: reduce/);
    expect(css).toMatch(/:root\[data-motion=calm\] \.kit-grid-knight/);
  });
});

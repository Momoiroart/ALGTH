// @vitest-environment jsdom
// apps vitest include only takes .test.ts, so this DOM test uses createElement instead of JSX.
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Stage25D } from './Stage25D';
import { RoadTourCard } from './RoadTourCard';

let host: HTMLDivElement;
let root: Root | undefined;
const mount = (element: ReturnType<typeof createElement>) => { act(() => { root = createRoot(host); root.render(element); }); };
const query = (selector: string) => host.querySelector(selector);
const click = (element: Element | null) => act(() => { element?.dispatchEvent(new MouseEvent('click', { bubbles: true })); });

beforeEach(() => { host = document.createElement('div'); document.body.append(host); localStorage.clear(); });
afterEach(() => { act(() => root?.unmount()); host.remove(); root = undefined; });

describe('Stage25D', () => {
  it('stacks painted layers by depth and keeps particles inside the Stage pane only', () => {
    mount(createElement(Stage25D, { particles: 'lanterns', layers: [{ src: 'far.webp', depth: 0 }, { src: 'near.webp', depth: 3 }] }));
    expect(query('[data-testid=stage25d]')).not.toBeNull();
    expect(host.querySelectorAll('.stage25d-layer').length).toBe(2);
    expect(query('.stage25d-depth-3')).not.toBeNull();
    expect(host.querySelectorAll('.stage25d-particle').length).toBe(7);
    expect(query('.stage25d-particles')!.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders no particles when asked for none and never loads WebGL', () => {
    mount(createElement(Stage25D, { particles: 'none', children: createElement('p', null, 'question') }));
    expect(host.querySelectorAll('.stage25d-particle').length).toBe(0);
    expect(query('canvas')).toBeNull();
    expect(query('.stage25d-content')!.textContent).toBe('question');
  });

  it('keeps the gate title localised and the wrapper free of exam content', () => {
    mount(createElement(Stage25D, { title: 'หอโคมไฟ', locale: 'th' }));
    expect(query('.stage25d-title')!.textContent).toBe('หอโคมไฟ');
    expect(query('[data-testid=stage25d]')!.getAttribute('data-locale')).toBe('th');
  });
});

describe('RoadTourCard (E4 first-time tutorials)', () => {
  it('plays a module once per learner, then stays closed', () => {
    mount(createElement(RoadTourCard, { module: 'playground', locale: 'en', learnerId: 'learner-1' }));
    expect(query('[data-testid=road-tour-playground]')).not.toBeNull();
    click(query('.road-tour-next'));
    expect(query('[data-testid=road-tour-playground]')).toBeNull();
    expect(localStorage.getItem('algth.tour.v1:learner-1:hkico-road-playground')).toBe('1');
    mount(createElement(RoadTourCard, { module: 'playground', locale: 'en', learnerId: 'learner-1' }));
    expect(query('[data-testid=road-tour-playground]')).toBeNull();
  });

  it('skips without swallowing the other modules bits', () => {
    mount(createElement(RoadTourCard, { module: 'paused-set', locale: 'th', learnerId: 'learner-2' }));
    expect(query('[data-testid=road-tour-paused-set]')!.getAttribute('data-target')).toBe('[data-tour="paused-save"]');
    click(query('.road-tour-skip'));
    expect(localStorage.getItem('algth.tour.v1:learner-2:hkico-road-paused')).toBe('1');
    expect(localStorage.getItem('algth.tour.v1:learner-2:hkico-road-sample')).toBeNull();
  });
});

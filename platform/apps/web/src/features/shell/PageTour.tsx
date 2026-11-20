import { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { LESSON_TOUR, PAGE_TOUR, tourMemory, tourPlacement, tourPageKind, type TourRect, type TourStep } from './pageTourModel';
import { pageTourCopy } from './pageTourCopy';
import './page-tour.css';

const memory = tourMemory((() => { try { return globalThis.localStorage ?? null; } catch { return null; } })());
const TourContext = createContext({ enabled: false, open: false, lesson: false, start: () => {} });
export function TourHelp({ lesson = false }: { lesson?: boolean }) {
  const tour = useContext(TourContext), auth = useAuth(), t = pageTourCopy[auth.locale];
  if (!tour.enabled || lesson !== tour.lesson) return null;
  // Inside a closed-able menu (the lesson's … menu on a phone) the menu shuts first, so it never sits over step 1's target
  // (Relief 20 Nov 02:24, item 5).
  const start = (event?: { currentTarget?: Element | null }) => { const menu = event?.currentTarget?.closest?.('details'); if (menu) (menu as HTMLDetailsElement).open = false; tour.start(); };
  return <button type="button" className="page-tour-help" aria-label={t.help} title={t.help} aria-expanded={tour.open} onClick={start} data-cue="select"><span aria-hidden="true">?</span></button>;
}
type Selected = { steps: TourStep[]; index: number; scope: string; route: string; user: string; origin: HTMLElement | null; auto: boolean };
export function visibleTourTarget(selector: string): HTMLElement | null {
  return Array.from(document.querySelectorAll<HTMLElement>(selector)).find(node => !node.closest('[hidden],[inert],[aria-hidden="true"]')
    && getComputedStyle(node).visibility !== 'hidden' && node.getClientRects().length > 0) ?? null;
}
/** A page still loading (the P1·B lesson frame says aria-busy) has no real anchors yet: the automatic introduction waits for
 *  it to land, so it never points at a shimmer bar. */
export const TOUR_WAITS_FOR = '[aria-busy="true"]';
/** Is any part of `node` inside the screen the learner sees now? */
export function onScreen(node: Element) {
  const rect = node.getBoundingClientRect(), view = window.visualViewport;
  const width = view?.width ?? window.innerWidth, height = view?.height ?? window.innerHeight;
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < height && rect.left < width;
}
/** Relief 18 Nov 17:30 item 1: only a loading region on screen holds the introduction back. Below 1280 px the desert stage
 *  (TrailStage) is busy below the fold until it is scrolled near, which kept the tour waiting until the learner scrolled. */
export const tourWaits = () => Array.from(document.querySelectorAll(TOUR_WAITS_FOR)).some(onScreen);
const moduleScope = () => document.querySelector('[data-tour-module]')?.getAttribute('data-tour-module')
  ?? document.querySelector('[data-tour-course]')?.getAttribute('data-tour-course');
/** `auto`: the introduction opened by itself, so it shows only the anchors already on screen (item 3: it never scrolls). */
function availableSteps(lesson: boolean, auto = false) {
  const owned = lesson ? LESSON_TOUR.filter(step => visibleTourTarget(step.selector)) : [];
  const steps = owned.length ? owned : PAGE_TOUR.filter(step => visibleTourTarget(step.selector));
  return { steps: auto ? steps.filter(step => onScreen(visibleTourTarget(step.selector)!)) : steps, specialised: owned.length > 0 };
}
export function tourReturnFocus(origin: HTMLElement | null, lesson: boolean) {
  const first = lesson ? visibleTourTarget('[data-tour-first-empty]:not(:disabled):not([readonly])') : null;
  const target = first ?? (origin?.isConnected && !origin.matches(':disabled,[aria-disabled="true"]') && origin.getClientRects().length ? origin : null)
    ?? visibleTourTarget('#main-content h1,#main-content h2,#main-content');
  if (target) { const old = target.getAttribute('tabindex'); if (target.tabIndex < 0) target.setAttribute('tabindex', '-1'); target.focus({ preventScroll: true }); if (old === null && target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex'); }
}

/** Tour reads anchor names and geometry only; it never inspects inputs or activates lesson/save controls. */
export function PageTourProvider({ children, enabled, learner, userId }: { children: ReactNode; enabled: boolean; learner: boolean; userId?: string }) {
  const auth = useAuth(), location = useLocation(), t = pageTourCopy[auth.locale], id = useId();
  const route = `${location.pathname}${location.search}`, lesson = location.pathname.startsWith('/learn/lesson/');
  const [selected, setSelected] = useState<Selected | null>(null);
  const [geometry, setGeometry] = useState<ReturnType<typeof tourPlacement> | null>(null);
  const [spotlight, setSpotlight] = useState<TourRect | null>(null);
  const card = useRef<HTMLElement>(null), next = useRef<HTMLButtonElement>(null), attempted = useRef(new Set<string>());
  const current = enabled && selected?.route === route && selected.user === (userId ?? '') ? selected : null;
  const finish = (restore = true, remember = true) => {
    if (!current) return;
    if (remember && userId) memory.mark(userId, current.scope);
    const origin = current.origin; setSelected(null); setGeometry(null); setSpotlight(null);
    if (restore) requestAnimationFrame(() => {
      if (!document.activeElement || document.activeElement === document.body || !document.activeElement.isConnected) tourReturnFocus(origin, lesson);
    });
  };
  const start = (scope?: string, auto = false) => {
    const { steps } = availableSteps(lesson, auto);
    if (!steps.length) return;
    setSelected({ steps, index: 0, scope: scope ?? (lesson ? moduleScope() ?? 'lesson' : location.pathname === '/learn' ? 'home' : location.pathname), route, user: userId ?? '', origin: document.activeElement instanceof HTMLElement ? document.activeElement : null, auto });
  };
  useEffect(() => { setSelected(null); setGeometry(null); setSpotlight(null); }, [route, userId, enabled]);
  useEffect(() => {
    if (!enabled || !learner || !userId || (!lesson && location.pathname !== '/learn')) return;
    let touched = false, timer: ReturnType<typeof setTimeout>;
    const touch = () => { touched = true; };
    const check = () => {
      const scope = lesson ? moduleScope() : 'home';
      if (!scope || touched || memory.seen(userId, scope) || attempted.current.has(`${userId}:${scope}`) || tourWaits()) return;
      const { steps, specialised } = availableSteps(lesson, true);
      if ((specialised && steps.length < 3) || !steps.length) return;
      attempted.current.add(`${userId}:${scope}`); start(scope, true);
    };
    // Item 2: a wheel or a finger on the page means the learner has started reading, as a click or a key does, so the
    // introduction never opens over them later. (A plain page scroll is not counted: code steps place their own header.)
    const using = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(check, 200); };
    const observer = new MutationObserver(schedule); observer.observe(document.getElementById('main-content') ?? document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-tour-module', 'data-tour-course', 'aria-busy'] });
    using.forEach(name => document.addEventListener(name, touch, { capture: true, passive: true })); schedule();
    return () => { clearTimeout(timer); observer.disconnect(); using.forEach(name => document.removeEventListener(name, touch, true)); };
  }, [route, userId, enabled, learner]);
  useLayoutEffect(() => {
    if (!current) return;
    const target = visibleTourTarget(current.steps[current.index].selector);
    const skipMissing = () => { setGeometry(null); setSpotlight(null); setSelected(value => {
      if (!value || value.steps[value.index] !== current.steps[current.index]) return value;
      const steps = value.steps.filter((_, index) => index !== value.index);
      return steps.length ? { ...value, steps, index: Math.min(value.index, steps.length - 1) } : null;
    }); };
    if (!target) { skipMissing(); return; }
    // Item 3: only a tour the learner asked for (the ? help) brings its target into view; one that opened by itself never
    // moves the page (a late one jumped a wheel scroll from 480 to 240 at 768).
    if (!current.auto) target.scrollIntoView({ block: 'center', behavior: 'instant' });
    next.current?.focus({ preventScroll: true });
    const measure = () => {
      if (!target.isConnected || !target.getClientRects().length) { skipMissing(); return; }
      const rect = target.getBoundingClientRect(), view = window.visualViewport;
      const width = view?.width ?? window.innerWidth, height = view?.height ?? window.innerHeight, vx = view?.offsetLeft ?? 0, vy = view?.offsetTop ?? 0;
      const left = Math.max(vx + 4, rect.left), right = Math.min(vx + width - 4, rect.right), top = Math.max(vy + 4, rect.top), bottom = Math.min(vy + height - 4, rect.bottom);
      setSpotlight({ top, bottom, left, right, width: Math.max(0, right - left), height: Math.max(0, bottom - top) });
      setGeometry(tourPlacement(rect, { width, height, top: vy, left: vx }, card.current?.getBoundingClientRect().height ?? 230));
    };
    measure(); const observer = new ResizeObserver(measure); observer.observe(target); if (card.current) observer.observe(card.current);
    window.addEventListener('resize', measure); window.addEventListener('scroll', measure, true); window.visualViewport?.addEventListener('resize', measure); window.visualViewport?.addEventListener('scroll', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); window.removeEventListener('scroll', measure, true); window.visualViewport?.removeEventListener('resize', measure); window.visualViewport?.removeEventListener('scroll', measure); };
  }, [current?.index, current?.route, current?.scope, current?.steps, auth.locale]);
  useEffect(() => {
    if (!current) return;
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); finish(); } };
    // Touch/pen pointerdown may start a scroll, not a dismissal. An actual focus move
    // or mouse press dismisses once, without stealing the new page focus.
    const outside = (event: Event) => {
      if (event.type === 'pointerdown' && ['touch', 'pen'].includes((event as PointerEvent).pointerType)) return;
      if (event.target instanceof Node && !card.current?.contains(event.target)) finish(false, true);
    };
    document.addEventListener('keydown', key, true); document.addEventListener('focusin', outside); document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', key, true); document.removeEventListener('focusin', outside); document.removeEventListener('pointerdown', outside); };
  }, [current]);
  const step = current?.steps[current.index], copy = step && (step.key === 'page' ? t.pages[tourPageKind(location.pathname)] : t.steps[step.key]);
  return <TourContext.Provider value={{ enabled, open: !!current, lesson, start: () => start() }}>{children}{current && copy && createPortal(<>
    {spotlight && <div aria-hidden="true" className="page-tour-spotlight" style={{ top: spotlight.top - 4, left: spotlight.left - 4, width: spotlight.width + 8, height: spotlight.height + 8 }}/>}
    <section ref={card} className="page-tour" role="region" aria-labelledby={`${id}-title`} aria-describedby={`${id}-body`} data-learner-sound={learner ? '' : undefined} style={geometry ?? { top: 12, left: 12, width: 'min(360px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 24px)' }}>
      <p className="page-tour-count" role="status">{t.progress(current.index + 1, current.steps.length)}</p><h2 id={`${id}-title`}>{copy[0]}</h2><p id={`${id}-body`}>{copy[1]}</p>
      <div className="page-tour-actions"><button type="button" onClick={() => finish()}>{t.skip}</button>{current.index > 0 && <button type="button" onClick={() => setSelected(value => value && { ...value, index: value.index - 1 })}>{t.back}</button>}<button ref={next} type="button" className="primary" aria-describedby={`${id}-title ${id}-body`} onClick={() => current.index === current.steps.length - 1 ? finish() : setSelected(value => value && { ...value, index: value.index + 1 })}>{current.index === current.steps.length - 1 ? t.done : t.next}</button></div>
    </section>
  </>, document.body)}</TourContext.Provider>;
}

export type TourKey = 'game' | 'code' | 'table' | 'tools' | 'answer' | 'navigation' | 'heading' | 'page';
export type TourStep = { key: TourKey; selector: string };
export function tourPageKind(path: string) {
  if (path.startsWith('/family')) return 'family';
  if (/\/(calendar|schedule)(\/|$)/.test(path)) return 'calendar';
  if (/\/(classes|class)(\/|$)/.test(path)) return 'classes';
  if (/\/courses(\/|$)/.test(path)) return 'courses';
  if (/\/logs(\/|$)/.test(path)) return 'logs';
  if (/\/(pay|income)(\/|$)/.test(path)) return 'pay';
  if (path === '/learn/world') return 'world';
  if (path === '/learn/me') return 'me';
  if (path === '/learn') return 'home';
  return 'page';
}
export const LESSON_TOUR: readonly TourStep[] = ['game', 'code', 'table', 'tools', 'answer'].map(key => ({ key: key as TourKey, selector: `[data-tour="${key}"]` }));
export const PAGE_TOUR: readonly TourStep[] = [
  { key: 'navigation', selector: '.app-navigation, .harbor-nav-toggle, .harbor-nav-links' },
  { key: 'heading', selector: '#main-content h1,#main-content h2' },
  { key: 'page', selector: '#main-content > :not(.page-tour)' },
];

/** Only a seen bit. Never store lesson answers, names or page contents. */
export function tourMemory(storage: Pick<Storage, 'getItem' | 'setItem'> | null) {
  const session = new Set<string>();
  const key = (learner: string, module: string) => `algth.tour.v1:${encodeURIComponent(learner)}:${encodeURIComponent(module)}`;
  return {
    seen(learner: string, module: string) {
      const id = key(learner, module);
      try { return session.has(id) || storage?.getItem(id) === '1'; } catch { return session.has(id); }
    },
    mark(learner: string, module: string) {
      const id = key(learner, module); session.add(id);
      try { storage?.setItem(id, '1'); } catch { /* One introduction per learner/module in this session. */ }
    },
  };
}

export type TourRect = { top: number; bottom: number; left: number; right: number; width: number; height: number };
/** A bounded, scrollable card. Handles narrow screens and the visual keyboard viewport. */
export function tourPlacement(target: TourRect, viewport: { width: number; height: number; top?: number; left?: number }, measuredHeight: number) {
  const gap = 12, edge = 12, vx = viewport.left ?? 0, vy = viewport.top ?? 0;
  const width = Math.max(1, Math.min(360, viewport.width - edge * 2));
  const maxHeight = Math.max(1, viewport.height - edge * 2);
  const height = Math.min(measuredHeight, maxHeight);
  const below = target.bottom + gap, above = target.top - gap - height;
  const top = below + height <= vy + viewport.height - edge ? below
    : above >= vy + edge ? above : vy + viewport.height - edge - height;
  const left = Math.max(vx + edge, Math.min(target.left, vx + viewport.width - width - edge));
  return { top: Math.max(vy + edge, top), left, width, maxHeight };
}

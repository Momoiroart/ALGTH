import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { restrictedPapers } from '@algorithmics/posn/catalog';
import type { MapLesson } from '../courseMapModel';

vi.mock('../StudentHome', () => ({ DataState: () => null }));
vi.mock('./ScholarsRoad', () => ({ ScholarsRoad: () => null }));
import { roadEntries } from './ScholarsRoadPage';

const row = (slug: string): MapLesson => {
  const paper = restrictedPapers.find(paper => paper.slug === slug)!;
  return { id: paper.lessonId, slug, contentVersion: paper.contentVersion, title: {}, courseId: 'course', moduleId: 'module', sortOrder: 1, state: 'ready' };
};
const special = row('hkico-scratch-set6-final');
const regular = row('hkico-scratch-set4-final');

describe('Scholar’s Road route scope', () => {
  it('uses the existing student role gate around the lazy page, separate from the lesson route', () => {
    const app = readFileSync(new URL('../../../PlatformApp.tsx', import.meta.url), 'utf8');
    expect(app).toContain("lazy(() => import('./features/student/scholarsRoad/ScholarsRoadPage'))");
    expect(app).toContain('path="/learn/hkico-road" element={<RoleGate roles={[\'student\']}><Suspense');
    expect(app).toContain('path="/learn/lesson/:lessonId" element={<RoleGate');
  });

  it('opens the nine-pack paper class-free and SET 6 through its existing class', () => {
    const map = { lessons: [regular, special], byClass: new Map([['alpha', [special]]]) };
    expect(roadEntries(map, 'alpha').map(entry => entry.href)).toEqual([
      `/learn/lesson/${special.id}?class=alpha`, `/learn/lesson/${regular.id}`,
    ]);
    expect(roadEntries(map, '')[0]?.href).toBe(`/learn/lesson/${special.id}?class=alpha`);
    expect(roadEntries(map, 'foreign').map(entry => entry.paper.slug)).toEqual([regular.slug]);
  });

  it('does not guess classes or display absent, locked, or wrong-version papers', () => {
    const byClass = new Map([['alpha', [special]], ['beta', [{ ...special, state: 'locked' as const }]]]);
    expect(roadEntries({ lessons: [{ ...regular, contentVersion: 'other' }], byClass }, '')).toEqual([]);
    expect(roadEntries({ lessons: [], byClass }, 'beta')).toEqual([]);
    expect(roadEntries({ lessons: [], byClass: new Map() }, '')).toEqual([]);
  });
});

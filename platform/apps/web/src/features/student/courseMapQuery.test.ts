import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Relief's 2 Oct 11:47 review, P3 #8: useCourseMap's enabled option, read live through a real QueryClient. The lesson
// page asks for the map only once its lesson is finished. The hook renders nothing, so React mounts it into a minimal
// container. Synthetic values only.
const backend = vi.hoisted(() => ({ rpc: vi.fn(), profile: { id: 'synthetic-student' } as { id: string } | null }));
vi.mock('../../lib/backend-client', () => {
  const answer = async () => ({ data: [], error: null });
  const from = () => {
    const chain: Record<string, unknown> = {};
    for (const name of ['select', 'eq', 'in']) chain[name] = () => chain;
    chain.then = (resolve: (value: unknown) => void) => resolve({ data: [], error: null });
    return chain;
  };
  return { getSupabaseClient: vi.fn(async () => ({ rpc: (...args: unknown[]) => { backend.rpc(...args); return answer(); }, from })) };
});
vi.mock('../auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'synthetic-student' } }, profile: backend.profile }) }));
const { courseMapKey, useCourseMap } = await import('./courseMap');

let root: Root | undefined; let client: QueryClient;
let seen: ReturnType<typeof useCourseMap> | undefined;
function Probe({ options }: { options?: { enabled?: boolean } }) { seen = useCourseMap(options); return null; }
async function show(options?: { enabled?: boolean }) {
  await act(async () => { root!.render(createElement(QueryClientProvider, { client }, createElement(Probe, { options }))); });
  await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
}

describe('useCourseMap, live (Relief 11:47 P3 #8)', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('window', { event: undefined, HTMLIFrameElement: class {}, addEventListener: () => {}, removeEventListener: () => {} });
    backend.rpc.mockClear(); backend.profile = { id: 'synthetic-student' };
    client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const listeners = { addEventListener: () => {}, removeEventListener: () => {} };
    const document = { nodeType: 9, nodeName: '#document', ...listeners };
    root = createRoot({ nodeType: 1, nodeName: 'DIV', tagName: 'DIV', ownerDocument: document, textContent: '', ...listeners } as unknown as HTMLElement);
  });
  afterEach(async () => {
    await act(async () => { root?.unmount(); });
    client.clear();
    // TanStack batches its notifications on a setTimeout(0): let them run while the window stub is still there.
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
    root = undefined; seen = undefined; vi.unstubAllGlobals();
  });

  it('asks for nothing while not enabled, and once enabled asks under the one course-map key', async () => {
    await show({ enabled: false });
    expect(backend.rpc).not.toHaveBeenCalled();
    expect(seen?.fetchStatus).toBe('idle');
    expect(seen?.data).toBeUndefined();
    await show({ enabled: true });
    expect(backend.rpc).toHaveBeenCalledTimes(1);
    expect(backend.rpc).toHaveBeenCalledWith('get_my_course_map');
    expect(seen?.data?.lessons).toEqual([]);
    expect(client.getQueryState(courseMapKey('synthetic-student'))?.status, 'the same key the lesson page refreshes').toBe('success');
  });
  it('enabled by default, as Home and My lessons use it', async () => {
    await show();
    expect(backend.rpc).toHaveBeenCalledTimes(1);
  });
  it('never asks without a profile, even when enabled', async () => {
    backend.profile = null;
    await show({ enabled: true });
    expect(backend.rpc).not.toHaveBeenCalled();
  });
  it('a refresh of courseMapKey asks again while the hook is in use', async () => {
    await show({ enabled: true });
    await act(async () => { await client.invalidateQueries({ queryKey: courseMapKey('synthetic-student') }); });
    expect(backend.rpc).toHaveBeenCalledTimes(2);
  });
});

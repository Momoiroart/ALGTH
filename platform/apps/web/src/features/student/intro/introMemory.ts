// First-time feature intros (Owner #11777: "a cutscene and a tutorial every time a new feature starts").
// Only a seen bit per learner and feature is stored, on this device. Never lesson answers, names or page content.
// Shared by every course: featureId is "<course|shared>.<feature>", e.g. "ck.drag-program", "mars.green-flag".

export const INTRO_KEY_PREFIX = 'algth.intro.v1';
export const introKey = (learner: string, feature: string) => `${INTRO_KEY_PREFIX}:${encodeURIComponent(learner)}:${encodeURIComponent(feature)}`;
const FEATURE_ID = /^[a-z0-9-]+\.[a-z0-9-]+$/;
export const validFeatureId = (feature: string) => FEATURE_ID.test(feature);

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

/**
 * seen(): true when this learner finished or skipped the intro before. A storage that cannot be read counts as seen,
 * so a blocked storage never replays the intro on every visit; this session still remembers a mark.
 */
export function introMemory(storage: Store | null) {
  const session = new Set<string>();
  return {
    seen(learner: string, feature: string) {
      const id = introKey(learner, feature);
      if (session.has(id)) return true;
      if (!storage) return true;
      try { return storage.getItem(id) === '1'; } catch { return true; }
    },
    mark(learner: string, feature: string) {
      const id = introKey(learner, feature); session.add(id);
      try { storage?.setItem(id, '1'); } catch { /* This session still remembers it. */ }
    },
    /** For a "show me again" control and for tests. */
    forget(learner: string, feature: string) {
      const id = introKey(learner, feature); session.delete(id);
      try { storage?.removeItem(id); } catch { /* Nothing stored. */ }
    },
  };
}

const deviceStorage = (): Store | null => { try { return globalThis.localStorage ?? null; } catch { return null; } };
export const intros = introMemory(deviceStorage());

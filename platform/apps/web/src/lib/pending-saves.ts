// Work a page has not sent to the server yet (a debounced note or draft). Sign-out flushes it
// first, while the session still exists, so a child's last edit is never silently dropped.
const flushers = new Set<() => Promise<unknown>>();

export function registerPendingSave(flush: () => Promise<unknown>) {
  flushers.add(flush);
  return () => { flushers.delete(flush); };
}

export async function flushPendingSaves() {
  await Promise.allSettled([...flushers].map(flush => flush()));
}

// Saves a lesson visit sent and the server has not confirmed yet, by key (user:lesson). Leaving sends the last note or
// draft; coming straight back must read the row after it lands, or the page opens with the older note (learning :114).
const visitSaves = new Map<string, Promise<unknown>>();

/** Records the visit's save queue (its last job, chained after the earlier ones). */
export function trackVisitSaves(key: string, queue: Promise<unknown>) {
  const settled = queue.catch(() => undefined);
  visitSaves.set(key, settled);
  void settled.then(() => { if (visitSaves.get(key) === settled) visitSaves.delete(key); });
}

/** Resolves once the saves an earlier visit sent have settled, or after `wait` ms, so a hung save never blocks the page. */
export function visitSavesSettled(key: string, wait = 5000) {
  const saves = visitSaves.get(key);
  return saves ? Promise.race([saves, new Promise(resolve => setTimeout(resolve, wait))]) : Promise.resolve();
}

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

export function preferenceKey(userId: string) {
  return `algorithmics:admin-workspace:v2:${userId}`;
}

export function readPreference(storage: Pick<Storage, 'getItem'>, userId?: string): boolean {
  if (!userId) return false;
  try { return storage.getItem(preferenceKey(userId)) === 'on'; }
  catch { return false; }
}

export function writePreference(storage: Pick<Storage, 'setItem'>, userId: string, enabled: boolean) {
  try { storage.setItem(preferenceKey(userId), enabled ? 'on' : 'off'); }
  catch { /* A blocked browser store must not prevent returning to the old view. */ }
}

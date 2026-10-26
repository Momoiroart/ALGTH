export function preferenceKey(userId: string) {
  // Y3: v3 resets every earlier choice once, so each admin lands on the new look.
  return `algorithmics:admin-workspace:v3:${userId}`;
}

/** Y3: 'seen' once an admin has pressed Got it on the "switch is now in the top bar" hint. */
export const hintKey = (userId: string) => `algorithmics:admin-switch-hint:${userId}`;

export function readPreference(storage: Pick<Storage, 'getItem'>, userId?: string): boolean {
  if (!userId) return false;
  try { return storage.getItem(preferenceKey(userId)) !== 'off'; }
  catch { return true; }
}

export function writePreference(storage: Pick<Storage, 'setItem'>, userId: string, enabled: boolean) {
  try { storage.setItem(preferenceKey(userId), enabled ? 'on' : 'off'); }
  catch { /* A blocked browser store must not prevent returning to the old view. */ }
}

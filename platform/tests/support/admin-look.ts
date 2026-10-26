import type { BrowserContext, Page } from '@playwright/test';
import { hintKey, preferenceKey } from '../../apps/web/src/features/operations/admin-v2/preference';

// Seeded admins (supabase/seed/10_core.sql rows 1, 7 and 8). Synthetic accounts only.
const seededAdmins = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000008'];

/** Fixes the admin look before sign-in. The init script reruns on every load, so never use it where a spec presses the top-bar switch.
 * With the new look the one-time top-bar hint counts as seen, as for a returning admin; `hint: true` leaves it to show. */
export async function pinAdminLook(target: Page | BrowserContext, look: 'on' | 'off', { hint = false } = {}) {
  const entries = seededAdmins.map(id => [preferenceKey(id), look]);
  if (look === 'on' && !hint) entries.push(...seededAdmins.map(id => [hintKey(id), 'seen']));
  await target.addInitScript(pairs => { for (const [key, value] of pairs) localStorage.setItem(key, value); }, entries);
}

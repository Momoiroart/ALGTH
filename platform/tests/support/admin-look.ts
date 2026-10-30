import type { BrowserContext, Page } from '@playwright/test';
import { preferenceKey } from '../../apps/web/src/features/operations/admin-v2/preference';

// Seeded admins (supabase/seed/10_core.sql rows 1, 7 and 8). Synthetic accounts only.
const seededAdmins = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000008'];

/** Fixes the admin look before sign-in. The init script reruns on every load, so never use it where a spec presses the top-bar switch.
 * (The one-time top-bar hint is gone, Relief 30 Oct, so there is nothing else to seed.) */
export async function pinAdminLook(target: Page | BrowserContext, look: 'on' | 'off') {
  const entries = seededAdmins.map(id => [preferenceKey(id), look]);
  await target.addInitScript(pairs => { for (const [key, value] of pairs) localStorage.setItem(key, value); }, entries);
}

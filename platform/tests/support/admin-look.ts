import type { BrowserContext, Page } from '@playwright/test';
import { preferenceKey } from '../../apps/web/src/features/operations/admin-v2/preference';

// Seeded admins (supabase/seed/10_core.sql rows 1, 7 and 8). Synthetic accounts only.
const seededAdmins = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000007', '00000000-0000-4000-8000-000000000008'];

/** Fixes the admin look before sign-in. The init script reruns on every load, so never use it where a spec presses the top-bar switch. */
export async function pinAdminLook(target: Page | BrowserContext, look: 'on' | 'off') {
  await target.addInitScript(({ keys, value }) => { for (const key of keys) localStorage.setItem(key, value); },
    { keys: seededAdmins.map(preferenceKey), value: look });
}

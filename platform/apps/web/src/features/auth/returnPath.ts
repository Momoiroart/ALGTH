/**
 * Where sign-in sends someone back to (A10 finding 5: a parent who signed in from the invite page landed on the family
 * page, or a dead end without a role, and had to find the invite again). Only listed app paths are accepted, so a
 * crafted ?next= link can never send anyone off the app.
 */
const RETURN_PATHS = ['/invite'] as const;

export function returnPath(value: string | null | undefined): string | null {
  return value && (RETURN_PATHS as readonly string[]).includes(value) ? value : null;
}

/** The sign-in link for a page that wants the person back afterwards. */
export const signInReturningTo = (path: (typeof RETURN_PATHS)[number]) => `/login?next=${encodeURIComponent(path)}`;

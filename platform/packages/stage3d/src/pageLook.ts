// The look switch, without three.js (a page reads it before deciding what to load).
export type Look = 'classic' | 'cel';
/** Approved cel look by default; an explicit classic choice remains available for comparison. */
export const pageLook = (): Look => {
  if (typeof location === 'undefined') return 'cel';
  // The choice lasts for the tab (the app's own links drop the query): ?look=classic turns it off; ?look=cel turns it back on.
  const asked = new URLSearchParams(location.search).get('look');
  try { if (asked === 'cel' || asked === 'classic') sessionStorage.setItem('look', asked); return sessionStorage.getItem('look') === 'classic' ? 'classic' : 'cel'; }
  catch { return asked === 'classic' ? 'classic' : 'cel'; }
};

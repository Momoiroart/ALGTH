// The look switch, without three.js (a page reads it before deciding what to load).
export type Look = 'classic' | 'cel';
/** The page's look: ?look=cel turns the stylized look on (the look lab); anything else keeps today's look. */
export const pageLook = (): Look => {
  if (typeof location === 'undefined') return 'classic';
  // The choice lasts for the tab (the app's own links drop the query): ?look=cel turns it on, ?look=classic off.
  const asked = new URLSearchParams(location.search).get('look');
  try { if (asked === 'cel' || asked === 'classic') sessionStorage.setItem('look', asked); return sessionStorage.getItem('look') === 'cel' ? 'cel' : 'classic'; }
  catch { return asked === 'cel' ? 'cel' : 'classic'; }
};

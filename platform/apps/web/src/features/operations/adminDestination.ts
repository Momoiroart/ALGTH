const destinations = new Set(['#class-setup', '#staff-accounts', '#families', '#lesson-access', '#rooms', '#chosen-booking']);

/** Reveal only named admin tools; ordinary links must not steal focus. */
export function focusAdminDestination(hash: string) {
  if (!destinations.has(hash)) return;
  const target = document.getElementById(hash.slice(1));
  if (!target || target.closest('[hidden]')) return;
  const details = target.tagName === 'DETAILS' ? target : target.querySelector('details');
  details?.setAttribute('open', '');
  const focus = details?.querySelector<HTMLElement>('summary') ?? target.querySelector<HTMLElement>('h2, h3') ?? target;
  focus.setAttribute('tabindex', '-1');
  focus.focus();
  focus.scrollIntoView?.({ block: 'center' });
}

import { useEffect, useState } from 'react';

/** The harbour's phone layout (≤720 px, harbor-lobby.css): the story card is drawn first there, so it comes first in the
 * document too and keyboard order follows what the learner sees (QA #9233, PLAN_NOW §12 check 6). */
export const PHONE_QUERY = '(max-width: 720px)';
/** Where each page stacks the card under/over its map (QA #9307: the card leads wherever it is stacked, so the main
 * Start/Continue is in the first screen at 768 too). */
export const HARBOUR_STACKED = '(max-width: 1180px)';
export const SELECTOR_STACKED = '(max-width: 1010px)';
/** Director #10786 item 4: the Lobby stacks on a portrait tablet too (the sea takes the full width), card first. */
export const LOBBY_STACKED = '(max-width: 720px), ((min-width: 721px) and (max-width: 1180px) and (orientation: portrait))';
export function usePhone(media = PHONE_QUERY) {
  const read = () => typeof matchMedia === 'function' && matchMedia(media).matches;
  const [phone, setPhone] = useState(read);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const query = matchMedia(media);
    const sync = () => setPhone(query.matches);
    sync(); query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [media]);
  return phone;
}

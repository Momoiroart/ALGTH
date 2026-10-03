import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';

/**
 * A new page opens at its top. After signing in, Home kept the sign-in page's scroll: its hero was cut off and the skip
 * link sat over the side menu (Relief's 3 Oct 16:54 P3 #6). Only a new path does this, by a link or a redirect: Back and
 * Forward keep the scroll the browser restores, and a new hash alone (#accounts) keeps its own place.
 */
export function ScrollToTop() {
  const { pathname } = useLocation(); const type = useNavigationType(); const last = useRef(pathname);
  useEffect(() => {
    if (pathname === last.current) return;
    last.current = pathname;
    if (type !== 'POP') window.scrollTo(0, 0);
  }, [pathname, type]);
  return null;
}

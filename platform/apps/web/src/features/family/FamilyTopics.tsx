import { useEffect, useRef, useState, type MouseEvent, type MutableRefObject } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { calmMotion, nudgeStrip, useScrollEnds } from './scrollEnds';
import './familyTopics.css';
import './scrollCue.css';

export type Topic = { id: string; label: string };

/** The topic named in the address; a broken one (e.g. "#%E0") is no topic instead of an error that blanks the page. */
export function topicFromHash(hash: string) {
  try { return decodeURIComponent(hash.slice(1)); } catch { return ''; }
}

/** One row of topic tabs (O24). Each one jumps along the same page to its section; nothing is filtered or hidden. The
 * tab of the section in view is marked as the current location; the address keeps the topic, so it can be shared or
 * reopened. Ordinary links, so the keyboard, a middle click and the browser's own history all still work.
 * On a narrow screen the row scrolls sideways: each end that still hides tabs fades and shows an arrow button, and the
 * current tab is kept in view (Relief run-now C1, 13 Nov). The arrows are a pointer shortcut only: every tab is already
 * reachable with Tab, so they stay out of the tab order. */
export function FamilyTopics({ topics, label, back, more, goTo, hashOpened }: { topics: Topic[]; label: string; back: string; more: string; goTo: (id: string) => void; hashOpened: MutableRefObject<boolean> }) {
  const [current, setCurrent] = useState(topics[0]?.id);
  const strip = useRef<HTMLUListElement>(null);
  const ids = topics.map(topic => topic.id).join(',');
  const ends = useScrollEnds(strip, ids);
  useEffect(() => {
    // Opened with a topic in the address: go there once the sections are on the page, once per page load (the ref is
    // the page's), so switching child never jumps back to it.
    if (hashOpened.current) return;
    hashOpened.current = true;
    const hash = topicFromHash(window.location.hash);
    if (ids.split(',').includes(hash)) { setCurrent(hash); goTo(hash); }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per page load, not on every render
  }, [ids]);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const sections = ids.split(',').map(id => document.getElementById(id)).filter((item): item is HTMLElement => !!item);
    // The section crossing the band just under the tabs is the one being read.
    const observer = new IntersectionObserver(entries => {
      const seen = entries.filter(entry => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
      if (seen) setCurrent(seen.target.id);
    }, { rootMargin: '-80px 0px -55% 0px' });
    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [ids]);
  // Keep the current tab inside the strip, clear of the fades, so the marked place is never off screen.
  useEffect(() => {
    const element = strip.current;
    const tab = element?.querySelector<HTMLElement>('a[aria-current]');
    if (!element || !tab || typeof element.scrollTo !== 'function') return;
    const pad = 48;
    const box = tab.getBoundingClientRect();
    const left = box.left - element.getBoundingClientRect().left + element.scrollLeft;
    const target = left < element.scrollLeft + pad ? left - pad
      : left + box.width > element.scrollLeft + element.clientWidth - pad ? left + box.width - element.clientWidth + pad : null;
    if (target !== null && Math.max(0, target) !== element.scrollLeft) element.scrollTo({ left: Math.max(0, target), behavior: calmMotion() ? 'auto' : 'smooth' });
  }, [current]);
  const open = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(window.history.state, '', `#${id}`);
    setCurrent(id); goTo(id);
  };
  return <nav className="family-topics scroll-cue" aria-label={label} data-more-start={ends.start || undefined} data-more-end={ends.end || undefined}>
    <ul ref={strip}>
      {topics.map(topic => <li key={topic.id}><a href={`#${topic.id}`} aria-current={topic.id === current ? 'location' : undefined} onClick={event => open(event, topic.id)}>{topic.label}</a></li>)}
    </ul>
    {ends.start && <button type="button" className="scroll-cue-arrow" data-side="start" tabIndex={-1} aria-label={back} title={back} onClick={() => nudgeStrip(strip.current, -1)}><ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true"/></button>}
    {ends.end && <button type="button" className="scroll-cue-arrow" data-side="end" tabIndex={-1} aria-label={more} title={more} onClick={() => nudgeStrip(strip.current, 1)}><ChevronRight size={20} strokeWidth={1.75} aria-hidden="true"/></button>}
  </nav>;
}

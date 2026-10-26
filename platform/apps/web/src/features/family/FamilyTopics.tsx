import { useEffect, useState, type MouseEvent } from 'react';
import './familyTopics.css';

export type Topic = { id: string; label: string };

/** One row of topic tabs (O24). Each one jumps along the same page to its section; nothing is filtered or hidden. The
 * tab of the section in view is marked as the current location; the address keeps the topic, so it can be shared or
 * reopened. Ordinary links, so the keyboard, a middle click and the browser's own history all still work. */
export function FamilyTopics({ topics, label, goTo }: { topics: Topic[]; label: string; goTo: (id: string) => void }) {
  const [current, setCurrent] = useState(topics[0]?.id);
  const ids = topics.map(topic => topic.id).join(',');
  useEffect(() => {
    // Opened with a topic in the address: go there once the sections are on the page.
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (ids.split(',').includes(hash)) { setCurrent(hash); goTo(hash); }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per set of topics, not on every render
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
  const open = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(window.history.state, '', `#${id}`);
    setCurrent(id); goTo(id);
  };
  return <nav className="family-topics" aria-label={label}><ul>
    {topics.map(topic => <li key={topic.id}><a href={`#${topic.id}`} aria-current={topic.id === current ? 'location' : undefined} onClick={event => open(event, topic.id)}>{topic.label}</a></li>)}
  </ul></nav>;
}

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useCourseMap } from '../../courseMap';
import { deriveRank, rankAdvance, type Rank } from './rank';
import { RankBadge } from './RankBadge';

type Props = { learner: string; lessonId: string; locale: 'th' | 'en' };

// The sibling player owns both summary variants. Observe their presence only, never
// the score, picks or contents. An ungraded review page is not a finished summary.
function surface(root: HTMLElement) {
  const header = root.querySelector<HTMLElement>('.hk-room .hk-head');
  if (header) return { header, result: null };
  const result = root.querySelector<HTMLElement>('[data-testid="test-result"] [data-testid="test-score"]');
  return { header: null, result };
}

export function RankCompanion({ learner, lessonId, locale }: Props) {
  const marker = useRef<HTMLSpanElement>(null);
  const [header, setHeader] = useState<HTMLElement | null>(null);
  const [promotion, setPromotion] = useState<Rank>();
  const [arrival, setArrival] = useState<HTMLElement | null>(null);
  const { data, isError, refetch } = useCourseMap({ enabled: false });

  useEffect(() => {
    const root = marker.current?.parentElement;
    if (!root || typeof MutationObserver === 'undefined') return;
    let prior: Rank | undefined;
    let current: HTMLElement | null = null;
    let inTrial = false;
    let awarded = false;
    let generation = 0;
    const update = () => {
      if (current && root.contains(current)) {
        if (current.matches('.hk-head')) inTrial = current.hasAttribute('data-trial-live');
        return;
      }
      const { header: head, result } = surface(root);
      if (current === (head ?? result)) return;
      current = head ?? result;
      setHeader(head);
      // The question room unmounts before the server replies. Only the first
      // confirmed result following an active paper gets a decorative rim.
      if (head) inTrial = head.hasAttribute('data-trial-live');
      setArrival(result && inTrial ? result.closest<HTMLElement>('[data-testid="test-result"]') : null);
      if (result) inTrial = false;
      setPromotion(undefined);
      // Keep the baseline while moving through an unfinished summary or lazy fallback.
      const ticket = ++generation;
      if (!current || awarded) return;
      if (head) prior = undefined;
      if (result && !prior) return; // opening directly on results cannot replay a celebration
      void refetch({ cancelRefetch: false }).then(snapshot => {
        if (ticket !== generation || !current || !root.contains(current) || !snapshot.isSuccess) return;
        const fresh = deriveRank(learner, snapshot.data.lessons);
        if (head) {
          prior = fresh;
        } else if (rankAdvance(prior, fresh, lessonId)) {
          awarded = true;
          setPromotion(fresh);
        }
      }).catch(() => { /* No verified transition: leave the summary alone. */ });
    };
    const observer = new MutationObserver(update);
    observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-trial-live'] });
    update();
    return () => { generation++; observer.disconnect(); };
  }, [learner, lessonId, refetch]);

  return <>
    <span hidden ref={marker}/>
    {arrival && createPortal(<TrialArrival dismiss={setArrival}/>, arrival)}
    {header && data && !isError && createPortal(
      <RankBadge placement="header" locale={locale} rank={deriveRank(learner, data.lessons)}/>, header)}
    {promotion && !header && <RankBadge placement="summary" locale={locale} rank={promotion}/>}
  </>;
}

function TrialArrival({ dismiss }: { dismiss: (target: null) => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const media = window.matchMedia?.('(min-width: 900px) and (prefers-reduced-motion: no-preference)');
    const html = document.documentElement;
    if (!media?.matches || document.hidden || html.matches('[data-lite],[data-reduced],[data-motion=calm]')) {
      dismiss(null);
      return;
    }
    setVisible(true);
    const stop = () => dismiss(null);
    const observer = new MutationObserver(stop);
    observer.observe(html, { attributes: true, attributeFilter: ['data-lite','data-reduced','data-motion'] });
    media.addEventListener('change', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      observer.disconnect();
      media.removeEventListener('change', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [dismiss]);
  return visible ? <span className="hk-trial-arrival" aria-hidden="true" data-trial-event="complete"
    onAnimationEnd={() => dismiss(null)}/> : null;
}

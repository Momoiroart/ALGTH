import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, Pause, Play } from 'lucide-react';
import { RevisedFriendArt as FriendArt } from '../../auth/journey/RevisedFriendArt';
import { liteCeiling } from '@algorithmics/stage3d';
import { useDevicePrefs } from '../../../lib/devicePrefs';
import { Avatar, type ExplorerAvatar } from '../Avatar';
import { pointerDrift } from './life';
import type { DockScene } from './scene';
import type { StudentCopy } from '../../../i18n/student.en';
import dockPlate from '../../auth/journey/assets/island-world-r12/dock.webp?url';
import './dock.css';

export function DockHero({ friend, avatar, lines, t, children, earned = false }: {
  friend: 'wun' | 'tumtum' | 'tao'; avatar?: ExplorerAvatar; lines: string[]; t: StudentCopy; children: ReactNode; earned?: boolean;
}) {
  const prefs = useDevicePrefs();
  const root = useRef<HTMLElement>(null), host = useRef<HTMLDivElement>(null), scene = useRef<DockScene | null>(null);
  const [paused, setPaused] = useState(false), [hovered, setHovered] = useState(false), [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true), [ready, setReady] = useState(false), [failed, setFailed] = useState(false);
  const [line, setLine] = useState(0);
  const calm = prefs.lite || prefs.reducedMotion;
  const lifeMoving = !calm && !paused && visible;
  const moving = lifeMoving && !hovered && !focused;
  useEffect(() => {
    let inView = true;
    const update = () => setVisible(inView && !document.hidden);
    const observer = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => { inView = entries.some(entry => entry.isIntersecting); update(); });
    if (root.current) observer?.observe(root.current);
    document.addEventListener('visibilitychange', update); update();
    return () => { observer?.disconnect(); document.removeEventListener('visibilitychange', update); };
  }, []);
  useEffect(() => {
    if (calm || failed || liteCeiling()) return;
    let cancelled = false; let mounted: DockScene | null = null;
    setReady(false);
    // Paint the real controls and static dock before fetching any renderer or models.
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => {
      void import('./scene').then(module => {
        if (cancelled || !host.current) return;
        try { mounted = module.mountDock(host.current, friend, () => { if (!cancelled) setReady(true); }, () => { if (!cancelled) setFailed(true); }, earned); scene.current = mounted; }
        catch { if (!cancelled) setFailed(true); }
      }).catch(() => { if (!cancelled) setFailed(true); });
    }); });
    return () => { cancelled = true; cancelAnimationFrame(frame); mounted?.dispose(); scene.current = null; };
  }, [calm, friend, failed, earned]);
  useEffect(() => { scene.current?.setPaused(!lifeMoving); }, [lifeMoving, ready]);
  useEffect(() => {
    if (!moving || lines.length < 2) return;
    const timer = setInterval(() => setLine(current => (current + 1) % lines.length), 8000);
    return () => clearInterval(timer);
  }, [moving, lines.length]);
  const active = line % Math.max(1, lines.length);
  return <section ref={root} className="dock-hero" data-paused={!lifeMoving || undefined} data-ready={!calm && ready && !failed || undefined}
    onPointerEnter={() => setHovered(true)} onPointerLeave={() => setHovered(false)}
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}>
    <div className="dock-content">{children}</div>
    <div className="dock-art" aria-hidden="true" onPointerMove={event => {
      if (!lifeMoving) return;
      const box = event.currentTarget.getBoundingClientRect();
      scene.current?.point(pointerDrift(event.clientX - box.left, box.width), pointerDrift(event.clientY - box.top, box.height));
    }}>
      <div className="dock-still"><img src={dockPlate} width="768" height="768" alt=""/><FriendArt friend={friend}/></div>
      <div className="dock-canvas" ref={host}/>
      <span className="dock-explorer"><Avatar value={avatar} decorative bare size={140}/></span>
    </div>
    <div className="dock-highlights">
      <div className="dock-speech" role="group" aria-label={t.tickerLabel}>
        <FriendArt friend={friend} className="dock-speaker"/>
        <ul>{lines.map((text, index) => <li key={index} hidden={!calm && index !== active}>{text}</li>)}</ul>
      </div>
      {!calm && <div className="dock-controls">
        <button type="button" aria-label={paused ? t.dockPlay : t.dockPause} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={18} aria-hidden="true"/> : <Pause size={18} aria-hidden="true"/>}{paused ? t.dockPlayShort : t.dockPauseShort}</button>
        {lines.length > 1 && <button type="button" onClick={() => setLine(current => (current + 1) % lines.length)}>{t.dockNext}<ChevronRight size={18} aria-hidden="true"/><small aria-hidden="true">{active + 1}/{lines.length}</small></button>}
      </div>}
    </div>
  </section>;
}

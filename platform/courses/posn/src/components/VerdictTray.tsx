// The verdict tray (the Owner 21 Oct): right or not yet, with its own mark, word and motion, at the actions where the eyes
// already are. The reason and the help fold to a chip and open again; a new verdict (a new `verdictKey`) opens them. The fold
// button sits outside the live region, so folding is not read out as news. Shared by the answer steps (code steps next).
// R2 (the Owner 23 Oct, "retracable from side"): in the action bar it is a panel at the screen's right edge just under the
// bar, with a Hide grip on its edge; pulled back it is a slim tab (mark and word) that opens it again. Back, Next and Try
// again stay in the bar. Outside a bar (no `.py-bar` above it) it stays the inline tray.
// Card 5 (the Owner 26 Oct, "more space ... cover the whole side ... it can switch"): a block lesson's tray is, from 1024 px,
// a full-height side panel the work moves over for (data-dock on the player), on the right (the Owner 28 Oct: no switch);
// under 1024 it is a sheet on the Run row (or the screen's foot): half, Bigger, or a one-line strip. Python lessons too since
// the Owner 27 Oct 21:15.
// A2 (the 30 Oct lesson plan): from 1024 px no more docking: the panel is a card floating over the stage column only (never
// the work column, its cards or Check), with a round fold grip on its left edge; the page keeps its size.
// Card 6 M2 (the Owner 27 Oct 09:27): each new verdict gets one reaction by size (reaction.css): right is small, medium or
// large, not yet is kind, the shown answer none.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye, X } from 'lucide-react';
import { useScrollStop } from './scrollStop.ts';
import './reaction.css';

/** The open sheet's head over its panel, the taller (plain) one: 2px border + 14px padding + the 44px toggle row. */
export const SHEET_HEAD = 60;

/** HKICO R2: a block lesson's tray hangs under the lowest of these on screen (the task nav, the pane tabs, the replay and,
 *  R2.1, the sentence under it; R3.2, the runner line, which goes under the replay in a narrow column). */
export const TRAY_ANCHOR = '.py-tasknav, .py-panes, .pc-replay, .pc-ev-line, .py-runner-now';

/** A2: the side card stops over the first of these under it in the stage column (the replay, the tabs, the Run row). */
export const TRAY_FOOT = '.py-top, .pc-run-row';

/** A2: the player's last grid column (the scene, the stage or the rail), from its computed tracks; null when it is not a
 *  grid of two columns or more, so the card keeps the screen's right edge. */
export function stageColumn(host: Element): { left: number; right: number; width: number } | null {
  let style: CSSStyleDeclaration | undefined;
  try { style = typeof getComputedStyle === 'function' ? getComputedStyle(host) : undefined; } catch { return null; }
  if (!style) return null;
  const tracks = (style?.gridTemplateColumns ?? '').split(' ').map(each => parseFloat(each)).filter(each => Number.isFinite(each));
  if (tracks.length < 2) return null;
  const gap = parseFloat(style.columnGap) || 0; const box = host.getBoundingClientRect();
  const left = box.left + (parseFloat(style.borderLeftWidth) || 0) + (parseFloat(style.paddingLeft) || 0) + tracks.slice(0, -1).reduce((sum, each) => sum + each + gap, 0);
  const width = tracks[tracks.length - 1]!;
  return width > 0 ? { left, right: left + width, width } : null;
}

export function VerdictTray({ id, tone, verdictKey, statusRef, problem, friend, label, tab, detail, hide, show, anchor, words, react = 'medium', reason, next, lesson }: {
  /** The detail box's id (aria-controls). */
  id: string;
  /** Undefined while there is no verdict (the live region stays on the page, empty). */
  tone?: 'right' | 'look' | 'shown';
  /** The verdict itself: a new one opens a folded tray. */
  verdictKey: unknown;
  statusRef?: Ref<HTMLDivElement>;
  problem?: ReactNode;
  friend?: ReactNode;
  /** The words beside the mark ("Right!", "Not yet ..."). */
  label?: ReactNode;
  /** The short word on the pulled-back tab ("Right!", "Not yet"). */
  tab?: string;
  /** Existing reason and help only; the compact chip is available for every verdict. */
  detail?: ReactNode;
  hide: string;
  show: string;
  /** HKICO R2 (block lessons, TRAY_ANCHOR): the side panel is placed under these, wherever the tray sits in the player. */
  anchor?: string;
  /** Card 5 (with an anchor): the sheet's words. */
  words?: { bigger: string; smaller: string };
  /** Card 6 M2: how big a right answer's reaction is (large: a challenge pass, small: a step done before). */
  react?: 'small' | 'medium' | 'large';
  /** Stage FIX (Relief 27 Oct 20:31 #8, the card 5 mock): the plain reason in a bubble beside the friend, under the one-word line. */
  reason?: ReactNode;
  /** With a right verdict on the side panel: Next at its foot. */
  next?: { label: string; onClick: () => void };
  /** With a right verdict on the side panel once the lesson is finished: the link to the next lesson, under Next. */
  lesson?: ReactNode;
}) {
  // Each new verdict remounts the mark and the friend, so a second one with the same tone reacts again.
  const beat = useRef({ key: verdictKey, n: 0 });
  if (beat.current.key !== verdictKey) beat.current = { key: verdictKey, n: beat.current.n + 1 };
  // One reaction per new verdict (Relief 27 Oct 11:41): once the child hides this one, the friend and the tab's mark that
  // mount again stay still. Relief 12:30: a phone's cramped sheet arrives folded, so the first Show still reacts.
  const [handled, setHandled] = useState<{ key: unknown } | null>(null);
  const reacts = handled?.key === verdictKey ? undefined : tone === 'right' ? react : tone === 'look' ? 'kind' : undefined;
  const [folded, setFolded] = useState<{ key: unknown } | null>(null);
  // R3.2 (Relief R3.1 P2-3): with no room for 120px of panel under the lowest anchor (a phone's Screen pane after a Run), a
  // new verdict shows as the tab under it, so it never covers the replay; opened by the child, it may.
  const [opened, setOpened] = useState<{ key: unknown } | null>(null);
  const [cramped, setCramped] = useState(false);
  const open = cramped ? opened?.key === verdictKey : folded?.key !== verdictKey;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  // The panel's top: 16px under the bar while the bar is on screen, 12px from the top once it scrolls away.
  const [top, setTop] = useState<number | null>(null);
  const [foot, setFoot] = useState<number | null>(null);
  // A2: the side card's right inset (to the stage column's right edge) and width, measured; null keeps the CSS defaults.
  const [col, setCol] = useState<{ right: number; width: number } | null>(null);
  // Card 5: 'side' from 1024 px, 'sheet' under it (with an anchor); the sheet made bigger
  // for this verdict only (a new one arrives at half).
  const [mode, setMode] = useState<'side' | 'sheet' | null>(null);
  // The Owner 31 Oct 14:30: in REWORK the side panel is a drawer over the page's right edge, on every screen size.
  const [drawer, setDrawer] = useState(false);
  const [grown, setGrown] = useState<{ key: unknown } | null>(null);
  // Relief card 5 M-1: Bigger holds only while the sheet is open; folded, it is the strip on the Run row again.
  const big = open && grown?.key === verdictKey;
  const placed = useRef<(() => void) | null>(null);
  // R3.5 (Relief R3.4 P3-2): the verdict whose tab, on a step with no panes, stays a tab while the child scrolls.
  const latched = useRef<{ key: unknown } | null>(null); const current = useRef(verdictKey); current.current = verdictKey;
  const bigNow = useRef(big); bigNow.current = big;
  useEffect(() => {
    const host = tone ? box?.closest?.(anchor ? '.py-player' : '.py-bar') : null;
    if (!box || !host) { setTop(null); setCramped(false); setFoot(null); setMode(null); setCol(null); setDrawer(false); return; }
    const panel = box.querySelector?.('.py-verdict') as HTMLElement ?? box.firstChild as HTMLElement;
    const place = () => {
      if (!anchor) { setTop(Math.max(12, Math.round(host.getBoundingClientRect().bottom + 16))); return; }
      // The Owner 31 Oct 14:30 (REWORK, every lesson, PC, tablet and phone): a drawer that covers the page's right side, on
      // top of it (the page never moves), from under the top bar and the lesson's header to the screen's foot; its grip pulls
      // it back to a tab at the edge. Relief 31 Oct 16:16 M1: it never lies over the action row (Check, Try again, Next, Run),
      // wherever the page is scrolled: of the free runs beside that row, above it (its foot on the row's top) or under it (its
      // top on the row's foot), it takes the longer one.
      if (document.documentElement?.getAttribute?.('data-lesson-layout') === 'rework') {
        setMode('side'); setCramped(false); setDrawer(true); setCol(null);
        const heads = [...document.querySelectorAll('.app-topbar, .py-header')].map(each => each.getBoundingClientRect()).filter(rect => rect.height > 0);
        const start = Math.max(0, Math.round(Math.max(0, ...heads.map(rect => rect.bottom))));
        // The drawer's width (lesson-rework.css --rw-drawer) and its grip, 48px out from its left edge.
        const reach = (window.innerWidth < 600 ? Math.min(360, window.innerWidth - 56) : Math.min(400, Math.max(320, window.innerWidth * 0.3))) + 48;
        const rows = [...host.querySelectorAll('.py-bar')].map(each => each.getBoundingClientRect())
          .filter(rect => rect.height > 0 && rect.right > window.innerWidth - reach && rect.bottom > start && rect.top < window.innerHeight)
          .sort((one, two) => one.top - two.top);
        let from = start; let best = { top: start, foot: null as number | null, size: -1 };
        for (const rect of rows) {
          const to = Math.floor(rect.top);
          if (to - from > best.size) best = { top: from, foot: to, size: to - from };
          from = Math.max(from, Math.ceil(rect.bottom));
        }
        if (window.innerHeight - from > best.size) best = { top: from, foot: null, size: window.innerHeight - from };
        setFoot(best.foot); setTop(best.top); return;
      }
      setDrawer(false);
      // A2 (the 30 Oct lesson plan), from 1024 px: a card floating over the stage column only (the scene, the stage or the
      // rail), never the work column, its cards or Check; the page never shrinks for it, on any step or lesson kind.
      if (window.innerWidth >= 1024) {
        setMode('side'); setCramped(false);
        const col = stageColumn(host); const span = col ?? box.getBoundingClientRect();
        const rects = (selector: string) => [...host.querySelectorAll(selector)].map(each => each.getBoundingClientRect())
          .filter(rect => rect.width > 0 && rect.height > 0 && rect.left < span.right && rect.right > span.left);
        // It starts under the lesson's header and bar where they reach over the column (choice steps), else at the player's top.
        // H8b (Relief 10 Nov 04:10, minor 5): never under the app's top bar, where the player has scrolled under it.
        const appBar = document.querySelector?.('.app-topbar')?.getBoundingClientRect().bottom ?? 0;
        const start = Math.max(0, Math.round(Math.max(host.getBoundingClientRect().top, appBar, ...rects('.py-header, .py-bar, .lesson-card').map(rect => rect.bottom))));
        // Stage FIX round 2 (Relief 00:26 #1), now for every step: it stops 8px over the replay, the tabs and the Run row
        // under it in the column, so they stay free to tap: the nearest that leaves it 240px, else the lowest one (Relief
        // 30 Oct 18:45 should-fix: a foot never dropped while one is there).
        const under = rects(TRAY_FOOT).filter(rect => rect.top > start).map(rect => Math.round(rect.top) - 8);
        const fits = under.filter(each => each - start >= 240);
        setFoot(fits.length ? Math.min(...fits) : under.length ? Math.max(...under) : null);
        // The page's width without its scroll bar, so the card's right edge meets the column's (18:45 should-fix).
        const pageWidth = document.documentElement?.clientWidth || window.innerWidth;
        setCol(col ? { right: Math.max(0, Math.round(pageWidth - col.right)), width: Math.round(Math.min(380, Math.max(280, col.width / 2), col.width - 36)) } : null);
        setTop(start); return;
      }
      setCol(null);
      setMode('sheet');
      // Under 1024 the sheet stands on the foot (--tray-foot): the Run row under the anchors on the panes (R3.3, Relief R3.2
      // P2-A: it never covers Run), else the screen's. Its top (--tray-top) is how high it may grow: 8px under the lowest
      // anchor on screen (the replay and its sentence stay clear, R3.1), or, made bigger, 8px under the task nav. R3.2: where
      // 120px do not fit under the lowest anchor, a new verdict arrives as the one-line strip; opened, it may rise until 120px
      // of it show, never over the task nav.
      const rects = (selector: string) => [...host.querySelectorAll(selector)].map(each => each.getBoundingClientRect()).filter(rect => rect.width > 0 && rect.height > 0);
      const shown = (selector: string) => rects(selector).map(rect => rect.bottom);
      // Stage FIX (Relief 20:31 #2): the Code view's small stage counts too, so the sheet leaves it free to tap.
      // The Owner 27 Oct 21:15: a Python lesson has no task nav, so the sheet stays under the sticky action bar, and at half
      // it opens as the half sheet from the screen's middle.
      // REWORK (Relief 31 Oct 07:02): with the task card on top, the action bar is the page's foot, so the sheet grows from
      // under the card and the stage and stands on the bar, never over Check and Next.
      const footBar = rects('.lesson-card').length ? rects('.py-bar.lesson-band')[0] : undefined;
      const navs = footBar ? [] : shown('.py-tasknav');
      const nav = footBar ? Math.max(0, ...shown('.lesson-card'), ...shown('.py-header')) : navs.length ? Math.max(...navs) : Math.max(0, ...shown('.py-bar'));
      const lowest = navs.length || footBar ? Math.max(nav, ...shown(anchor), ...shown('.pc-mini')) : Math.max(nav, Math.round(window.innerHeight / 2) - 8);
      const panes = rects('.py-panes').length > 0;
      const floor = footBar ? Math.min(window.innerHeight, Math.round(footBar.top) - 8) : panes ? Math.min(window.innerHeight, ...rects('.pc-run-row').map(rect => rect.top).filter(each => each > lowest)) : window.innerHeight;
      const folds = box.hasAttribute('data-folded');
      const tall = folds ? box.offsetHeight : panel.scrollHeight + panel.offsetHeight - panel.clientHeight;
      // R3.4 (Relief R3.3 P3): a block lesson's other steps under 1024 have no panes, but the tab on arrival is theirs too.
      // Stage round 3 (Relief 01:47): the sheet's head (border, padding, the 44px toggle row; 60px on the plain sheet) sits
      // over the panel, so 120px of panel need the head's height too; the panel itself is held to the rest (pysteps.css).
      const tooShort = lowest + 8 + SHEET_HEAD + 120 + 8 > floor;
      const tight = panes ? tooShort : (!!latched.current && latched.current.key === current.current) || tooShort;
      // Python's first measurement includes the inline verdict in the action bar. Once fixed, the bar shrinks;
      // do not keep that temporary lack of room latched as a strip (the block task-nav latch is still needed).
      if (tight && !panes && (navs.length || footBar)) latched.current = { key: current.current };
      setCramped(tight);
      setFoot(Math.round(floor));
      setTop(Math.max(12, Math.round(Math.max(nav + 8, bigNow.current || folds ? 0 : Math.min(lowest + 8, floor - SHEET_HEAD - Math.min(tall, 120))))));
    };
    place();
    window.addEventListener('scroll', place, { capture: true, passive: true });
    window.addEventListener('resize', place);
    const watch = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(place);
    watch?.observe(host);
    // A pane switch or a new verdict body changes what the panel must clear; so does a Run that adds the replay, or a pane
    // switch that shows or hides the stage, in the game slot (R2.1, Relief 03:59 P2 2: the host's own size stays the same).
    // R3.1: the slot keeps the replay's and the sentence's rows before a Run, so their arrival is seen as added nodes.
    // R3.4 (Relief R3.3 P2-1): a pane switch moves the Run row (the foot) with no size change, so the pane is watched too.
    const added = anchor && typeof MutationObserver !== 'undefined' ? new MutationObserver(place) : null;
    if (anchor) { watch?.observe(panel); watch?.observe(box); host.querySelectorAll('.pc-game-slot').forEach(slot => { watch?.observe(slot); added?.observe(slot, { childList: true, subtree: true }); }); added?.observe(host, { attributes: true, attributeFilter: ['data-pane'] }); }
    // Stage FIX round 2 (Relief 01:00, phone TH lesson 4): the blocks settling after a verdict (Blockly sizes itself late)
    // move the Run row with no change in the player's size, so the editor is watched and the tray placed again a frame later.
    if (anchor) host.querySelectorAll('.pc-editor').forEach(editor => watch?.observe(editor));
    let late = anchor && typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => { late = requestAnimationFrame(place); }) : 0;
    placed.current = place;
    return () => { if (late) cancelAnimationFrame(late); placed.current = null; window.removeEventListener('scroll', place, { capture: true }); window.removeEventListener('resize', place); watch?.disconnect(); added?.disconnect(); };
  }, [box, tone, anchor]);
  // Folding or opening changes what is measured (the tab or the panel), so the tray is placed again at once. So does a new
  // verdict (the Owner 26 Oct 17:38, "sometime misplace"): a second one with the same tone kept the first one's tab latch
  // and top until the next scroll or resize.
  useEffect(() => { placed.current?.(); }, [open, verdictKey, big]);
  const side = top !== null;
  // The verdict scrolls past its cap (a long reason or rescue): then Tab reaches it, as a status box named by its words.
  const [verdictEl, setVerdictEl] = useState<HTMLDivElement | null>(null);
  const verdictRef = useCallback((el: HTMLDivElement | null) => {
    setVerdictEl(el);
    if (typeof statusRef === 'function') statusRef(el); else if (statusRef) (statusRef as { current: HTMLDivElement | null }).current = el;
  }, [statusRef]);
  const verdictScrolls = useScrollStop(verdictEl, verdictKey);
  const mark = tone && <span key={beat.current.n} className="py-verdict-mark" aria-hidden="true">{tone === 'right' ? <Check size={18} strokeWidth={3}/> : tone === 'shown' ? <Eye size={18} strokeWidth={3}/> : <X size={18} strokeWidth={3}/>}</span>;
  // Outside the live region, so growing it is not read as news; the button keeps focus and names the way back.
  const tools = tone && open && words && (mode === 'sheet'
    ? <button type="button" className="trace-btn py-tray-grow" onClick={() => setGrown(big ? null : { key: verdictKey })}>
        {big ? <ChevronDown size={18} aria-hidden="true"/> : <ChevronUp size={18} aria-hidden="true"/>}{big ? words.smaller : words.bigger}</button>
    : null);
  const toggle = tone && <button type="button" className="trace-btn py-tray-toggle" aria-expanded={open} aria-controls={id} onClick={() => { if (open) setHandled({ key: verdictKey }); setFolded(open ? { key: verdictKey } : null); setOpened(open ? null : { key: verdictKey }); }}>
    {!side ? <><ChevronDown size={18} aria-hidden="true"/>{open ? hide : show}</>
      : mode === 'sheet' ? (open ? <><ChevronDown size={20} aria-hidden="true"/>{hide}</> : <>{mark}<span>{tab}</span><span className="py-tray-sr"> · {show}</span><ChevronUp size={20} aria-hidden="true"/></>)
      : open ? <><ChevronRight size={20} aria-hidden="true"/>{mode === 'side' ? <span className="py-tray-sr">{hide}</span> : hide}</>
      : <><ChevronLeft size={20} aria-hidden="true"/>{mark}<span>{tab}</span><span className="py-tray-sr"> · {show}</span></>}
  </button>;
  return (
    <div ref={setBox} className="py-tray" data-verdict={tone} data-react={reacts} data-folded={!open || undefined} data-side={side || undefined} data-place={side && mode || undefined} data-drawer={side && drawer || undefined} data-big={mode === 'sheet' && big || undefined} data-plain={!!reason || undefined} style={side ? { ['--tray-top' as string]: `${top}px`, ...(foot === null ? {} : { ['--tray-foot' as string]: `${foot}px` }), ...(mode === 'side' && col ? { ['--tray-right' as string]: `${col.right}px`, ['--tray-w' as string]: `${col.width}px` } : {}) } as CSSProperties : undefined}>
      <div ref={verdictRef} tabIndex={verdictScrolls ? 0 : -1} className="py-verdict" data-verdict={tone} role="status" aria-live="polite">
        {problem}
        {tone && open && friend && !reason && <span key={beat.current.n} className="py-verdict-friend" aria-hidden="true">{friend}</span>}
        {tone && <p className="py-verdict-line">{mark}{label}</p>}
        {tone && reason && <div className="py-verdict-say">
          {open && friend && <span key={beat.current.n} className="py-verdict-friend" aria-hidden="true">{friend}</span>}
          <p className="py-verdict-bubble">{reason}</p>
        </div>}
        {tone && <div id={id} className="py-tray-body" hidden={!open}>{detail}</div>}
      </div>
      {/* Relief card 5 m-1: one DOM order (verdict, Hide, the tool) so Tab after a Check reaches Hide; CSS places them. */}
      {toggle}{tools}
      {/* The Owner 30 Oct 20:23/20:27: the side card and the sheet both have Next, outlined; the bar's Next on top is the solid one. */}
      {tone === 'right' && open && mode && next && <button type="button" className="trace-btn py-tray-next" onClick={next.onClick}>{next.label}<ChevronRight size={20} aria-hidden="true"/></button>}
      {/* The Owner 30 Oct 20:23 (Relief 31 Oct 00:38 a): once the lesson is finished, the tray goes on to the next lesson too. */}
      {tone === 'right' && open && mode && lesson}
    </div>
  );
}

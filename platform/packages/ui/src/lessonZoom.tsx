// Focus toggle + tap-to-zoom viewer (C2, Owner 20 Nov): shared kit pieces for every lesson template.
// Focus hides the game zone so content and choices fill the page, with a clear way back ("Show the game").
// ZoomViewer opens a picture or code block full-screen on tap/click, closes on Esc, backdrop tap or Close button,
// and returns focus to the trigger. Every word comes in as a prop; the kit holds no copy.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** Keep Tab inside the modal, including a view whose contents have no interactive controls. */
export function containZoomTab(event: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>, dialog: HTMLElement) {
  if (event.key !== 'Tab') return;
  const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
    .filter(el => !el.closest('[hidden], [inert]') && el.getClientRects().length > 0);
  const first = controls[0]; const last = controls.at(-1);
  const active = dialog.ownerDocument.activeElement;
  if (!first) { event.preventDefault(); dialog.focus(); }
  else if (!dialog.contains(active) || active === dialog || (event.shiftKey ? active === first : active === last)) {
    event.preventDefault(); (event.shiftKey ? last : first)?.focus();
  }
}
import './lessonZoom.css';

export interface FocusToggleProps {
  focused: boolean;
  onToggle: () => void;
  /** Label when the game is shown ("Focus" / "โฟกัส"). */
  focusLabel: string;
  /** Label when the game is hidden ("Show the game" / "แสดงเกม"). */
  showGameLabel: string;
  focusIcon?: ReactNode;
  showGameIcon?: ReactNode;
}
/** One labelled 48 px button that hides or brings back the game zone. */
export function FocusToggle({ focused, onToggle, focusLabel, showGameLabel, focusIcon, showGameIcon }: FocusToggleProps) {
  return <button type="button" className="kit-focus-btn" aria-pressed={focused} onClick={onToggle}>
    <span className="kit-focus-icon" aria-hidden="true">{focused ? showGameIcon : focusIcon}</span>
    <span className="kit-focus-label">{focused ? showGameLabel : focusLabel}</span>
  </button>;
}

export interface ZoomViewerProps {
  /** Accessible name of the trigger button ("Zoom picture" / "ขยายรูป"). */
  zoomLabel: string;
  /** Accessible name of the close button ("Close" / "ปิด"). */
  closeLabel: string;
  /** Optional title shown at the top of the zoomed view. */
  title?: ReactNode;
  /** Optional icon inside the small zoom badge on the trigger. */
  zoomIcon?: ReactNode;
  closeIcon?: ReactNode;
  /** The content shown inline and inside the zoomed dialog (or pass `zoomed` for a larger/unclipped copy). */
  children: ReactNode;
  zoomed?: ReactNode;
  /** 'wrap' (default): the whole picture is the button. 'button': content stays outside the button (use for content
   * that is itself focusable or scrollable, e.g. a long code block) and a separate labelled 48 px Zoom button opens it. */
  trigger?: 'wrap' | 'button';
}
/** Wraps a picture or code block so tapping it opens a full-screen viewer; Esc, backdrop or Close returns focus. */
export function ZoomViewer({ zoomLabel, closeLabel, title, zoomIcon, closeIcon, children, zoomed, trigger = 'wrap' }: ZoomViewerProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      closeRef.current?.focus();
      const dialog = dialogRef.current;
      if (!dialog) return;
      const doc = dialog.ownerDocument;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') { e.preventDefault(); setOpen(false); }
        else containZoomTab(e, dialog);
      };
      const onFocus = (e: FocusEvent) => { if (!dialog.contains(e.target as Node)) closeRef.current?.focus(); };
      const siblings = Array.from(doc.body.children).filter(el => el !== dialog) as HTMLElement[];
      const previous = siblings.map(el => ({ el, inert: el.inert }));
      previous.forEach(({ el }) => { el.inert = true; });
      const overflow = doc.body.style.overflow;
      doc.body.style.overflow = 'hidden';
      doc.addEventListener('keydown', onKey);
      doc.addEventListener('focusin', onFocus);
      return () => {
        doc.removeEventListener('keydown', onKey);
        doc.removeEventListener('focusin', onFocus);
        previous.forEach(({ el, inert }) => { el.inert = inert; });
        doc.body.style.overflow = overflow;
      };
    }
    if (wasOpen.current) { wasOpen.current = false; triggerRef.current?.focus(); }
  }, [open]);

  return <>
    {trigger === 'button'
      ? <div className="kit-zoom-wrap" data-trigger="button">
        {children}
        <button ref={triggerRef} type="button" className="kit-zoom-open" onClick={() => setOpen(true)}>
          {zoomIcon && <span className="kit-zoom-open-icon" aria-hidden="true">{zoomIcon}</span>}<span>{zoomLabel}</span>
        </button>
      </div>
      : <div className="kit-zoom-wrap">
        <button ref={triggerRef} type="button" className="kit-zoom-trigger" aria-label={zoomLabel} onClick={() => setOpen(true)}>
          {children}
          <span className="kit-zoom-badge" aria-hidden="true">{zoomIcon}<span>{zoomLabel}</span></span>
        </button>
      </div>}
    {open && createPortal(<div ref={dialogRef} tabIndex={-1} className="kit-zoom-backdrop" role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : zoomLabel}
      onClick={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="kit-zoom-sheet">
        <header className="kit-zoom-head">
          {title ? <h2 id={titleId} className="kit-zoom-title">{title}</h2> : <span />}
          <button ref={closeRef} type="button" className="kit-zoom-close" aria-label={closeLabel} onClick={() => setOpen(false)}>
            {closeIcon && <span aria-hidden="true">{closeIcon}</span>}
            <span>{closeLabel}</span>
          </button>
        </header>
        {/* A tab stop so a keyboard can scroll a long picture or code block with the arrow keys. */}
        <div className="kit-zoom-body" tabIndex={0} role="region" aria-labelledby={title ? titleId : undefined} aria-label={title ? undefined : zoomLabel}>{zoomed ?? children}</div>
      </div>
    </div>, document.body)}
  </>;
}

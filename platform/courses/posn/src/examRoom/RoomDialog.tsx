import { useId, useLayoutEffect, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { Locale } from '../types.ts';

// A second tap must not fall through a dismissed sheet or confirm and advance in one gesture.
export function useTapGuard() {
  const until = useRef(0);
  const arm = () => { until.current = Date.now() + 350; };
  const capture = (event: MouseEvent) => {
    if (event.detail > 0 && Date.now() < until.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const key = (event: KeyboardEvent) => {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) {
      event.preventDefault();
    }
  };
  return { arm, capture, key };
}

const focusable = 'button:enabled,select:enabled,a[href],textarea:enabled,input:enabled,summary,[tabindex="0"],[contenteditable="true"]';
const overlay = (el: Element) => el.closest('.blocklyWidgetDiv,.blocklyDropDownDiv,.blocklyTooltipDiv');

export function RoomDialog({ title, locale, children, onClose, practice = false, fullscreen = false, onEscape, headerAction, subtitle }: {
  title: string;
  locale: Locale;
  children: ReactNode;
  onClose: () => void;
  practice?: boolean;
  fullscreen?: boolean;
  onEscape?: () => void;
  headerAction?: ReactNode;
  subtitle?: ReactNode;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const escape = useRef(onEscape);
  escape.current = onEscape;

  useLayoutEffect(() => {
    const panel = root.current!;
    const opener = document.activeElement;
    const scroll = document.documentElement.style.overflow;
    const behind = Array.from(document.body.children).filter((el): el is HTMLElement =>
      el instanceof HTMLElement && el !== panel && !el.inert && !overlay(el));
    behind.forEach(el => { el.inert = true; });
    document.documentElement.style.overflow = 'hidden';
    dismiss.current?.focus();
    const key = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || (event.target instanceof Element && overlay(event.target))) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        if (escape.current) escape.current();
        else close.current();
      }
      if (event.key !== 'Tab') return;
      const fields = Array.from(panel.querySelectorAll<HTMLElement>(focusable))
        .filter(el => !el.closest('[inert]') && !el.closest('details:not([open]) > :not(summary)'));
      const first = fields[0], last = fields.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Element && !panel.contains(event.target) && !overlay(event.target)) dismiss.current?.focus();
    };
    document.addEventListener('keydown', key);
    document.addEventListener('focusin', focus);
    return () => {
      document.removeEventListener('keydown', key);
      document.removeEventListener('focusin', focus);
      behind.forEach(el => { el.inert = false; });
      document.documentElement.style.overflow = scroll;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return createPortal(<div className="hk-overlay" lang={locale} ref={root}
    data-fullscreen={fullscreen ? 'true' : undefined}
    onClick={event => { if (event.currentTarget === event.target) onClose(); }}>
    <section className="hk-panel" role="dialog" aria-modal="true" aria-labelledby={id}
      data-practice={practice ? 'true' : undefined}
      data-fullscreen={fullscreen ? 'true' : undefined}>
      <header>
        <div className="hk-panel-title">
          <h2 id={id}>{practice && <span aria-hidden="true">&lt;/&gt; </span>}{title}</h2>
          {subtitle}
        </div>
        <div className="hk-panel-head-actions">
          {headerAction}
          <button type="button" className="hk-close" ref={dismiss} onClick={onClose}
            aria-label={locale === 'en' ? 'Close' : 'ปิด'}>
            <X aria-hidden="true"/>
          </button>
        </div>
      </header>
      {children}
    </section>
  </div>, document.body);
}
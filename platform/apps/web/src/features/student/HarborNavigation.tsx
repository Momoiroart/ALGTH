import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Menu } from 'lucide-react';
import './harbor-navigation.css';

const COMPACT = '(max-width: 1050px)';

export function HarborNavigation({ label, currentLabel, children }: {
  label: string;
  currentLabel: string;
  children: ReactNode;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const links = useRef<HTMLElement>(null);

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const compact = window.matchMedia(COMPACT);
    const onResize = () => {
      const focused = document.activeElement;
      if (compact.matches && links.current?.contains(focused)) toggle.current?.focus();
      if (!compact.matches && focused === toggle.current) {
        links.current?.querySelector<HTMLElement>('[aria-current="page"]')?.focus();
      }
      setOpen(false);
    };
    compact.addEventListener('change', onResize);
    return () => compact.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (event.target instanceof Node && root.current?.contains(event.target)) return;
      if (links.current?.contains(document.activeElement)) toggle.current?.focus({ preventScroll: true });
      setOpen(false);
    };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [open]);

  useEffect(() => { setOpen(false); }, [currentLabel]);

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    setOpen(false);
    toggle.current?.focus();
  }

  return <div className="harbor-nav" ref={root}
    onBlur={event => {
      if (open && event.relatedTarget && !root.current?.contains(event.relatedTarget)) setOpen(false);
    }}>
    <button ref={toggle} type="button" className="harbor-nav-toggle" aria-controls={id}
      aria-expanded={open} aria-label={`${currentLabel} · ${label}`}
      onClick={() => setOpen(previous => !previous)} onKeyDown={closeOnEscape}>
      <Menu size={22} aria-hidden="true"/><span>{currentLabel}</span>
    </button>
    <nav ref={links} id={id} className="harbor-nav-links" aria-label={label}
      data-open={open || undefined} onKeyDown={closeOnEscape}
      onClick={event => {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        if (!open || !link || link.getAttribute('aria-disabled') === 'true') return;
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }}>
      {children}
    </nav>
  </div>;
}

import type { ReactNode } from 'react';
import './repeatCount.css';

// The UI package has no lucide-react dependency (the cloud build installs it alone), so the icons come in as props.
// These plain marks only stand in when a caller passes none.
const fallback = (kind: 'minus' | 'plus') => <svg aria-hidden="true" data-icon={kind} viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round">
  <path d={kind === 'minus' ? 'M6 12h12' : 'M12 6v12M6 12h12'} />
</svg>;

export interface RepeatCountControlProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  decreaseIcon?: ReactNode;
  increaseIcon?: ReactNode;
  disabled?: boolean;
}
/** Presentation-only count editor. The caller owns localization, persistence and action semantics. */
export function RepeatCountControl({ value, onChange, label, decreaseLabel, increaseLabel, decreaseIcon, increaseIcon, disabled = false }: RepeatCountControlProps) {
  const change = (next: number) => {
    const bounded = Math.max(1, Math.min(12, next));
    if (!disabled && bounded !== value) onChange(bounded);
  };
  return <div className="kit-repeat-count" role="group" aria-label={label} onKeyDown={event => {
    if (disabled) return;
    const next = event.key === 'ArrowUp' || event.key === 'ArrowRight' ? value + 1
      : event.key === 'ArrowDown' || event.key === 'ArrowLeft' ? value - 1
        : event.key === 'Home' ? 1 : event.key === 'End' ? 12 : null;
    if (next !== null) { event.preventDefault(); event.stopPropagation(); change(next); }
    // Native button activation handles Space/Enter; never let stage shortcuts consume these keys.
    else if (event.key === ' ' || event.key === 'Enter') event.stopPropagation();
  }}>
    <button type="button" className="kit-repeat-count-button" aria-label={decreaseLabel} disabled={disabled} aria-disabled={value <= 1 || undefined} onClick={() => change(value - 1)}>{decreaseIcon ?? fallback('minus')}</button>
    <output aria-live="polite" aria-atomic="true" aria-label={`${label}: ${value}`}>{value}</output>
    <button type="button" className="kit-repeat-count-button" aria-label={increaseLabel} disabled={disabled} aria-disabled={value >= 12 || undefined} onClick={() => change(value + 1)}>{increaseIcon ?? fallback('plus')}</button>
  </div>;
}

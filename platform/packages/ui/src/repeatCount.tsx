import { Minus, Plus } from 'lucide-react';
import './repeatCount.css';

export interface RepeatCountControlProps {
  value: number;
  onChange: (value: number) => void;
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  disabled?: boolean;
}
/** Presentation-only count editor. The caller owns localization, persistence and action semantics. */
export function RepeatCountControl({ value, onChange, label, decreaseLabel, increaseLabel, disabled = false }: RepeatCountControlProps) {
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
    <button type="button" aria-label={decreaseLabel} disabled={disabled} aria-disabled={value <= 1 || undefined} onClick={() => change(value - 1)}><Minus aria-hidden="true" strokeWidth={2.25}/></button>
    <output aria-live="polite" aria-atomic="true" aria-label={`${label}: ${value}`}>{value}</output>
    <button type="button" aria-label={increaseLabel} disabled={disabled} aria-disabled={value >= 12 || undefined} onClick={() => change(value + 1)}><Plus aria-hidden="true" strokeWidth={2.25}/></button>
  </div>;
}

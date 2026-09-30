import type { ReactNode, RefObject } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuthCopy } from './AuthProvider';
import { MIN_PASSWORD_LENGTH, passwordStrength, strengthMeterValue } from './password';

/**
 * The new-password boxes shared by the pupil's first password (FirstPasswordPage) and the staff page
 * (StaffPasswordPage, C4): the new password with its rule and length meter, the second box, and one show/hide button
 * for both (the staff page's current password has its own button in its row).
 *
 * UI/UX Pro Max forms rules: each message sits directly under its box (error-placement) as a role="alert" given by
 * the page, the box is marked aria-invalid and points at the message (aria-describedby), the rule is shown before
 * typing (input-helper-text), and the meter says its state in words, not only by colour (color-not-only). The show
 * button is a toggle with one fixed name and aria-pressed (APG: the name of a toggle button does not change); its icon
 * shows the state. Phone keyboards must not change a password: no capital letter, no autocorrect, no spell check,
 * also while it shows as text.
 */
export function PasswordFields({
  newLabel, confirmLabel, toggleLabel, password, confirm, show, errorField, errorId, message, onEdit, onToggleShow, passwordInput, confirmInput,
}: {
  newLabel: string; confirmLabel?: string; toggleLabel?: string; password: string; confirm: string; show: boolean;
  /** The box the current message belongs to, if any. */
  errorField: string | null; errorId: string; message: (at: 'password' | 'confirm') => ReactNode;
  onEdit: (box: 'password' | 'confirm', value: string) => void; onToggleShow: () => void;
  passwordInput: RefObject<HTMLInputElement | null>; confirmInput: RefObject<HTMLInputElement | null>;
}) {
  const t = useAuthCopy();
  const strength = passwordStrength(password);
  const strengthWord = strength === 'empty' ? '' : t.strength[strength];
  return <>
    <label htmlFor="new-password">{newLabel}</label>
    <input ref={passwordInput} id="new-password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} type={show ? 'text' : 'password'} value={password} onChange={event => onEdit('password', event.target.value)} required minLength={MIN_PASSWORD_LENGTH} aria-invalid={errorField === 'password' || undefined} aria-describedby={errorField === 'password' ? `${errorId} password-help` : 'password-help'}/>
    {message('password')}
    <small id="password-help">{t.passwordHint}</small>
    {/* By length only: red below the minimum, amber when long enough, green when nice and long, red again when
        too long for the system. The word is also the meter's value text, so it is not read as a percentage. */}
    <meter min={0} max={3} low={2} high={2.5} optimum={3} value={strengthMeterValue[strength]} aria-label={t.strengthLabel} aria-valuetext={strengthWord || undefined}/>
    <small className="auth-strength" aria-live="polite">{strengthWord}</small>
    <label htmlFor="confirm-password">{confirmLabel ?? t.confirm}</label>
    <input ref={confirmInput} id="confirm-password" autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} type={show ? 'text' : 'password'} value={confirm} onChange={event => onEdit('confirm', event.target.value)} required aria-invalid={errorField === 'confirm' || undefined} aria-describedby={errorField === 'confirm' ? errorId : undefined}/>
    {message('confirm')}
    <button type="button" className="auth-toggle" aria-pressed={show} onClick={onToggleShow}>{show ? <EyeOff size={18} aria-hidden="true"/> : <Eye size={18} aria-hidden="true"/>}<span>{toggleLabel ?? t.show}</span></button>
  </>;
}

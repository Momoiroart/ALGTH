import { useId, useRef } from 'react';
import { headingFonts, useHeadingFont, type HeadingFont } from '../../lib/headingFonts';
import { useAuthCopy } from '../auth/AuthProvider';
import './heading-font.css';

export function HeadingFontPreferences({ userId }: { userId: string }) {
  const t = useAuthCopy(); const id = useId(); const select = useRef<HTMLSelectElement>(null);
  const { choice, applied, status, temporary } = useHeadingFont(userId);
  return <fieldset className="heading-font-preferences" aria-describedby={`${id}-hint`}>
    <legend>{t.headingFont}</legend><p id={`${id}-hint`}>{t.headingFontHint}</p>
    <label htmlFor={`${id}-choice`}>{t.headingFontChoice}</label>
    <select ref={select} id={`${id}-choice`} value={choice} data-cue="select" onChange={event => headingFonts.set(userId, event.target.value as HeadingFont)}>
      <option value="nunito">{t.headingNunito}</option><option value="mitr">{t.headingMitr}</option>
    </select>
    <div role="group" aria-label={t.headingPreview}><p className="heading-font-preview" data-font={applied}>{t.headingSample}</p></div>
    <p role={status === 'error' ? 'alert' : 'status'}>{status === 'loading' || status === 'unloaded' ? t.headingLoading : status === 'error' ? t.headingFailed : temporary ? t.headingTemporary : t.headingReady}</p>
    {status === 'error' && <button type="button" onClick={() => { select.current?.focus(); void headingFonts.ensureMitr(); }}>{t.headingRetry}</button>}
  </fieldset>;
}

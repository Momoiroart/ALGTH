import { useAuth } from '../../auth/AuthProvider';
import { classSetupEn } from '../../../i18n/class-setup.en';
import { classSetupTh } from '../../../i18n/class-setup.th';
import './family-match.css';

/** Shown on the first row of a family whose email is already a family here: children count only, never names. */
export function FamilyMatchNotice({ email, count, joined, onUse, onNew }: {
  email: string; count: number; joined: boolean; onUse: () => void; onNew: () => void;
}) {
  const copy = useAuth().locale === 'en' ? classSetupEn : classSetupTh;
  return <div className="family-match" role="group" aria-label={copy.matchNotice(email, count)}>
    <p>{joined ? copy.matchJoined(email) : copy.matchNotice(email, count)}</p>
    <div className="family-match-actions">
      {!joined && <button type="button" className="family-match-use" onClick={onUse}>{copy.useFamily}</button>}
      <button type="button" onClick={onNew}>{copy.notThisFamily}</button>
    </div>
  </div>;
}

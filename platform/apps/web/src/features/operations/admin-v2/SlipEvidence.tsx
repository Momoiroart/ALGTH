import type { AdminSlip } from '../../slips/api';
import { slipDate } from '../../slips/copy';
import { schoolSlipsEn, schoolSlipsTh } from './school-slips.i18n';

export function SlipEvidence({ slip, rows, locale }: { slip: AdminSlip; rows: AdminSlip[]; locale: 'en' | 'th' }) {
  const copy = locale === 'th' ? schoolSlipsTh : schoolSlipsEn;
  const check = slip.check;
  const earlier = check?.reused_of ? rows.find(row => row.id === check.reused_of) : undefined;
  return <div className="school-slip-evidence">
    <h5>{copy.evidence}</h5>
    {!check && <p>{copy.noCheck}</p>}
    <dl><div><dt>{copy.amount}</dt><dd>{check?.amount == null ? copy.unknown : new Intl.NumberFormat(locale, { style: 'currency', currency: 'THB' }).format(check.amount)}</dd></div>
      <div><dt>{copy.transferred}</dt><dd>{check?.transferred_at && Number.isFinite(Date.parse(check.transferred_at)) ? slipDate(check.transferred_at, locale) : copy.unknown}</dd></div></dl>
    {check?.reused_of && <div><h5>{copy.earlier}</h5><p>{earlier ? `${earlier.parent_name} · ${slipDate(earlier.uploaded_at, locale)}` : copy.missingEarlier}</p></div>}
    <h5>{copy.file}</h5><p>{copy.fileHelp}</p>
  </div>;
}

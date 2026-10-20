import type { ReactNode } from 'react';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { schoolBoardEn, schoolBoardTh } from './school-board.i18n';

export function SchoolBoardHeader({ id, locale, toolbar, branches, branch, onBranchChange, lens, onLensChange, comfortable, onComfortableChange, records, issues, approved }: {
  id: string; locale: 'en' | 'th'; toolbar?: ReactNode; branches: { key: string; name: string }[];
  branch: string; onBranchChange: (value: string) => void;
  lens: 'rooms' | 'teachers'; onLensChange: (value: 'rooms' | 'teachers') => void;
  comfortable: boolean; onComfortableChange: (value: boolean) => void;
  records?: number; issues?: number; approved?: number;
}) {
  const copy = locale === 'th' ? adminBoardTh : adminBoardEn;
  const text = locale === 'th' ? schoolBoardTh : schoolBoardEn;
  return <header className="school-board-header">
    <h2 className="school-board-title" id={id}>{copy.title}</h2>{toolbar}
    <label className="school-board-branch">{copy.branch}<select value={branch} onChange={event => onBranchChange(event.target.value)}><option value="">{copy.allBranches}</option>
      {branches.map(value => <option key={value.key} value={value.key}>{value.name || copy.unassignedRoom}</option>)}
    </select></label>
    <div className="school-board-tools">
      <div className="school-board-segments school-board-lens" role="group" aria-label={text.lens}>{(['teachers', 'rooms'] as const).map(value => <button type="button" key={value} aria-pressed={lens === value} onClick={() => onLensChange(value)}>{text[value]}</button>)}</div>
      <div className="school-board-segments school-board-density" role="group" aria-label={text.density}>{[false, true].map(value => <button type="button" key={String(value)} aria-pressed={comfortable === value} onClick={() => onComfortableChange(value)}>{value ? text.comfortable : text.overview}</button>)}</div>
      {records !== undefined && <span className="school-board-count">{records} {text.all}
        {issues !== undefined && <> · {issues > 0 ? `${text.needsAction} ${issues}` : text.allClear}</>}
        {!!approved && <> · {text.approved} {approved}</>}
      </span>}
    </div>
  </header>;
}

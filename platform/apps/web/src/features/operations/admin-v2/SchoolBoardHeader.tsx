import type { ReactNode } from 'react';
import { adminBoardEn, adminBoardTh } from '../../../i18n/admin-v2';
import { schoolBoardEn, schoolBoardTh } from './school-board.i18n';
import { branchCompareEn, branchCompareTh } from './branch-compare.i18n';
import type { BranchKeys } from './branchCompareModel';

export function SchoolBoardHeader({ id, locale, toolbar, branches, branch, onBranchChange, lens, onLensChange, comfortable, onComfortableChange, records, issues, approved }: {
  id: string; locale: 'en' | 'th'; toolbar?: ReactNode; branches: { key: string; name: string }[];
  /** Selected branch keys; empty means all branches. */
  branch: BranchKeys; onBranchChange: (value: string[]) => void;
  lens: 'rooms' | 'teachers'; onLensChange: (value: 'rooms' | 'teachers') => void;
  comfortable: boolean; onComfortableChange: (value: boolean) => void;
  records?: number; issues?: number; approved?: number;
}) {
  const copy = locale === 'th' ? adminBoardTh : adminBoardEn;
  const text = locale === 'th' ? schoolBoardTh : schoolBoardEn;
  const compare = locale === 'th' ? branchCompareTh : branchCompareEn;
  // Chips, not a dropdown: any mix of branches can be compared on one board (Owner 21 Oct 22:58).
  const toggle = (key: string) => onBranchChange(branch.includes(key) ? branch.filter(value => value !== key) : [...branch, key]);
  return <header className="school-board-header">
    <h2 className="school-board-title" id={id}>{copy.title}</h2>{toolbar}
    <div className="school-board-branch" role="group" aria-label={compare.branches}>
      <button type="button" aria-pressed={!branch.length} onClick={() => onBranchChange([])}>{copy.allBranches}</button>
      {branches.map(value => <button type="button" key={value.key} data-branch={value.key} aria-pressed={branch.includes(value.key)} onClick={() => toggle(value.key)}>{value.name || copy.unassignedRoom}</button>)}
      {branch.length === 1 && branches.length > 1 && <small>{compare.addToCompare}</small>}
    </div>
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

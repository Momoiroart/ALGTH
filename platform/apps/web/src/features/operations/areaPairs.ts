import { teacherIncomeShown } from './classFacts';

/**
 * Owner 14b (10 Nov, plan G-14b-2): a person who is both admin and teacher works in one area at a time.
 * The area comes from the address only: /admin… is Office, every other staff page (/teach…) is Teaching.
 * Office is never guessed, so an unknown page never loads office data.
 */
export type Area = 'office' | 'teaching';

export const OFFICE_HOME = '/admin';
export const TEACHING_HOME = '/teach';

const isUnder = (path: string, root: string) => path === root || path.startsWith(`${root}/`);

export function areaOf(path: string): Area {
  return isUnder(path, OFFICE_HOME) ? 'office' : 'teaching';
}

/** The page segment after /admin or /teach ('' for the area's home). Trailing slashes are ignored. */
const pageOf = (path: string) => path.split('/').filter(Boolean)[1] ?? '';

// Office page → Teaching page. Pages without a pair (families, queue, courses, audit, imports,
// history, fees, registrations, the Office home…) open the Teaching home.
const officeToTeaching: Record<string, string> = {
  today: TEACHING_HOME,
  calendar: `${TEACHING_HOME}/calendar`,
  classes: `${TEACHING_HOME}/classes`,
  logs: `${TEACHING_HOME}/logs`,
};
// Teaching page → Office page. Anything else opens the Office home.
const teachingToOffice: Record<string, string> = {
  '': `${OFFICE_HOME}/today`,
  calendar: `${OFFICE_HOME}/calendar`,
  classes: `${OFFICE_HOME}/classes`,
  logs: `${OFFICE_HOME}/logs`,
  income: `${OFFICE_HOME}/pay`,
};
// Only the Accounts part of Classes exists in both areas.
const keptHashes = new Set(['#accounts']);

/**
 * One href for the area switcher: the paired page (plus #accounts on Classes), or the other area's home.
 * Teacher income is shown only where the school turned it on; without it Pay leads to the Teaching home.
 */
export function pairedPath(path: string, hash: string, toArea: Area, incomeShown = teacherIncomeShown()): string {
  const from = areaOf(path);
  if (from === toArea) return `${path}${hash}`;
  const page = pageOf(path);
  let target: string;
  if (toArea === 'teaching') {
    target = page === 'pay' ? (incomeShown ? `${TEACHING_HOME}/income` : TEACHING_HOME) : officeToTeaching[page] ?? TEACHING_HOME;
  } else {
    // A /teach page only counts when the address really starts with /teach.
    target = isUnder(path, TEACHING_HOME) ? teachingToOffice[page] ?? OFFICE_HOME : OFFICE_HOME;
  }
  const keep = keptHashes.has(hash) && target.endsWith('/classes');
  return keep ? `${target}${hash}` : target;
}

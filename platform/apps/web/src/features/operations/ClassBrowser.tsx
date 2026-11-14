import { ClassArchiveGroups } from './ClassArchiveGroups';
import { archiveOrder } from './classArchiveModel';
import { bangkokToday } from './domain';
import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { useOpsCopy, type OpsData, type Row } from './useOps';
import { weeklyText } from './classFacts';
import { branchCounts, classPage, classStatus, CLASS_PAGE_SIZE, filterBrowserClasses, NO_BRANCH, NO_TEACHER, NO_BROWSER_FILTER, type BrowserFilter } from './classBrowserModel';
import { classBrowserEn } from '../../i18n/class-browser.en';
import { classBrowserTh } from '../../i18n/class-browser.th';
import { classDetailsEn } from '../../i18n/class-details.en';
import { classDetailsTh } from '../../i18n/class-details.th';
import './class-browser.css';
import './admin-v2/class-table.css';
import { operationalCourseFor } from './operationalCourses';
import { useCourseCopy } from './CourseCatalogWorkspace';
import { dateRange } from './classFacts';
import { classRegisterEn } from '../../i18n/class-register.en';
import { classRegisterTh } from '../../i18n/class-register.th';
import { registerPageEn, registerPageTh } from './admin-v2/catalog-pages.i18n';
import { classPageEn, classPageTh } from './admin-v2/class-page.i18n';
import { longEnded, type MeetingDates } from './admin-v2/classAttention';
import { CourseChip, meetingSpanText, nextMeetingText, runningCounts, ScrollRegion, TeacherChip } from './admin-v2/ClassRowParts';

export function ClassBrowser({ classes: all, data, filter, onFilter, selected, browsing, onOpen, searchRef, preview = false, meetings }: {
  preview?: boolean; meetings?: ReadonlyMap<string, MeetingDates>;
  classes: Row[]; data: OpsData; filter: BrowserFilter; onFilter: (filter: BrowserFilter) => void;
  selected?: Row; browsing: boolean; onOpen: (id: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
}) {
  const { locale } = useAuth(), ops = useOpsCopy(), copy = locale === 'en' ? classBrowserEn : classBrowserTh;
  const detailCopy = locale === 'en' ? classDetailsEn : classDetailsTh;
  const ids = useId(), courseCopy = useCourseCopy();
  const today = bangkokToday();
  // Card a3-classes: the new list hides classes that ended more than 90 days ago; the register keeps them.
  const classes = preview ? all.filter(row => !longEnded(row, today)) : all;
  const rp = locale === 'en' ? registerPageEn : registerPageTh, pc = locale === 'en' ? classPageEn : classPageTh;
  const noCourse = (locale === 'en' ? classRegisterEn : classRegisterTh).noCourse, running = runningCounts(all, today);
  const courseNames = new Map(classes.map(c => [c.id, operationalCourseFor(data, c.id)?.name ?? '']));
  const filterKey = JSON.stringify(filter);
  const [position, setPosition] = useState({ key: filterKey, page: 1 });
  const rows = filterBrowserClasses(classes, data.profiles, filter, courseNames);
  const result = classPage(archiveOrder(rows, today), position.key === filterKey ? position.page : 1);
  const resultsRef = useRef<HTMLDivElement>(null);
  const pageHeading = useRef<HTMLParagraphElement>(null);
  const [pageFocus, setPageFocus] = useState(0);
  const previousBrowsing = useRef(browsing);
  const lastOpened = useRef('');
  useLayoutEffect(() => {
    if (browsing && !previousBrowsing.current) {
      const button = Array.from(resultsRef.current?.querySelectorAll<HTMLButtonElement>('button[data-class-id]') ?? [])
        .find(node => node.dataset.classId === lastOpened.current);
      (button ?? searchRef.current)?.focus();
    }
    previousBrowsing.current = browsing;
  }, [browsing, searchRef]);
  useLayoutEffect(() => { if (pageFocus) pageHeading.current?.focus(); }, [pageFocus]);
  const go = (page: number) => { setPosition({ key: filterKey, page }); setPageFocus(n => n + 1); };
  const clear = () => { onFilter(NO_BROWSER_FILTER); searchRef.current?.focus(); };
  const names = new Map(data.profiles.map(p => [p.id, p.display_name]));
  const pupilCounts = new Map<string, number>();
  for (const member of data.class_members) pupilCounts.set(member.class_id, (pupilCounts.get(member.class_id) ?? 0) + 1);
  const teacherIds = new Set(classes.map(c => c.teacher_id));
  const teachers = data.profiles.filter(p => teacherIds.has(p.id)).sort((a, b) => String(a.display_name).localeCompare(String(b.display_name), locale));
  const searching = filter.query !== '' || filter.branch !== '' || filter.platform !== 'all' || filter.status !== 'all' || filter.teacher !== '';
  // Card a3-classes: course with its rate, teacher with their load and next meeting, first and last meeting.
  const renderTable = (items: Row[], groupName: string) => <ScrollRegion className="admin-class-table-scroll" label={`${copy.results}: ${groupName}`} key={items[0]?.id}>
    <table role="table" className="admin-class-table"><thead role="rowgroup"><tr role="row">{Object.values(rp.columns).map(label => <th key={label} role="columnheader" scope="col">{label}</th>)}</tr></thead>
      <tbody role="rowgroup">{items.map(row => <tr role="row" key={row.id} data-selected={selected?.id === row.id || undefined} data-review={classStatus(row) === 'review' || undefined}>
        <th role="rowheader" scope="row"><button type="button" data-class-id={row.id} aria-label={copy.open(row.code || row.name)} onClick={() => { lastOpened.current = row.id; onOpen(row.id); }}>{row.code || row.name}</button>
          {row.code && <span>{row.name}</span>}<small>{row.branch || ops.noBranch}</small><CourseChip data={data} classId={row.id} today={today} locale={locale} empty={noCourse} /></th>
        <td role="cell" data-label={rp.columns.teacher}><TeacherChip name={row.teacher_id ? String(names.get(row.teacher_id) || detailCopy.teacherUnavailable) : null} count={running.get(row.teacher_id) ?? 0} locale={locale} empty={copy.noTeacher} />
          <small>{nextMeetingText(meetings?.get(row.id), meetings, locale) || weeklyText(row.weekly_pattern, locale) || ops.noWeekly}</small></td>
        <td role="cell" data-label={rp.columns.dates}>{meetingSpanText(meetings?.get(row.id), locale) || dateRange(row.starts_on, row.ends_on, locale, '') || (meetings ? pc.noMeetings : '')}</td>
        <td role="cell" data-label={rp.columns.pupils}>{pupilCounts.get(row.id) ?? 0}</td>
        <td role="cell" data-label={rp.columns.status}><span className="ops-badge" data-status={classStatus(row)}>{copy.statuses[classStatus(row)]}</span><small>{row.learning_platform === 'algonova' ? ops.learnsOnAlgonova : ops.platformOurs}</small></td>
      </tr>)}</tbody>
    </table>
  </ScrollRegion>;
  const moreFilters = <>
    <label className="ops-field">{copy.teacher}<select value={filter.teacher} onChange={e => onFilter({ ...filter, teacher: e.target.value })}>
      <option value="">{copy.allTeachers}</option><option value={NO_TEACHER}>{copy.noTeacher}</option>{teachers.map(p => <option key={p.id} value={p.id}>{p.display_name}</option>)}
    </select></label>
    <label className="ops-field">{ops.platformFilter}<select value={filter.platform} onChange={e => onFilter({ ...filter, platform: e.target.value as BrowserFilter['platform'] })}>
      <option value="all">{ops.platformAll}</option><option value="algonova">{ops.learnsOnAlgonova}</option><option value="ours">{ops.platformOurs}</option>
    </select></label>
  </>;
  return <section className={`ops-class-browser${preview ? ' admin-class-table-view' : ''}`} aria-labelledby={`${ids}-title`} hidden={!browsing}>
    <header className="class-browser-header">
      <div><h2 id={`${ids}-title`}>{copy.title}</h2><p>{copy.help}</p></div>
    </header>
    {browsing && <div id={`${ids}-browse`}>
      <div className="ops-class-finder class-browser-filters" role="search" aria-label={ops.classFinder}>
        <div className="class-browser-branches" role="group" aria-label={copy.branches}>
          {[{ branch: '', count: classes.length }, ...branchCounts(classes)].map(({ branch, count }) =>
            <button key={branch} type="button" aria-pressed={filter.branch === branch} onClick={() => onFilter({ ...filter, branch })}>
              <span>{branch === '' ? ops.allBranches : branch === NO_BRANCH ? ops.noBranch : branch}</span><strong>{count}</strong>
            </button>)}
        </div>
        <label className="ops-field class-browser-search">{courseCopy.courseSearch}
          <input ref={searchRef} type="search" value={filter.query} placeholder={courseCopy.courseSearchPlaceholder} maxLength={60} autoComplete="off" onChange={e => onFilter({ ...filter, query: e.target.value })} />
        </label>
        {!preview && <label className="ops-field">{copy.status}<select value={filter.status} onChange={e => onFilter({ ...filter, status: e.target.value as BrowserFilter['status'] })}>
          {Object.entries(copy.statuses).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>}
        {/* Card a3-classes: the new view keeps branch and search only. */}
        {!preview && moreFilters}
      </div>
      <div ref={resultsRef} className="class-browser-results" aria-label={copy.results}>
        <div className="class-browser-results-heading"><p ref={pageHeading} tabIndex={-1} role="status">{copy.range(rows.length ? (result.page - 1) * CLASS_PAGE_SIZE + 1 : 0, Math.min(result.page * CLASS_PAGE_SIZE, rows.length), rows.length)}</p>
          {searching && <button type="button" className="ops-quiet" onClick={clear}>{copy.clear}</button>}
          {rows.length > 0 && <nav className="class-browser-pagination" aria-label={copy.results}>
            <button type="button" aria-label={copy.previous} disabled={result.page <= 1} onClick={() => go(result.page - 1)}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m15 5-7 7 7 7" /></svg><span>{copy.previous}</span></button>
            <span>{copy.page(result.page, result.pages)}</span>
            <button type="button" aria-label={copy.next} disabled={result.page >= result.pages} onClick={() => go(result.page + 1)}><span>{copy.next}</span><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 5 7 7-7 7" /></svg></button>
          </nav>}
          {preview && <p className="ops-muted">{pc.listNote}</p>}
        </div>
        {rows.length > 0 ? <>
          <div className="class-browser-columns" aria-hidden="true"><span>{copy.class}</span><span>{copy.teacher} · {copy.schedule}</span><span>{ops.student}</span><span>{copy.status}</span></div>
          <ClassArchiveGroups renderList={preview ? renderTable : undefined} key={filterKey} rows={result.rows} today={today} locale={locale} listClass="class-browser-list" searching={searching} openId={lastOpened.current} renderRow={row => <li key={row.id} className="class-browser-row" data-selected={selected?.id === row.id || undefined}>
            <div className="class-browser-identity"><button type="button" data-class-id={row.id} aria-label={copy.open(row.code || row.name)} onClick={() => { lastOpened.current = row.id; onOpen(row.id); }}>
              <strong>{row.code || row.name}</strong><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m9 5 7 7-7 7" /></svg>
            </button>{row.code && <span>{row.name}</span>}<small>{row.branch || ops.noBranch}</small>{courseNames.get(row.id) && <span>{courseNames.get(row.id)}</span>}</div>
            <div className="class-browser-time"><span>{row.teacher_id ? names.get(row.teacher_id) || detailCopy.teacherUnavailable : copy.noTeacher}</span><small>{weeklyText(row.weekly_pattern, locale) || ops.noWeekly}</small></div>
            <span className="class-browser-pupils">{copy.pupils(pupilCounts.get(row.id) ?? 0)}</span>
            <div className="class-browser-state"><span className="ops-badge" data-status={classStatus(row)}>{copy.statuses[classStatus(row)]}</span><small>{row.learning_platform === 'algonova' ? ops.learnsOnAlgonova : ops.platformOurs}</small></div>
          </li>} />
        </> : <div className="class-browser-empty"><strong>{classes.length ? ops.noClassMatch : ops.noClasses}</strong><p>{copy.emptyHelp}</p>
          {searching && <button type="button" onClick={clear}>{ops.clearSearch}</button>}</div>}
      </div>
    </div>}
  </section>;
}

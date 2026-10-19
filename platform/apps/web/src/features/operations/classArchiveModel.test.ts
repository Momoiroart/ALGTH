import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { archiveGroups, archiveOrder, archiveMonth } from './classArchiveModel';
import { ClassArchiveGroups } from './ClassArchiveGroups';
import type { Row } from './useOps';
const today='2026-10-19';
it('keeps current/upcoming first, past newest first and missing end dates explicit',()=>{
 const rows=[{id:'old',ends_on:'2024-03-01'},{id:'unknown',status:'archived'},{id:'today',ends_on:today},{id:'recent',ends_on:'2026-10-18'},{id:'future',starts_on:'2027-01-01'},{id:'paused',status:'paused',ends_on:'2025-02-01'}];
 expect(archiveOrder(rows,today).map(r=>r.id)).toEqual(['today','future','recent','paused','old','unknown']);
 expect(archiveMonth({status:'archived',ends_on:'2027-01-01'},today)).toBe('unknown');
 const {current,years}=archiveGroups(rows,today);
 expect(current).toHaveLength(2);expect([...years.keys()]).toEqual(['2026','2025','2024','unknown']);
 expect(rows[0].id).toBe('old');
 expect([...current,...[...years.values()].flatMap(m=>[...m.values()].flat())]).toHaveLength(rows.length);
});
it('starts past years and months collapsed, reveals search matches and return destinations',()=>{
 const props={rows:[{id:'past',ends_on:'2025-02-01'}],today,locale:'en' as const,listClass:'test',renderRow:(r:Row)=>createElement('li',{key:r.id},r.id)};
 const render=(extra={})=>renderToStaticMarkup(createElement(ClassArchiveGroups,{...props,...extra}));
 expect(render()).not.toContain(' open=""');
 expect(render({searching:true}).match(/ open=""/g)).toHaveLength(2);
 expect(render({openId:'past'}).match(/ open=""/g)).toHaveLength(2);
 expect(render({locale:'th'})).not.toContain('????');
});

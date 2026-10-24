import { describe, expect, it } from 'vitest';
import links from './fixtures/note-links-v1.json';
import { hasLink, sourceKey } from './canonical.ts';
import { allowedCells, projectHistory } from './project.ts';
import { syntheticHistory } from './synthetic.ts';
import { HISTORY_TABS, historyWorkbook, readHistoryWorkbook } from './workbook.ts';
import { parseCsv } from '../../import/csv.ts';
import { MigrationError } from '../errors.ts';

const fixture=()=>{
  const s=syntheticHistory(1,1);
  s.file.records=s.file.records.slice(0,2);s.decisions.reports=s.decisions.reports.slice(0,1);return s;
};
describe('H1 consumes the unchanged shared H0 revision 5 link contract',()=>{
  it.each(links.refuse)('refuses $text',({text})=>expect(hasLink(text)).toBe(true));
  it.each(links.allow)('allows $text',({text})=>expect(hasLink(text)).toBe(false));
  it.each([11,12,15])('holds a source link in column %s and masks only display text',column=>{
    const s=fixture(),row=[...s.file.records[1]];
    row[column]=column===11?'Before Private@Example.test after':'Before\r\nPrivate@Example.test after';s.file.records=[s.file.records[0],row];
    const d=s.decisions.reports[0];d.source=sourceKey(allowedCells(row),s.key);
    const before=structuredClone(s);
    const result=projectHistory([s.file],s.decisions,s.key,s.window);
    expect(result.plan).toEqual([]);expect(result.records[0].problems).toEqual(['history_link']);
    const texts=historyWorkbook([s.file],s.decisions,s.key);
    expect(JSON.stringify(texts)).not.toContain('Private@Example.test');
    expect(texts.reports).toContain('[link removed]');
    const decisions=readHistoryWorkbook(texts,new Set([d.source]));
    expect(projectHistory([s.file],decisions,s.key,s.window).records[0].problems).toEqual(['history_link']);
    expect(s).toEqual(before);
  });
  it('masks every exported source display string without changing the source key or decisions',()=>{
    const s=fixture(),row=[...s.file.records[1]];
    for(const c of [5,8,9,38,10,11,12,13,14,15])row[c]='Before https://private.invalid/secret after';
    s.file.records=[s.file.records[0],row];s.decisions.reports=[];
    const texts=historyWorkbook([s.file],s.decisions,s.key),records=parseCsv(texts.reports);
    expect(texts.reports).not.toContain('private.invalid');
    expect(records[1][0]).toBe(sourceKey(allowedCells(row),s.key));
    expect(records[1][HISTORY_TABS.reports.columns.indexOf('source_note')]).toBe('[link removed]');
    expect(readHistoryWorkbook(texts,new Set([records[1][0]])).reports).toEqual([]);
  });
  it.each(['class_note','lessons','comment','name','code'] as const)('refuses a link-bearing %s decision instead of silently changing it',field=>{
    const s=fixture(),value='https://private.invalid/decision';
    if(field==='class_note')s.decisions.reports[0].class_note=value;
    if(field==='lessons')s.decisions.reports[0].lessons=[value];
    if(field==='comment')s.decisions.reports[0].slots[0].comment=value;
    if(field==='name')s.decisions.people[0].display_name=value;
    if(field==='code')s.decisions.classes[0].code=value;
    const before=structuredClone(s.decisions);
    // Relief 8 Oct 23:40 P3 (codes chosen 9 Oct 00:11): the tab's own code, with the decision's CSV row and column.
    const [code,tab,column]:[string,keyof typeof HISTORY_TABS,string]=field==='name'?['history_link_people','people','display_name']
      :field==='code'?['history_link_classes','classes','code']:['history_link_reports','reports',field==='comment'?'slots':field];
    let thrown:unknown;
    try{historyWorkbook([s.file],s.decisions,s.key);}catch(error){thrown=error;}
    expect(thrown).toBeInstanceOf(MigrationError);
    expect({...(thrown as MigrationError)}).toEqual({name:'MigrationError',code,row:2,column:HISTORY_TABS[tab].columns.indexOf(column)+1});
    expect(String((thrown as Error).message)).toBe(code);
    expect(s.decisions).toEqual(before);
  });
  it('gives a report decision whose source is not in the files only its column',()=>{
    const s=fixture();s.decisions.reports[0].source='hr:not-in-files';s.decisions.reports[0].class_note='https://private.invalid/x';
    let thrown:unknown;
    try{historyWorkbook([s.file],s.decisions,s.key);}catch(error){thrown=error;}
    expect({...(thrown as MigrationError)}).toEqual({name:'MigrationError',code:'history_link_reports',column:HISTORY_TABS.reports.columns.indexOf('class_note')+1});
  });
  it('allows an explicit clean note decision but keeps the original display masked',()=>{
    const s=fixture(),row=[...s.file.records[1]];row[12]='Before bit.ly/private after';s.file.records=[s.file.records[0],row];
    s.decisions.reports[0].source=sourceKey(allowedCells(row),s.key);s.decisions.reports[0].class_note='Before after';
    const texts=historyWorkbook([s.file],s.decisions,s.key),map=readHistoryWorkbook(texts,new Set([s.decisions.reports[0].source]));
    expect(texts.reports).not.toContain('bit.ly/private');
    expect(projectHistory([s.file],map,s.key,s.window).plan[0].reports[0].class_note).toBe('Before after');
  });
  // Relief 8 Oct 23:40 P1: a link split by whitespace must not leave its tail (often the secret id) in the display cell.
  it.each([
    ['a space','https://drive.google.com/file/d/ 1AbCdEfSECRET /view'],
    ['a line break','https://drive.google.com/file/d/\n1AbCdEfSECRET/view'],
    ['NBSP','bit.ly/\u00a03xYzSECRET'],
    ['U+3000','line.me/R/ti/g/\u3000AbCdSECRET'],
    ['U+FEFF','bit.ly/\ufeff 3xYzSECRET'],
    ['an email split before @','SECRET.student @gmail.com'],
  ])('masks the whole display cell when a link is split by %s',(_,text)=>{
    const s=fixture(),row=[...s.file.records[1]];
    for(const c of [5,8,9,38,10,11,12,13,14,15])row[c]='Note '+text+' tail';
    s.file.records=[s.file.records[0],row];s.decisions.reports=[];
    const texts=historyWorkbook([s.file],s.decisions,s.key),records=parseCsv(texts.reports);
    expect(texts.reports).not.toContain('SECRET');
    expect(records[1][HISTORY_TABS.reports.columns.indexOf('source_note')]).toBe('[link removed]');
  });
  it.each([...links.refuse,...links.allow])('exports display safely for shared example $text',({text})=>{
    const s=fixture(),row=[...s.file.records[1]];row[12]=text;s.file.records=[s.file.records[0],row];s.decisions.reports=[];
    const display=parseCsv(historyWorkbook([s.file],s.decisions,s.key).reports)[1][HISTORY_TABS.reports.columns.indexOf('source_note')];
    expect(hasLink(display)).toBe(false);
    // Relief 9 Oct 00:24 P3: a cell with a link is the marker alone.
    if(hasLink(text))expect(display).toBe('[link removed]');
    if(!hasLink(text))expect(display).toBe(text.replace(/\r\n?/g,'\n').normalize('NFC').replace(/^([=+\-@])/u,"'$1"));
  });
});

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AUDIT_ACTION_KEYS, AUDIT_LEGACY_ACTION_KEYS, auditActionNamesEn, auditActionNamesTh, auditFallbackEn, auditFallbackTh } from '../../i18n/audit-actions';
import { auditActionGroups, auditActionLabel, auditActionOptions, auditActionSubject, auditEntityLabel, auditSubjects } from './auditHistory';
import { auditPageEn, auditPageTh } from './admin-v2/log-audit.i18n';

// ---- A small reader for every audit_log insert the database and the edge functions write. ----
// It reads the column list, finds the `action` (and `entity`) value of each insert, and turns that value into keys:
// plain literals, CASE branches (never their WHEN tests), a 'prefix.'||… key built at run time, lower(tg_op), and a
// function parameter (resolved from every call of that function). Anything it cannot read fails the test, so a new
// form of audit insert is looked at instead of being skipped.

const supabase = new URL('../../../../../supabase/', import.meta.url);

/** Drop -- and /* *\/ comments outside single-quoted strings, keeping the strings as they are. */
function stripSqlComments(text: string) {
  let out = '', i = 0;
  while (i < text.length) {
    const c = text[i];
    if (c === "'") {
      let j = i + 1;
      while (j < text.length) { if (text[j] === "'" && text[j + 1] === "'") { j += 2; continue; } if (text[j] === "'") break; j++; }
      out += text.slice(i, j + 1); i = j + 1; continue;
    }
    if (c === '-' && text[i + 1] === '-') { while (i < text.length && text[i] !== '\n') i++; continue; }
    if (c === '/' && text[i + 1] === '*') { const end = text.indexOf('*/', i + 2); i = end < 0 ? text.length : end + 2; continue; }
    out += c; i++;
  }
  return out;
}

/** Split top-level, comma-separated parts from `start` until the closing paren, or (select lists) a top-level FROM/WHERE/;. */
function splitTop(text: string, start: number, selectList = false): string[] & { end: number } {
  const parts = Object.assign([] as string[], { end: text.length });
  let depth = 0, current = '';
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1;
      while (j < text.length) { if (text[j] === '\\' && c !== "'") { j += 2; continue; } if (text[j] === c && text[j + 1] === c && c === "'") { j += 2; continue; } if (text[j] === c) break; j++; }
      current += text.slice(i, j + 1); i = j; continue;
    }
    if (depth === 0 && selectList && (c === ';' || /\s/.test(text[i - 1] ?? ' ') && /^(from|where|returning|on\s+conflict)\b/i.test(text.slice(i, i + 20)))) { parts.push(current); parts.end = i; return parts; }
    if (c === '(' || c === '{' || c === '[') depth++;
    if (c === ')' || c === '}' || c === ']') { if (depth === 0) { parts.push(current); parts.end = i; return parts; } depth--; }
    if (c === ',' && depth === 0) { parts.push(current); current = ''; continue; }
    current += c;
  }
  parts.push(current);
  return parts;
}

type SqlFile = { name: string; text: string };
const sqlFiles: SqlFile[] = readdirSync(new URL('migrations/', supabase)).filter(name => name.endsWith('.sql'))
  .map(name => ({ name, text: stripSqlComments(readFileSync(new URL(`migrations/${name}`, supabase), 'utf8')) }));

function listFiles(dir: URL): URL[] {
  return readdirSync(dir).flatMap(name => {
    const url = new URL(name, dir);
    return statSync(url).isDirectory() ? listFiles(new URL(`${name}/`, dir)) : [url];
  });
}
const functionFiles = listFiles(new URL('functions/', supabase))
  .filter(url => /\.(m?js|ts)$/.test(url.pathname) && !/\.(test|spec|integration)\.(m?js|ts)$/.test(url.pathname) && !/\/tests?\//.test(url.pathname));

const literalsOf = (expr: string) => [...expr.matchAll(/'((?:[^']|'')*)'/g)].map(match => match[1].replace(/''/g, "'"));

/** The keys a SQL value can write; `where` names the insert for messages. */
function sqlKeys(expr: string, where: { file: SqlFile; at: number }, depth = 0): string[] {
  const value = expr.trim();
  if (/^lower\s*\(\s*tg_op\s*\)$/i.test(value)) return ['insert', 'update', 'delete'];
  if (/^[a-z_][a-z0-9_]*$/i.test(value)) return parameterKeys(value, where, depth);
  const branches = value.replace(/\bwhen\b[\s\S]*?\bthen\b/gi, ' then ').replace(/\bcase\b\s+[a-z_][\w.]*\s+(?=then\b)/gi, 'case ');
  const literals = literalsOf(branches);
  if (!literals.length) throw new Error(`cannot read the audit value «${value}» in ${where.file.name}`);
  // Outside the quoted keys only CASE words, || and casts may remain: a bare name (coalesce(p_action,'x'), else p_action)
  // would write a key this reader cannot see, so it fails instead of being skipped.
  const residue = branches.replace(/'(?:[^']|'')*'/g, ' ').replace(/::\s*[a-z_]+/gi, ' ').replace(/\|\||[()]/g, ' ')
    .split(/\s+/).filter(word => word && !/^(case|then|else|end)$/i.test(word));
  if (residue.length) throw new Error(`the audit value «${value}» in ${where.file.name} also writes ${residue.join(' ')}, which this reader cannot resolve`);
  if (literals[0].endsWith('.') && /\|\|/.test(branches)) return literals.slice(1).map(rest => literals[0] + rest);
  return literals;
}

/** A bare name is a parameter of the function the insert sits in; read its value at every call of that function. */
function parameterKeys(name: string, where: { file: SqlFile; at: number }, depth: number): string[] {
  if (depth > 3) throw new Error(`audit value ${name} is passed through too many functions`);
  const defs = [...where.file.text.slice(0, where.at).matchAll(/create\s+(?:or\s+replace\s+)?function\s+(?:public\.)?(\w+)\s*\(/gi)];
  const def = defs.at(-1);
  if (!def) throw new Error(`audit value ${name} in ${where.file.name} is not inside a function`);
  const params = splitTop(where.file.text, def.index! + def[0].length).map(param => param.trim().split(/\s+/)[0].toLowerCase());
  const position = params.indexOf(name.toLowerCase());
  if (position < 0) throw new Error(`audit value ${name} in ${where.file.name} is a local variable, not a parameter of ${def[1]}`);
  const call = new RegExp(`(?<!(?:function|procedure)\\s+(?:public\\.)?)(?<![\\w.])(?:public\\.)?${def[1]}\\s*\\(`, 'gi');
  const keys: string[] = [];
  for (const file of sqlFiles) for (const match of file.text.matchAll(call)) {
    const args = splitTop(file.text, match.index! + match[0].length);
    if (args[position] !== undefined) keys.push(...sqlKeys(args[position], { file, at: match.index! }, depth + 1));
  }
  if (!keys.length) throw new Error(`no call of ${def[1]} passes a value for ${name}`);
  return keys;
}

/** Every audit_log row one SQL file writes: its action keys and its literal entity. */
function sqlInserts(file: SqlFile) {
  const rows: { actions: string[]; entity?: string }[] = [];
  for (const match of file.text.matchAll(/insert\s+into\s+(?:public\.)?audit_log\b\s*(\()?/gi)) {
    if (!match[1]) throw new Error(`an audit_log insert in ${file.name} has no column list`);
    const columnsStart = match.index! + match[0].length;
    const columnList = splitTop(file.text, columnsStart), rest = columnList.end;
    const columns = columnList.map(column => column.trim().toLowerCase());
    const after = file.text.slice(rest + 1);
    const form = /^\s*(values\s*\(|select\b)/i.exec(after);
    if (!form) throw new Error(`cannot read the audit_log insert in ${file.name}: ${after.slice(0, 60)}`);
    const where = { file, at: match.index! }, select = /^\s*select/i.test(form[0]);
    // VALUES may carry several rows: (…), (…). Read each one.
    let rowStart = rest + 1 + form[0].length;
    for (;;) {
      const values = splitTop(file.text, rowStart, select);
      const entity = values[columns.indexOf('entity')]?.trim();
      rows.push({ actions: sqlKeys(values[columns.indexOf('action')] ?? '', where), entity: entity && /^'[a-z0-9_]+'$/.test(entity) ? entity.slice(1, -1) : undefined });
      const next = /^\s*,\s*\(/.exec(file.text.slice(values.end + 1));
      if (select || !next) break;
      rowStart = values.end + 1 + next[0].length;
    }
  }
  return rows;
}

/** The action keys of each audit_log insert/upsert in one edge-function source. */
function edgeInserts(text: string, name: string) {
  const rows: string[][] = [];
  for (const match of text.matchAll(/from\(\s*(['"`])audit_log\1\s*\)\s*\.(?:insert|upsert)\s*\(/g)) {
    const body = splitTop(text, match.index! + match[0].length).join(',');
    // A row passed by name (.insert(row)) or a shorthand { action } hides the key: fail so it is looked at.
    if (!/\baction\s*:/.test(body) || /[{,]\s*action\s*[,}]/.test(body))
      throw new Error(`cannot read the audit action in ${name}: ${body.slice(0, 60)}`);
    for (const action of body.matchAll(/\baction\s*:/g)) {
      const expr = splitTop(body, action.index! + action[0].length)[0]
        .replace(/(['"`])[^'"`]*\1\s*(?:===|!==|==|!=)|(?:===|!==|==|!=)\s*(['"`])[^'"`]*\2/g, '');
      const keys = [...expr.matchAll(/(['"`])([^'"`]*)\1/g)].map(found => found[2]);
      if (!keys.length) throw new Error(`cannot read the audit action in ${name}`);
      rows.push(keys);
    }
  }
  return rows;
}

function writtenAudit() {
  const actions = new Set<string>(), entities = new Set<string>();
  let inserts = 0;
  for (const file of sqlFiles) for (const row of sqlInserts(file)) {
    row.actions.forEach(key => actions.add(key));
    if (row.entity) entities.add(row.entity);
    inserts++;
  }
  for (const url of functionFiles) for (const keys of edgeInserts(readFileSync(url, 'utf8'), url.pathname)) {
    keys.forEach(key => actions.add(key));
    inserts++;
  }
  return { actions, entities, inserts };
}

describe('audit action labels', () => {
  it('gives every known action key a plain EN and TH name, never the raw key or the generic fallback', () => {
    for (const key of AUDIT_ACTION_KEYS) {
      const en = auditActionLabel(key, 'en'), th = auditActionLabel(key, 'th');
      expect(en, key).toBeTruthy();
      expect(th, key).toBeTruthy();
      expect(en, key).not.toBe(key);
      expect(th, key).not.toBe(key);
      expect(en, key).not.toBe(auditFallbackEn.action);
      expect(th, key).not.toBe(auditFallbackTh.action);
      expect(th, key).toMatch(/[฀-๿]/);
    }
  });

  it('names the keys the audit page showed raw, including the course keys with no dot', () => {
    expect(auditActionLabel('registration.linked', 'en')).toBe('Sign-up linked');
    expect(auditActionLabel('registration.linked', 'th')).toBe('เชื่อมใบสมัคร');
    expect(auditActionLabel('import.upload_sealed', 'en')).toBe('File upload finished');
    expect(auditActionLabel('import.upload_sealed', 'th')).toBe('อัปโหลดไฟล์เสร็จ');
    expect(auditActionLabel('create_operational_course', 'en')).toBe('Pay course created');
    expect(auditActionLabel('set_class_operational_course', 'th')).toBe('บันทึกการเลือกหลักสูตรค่าสอน');
  });

  it('names who moved a meeting: the admin changing its time, or the teacher moving their own', () => {
    expect(auditActionLabel('session.rescheduled', 'en')).toBe('Meeting time changed');
    expect(auditActionLabel('session.moved', 'en')).toBe('Teacher moved own meeting');
    expect(auditActionLabel('session.rescheduled', 'th')).not.toBe(auditActionLabel('session.moved', 'th'));
  });

  it('keeps one name list: every named key is a current or an older audit key, and every current key is named', () => {
    const allowed = new Set<string>([...AUDIT_ACTION_KEYS, ...AUDIT_LEGACY_ACTION_KEYS]);
    for (const names of [auditActionNamesEn, auditActionNamesTh]) {
      expect(Object.keys(names).filter(key => !allowed.has(key)).sort()).toEqual([]);
      expect([...allowed].filter(key => !Object.prototype.hasOwnProperty.call(names, key)).sort()).toEqual([]);
    }
    expect(AUDIT_LEGACY_ACTION_KEYS.filter(key => (AUDIT_ACTION_KEYS as readonly string[]).includes(key))).toEqual([]);
  });

  it('marks the older keys as older records, so they never share a name with a current key', () => {
    for (const key of AUDIT_LEGACY_ACTION_KEYS) {
      expect(auditActionLabel(key, 'en'), key).toMatch(/\(older record\)$/);
      expect(auditActionLabel(key, 'th'), key).toMatch(/\(บันทึกเก่า\)$/);
    }
  });

  it('keeps existing wording where a label already existed', () => {
    expect(auditActionLabel('update', 'en')).toBe('Updated');
    expect(auditActionLabel('session.edited', 'en')).toBe('Meeting changed');
    expect(auditActionLabel('teaching_log.approved', 'th')).toBe('อนุมัติรายงาน');
  });

  it('gives every action, current or older, its own wording in each language (no two keys share a name)', () => {
    for (const locale of ['en', 'th'] as const) {
      const byName = new Map<string, string[]>();
      for (const key of [...AUDIT_ACTION_KEYS, ...AUDIT_LEGACY_ACTION_KEYS]) {
        const name = auditActionLabel(key, locale);
        byName.set(name, [...byName.get(name) ?? [], key]);
      }
      expect([...byName].filter(([, keys]) => keys.length > 1), locale).toEqual([]);
    }
  });

  it('keeps the Thai wording plain: no "แล้ว", no "คาบนี้", no "คลาส", no trailing "ให้"', () => {
    for (const name of Object.values(auditActionNamesTh)) {
      expect(name).not.toMatch(/แล้ว|คาบนี้|คลาส|ให้$/);
    }
  });

  it('falls back to a humane generic name for unknown keys', () => {
    expect(auditActionLabel('mystery.thing_happened', 'en')).toBe('Other change');
    expect(auditActionLabel('mystery.thing_happened', 'th')).toBe('การเปลี่ยนแปลงอื่น');
    expect(auditEntityLabel('mystery_table', 'en')).toBe('Record');
    expect(auditEntityLabel('mystery_table', 'th')).toBe('รายการ');
  });

  it('lets the Action filter pick exactly the current actions, each by its own name, in name order', () => {
    for (const locale of ['en', 'th'] as const) {
      const options = auditActionOptions(locale);
      expect(options.map(option => option.value).sort()).toEqual([...AUDIT_ACTION_KEYS].sort());
      expect(new Set(options.map(option => option.label)).size, `${locale}: every option label is different`).toBe(options.length);
      for (const option of options) expect(option.label).toBe(auditActionLabel(option.value, locale));
      const labels = options.map(option => option.label);
      expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, locale === 'en' ? 'en-GB' : 'th-TH')));
    }
  });

  it('puts each action under the subject the audit_events view gives it (Relief follow-up, 10 Nov)', () => {
    const view = readFileSync(new URL('migrations/20261027140000_audit_events_view.sql', supabase), 'utf8');
    // The view's lists, word for word, so a change there fails here until the client copy follows.
    for (const line of ["split_part(a.action, '.', 1) = 'lesson_access' or a.action = 'class.lesson_access_bulk_set'",
      "when a.action in ('teaching_log.pay_recalculated', 'teaching_log.mixed_pay_allocated',\n      'operational_course.pay_defaults_changed', 'session.pay_courses_changed')",
      "split_part(a.action, '.', 1) in ('teaching_log', 'report_reminder')", "split_part(a.action, '.', 1) in ('registration', 'parent', 'fee', 'payment_slip') then 'families'",
      "split_part(a.action, '.', 1) in ('account', 'staff', 'person')", "split_part(a.action, '.', 1) in ('class', 'class_course', 'class_member', 'class_operational_course',\n      'session', 'sessions', 'room', 'algth', 'schedule')"])
      expect(view.replace(/\r\n/g, '\n'), line).toContain(line);
    expect(Object.fromEntries(['class.lesson_access_bulk_set', 'lesson_access.added', 'teaching_log.pay_recalculated', 'session.pay_courses_changed',
      'teaching_log.approved', 'report_reminder.asked', 'fee.receipt_recorded', 'parent.direct_linked', 'account.frozen', 'staff.last_day_set',
      'class.created', 'session.cancelled', 'sessions.generated', 'room.created', 'schedule.notice_released', 'import.purged', 'create_operational_course', 'insert']
      .map(key => [key, auditActionSubject(key)]))).toEqual({
      'class.lesson_access_bulk_set': 'lessons', 'lesson_access.added': 'lessons', 'teaching_log.pay_recalculated': 'pay', 'session.pay_courses_changed': 'pay',
      'teaching_log.approved': 'reports', 'report_reminder.asked': 'reports', 'fee.receipt_recorded': 'families', 'parent.direct_linked': 'families',
      'account.frozen': 'accounts', 'staff.last_day_set': 'accounts', 'class.created': 'classes', 'session.cancelled': 'classes', 'sessions.generated': 'classes',
      'room.created': 'classes', 'schedule.notice_released': 'classes', 'import.purged': 'other', 'create_operational_course': 'other', insert: undefined });
  });

  it('groups the new view\'s Action filter by subject, narrows it to the chosen subject, and never shows a bare "Created"', () => {
    for (const [locale, ap] of [['en', auditPageEn], ['th', auditPageTh]] as const) {
      const all = auditActionGroups(locale, undefined, ap.anyRecord);
      expect(all.map(group => group.subject)).toEqual(['any', ...auditSubjects, 'other']);
      expect(all.flatMap(group => group.options.map(option => option.value)).sort(), `${locale}: every current action once`).toEqual([...AUDIT_ACTION_KEYS].sort());
      expect(all[0].options).toEqual([{ value: 'insert', label: ap.anyRecord.insert }, { value: 'update', label: ap.anyRecord.update }, { value: 'delete', label: ap.anyRecord.delete }]);
      const bare = ['insert', 'update', 'delete'].map(key => auditActionLabel(key, locale));
      expect(all.flatMap(group => group.options.map(option => option.label)).filter(label => bare.includes(label))).toEqual([]);
      for (const group of all.slice(1)) for (const option of group.options) expect(auditActionSubject(option.value), option.value).toBe(group.subject);
      for (const subject of auditSubjects) {
        const narrowed = auditActionGroups(locale, subject, ap.anyRecord);
        expect(narrowed.map(group => group.subject)).toEqual(['any', subject]);
        expect(narrowed[1].options).toEqual(all.find(group => group.subject === subject)!.options);
      }
    }
    expect(auditActionGroups('en', undefined, auditPageEn.anyRecord).map(group => group.options.length)).toEqual([3, 13, 51, 6, 4, 4, 33, 36]); // families +1: parent.contact_saved (Owner #11777 Q7 b)
  });

  it('reads every audit_log insert in the migrations and edge functions', () => {
    const { inserts, actions } = writtenAudit();
    expect(inserts).toBeGreaterThan(150);
    for (const key of ['import.purged', 'import.discarded', 'fee.meeting_confirmed_separate', 'lesson_access.added', 'account.frozen', 'insert', 'create_operational_course'])
      expect(actions.has(key), key).toBe(true);
    expect([...actions].filter(key => ['purge', 'separate', 'skip'].includes(key))).toEqual([]);
  });

  it('fails on audit inserts it cannot read, instead of skipping them', () => {
    const sql = (text: string): SqlFile => ({ name: 'synthetic.sql', text });
    const fn = (body: string) => `create function public.log_it(p_action text) returns void as $$ begin ${body} end $$;`;
    // A bare variable outside quotes: coalesce(p_action, …) and case … else p_action.
    expect(() => sqlInserts(sql(fn(`insert into audit_log (org_id, action) values (o, coalesce(p_action, 'x.y'));`)))).toThrow(/cannot resolve/);
    expect(() => sqlInserts(sql(fn(`insert into audit_log (org_id, action) values (o, case when p_action = 'a' then 'x.a' else p_action end);`)))).toThrow(/cannot resolve/);
    // A key built from a prefix and CASE branches still reads; the WHEN tests are never keys.
    expect(sqlInserts(sql(fn(`insert into audit_log (org_id, action) values (o, 'import.'||case when p_action = 'purge' then 'purged' else 'discarded' end);`)))[0].actions)
      .toEqual(['import.purged', 'import.discarded']);
    // Every row of a multi-row VALUES is read.
    expect(sqlInserts(sql(`insert into audit_log (org_id, action, entity) values (o, 'x.one', 'classes'), (o, 'x.two', 'rooms');`)))
      .toEqual([{ actions: ['x.one'], entity: 'classes' }, { actions: ['x.two'], entity: 'rooms' }]);
    // Edge functions: a row passed by name, or a shorthand { action }, hides the key.
    expect(() => edgeInserts(`await db.from('audit_log').insert(row);`, 'synthetic.mjs')).toThrow(/cannot read/);
    expect(() => edgeInserts(`await db.from('audit_log').insert({ org_id, action });`, 'synthetic.mjs')).toThrow(/cannot read/);
    expect(edgeInserts(`await db.from('audit_log').insert({ org_id, action: frozen ? 'account.frozen' : 'account.unfrozen' });`, 'synthetic.mjs'))
      .toEqual([['account.frozen', 'account.unfrozen']]);
  });

  it('lists every action key the database and edge functions write', () => {
    const known = new Set<string>(AUDIT_ACTION_KEYS);
    const missing = [...writtenAudit().actions].filter(key => !known.has(key)).sort();
    expect(missing).toEqual([]);
  });

  it('names every record type an audit insert writes', () => {
    for (const entity of writtenAudit().entities) {
      for (const locale of ['en', 'th'] as const) {
        const label = auditEntityLabel(entity, locale);
        expect(label, `${entity} ${locale}`).not.toBe(entity);
        expect(label, `${entity} ${locale}`).not.toBe((locale === 'en' ? auditFallbackEn : auditFallbackTh).entity);
      }
    }
  });
});

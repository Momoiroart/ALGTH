import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AUDIT_ACTION_KEYS, auditActionNamesEn, auditActionNamesTh, auditFallbackEn, auditFallbackTh } from '../../i18n/audit-actions';
import { auditActionLabel, auditActionOptions, auditEntityLabel } from './auditHistory';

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
  const branches = value.replace(/\bwhen\b[\s\S]*?\bthen\b/gi, ' then ');
  const literals = literalsOf(branches);
  if (!literals.length) throw new Error(`cannot read the audit value «${value}» in ${where.file.name}`);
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

function writtenAudit() {
  const actions = new Set<string>(), entities = new Set<string>();
  let inserts = 0;
  for (const file of sqlFiles) for (const match of file.text.matchAll(/insert\s+into\s+(?:public\.)?audit_log\b\s*(\()?/gi)) {
    if (!match[1]) throw new Error(`an audit_log insert in ${file.name} has no column list`);
    const columnsStart = match.index! + match[0].length;
    const columnList = splitTop(file.text, columnsStart), rest = columnList.end;
    const columns = columnList.map(column => column.trim().toLowerCase());
    const after = file.text.slice(rest + 1);
    const form = /^\s*(values\s*\(|select\b)/i.exec(after);
    if (!form) throw new Error(`cannot read the audit_log insert in ${file.name}: ${after.slice(0, 60)}`);
    const values = splitTop(file.text, rest + 1 + form[0].length, /^\s*select/i.test(form[0]));
    const where = { file, at: match.index! };
    for (const key of sqlKeys(values[columns.indexOf('action')] ?? '', where)) actions.add(key);
    const entity = values[columns.indexOf('entity')]?.trim();
    if (entity && /^'[a-z0-9_]+'$/.test(entity)) entities.add(entity.slice(1, -1));
    inserts++;
  }
  for (const url of functionFiles) {
    const text = readFileSync(url, 'utf8');
    for (const match of text.matchAll(/from\(\s*(['"`])audit_log\1\s*\)\s*\.(?:insert|upsert)\s*\(/g)) {
      const body = splitTop(text, match.index! + match[0].length).join(',');
      for (const action of body.matchAll(/\baction\s*:/g)) {
        const expr = splitTop(body, action.index! + action[0].length)[0]
          .replace(/(['"`])[^'"`]*\1\s*(?:===|!==|==|!=)|(?:===|!==|==|!=)\s*(['"`])[^'"`]*\2/g, '');
        const keys = [...expr.matchAll(/(['"`])([^'"`]*)\1/g)].map(found => found[2]);
        if (!keys.length) throw new Error(`cannot read the audit action in ${url.pathname}`);
        keys.forEach(key => actions.add(key));
        inserts++;
      }
    }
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
    expect(auditActionLabel('set_class_operational_course', 'th')).toBe('เลือกหลักสูตรค่าสอนให้ชั้นเรียน');
  });

  it('keeps existing wording where a label already existed', () => {
    expect(auditActionLabel('update', 'en')).toBe('Updated');
    expect(auditActionLabel('session.edited', 'en')).toBe('Meeting changed');
    expect(auditActionLabel('teaching_log.approved', 'th')).toBe('อนุมัติรายงาน');
  });

  it('gives each newly named action its own wording, different from every other action', () => {
    for (const locale of ['en', 'th'] as const) {
      const names = locale === 'en' ? auditActionNamesEn : auditActionNamesTh;
      for (const key of Object.keys(names)) {
        const twins = AUDIT_ACTION_KEYS.filter(other => other !== key && auditActionLabel(other, locale) === names[key]);
        expect(twins, `${key} ${locale}`).toEqual([]);
      }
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

  it('lets the Action filter pick every known action, by its name, in name order', () => {
    for (const locale of ['en', 'th'] as const) {
      const options = auditActionOptions(locale);
      const values = new Set(options.map(option => option.value));
      for (const key of AUDIT_ACTION_KEYS) expect(values.has(key), `${key} ${locale}`).toBe(true);
      expect(values.size).toBe(options.length);
      for (const option of options) expect(option.label).toBe(auditActionLabel(option.value, locale));
      const labels = options.map(option => option.label);
      expect(labels).toEqual([...labels].sort((a, b) => a.localeCompare(b, locale === 'en' ? 'en-GB' : 'th-TH')));
    }
  });

  it('reads every audit_log insert in the migrations and edge functions', () => {
    const { inserts, actions } = writtenAudit();
    expect(inserts).toBeGreaterThan(150);
    for (const key of ['import.purged', 'import.discarded', 'fee.meeting_confirmed_separate', 'lesson_access.added', 'account.frozen', 'insert', 'create_operational_course'])
      expect(actions.has(key), key).toBe(true);
    expect([...actions].filter(key => ['purge', 'separate', 'skip'].includes(key))).toEqual([]);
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

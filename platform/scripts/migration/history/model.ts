import { MigrationError } from '../errors.ts';
import { ascii, canonical, digest, historyKey, historyName, HST, isoDate, requireHistory, UUID } from './canonical.ts';
import type { ClassDecision, DecisionMap, Identity, Person, PersonDecision, PlanRow, Batch, WireClass } from './types.ts';

export const LIMITS = Object.freeze({ version: 1, bytes: 1048576, meetings: 50, people: 100, reports: 20, attendance: 60, aliases: 20, locks: 1000 });
export const personKey = (p: Person) => p.ref && HST.test(p.ref) ? p.ref : 'pid:' + p.profile_id;
function exactKeys(value: unknown, keys: string[]) {
  requireHistory(value !== null && typeof value === 'object' && !Array.isArray(value));
  requireHistory(canonical(Object.keys(value).sort()) === canonical([...keys].sort()));
}
function identityShape(value: unknown) {
  exactKeys(value,['role','name','class_id','discriminator']);
  const v=value as Identity;
  requireHistory((v.role==='teacher'||v.role==='pupil') && typeof v.name==='string' && (v.class_id===null||typeof v.class_id==='string'));
}
/** Workbook JSON cells are untrusted: validate their shape before a field is accessed. */
export function validateDecisionMap(value: DecisionMap) {
  exactKeys(value,['version','classes','people','reports']);
  requireHistory(value.version===1 && Array.isArray(value.classes) && Array.isArray(value.people) && Array.isArray(value.reports));
  for(const c of value.classes) {
    exactKeys(c,['id','class_id','code','branch','course_id','anchor','ends_on']);
    requireHistory(typeof c.id==='string' && Object.entries(c).every(([k,v])=>k==='id'||v===null||typeof v==='string'));
  }
  for(const p of value.people) {
    exactKeys(p,['id','primary','aliases','profile_id','ref','display_name']);
    requireHistory(typeof p.id==='string' && Array.isArray(p.aliases) && [p.profile_id,p.ref,p.display_name].every(v=>v===null||typeof v==='string'));
    if(p.primary!==null)identityShape(p.primary);p.aliases.forEach(identityShape);
  }
  for(const r of value.reports) {
    exactKeys(r,['source','action','class_id','author_id','starts_at','duration_minutes','submitted_at','room_id','kind','lessons','reported_present','reported_total','class_note','slots','overlap_accepted']);
    requireHistory(typeof r.source==='string' && ['accept','exclude'].includes(r.action) && typeof r.overlap_accepted==='boolean');
    requireHistory([r.class_id,r.author_id,r.starts_at,r.submitted_at,r.room_id,r.kind,r.class_note].every(v=>v===null||typeof v==='string'));
    requireHistory([r.duration_minutes,r.reported_present,r.reported_total].every(v=>v===null||typeof v==='number'&&Number.isFinite(v)));
    requireHistory(r.lessons===null||Array.isArray(r.lessons)&&r.lessons.every(v=>typeof v==='string'));requireHistory(Array.isArray(r.slots));
    for(const slot of r.slots){
      exactKeys(slot,['slot','action','person_id','status','comment']);
      requireHistory(Number.isInteger(slot.slot)&&slot.slot>=0&&slot.slot<8 && ['match','exclude'].includes(slot.action) && ['present','absent','unknown'].includes(slot.status) && [slot.person_id,slot.comment].every(v=>v===null||typeof v==='string'));
    }
  }
}
export function uniqueMap<T extends { id: string }>(rows: readonly T[]) {
  const map = new Map<string, T>();
  for (const row of rows) { requireHistory(/^[a-z][a-z\d_-]{0,79}$/.test(row.id) && !map.has(row.id)); map.set(row.id, row); }
  return map;
}
/** Preimages stay in memory. Callers can invalidate every owner of a collided ref. */
export function keyRegistry(key: Uint8Array) {
  const seen = new Map<string, string>();
  const collisions = new Set<string>();
  const derive = (kind: 'hc' | 'hm' | 'hr' | 'hst', parts: (string | number | null)[]) => {
    const ref = historyKey(kind, parts, key), preimage = canonical(parts);
    if (seen.has(ref) && seen.get(ref) !== preimage) collisions.add(ref);
    requireHistory(!seen.has(ref) || seen.get(ref) === preimage, 'key_collision'); seen.set(ref, preimage); return ref;
  };
  return Object.assign(derive, { collisions });
}
export type Derive = ReturnType<typeof keyRegistry>;
export function resolveClass(d: ClassDecision, derive: Derive): WireClass {
  requireHistory(d.course_id === null || UUID.test(d.course_id));
  if (d.class_id !== null) {
    requireHistory(UUID.test(d.class_id) && d.code === null && d.branch === null && d.anchor === null && d.ends_on === null);
    return { source_key: derive('hc', ['class', d.class_id]), class_id: d.class_id, code: null, branch: null, course_id: d.course_id, starts_on: null, ends_on: null };
  }
  requireHistory(d.anchor !== null && d.code !== null, 'class_anchor_missing');
  requireHistory(d.code === d.code.trim().toLowerCase() && [...d.code].length >= 1 && [...d.code].length <= 60, 'class_anchor_missing');
  requireHistory(d.branch === null || ['Samyan', 'Pinklao', 'Ekkamai', 'Online'].includes(d.branch));
  isoDate(d.anchor); if (d.ends_on !== null) { isoDate(d.ends_on); requireHistory(d.ends_on >= d.anchor, 'history_date'); }
  return { source_key: derive('hc', ['ended', d.code, d.branch, d.anchor]), class_id: null, code: d.code, branch: d.branch, course_id: d.course_id, starts_on: d.anchor, ends_on: d.ends_on };
}
function identityRef(identity: Identity, classes: Map<string, WireClass>, derive: Derive) {
  requireHistory(identity.discriminator === null || Number.isInteger(identity.discriminator) && identity.discriminator >= 2 && identity.discriminator <= 99, 'history_person');
  const name = historyName(identity.name);
  if (identity.role === 'teacher') { requireHistory(identity.class_id === null, 'history_person'); return derive('hst', ['teacher', name, identity.discriminator]); }
  const cls = identity.class_id === null ? null : classes.get(identity.class_id);
  requireHistory(identity.role === 'pupil' && cls, 'history_person');
  return derive('hst', ['pupil', cls.source_key, name, identity.discriminator]);
}
export function resolvePerson(d: PersonDecision, classes: Map<string, WireClass>, derive: Derive): Person {
  requireHistory(d.profile_id === null || UUID.test(d.profile_id), 'history_person');
  requireHistory(d.aliases.length <= LIMITS.aliases, 'alias_limit');
  if (d.primary !== null) {
    const ref = identityRef(d.primary, classes, derive);
    requireHistory(d.ref === null || d.ref === ref, 'history_person');
    requireHistory(d.profile_id === null ? d.display_name !== null : d.display_name === null, 'history_person');
    const aliases = d.aliases.map(alias => identityRef(alias, classes, derive)).sort(ascii);
    requireHistory(new Set([ref, ...aliases]).size === aliases.length + 1, 'key_collision');
    return { ref, profile_id: d.profile_id, display_name: d.display_name === null ? null : historyName(d.display_name), aliases };
  }
  requireHistory(d.profile_id !== null && d.display_name === null && d.aliases.length === 0, 'history_person');
  requireHistory(d.ref === null || /^(?:reg|app):[0-9a-f]{16}$/.test(d.ref), 'history_person');
  return { ref: d.ref, profile_id: d.profile_id, display_name: null, aliases: [] };
}
/** Existing decision anchors/identities must be carried exactly, never silently renumbered in a later window. */
export function pinDecisions(next: DecisionMap, previous?: DecisionMap) {
  validateDecisionMap(next);
  const classes = uniqueMap(next.classes), people = uniqueMap(next.people);
  if (previous) {
    validateDecisionMap(previous);
    for (const before of previous.classes) requireHistory(classes.has(before.id) && canonical(classes.get(before.id)) === canonical(before), 'history_decision_changed');
    for (const before of previous.people) {
      const after = people.get(before.id); requireHistory(after, 'history_decision_changed');
      // Alias additions are allowed; earlier aliases and all primary/link fields stay pinned.
      const { aliases: oldAliases, ...oldCore } = before, { aliases: newAliases, ...newCore } = after;
      requireHistory(canonical(oldCore) === canonical(newCore) && oldAliases.every(a => newAliases.some(b => canonical(a) === canonical(b))), 'history_decision_changed');
    }
  }
  return digest({ version: 1, classes: [...next.classes].sort((a,b) => ascii(a.id,b.id)), people: [...next.people].sort((a,b) => ascii(a.id,b.id)), reports: [...next.reports].sort((a,b) => ascii(a.source,b.source)) });
}
/** Greedy deterministic whole-meeting packing. Call only on the approved, sorted H1 plan. */
export function packHistory(plan: readonly PlanRow[]): Batch[] {
  const batches: Batch[] = []; let rows: Batch['rows'] = [], locks = new Set<string>();
  const bytes = (v: unknown) => Buffer.byteLength(canonical(v), 'utf8');
  const flush = () => { if (rows.length) { batches.push({ number: batches.length + 1, rows, sha256: digest(rows), bytes: bytes(rows) }); rows = []; locks = new Set(); } };
  let previous: PlanRow | undefined;
  const seen = new Set<string>();
  for (const meeting of plan) {
    requireHistory(!seen.has(meeting.meeting.source_key) && (!previous || ascii(previous.meeting.starts_at,meeting.meeting.starts_at)<0 || previous.meeting.starts_at===meeting.meeting.starts_at && ascii(previous.meeting.source_key,meeting.meeting.source_key)<0));
    previous=meeting;seen.add(meeting.meeting.source_key);
    requireHistory(meeting.people.length >= 1 && meeting.people.length <= LIMITS.people && meeting.reports.length >= 1 && meeting.reports.length <= LIMITS.reports
      && meeting.reports.every(r => r.attendance.length <= LIMITS.attendance), 'meeting_too_large');
    requireHistory(bytes([{ ...meeting, row: 1 }]) <= LIMITS.bytes, 'meeting_too_large');
    // Mirrors H0's lock cap: current migration references and profile ids are
    // independent lock namespaces. History-only refs/aliases are not these locks.
    const meetingLocks = new Set(meeting.people.flatMap(p => [
      ...(p.ref && /^(?:reg|app):/.test(p.ref) ? ['ref:' + p.ref] : []),
      ...(p.profile_id ? ['profile:' + p.profile_id] : []),
    ]));
    requireHistory(meetingLocks.size <= LIMITS.locks, 'meeting_too_large');
    const next = { ...meeting, row: rows.length + 1 };
    if (rows.length === LIMITS.meetings || bytes([...rows, next]) > LIMITS.bytes || new Set([...locks, ...meetingLocks]).size > LIMITS.locks) flush();
    rows.push({ ...meeting, row: rows.length + 1 });
    for (const lock of meetingLocks) locks.add(lock);
  }
  flush(); return batches;
}
export function problemOf(error: unknown) {
  return error instanceof MigrationError ? error.code : 'history_invalid' as const;
}

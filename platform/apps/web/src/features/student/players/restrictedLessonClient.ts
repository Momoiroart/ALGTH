// RL-V1-CAMEL: no content, token, payload or blob URL persisted in browser storage.
import type { PyMedia, PyStepsLesson } from '@algorithmics/posn';
import { HKICO_PAPERS_VERSION, hkicoPaperSlugs, paperFor } from '@algorithmics/posn/catalog';
import { backendConfig, getSupabaseClient } from '../../../lib/backend-client';
export type RestrictedScope = { lessonId: string; classId: string; courseVersionId: string };
export type RestrictedResource = RestrictedScope & { resource: 'lesson' | 'media'; mediaId?: string };
export type RestrictedDownload = (request: RestrictedResource, signal: AbortSignal) => Promise<Response>;
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const mediaId = /^[a-z0-9][a-z0-9-]{0,79}$/;
/** HKICO (Director 13:56): the nine papers may be asked for without a class; the server then requires a class-free scope. */
export const classFreePaper = (lessonId: string) => paperFor(lessonId)?.contentVersion === HKICO_PAPERS_VERSION;
export const validRestrictedScope = (scope: RestrictedScope) => [scope.lessonId, scope.courseVersionId].every(value => typeof value === 'string' && uuid.test(value))
 && (typeof scope.classId === 'string' && uuid.test(scope.classId) || (scope.classId === '' && classFreePaper(scope.lessonId)));
/** The Edge request body: no class is sent as null, never as an empty string. */
export const restrictedBody = (request: RestrictedResource) => ({ ...request, classId: request.classId || null });
export const downloadRestricted: RestrictedDownload = async (request, signal) => {
 if (!backendConfig || !validRestrictedScope(request)) throw Error('restricted_unavailable');
 const client = await getSupabaseClient();
 const { data, error } = await client.auth.getSession();
 if (error || !data.session || signal.aborted) throw Error('restricted_unavailable');
 // Session is a transport credential only: the Edge verifies getUser and reauthorizes every resource.
 return fetch(`${backendConfig.url}/functions/v1/restricted-lesson`, {
  method: 'POST', signal, cache: 'no-store', credentials: 'omit',
  headers: { Authorization: `Bearer ${data.session.access_token}`, apikey: backendConfig.publicKey, 'Content-Type': 'application/json' },
  body: JSON.stringify(restrictedBody(request)),
 });
};
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const copy = (v: unknown) => record(v) && Object.keys(v).every(k => k === 'en' || k === 'th') && typeof v.en === 'string' && typeof v.th === 'string';
// Relief 82565 FIX 1: notes, hints, recap and trap explain answers, so a full test must carry them empty.
const blank = (v: unknown) => copy(v) && (v as Record<string, unknown>).en === '' && (v as Record<string, unknown>).th === '';
// Restricted payloads are a deliberately narrow, nonexecuting subset. Unknown fields are rejected.
function keys(v: Record<string, unknown>, allowed: readonly string[]) { if (Object.keys(v).some(k => !allowed.includes(k))) throw Error('restricted_payload'); }
export function readRestrictedPayload(value: unknown, slug: string): PyStepsLesson {
 if (!record(value)) throw Error('restricted_payload');
 keys(value, ['schemaVersion','lesson']);
 if (value.schemaVersion !== 1 || !record(value.lesson)) throw Error('restricted_payload');
 const l = value.lesson;
 keys(l, ['format','navigation','id','module','order','language','title','story','steps','hints','recap','notePrompt','trap']);
 // HKICO plan task 2: the language is the one the slug names (SET 6–7 slugs name scratch, so they are unchanged).
 const language = /^hkico-(scratch|blockly|python)-set\d+-final$/.exec(slug)?.[1] ?? 'scratch';
 if (l.id !== slug || l.format !== 'py-steps' || l.navigation !== 'full-test' || l.language !== language || !Array.isArray(l.steps) || !l.steps.length || l.steps.length > 40 || !copy(l.title) || !copy(l.story) || !blank(l.recap) || !copy(l.notePrompt) || !Array.isArray(l.hints) || l.hints.length !== 2 || !l.hints.every(blank) || !record(l.trap) || typeof l.module !== 'string' || l.order !== 1) throw Error('restricted_payload');
 keys(l.trap,['line','code','habit','trap','rule']);
 if (l.trap.line !== null || l.trap.code !== '' || l.trap.habit !== null || !blank(l.trap.trap) || !blank(l.trap.rule)) throw Error('restricted_payload');
 const seen = new Set<string>();
 const media = (m: unknown) => {
  if (!record(m)) throw Error('restricted_payload');
  keys(m,['src','width','height','alt','description']);
  if (typeof m.src !== 'string' || !mediaId.test(m.src) || !Number.isSafeInteger(m.width) || !Number.isSafeInteger(m.height) || Number(m.width) <= 0 || Number(m.height) <= 0 || Number(m.width) > 10000 || Number(m.height) > 10000 || !copy(m.alt) || !copy(m.description)) throw Error('restricted_payload');
 };
 for (const s of l.steps) {
  if (!record(s)) throw Error('restricted_payload');
  keys(s,['id','phase','points','assessment','media','additionalMedia','prompt','source','task','ask']);
  if (typeof s.id !== 'string' || seen.has(s.id) || s.assessment !== 'withheld' || s.points !== 0 || s.phase !== 'practise' || !copy(s.prompt) || !copy(s.source) || !record(s.ask) || !record(s.task)) throw Error('restricted_payload');
  seen.add(s.id);
  keys(s.task,['chip','look','goal','steps','done','why']);
  if (!copy(s.task.chip) || !copy(s.task.goal) || !copy(s.task.done) || !copy(s.task.why) || !['blocks','cards'].includes(String(s.task.look)) || !Array.isArray(s.task.steps) || !s.task.steps.every(copy)) throw Error('restricted_payload');
  keys(s.ask,['kind','mode','options']);
  if (s.ask.kind !== 'choice' || s.ask.mode !== 'true' || !Array.isArray(s.ask.options) || s.ask.options.length !== 5) throw Error('restricted_payload');
  for (const [i,o] of s.ask.options.entries()) {
   if (!record(o)) throw Error('restricted_payload');
   keys(o, hkicoPaperSlugs.has(slug) ? ['id','text','media','note','description'] : ['id','text','media','note']);
   const description = o.description;
   if (description !== undefined && (!record(description) || !copy(description)
     || ![description.en, description.th].every(text => typeof text === 'string' && text.trim() && text.length <= 2000))) throw Error('restricted_payload');
   if (o.id !== 'abcde'[i] || !blank(o.note) || (o.text !== undefined && !copy(o.text)) || (!o.text && !o.media)) throw Error('restricted_payload');
   if (o.media) media(o.media);
  }
  if (s.media) media(s.media);
  if (s.additionalMedia !== undefined) { if (!Array.isArray(s.additionalMedia)) throw Error('restricted_payload'); s.additionalMedia.forEach(media); }
 }
 return l as unknown as PyStepsLesson;
}
export function lessonMedia(lesson: PyStepsLesson): PyMedia[] {
 return lesson.steps.flatMap(s => [s.media, ...(s.additionalMedia ?? []), ...(s.ask.kind === 'choice' ? s.ask.options.map(o => o.media) : [])]).filter((m): m is PyMedia => !!m);
}
export async function loadRestrictedLesson(scope: RestrictedScope, slug: string, signal: AbortSignal, download: RestrictedDownload = downloadRestricted, urls = URL): Promise<{ lesson: PyStepsLesson; dispose: () => void }> {
 if (!validRestrictedScope(scope)) throw Error('restricted_unavailable');
 const created: string[] = [];
 const dispose = () => { created.splice(0).forEach(url => urls.revokeObjectURL(url)); };
 try {
  const response = await download({ ...scope, resource: 'lesson' }, signal);
  if (!response.ok || response.headers.get('content-type')?.split(';')[0] !== 'application/json') throw Error('restricted_unavailable');
  const text = await response.text();
  if (new TextEncoder().encode(text).length > 4 * 1024 * 1024 || signal.aborted) throw Error('restricted_payload');
  const lesson = structuredClone(readRestrictedPayload(JSON.parse(text), slug));
  const resolved = new Map<string,string>(); const visited = new WeakSet<PyMedia>();
  for (const m of lessonMedia(lesson)) {
   if (visited.has(m)) continue;
   visited.add(m);
   if (!resolved.has(m.src)) {
    const image = await download({ ...scope, resource: 'media', mediaId: m.src }, signal);
    if (!image.ok || image.headers.get('content-type')?.split(';')[0] !== 'image/webp') throw Error('restricted_unavailable');
    const blob = await image.blob();
    const signature = new Uint8Array(await blob.slice(0,12).arrayBuffer());
    if (blob.size > 5 * 1024 * 1024 || String.fromCharCode(...signature.slice(0,4)) !== 'RIFF' || String.fromCharCode(...signature.slice(8,12)) !== 'WEBP' || signal.aborted) throw Error('restricted_payload');
    const url = urls.createObjectURL(blob); created.push(url); resolved.set(m.src,url);
   }
   m.src = resolved.get(m.src)!;
  }
  if (signal.aborted) throw Error('restricted_unavailable');
  return { lesson, dispose };
 } catch (error) { dispose(); throw error; }
}

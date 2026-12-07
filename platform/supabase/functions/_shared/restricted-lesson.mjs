// Restricted payload delivery only. No exam content, scoring, signed links or legacy permission changes.
// RL-V1-CAMEL: POST {resource,classId,courseVersionId,lessonId,mediaId?}; JSON {schemaVersion:1,lesson}.
// Auth verifies the actual bearer, then the service-only RPC checks the complete current entitlement
// and maps each resource to one content-addressed private object. Neither decision is cached.
import { ApiError, requireValue, boundedJson, cors, uuid } from './auth-core.mjs';

export const RESTRICTED_BUCKET = 'restricted-lessons';
export const MAX_LESSON_BYTES = 4 * 1024 * 1024;
export const MAX_MEDIA_BYTES = 5 * 1024 * 1024;
const MEDIA = /^[a-z0-9][a-z0-9-]{0,79}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const baseHeaders = () => ({
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
  'CDN-Cache-Control': 'no-store',
  'Surrogate-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  Vary: 'Origin, Authorization',
});

function requestArgs(body, actor) {
  const media = body.resource === 'media';
  const keys = media ? ['resource', 'classId', 'lessonId', 'courseVersionId', 'mediaId']
    : ['resource', 'classId', 'lessonId', 'courseVersionId'];
  requireValue(['lesson', 'media'].includes(body.resource) && Object.keys(body).length === keys.length
    && keys.every(key => Object.hasOwn(body, key)));
  if (media) requireValue(typeof body.mediaId === 'string' && MEDIA.test(body.mediaId));
  // classId null = no class (HKICO, Director 13:56): the RPC then accepts only a class-free scope open to the org.
  return { p_actor: actor, p_class_id: body.classId === null ? null : uuid(body.classId).toLowerCase(),
    p_lesson_id: uuid(body.lessonId).toLowerCase(), p_course_version_id: uuid(body.courseVersionId).toLowerCase(),
    p_resource: body.resource, p_media_id: media ? body.mediaId : null };
}

function descriptor(value, action) {
  const mime = action === 'lesson' ? 'application/json' : 'image/webp';
  const path = action === 'lesson' ? /^payload\/[0-9a-f]{64}\.json$/ : /^media\/[0-9a-f]{64}\.webp$/;
  requireValue(value && !Array.isArray(value) && typeof value === 'object'
    && Object.keys(value).length === 3 && value.bucket === RESTRICTED_BUCKET
    && value.content_type === mime && typeof value.object_path === 'string' && path.test(value.object_path),
  403, 'lesson_unavailable');
  return value;
}

/** Service client stays server-side; this handler never logs payloads, tokens, paths or provider messages. */
export function createRestrictedLessonHandler(client, settings) {
  return async request => {
    let headers = baseHeaders();
    try {
      headers = { ...cors(request, settings.origins), ...headers };
      // Query parameters are not a second route for identity, scope, media paths or signed tokens.
      requireValue(!new URL(request.url).search, 400, 'invalid_request');
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
      requireValue(request.method === 'POST', 405, 'method_not_allowed');
      const auth = request.headers.get('authorization') ?? '';
      requireValue(/^Bearer [^\s]+$/.test(auth), 401, 'authentication_required');
      const identity = await client.auth.getUser(auth.slice(7));
      const actor = identity.data?.user?.id;
      requireValue(!identity.error && typeof actor === 'string' && UUID.test(actor), 401, 'authentication_required');
      const body = await boundedJson(request);
      const args = requestArgs(body, actor.toLowerCase());
      const authorized = await client.rpc('authorize_restricted_lesson', args);
      // Uniform denial: no membership, scope, resource-existence or database-message oracle.
      requireValue(!authorized.error, 403, 'lesson_unavailable');
      const object = descriptor(authorized.data, body.resource);
      const file = await client.storage.from(RESTRICTED_BUCKET).download(object.object_path);
      requireValue(!file.error && file.data instanceof Blob, 403, 'lesson_unavailable');
      const limit = body.resource === 'lesson' ? MAX_LESSON_BYTES : MAX_MEDIA_BYTES;
      requireValue(file.data.size > 0 && file.data.size <= limit
        && file.data.type.split(';')[0].trim().toLowerCase() === object.content_type,
      403, 'lesson_unavailable');
      // Storage download already yields a Blob. Stream it without base64, another byte copy or a public URL.
      return new Response(file.data.stream(), { headers: { ...headers, 'Content-Type': object.content_type } });
    } catch (error) {
      return Response.json({ error: error instanceof ApiError ? error.message : 'operation_failed' },
        { status: error instanceof ApiError ? error.status : 500, headers });
    }
  };
}

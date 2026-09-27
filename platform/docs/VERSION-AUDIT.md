# Versioned course administration: audit boundary

Owner chose option B on 27 September 2026: retain immutable version-specific lesson content, pin each class to a version, and keep learning records attached to their original versioned lesson identities.

## Ownership and integration

Claude owns course schema, immutable manifests/artifacts, version-aware lesson loading, learning records and RPCs that publish versions/change `class_courses`. GPT owns admin controls and `public.audit_log`.

The GPT audit prerequisite is `20260927010000_audit.sql`. It preserves the unmerged operations trial's columns (`id`, `org_id`, `actor_id`, `action`, `entity`, `entity_id`, `detail`, `created_at`). Rebase that trial by removing its duplicate table/index declarations; keep its operations triggers/functions for separate review. Do not merge the full operations trial merely to obtain the audit table.

Client admins can read only their organization's events. Clients cannot insert, update, delete or truncate. Trusted postgres-owned server functions can append; the server-only service role has SELECT/INSERT and identity sequence usage. Row mutation is blocked by a trigger as an additional guard. Never expose a generic browser-callable audit insertion RPC.

## Class pin changes

The authoritative class-version RPC must:

1. Verify the active administrator and derive actor/org server-side; validate class, course and target published version belong to the same organization/course.
2. Lock the class-course assignment and reject a stale expected current version. A retried request already at its requested target must not add another event or alter learning records.
3. Change the pin and append the audit event in one transaction. Any failure rolls back both.
4. Preserve existing progress, snapshots, predictions, notebook entries, completion and XP against their original versioned lessons. Do not relabel them or automatically credit v2. An explicit progress migration is a separate future feature.
5. Return authoritative current version information so the admin screen can refresh and avoid optimistic false success.

Suggested event contract for Claude's proposal:

```json
{
  "action": "class_course.version_changed",
  "entity": "class_courses",
  "entity_id": "<class-id>:<course-id>",
  "detail": {
    "class_id": "<uuid>",
    "course_id": "<uuid>",
    "previous_version_id": "<uuid>",
    "version_id": "<uuid>"
  }
}
```

`actor_id` comes from the authenticated caller. Detail is bounded JSON object metadata: no source code, student names or private comments. Publishing a version should similarly append `course_version.published` in the publishing transaction. Exact course RPC names/response types await Claude's schema proposal; the admin UI must use that agreed contract.

## Acceptance gates

- Publishing v2 does not mutate v1 content or change existing class pins/learning records.
- Two classes using different versions of one lesson load their respective artifacts; requests cannot override their class/version access.
- Upgrade/rollback, concurrent stale requests and retries produce correct pins and audit events.
- Anonymous, student, parent, teacher, frozen admin and other-tenant admin cannot change pins or read unauthorized events.
- Queries use version/class/tenant indexes; lesson artifacts load on demand. Daily-user goals require separate concurrency/load tests, not just versioning tests.

The audit pgTAP suite has 26 passing assertions in rollback-only migration validation. The course-version RPCs, admin screen and full reset/end-to-end gate are not implemented by this prerequisite alone.

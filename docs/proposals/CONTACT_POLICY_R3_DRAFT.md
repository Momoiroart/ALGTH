# Contact fields: proposed DATA_RULES revision

**Draft for Owner decision, 4 October 2026. Not an active rule.**

Requested by the Owner in Relief's 10:03 approval relay: “Plan a rule change”. Current DATA_RULES r2 stays in force. This draft changes no account, schema, contact value, import or rule file. W1–W6 continue without contact fields.

## Proposed scope

Allow named school admins to maintain the minimum contact information needed to arrange an enrolled child's classes or contact a current teacher. Make all fields optional and separate from class scheduling, learning access and payroll. A class can be created or booked without any contact information.

| Proposed field | Limits and purpose | Who may read/write |
| --- | --- | --- |
| Parent/guardian preferred contact name | A preferred name for contacting the guardian; no surname required. Link to the appropriate pupil record, not a class-name string. | Named same-school admins only |
| Parent/guardian phone | Optional contact number; no address, LINE user ID or other personal profile data. | Named same-school admins only |
| Current teacher contact phone | Optional separate contact field. The platform UUID remains the teacher identifier; the phone is never an ID or matching key in public UI. | Named same-school admins only |
| Class LINE group invitation link | Optional sensitive class contact link; not copied into class title, calendar, exported agenda or lesson content. | Named same-school admins only |

Teachers, pupils and parents get no contact-table access through this change. Giving teachers a call action or a class-link view would require another explicit scope decision and QA gate. Existing parent invite emails and verified parent accounts remain subject to rule 35; this draft does not turn on parent or student accounts.

## Exact rule changes proposed for Owner adoption

1. **Rule 12:** retain the original-file handling and in-memory matching restrictions. Add a narrowly scoped exception for a teacher contact phone entered by an authorized admin after the contact feature's go-live gate. Never use it as a class label, reference hash substitute, login credential or public teacher ID.
2. **Rules 13 and 16:** replace the blanket exclusion only for the four fields in the table above, after the gates below. All other exclusions remain, including child surnames/photos, addresses, personal LINE IDs, LMS credentials, fees/bank data, Drive links and unlisted free text. Parent email is still allowed only for the existing rule-35 invite purpose.
3. **Rule 35:** before storing any new parent contact, require Owner-approved parent notice/consent wording and an explicit consent step for the contact purpose, even for a roster pupil with no login. Record the wording version, purpose, timestamp, recording admin and withdrawal state. Do not infer consent from a prior class booking, a source spreadsheet or account creation. Linking a parent account still requires the existing linking consent step. Record teacher notice delivery before storing a teacher phone, under the school's existing rule-34 adviser process.
4. **Rules 23–27:** contacts and group links are excluded from all agent access, chat, screenshots, review packs, fixtures, telemetry, exception messages, SQL errors and network traces. Never place them in URLs/query strings, class/course/room names, comments, payroll, attendance exports or `.ics`. Audit events contain only platform IDs, actor, operation, changed field names, time and consent version, never before/after contact values.
5. **Rules 28–31:** extend access/export/delete handling to the contact tables and consent history. Ordinary class/payroll exports exclude these fields. A separate requested-person export is admin-only, restricted to that verified person's data, audited and delivered only by the Owner's approved channel. Delete/withdraw access through an authorized workflow; remove the contact values while retaining only the minimal approved consent/audit record. Include dependent rows, link tokens, caches, backups and restore re-purge in the deletion runbook. Apply the Owner-approved retention table; no new retention period is invented by this draft.
6. **Rule 36:** a disclosed class invitation link is a secret-link incident. The Owner revokes/replaces it in the originating service and updates the stored value through the authorized admin flow; agents never receive the old or replacement link.

## Implementation gates after policy approval

1. Owner adopts the agreed rule text, approves the notice/consent wording, retention and export/delete procedure, and completes the existing adviser and cloud gates. Approval of this draft alone does not authorize a real-data window, import or deployment.
2. Builder supplies a separately reviewed feature with synthetic contacts only. Use dedicated same-org admin-only tables/RPCs; no embedding contacts in generic `classes`, `profiles`, catalog or schedule payloads. Require current admin authorization again for read/reveal, save, copy, export and delete. Re-authentication/session changes must clear rendered values and caches.
3. Contact panels are collapsed/masked until an admin explicitly reveals a value, with an audited read. Values are held only in page memory, never local storage, service-worker caches or browser history. Do not automatically fetch link previews, crawl URLs, make outbound contact requests or copy to clipboard without an explicit admin action.
4. LINE links use a reviewed allow-list, safe HTTPS parsing and no embedded credentials; display no remote preview. Opening uses no opener/referrer. Do not follow a supplied URL on the server. Any integration with LINE or automatic message sending is out of scope.
5. Relief proves RLS/role/organization isolation, revoked-admin/frozen-account behavior, consent denial and withdrawal, log/error canaries, export scoping, deletion/restore behavior and mobile reveal/copy interactions. The standard numbered Thai/English PC/tablet/phone review deck uses fictional values only.
6. Owner approves the independent gate, merge and separate rollout. Default feature state is off. Existing operations work without it.

## Import remains separate

No original spreadsheet is opened or re-read for this proposal. Manual entry of consented contacts is the first proposed scope. Importing existing parent details, phones or invitation links needs its own mapping, consent check, counts-only audit, reviewed importer and Owner-authorized real-data window under current rules 7, 21 and 25. The existing migration plan and source exclusions remain unchanged until separately approved.

## Owner decision

Recommended starting scope: the four optional fields above, named-admin-only, manual entry after the consent/notice and export/delete gates. Please approve that scope or identify adjustments. Until the Owner adopts an agreed revision, contact/link fields stay deferred and DATA_RULES r2 continues to prohibit them.

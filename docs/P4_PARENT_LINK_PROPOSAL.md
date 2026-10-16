# P4 parent linking: proposed rule amendment

Status: proposal for Relief review and Owner adoption; this does not amend DATA_RULES.md or authorize real-data rollout.

Owner direction relayed in TEAM_CHAT, 14 October 2026 23:06: admins may link a parent directly, including pupils without logins, so the parent does not type an invitation code.

Current DATA_RULES rule 35:
> Before any student or parent account: Owner-approved parent consent wording, the consent step at linking, and export and delete on request. Parent emails come in then, for invites only.

Proposed replacement:
> Before any student or parent account rollout: Owner-approved parent notice and consent wording, recorded consent at linking, and export and delete on request. A named active same-school admin may create or link a parent account to a pupil, including a pupil who has no student login, after verifying the parent-child relationship and recording the approved notice/consent version. The parent does not need to type an invitation code. Parent emails may be used for parent account sign-in, account recovery and linking to the specified pupil only. This does not activate the pupil's login, grant staff access, permit linking across schools, or authorize bulk contact import. Existing invitation-code acceptance remains available. Real-data rollout still needs the Owner's separate approval.

Implementation boundaries:
- Active admin and same-school class/pupil checks remain server-side.
- Existing staff/student accounts cannot become parent accounts; frozen or another school's accounts cannot be silently adopted.
- No credentials are reset for an existing parent. No passwords, emails or consent prose in audit logs; identifiers and consent-version metadata only.
- A pupil without a login stays banned/roster-only. Family pages receive only their existing authorized scope.
- Per-row completion/retry results must distinguish saved, failed and uncertain operations; never silently rerun completed account creation.
- Gate with local synthetic data only. Relief owns authorization, retry/concurrency, database and browser verification.

Canonical policy remains unchanged until the Owner explicitly adopts the exact text.

## Candidate configuration and recovery

The setup endpoint is `setup-class`. `SETUP_CLASS_DIRECT_PARENT_LINKS` defaults to false. Parent rows require both `SETUP_CLASS_DIRECT_PARENT_LINKS=true` and a nonempty `PARENT_LINK_CONSENT_VERSION` identifying the Owner-approved notice; enabling these remains a separate rollout action. Classes without parent rows do not need the parent flag.

New student and parent temporary passwords exist only in the submitting browser's memory and the Auth password store. Setup receipts contain identifiers, a payload digest, lease timestamps and consent version, never plaintext passwords. Repeated submissions reuse the exact request; completed rows are replayed without changing credentials. Existing parents keep their passwords. Newly created parents must change theirs at first login.

A known preflight conflict happens before class/account creation, so the form is editable. A lost response leaves the form locked for an identical retry. A known partial result preserves the request and shows each completed row; opening the class uses a new tab so retry details remain available. Do not close/reload the setup tab until unresolved rows are handled and the displayed credentials have been delivered securely. An interrupted Auth creation can leave an unprofiled identity with no school access; retry recovers only identities marked as owned by that exact request. No automatic account deletion or unrelated-email adoption is performed.

Relief gate: test three pupils and three parents; repeated parent email; existing same-school parent; duplicate username; staff/frozen/cross-school email rejection; lost Auth/finalization replies; concurrent leases; no-login pupil remaining banned; parent first-password change/current-password refusal/rate limits; class navigation and recovery in Thai/English on PC/tablet/phone. All fixtures must be local and synthetic. The migration and SQL test source are not runtime acceptance evidence until Relief executes them.

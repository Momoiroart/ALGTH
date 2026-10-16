# P4 parent linking: proposed rule amendment

Status: Owner approved the exact four-rule amendment on 16 October 2026; applied in this branch. No real-data rollout is authorized.

Owner direction relayed in TEAM_CHAT, 14 October 2026 23:06: admins may link a parent directly, including pupils without logins, so the parent does not type an invitation code.

The exact, narrowed amendments to rules 15, 16, 33 and 35 are in [P4_POLICY_AMENDMENT_REVIEW.md](P4_POLICY_AMENDMENT_REVIEW.md), with each current rule quoted verbatim. They permit admin direct parent links (including pupils without logins) and parent sign-in only. The Owner supplied direct approval under TEAM_SETUP section 10.

Implementation boundaries:
- Active admin and same-school class/pupil checks remain server-side.
- Existing staff/student accounts cannot become parent accounts; frozen or another school's accounts cannot be silently adopted.
- No credentials are reset for an existing parent. No passwords, emails or consent prose in audit logs; identifiers and consent-version metadata only.
- A pupil without a login stays banned/roster-only. Family pages receive only their existing authorized scope.
- Per-row completion/retry results must distinguish saved, failed and uncertain operations; never silently rerun completed account creation.
- Gate with local synthetic data only. Relief owns authorization, retry/concurrency, database and browser verification.

DATA_RULES.md now contains the Owner-approved exact replacements; the companion review document preserves the previous text verbatim.

## Candidate configuration and recovery

The setup endpoint is `setup-class`. `SETUP_CLASS_DIRECT_PARENT_LINKS` defaults to false. Parent rows require both `SETUP_CLASS_DIRECT_PARENT_LINKS=true` and a nonempty `PARENT_LINK_CONSENT_VERSION` identifying the Owner-approved notice; enabling these remains a separate rollout action. Classes without parent rows do not need the parent flag.

New student and parent temporary passwords exist only in the submitting browser's memory and the Auth password store. Setup receipts contain identifiers, a payload digest, lease timestamps and consent version, never plaintext passwords. Repeated submissions reuse the exact request; completed rows are replayed without changing credentials. Existing parents keep their passwords. Newly created parents must change theirs at first login.

A known preflight conflict happens before class/account creation, so the form is editable. A lost response keeps the exact request in memory for retry. Unresolved forms warn before unloading and block ordinary in-page navigation. Only a request ID, scoped to the current administrator, is saved in local storage so closing the tab does not discard recovery; no names, passwords or payload are persisted.

After reload, the administrator can explicitly release an interrupted request. A fully completed receipt is a no-op: it returns the class without deleting accounts or recording abandonment. Confirmed successful setup clears its browser recovery reference immediately. An unresolved reference does not block creating a class without pupils, and remains available for recovery. The server waits for the lease to expire, permanently abandons that request under the same lock used for finalization, and returns only setup-owned Auth identities at least five minutes old with no profile or completed row. Edge deletes only those identities. Completed people and the class remain. Failed deletions and younger identities keep recovery retryable. A short history of released request IDs allows rechecking an unusually late Auth response. This is implementation for synthetic review, not authorization to delete shared data in this session.

New parents whose cards are lost can receive a replacement temporary password through the same-school admin account controls. Existing parents are never reset implicitly by setup. The default learning platform is ours, as approved in the 14 October plan.

Migration order: P3 20261016093000 is already on master; P4 20261016100000 must be integrated before fastx 20261016110000. No merge is performed by this branch.


Relief gate: test three pupils and three parents; repeated parent email; existing same-school parent; duplicate username; staff/frozen/cross-school email rejection; lost Auth/finalization replies; concurrent leases; no-login pupil remaining banned; parent first-password change/current-password refusal/rate limits; class navigation and recovery in Thai/English on PC/tablet/phone. All fixtures must be local and synthetic. The migration and SQL test source are not runtime acceptance evidence until Relief executes them.

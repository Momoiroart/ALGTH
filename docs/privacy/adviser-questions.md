Status: DRAFT r1 for the Owner and the school's PDPA adviser. Not approved, not delivered.

# Questions for the school's PDPA adviser

From [Owner's name and title], Algorithmics Thailand. **Questions 1-4 are needed by Fri 2 Oct 2026 17:00**: go/no-go 1 on Sat 3 Oct depends on them. Questions 5-10 and 18 are needed before the notices go out (staff Sat 3 Oct, parents Sun 4 Oct). Questions 11-17 when you can.

## The short version
From Tue 6 Oct 2026 the school runs class operations on its own web platform. Teachers and admins sign in. Pupils appear only as a display name (nickname or first name, never a surname) in class rosters, attendance and teacher comments, with no login. No parent data enters the platform. The database and sign-in are hosted by Supabase in Singapore; the web app's files by Netlify. Both are US companies with sub-processors. The old Google sheets and form stay for fees, and for late reports until 27 Oct. All classes moved in week 1 learn on learn.algonova.id, a separate platform; the school copies no logins or learning records from it. Details are in this pack: the two notices, `record-of-processing.md`, `cross-border.md` and `retention.md`.

## Blocking: by Fri 2 Oct 17:00
1. **Lawful basis; consent is not the week-1 basis.** We propose: staff data on contract (s.24(3)) and legitimate interest (s.24(5)); pupil data on the education contract with the parents (s.24(3)) and legitimate interest (s.24(5)). Consent, and s.20 for minors, would not be the basis in week 1. Please confirm, purpose by purpose (`record-of-processing.md`).
   - a. The child is not a party to the education contract; the parent is. Does s.24(3) still cover the child's data, or should s.24(5) carry those purposes?
   - b. Do we need a written legitimate-interest assessment for the s.24(5) purposes?
2. **Cross-border basis.** Which basis should the school record for storage with Supabase in Singapore and for Supabase's and Netlify's US sub-processors: s.28 (adequate destination) or s.29 (appropriate safeguards, such as the standard clauses in Supabase's DPA)? Is Supabase's DPA enough as it is, or must something be added? Does accepting Netlify's terms meet s.40 and the transfer rules? Netlify serves the app's files and receives visitors' IP addresses, but holds no platform records.
3. **Storing there.** May staff data, and may pupil data, be stored with Supabase in Singapore on that basis (DATA_RULES rule 34)? If staff data is not cleared, go-live moves to Plan B. If only pupil data is not cleared, the school may go live without rosters and load them later.
4. **DPO.** Does the school need to appoint a data protection officer? If yes, who may it be, and must the notices name them?

## Before the notices go out (Sat 3 and Sun 4 Oct)
5. **Notice content, delivery and timing (s.23).** Do the staff and parent notices contain what the law requires? Each notice has one sentence on what happens if the data is not provided (s.23(2)); is it enough? Is it enough to send the staff notice with the staff announcement and the parent notice through the school's usual parent channels? What proof of delivery should we keep? Also: **before** the notices go out, the school works with teachers' emails and pupils' display names from its own exports on the school PC: the Owner's workbook passes with the named admin (Thu 1 Oct 20:00-23:00 and Fri 2 Oct), and the dry runs (Fri 2 and Sat 3 Oct). The data stays on that PC and is not sent to the cloud. Is that acceptable?
6. **Children.** Is the notice to parents enough, or should pupils also get a short, child-friendly version? May a parent or guardian make rights requests for a child, and how should the school check who is asking?
7. **Retention periods** (`retention.md`). Please set with the Owner:
   - a. how long pupil records stay after a pupil leaves (T2);
   - b. the staff pay-record period (T1);
   - c. audit records (T12): the log is append-only for every role. It holds IDs and times, with no names by design and never passwords; a typed reason, such as a declined class's, may name someone by mistake (question 18). We propose keeping it for the life of the platform. Is that acceptable, or must the school add a deletion step? Also: how long to keep the sign-in service's audit log, which keeps staff emails after an account is deleted (T13), and the request, purge and incident logs (T11, T14);
   - d. whether the original exports may be kept until the review date (default 31 Mar 2027, T8).
8. **Sensitive and private details.** Teachers must not write health, disability or family details (rule 27). Is family information sensitive data under s.26, or private data we simply avoid? If a teacher writes health information by mistake, is removing it enough, or is it an incident to assess? Where should the school keep health needs that parents tell it about (not in the platform)?
9. **Pay.** Should pay processing also rest on a legal duty, for example tax or labour records? If an outside person or firm prepares payroll, does the school need a processing agreement with them?
10. **Staff deletion requests in week 1.** The platform cannot yet fully delete a staff member's records (planned for Phase 2). A request is answered by pausing the account and the Owner's decision. Is that acceptable, and what must the reply say?

Question 18 was added last, but it is needed before the notices too:

18. **Text that cannot be edited yet, and one-pupil classes.** A teacher's note in an approved class report, another pupil's attendance comment, a teacher note or an audit entry may name a pupil. In week 1 nobody can edit these after approval. After a deletion request, is it enough to record where the text is (by record ID) and remove it when the redaction tool exists? Or must the school remove it before replying, and within what time? Also: in a class where the deleted pupil was the only pupil, the attendance counts kept per date are in effect that child's history. May the school keep them for pay and teaching records, or must those class reports lose their counts?

## When you can
11. **Breaches (s.37(4)).** When does the 72-hour period start? What makes an incident "unlikely to put anyone's rights at risk"? What is the current PDPC filing route and form? Rule 36 treats a real value reaching an AI provider abroad, through an AI assistant's transcript, as an incident: should that be assessed as a breach, and as a transfer abroad?
12. **AI assistants.** The record states that the AI assistants used to build the software get no personal data. In problem reports they may receive error codes, class codes, random platform record IDs and timestamps (rule 23). With the Owner's OK they also run reviewed scripts on the original exports on the school PC; these print counts only (rule 7). There is no technical block: the protection is the agents' own rule never to open or search the real-data folders. Does the statement still hold, or should it be qualified?
13. **The s.39 record.** Does any exemption apply to the school? (We keep a full record either way.) Must it also list refused requests and objections? For handling requests and incidents (P8), is the basis legitimate interest or a legal duty?
14. **Other systems.** Should the record and the notices also cover: the old Google sheets and form; learn.algonova.id (the Algonova LMS), where the school keeps entering new enrolments; and the chat channels used with parents and teachers? Does any of them involve a transfer abroad that needs a basis?
15. **Keyed hashes and purged pupils.** Old student and application IDs are kept only as keyed hashes in an admin-only table. We treat them as personal data (listed in the notices, deleted with the person). Is that right? The originals are kept, so a later load from them (for example the Phase 2 history) could bring back a pupil whose data was deleted on request. May the school keep a minimal "do not re-import" marker (a keyed hash) after a purge, and for how long?
16. **Confidentiality undertaking.** Is the template enough for rule 6? Should it be tied to the admin's employment contract?
17. **Objection and restriction for a pupil with no login.** In week 1, is removing the pupil from the roster the right response to an objection or a restriction request?

## Answers
| # | Answer | Date | What changes in the pack |
| --- | --- | --- | --- |
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |

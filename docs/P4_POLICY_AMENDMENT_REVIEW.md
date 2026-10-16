# P4 parent-link policy amendment for Owner approval

Status: Owner approved these exact four amendments on 16 October 2026 in GPT's session. Applied to DATA_RULES.md on this feature branch. These four changes implement only admin direct parent links, including no-login pupils, and parent sign-in. No real-data import or rollout is approved here.

## Rule 15

Current (verbatim):

> 15. No-login pupils (classes on learn.algonova.id) hold only a display name, class membership, attendance and teacher comments.
>     - Their login is unusable: no username until a login is given, a placeholder address `<random uuid>@nologin.algorithmics.invalid`, an unknown random password, no confirmation, no phone and a 100-year ban.
>     - Old student and application IDs are never stored raw. The admin-only reference table keeps only keyed hashes of them. The key is kept in `D:/algth-realdata/` and in the Owner's password manager, never as an Edge secret.

Proposed replacement:

15. No-login pupils (classes on learn.algonova.id) hold only a display name, class membership, attendance and teacher comments. An admin may also link a parent directly under rule 35. This does not give the pupil a login.
    - Their login is unusable: no username until a login is given, a placeholder address `<random uuid>@nologin.algorithmics.invalid`, an unknown random password, no confirmation, no phone and a 100-year ban.
    - Old student and application IDs are never stored raw. The admin-only reference table keeps only keyed hashes of them. The key is kept in `D:/algth-realdata/` and in the Owner's password manager, never as an Edge secret.

## Rule 16

Current (verbatim):

> 16. Never copied into platform records:
>     - parent names, phones, LINE IDs, emails (until rule 35) and addresses;
>     - child surnames, full names, ages, grades, schools and photos;
>     - fees, payments and bank details;
>     - LINE, LMS and group links, LMS group numbers, Drive and file-share links;
>     - CVs, videos and tests;
>     - teacher phones, ages, education, province and social media;
>     - sales notes, availability, old class labels, status text and any free text not listed above;
>     - logins, passwords or learning records from learn.algonova.id.

Proposed replacement:

16. Never copied into platform records:
    - parent names, phones, LINE IDs and addresses; parent emails are permitted only under rule 35;
    - child surnames, full names, ages, grades, schools and photos;
    - fees, payments and bank details;
    - LINE, LMS and group links, LMS group numbers, Drive and file-share links;
    - CVs, videos and tests;
    - teacher phones, ages, education, province and social media;
    - sales notes, availability, old class labels, status text and any free text not listed above;
    - logins, passwords or learning records from learn.algonova.id.

## Rule 33

Current (verbatim):

> 33. Local dry run: it may start once the Owner approves this page, the PC checks are done, and the real-data stack passes a setup check with synthetic data. The stack is rebuilt empty before the first real load. The no-login refusals (freeze, reset, invite, the status guard) are installed and tested before the first no-login person exists in any database.

Proposed replacement:

33. Local dry run: it may start once the Owner approves this page, the PC checks are done, and the real-data stack passes a setup check with synthetic data. The stack is rebuilt empty before the first real load. The no-login refusals (freeze, reset, invite, the status guard) are installed and tested before the first no-login person exists in any database. The sole parent-link exception is an admin direct link under rule 35; the pupil remains without a usable login.

## Rule 35

Current (verbatim):

> 35. Before any student or parent account: Owner-approved parent consent wording, the consent step at linking, and export and delete on request. Parent emails come in then, for invites only.

Proposed replacement:

35. Before any student or parent account: Owner-approved parent consent wording, the consent step at linking, and export and delete on request. Parent emails may be used for parent sign-in and linking. An admin may create or link a parent directly to a pupil, including a pupil without a login, without an invitation code. Other parent data and real-data rollout remain subject to the existing rules.


## Rule 37b alignment (Owner approved in GPT session, 16 October 2026)

Relief relayed Owner approval at 11:10. The Owner directly approved the exact sentence replacement in GPT's session on 16 October 2026 ("approve"). Applied to DATA_RULES rule 37b; no other wording changes.

Current (verbatim):

> b. This is a manual-entry exception only to rules 12, 13, 15 and 16 for the four fields in 37a. Rule 12's in-memory-only teacher-phone matching and all original-export exclusions remain unchanged. Rule 15's no-login safeguards remain unchanged. This rule permits neither reading/importing contacts from the original files nor copying any other excluded field. Any contact import requires a separate Owner-approved mapping, consent verification, reviewed importer and real-data window. Parent email remains limited to rule 35's invite purpose.

Proposed replacement:

b. This is a manual-entry exception only to rules 12, 13, 15 and 16 for the four fields in 37a. Rule 12's in-memory-only teacher-phone matching and all original-export exclusions remain unchanged. Rule 15's no-login safeguards remain unchanged. This rule permits neither reading/importing contacts from the original files nor copying any other excluded field. Any contact import requires a separate Owner-approved mapping, consent verification, reviewed importer and real-data window. Parent email may be used for parent sign-in and linking under rule 35.

# P5 teacher swap

The new third scope in the meeting change workspace changes the class teacher and eligible meetings from a chosen Bangkok date. It is distinct from the existing selected-meetings editor.

The class teacher changes on the selected Bangkok date. Before that date the new teacher receives preparation access and the current teacher keeps class access while they still have meetings to teach. Eligible meeting reassignment starts on that date. Existing reports, including drafts, remain attributed to their original teacher. Future locked or protected meetings appear separately as needing action, with a class-meetings link and required acknowledgement. Past, reported and cancelled meetings remain in the unchanged list; their teaching/pay records are not rewritten.

Preview and save are server-authorized. The server simulates the ordered edits, returns skipped meetings and conflicts, then rechecks the preview before a single transaction changes the class and eligible meetings. Existing overlap/mixed-class and travel-warning rules remain authoritative. There is no 60-meeting browser limit. Unconfirmed replies retain the same request for retry.

Relief verification should cover more than 60 meetings, draft/submitted/approved reports and locked periods, new teacher roster access, changed scheduling state between preview and save, lost replies, conflict rollback, mixed-class peers and travel acknowledgement. Include a class with no eligible meetings so the class-teacher-only effect is explicit. Builders have not executed database or browser tests.

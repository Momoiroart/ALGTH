# Part 2 decision list (Relief, 28 Nov 2026 16:30; Owner speed-up GO, TEAM_CHAT 87301)

One rule per contested point. Tests check these rules; a fix may not undo one without changing this page first.

1. **Pong's pin label.** EN "You are here". TH "อยู่ตรงนี้" (pronoun-free; the Thai address rule bans คุณ/เธอ/นักเรียน). Test: `/You are here|อยู่ตรงนี้/`.
2. **Lite hero (both themes).** The panel keeps its theme ground (light: lavender/paper token, lightness >= 60; dark: `--stage-night`). The night lantern picture is never bled onto a light panel as a raw square: in Lite it is shown as a framed window, rounded with `--radius-stage` and a visible sand frame (>= 3 px). A dark picture edge is allowed only inside that frame. Pass-9 #9 (light ground) and pass-10 #9 (no raw edge) both hold.
3. **Lone course sign.** The sign always shows the course name and its count ("0 of 12 done" / Thai equivalent) at every width, 375 included. On a wide chart it stands on the water just right of the tower, above the flag; on a chart under 640 px (phone, 3D tablet) it stands whole above the tower tip. Never over the tower (pass 11 #3).
4. **Words on dark.** Every text sample on `/learn` and `/learn/courses` in dark mode is >= 4.5:1 against its real ground (BUG-001). Pass-2 is the checker.
5. **Clouds.** Clouds stay inside the chart frame and never cover a label, sign or pin (r13 list).
6. **Names.** "module(s)"/"ชุด" for a unit; "Continue"/"ไปต่อ" for the next-lesson action; lesson titles "Lesson N · ..."/"บทที่ N · ...".
7. **Defect list freeze (Owner speed-up).** Each review round gives one complete list against the mock. Later rounds may add only regressions or mock mismatches. A taste point under 90 for two rounds goes to the Owner.
8. **Ruling, test speed.** Instead of rewriting passes 2-11 into one test (risk of losing checks), each Part 2 test got its own learner (slots 11-20) so they run 3 at a time (Rule 21: up to 3 lanes); same checks, same sizes.
9. **Owner 29 Nov:** one course = one island (no extra islands); two-line greeting and corner count dot stay. Reviewers must not re-raise these.

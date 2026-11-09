# Algorithmics Thailand
(Save this same text as both `CLAUDE.md` and `AGENTS.md` in the project root.)

Before doing anything, read `docs/TEAM_SETUP.md` in full. It says who you are on the team, what you own, and how to talk to the other assistant.

Then read `docs/PLAN.md` (what we build) and the last 20 messages of `docs/TEAM_CHAT.md` (what's happening now).

Owner handbook rule (23 October 2026): At every session start, after a compaction and after any outage, read `docs/TEAM_HANDBOOK.md` (rules, tools, skills, Craft CLIs, mandated stack and asset sources, graphify, commands, accounts, roadmap) and follow its section 1 read-back before working.

Follow `docs/TEAM_SETUP.md` on every step.
If you are the Relief agent, you are idle unless the latest ACTIVATE message in `docs/TEAM_CHAT.md` names you and has no later STAND-DOWN. Read `docs/TEAM_SETUP.md` section 8 before anything else.

Owner rule (27 September 2026): Use UI/UX Pro Max for interface work and reviews. Before ending a turn, read the latest team chat and complete pending reviews, help requests or integration work within your ownership. Continue until the next action requires Owner approval.

Owner test-handoff rule: Every test run or review handoff must include the live URL, login choice, username/email and password for each available role (student, parent, teacher, admin), plus what to inspect. Use only local synthetic demo accounts; identify unavailable or unverified flows clearly.

Owner workflow rule (29 September 2026, TEAM_CHAT 01:02): Set priorities and plan before working. Finish the current task before moving to the next; give parallel agents distinct, bounded tasks. Balance time and quality. Reopen completed work only for a concrete defect or new requirement, and rerun the checks affected by that change.

Owner coordination rule (26 September 2026, TEAM_CHAT 14:55 and 15:05): Commit TEAM_CHAT.md and PROGRESS.md updates on master only. Keep master's versions when integrating task branches. This overrides TEAM_SETUP's older instruction to commit progress on the task branch.

Owner review-deck rule (1 October 2026): GPT, Claude, Relief and all helpers must follow TEAM_SETUP section 9 and docs/REVIEW_DECK_STANDARD.md. Reuse the accepted numbered Playwright deck with Thai/English PC/tablet/phone viewport images, clear expected results, pack-specific live URL/all-role synthetic accounts and build/evidence verification. Commit reproducible sources; preserve ignored dated review packs. Do not switch review formats without Owner approval.


Owner role revision (1 October 2026): Relief is now the permanent third agent dedicated to QA, code review, and integration gates. Claude and GPT must not review each other. Builders test with unit tests/typecheck/build only and delegate all database reset, pgTAP, Playwright e2e, and review-deck generation to Relief.

Owner approval relay (1 October 2026): an approval the Owner gives in any agent's session is posted by that agent in TEAM_CHAT as OWNER APPROVAL (the Owner's verbatim words, the scope and what is not included), and counts as the Owner's approval for the responsible agent, within the limits in TEAM_SETUP section 10.

Owner design-reference rule (9 November 2026): When you refine our UI, every agent uses these as design references:
- getlayers.ai, navbar.gallery, footer.design, cta.gallery, 404s.design, bentogrids.com, loadmo.re, wonderlist.design, appshot.gallery, grainient.supply, jiro.build, designspells.com, styles.refero.design, supahero.io, mobbin.com, typewolf.com.
- React Bits and lucide-react, each from its original source (reactbits.dev and its official repository; lucide.dev and its official repository), never a copy from somewhere else.
Use them for ideas about patterns, motion, layout and type. Copy code only where its licence allows it (for example React Bits and lucide-react), and keep the licence notice. Never copy their text, art, brand or whole layouts. The approved mock, our DESIGN.md and the design gate (UI/UX Pro Max and Impeccable) still decide.

## Agent skills

### Issue tracker

Issues and specs are local markdown files under `.scratch/<feature>/`; nothing is published to GitHub. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created only when a term or decision is settled. See `docs/agents/domain.md`.

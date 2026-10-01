# Owner review-deck standard

Approved method requested by the Owner on 1 October 2026. Applies to GPT, Claude, Relief and their helpers under [TEAM_SETUP section 9](TEAM_SETUP.md#9-owner-review-deck-standard--1-october-2026).

## Use the existing format

The accepted examples are class browser `review/2026-10-01_0217_class-browser/` and payroll `review/2026-10-01_0755_payroll-export/`. They use numbered screenshots, plain descriptions of where to look and what should happen, a live candidate, a pack-specific account card and explicit evidence limits. Keep this presentation and navigation pattern. Do not introduce a slide deck, stitched phone page, screenshot collage or different review site as its replacement without Owner approval. A separately requested presentation/manual can supplement it and link to its evidence.

Create or extend a topic spec in `platform/tests/review/*.review.ts`. Reuse [capture support](../platform/tests/review/support.ts), [gallery builder](../platform/tests/review/build-index.ts) and [review config](../platform/playwright.review.config.ts). The root assistant alone runs heavy/browser/DB checks in the agreed window; authors and reviewers have bounded, disjoint tasks. A relevant UI change or concrete capture defect justifies rerunning affected checks; unchanged completed gates are reused with their source/build/date identified.

From `platform/`, in the task checkout:

```powershell
$env:REVIEW_TOPIC = 'your-topic'
pnpm review your-topic.review.ts
```

The config creates `D:/prototype1/review/YYYY-MM-DD_HHMM_your-topic/`, even when the command runs in a worktree. An explicit `REVIEW_DIR` may target a new folder with the same dated/topic pattern. Generated artifacts are ignored; commit the capture spec, reusable generator and written manual/source so another assistant can reproduce the delivery.

## One review folder

```text
review/YYYY-MM-DD_HHMM_topic/
  index.html          numbered steps, device/language labels, expected results
  manifest.jsonl      one capture record per image
  accounts.html       this build's live URL and all-role local demo instructions
  verification.json  source/build, executed checks, image checks and limits
  desktop/           1440 × 900 viewport images
  tablet/            834 × 1112 viewport images
  phone/             390 × 844 viewport images
```

Each applicable feature state is captured in Thai and English. Use viewport images (`fullPage: false`) when fixed navigation is present; if a long page needs more screens, give them clear step/screen numbers. Do not imply that a stitched image is what fits on a phone. Scroll intentionally and assert the important values/focus are visible above fixed navigation. Include empty/error and successful states when those behaviors changed. Redact temporary login cards, tokens and private content before capture; public synthetic account details can stay on the separate account card.

Every step explains:

1. **Location:** role → page/tab → action, using the app's actual labels.
2. **Inspect:** the particular control, result or layout being reviewed.
3. **Expected:** a concrete result, such as three approved rows and a payable-only total of 125.35.
4. **Evidence scope:** actual retained demo data, temporary synthetic fixtures, browser-mocked reads, older context or an explicitly marked review-only annotation.

Keep each explanation short. Do not present a mock's passing assertion as a live database/RLS check. For a file download, inspect the actual downloaded bytes/format/content and record that evidence; a screenshot of a button alone does not verify the file. Distinguish distinct cases from reruns, skips and historical evidence.

## Live candidate and accounts

Link `accounts.html` prominently from this pack's index. Do not silently reuse a generic account card that points to another build/port. Include every available role, even when the feature itself is admin-only:

| Role | Login choice | Public local demo identifier | Password | What to inspect |
| --- | --- | --- | --- | --- |
| Student | Student | demo.student.ready | LocalDemo!2026 | Home/map; preserve shared progress |
| Parent | Parent, teacher or admin | demo.parent.a@example.test | LocalDemo!2026 | Linked child/calendar |
| Teacher | Parent, teacher or admin | demo.teacher.a@example.test | LocalDemo!2026 | Relevant staff workflow and permissions |
| Admin | Parent, teacher or admin | demo.admin.a@example.test | LocalDemo!2026 | Changed workflow, expected state and error feedback |

These are the current public synthetic local accounts, not production credentials. Verify rather than assume they still work. Record the live URL, source commit or source-tree identity, served JS/CSS fingerprints, role/device checks actually run and failures/limitations. The login must belong to that built candidate, not a different dev server. If a role or flow is unavailable, state that clearly and explain what the Owner can inspect instead. Never publish real hosted staff/parent credentials, temporary card passwords or private project values.

Verify PC and phone role pages affected by the change, and check available roles on the final candidate so the Owner can use the advertised accounts. Use separate browser contexts. Reads should preserve shared learning state; any fixture writes need the existing exclusive demo window, backup and exact-ID cleanup discipline. Browser emulation does not certify a physical iPhone/iPad/Android device, robot connection, hosted policy or concurrent capacity.

The capture harness uses a dev server; record that separately from the exact built preview used for actual sign-in checks. For a documentation-only change, existing pictures and role evidence may be reused when the application source and served JS/CSS match. Keep their original dates/build identity and label the reuse; do not relabel historical evidence as a newly executed test.

The tracked [payroll verifier](../platform/scripts/review/verify-payroll-deck.mjs) reproduces the accepted payroll pack's eight actual role/device checks, image checks and account card. It is deliberately limited to payroll packs and loopback previews at 5175/5178. From a checkout with the platform dependencies installed, run `node scripts/review/verify-payroll-deck.mjs --pack YYYY-MM-DD_HHMM_payroll-export --url http://127.0.0.1:5175 --asset index-ACTUALHASH.js --mode live`, then the same command with `--mode artifacts`. Use the actual served asset, not this placeholder. Other topics reuse the same format with topic-specific checks; the payroll helper does not certify them. Older local helpers remain dated evidence, not the reproducible source for future handoffs.

For the eight-step operations manual supplement, run the tracked [manual verifier](../platform/scripts/review/verify-launch-manual.mjs): `node scripts/review/verify-launch-manual.mjs YYYY-MM-DD_HHMM_user-manual-update` from `platform/`. It checks the local gallery's Thai/English Guide/Progress views, referenced pictures, links, account-card layout and print styles; the separate payroll verifier supplies actual built-app sign-in evidence. Neither helper is a universal replacement for topic-specific QA.

## Delivery check and follow-up

- Every manifest image is unique, nonempty, the stated viewport size, linked and served successfully; important results are visible and text is readable. Check the account card on a small phone and PC without horizontal overflow.
- `verification.json` records what ran, source/build identity, image/link checks and evidence scope. Keep fixture hygiene and private-data limits explicit; save hashes when comparing artifact bytes.
- Keep previous packs. When a correction produces a new final pack, mark earlier packs as superseded with a link to the replacement. Do not overwrite the old evidence or leave several unlabeled versions competing for Owner approval.
- Update the existing gallery. Publish the final deck URL, live URL, all-role login choices/identifiers/passwords, exact inspection targets, executed checks and the next Owner decision in TEAM_CHAT, PROGRESS and the final chat handoff. Canonical TEAM_CHAT/PROGRESS commits stay on master.
- A user manual/presentation uses the same verified pictures with dated captions, step-by-step instructions and links back to the deck. It clearly separates what is locally ready, what is not yet hosted and what still needs acceptance.

Finish pending authorized reviews/help/integration before stopping. Stop only at a concrete Owner decision; cite its rule or requested plan gate. This standard does not authorize deployment, private-data access, source merges without approval or a change to the launch date. Ownership and the data rules still apply.

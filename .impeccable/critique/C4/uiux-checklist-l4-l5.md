# UI/UX Pro Max checklist · Coding Knight L4/L5 no-save captures

Target basis approved by Owner (TEAM_CHAT 86579): C1 Coding Knight board concept + PLAN_NOW CK game-zone requirements. Generic T1 lesson mocks are explicitly non-comparable and not scored.
Search proof: UI/UX Pro Max `--domain ux` query “responsive game stage action dock readable labels” returned Readable Font Size (≥16px body on mobile), contrast (4.5:1 normal text), accessible names for interactive controls. `--stack react` search run for responsive React accessibility implementation.

| Check | Evidence | Result |
|---|---|---|
| No horizontal page overflow | 44-row `shots/c4cd/report.json`, all `pageOverflowX=0` | PASS |
| Board and dock present at required widths | report rows include board, slot, dock for all 44 initial captures | PASS |
| Action button text EN/TH | `grid.css`: 16px action word, accessible label from `MoveDock`; final desktop/phone images opened | PASS; labels readable at 375/390, full row on phone |
| Touch targets | standard `.kit-move-key` height 56px; Push/Sword phone row 48px; focused CSS and screenshot checked | PASS (48px phone action target; 56px desktop controls) |
| Space hint matches action | player grid test + report: Space queues Push in L4/L5; L5 TH says Push | PASS |
| Stage navigation current stop | jsdom regression proves stage 1 scrollLeft=0, stage 5 centered; runtime 2560/1440/375 confirms stage 1 left edge | PASS |
| Stage trail overflow affordance | jsdom test verifies localized cue appears only when scrollWidth>clientWidth; L5 TH phone runtime: scrollLeft=0, scrollWidth=826, clientWidth=277, visible hint “เลื่อนดูด่านถัดไป”; opened capture `ck-l5-th-375x812-overflow-cue.png` | PASS for cue; remaining stops still require horizontal scroll |
| Stage trail all stops visible | trail is an internal horizontal scroller; only first 4–11 visible at narrow widths | PARTIAL: cue now shows there is more; overview is not simultaneous |
| Bridge is physically legible | Stage4 Right→Push no-save sequence; screenshot has full span, two supports, three planks, feedback “The crate fills the gap. The path is open!”; phone and desktop personally opened | PASS for legibility, still compare against C1 target in independent gate |
| Guardian→rubble distinction | Stage1 Right→Sword no-save sequence; distinct tokenized inline SVG rubble visible in EN/TH, desktop/phone action captures opened | PASS for distinction |
| Reduced motion / calm | existing `prefers-reduced-motion` disables fresh tile animation; newly drawn bridge itself is static; did not run a browser media-emulation capture | PARTIAL / not checked in runtime |
| Dark theme and measured contrast | no dark-theme capture or automated contrast measurement in this gate run | NOT CHECKED |
| Target fidelity score | no numeric score assigned; must personally compare against approved C1 board concept + CK requirements, not generic T1 mocks | NOT CHECKED; Relief gate required |

No DB/Preview access was used. This is builder checklist evidence, not a Relief approval or M1 green.

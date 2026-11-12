# Master Platform Overhaul & Immediate Execution Plan

> **Date:** 2026-11-12  
> **Status:** ACTIVE — AUTHORIZED BY OWNER  
> **Authorizing Mandate (verbatim):**  
> *"put this plan on some doc or memory so we dont miss, tell all agent to arm impeccable hook on. and let all start this need fastest we can as i ask for time estimated yesterday and now all failed. so no mistake again. Thank for all your hardwork"*  
> **Design References:** `docs/design-library/` (18 cataloged sources), `PRODUCT.md`, `design.md`, `.impeccable/design.json`.

---

## 1. Executive Summary & Core Mission

The platform is executing an immediate, uncompromising overhaul. Legacy, confusing POSN-style interfaces and flat static regressions are permanently rejected. The entire platform transitions to **The Lantern Archipelago & Expedition Compass** design system (`design.md`):
- **Student Experience World:** Adventure-led, story-driven learning featuring Zelda BOTW-inspired desert aesthetics, Pong the Sand Seal companion, authentic HKICO past-paper challenges, and an un-compromised Split 3-Zone Workspace.
- **Staff Operations World:** High-density, tactile, scan-friendly operations for teachers and administrators to eliminate scheduling errors, attendance disputes, and manual calculation overhead.

---

## 2. The Triple-Lock Quality Gate (Zero-Regression Guarantee)

To ensure this overhaul achieves maximum velocity with zero visual or functional regressions:

```
+----------------------------------------------------------------------------------------------------+
|                                    TRIPLE-LOCK QUALITY GATE                                        |
+------------------------------------+--------------------------------+------------------------------+
| LOCK 1: CODE & TOKEN GUARD         | LOCK 2: PLAYABLE MOCK PHASE    | LOCK 3: ADVERSARIAL GATE     |
| (Impeccable Hook: ARMED ON)        | (Interactive Decision Deck)    | (Relief Visual Audit)        |
+------------------------------------+--------------------------------+------------------------------+
| • Runs on every .tsx/.css edit.    | • Zero direct production code  | • Unit tests + typechecks    |
| • Blocks un-tokenized raw hex,       prior to interactive playable    alone NEVER grant GATE PASS. |
|   clashing contrast, and CSS drift.|   mockup sign-off.             | • Playwright sweeps at PC    |
| • Enforces 44px/48px touch floors  | • Living Roadmap hosts live      (1920), Tablet (768), and    |
|   and Thai leading >=1.35/1.65.      Old | New comparison mocks.      Mobile (375) in TH and EN.   |
| • Banned: negative tracking on     | • Owner tests live mechanics   | • Adversarial audit verifies |
|   Thai typography.                   directly before code checkout.   3D canvas is alive & >=240px.|
+------------------------------------+--------------------------------+------------------------------+
```

### Mandatory Impeccable Hook Directive for All Agents
All agents (Claude `prototype1-49`, GPT `prototype1-20`, Relief `prototype1-02`) must ensure their local worktree has the Impeccable hook armed ON:
```bash
& "C:/Users/wee__/.claude/profiles/main/plugins/cache/impeccable/impeccable/4.7.0/skills/impeccable/scripts/impeccable.cmd" hooks on
```

---

## 3. Tranche 1: Immediate Overhaul (Boss Feedback + Owner Directives)

Starting immediately in the **Playable Mockup Phase**:

### Priority 1: Student Lesson Workspace & Stepper Top Bar
- **Top Bar (Contextual Stepper — `navbar.gallery` Pattern 1.1):**
  - Contained to `max-w-[1680px]` on `>=1080p`.
  - Sequential milestone nodes (1 to 4) with green completed checkmarks, glowing active pulse (`#663bc4`), and locked upcoming nodes.
  - Quiet auto-save badge (`"Saved ✓"` / `"บันทึกแล้ว"`), bilingual toggle (`TH / EN`), and Next Lesson CTA.
- **Zone 1 (Left): Line-by-Line Code Trace Rail:**
  - Dedicated vertical scroll container (`overflow-y: auto`) with zero whole-page jumping.
  - Sticky line counters (`JetBrains Mono`, tabular figures), execution cursor, and live variable watch inspection.
  - Zero horizontal page bleed on long code lines.
- **Zone 2 (Center): Mission & Task Card:**
  - High-contrast card housing the **5-point contract** (*Do, Have, Done-When, Check, Learn*).
  - Clean challenge interaction without intrusive accordion tabs squeezing the view.
- **Zone 3 (Right): Interactive 3D Island & Game Stage (`Stage3D`):**
  - Live Three.js canvas featuring Pong the Sand Seal and the desert dunes.
  - Minimum height enforced at `240px–340px` (strictly eliminating the legacy `56px` height clamp).
  - Removing hardcoded `'board'` suppression in `islands-hkico.ts`.
  - Elastic step motion (`loadmo.re`) synchronizing character movement with code execution.

### Priority 2: HKICO Authentic Past-Paper Curriculum & Game Islands
- Real past-paper competition problems (Heat Round Paper 1 & Paper 2).
- Unique game stage and character narrative per lesson (desert sand-sifter, dune buggy navigation, solar prism alignment).
- Distinct character personality for Pong beyond a generic blue ball.

### Priority 3: Clarified Parent Login & Invitation Flow
- Complete elimination of the confusing "no password" and "new card" terminology.
- Simplified `/invite` redemption card with a warm, welcoming card layout (`cta.gallery`).
- Single-click LINE notification opt-in and immediate link to their student’s live progress.

### Priority 4: Guided 4-Step Class Creation Wizard (`mobbin.com`)
- Eliminating unlabelled buttons, multi-click friction, and teacher scheduling confusion.
- **The 3 Mandatory Schedule Modes (per Owner Directive):**
  1. **Weekly Class Mode:** Includes explicit **Start Date** picker, recurring day-of-week selector, and automatic term holiday skipping.
  2. **Intensive Class Mode:** Supports high-density bootcamps (e.g., **180 minutes per day** across consecutive days or school breaks).
  3. **Flexible Schedule Mode:** Custom calendar slotting for students with fixed, non-standard specific times.
- Real-time teacher conflict detection and automated salary tier previews.

---

## 4. Whole Platform Overhaul Roadmap (Subsequent Tranches)

```
+──────────────────────────────────────────────────────────────────────────────────────────────────+
|                                    PLATFORM OVERHAUL ROADMAP                                     |
+──────────────────────────────────────────────────────────────────────────────────────────────────+
| TRANCHE 1 (Immediate) | Student 3-Zone Workspace, HKICO Exams/3D, Parent Auth, Class Wizard      |
+───────────────────────┼──────────────────────────────────────────────────────────────────────────+
| TRANCHE 2 (Teaching)  | Teacher Studio, Attendance Locks, Grading Matrix, Classroom Today HUD    |
+───────────────────────┼──────────────────────────────────────────────────────────────────────────+
| TRANCHE 3 (Operations)| Admin Calendar, Automated Payroll, Digital Payslips, Dispute Audit Trail |
+───────────────────────┼──────────────────────────────────────────────────────────────────────────+
| TRANCHE 4 (Ecosystem) | Student "My World" & Quest Map, Parent LINE/PDF Reports, Unified Chrome  |
+──────────────────────────────────────────────────────────────────────────────────────────────────+
```

### Tranche 2: Teacher Studio & Classroom Operations
- **Classroom Today HUD:** High-density live roster (`01-layout-structure.md`) showing real-time student progress across active lesson steps.
- **Attendance & Grading Automation:** One-tap attendance locking, make-up visitor assignment, and homework score matrix.
- **Teacher Pay Transparency:** Real-time lesson log confirmation showing accrued teaching hours and estimated earnings.

### Tranche 3: Admin Operations & Financial Ledger
- **Interactive Operations Calendar:** Drag-and-drop teacher rescheduling with automatic conflict prevention.
- **Automated Rate Calculator & Payroll Preview:** 100% adherence to `SalaryRevision` tiers; zero manually invented rates.
- **Digital Payslips & Dispute Safety:** Itemized digital payslips, formal dispute status workflows, and safe CSV/PDF export.

### Tranche 4: Student Ecosystem & Cross-Platform Chrome
- **Student "My World" Hub:** Island expedition map, trophy room, character customization, and quest progression.
- **Parent Reporting Suite:** Automated weekly summary emails, LINE messaging webhooks, and downloadable term report cards.
- **Universal Platform Chrome:** Shared top navigation, role switcher, dark mode toggle (`SquishSwitch`), and instant search command palette (`Ctrl+K`).

---

## 5. Agent Boundaries & Parallel Execution Tracks

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
|                                  MULTI-AGENT BOUNDARY PROTOCOL                                   |
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
| Track 1: Claude (prototype1-49)                                                                  |
| • Worktree: .worktrees/claude-sleep1109-hkico | Branch: claude/p1-workspace-stepper                  |
| • Ownership: Student 3-Zone Workspace, Contextual Stepper, 3D Game Stage restoration, HKICO      |
| • Boundary: platform/apps/web/src/features/student/, platform/courses/posn/, courses/hkico/       |
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
| Track 2: GPT (prototype1-20)                                                                     |
| • Worktree: .worktrees/gpt-sleep1109-plan | Branch: gpt/p4-class-wizard                          |
| • Ownership: Parent Login & Invite Clarification, Guided Class Creation Wizard (3 Modes)         |
| • Boundary: platform/apps/web/src/features/auth/, features/parent/, features/operations/admin-v2/ |
├──────────────────────────────────────────────────────────────────────────────────────────────────┤
| Track 0: Relief (prototype1-02)                                                                  |
| • Worktree: .worktrees/relief-hkr3b | Branch: relief/tranche3-gate                               |
| • Ownership: Living Roadmap Decision Deck, Playable Mock Coordination, Adversarial Visual Gates   |
| • Boundary: docs/proposals/, tests/review/, docs/TEAM_CHAT.md, docs/PROGRESS.md                   |
└──────────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Phase 1 Deliverables & Owner Decision Gate

1. **Playable Mockup Decision Deck (`docs/proposals/2026-11-12-tranche1-playable-mocks.html`):**
   - Live interactive HTML mockup with Old|New switches.
   - Hosted locally on port `5178`.
2. **Interactive Demonstrations Included:**
   - Playable Student 3-Zone Workspace with live step navigation and interactive 3D stage.
   - Playable 4-Step Class Creation Wizard with interactive toggling between Weekly (with Start Date), Intensive (180m/day), and Flexible schedule modes.
   - Playable Parent Login & Invite Redemption flow.
3. **Owner Review:**
   - Owner tests playable prototypes in browser, verifies feel and layout, and issues final GO before feature branch code implementation.

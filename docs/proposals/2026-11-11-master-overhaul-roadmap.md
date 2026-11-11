# Master Platform Overhaul & Multi-Agent Execution Plan
**Algorithmics Thailand — Comprehensive 4-Role UI/UX Transformation**

> **Date:** 2026-11-11  
> **Prepared by:** Relief (QA, Gatekeeper, Living Roadmap Lead)  
> **Approved Design Foundations:**  
> - `PRODUCT.md` (Product constraints, Thai typography, 18 design-reference catalog)  
> - `DESIGN.md` (Lantern Isles — Warm Tactile Layering, Chunky & Confident, Royal Lantern Amethyst)  
> - `.impeccable/design.json` (Sidecar schemaVersion 2, 8-step tonal ramps, 7 drop-in components)  
> - `docs/design-library/` (56 harvested patterns across all 18 approved design-reference sources)  
> - Student Lesson Brief: `reference/shape.md` (Split 3-Zone Workspace, Dual Stepper + Auto-Play)

---

## 1. Executive Summary & Trace-Back of Directives

### A. Supervisor / Owner Mandate
1. **Full Platform Overhaul:** *"so actually we need full overhaul on our platform, but so-called parts listed there is first on the list. so we prepare for all is the best."*
2. **Tranche 1 First (The Boss's 4 Immediate Priorities):**
   - **Priority 1: Student Lesson & Code Trace UI:** Dedicated scroll section for line-by-line code trace, instant mission clarity (*do / have / done-when / check / learn*), top bar stepper, and responsive tablet/mobile layout.
   - **Priority 2: HKICO Authentic Exam Curriculum & Game Stages:** Real competition past papers, each paired with a dedicated interactive game island (unique story/game per lesson, island per exam, character identity beyond blue ball).
   - **Priority 3: Parent Invite & Login Clarification:** Eliminate confusing "no password" / "new card" concepts, streamline invite redemption, and clarify student linking.
   - **Priority 4: Class Creation Wizard:** Guided multi-step creation flow eliminating multi-click friction, unlabelled buttons, and teacher assignment confusion.
3. **Subsequent Tranches (The 4-Role Overhaul):**
   - **Tranche 2:** Teacher Teaching Studio & Grading Workspace (rosters, progress tracking, unlock controls, session logs).
   - **Tranche 3:** Admin Operations, Calendar, Teacher Pay & Salary Revision.
   - **Tranche 4:** Cross-Platform Polish, High-Contrast Dark Mode & Parent Notification Channels (LINE, Email, PDF).
4. **Governing Workflow Rules:**
   - **Owner Go Before Build (`[[owner-go-before-build]]`):** No builder agent starts implementation until the Owner reviews the plan/roadmap and says "GO".
   - **Builders Never Idle (`[[builders-never-idle]]`):** Queue disjoint, bounded tasks to Claude and GPT so work continues seamlessly in parallel.
   - **Old | New Toggles (`[[old-new-switch-rule]]`):** Every UI change must feature interactive Old|New comparison switches in the Playwright review deck.
   - **Independent QA Gatekeeper:** Relief alone performs all DB resets, pgTAP, Playwright e2e, and design audits. Claude and GPT never review each other.

---

## 2. Multi-Agent Role & File Boundary Mapping

```
+---------------------------------------------------------------------------------------------------+
|                                        OWNER (Supervisor)                                         |
|                                       Issues GO & Approvals                                       |
+---------------------------------------------------------------------------------------------------+
                                                  │
                                                  ▼
+---------------------------------------------------------------------------------------------------+
|                                RELIEF (Gatekeeper & Roadmap Lead)                                 |
|  - Loopback Supabase (127.0.0.1:54321/54322) | Living Roadmap | Design Audits                     |
|  - pgTAP RLS Policies | Playwright E2E Review Decks with Old|New switches                        |
+-------------------------------------------------+-------------------------------------------------+
                                                  │
                         ┌────────────────────────┴────────────────────────┐
                         ▼                                                 ▼
+-------------------------------------------------+ +-----------------------------------------------+
|           CLAUDE (Builder Track 1)              | |             GPT (Builder Track 2)             |
|  Focus: Student, Curriculum & Game Worlds       | |  Focus: Auth, Parent & School Operations      |
|  Exclusive File Boundaries:                     | |  Exclusive File Boundaries:                   |
|  • platform/apps/web/src/features/student/      | |  • platform/apps/web/src/features/auth/       |
|  • platform/courses/posn/                       | |  • platform/apps/web/src/features/parent/     |
|  • platform/courses/hkico/                      | |  • platform/apps/web/src/features/operations/ |
|  • platform/courses/luau/                       | |  • platform/apps/web/src/features/teacher/    |
|  • 2D/3D Island Canvas & Game Engines           | |  • Class Wizard, Teacher Pay & Rosters        |
+-------------------------------------------------+ +-----------------------------------------------+
```

---

## 3. Phased Implementation Roadmap & Estimated Time Calculations

### Phase 0: Immediate Reboot Recovery & Candidate Gate Clear (Parallel)
*Owner action: Review and confirm GO.*

| Track | Task | Owner | Files / Scope | Est. Time |
|---|---|---|---|---|
| **Relief** | Re-verify Supabase loopback on `127.0.0.1` (`pnpm db:start`) | Relief | Local Supabase Docker | 5 min |
| **Relief** | Run Lane A gate sweep on queued heads (25a 2D desert, 15c pupil leaves, audit dropdown, 14a/b, G9 minors) | Relief | `review/`, `.worktrees/relief-hkr3b` | 30 min |
| **Relief** | Deliver Old\|New Review Deck for Lane A to Owner | Relief | `review/2026-11-11_lane-a-sweep/` | 15 min |
| **Claude** | Complete HKICO Stage `sc1-l3` & `sc1-l4` in candidate worktree | Claude | `.worktrees/claude-sleep1109-hkico` | 35 min |
| **GPT** | Fix any Lane A gate defects reported by Relief | GPT | `.worktrees/gpt-sleep1109-g9m` | 20 min |

---

### Phase 1: Tranche 1 Foundations & Interactive Visual Mocks
*Goal: Provide visual Old|New mockups on the Living Roadmap for single-pass Owner approval before heavy code edits.*

| Track | Task | Owner | Reference Patterns | Est. Time |
|---|---|---|---|---|
| **Relief** | Build interactive Living Roadmap page with Old\|New switches for all 4 Tranche 1 priorities | Relief | `docs/design-library/`, `DESIGN.md` | 45 min |
| **Claude** | Author component mockup: Split 3-Zone Student Workspace with independent trace scroll | Claude | Pattern 2.1 Code Trace & Pattern 2.3 Stepper Top Bar | 45 min |
| **Claude** | Author HKICO authentic exam problem structure & game stage layout | Claude | Pattern 1.1 Island Bento & Pattern 3.1 Game HUD | 40 min |
| **GPT** | Author component mockup: Clarified Parent Login & Invite Redemption flow | GPT | Pattern 2.2 Auth Card & Pattern 1.2 Operations Bar | 40 min |
| **GPT** | Author component mockup: Guided 4-Step Class Creation Wizard | GPT | Pattern 3.2 Split Action Rail & Wizard Stepper | 45 min |
| **Relief** | Host preview on port 5178 and present decision deck to Owner for "GO" | Relief | `docs/proposals/2026-11-11-master-overhaul-roadmap.html` | 15 min |

---

### Phase 2: Tranche 1 Parallel Production Build (Post-Owner GO)
*Goal: Parallel construction with zero file collision.*

| Track | Task | Assigned Agent | Bound Directory | Est. Time |
|---|---|---|---|---|
| **Track 1A (Student)** | Implement Split 3-Zone Workspace: dedicated scrollable trace container, syntax glow, live variable watch | Claude | `platform/apps/web/src/features/student/` | 1h 30m |
| **Track 1B (Student)** | Implement Contextual Stepper Top Bar with `TH / EN` toggle, milestone nodes, and verdict next-lesson trigger | Claude | `platform/apps/web/src/features/student/v2/` | 1h 15m |
| **Track 1C (HKICO)** | Build HKICO authentic exam past-paper runner paired with module game mechanics (Paper 1 & Paper 2) | Claude | `platform/courses/posn/`, `courses/hkico/` | 2h 00m |
| **Track 2A (Parent)** | Implement Clarified Parent Invite Redemption & Login: clear copy, student card linking, LINE notification | GPT | `platform/apps/web/src/features/auth/`, `features/parent/` | 1h 30m |
| **Track 2B (Admin)** | Implement Guided Class Creation Wizard: multi-step form, validation, teacher scheduling, pay rule linking | GPT | `platform/apps/web/src/features/operations/` | 2h 00m |

---

### Phase 3: Tranche 1 QA Gate, Playwright E2E Sweeps & Old|New Deck
*Relief handles all verification.*

| Track | Task | Owner | Verifications | Est. Time |
|---|---|---|---|---|
| **Relief** | RLS Security & Access Control Audit | Relief | pgTAP suite on parent links & student traces | 25 min |
| **Relief** | Playwright E2E across all 4 roles (Student, Parent, Teacher, Admin) on PC, Tablet, Phone | Relief | English & Thai viewports (375px, 768px, 1280px, 1920px) | 45 min |
| **Relief** | Generate accepted numbered Review Deck with inline Old\|New screenshots & live synthetic logins | Relief | `docs/REVIEW_DECK_STANDARD.md` compliance | 30 min |
| **Relief** | Hand ready review deck to Owner in browser | Relief | Open in default browser, await Owner sign-off | 10 min |

---

### Phase 4: Tranches 2, 3 & 4 (Full Platform-Wide Overhaul)
*Continuous builder loading following Tranche 1 acceptance.*

| Tranche | Scope & Features | Assigned Agents | Est. Wall Time |
|---|---|---|---|
| **Tranche 2: Teacher Studio** | Full overhaul of teacher dashboards, class unlocking, attendance logs, student submissions, and real-time classroom inspection. | GPT (Lead) + Relief (Gates) | 3h 30m |
| **Tranche 3: Admin & Pay Operations** | SalaryRevision integration, teacher pay rate tables, recurring schedule clash detection, and room booking. | GPT (Lead) + Relief (Gates) | 4h 00m |
| **Tranche 4: Multi-Module Curriculum** | Expansion of all 10 HKICO exam modules (Decision 38), unique 3D/2D game worlds per lesson, and full bilingual audio/visual polish. | Claude (Lead) + Relief (Gates) | 6h 00m |

---

## 4. Total Time Estimate Summary

| Milestone | Active Wall-Clock Time | Working Method |
|---|---|---|
| **Phase 0:** Reboot recovery & Lane A candidate gate sweep | **1h 00m** | Relief leads sweep; builders finish queued heads |
| **Phase 1:** Tranche 1 Living Roadmap & Interactive Mockups | **1h 30m** | Parallel mock production + interactive deck |
| **Phase 2:** Tranche 1 Production Implementation | **3h 30m** | 100% parallel disjoint tracks (Claude & GPT) |
| **Phase 3:** Tranche 1 Full E2E QA, pgTAP & Review Deck | **1h 30m** | Relief dedicated gate sweep across all 4 roles |
| **Total to Complete Tranche 1 (The Boss's Priorities):** | **~7h 30m** | Production-ready, fully tested, Owner-signed |
| **Subsequent Tranches (Complete 4-Role Overhaul):** | **~13h 30m** | Staged across subsequent sessions |

---

## 5. What Happens Next (Awaiting Your "GO")

Once you say **"GO"**:
1. Relief immediately verifies Supabase loopback and executes the Lane A candidate gate sweeps.
2. Relief generates the Living Roadmap update (`docs/proposals/2026-11-11-master-overhaul-roadmap.html`) featuring interactive Old|New toggles for Tranche 1.
3. Claude and GPT are deployed on their strictly file-disjoint parallel tracks to build Tranche 1 with zero idle time and zero cross-file collisions.

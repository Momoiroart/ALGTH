# Tranche 1 UX Specifications: Clarified Parent Login & Guided Class Creation Wizard
**Algorithmics Thailand — Phase 1 Component Mockup & Technical Architecture**

> **Date:** 2026-11-11  
> **Status:** Phase 1 Proposal & Interactive Mockup (Subject to Owner Mockup Review & Approval before Phase 2 Code Implementation)  
> **Author:** GPT (Builder Track 2: Operations, Auth, Parent & Class Architecture)  
> **Reviewer:** Relief (QA, Gatekeeper, Living Roadmap Lead)  
> **Governing Documents:**  
> - `docs/proposals/2026-11-11-master-overhaul-roadmap.md` (Owner approved plan framework at 23:04)  
> - `DESIGN.md` (Lantern Isles, Warm Tactile Layering, Royal Lantern Amethyst `#663bc4`, Forest Scholar Pine `#195b4e` for school operations)  
> - `docs/design-library/` (Pattern 1.1 Stepper, Pattern 1.2 Operations Bar)  
> - Interactive Preview: `docs/proposals/2026-11-11-tranche1-parent-class-wizard-mockup.html`

---

## 1. Problem Statements & Root-Cause Diagnosis

### A. Priority 3: Parent Login & Invite Redemption Clarification
*Boss Feedback: "Parent login: no password concept is confusing; /invite flow and sign-in card unclear ('new card' term not recognisable)."*

1. **The "No Password" Dilemma:**
   - Currently, students sign in with usernames and self-chosen passwords from first login, but parents who visit `/login` encounter a generic "Adult" tab requesting email + password.
   - When parents receive an invite or see a student login card, they frequently try to use their child's username or assume parents have no password, getting blocked with `invalid credentials`.
2. **The Cryptic `/invite` Loop & Privacy Boundary:**
   - `AcceptInvitePage.tsx` currently displays a minimal form requesting a raw 48-character hexadecimal token (`pattern="[a-f0-9]{48}"`).
   - If not signed in, parents are met with `signInFirst` and a bare link to `/login?next=/invite`, causing confusion over which credentials to supply.
   - **Privacy Boundary:** Prior to authentication, an invite token must never leak a child's full name, class roster, or school details. The flow must confirm token validity generically, guide parents to authenticate or set their parent password (minimum 10 characters), and invoke the `accept-parent-invite` edge function securely.
   - **Staff Account Exclusion:** Per `isStaffAccount(auth.roles)`, staff accounts may never act as parent guardians; this guardrail must be clearly communicated.
3. **"New Card" Terminology Confusion:**
   - In operations and admin code (`canGiveNewCard`, `runNewCard`, `newCardReducer`), re-issuing a student's login credential printout was labelled "New Card". Parents and teachers mistook this for ordering a physical RFID or debit card.
   - **Remedy:** Update terminology to **"Issue Replacement Password Card" / "ออกบัตรพิมพ์รหัสผ่านใหม่"**.

### B. Priority 4: Guided 4-Step Class Creation Wizard
*Boss Feedback: "Class creation: too many clicks, plain unlabelled buttons, unclear next step."*

1. **Hidden Accordion Entry:**
   - Class creation is currently collapsed inside `<details className="ops-panel"><summary>New class</summary>` within `ClassesTab.tsx`.
2. **Complex Form Layout:**
   - Inside `QuickClassCreate.tsx`, over 15 disparate fields are presented simultaneously without progressive disclosure.
   - While `QuickClassCreate` already contains setup guard refs, validation checks (`validSetupPupils`, `validClassDates`), and recovery mechanisms, the dense presentation makes recovery from validation errors frustrating.
3. **Visibility of Schedule & Operations:**
   - Administrators need clear, sequential visibility of branch selection, course tracks, instructor assignments, timetable conflicts, and pupil onboarding cards before confirming creation.

---

## 2. Component Design & User Journey Solutions

### Flow 1: Clarified Parent Login & Invite Redemption

```
[Teacher/Admin Generates Invite Token in Operations]
                         │
                         ▼
[Parent Receives Invite Link: /invite?token=<48-hex-token>]
                         │
                         ▼
[Step 1: Invite Verification & Reassurance Screen]
  • Generic reassurance: "Valid Algorithmics Thailand Parent Invitation"
  • Clear Distinction Explainer:
    - Student: Signs in with Username & Login Card to complete coding lessons
    - Parent: Signs in with Email & Private Password (min 10 chars) to view progress
  • Staff Guard: Clear notice that staff accounts cannot be used as parent logins
                         │
                         ▼
[Step 2: Authenticate or Set Parent Credentials]
  • Option A (Existing Parent): Sign in with email + password
  • Option B (New Parent): Enter verified email & create strong password (>= 10 chars)
                         │
                         ▼
[Step 3: Secure Redemption via accept-parent-invite RPC]
  • Backend validates confirmed recipient
  • Links guardian_id to student_id
  • Clears invite token from sessionStorage
                         │
                         ▼
[Step 4: Redirect to /family Dashboard]
  • Student learning journey, attendance, and teacher reports
```

#### Key Architecture & Token Alignment:
- **Palette (Lantern Isles):** Royal Lantern Amethyst (`#663bc4`), Soft Lantern Glow (`#eee7fb`), Warm Sunlit Paper (`#fbf8f3`), Pure Cloud Surface (`#ffffff`), Midnight Ink (`#1b2440`).
- **Typography:** Nunito & Noto Sans Thai (`line-height: >=1.35` for headings, `1.6–1.8` for body, `letter-spacing: normal`).
- **Accessible Touch Floor:** Minimum 44px (48px for primary touch controls).
- **Terminology:** All credential resets labelled **"Issue Replacement Password Card" / "ออกบัตรพิมพ์รหัสผ่านใหม่"**.

---

### Flow 2: Guided 4-Step Class Creation Wizard

```
[Classes Tab: "+ Create New Class" Prominent Primary Action]
                            │
                            ▼
[Step 1: Curriculum & Branch]
  • Branch Selection: Samyan, Pinklao, Ekkamai, Online
  • Course Selection: HKICO Scratch, HKICO Blockly, POSN Python FastX, Luau
  • Class Code Preview & Display Name
                            │
                            ▼
[Step 2: Flexible Schedule & Instructor Assignment]
  • Flexible Schedule Mode Selector (Owner Directive 11 Nov):
    - Mode A: Routine Repeating Class (e.g. Every Monday or Saturday, weekly for N weeks)
    - Mode B: Single Specific Date / Workshop (e.g. 1-day competition workshop or trial session)
    - Mode C: Intensive Holiday Camp / Multi-Session Daily (e.g. 2 sessions/day for 5 consecutive days)
  • Instructor Assignment from active teacher roster with availability checking
  • Classroom Selection with real-time clash indicator (validating tstzrange room bookings)
  • Dynamic session duration, total session count, and timetable preview
  • SalaryRevision pay tier estimate (indicative preview calculated from total planned sessions)
                            │
                            ▼
[Step 3: Pupil Roster & Credentials]
  • Paste or enter student nicknames (one per line)
  • Preview generated student usernames (e.g. pete.s, lin.k)
  • Summary of printable student cards & parent invite links to be created
                            │
                            ▼
[Step 4: Review & Finalize]
  • 4-dimensional summary (Curriculum, Schedule Mode & Dates, Teacher, Roster)
  • Validation readout confirming all required parameters are ready
  • Primary action: "Launch Class & Generate Cards / เปิดห้องเรียนและสร้างบัตร"
```

#### Key Architecture & Token Alignment:
- **Palette (Staff Authority):** Forest Scholar Pine (`#195b4e`), Mint Foam soft surfaces (`#ddece5`), Midnight Ink text (`#193c37`), Card Edge (`#cbbfae`).
- **Progress Stepper (Pattern 1.1):** 4 numbered nodes with active state, completed checkmarks, and bilingual labels.
- **Action Rail:** Sticky bottom operations bar with "Save Draft" / validation readout on left, "Back" and "Continue / Launch" on right.

---

## 3. Disjoint File Boundaries & Multi-Agent Coordination

| Feature Component | Planned Target Directory | Exclusive Builder | Verifications Required |
|---|---|---|---|
| Parent Invite Flow | `platform/apps/web/src/features/family/AcceptInvitePage.tsx` | **GPT** | Vitest unit tests, typecheck |
| Parent Login Card | `platform/apps/web/src/features/auth/LoginPage.tsx` | **GPT** *(Coordinate foundation changes with Claude)* | Auth tests, typecheck |
| Class Creation Wizard | `platform/apps/web/src/features/operations/` | **GPT** | Operations unit tests, typecheck |
| Replacement Card Copy | `platform/apps/web/src/i18n/ops.en.ts`, `ops.th.ts` | **GPT** | i18n test suites |
| Interactive Living Mockup | `docs/proposals/2026-11-11-tranche1-parent-class-wizard-mockup.html` | **GPT** | Visual inspection with Old\|New switches (Relief QA) |

*Strictly isolated from Claude's Track 1 (`features/student/`, `courses/posn/`, `courses/hkico/`).*

---

## 4. Old | New Verification Matrix (For Relief QA Gate Review)

| Surface | Old Implementation | New Implementation |
|---|---|---|
| **Parent Login** | Generic "Adult" tab demanding email + password; no guidance for invited parents. | Dedicated guidance clarifying Student Username Card vs Parent Email Account, with clear invite onboarding path. |
| **Invite Page (`/invite`)** | Form with 48-hex token input; "Sign in first" dead-end; potential confusion over credentials. | Clear bilingual explainer of Parent Account requirements; privacy protection (no student names leaked prior to auth); seamless redemption. |
| **Credential Reset** | Labelled "New Card" (`newCardReducer`), causing confusion with physical cards. | Explicitly labelled "Issue Replacement Password Card" / "ออกบัตรพิมพ์รหัสผ่านใหม่". |
| **Class Creation Entry** | Buried in `<details>` accordion with unlabelled action icons. | Dedicated `+ Create New Class` primary action button opening a structured wizard. |
| **Class Form Layout** | 15+ fields in single form; plain buttons without clear step progression; fixed weekly pattern assumption. | 4-step progressive stepper with flexible Schedule Modes (Routine Weekly, Single Specific Date, Intensive Multi-Session Daily). |
| **Class Actions** | Plain submit button with no schedule summary or card generation preview. | Structured action rail with step validation and full summary before launch. |

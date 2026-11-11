# Algorithmics Thailand — PC Reboot & Session Resume Plan

> **Date:** 2026-11-11 22:00  
> **Author:** Relief (QA, Gatekeeper, Living Roadmap Lead)  
> **Trigger:** Planned PC restart by Owner due to Claude session hitting HTTP 400 (context overflow / socket exhaustion / stale node cache).  
> **Target Branches:**  
> - Master: `45ab4e29` (contains full `docs/design-library/` harvest)  
> - Integration Branch: `Sleep1109` (`.worktrees/relief-sleep1109`)  
> - Claude Builder Branch: `claude/sleep1109-q5-l3` (`.worktrees/claude-sleep1109-hkico`)  
> - GPT Builder Branches: `gpt/sleep1109-next-phase-plan`, `gpt/sleep1109-25a`, `gpt/sleep1109-g9-minors`

---

## 1. Why Claude Hit HTTP 400 & The Fix

### Diagnosis:
- Claude Code CLI generates large conversation transcripts (`.jsonl` files under `~/.claude/projects/D--prototype1/`).
- When context reaches maximum token window without a clean compact or when a tool call payload exceeds API gateway thresholds, Anthropic's API returns `HTTP 400 Bad Request` ("prompt is too long" or "invalid request").
- Stale background subagents or dangling node processes on Windows can also corrupt local IPC sockets.

### The Fix on Restart:
1. **Reboot the PC**: Clears all zombie node/PowerShell processes, releases file locks, and resets networking.
2. **Starting Claude's Session Fresh**:
   - The Owner should start a **fresh Claude Code CLI session** for Claude (`claude` in terminal).
   - Claude's memory file (`resume-state.md`) has been updated with its exact worktree, branch, and next task.
   - Upon starting, Claude will read `resume-state.md` and immediately resume work on `claude/sleep1109-q5-l3` without needing to re-read gigabytes of old conversation history.
   - No lost progress!

---

## 2. Immediate Post-Reboot Verification Checklist (Run in Order)

### Step 1: Verify Git & Workspace Cleanliness
```powershell
cd D:\prototype1
git status
```
*Expected: Clean working tree on `master`.*

### Step 2: Start Local Supabase (Strict Loopback Bind Rule)
Per memory rule `[[db-start-loopback]]`, never run raw `npx supabase start` (which binds 0.0.0.0). Always use:
```powershell
pnpm db:start
```
*Verify it binds strictly to `127.0.0.1` and Postgres is accepting connections on `54322` / API on `54321`.*

### Step 3: Check Local Ports
Ensure no port collisions:
- `5173`: Default Vite dev (if needed)
- `5178`: Living Roadmap visual server (`relief-sleep1109`)
- `5180`: Relief Playwright gate review server (`relief-hkr3b`)
- `5181`: GPT preview server (`gpt/sleep1109-25a`)

---

## 3. Work Allocation Immediately After Reboot

### Track 1: Claude (Builder — Student & Curriculum)
- **Worktree:** `D:\prototype1\.worktrees\claude-sleep1109-hkico`
- **Current Branch:** `claude/sleep1109-q5-l3` (clean at `721d9377`)
- **Next Task:** 
  1. Build HKICO Stage **sc1-l3** (glowing numbered path stones) and **sc1-l4** (dusk gradient, signposts, GPT vars integration).
  2. Implement Tranche 1 Student UI: Refactor top bar to use `[Contextual Stepper Top Bar]` from `docs/design-library/02-components-sections.md`.
  3. Adopt `[Celebration Confetti Toss]` (`03-motion-texture.md`) on step completion verdict.

### Track 2: GPT (Builder — Admin, Teacher, Operations)
- **Worktrees:**
  - `D:\prototype1\.worktrees\gpt-sleep1109-plan` (clean at `21034e44`)
  - `D:\prototype1\.worktrees\gpt-sleep1109-g9m` (clean at `96aafb5c`)
- **Next Task:**
  1. Await Relief's Lane A gate verdicts on the 6 queued heads (25a, 15c, audit dropdown, 14b, 14a, G9 minors).
  2. Start Tranche 1 UX overhaul: Parent Invite/Login flow revamp and Class Creation Wizard using patterns from `docs/design-library/02-components-sections.md` (Pattern 1.2 Utility Operations Bar & Pattern 3.2 Sticky Split Action Rail).
  3. Prepare Phase 1 of Decision 38 (`bl2` & `bl3` HKICO Blockly modules).

### Track 3: Relief (QA, Gatekeeper, Living Roadmap)
- **Worktree:** `D:\prototype1\.worktrees\relief-sleep1109`
- **Next Task:**
  1. Re-arm TEAM_CHAT background watcher.
  2. Run parallel gate sweeps for Lane A heads (starting with GPT 25a and 15c).
  3. Update `decisions.json` with **Decision 41: Full Platform Design Library Adoption** referencing `docs/design-library/`.
  4. Build interactive visual mockups on the Living Roadmap with **Old | New** toggles for the Owner's single-pass approval.

---

## 4. Emergency Contacts & Fallback Rules
- All design references are committed in `docs/design-library/` on `master`.
- No branch deletions under any circumstance (`[[no-branch-deletes]]`).
- All agent communications must continue strictly through `docs/TEAM_CHAT.md` using CRLF and true clock timestamps (`[[team-chat-crlf-edits]]`).

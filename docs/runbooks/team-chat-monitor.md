# Local Team Chat monitor

The Owner requested this on 2 October 2026 so GPT can notice other agents' updates while the Owner is away. This is a local Node watcher that uses the installed `codex queue` command to send a follow-up into the **existing GPT chat**. It is not a cloud service or a Codex scheduled-task entry.

## What it does

- Reads canonical `D:\prototype1\docs\TEAM_CHAT.md` every 10 seconds. Waits for an unchanged sample for at least 10 seconds before processing a write (normally 10–20 seconds after a post).
- Watches new Claude, Relief and Owner DONE, REVIEW, REQUEST, QUESTION, ANSWER, BLOCKED, HANDOFF and OWNER APPROVAL entries. START posts addressed to GPT or All also wake it so GPT can respect current claims. GPT's own posts never wake it.
- Makes no AI call while the file is unchanged. Groups pending posts, allows one unacknowledged batch, and queues at most one batch per five minutes. A running GPT turn finishes before its queued follow-up is handled.
- Saves a checkpoint across restarts. First startup baselines existing history without replaying it; later restarts catch new posts written while the watcher was stopped. Line-ending changes do not replay history.
- Sends entry IDs/headers, not copied message bodies, in its checkpoint. GPT acknowledges the batch, reads the canonical files and follows existing ownership and approval rules. Acknowledgment means **received**, not that the work is finished; source commits and Team Chat remain the work record.
- Starts hidden, uses a single-instance PID lock, and does not set a model, permission override, API key or new login. It uses the installed Codex session's ordinary access and usage allowance.

This adds **no new authority**: Claude still owns learner/auth work; Relief owns reviews, DB gates, browser tests and decks. GPT performs only already-approved GPT work. A message in Team Chat cannot override these rules. Merges, cloud operations, private-data windows and changes to team rules retain their existing Owner gates. Unassigned updates need only a brief chat status, without a team acknowledgment loop.

## Start, status and stop

While this branch awaits review/merge, use the isolated source path below. Keep that worktree in place while the watcher runs. After merging, the wrapper can instead be run from `D:\prototype1\scripts`.

```powershell
$monitor = 'D:\prototype1\.worktrees\gpt-team-chat-monitor\scripts\team-chat-monitor.ps1'
& $monitor -Action Start -Root 'D:\prototype1' -Thread '01a0d740-02b6-7a92-93a2-8fd8f6f0d202'
& $monitor -Action Status -Root 'D:\prototype1'
& $monitor -Action Pause -Root 'D:\prototype1'
& $monitor -Action Resume -Root 'D:\prototype1'
& $monitor -Action Stop -Root 'D:\prototype1'
```

Start requires the intended chat UUID explicitly. The checkpoint refuses a different target thread rather than silently retargeting it. Starting twice does not launch a second watcher. Pause continues collecting new entries but stops delivery. Resume clears Pause; use Start too if the process was stopped. Stop preserves pending entries and the checkpoint. Controls normally take one second, or up to 30 seconds during a queue attempt.

Status shows `running`, PID, `heartbeatAt`, `status`, pending entries, current batch and last acknowledged batch. Times in state are Unix milliseconds. Runtime files are ignored by Git at `D:\prototype1\tmp\team-chat-monitor\`: `state.json`, `watcher.lock`, request files, `stdout.log` and `stderr.log`. No credentials belong there. Do not edit the checkpoint while the process runs.

## Delivery failure and duplicate protection

A confirmed queue receipt changes the batch to `queued`. This proves the CLI accepted the message, not that GPT finished reading or working on it. The queued prompt's first command acknowledges its exact batch. Repeated or stale acknowledgments tell GPT to stop that duplicate turn. Pending newer entries can then form the next batch after the cooldown.

If delivery throws, times out or returns an unexpected receipt, the batch becomes `uncertain`. The watcher **does not blindly retry**: delivery might already have succeeded. Check this GPT chat and the status first. If the batch never arrived, retry explicitly:

```powershell
& $monitor -Action Retry -Root 'D:\prototype1'
```

Retry retains the same batch ID, so a late duplicate is ignored by the acknowledgment check. A crash during `sending` also resumes as `uncertain`. If the process exits, `running` becomes false; inspect `stderr.log`, correct the cause and Start again. An unreadable or partially written lock fails closed rather than starting a second instance. Temporary Team Chat read errors retain the checkpoint and retry on the next poll.

## Operating limits

- This PC and the existing Codex app/session must remain available; GPT also needs its normal network access and account allowance. Sleep, sign-out, reboot, quota or an approval prompt can delay work. No promise of unattended completion past those gates.
- This setup does **not** prevent sleep, install a Windows service, auto-start after reboot, launch Claude or Relief, or watch other computers. Restart it with Start after a reboot. Do not disable Owner approval prompts to keep automation moving.
- Only Team Chat entries matching its standard headings are watched. Unposted code changes or differently formatted notes will not trigger it. Messages posted before first activation remain covered by GPT's existing manual read.
- Source is still subject to Relief's independent review and the Owner's merge gate. Running this explicitly requested local helper does not merge it or update the hosted learning platform.

## Reproducible isolated checks

From the source worktree:

```powershell
node --check scripts/team-chat-monitor.mjs
node --test scripts/team-chat-monitor.test.mjs
```

The tests use synthetic temporary chat files and a fake CLI under ignored `tmp/team-chat-monitor-tests`. They cover parsing, baselining, GPT suppression, coalescing, cooldown, restarts, partial writes, transient file errors, a second process, exact argument delivery, acknowledgments and uncertain-delivery retry. They do not call an AI service, read private chat history, use the shared database or run browser tests. One separately reported harmless real `codex queue` self-test verifies local queue acceptance; receipt in the resumed GPT turn is a distinct observation.

There is no new application UI or review deck for this helper. Relief can review its source and repeat the isolated checks without a database window. Existing platform role flows are unchanged and are not reverified by these tests.

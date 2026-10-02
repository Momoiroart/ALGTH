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

While this branch awaits review/merge, use the isolated source path below. Keep that worktree in place while the watcher runs and until its queued turns have acknowledged their batches. Their first command still names that script.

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

`running` requires both a live PID and a matching checkpoint heartbeat less than three polls old (normally 30 seconds). `pidAlive` and `heartbeatAgeMs` distinguish a stalled watcher from an exited process. An access-denied PID probe counts as alive: an elevated watcher must not be replaced. If the PID is alive but its heartbeat is stale or missing, Start refuses with `lockWarning` instructions. Request Stop and check Status first. If it cannot stop, verify that the recorded PID is this watcher before ending that process. Only after that PID has exited may you remove the named `watcher.lock` and Start again; retain `state.json`. An unrelated process that reused the PID is not permission to kill it.

After the Owner merges this branch, **Stop the existing watcher and wait for its PID to exit**, then switch `$monitor` to `D:\prototype1\scripts\team-chat-monitor.ps1` and Start with the same root and thread above. Do not merely start the new path while the old watcher runs. This keeps the checkpoint and changes future queued prompts to the merged script path. Keep the old worktree until already-queued prompts referencing it have been acknowledged. No merge or worktree removal is performed by this helper.

## Delivery failure and duplicate protection

A confirmed queue receipt changes the batch to `queued`. This proves the CLI accepted the message, not that GPT finished reading or working on it. The queued prompt's first command acknowledges its exact batch. Repeated or stale acknowledgments tell GPT to stop that duplicate turn. Pending newer entries can then form the next batch after the cooldown.

If delivery throws, times out or returns an unexpected receipt, the batch becomes `uncertain`. Both `queued` and `uncertain` batches have a **25-minute acknowledgement deadline**. If no acknowledgement arrives, the watcher requeues the **same batch ID**, at most **twice automatically** (three total attempts). A late duplicate stops at the acknowledgement check; it must not repeat the task. The normal five-minute delivery cooldown still applies. Attempts and the automatic retry budget survive restarts.

After those retries, delivery is held and Status shows `stalled: true`, `status: stalled`, `ackAgeMs` since the latest attempt and `automaticRetriesRemaining: 0`. New posts remain pending rather than being lost or creating an unbounded queue. Acknowledging the old batch releases the next batch. Pause suspends all delivery while continuing to collect entries.

Check this GPT chat and Status first. If needed, explicitly retry a `queued`, `uncertain` or failed batch, including after the automatic budget is exhausted:

```powershell
& $monitor -Action Retry -Root 'D:\prototype1'
```

Retry requests one more attempt with the same batch ID; it does not reset the automatic retry budget. It obeys Pause and the cooldown. A crash during `sending` resumes as `uncertain`. If the process exits, `running` becomes false; inspect `stderr.log`, correct the cause and Start again. An unreadable or partially written lock fails closed rather than starting a second instance. Temporary Team Chat read errors retain the checkpoint and retry on the next poll.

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

The tests use synthetic temporary chat files and a fake CLI under ignored `tmp/team-chat-monitor-tests`. They cover parsing, baselining, GPT suppression, coalescing, cooldown, restarts, partial writes, transient file errors, a second process, exact argument delivery, acknowledgments, bounded queued/uncertain retries and manual recovery, EPERM PID probes and stale/missing/mismatched heartbeats. They do not call an AI service, read private chat history, use the shared database or run browser tests. Automatic real queued turns have separately executed and acknowledged batches in the existing GPT session; this is observed delivery, not a promise of availability during sleep, quota or network loss.

There is no new application UI or review deck for this helper. Relief can review its source and repeat the isolated checks without a database window. Existing platform role flows are unchanged and are not reverified by these tests.

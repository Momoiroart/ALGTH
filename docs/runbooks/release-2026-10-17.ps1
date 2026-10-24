# Release 17 Oct 2026 (path B: master with the POSN Python course) - ONE script the Owner runs himself.
# Prepared by Relief. Follows docs/runbooks/release-2026-10-17.md and boss-preview.md sections 4-8 step by step.
# You sign in to Supabase in YOUR browser when asked. No password, key or token is typed into this script, and
# nothing is sent to any agent. At every risky step it stops and asks you to type "yes".
# It ALWAYS unlinks and logs out of Supabase at the end, also after an error.
#
# How to run (plain PowerShell window, NOT inside D:\prototype1):
#   powershell -ExecutionPolicy Bypass -File D:\prototype1\docs\runbooks\release-2026-10-17.ps1
#
# Before you start: (1) tell the agents to pause; (2) make a backup of the PREVIEW database in the Supabase
# dashboard (Database -> Backups); (3) have the preview project's reference id ready (Project settings -> General).

$ErrorActionPreference = 'Stop'
$Release = 'ccbeb338e7da3bd3873bb7ab1db8db9b76b0db7c'   # master after "merge POSN Python" (Owner approval 17 Oct 23:54)
$Expected = @(
 '20261004101500_operational_courses','20261004110000_operational_course_pay','20261004112500_operational_course_review_guards',
 '20261004112600_class_teacher_course_guard','20261004115900_nullable_class_teacher','20261004120000_class_operations_details',
 '20261004123000_irregular_session_batches','20261004133000_course_pay_default_choice','20261004133100_batch_pay_default_choice',
 '20261004153000_class_round_review','20261004160000_batch_open_pay_period','20261004170000_bulk_lesson_access',
 '20261005083000_schedule_copy','20261005085000_meeting_reports','20261005120000_import_run_metadata',
 '20261005130000_hint_after_completion','20261005140000_clean_retry','20261005150000_history_store',
 '20261005174500_retire_imported_teaching_logs','20261007010000_booking_sharing_travel','20261007011000_explicit_mixed_bookings',
 '20261007012000_mixed_booking_pay','20261007022500_atomic_mixed_group_union','20261007030000_mixed_session_edit',
 '20261007113000_session_range_edit','20261008120000_edit_mixed_meeting','20261009090000_candidate_review_fixes',
 '20261009110000_same_time_highest','20261009120000_candidate_round2','20261010130000_audit_admin_read_initplan',
 '20261010150000_approved_teacher_overlap','20261010153000_case_highest_overlap','20261014231500_school_room_catalog',
 '20261016063000_import_catalog_rooms','20261016093000_readable_session_history','20261016100000_class_setup',
 '20261016110000_lesson_step_keys','20261016113000_teacher_swap','20261016120000_schedule_swap','20261016130000_code_cases')

function Step($n, $text) { Write-Host ''; Write-Host "=== Step $n. $text ===" -ForegroundColor Cyan }
function Confirm-Yes($question) {
  $answer = Read-Host "$question  Type yes to go on"
  if ($answer -ne 'yes') { throw "Stopped by you at: $question" }
}
function Run($what) {
  $rest = @($what | Select-Object -Skip 1)
  & $what[0] @rest
  if ($LASTEXITCODE -ne 0) { throw "This command failed: $($what -join ' ')" }
}

$loggedIn = $false
$result = 'not finished'
try {
  Step 1 'Export the approved release outside the repo'
  if ((node --version) -notmatch '^v24\.') { throw 'Node must be 24.x' }
  Write-Host "pnpm $(pnpm --version)"
  git -C D:\prototype1 merge-base --is-ancestor $Release master
  if ($LASTEXITCODE -ne 0) { throw 'Release is not on master.' }
  git -C D:\prototype1 diff --quiet $Release master -- platform
  if ($LASTEXITCODE -ne 0) { throw 'Platform differs from master: ask Relief for the current release SHA.' }
  New-Item -ItemType Directory -Path D:\algth-cloud -Force | Out-Null
  $archive = "D:\algth-cloud\preview-source-$Release.zip"
  $source = "D:\algth-cloud\preview-source-$Release"
  if (-not (Test-Path -LiteralPath $source)) {
    git -C D:\prototype1 archive --format=zip -o $archive $Release platform
    if ($LASTEXITCODE -ne 0) { throw 'Release export failed.' }
    Expand-Archive -LiteralPath $archive -DestinationPath $source
  } else { Write-Host 'Export already exists; reusing it.' }
  Set-Location "$source\platform"
  if (-not (Test-Path 'supabase\bootstrap\content.sql')) { throw 'Export incomplete (no content.sql).' }
  Run @('pnpm','install','--offline','--frozen-lockfile')

  Step 2 'Backup'
  Confirm-Yes 'Did you make a backup of the PREVIEW database in the Supabase dashboard just now?'

  Step 3 'Sign in (in your browser), link the PREVIEW project, dry run'
  Run @('pnpm','exec','supabase','login')
  $loggedIn = $true
  $ref = Read-Host 'Paste the PREVIEW project reference id (20 letters; it is not secret, it stays on this PC)'
  if ($ref -notmatch '^[a-z0-9]{20}$') { throw 'That does not look like a project reference id.' }
  Run @('pnpm','exec','supabase','link','--project-ref',$ref)
  pnpm exec supabase projects list
  Confirm-Yes 'In the list above, is the linked (marked) row the separate PREVIEW project (not TEST, not production)?'
  # The CLI writes status lines (e.g. "Initialising login role...") to stderr; Windows PowerShell 5.1 would turn
  # them into errors under 'Stop', so capture this one command with 'Continue' and judge it by its exit code.
  $ErrorActionPreference = 'Continue'
  $dry = (& pnpm exec supabase db push --dry-run 2>&1 | ForEach-Object { "$_" } | Out-String)
  $dryCode = $LASTEXITCODE
  $ErrorActionPreference = 'Stop'
  if ($dryCode -ne 0) { Write-Host $dry; throw 'The dry run failed (see the lines above). Nothing was pushed.' }
  Write-Host $dry
  $found = [regex]::Matches($dry, '(\d{14}_[a-z0-9_]+)') | ForEach-Object { $_.Groups[1].Value } | Select-Object -Unique
  $missing = $Expected | Where-Object { $found -notcontains $_ }
  $extra = $found | Where-Object { $Expected -notcontains $_ }
  Write-Host "Dry run lists $($found.Count) migrations; expected 40. Missing: $($missing.Count). Extra: $($extra.Count)."
  if ($found.Count -ne 40 -or $missing.Count -or $extra.Count) {
    if ($missing) { Write-Host "Missing: $($missing -join ', ')" -ForegroundColor Yellow }
    if ($extra) { Write-Host "Extra: $($extra -join ', ')" -ForegroundColor Yellow }
    throw 'The dry run does not list exactly the 40 expected migrations. Nothing was pushed.'
  }

  Step 4 'Push the database changes and deploy the server functions'
  Confirm-Yes 'Push the 40 migrations to the PREVIEW database now?'
  Run @('pnpm','exec','supabase','db','push')
  Confirm-Yes 'Deploy all 13 server functions (including the new setup-class) now?'
  Run @('pnpm','exec','supabase','functions','deploy')
  Write-Host 'ALLOWED_ORIGINS is kept from the last release (only change it if your Netlify address changed).'

  Step 5 'POSN Python course content (SQL editor, one query)'
  $sql = "select set_config('algth.preview_target', 'preview', true);`r`n" + (Get-Content -Raw -Encoding UTF8 'supabase\bootstrap\posn-python-course.sql')  # UTF8: PS 5.1 reads ANSI by default and garbles Thai
  Set-Clipboard -Value $sql
  Start-Process "https://supabase.com/dashboard/project/$ref/sql/new"
  Write-Host 'The full SQL (confirmation line + course file) is now on your clipboard and the PREVIEW SQL editor is opening.'
  Write-Host 'Paste it there and press Run ONCE. It refuses a non-preview database and is safe to run twice.'
  Confirm-Yes 'Did it finish with "Success" (no error)?'
  $result = 'database and functions done'
}
catch {
  Write-Host ''; Write-Host "STOPPED: $($_.Exception.Message)" -ForegroundColor Red
  $result = "stopped: $($_.Exception.Message)"
}
finally {
  if ($loggedIn) {
    Step 6 'Always log out of Supabase'
    pnpm exec supabase unlink
    Write-Host 'When asked "Do you want to log out?", type y.'
    pnpm exec supabase logout
    pnpm exec supabase projects list
    Write-Host 'The last command must REFUSE (no access token). If it still lists projects, run: pnpm exec supabase logout'
  }
}

if ($result -eq 'database and functions done') {
  Step 7 'Build the website and drop it on Netlify'
  Set-Location D:\algth-cloud
  node D:\prototype1\platform\scripts\cloud-build.mjs --target preview --commit $Release
  if ($LASTEXITCODE -ne 0) { Write-Host 'Build failed: do NOT upload. Tell Relief the step.' -ForegroundColor Red; exit 1 }
  Write-Host 'If build.problems is 0: open Netlify -> your preview site -> Deploys, and drag the WHOLE folder printed after build.folder.'
  Write-Host "Write this in the Netlify deploy notes: $Release"
  Write-Host 'Then in the hosted admin: Classes -> pin POSN Python to the class(es) that should have it and open its lessons.'
  Write-Host 'Finally tell Relief: "cleanup passed, deployed" (no cloud output, no passwords). Relief then checks the live site.'
} else {
  Write-Host "Tell Relief only this line: $result" -ForegroundColor Yellow
}

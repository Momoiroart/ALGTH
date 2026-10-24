/**
 * Every code the migration tools may print (DATA_RULES rule 25). Output keys and error codes come only from
 * this list, so a source value can never reach stdout or stderr disguised as a code. Add codes here, never
 * build one from data at a call site.
 */
const CODES = [
  // H1 history projection: fixed diagnostics and counters, never source values.
  'history', 'source_records', 'parsed', 'structurally_invalid', 'blank_skipped', 'out_of_window', 'decision_reviews',
  'exact_duplicate', 'needs_review', 'explicitly_excluded', 'accepted', 'meetings', 'people', 'aliases',
  'notes', 'present', 'absent', 'unknown', 'matched', 'unmatched', 'conflicting', 'excluded', 'slots',
  'class_anchor_missing', 'meeting_time_seconds', 'meeting_conflict', 'meeting_too_large', 'alias_limit',
  'key_collision', 'history_invalid', 'history_date', 'history_duration', 'history_author', 'history_person',
  'history_link', 'history_link_classes', 'history_link_people', 'history_link_reports', 'history_text_limit', 'history_attendance', 'history_overlap', 'history_decision_changed',
  // H2 history apply: batch outcomes, receipt count keys and the driver's own checks.
  'batches', 'applied', 'replayed', 'class', 'comment', 'history_counts_mismatch', 'history_safety_changed',
  // The handler's own counters and generic counts.
  'suppressed', 'console', 'warnings', 'writes', 'files', 'rows',
  // Offline bundled ClassDB rehearsal: aggregate keys and fixed hold reason only.
  'synthetic_rehearsal', 'synthetic_snapshot_held', 'current_candidate', 'archive_candidate', 'needs_review',
  'synthetic_completeness_acknowledged', 'source_freshness_unavailable', 'importrange_lag_unavailable',
  'availability_unavailable', 'end_date_comparison_unavailable', 'production_basis_undecided', 'operational_writes',
  // Toolkit failures.
  'internal_error', 'unregistered_code', 'unsafe_output', 'usage', 'syntax_error', 'module_not_found',
  'timeout', 'aborted', 'network_failed', 'connection_refused', 'host_not_found',
  'file_not_found', 'file_access_denied', 'file_is_directory', 'file_exists', 'file_busy', 'disk_full', 'file_error',
  'unsafe_name', 'path_in_repo', 'root_not_allowed', 'run_folder_limit',
  'ref_key_invalid', 'ref_id_invalid',
  // CSV parser (scripts/import/csv.ts); positions only.
  'csv_invalid_limit', 'csv_column_limit', 'csv_record_limit', 'csv_unexpected_character', 'csv_unclosed_quote',
  'csv_missing_header', 'csv_invalid_column_index', 'csv_ambiguous_mapped_header', 'csv_missing_mapped_header',
  'csv_reused_mapping',
  // Postgres SQLSTATE and PostgREST (K21); a raise's fixed text maps through the caller's message table.
  'db_unique_violation', 'db_foreign_key_violation', 'db_check_violation', 'db_not_null_violation',
  'db_exclusion_violation', 'db_invalid_text', 'db_invalid_parameter', 'db_value_too_long', 'db_permission_denied',
  'db_undefined_function', 'db_serialization_failure', 'db_deadlock', 'db_lock_not_available', 'db_query_canceled',
  'db_connection_failed', 'db_raised', 'db_no_data_found', 'db_no_rows', 'db_jwt_rejected', 'db_request_failed',
  'db_error',
  // Supabase Auth (fixed GoTrue codes only).
  'auth_email_exists', 'auth_user_already_exists', 'auth_user_not_found', 'auth_user_banned',
  'auth_invalid_credentials', 'auth_email_not_confirmed', 'auth_weak_password', 'auth_session_expired',
  'auth_bad_jwt', 'auth_not_admin', 'auth_validation_failed', 'auth_over_request_rate_limit', 'auth_failed',
  // R4 inputs and workbook (positions only).
  'file_not_utf8', 'layout_mismatch', 'workbook_not_utf8', 'workbook_layout_changed', 'workbook_row_width',
  'workbook_row_id', 'workbook_invalid_tab', 'decision_invalid', 'decision_missing', 'decision_address', 'decision_meeting_word', 'decision_long_number',
  // R4 counts: files, entities and diff states.
  'classdb', 'registrations', 'applications', 'feedback', 'classes', 'candidates', 'suggested', 'teachers',
  'pupils', 'memberships', 'rooms', 'branches', 'courses', 'reports', 'linked', 'problems', 'tabs', 'clashes',
  'new', 'changed', 'same', 'carried',
  // R4 problem codes (MIGRATION_PLAN 7.7).
  'placeholder_code', 'duplicate_code', 'missing_code', 'code_shape', 'teacher_unmatched',
  'teacher_multiple_applications', 'teacher_no_login_email', 'pupil_unregistered', 'pupil_duplicate_registration',
  'name_review', 'weekday_derived', 'multi_day', 'pattern_missing', 'unusual_duration', 'end_date_suspect',
  'slot_drift', 'class_ended', 'course_unmapped', 'room_unmapped', 'branch_unmapped',
  // R8 apply, verify and undo: targets, session and steps.
  'target_not_allowed', 'target_marker_missing', 'target_marker_found', 'target_ref_mismatch', 'target_invalid',
  'terminal_required', 'plan_changed', 'run_state_invalid', 'http_failed', 'edge_failed', 'account_not_eligible',
  'provision_cleanup_required', 'adult_email_required', 'admin_required', 'purge_failed', 'auth_delete_failed',
  'apply', 'undo', 'step', 'created', 'existing', 'linked', 'missing', 'skipped', 'errors', 'removed', 'failed',
  'provisioned', 'label_missing', 'members_added', 'clash_count', 'closed_days', 'sessions', 'verify', 'privacy', 'run_has_reports',
  'run_unavailable', 'unknown_key', 'start_date_suspect', 'hidden', 'headers', 'recorded', 'checked', 'ref_key_changed',
  'room_missing', 'pending', 'run_busy', 'tls_failed', 'run_open', 'room_shared_mismatch',
  // nologin-check (E1, E2 and G1 on a live target, Claude 30 Sep 06:50), printed as nologin.<key>.
  'nologin', 'expected', 'refused', 'leftover', 'after_bad', 'nologin_not_refused', 'nologin_probe_failed', 'nologin_account_unsafe', 'nologin_not_removed',
  // purge-pupil (one deletion request, Claude 30 Sep 19:47 privacy P2 #2), printed as purge.removed and purge.failed.
  'purge', 'pupil_not_found', 'pupil_not_removed',
  // migration_verify keys (MIGRATION_PLAN section 10), printed as verify.<key>.
  'classes_not_algonova', 'classes_without_code_must_be_0', 'classes_without_branch', 'classes_without_pattern',
  'classes_without_start', 'classes_without_sessions', 'sessions_outside_dates_must_be_0',
  'sessions_before_cutover_must_be_0', 'members', 'members_after_first_session_must_be_0', 'roster_pupils',
  'roster_with_username_must_be_0', 'roster_with_other_roles_must_be_0', 'nologin_bad_account_must_be_0',
  'nologin_user_metadata_must_be_0', 'nologin_orphans_must_be_0', 'teaching_logs', 'attendance', 'payouts',
  'example_test_accounts_must_be_0', 'other_orgs_must_be_0', 'import_batches_must_be_0', 'tables_without_rls_must_be_0',
  'anon_table_grants_must_be_0', 'rates_confirmed', 'pay_locks_enabled_must_be_0', 'imports_enabled_must_be_0',
  'cutover_is_go_live',
  // R16 ops_health keys (MIGRATION_PLAN 8.6), printed as health.<key>; the switch and no-login keys above are shared.
  'health', 'attention', 'cutover', 'go_live', 'orphans', 'classless', 'reports_waiting', 'reports_waiting_over_48h', 'reports_returned', 'reports_draft_over_48h',
  'sessions_unreported_over_48h', 'teachers_active', 'teachers_never_signed_in', 'classes_without_session_next_7d',
  'classes_sessions_end_within_14d', 'roster_pupils_without_class', 'migration_runs_open_must_be_0',
  // Local privacy checks on this PC (section 10), printed as privacy.<key>; each must be 0.
  'names_with_pupil_name', 'display_names_with_surname', 'teacher_full_names', 'rooms_with_links', 'names_with_contact',
  // R19 historical pay comparison (runbook r19-acceptance-preparation section 2), printed as r19.<key>; positions only.
  'r19', 'reference', 'payable', 'nonpayable', 'teacher_map_missing', 'duplicate_record', 'reference_missing', 'amount_unavailable',
  'rule_unconfirmed', 'period_mismatch', 'teaching_date_unreadable', 'blocked', 'compared', 'mismatched',
  'net_zero_not_a_pass', 'case_pass', 'ready_for_official_pay', 'r19_input_invalid', 'r19_map_duplicate', 'r19_rule_duplicate',
] as const;

export type Code = typeof CODES[number];
const registry: ReadonlySet<string> = new Set(CODES);
export const isCode = (value: unknown): value is Code => typeof value === 'string' && registry.has(value);

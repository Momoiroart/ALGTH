import { MigrationError } from '../../platform/scripts/migration/errors.ts';
import { Counts } from '../../platform/scripts/migration/output.ts';
import { createClassDbFixture } from './classdb-fixture.mjs';
import { mapSyntheticClassDb, previewSyntheticClassDbArchive } from './classdb-mapping.mjs';

/** Bundled generated fixture only; no caller-supplied rows, paths or transports. */
export function rehearseClassDb(io, args) {
  const flags = new Set();
  let cutoffDate;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (!['--enable-synthetic', '--cutoff', '--acknowledge-synthetic-completeness'].includes(flag)
        || flags.has(flag)) throw new MigrationError('usage');
    flags.add(flag);
    if (flag === '--cutoff') cutoffDate = args[++i];
  }
  if (!flags.has('--enable-synthetic') || typeof cutoffDate !== 'string'
      || !/^20\d{2}-\d{2}-\d{2}$/.test(cutoffDate)
      || !Number.isFinite(Date.parse(cutoffDate))
      || new Date(cutoffDate).toISOString().slice(0, 10) !== cutoffDate) throw new MigrationError('usage');

  const json = JSON.stringify(createClassDbFixture({ cutoffDate }));
  const mapped = mapSyntheticClassDb(json, { cutoffDate });
  if (!mapped.publishable) throw new MigrationError('synthetic_snapshot_held');
  const acknowledged = flags.has('--acknowledge-synthetic-completeness');
  const preview = previewSyntheticClassDbArchive(json, { cutoffDate,
    completeTimetableClassIds: acknowledged ? mapped.records.map(record => record.classCode) : [],
  });
  if (!preview.groups) throw new MigrationError('synthetic_snapshot_held');

  const counts = new Counts();
  counts.add('synthetic_rehearsal', 1);
  counts.add('classes', mapped.validRows);
  counts.add('sessions', mapped.sessionCount);
  for (const [group, code] of [['currentCandidate', 'current_candidate'],
    ['archiveCandidate', 'archive_candidate'], ['needsReview', 'needs_review']]) {
    const ids = new Set(preview.groups[group].classIds);
    counts.add(`${code}.classes`, ids.size);
    counts.add(`${code}.sessions`, mapped.records.reduce((sum, record) =>
      sum + (ids.has(record.classCode) ? record.sessions.length : 0), 0));
  }
  counts.add('synthetic_completeness_acknowledged', acknowledged ? 1 : 0);
  // These are unavailable indicators, not measured freshness or available capacity.
  for (const code of ['source_freshness_unavailable', 'importrange_lag_unavailable',
    'availability_unavailable', 'end_date_comparison_unavailable', 'production_basis_undecided']) counts.add(code, 1);
  counts.add('operational_writes', 0);
  // Validate every aggregate before the first output; invalid snapshots emit no partial report.
  for (const line of counts.lines()) io.out(line);
}

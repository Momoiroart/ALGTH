export const payCorrectionEn = {
  action: 'Recalculate pay', title: 'Check pay before changing it',
  help: 'Uses confirmed rates valid on the teaching date. Attendance and the original approval stay unchanged. Closed periods and paid reports cannot be changed.',
  approvedAt: 'Originally approved', before: 'Recorded now', after: 'After correction',
  payable: 'Payable', notPayable: 'Not payable', noChange: 'The recorded calculation is already up to date.',
  loading: 'Checking the report and current rates…', retry: 'Refresh preview',
  reason: 'Reason for this correction (required)', reasonHelp: 'Explain the pay correction in 1–500 characters. It will be saved with both calculations in the audit history.',
  invalidReason: 'Enter a reason using 1–500 characters.', confirm: 'Confirm pay correction', saving: 'Saving correction…',
  cancel: 'Cancel', close: 'Close', saved: 'Pay correction saved with its reason and previous calculation.',
  failed: 'The correction could not be confirmed. Refresh the preview to check the saved state before trying again.',
  loadFailed: 'Could not load a reliable preview. Try again when connected.',
  denied: 'This report is not available for you to correct. Another admin must correct your own reports.',
  closed: 'This report belongs to a closed period or already has a payout. It cannot be recalculated.',
  stale: 'The report or rates changed. Refresh the preview and check the new amounts before confirming.',
  history: 'Recent pay corrections', recordedReason: 'Reason', auditNote: 'Every correction is retained in the audit history. Recent entries loaded on this page are shown here.',
} as const;
export type PayCorrectionCopy = { [K in keyof typeof payCorrectionEn]: string };

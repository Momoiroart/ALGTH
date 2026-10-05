export const scheduleCopyEn = {
  open: 'Preview schedule for LINE', title: 'Check this round’s schedule', loading: 'Checking the latest schedule…',
  help: 'Check the dates and room. Paste only into this class’s approved group. Later changes do not update a message already sent.',
  copy: 'Copy schedule', select: 'Select text instead', refresh: 'Refresh', close: 'Close preview',
  changed: 'The schedule changed. Check this updated preview, then try again.',
  copied: 'Copied. Check the destination class before pasting.',
  clipboard: 'This browser could not copy. Use “Select text instead” to check again and select it manually.',
  selectable: 'Latest schedule checked. Select this text and copy it using your device.',
  checked: 'Checked at', textLabel: 'Schedule text', previewLabel: 'Schedule preview',
  count: (n: number) => `${n} ${n === 1 ? 'meeting' : 'meetings'}`,
  errors: {
    disabled: 'Schedule sharing is not enabled for this class. School approval and setup are needed first.',
    denied: 'This schedule is unavailable. An active school admin must open an eligible class.',
    invalid: 'Choose a valid class round before sharing its schedule.',
    labels: 'A class or room label is not approved for sharing. Ask the school admin to check it.',
    large: 'This round has more than 500 meetings. Nothing was copied; ask the school admin to check the round.',
    empty: 'This round has no scheduled meetings to share.',
    failed: 'We could not check the full schedule. Nothing was copied. Try again.',
  },
};
export type ScheduleCopy = typeof scheduleCopyEn;

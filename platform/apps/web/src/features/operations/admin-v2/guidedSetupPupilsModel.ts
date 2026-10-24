import { newSetupPupil, type SetupPupil } from '../classSetup';

export const MAX_SETUP_PUPILS = 25;

/** A paste is atomic: rejected columns or overflow never silently discard pupils. */
export function parsePupilPaste(text: string, platform: string, currentCount: number) {
  const lines = text.replace(/\r\n?/g, '\n').split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const columns = platform === 'ours' ? 3 : 2;
  const invalidLines = lines.flatMap((line, index) =>
    !line.trim() || line.split('\t').length > columns ? [index + 1] : []);
  const overflow = Math.max(0, currentCount + lines.length - MAX_SETUP_PUPILS);
  const rows: SetupPupil[] = invalidLines.length || overflow ? [] : lines.map(line => {
    const values = line.split('\t').map(value => value.trim());
    return { ...newSetupPupil(), display_name: values[0] ?? '',
      username: platform === 'ours' ? values[1] ?? '' : '',
      parent_email: values[platform === 'ours' ? 2 : 1] ?? '' };
  });
  return { rows, count: lines.length, invalidLines, overflow };
}

export function pupilFamilies(rows: SetupPupil[], platform: string) {
  const grouped = new Map<string, SetupPupil[]>();
  for (const row of rows) {
    const email = row.parent_email.trim().toLowerCase();
    if (email) grouped.set(email, [...(grouped.get(email) ?? []), row]);
  }
  return [...grouped].map(([email, children]) => ({
    email, children,
    key: JSON.stringify([platform, email, children.map(row =>
      [row.row_id, row.display_name, row.username, row.parent_email]).sort((a, b) => a[0].localeCompare(b[0]))]),
  }));
}

export function retainFamilyConfirmations(keys: string[], families: ReturnType<typeof pupilFamilies>) {
  return keys.filter(key => families.some(family => family.key === key));
}

export function allFamiliesConfirmed(families: ReturnType<typeof pupilFamilies>, keys: string[]) {
  return families.length > 0 && families.every(family => keys.includes(family.key));
}

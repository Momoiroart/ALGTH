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

const lookupEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Emails worth asking the server about: well-formed, sorted, at most one per family. */
export function familyLookupEmails(families: ReturnType<typeof pupilFamilies>) {
  return families.map(family => family.email).filter(email => email.length <= 254 && lookupEmail.test(email)).sort();
}

/** Only well-formed rows count as a match; anything else reads as no match. */
export function parseFamilyMatches(data: unknown) {
  const matches = new Map<string, number>();
  if (Array.isArray(data)) for (const row of data)
    if (row && typeof row.email === 'string' && Number.isInteger(row.children) && row.children >= 0) matches.set(row.email.toLowerCase(), row.children);
  return matches;
}

/** A matched family is open until the admin chooses "Use this family"; choosing it again is never needed for the same email. */
export function familyMatchState(families: ReturnType<typeof pupilFamilies>, matches: ReadonlyMap<string, number>, accepted: string[]) {
  const matched = families.filter(family => matches.has(family.email));
  return { open: matched.filter(family => !accepted.includes(family.email)).map(family => family.email),
    joined: matched.filter(family => accepted.includes(family.email)).map(family => family.email) };
}

/** "Not this family · create new": that email cannot be a second family, so its rows go back to an empty parent email. */
export function clearFamilyEmail(rows: SetupPupil[], email: string) {
  return rows.map(row => row.parent_email.trim().toLowerCase() === email ? { ...row, parent_email: '' } : row);
}

export function allFamiliesConfirmed(families: ReturnType<typeof pupilFamilies>, keys: string[]) {
  return families.length > 0 && families.every(family => keys.includes(family.key));
}

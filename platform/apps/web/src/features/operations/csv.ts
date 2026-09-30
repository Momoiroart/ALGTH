// RFC 4180 CSV with the formula guard. Its own module (no imports) so the migration CLI can load it under plain Node.
/** RFC 4180 CSV. Cells starting with = + - @ are prefixed so spreadsheets do not run them as formulas. */
export function toCSV(rows: (string | number | boolean | null | undefined)[][]) {
  const cell = (v: string | number | boolean | null | undefined) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s) && typeof v === 'string') s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}

// G2 item 6: an UNSCORED per-view list from a capture's report.json (node; this PC has no Python for make-sheet.py).
// Measurements only. The "Seen" column is written by the reviewer after opening that picture personally; no score is made.
// Usage: node make-inventory.cjs shots-r2 > shots-r2/capture-inventory.md
const fs = require('fs');
const path = require('path');
const dir = process.argv[2] || 'shots-r2';
const { report } = JSON.parse(fs.readFileSync(path.join(__dirname, dir, 'report.json'), 'utf8'));
const cell = v => String(v ?? '').replace(/\|/g, '\\|');
const rows = [
  `# G2 capture inventory (${dir}) — NOT a score sheet`, '',
  'Automated measurements, then what the reviewer saw after opening each picture. No scores.',
  'Small = controls under 48 px (labels count for their radio/checkbox). Cut = visible text clipped (1 px screen-reader text excluded).', '',
  '| View | Picture | Workspace / Pong card / Focus / Zoom | Small (<48) | Cut | Overlaps | Canvas clip | Page overflow-x | Seen (reviewer) |',
  '|---|---|---|---|---|---|---|---|---|',
];
for (const r of report) {
  if (r.missing) { rows.push(`| ${r.view} | ${dir}/${r.file} | NOT LOADED | | | | | | ${cell((r.bodyText || '').split('\n').slice(-3).join(' / '))} |`); continue; }
  const kit = [r.hasWorkspace, r.hasFaceCard, r.hasFocusToggle, r.hasZoomTrigger].map(b => (b ? 'y' : 'n')).join('/');
  const small = (r.small || []).map(s => `${s.w}x${s.h} ${s.label}`).join('; ');
  const clip = r.stageClipped && r.stageClipped.scroll > r.stageClipped.client + 1 ? `${r.stageClipped.scroll - r.stageClipped.client} px hidden` : '';
  rows.push(`| ${r.view} | ${dir}/${r.file} | ${kit} | ${cell(small)} | ${cell((r.cut || []).join('; '))} | ${cell((r.overlaps || []).join('; '))} | ${clip} | ${r.overflowX ? 'YES' : ''} | UNREVIEWED |`);
}
process.stdout.write(rows.join('\n') + '\n');

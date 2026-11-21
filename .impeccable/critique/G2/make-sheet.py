"""Produce an unscored measurement inventory; visual scores require actual review."""
import json
from pathlib import Path

HERE = Path(__file__).parent
report = json.loads((HERE / 'shots/report.json').read_text(encoding='utf-8'))['report']
rows = ['# G2 capture inventory — NOT a visual score sheet', '',
        'Automated measurements only. Every visual-review status starts UNREVIEWED. No scores are generated.', '',
        '| View | Capture | Workspace | Face | Focus | Zoom | Small flags | Cut flags | Review |',
        '|---|---|---|---|---|---|---|---|---|']
for r in report:
    rows.append(f"| {r['view']} | shots/{r['file']} | {r.get('hasWorkspace')} | {r.get('hasFaceCard')} | {r.get('hasFocusToggle')} | {r.get('hasZoomTrigger')} | {len(r.get('small', []))} | {len(r.get('cut', []))} | UNREVIEWED |")
(HERE / 'capture-inventory.md').write_text('\n'.join(rows) + '\n', encoding='utf-8')
print(f'Inventoried {len(report)} captures; no scores assigned.')

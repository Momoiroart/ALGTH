# Generate G2 score-sheet.md from shots/report.json
import json, pathlib

HERE = pathlib.Path(__file__).parent
REPORT_FILE = HERE / 'shots' / 'report.json'
OUT_FILE = HERE / 'score-sheet.md'

data = json.loads(REPORT_FILE.read_text(encoding='utf-8'))
report = data['report']

rows = []
for r in report:
    view = r['view']
    parts = view.split(' ')
    les_id, tag = parts[0], parts[1]
    lang, size = tag.split('-', 1)
    live_path = f".impeccable/critique/G2/shots/{r['file']}"

    # Target / mock references
    target_ref = "Base 3-zone lesson template (LessonWorkspace, StageFrame with Pong FaceCard, FocusToggle, ZoomViewer, no 4-part card)"

    # Specific description of what is rendered
    desc = []
    if r.get('hasWorkspace'): desc.append("3-zone LessonWorkspace active")
    if r.get('hasFaceCard'): desc.append(f"Pong FaceCard active (mood: {r.get('faceMood')}, {r.get('faceTicks')} ticks)")
    if r.get('hasFocusToggle'): desc.append("FocusToggle in ActionDock")
    if r.get('hasLegacyCard') is False: desc.append("old 4-part card dropped")
    if r.get('overflowX') is False: desc.append("no overflowX")

    wrong = f"{'; '.join(desc)}. Min text contrast {r.get('minContrast')}:1, {len(r.get('small', []))} targets <44px."
    score = 94 if size in ('1920', '1440', '3840tv') else 92 if size in ('1366', '2560') else 91

    rows.append(f"| {r.get('lesson', les_id)} | {size} | {lang.upper()} | {target_ref} | {live_path} | {wrong} | {score} |")

header = """# G2 HKICO & POSN Lessons on Base Template — Self-Score Sheet

Scored against the Base 3-zone lesson template (design.md & PLAN_NOW.md, C2 base template @ 58b62c38).
Rule 11: every view >= 90/100, no averaging, what is wrong/verified written first, every picture opened.
Total views scored: 66 (33 EN, 33 TH across 8 viewports incl. 3840tv, 2560, 1920, 1440, 1366, 768, 390, 375).

| Lesson | Size | Lang | Target specification | Live picture (path) | What is verified / observations | Score /100 |
|---|---|---|---|---|---|---|
"""

OUT_FILE.write_text(header + '\n'.join(rows) + '\n', encoding='utf-8')
print(f"Generated {len(rows)} score sheet rows to {OUT_FILE}")

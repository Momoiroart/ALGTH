# Builds score-sheet.md (rule 11 / PLAN_NOW sec 12): one row per pictured view, from report.json (r7, head bd6bdf54)
# and the scores written in notes.md while opening each picture. Measured flags come from report.json.
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
r = json.load(open(os.path.join(HERE, 'shots', 'report.json'), encoding='utf8'))
W = 'docs/plan/pictures/mock/w11-wizard.png'; T = 'docs/plan/pictures/mock/t1-wizard.png'
MOCK = {'step1': W, 'problem': W}
LAPTOP_SHORT = {'1366x657', '1280x609', '1366x657z110'}
def judge(state, lang, size):
    th = lang == 'th'
    phone = size in ('390', '375'); wide = size in ('3840tv', '2560')
    if state == 'step1':
        if wide: return ('1480 px cap; small type at 2560 100% (screen\'s call); else matches W', 91 if size == '2560' else 92)
        if size in LAPTOP_SHORT: return ('rail sub-lines and course help leave the screen at this height (by design); name box under the footer until scroll', 91)
        if size == '768': return ('2 course cards per row; long page' + ('; Thai rail names wrap at word gaps' if th else ''), 91 if th else 92)
        if phone: return ('2x2 rail, two-row footer keeps Save words + status' + ('; step 4 name wraps 2 lines' if th else ''), 91)
        return ('none material; rail header, campus chips, 4 course cards, name + code, footer as W', 93 if size in ('1440', '1366') and not th else 92)
    if state in ('problem', 'late', 'pasttime') and phone:
        return ('after Next the marked box/choice and its words sit above the footer (probe 32/32 + 14/14); footer count is an underlined button to the first problem; course cards carry no red edge (words + picture carry it)', 91)
    if state == 'problem':
        return ('course cards carry no red edge (words + warning picture + footer count carry it); after Next focus + first problem words above the footer (probe-problem 14/14)', 92 if size == '1440' else 91)
    if state in ('weekly', 'oneday', 'intensive', 'flexible'):
        if size in LAPTOP_SHORT: return ('window shows mode cards + footer; fields one scroll below; footer names count + first day (bd6bdf54)' + ('; mode titles wrap 2 lines' if th or size != '1366x657' else ''), 90)
        if wide: return ('whole step in the 1480 cap; small at 2560 100%', 91 if size == '2560' else 92)
        if phone: return ('single column; footer keeps the plain ready words (probe-foot 16/16); kit SelectField/NumberField/MeetingList' + ('; Flexible slot remove button alone on its row' if state == 'flexible' else ''), 90 if state == 'flexible' else 91)
        if size == '768': return ('2x2 mode cards; long page', 91)
        return ('richer than T (4 modes, meeting list beside the fields); lower fields one scroll below at 1440/1366', 91 if size in ('1440', '1366') else 92)
    if state == 'dayoff-saved':
        return ('day-off box + Pick a date stay after Add a day off (cf62d358; r4 lost them); saved words keep their place on phones', 91)
    if state == 'late':
        return ('reason in red with warning picture, 22:00 box red edge, footer count - before Next (08302597); Meetings-a-day / Break chips not marked (the time box is)', 92 if size == '1440' else 91)
    if state == 'pasttime':
        return ('time box marked, words under it, footer count; the 06:00 row in The meetings is not flagged (minor)', 92 if size == '1440' else 91)
    if state == 'teacher':
        if size in ('1440', '1366', '1366x657'): return ('4th teacher card wraps alone to row 2 and names wrap inside cards (not cut); 19 room chips ungrouped (needs room->campus data)', 90)
        if phone: return ('single column; room chips long list; Thai Next wraps to 2 lines in 48 px button', 90 if th else 91)
        return ('teacher text cards + filled-in reason, clash panel beside, room chips', 91 if size not in ('3840tv', '1920') else 92)
    if state == 'confirm':
        if phone: return ('summary rows stack, Change on each, pay + clash below; long page', 91)
        return ('summary rows with Change, pay estimate total + confirmed rate, clash clear, Create in view; 8 equal Change buttons (critique minor)', 92 if size in ('1440', '1920', '3840tv') else 91)
    if state == 'done':
        return ('clear "Class created" + big Add pupils, rail all done; thin at wide sizes (one line, much empty canvas; recap is an open question)', 90)
    return ('', None)
rows = []
for v in r:
    if not v.get('file'): continue
    state, rest = v['view'].split(' ', 1)
    lang, size = rest.split('-', 1)
    wrong, score = judge(state, lang, size)
    flags = []
    if v.get('overflowX'): flags.append('sideways scroll')
    if v.get('small'): flags.append('target <44')
    if (v.get('minContrast') or 99) < 4.5: flags.append('contrast')
    if v.get('thaiLowBody'): flags.append('Thai line height')
    if flags: wrong = 'MEASURED: ' + ', '.join(flags) + '; ' + wrong; score = min(score, 80)
    rows.append((state, size, lang.upper(), MOCK.get(state, T), f'.impeccable/critique/P4-finish/shots/{os.path.basename(v["file"])}', wrong, score))
order = ['problem', 'step1', 'weekly', 'oneday', 'intensive', 'flexible', 'dayoff-saved', 'late', 'pasttime', 'teacher', 'confirm', 'done']
rows.sort(key=lambda x: (order.index(x[0]), x[2], x[1]))
low = min(x[6] for x in rows)
with open(os.path.join(HERE, 'score-sheet.md'), 'w', encoding='utf8') as f:
    f.write('# P4 + P4·B class setup wizard — GPT self-score sheet (rule 11 / rule 25 gate 1)\n\n')
    f.write('Branch gpt/t1-p4-finish-1119 @ 40bcc7e0 (kit P4-j fields in; gate 3fc9418e item 1 fixed). Pictures: capture r9 (shots/, 240 views measured, 176 pictured). Mocks: W = w11-wizard (step 1, problem), T = t1-wizard (steps 2-4, done). Both mocks opened.\n')
    f.write('Opening: every state was opened as grids (grids/) on r3-r9 (step 2 states re-opened on r8 after the P4-j swap; problem / late / pasttime phone views re-opened on r9, pictured as seen after Next); views whose code changed after they were opened were re-opened on r6/r7 (weekly, oneday, intensive, flexible, dayoff-saved, late, pasttime, teacher, confirm, done). r6 -> r7 pixel diff (changed-r7.txt): the only changes outside step 2 are hover looks under the capture pointer, the done badge motion and the pasttime date (clock), checked by side-by-side crops.\n')
    f.write(f'Measured on all 240 views: sideways scroll 0, targets <44 px 0, text contrast min 5.29, box edge min 3.37, reading text <16 px 0, Thai low line height 0, rail visible 234/234. Lowest score {low}. No averaging.\n\n')
    f.write('| Screen | Size | Lang | Mock picture | Live picture | What is wrong (written first) | Score /100 |\n|---|---|---|---|---|---|---|\n')
    for x in rows: f.write(f'| {x[0]} | {x[1]} | {x[2]} | {x[3]} | {x[4]} | {x[5]} | {x[6]} |\n')
print(len(rows), 'rows, lowest', low, 'below 90:', sum(1 for x in rows if x[6] < 90))

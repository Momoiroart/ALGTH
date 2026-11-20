# P4·C target picture (GPT, 20 Nov): the class page after Create, drawn in FigCraft (headless `run` script).
# One 1440x900 frame per language. Staff tokens (design.md Lantern Isles, Forest Scholar Pine) and the P4 wizard look:
# a step band like the wizard rail, big cards, bold labelled buttons, one main button ("Next"). Synthetic names only.
# Usage: python gen.py en|th  -> p4c-<lang>.json ; then figcraft-cli run p4c-<lang>.json --out p4c-<lang>.figcraft
import json, sys

LANG = sys.argv[1]
INK, MUTED, BG, SURF, BORDER, INPUT = '#193c37', '#526b65', '#f3f6f4', '#ffffff', '#ccdad3', '#6b8580'
PRI, SOFT, FITS, FITS_BG, LOOK, LOOK_BG = '#195b4e', '#ddece5', '#166534', '#dcfce7', '#9a3412', '#ffedd5'
FONT = 'Nunito' if LANG == 'en' else 'Sarabun'

T = {
 'brand_sub': ('Thailand', 'ประเทศไทย'), 'admin': ('School admin', 'ดูแลโรงเรียน'), 'signout': ('Sign out', 'ออกจากระบบ'),
 'nav_head': ('School operations', 'งานโรงเรียน'),
 'nav': (['Today', 'Schedule', 'Classes', 'Families', 'Teachers', 'Reports', 'Pay', 'Queue'],
         ['วันนี้', 'ตารางเวลา', 'ชั้นเรียน', 'ครอบครัว', 'ครู', 'บันทึกการสอน', 'ค่าสอน', 'คิวงาน']),
 'back': ('All classes', 'ชั้นเรียนทั้งหมด'),
 'title': ('HKICO Python · Mon 10:00', 'HKICO Python · จ. 10:00'),
 'sub': ('Campus A · 4 meetings from Mon 23 Nov · made just now', 'Campus A · เรียน 4 ครั้ง เริ่มจันทร์ 23 พ.ย. · เพิ่งสร้าง'),
 'steps': ([('Lessons', '12 lessons given'), ('Pupils', '2 pupils'), ('Parents', '1 of 2 linked'), ('Class details', 'Teacher, room, times')],
           [('บทเรียน', 'เปิดให้แล้ว 12 บท'), ('นักเรียน', '2 คน'), ('ผู้ปกครอง', 'เชื่อมแล้ว 1 จาก 2'), ('ข้อมูลคลาส', 'ครู ห้อง เวลา')]),
 'left': ('1 thing left', 'เหลืออีก 1 อย่าง'),
 'next': ('Next: link a parent', 'ถัดไป: เชื่อมผู้ปกครอง'),
 'pp': ('Pupils and parents', 'นักเรียนและผู้ปกครอง'),
 'pp_sub': ('2 pupils · 1 parent linked', 'นักเรียน 2 คน · เชื่อมผู้ปกครองแล้ว 1 คน'),
 'add_school': ('Add a pupil at the school', 'เพิ่มนักเรียนที่มีในโรงเรียน'),
 'add_new': ('Make a new pupil account', 'สร้างบัญชีนักเรียนใหม่'),
 'user': ('Username', 'ชื่อผู้ใช้'),
 'signed': ('Signed in', 'เข้าใช้แล้ว'), 'pw_new': ('First password not used yet', 'ยังไม่ได้ใช้รหัสผ่านแรก'),
 'show_pw': ('Show first password', 'ดูรหัสผ่านแรก'),
 'parent': ('Parent', 'ผู้ปกครอง'), 'linked': ('Linked', 'เชื่อมแล้ว'), 'change_parent': ('Change parent', 'เปลี่ยนผู้ปกครอง'),
 'no_parent': ("No parent linked yet, so nobody at home can see this pupil's progress.",
               'ยังไม่ได้เชื่อมผู้ปกครอง ที่บ้านจึงยังดูความก้าวหน้าไม่ได้'),
 'link': ('Link a parent', 'เชื่อมผู้ปกครอง'),
 'link_sub': ('Find or make the parent account, link it, send the invite', 'หาหรือสร้างบัญชีผู้ปกครอง เชื่อม แล้วส่งคำเชิญ'),
 'lessons': ('Lessons', 'บทเรียน'), 'course': ('Course', 'คอร์ส'),
 'pay': ('Pay: ฿500 for each 90-minute meeting', 'ค่าสอน: ครั้งละ ฿500 (เรียน 90 นาที)'),
 'given': ('12 of 12 lessons given', 'เปิดให้แล้ว 12 จาก 12 บท'),
 'give': ('Give or change lessons', 'เปิดหรือเปลี่ยนบทเรียน'),
 'details': ('Class details', 'ข้อมูลคลาส'),
 'rows': ([('Teacher', 'Demo Teacher A', 'Change teacher'), ('Room', 'PK3 · Pinklao', 'Change room'),
           ('Times', 'Mondays 10:00 · 90 min', 'Change times'), ('Course', 'HKICO Python', 'Change course')],
          [('ครูผู้สอน', 'Demo Teacher A', 'เปลี่ยนครู'), ('ห้องเรียน', 'PK3 · Pinklao', 'เปลี่ยนห้อง'),
           ('เวลาเรียน', 'ทุกวันจันทร์ 10:00 น. · 90 นาที', 'เปลี่ยนเวลา'), ('คอร์ส', 'HKICO Python', 'เปลี่ยนคอร์ส')]),
}
t = lambda k: T[k][0 if LANG == 'en' else 1]

cmds, nid = [], [1]
def add(command, params):
    cmds.append({'command': command, 'params': params})
    nid[0] += 1
    return nid[0]
FRAME = add('frame.create', {'x': 0, 'y': 0, 'width': 1440, 'height': 900, 'name': f'P4C class page {LANG.upper()}'})
cmds[-1]['params']['props'] = {'fill': BG, 'clip': True}

def rect(x, y, w, h, fill=SURF, stroke=None, r=0, sw=1, parent=None, name='rect', **extra):
    parent = parent or FRAME
    props = {'fill': fill, 'cornerRadius': r}
    if stroke: props.update(stroke=stroke, strokeWeight=sw, strokeAlign='inside')
    props.update(extra)
    return add('node.create', {'type': 'rectangle', 'x': x, 'y': y, 'width': w, 'height': h, 'name': name, 'parent': parent, 'props': props})
def text(x, y, s, size=16, style='Regular', color=INK, w=None, parent=None, align=None, lh=None):
    parent = parent or FRAME
    props = {'fontFamily': FONT, 'fontStyle': style, 'fontSize': size, 'fill': color,
             'lineHeight': lh or ('150%' if LANG == 'en' else '160%')}
    if align: props['textAlign'] = align
    p = {'type': 'text', 'x': x, 'y': y, 'text': s, 'parent': parent, 'props': props}
    if w: p['width'] = w; props['textAutoResize'] = 'height'
    return add('node.create', p)
def line(points, color, sw=2.2, parent=None):
    parent = parent or FRAME
    return add('node.create', {'type': 'vector', 'x': 0, 'y': 0, 'points': points, 'closed': False, 'parent': parent,
               'props': {'fill': 'none', 'stroke': color, 'strokeWeight': sw, 'strokeCap': 'round', 'strokeJoin': 'round'}})
def check(x, y, color, s=1.0):
    line([[x, y + 5 * s], [x + 4 * s, y + 9 * s], [x + 12 * s, y]], color, 2.4)
def plus(x, y, color):
    line([[x + 6, y], [x + 6, y + 12]], color); line([[x, y + 6], [x + 12, y + 6]], color)
def arrow(x, y, color):
    line([[x, y + 6], [x + 13, y + 6]], color); line([[x + 8, y + 1], [x + 13, y + 6], [x + 8, y + 11]], color)
def back_arrow(x, y, color):
    line([[x, y + 6], [x + 13, y + 6]], color); line([[x + 5, y + 1], [x, y + 6], [x + 5, y + 11]], color)
def box(x, y, w, h, fill, stroke=None, r=14, sw=1, gap=8, pad=(0, 16, 0, 16), main='center', name='box'):
    props = {'fill': fill, 'cornerRadius': r, 'layout': 'horizontal', 'gap': gap, 'padding': list(pad),
             'mainAlign': main, 'crossAlign': 'center'}
    if stroke: props.update(stroke=stroke, strokeWeight=sw, strokeAlign='inside')
    return add('node.create', {'type': 'frame', 'x': x, 'y': y, 'width': w, 'height': h, 'name': name, 'parent': FRAME, 'props': props})
def child_text(parent, s, size=16, style='Bold', color=INK):
    return add('node.create', {'type': 'text', 'text': s, 'parent': parent,
               'props': {'fontFamily': FONT, 'fontStyle': style, 'fontSize': size, 'fill': color, 'lineHeight': '150%'}})
def button(x, y, w, s, kind='outline', h=44, icon=None, size=16):
    fill, stroke, col, sw = {'outline': (SURF, INPUT, INK, 1), 'primary': (PRI, PRI, '#ffffff', 1),
                             'next': (SOFT, PRI, PRI, 2)}[kind]
    pad = (0, 16 + (24 if icon == 'arrow' else 0), 0, 16 + (24 if icon == 'plus' else 0))
    b = box(x, y, w, h, fill, stroke, 14, sw, pad=pad, name='button ' + s)
    child_text(b, s, size, 'Bold' if LANG == 'th' else 'ExtraBold', col)
    if icon == 'plus': plus(x + 18, y + h / 2 - 6, col)
    if icon == 'arrow': arrow(x + w - 34, y + h / 2 - 6, col)
    return b
def chip(x, y, s, tone):
    fill, col = {'fits': (FITS_BG, FITS), 'look': (LOOK_BG, LOOK), 'soft': (SOFT, PRI)}[tone]
    c = box(x, y, 10, 30, fill, None, 999, gap=6, pad=(0, 12, 0, 12), name='chip ' + s)
    cmds[-1]['params']['props'].update(sizingH='hug')
    child_text(c, s, 14, 'Bold', col)
    return c

# Top bar + sidebar (the admin shell as built).
rect(0, 0, 1440, 64, SURF, name='top bar'); rect(0, 63, 1440, 1, BORDER, name='top edge')
rect(24, 12, 40, 40, PRI, r=10, name='logo'); text(37, 18, 'A', 20, 'ExtraBold' if LANG == 'en' else 'Bold', '#ffffff')
text(76, 10, 'Algorithmics', 18, 'ExtraBold' if LANG == 'en' else 'Bold'); text(76, 34, t('brand_sub'), 13, color=MUTED)
chip(1150, 17, t('admin'), 'soft'); button(1296, 10, 120, t('signout'), h=44, size=15)
rect(0, 64, 200, 836, SURF, name='sidebar'); rect(199, 64, 1, 836, BORDER, name='sidebar edge')
text(24, 84, t('nav_head'), 13, 'Bold', MUTED)
for i, n in enumerate(t('nav')):
    y = 116 + i * 44
    if i == 2: rect(12, y - 6, 176, 40, SOFT, r=10, name='nav current')
    text(32, y, n, 16, 'Bold' if i == 2 else 'Regular', PRI if i == 2 else INK)

# Page head.
back_arrow(232, 92, PRI); text(252, 84, t('back'), 15, 'Bold', PRI)
text(232, 106, t('title'), 30, 'ExtraBold' if LANG == 'en' else 'Bold', lh='135%')
text(232, 150, t('sub'), 15, color=MUTED)

# Step band: where this class is and the one next step (same idea as the wizard rail).
rect(232, 190, 1176, 96, SURF, BORDER, 20, name='step band')
for i, (name, sub) in enumerate(t('steps')):
    x = 256 + i * 214
    now = i == 2
    rect(x, 222, 34, 34, LOOK_BG if now else FITS_BG, r=17, name='step dot')
    if now: text(x + 11, 224, '!', 18, 'ExtraBold' if LANG == 'en' else 'Bold', LOOK)
    else: check(x + 11, 234, FITS)
    text(x + 46, 210, name, 17, 'ExtraBold' if LANG == 'en' else 'Bold', LOOK if now else INK)
    text(x + 46, 238, sub, 14, 'Bold' if now else 'Regular', LOOK if now else MUTED)
    if i: rect(x - 14, 212, 1, 52, BORDER, name='step divider')
text(1104, 196, t('left'), 14, 'Bold', LOOK, w=280, align='right')
button(1104, 220, 280, t('next'), 'primary', h=56, icon='arrow', size=17)

# Pupils and parents (left, the biggest card).
rect(232, 304, 728, 572, SURF, BORDER, 20, name='pupils card')
text(256, 324, t('pp'), 22, 'ExtraBold' if LANG == 'en' else 'Bold'); text(256, 358, t('pp_sub'), 15, color=MUTED)
w1, w2 = (262, 262) if LANG == 'en' else (262, 232)
button(256, 392, w1, t('add_school'), icon='plus'); button(256 + w1 + 12, 392, w2, t('add_new'), icon='plus')
pupils = [('A', 'Demo Pupil A', 'demo.pupil.a', True), ('B', 'Demo Pupil B', 'demo.pupil.b', False)]
for i, (ini, name, user, linked) in enumerate(pupils):
    y = 456 + i * 208
    rect(256, y, 680, 196, BG if linked else SURF, PRI if not linked else BORDER, 16, 2 if not linked else 1, name='pupil ' + ini)
    rect(276, y + 18, 44, 44, SOFT, r=22, name='avatar'); text(291, y + 26, ini, 18, 'ExtraBold' if LANG == 'en' else 'Bold', PRI)
    text(334, y + 14, name, 18, 'ExtraBold' if LANG == 'en' else 'Bold'); text(334, y + 42, f"{t('user')}: {user}", 15, color=MUTED)
    if linked: chip(800, y + 22, t('signed'), 'fits')
    else:
        chip(532, y + 22, t('pw_new'), 'look') if LANG == 'en' else chip(590, y + 22, t('pw_new'), 'look')
        button(748 if LANG == 'en' else 780, y + 16, 168 if LANG == 'en' else 136, t('show_pw'), size=15)
    rect(276, y + 80, 640, 1, BORDER, name='row divider')
    text(276, y + 94, t('parent'), 14, 'Bold', MUTED)
    if linked:
        text(276, y + 116, 'Demo Parent A · parent.a@example.test', 16)
        chip(276, y + 150, t('linked'), 'fits')
        button(756, y + 112, 160, t('change_parent'), size=15)
    else:
        text(276, y + 116, t('no_parent'), 15, 'Bold', LOOK, w=420)
        button(716, y + 106, 200, t('link'), 'next', h=52, icon='arrow', size=16)
        text(276, y + 164, t('link_sub'), 14, color=MUTED, w=640)

# Lessons (right, top): the one course, its lessons, its pay behind it.
rect(976, 304, 432, 262, SURF, BORDER, 20, name='lessons card')
text(1000, 324, t('lessons'), 22, 'ExtraBold' if LANG == 'en' else 'Bold')
text(1000, 362, t('course'), 13, 'Bold', MUTED); text(1000, 380, 'HKICO Python', 18, 'ExtraBold' if LANG == 'en' else 'Bold')
check(1000, 418, FITS, 0.9); text(1018, 410, t('pay'), 14, color=MUTED)
text(1000, 438, t('given'), 15, 'Bold', FITS)
rect(1000, 466, 384, 10, SOFT, r=5, name='lessons bar'); rect(1000, 466, 384, 10, PRI, r=5, name='lessons bar fill')
button(1000, 494, 384, t('give'), h=48)

# Class details (right, bottom): every value with its own labelled button.
rect(976, 582, 432, 294, SURF, BORDER, 20, name='details card')
text(1000, 602, t('details'), 22, 'ExtraBold' if LANG == 'en' else 'Bold')
for i, (label, value, btn) in enumerate(t('rows')):
    y = 646 + i * 56
    text(1000, y - 4, label, 13, 'Bold', MUTED); text(1000, y + 14, value, 16, 'Bold', w=220)
    bw = 150 if LANG == 'en' else 124
    button(1384 - bw, y - 2, bw, btn, size=15)
    if i < 3: rect(1000, y + 46, 384, 1, BORDER, name='detail divider')

# Part 2: wizard step 1, ONE course (Owner 20 Nov 05:41). Each card is a lesson course (Claude's read contract 07:19:
# published, with lessons, title in the page language); its sold-course record (teachers, pay) sits behind it. A card
# whose lesson course has no pay or teacher setup says so and carries a labelled button.
W2 = add('frame.create', {'x': 0, 'y': 1000, 'width': 1440, 'height': 420, 'name': f'P4C wizard step 1 {LANG.upper()}',
         'props': {'fill': BG, 'clip': True}})
FRAME_SAVE = FRAME
FRAME = W2
rect(32, 24, 1376, 372, SURF, BORDER, 20, name='step 1 body')
text(56, 44, {'en': 'Course', 'th': 'คอร์ส'}[LANG], 22, 'ExtraBold' if LANG == 'en' else 'Bold')
text(56, 78, {'en': 'Pick the course whose lessons this class will learn. Its pay and teachers come with it.',
              'th': 'เลือกคอร์สที่คลาสนี้จะเรียน ค่าสอนและครูที่สอนได้จะมากับคอร์สเอง'}[LANG], 15, color=MUTED)
cards = [('HKICO Python', {'en': '12 lessons', 'th': '12 บท'}, True, True),
         ('HKICO Blockly', {'en': '10 lessons', 'th': '10 บท'}, False, False),
         ('POSN code tracing', {'en': '24 lessons', 'th': '24 บท'}, False, True),
         ('Luau Lab', {'en': '8 lessons', 'th': '8 บท'}, False, True)]
for i, (name, count, picked, ready) in enumerate(cards):
    x = 56 + i * 336
    rect(x, 124, 320, 248, SOFT if picked else SURF, PRI if picked else INPUT, 20, 2 if picked else 1, name='course card')
    if picked:
        rect(x + 276, 140, 28, 28, PRI, r=14, name='picked'); check(x + 284, 150, '#ffffff', 0.8)
    text(x + 20, 144, name, 20, 'ExtraBold' if LANG == 'en' else 'Bold', w=240)
    text(x + 20, 176, count[LANG], 15, color=MUTED)
    rect(x + 20, 214, 280, 1, BORDER, name='card divider')
    if ready:
        check(x + 20, 236, FITS, 0.9)
        text(x + 40, 228, {'en': 'Pay: ฿500 / 90 min · 2 teachers', 'th': 'ค่าสอน ฿500 / 90 นาที · ครู 2 คน'}[LANG], 14, 'Bold', FITS, w=260)
    else:
        text(x + 20, 228, {'en': 'Pay and teachers not set up yet', 'th': 'ยังไม่ได้ตั้งค่าสอนและครูที่สอนได้'}[LANG], 14, 'Bold', LOOK, w=280)
        FRAME = W2
        b = add('node.create', {'type': 'frame', 'x': x + 20, 'y': 304, 'width': 280, 'height': 48, 'name': 'set up button', 'parent': W2,
                'props': {'fill': SURF, 'stroke': INPUT, 'strokeWeight': 1, 'strokeAlign': 'inside', 'cornerRadius': 14,
                          'layout': 'horizontal', 'mainAlign': 'center', 'crossAlign': 'center', 'padding': [0, 16, 0, 16]}})
        child_text(b, {'en': 'Set up pay and teachers', 'th': 'ตั้งค่าสอนและครู'}[LANG], 15, 'Bold' if LANG == 'th' else 'ExtraBold', INK)

json.dump(cmds, open(f'p4c-{LANG}.json', 'w', encoding='utf-8'), ensure_ascii=False)
print(len(cmds), 'commands')

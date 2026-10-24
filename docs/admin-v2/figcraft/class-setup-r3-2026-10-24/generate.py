"""Rework row 5 sketch r3: guided class setup, the r2 must-fix round (Relief 20 Oct 14:34, items 1-8).

python generate.py --out <dir>   renders every frame with a manifest.
Invented classes, teachers, pupils and families only. No browser, network, database or school records.
"""
import argparse
import hashlib
import json
import math
import pathlib
import re
import subprocess

SIZES = {"pc": (1440, 900), "tablet": (820, 1180), "phone": (390, 844)}
INK, MUT, BRAND, SOFT, LINE = "#193C37", "#526B65", "#195B4E", "#DDECE5", "#CCDAD3"
RED, ROSE, WHITE, BG = "#A52D3F", "#FAE5E8", "#FFFFFF", "#F3F6F4"
AMBER, AMBERBG, BLUE, BLUEBG = "#7A4F00", "#FBEFD5", "#24567C", "#E5EFF8"
BRANCH = [("Samyan", "สามย่าน", "#E5C1AF"), ("Pinklao", "ปิ่นเกล้า", "#C2EB84"),
          ("Ekkamai", "เอกมัย", "#B4DFBD"), ("Online", "ออนไลน์", "#C5C2EE")]
ICON = {
    "ok": "M0 5 L4 9 L12 0",
    "clash": "M6 0 L12 11 L0 11 Z M6 4 L6 7",
    "wait": "M6 0 A6 6 0 1 1 5.9 0 M6 3 L6 6 L9 8",
    "x": "M0 0 L10 10 M10 0 L0 10",
    "plus": "M6 0 L6 12 M0 6 L12 6",
    "minus": "M0 6 L12 6",
    "next": "M0 0 L6 6 L0 12",
    "back": "M6 0 L0 6 L6 12",
}
STEPS = [("Course", "หลักสูตร"), ("Room & dates", "ห้องและวัน"), ("Pupils", "นักเรียน"), ("Review", "ตรวจสอบ")]
# Synthetic setup: Python Start at Ekkamai, Teacher A, Saturdays 08:30-10:30 for 4 weeks.
# 7 Nov: EK2 is taken 08:00-10:00 by Visual Coding C, so the fix is EK3, which is free that morning.
DATES = [("Sat 24 Oct", "ส. 24 ต.ค.", "ok"), ("Sat 31 Oct", "ส. 31 ต.ค.", "ok"),
         ("Sat 7 Nov", "ส. 7 พ.ย.", "clash"), ("Sat 14 Nov", "ส. 14 พ.ย.", "wait")]
TEACHER = ("Teacher A", "ครูตัวอย่าง A")
CODE = "PY-EK-SAT-02"


class Canvas:
    def __init__(self, name, size, lang, height=None):
        self.name, self.lang, self.size = name, lang, size
        self.w, self.h = SIZES[size]
        self.h = height or self.h
        self.cmd = [{"command": "frame.create", "params": {
            "name": name, "width": self.w, "height": self.h, "props": {"fill": BG, "clip": True}}}]

    def l(self, en, th):
        return th if self.lang == "th" else en

    def box(self, x, y, w, h, fill=WHITE, r=0, stroke=None, weight=1.5):
        props = {"fill": fill, "cornerRadius": r}
        if stroke:
            props.update(stroke=stroke, strokeWeight=weight)
        self.cmd.append({"command": "node.create", "params": {
            "type": "rectangle", "parent": 2, "x": x, "y": y, "width": w, "height": h, "props": props}})

    def text(self, s, x, y, size=16, color=INK, bold=False, width=None):
        # Thai floor 14px at 160% line height (handbook); English may use 13px meta text.
        thai = bool(re.search("[\u0e00-\u0e7f]", s))
        p = {"text": s, "x": x, "y": y, "parent": 2, "props": {
            "fontFamily": "Leelawadee UI" if thai else "Inter", "fontSize": max(14, size) if thai else size,
            "fontStyle": "Bold" if bold else "Regular", "fill": color, "lineHeight": "160%"}}
        if width:
            p["width"] = width
        self.cmd.append({"command": "text.create", "params": p})

    def para(self, s, x, y, w, size=15, color=INK, bold=False):
        """Wrapped text; returns the y under it (estimated line count)."""
        self.text(s, x, y, size, color, bold, w)
        return y + lines(s, w, size, bold) * size * 1.6

    def icon(self, key, x, y, color, weight=2):
        self.cmd.append({"command": "vector.create", "params": {
            "parent": 2, "x": x, "y": y, "path": ICON[key], "props": {"fills": [], "stroke": color, "strokeWeight": weight}}})


def width_of(s, size=15, bold=False):
    thai = bool(re.search("[\u0e00-\u0e7f]", s))
    if thai:
        base = len(re.sub("[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]", "", s))
        return base * max(14, size) * 0.56
    return len(s) * size * (0.6 if bold else 0.56)


def lines(s, w, size=15, bold=False):
    return max(1, math.ceil(width_of(s, size, bold) / max(40, w - 8)))


def button(c, s, x, y, w=None, primary=False, h=44, disabled=False):
    w = w or width_of(s, 15, True) + 32
    fill = "#9DB5AD" if disabled else BRAND if primary else WHITE
    c.box(x, y, w, h, fill, 8, None if primary or disabled else LINE)
    c.text(s, x + 16, y + (h - 24) / 2, 15, WHITE if primary or disabled else INK, True)
    return w


def chip(c, s, x, y, selected=False, h=44):
    w = width_of(s, 15, selected) + 32
    c.box(x, y, w, h, BRAND if selected else WHITE, h / 2, None if selected else LINE)
    c.text(s, x + 16, y + (h - 24) / 2, 15, WHITE if selected else INK, selected)
    return w


def field(c, label, value, x, y, w, stroke=LINE, note=None, note_colour=MUT):
    c.text(label, x, y, 14, MUT, True, w)
    c.box(x, y + 26, w, 44, WHITE, 8, stroke)
    c.text(value, x + 12, y + 35, 15, INK, False, w - 24)
    if note:
        return c.para(note, x, y + 76, w, 14, note_colour) + 8
    return y + 82


def shell(c, title):
    """Admin shell from row 4. PC: side navigation. Tablet: top tabs. Phone: bottom tabs."""
    nav = [("Today", "วันนี้"), ("Classes", "ชั้นเรียน"), ("Calendar", "ตารางเวลา"), ("People", "ผู้คน"),
           ("Money", "การเงิน"), ("Records", "บันทึก"), ("Setup", "ตั้งค่า")]
    who = c.l("Admin A · synthetic", "ผู้ดูแล A · จำลอง")
    if c.size == "pc":
        c.box(0, 0, 240, c.h, WHITE)
        c.box(240, 0, 1, c.h, LINE)
        c.text("Algorithmics", 28, 26, 20, BRAND, True)
        c.text(who, 28, 58, 14, MUT)
        for i, (en, th) in enumerate(nav):
            y = 110 + i * 52
            if i == 1:
                c.box(16, y, 208, 44, SOFT, 8)
                c.box(16, y + 8, 4, 28, BRAND, 2)
            c.text(c.l(en, th), 36, y + 9, 16, BRAND if i == 1 else INK, i == 1)
        c.text(title, 272, 24, 28, INK, True)
        return 272, 84, 1440 - 272 - 32
    if c.size == "tablet":
        c.box(0, 0, c.w, 116, WHITE)
        c.box(0, 116, c.w, 1, LINE)
        c.text("Algorithmics", 32, 18, 20, BRAND, True)
        c.text(who, c.w - 32 - width_of(who, 14), 22, 14, MUT)
        x = 32
        for i, (en, th) in enumerate(nav[:5]):
            s = c.l(en, th)
            w = width_of(s, 15, i == 1) + 28
            if i == 1:
                c.box(x, 62, w, 44, SOFT, 8)
            c.text(s, x + 14, 71, 15, BRAND if i == 1 else INK, i == 1)
            x += w + 8
        c.text(c.l("More", "เพิ่มเติม"), x + 14, 71, 15, INK)
        c.text(title, 32, 136, 26, INK, True)
        return 32, 190, c.w - 64
    tabs = [("Today", "วันนี้"), ("Classes", "ชั้นเรียน"), ("Inbox", "กล่องงาน"), ("More", "เพิ่มเติม")]
    c.box(0, 0, c.w, 60, WHITE)
    c.box(0, 60, c.w, 1, LINE)
    c.text(title, 16, 14, 21, INK, True)
    c.box(0, c.h - 68, c.w, 68, WHITE)
    c.box(0, c.h - 68, c.w, 1, LINE)
    for i, (en, th) in enumerate(tabs):
        x = i * (c.w / 4)
        if i == 1:
            c.box(x + 8, c.h - 60, c.w / 4 - 16, 52, SOFT, 8)
        c.text(c.l(en, th), x + 14, c.h - 48, 14, BRAND if i == 1 else INK, i == 1)
    return 16, 76, c.w - 32


def footer(c):
    s = c.l("Sketch r3 · synthetic data · not the app", "ภาพร่างรอบ 3 · ข้อมูลจำลอง · ไม่ใช่แอปจริง")
    if c.size == "phone":
        c.text(s, 16, c.h - 96, 13, MUT)
    else:
        c.text(s, c.w - 32 - width_of(s, 13), c.h - 34, 13, MUT)


def stepper(c, x, y, width, step, done=False):
    """Numbered 4-step stepper. Done steps get a tick; after Create every step is ticked (item 8)."""
    if c.size == "phone":
        if done:
            label = c.l("All 4 steps done · class created", "ครบ 4 ขั้นตอน · สร้างชั้นเรียนแล้ว")
        else:
            label = c.l(f"Step {step + 1} of 4 · ", f"ขั้นตอน {step + 1} / 4 · ") + c.l(*STEPS[step])
        c.text(label, x, y, 15, BRAND if done else INK, True)
        each = (width - 24) / 4
        for i in range(4):
            c.box(x + i * (each + 8), y + 32, each, 6, BRAND if done or i <= step else LINE, 3)
        return y + 56
    each = (width - 24) / 4
    for i, names in enumerate(STEPS):
        xx = x + i * (each + 8)
        is_done, current = done or i < step, i == step and not done
        c.box(xx, y, each, 52, SOFT if current else WHITE, 8, BRAND if current else LINE)
        c.box(xx + 12, y + 12, 28, 28, BRAND if is_done or current else WHITE, 14, None if is_done or current else LINE)
        if is_done:
            c.icon("ok", xx + 20, y + 21, WHITE, 2)
        else:
            c.text(str(i + 1), xx + 22, y + 13, 15, WHITE if current else MUT, True)
        c.text(c.l(*names), xx + 50, y + 13, 16, BRAND if current or is_done else INK, current)
    return y + 68


def state_mark(c, state, x, y):
    colour = {"ok": BRAND, "clash": RED, "wait": AMBER}[state]
    c.icon(state, x, y, colour, 1.8)
    return colour


# ---------- Step 1: course, branch, teacher (items 3 and 8) ----------

def start_from(c, x, y, width):
    """Duplicate / last setup at the TOP of step 1 (item 8)."""
    cards = [(c.l("Duplicate last setup", "ทำซ้ำจากครั้งล่าสุด"), c.l("PY-EK-SAT-01 · September term", "PY-EK-SAT-01 · รอบเดือนกันยายน"),
              c.l("Duplicate", "ทำซ้ำ")),
             (c.l("From Inbox", "จากกล่องงาน"), c.l("2 requests for Python Start", "ใบสมัคร Python Start 2 ใบ"),
              c.l("Use requests", "ใช้ใบสมัคร")),
             (c.l("Blank class", "ชั้นเรียนเปล่า"), c.l("Choose everything yourself", "เลือกทุกอย่างเอง"),
              c.l("Start blank", "เริ่มแบบเปล่า"))]
    phone = c.size == "phone"
    cols = 1 if phone else 3
    cw = (width - (cols - 1) * 12) / cols
    ch = 100 if phone else 128
    for i, (title, sub, action) in enumerate(cards):
        cx, cy = x + (i % cols) * (cw + 12), y + (i // cols) * (ch + 10)
        c.box(cx, cy, cw, ch, WHITE, 10, LINE)
        c.text(title, cx + 16, cy + 10, 16, INK, True, cw - 32 if not phone else cw - 150)
        c.text(sub, cx + 16, cy + 38, 14, MUT, False, cw - 32 if not phone else cw - 150)
        if phone:
            bw = width_of(action, 15, True) + 28
            button(c, action, cx + cw - bw - 12, cy + 16, bw, i == 1)
        else:
            button(c, action, cx + 16, cy + 72, None, i == 1)
    return y + (ch + 10) * (3 if phone else 1) + 10


def teacher_card(c, x, y, w, name, recent, free, busy, selected, warn=False):
    h = 132
    c.box(x, y, w, h, SOFT if selected else WHITE, 10, BRAND if selected else LINE, 2 if selected else 1.5)
    c.text(name, x + 16, y + 12, 16, INK, True)
    if recent:
        tag = c.l("Recent", "ใช้ล่าสุด")
        tw = width_of(tag, 14, True) + 16
        c.box(x + w - tw - 14, y + 14, tw, 26, BLUEBG, 6)
        c.text(tag, x + w - tw - 6, y + 15, 14, BLUE, True)
    c.text(c.l("On this course's teacher list", "อยู่ในรายชื่อครูของหลักสูตรนี้"), x + 16, y + 40, 14, MUT, False, w - 32)
    colour = AMBER if warn else BRAND
    c.icon("clash" if warn else "ok", x + 16, y + 78, colour, 1.8)
    c.text(free, x + 38, y + 70, 14, colour, True, w - 54)
    c.text(busy, x + 38, y + 96, 14, MUT, False, w - 54)
    return h


def step1(size, lang):
    phone = size == "phone"
    c = Canvas(f"s1-course-teacher-{size}-{lang}", size, lang, 1500 if phone else None)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 0)
    c.text(c.l("Start from", "เริ่มจาก"), x, y, 15, INK, True)
    y = start_from(c, x, y + 30, width)
    c.text(c.l("Branch", "สาขา"), x, y, 15, INK, True)
    cx, cy = x, y + 30
    for i, (en, th, _) in enumerate(BRANCH):
        s = c.l(en, th)
        if cx + width_of(s, 15, True) + 32 > x + width:
            cx, cy = x, cy + 52
        cx += chip(c, s, cx, cy, i == 2) + 8
    y = cy + 60
    c.text(c.l("Course · recent first", "หลักสูตร · ใช้ล่าสุดก่อน"), x, y, 15, INK, True)
    cx, cy = x, y + 30
    for i, s in enumerate(["Python Start", "Visual Coding", "Game Design", c.l("All courses ›", "ทุกหลักสูตร ›")]):
        if cx + width_of(s, 15, True) + 32 > x + width:
            cx, cy = x, cy + 52
        cx += chip(c, s, cx, cy, i == 0) + 8
    y = cy + 60
    c.text(c.l("Teacher · free/busy from loaded meetings, Sat 24 Oct–14 Nov",
               "ครู · ว่าง/ไม่ว่างจากคาบที่โหลด ส. 24 ต.ค.–14 พ.ย."), x, y, 15, INK, True, width)
    y += 30 if width_of(c.l("Teacher · free/busy from loaded meetings, Sat 24 Oct–14 Nov",
                            "ครู · ว่าง/ไม่ว่างจากคาบที่โหลด ส. 24 ต.ค.–14 พ.ย."), 15, True) < width else 56
    cols = 1 if phone else 2
    tw = (width - (cols - 1) * 12) / cols
    cards = [(c.l(*TEACHER), True, c.l("Free Sat 08:30–10:30 on all 4 dates", "ว่าง ส. 08:30–10:30 ครบ 4 วัน"),
              c.l("Busy 10:45–12:15 · Python Pro D", "ไม่ว่าง 10:45–12:15 · Python Pro D"), True, False),
             (c.l("Teacher B", "ครูตัวอย่าง B"), False, c.l("Busy Sat 08:00–10:00 on 2 of 4 dates", "ไม่ว่าง ส. 08:00–10:00 2 จาก 4 วัน"),
              c.l("Game Design B · 31 Oct and 7 Nov", "Game Design B · 31 ต.ค. และ 7 พ.ย."), False, True)]
    for i, card in enumerate(cards):
        teacher_card(c, x + (i % cols) * (tw + 12), y + (i // cols) * 144, tw, *card)
    y += 144 * (2 if phone else 1) + 4
    fw = width if phone else (width - 24) / 2
    note = c.l("Suggested from course, branch and day. You can change it.", "แนะนำจากหลักสูตร สาขา และวัน แก้ไขได้")
    y1 = field(c, c.l("Class name", "ชื่อชั้นเรียน"), "Python Start · " + c.l("Ekkamai · Sat", "เอกมัย · ส."), x, y, fw, note=note)
    if phone:
        y = field(c, c.l("Class code", "รหัสชั้นเรียน"), CODE, x, y1, fw)
    else:
        field(c, c.l("Class code", "รหัสชั้นเรียน"), CODE, x + fw + 24, y, fw)
        y = y1
    button(c, c.l("Next: Room & dates", "ถัดไป: ห้องและวัน"), x, y + 4, width if phone else None, True)
    footer(c)
    return c


# ---------- Step 2: room and dates (items 1, 2, 3 and 4) ----------

def pattern_controls(c, x, y, width):
    """Day chips, start date, a +/- week stepper and the time picked on the grid (item 4)."""
    days = [("Mon", "จ."), ("Tue", "อ."), ("Wed", "พ."), ("Thu", "พฤ."), ("Fri", "ศ."), ("Sat", "ส."), ("Sun", "อา.")]
    c.text(c.l("Day", "วัน"), x, y, 14, MUT, True)
    dw = 48 if c.size != "phone" else (width - 6 * 4) / 7
    for i, d in enumerate(days):
        dx = x + i * (dw + 4 if c.size == "phone" else 52)
        c.box(dx, y + 26, dw, 44, BRAND if i == 5 else WHITE, 8, None if i == 5 else LINE)
        s = c.l(*d)
        c.text(s, dx + (dw - width_of(s, 15, i == 5)) / 2, y + 35, 15, WHITE if i == 5 else INK, i == 5)
    if c.size == "phone":
        y += 86
        sx = x
    elif c.size == "tablet":
        y += 86
        sx = x
    else:
        sx = x + 7 * 52 + 20
    c.text(c.l("Starts", "เริ่ม"), sx, y, 14, MUT, True)
    c.box(sx, y + 26, 190, 44, WHITE, 8, LINE)
    c.text(c.l("Sat 24 Oct 2026", "ส. 24 ต.ค. 2569"), sx + 12, y + 35, 15)
    wx = sx + 206
    c.text(c.l("Weeks", "จำนวนสัปดาห์"), wx, y, 14, MUT, True)
    c.box(wx, y + 26, 44, 44, WHITE, 8, LINE)
    c.icon("minus", wx + 16, y + 42, INK)
    c.box(wx + 48, y + 26, 52, 44, WHITE, 8, BRAND)
    c.text("4", wx + 68, y + 35, 16, INK, True)
    c.box(wx + 104, y + 26, 44, 44, WHITE, 8, LINE)
    c.icon("plus", wx + 120, y + 42, INK)
    if c.size == "phone":
        y += 86
        tx = x
    else:
        tx = wx + 172
    c.text(c.l("Time", "เวลา"), tx, y, 14, MUT, True)
    c.text("08:30–10:30", tx, y + 34, 17, INK, True)
    c.text(c.l("picked on the grid", "เลือกจากตาราง"), tx + 112, y + 37, 14, MUT)
    return y + 86


def date_chips(c, x, y, width, selected=2):
    """Every date shows its own state and opens that date in the grid (item 2)."""
    c.text(c.l("4 weeks · 4 dates · tap a date to open it in the grid",
               "4 สัปดาห์ · 4 วัน · แตะวันที่เพื่อเปิดในตาราง"), x, y, 15, INK, True, width)
    y += 32 if c.size != "phone" else 56
    cols = 2 if c.size == "phone" else 4
    cw = (width - (cols - 1) * 10) / cols
    words = {"ok": c.l("Clear", "ว่าง"), "clash": c.l("Clash · fix below", "ชน · แก้ด้านล่าง"),
             "wait": c.l("Checking…", "กำลังตรวจ…")}
    for i, (en, th, state) in enumerate(DATES):
        cx, cy = x + (i % cols) * (cw + 10), y + (i // cols) * 72
        fill = ROSE if state == "clash" else AMBERBG if state == "wait" else WHITE
        c.box(cx, cy, cw, 62, fill, 10, BRAND if i == selected else LINE, 3 if i == selected else 1.5)
        c.text(c.l(en, th), cx + 14, cy + 6, 15, INK, True)
        colour = state_mark(c, state, cx + 14, cy + 38)
        c.text(words[state], cx + 34, cy + 31, 14, colour, True, cw - 44)
    return y + 72 * (4 // cols) + 4


GRID_ROWS = [
    # label, [(start, end, label_en, label_th, kind)]
    (TEACHER, [(10.75, 12.25, "Busy · Python Pro D", "ไม่ว่าง · Python Pro D", "busy")]),
    (("EK1", "EK1"), [(11.0, 13.0, "Game Design B", "Game Design B", "booked")]),
    (("EK2", "EK2"), [(8.0, 10.0, "Visual Coding C", "Visual Coding C", "booked"), (8.5, 10.5, "", "", "clash")]),
    (("EK3", "EK3"), [(8.5, 10.5, "Free · suggested", "ว่าง · แนะนำ", "free")]),
]


def grid(c, x, y, width):
    """Room/time grid for the open date, with a teacher free/busy band on top (item 3)."""
    label_w = 128 if c.size == "pc" else 112
    span = width - label_w
    per_h = span / 5
    c.text(c.l("Sat 7 Nov · Ekkamai rooms", "ส. 7 พ.ย. · ห้องที่เอกมัย"), x, y, 17, INK, True)
    y += 36
    for h in range(6):
        hx = x + label_w + h * per_h
        s = f"{8 + h:02d}:00"
        c.text(s, min(hx - 20, x + width - 46), y, 14, MUT)
        c.box(hx, y + 26, 1, 4 * 60, LINE)
    y += 26
    for i, ((en, th), blocks) in enumerate(GRID_ROWS):
        ry = y + i * 60
        teacher = i == 0
        c.box(x, ry, width, 56, BG if teacher else WHITE, 8, LINE)
        c.text(c.l(en, th), x + 12, ry + 15, 15, INK, True, label_w - 16)
        for start, end, ben, bth, kind in blocks:
            bx, bw = x + label_w + (start - 8) * per_h, (end - start) * per_h
            if kind == "clash":
                c.box(bx, ry + 4, bw, 48, "#00000000", 6, RED, 3)
                tag = c.l("Your slot · clash", "ช่วงที่เลือก · ชน")
                c.box(bx + bw - width_of(tag, 14, True) - 22, ry - 12, width_of(tag, 14, True) + 16, 24, RED, 6)
                c.text(tag, bx + bw - width_of(tag, 14, True) - 14, ry - 13, 14, WHITE, True)
                continue
            fill = {"busy": AMBERBG, "booked": BLUEBG, "free": SOFT}[kind]
            colour = {"busy": AMBER, "booked": BLUE, "free": BRAND}[kind]
            c.box(bx + 2, ry + 8, bw - 4, 40, fill, 6, BRAND if kind == "free" else None, 2)
            s = c.l(ben, bth)
            if width_of(s, 14, True) < bw - 20:
                c.text(s, bx + 10, ry + 15, 14, colour, True)
    y += 4 * 60 + 8
    # Legend: an unchecked cell is striped and never reads as free.
    cx = x
    for fill, stroke, en, th in [(BLUEBG, None, "Booked", "มีคาบแล้ว"), (AMBERBG, None, "Teacher busy", "ครูไม่ว่าง"),
                                 (SOFT, BRAND, "Free", "ว่าง"), (BG, LINE, "Not checked yet · never shown as free", "ยังไม่ได้ตรวจ · ไม่ถือว่าว่าง")]:
        s = c.l(en, th)
        if cx + width_of(s, 14) + 40 > x + width:
            cx, y = x, y + 30
        c.box(cx, y + 4, 20, 20, fill, 4, stroke)
        c.text(s, cx + 28, y, 14, MUT)
        cx += width_of(s, 14) + 52
    return y + 36


def clash_card(c, x, y, w):
    """The one-tap fix names a real free room for the clashing date (item 1)."""
    top = y
    c.icon("clash", x + 16, y + 20, RED, 2)
    y = c.para(c.l("Sat 7 Nov: EK2 is taken", "ส. 7 พ.ย.: ห้อง EK2 ไม่ว่าง"), x + 40, y + 12, w - 56, 17, RED, True)
    y = c.para(c.l("Visual Coding C uses EK2 08:00–10:00. EK3 is free 08:30–10:30 that day, and Teacher A is free too.",
                   "Visual Coding C ใช้ EK2 เวลา 08:00–10:00 วันนั้นห้อง EK3 ว่างเวลา 08:30–10:30 และครูตัวอย่าง A ว่างด้วย"),
               x + 16, y + 6, w - 32, 15)
    y += 10
    button(c, c.l("Use EK3 on 7 Nov", "ใช้ EK3 วันที่ 7 พ.ย."), x + 16, y, w - 32, True)
    y += 54
    button(c, c.l("Move every date to EK3", "ย้ายทุกวันไป EK3"), x + 16, y, w - 32)
    y += 54
    c.text(c.l("Pick another time on the grid", "เลือกเวลาอื่นในตาราง"), x + 16, y + 4, 15, BRAND, True)
    y += 40
    return top, y


def step2(size, lang):
    phone, pc = size == "phone", size == "pc"
    c = Canvas(f"s2-room-dates-{size}-{lang}", size, lang, 1520 if phone else 1000 if pc else 1340)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 1)
    c.text("Python Start · " + c.l("Ekkamai", "เอกมัย") + " · " + c.l(*TEACHER), x, y - 8, 14, MUT)
    y = pattern_controls(c, x, y + 20, width)
    y = date_chips(c, x, y, width)
    if phone:
        # Phone: the open date as a list of rooms, the teacher first.
        c.text(c.l("Sat 7 Nov · Ekkamai rooms", "ส. 7 พ.ย. · ห้องที่เอกมัย"), x, y, 17, INK, True)
        y += 36
        rows = [(c.l(*TEACHER), c.l("Busy 10:45–12:15", "ไม่ว่าง 10:45–12:15"), AMBERBG, AMBER),
                ("EK1", c.l("Free until 11:00", "ว่างถึง 11:00"), WHITE, BRAND),
                ("EK2", c.l("Taken 08:00–10:00 · clash", "ไม่ว่าง 08:00–10:00 · ชน"), ROSE, RED),
                ("EK3", c.l("Free 08:30–10:30", "ว่าง 08:30–10:30"), SOFT, BRAND)]
        for name, s, fill, colour in rows:
            c.box(x, y, width, 52, fill, 8, LINE)
            c.text(name, x + 14, y + 13, 15, INK, True)
            c.text(s, x + 140, y + 14, 14, colour, True, width - 154)
            y += 60
        c.text(c.l("Not checked yet is never shown as free.", "ที่ยังไม่ได้ตรวจจะไม่แสดงว่าว่าง"), x, y, 14, MUT, False, width)
        y += 36
        c.box(x, y, width, 330, WHITE, 10, RED, 2)
        top, y = clash_card(c, x, y, width)
        y = max(y, top + 330) + 16
    elif pc:
        gw = width - 376
        top = y
        y = grid(c, x, y, gw)
        c.box(x + gw + 24, top, 352, 340, WHITE, 10, RED, 2)
        clash_card(c, x + gw + 24, top, 352)
        y = max(y, top + 340) + 12
    else:
        y = grid(c, x, y, width)
        c.box(x, y, width, 290, WHITE, 10, RED, 2)
        top = y
        c.icon("clash", x + 16, y + 20, RED, 2)
        c.text(c.l("Sat 7 Nov: EK2 is taken", "ส. 7 พ.ย.: ห้อง EK2 ไม่ว่าง"), x + 40, y + 12, 17, RED, True)
        c.para(c.l("Visual Coding C uses EK2 08:00–10:00. EK3 is free 08:30–10:30 that day, and Teacher A is free too.",
                   "Visual Coding C ใช้ EK2 เวลา 08:00–10:00 วันนั้นห้อง EK3 ว่างเวลา 08:30–10:30 และครูตัวอย่าง A ว่างด้วย"),
               x + 16, y + 48, width - 32, 15)
        bw = (width - 44) / 2
        button(c, c.l("Use EK3 on 7 Nov", "ใช้ EK3 วันที่ 7 พ.ย."), x + 16, y + 140, bw, True)
        button(c, c.l("Move every date to EK3", "ย้ายทุกวันไป EK3"), x + 28 + bw, y + 140, bw)
        c.text(c.l("Pick another time on the grid", "เลือกเวลาอื่นในตาราง"), x + 16, y + 204, 15, BRAND, True)
        y = top + 290 + 16
    wait = c.l("Next opens when 7 Nov is fixed and 14 Nov has finished checking.",
               "ไปต่อได้เมื่อแก้วันที่ 7 พ.ย. แล้ว และตรวจวันที่ 14 พ.ย. เสร็จ")
    if phone:
        y = c.para(wait, x, y, width, 14, MUT) + 8
        button(c, c.l("Next: Pupils", "ถัดไป: นักเรียน"), x, y, width, disabled=True)
        button(c, c.l("Back", "ย้อนกลับ"), x, y + 54, width)
    else:
        bw = button(c, c.l("Back", "ย้อนกลับ"), x, y)
        nw = button(c, c.l("Next: Pupils", "ถัดไป: นักเรียน"), x + bw + 12, y, disabled=True)
        c.para(wait, x + bw + nw + 36, y + 2, width - bw - nw - 36, 14, MUT)
    footer(c)
    return c


# ---------- Step 3: pupils (item 5) ----------

PUPILS = [
    # name en, th, username, email, family, source, problem
    ("Synthetic pupil 1", "นักเรียนจำลอง 1", "py.pupil1", "parent.a@example.test", "A", "R-001", None),
    ("Synthetic pupil 2", "นักเรียนจำลอง 2", "py.pupil2", "parent.a@example.test", "A", None, None),
    ("Synthetic pupil 3", "นักเรียนจำลอง 3", "py.pupil3", "parent.b@example.test", "B", "R-002", None),
    ("Synthetic pupil 4", "นักเรียนจำลอง 4", "py.pupil4", "parent.c@example.test", "C", None, "match"),
    ("Synthetic pupil 5", "นักเรียนจำลอง 5", "py pupil 5", "", "", None, "invalid"),
]


def pupil_toolbar(c, x, y, width):
    items = [c.l("Paste rows", "วางหลายแถว"), c.l("Add existing pupil", "เพิ่มนักเรียนที่มีอยู่"), c.l("From Inbox · 2", "จากกล่องงาน · 2")]
    cx, cy = x, y
    for s in items:
        w = width_of(s, 15, True) + 32
        if cx + w > x + width:
            cx, cy = x, cy + 52
        button(c, s, cx, cy, w)
        cx += w + 10
    return cy + 56


def paste_banner(c, x, y, width):
    s = c.l("Pasted 5 rows: 4 ready, 1 needs a fix (row 5). Up to 25 rows.",
            "วาง 5 แถว: พร้อม 4 แถว ต้องแก้ 1 แถว (แถว 5) ได้สูงสุด 25 แถว")
    h = 22 + lines(s, width - 52, 15, True) * 24
    c.box(x, y, width, h, AMBERBG, 8)
    c.icon("clash", x + 14, y + h / 2 - 6, AMBER, 1.8)
    c.para(s, x + 38, y + 10, width - 52, 15, AMBER, True)
    return y + h + 12


def match_panel(c, x, y, w, phone=False):
    """Family match next to its row: use it, or 'Not this family, create new' (item 5)."""
    s = c.l("parent.c@example.test is already a family here (1 child).", "parent.c@example.test เป็นครอบครัวที่มีอยู่แล้ว (ลูก 1 คน)")
    h = 120 if phone else 64
    c.box(x, y, w, h, BLUEBG, 8)
    if phone:
        c.para(s, x + 12, y + 8, w - 24, 14, BLUE, True)
        bw = (w - 34) / 2
        button(c, c.l("Use this family", "ใช้ครอบครัวนี้"), x + 12, y + 64, bw, True)
        button(c, c.l("Not this family", "ไม่ใช่ครอบครัวนี้"), x + 22 + bw, y + 64, bw)
    else:
        c.text(s, x + 14, y + 18, 14, BLUE, True, w - 470)
        uw = width_of(c.l("Use this family", "ใช้ครอบครัวนี้"), 15, True) + 32
        nw = width_of(c.l("Not this family · create new", "ไม่ใช่ · สร้างครอบครัวใหม่"), 15, True) + 32
        button(c, c.l("Use this family", "ใช้ครอบครัวนี้"), x + w - uw - nw - 22, y + 10, uw, True)
        button(c, c.l("Not this family · create new", "ไม่ใช่ · สร้างครอบครัวใหม่"), x + w - nw - 12, y + 10, nw)
    return y + h + 6


def pupil_grid(c, x, y, width):
    cols = [(c.l("#", "#"), 16), (c.l("Pupil name", "ชื่อนักเรียน"), 56), (c.l("Username", "ชื่อเข้าใช้"), 330),
            (c.l("Parent email (optional)", "อีเมลผู้ปกครอง (ไม่บังคับ)"), 540), (c.l("Family", "ครอบครัว"), 830)]
    c.box(x, y, width, 40, "#E6ECE8", 8)
    for s, cx in cols:
        c.text(s, x + cx, y + 8, 14, MUT, True)
    y += 44
    for i, (en, th, user, email, fam, src, problem) in enumerate(PUPILS):
        bad = problem == "invalid"
        c.box(x, y, width, 52, ROSE if bad else WHITE, 6, RED if bad else LINE)
        c.text(str(i + 1), x + 16, y + 14, 15, RED if bad else MUT, True)
        c.text(c.l(en, th), x + 56, y + 14, 15)
        if src:
            c.box(x + 230, y + 13, 70, 26, BLUEBG, 6)
            c.text(src, x + 238, y + 14, 14, BLUE, True)
        c.box(x + 322, y + 6, 196, 40, WHITE, 6, RED if bad else LINE)
        c.text(user, x + 332, y + 13, 15, RED if bad else INK)
        if email:
            c.text(email, x + 540, y + 14, 15)
        if fam:
            c.text(c.l("Family", "ครอบครัว") + " " + fam + ("?" if problem == "match" else ""), x + 830, y + 14, 15, BLUE if problem == "match" else INK, problem == "match")
        c.box(x + width - 56, y + 4, 44, 44, ROSE if bad else WHITE, 8)
        c.icon("x", x + width - 39, y + 21, MUT, 1.8)
        y += 56
        if problem == "match":
            y = match_panel(c, x + 40, y, width - 40)
        if bad:
            c.icon("clash", x + 56, y + 6, RED, 1.6)
            c.text(c.l("Row 5 · Username: letters, numbers and dots only, e.g. py.pupil5",
                       "แถว 5 · ชื่อเข้าใช้: ใช้ตัวอักษร ตัวเลข และจุดเท่านั้น เช่น py.pupil5"), x + 78, y, 14, RED, True, width - 90)
            y += 32
    c.box(x, y, width, 52, WHITE, 6, BRAND, 1.5)
    c.text(str(len(PUPILS) + 1), x + 16, y + 14, 15, MUT, True)
    c.text(c.l("Type a name · Enter adds the next row", "พิมพ์ชื่อ · กด Enter เพื่อเพิ่มแถวถัดไป"), x + 56, y + 14, 15, MUT)
    return y + 64


def consent(c, x, y, width):
    """Consent per family, never ticked by default; the audit records who ticked it for which child."""
    c.text(c.l("Consent · one per family, ticked only after the parent agreed",
               "ความยินยอม · ครอบครัวละ 1 ครั้ง ติ๊กเมื่อผู้ปกครองยินยอมแล้วเท่านั้น"), x, y, 15, INK, True, width)
    y += 32 if width_of(c.l("Consent · one per family, ticked only after the parent agreed",
                            "ความยินยอม · ครอบครัวละ 1 ครั้ง ติ๊กเมื่อผู้ปกครองยินยอมแล้วเท่านั้น"), 15, True) < width else 58
    fams = [("A", c.l("Pupils 1 and 2", "นักเรียน 1 และ 2"), c.l("Ticked by Admin A · 08:31", "ผู้ดูแล A ติ๊ก · 08:31"), True),
            ("B", c.l("Pupil 3", "นักเรียน 3"), c.l("Not ticked", "ยังไม่ติ๊ก"), False),
            ("C", c.l("Pupil 4", "นักเรียน 4"), c.l("Not ticked", "ยังไม่ติ๊ก"), False)]
    cols = 1 if c.size == "phone" else 3
    cw = (width - (cols - 1) * 12) / cols
    for i, (fam, kids, who, ticked) in enumerate(fams):
        cx, cy = x + (i % cols) * (cw + 12), y + (i // cols) * 84
        c.box(cx, cy, cw, 76, WHITE, 10, BRAND if ticked else LINE)
        c.box(cx + 14, cy + 14, 26, 26, BRAND if ticked else WHITE, 5, None if ticked else MUT, 2)
        if ticked:
            c.icon("ok", cx + 21, cy + 22, WHITE, 2)
        c.text(c.l("Family", "ครอบครัว") + f" {fam} · {kids}", cx + 52, cy + 10, 15, INK, True, cw - 64)
        c.text(who, cx + 52, cy + 40, 14, BRAND if ticked else MUT, False, cw - 64)
    return y + 84 * (3 if cols == 1 else 1) + 8


def step3_pc(lang):
    c = Canvas(f"s3-pupils-pc-{lang}", "pc", lang, 1080)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 2)
    y = pupil_toolbar(c, x, y, width)
    y = paste_banner(c, x, y, width)
    y = pupil_grid(c, x, y, width)
    y = consent(c, x, y, width)
    bw = button(c, c.l("Back", "ย้อนกลับ"), x, y)
    nw = button(c, c.l("Next: Review", "ถัดไป: ตรวจสอบ"), x + bw + 12, y, None, True)
    c.para(c.l("You can go on now. Review lists what is still open: row 5, Family C match, consent for B and C.",
               "ไปต่อได้เลย หน้าตรวจสอบจะแสดงสิ่งที่ยังค้าง: แถว 5 ครอบครัว C และความยินยอมของ B และ C"),
           x + bw + nw + 36, y + 2, width - bw - nw - 36, 14, MUT)
    footer(c)
    return c


def step3_phone(lang):
    c = Canvas(f"s3-pupils-phone-{lang}", "phone", lang, 2000)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 2)
    y = pupil_toolbar(c, x, y, width)
    y = paste_banner(c, x, y, width)
    for i, (en, th, user, email, fam, src, problem) in enumerate(PUPILS):
        bad = problem == "invalid"
        h = 132
        c.box(x, y, width, h, ROSE if bad else WHITE, 10, RED if bad else LINE)
        c.text(f"{i + 1} · " + c.l(en, th), x + 14, y + 10, 16, INK, True, width - 160)
        if src:
            c.box(x + width - 136, y + 12, 70, 26, BLUEBG, 6)
            c.text(src, x + width - 128, y + 13, 14, BLUE, True)
        c.box(x + width - 56, y + 4, 44, 44, ROSE if bad else WHITE, 8)
        c.icon("x", x + width - 39, y + 21, MUT, 1.8)
        c.text(c.l("Username", "ชื่อเข้าใช้") + f": {user}", x + 14, y + 46, 14, RED if bad else INK, bad, width - 28)
        c.text(email or c.l("No parent email", "ไม่มีอีเมลผู้ปกครอง"), x + 14, y + 72, 14, MUT, False, width - 28)
        if fam:
            c.text(c.l("Family", "ครอบครัว") + " " + fam + ("?" if problem == "match" else ""), x + 14, y + 98, 14, BLUE if problem == "match" else INK, True)
        y += h + 8
        if problem == "match":
            y = match_panel(c, x, y, width, True) + 4
        if bad:
            y = c.para(c.l("Username: letters, numbers and dots only, e.g. py.pupil5",
                           "ชื่อเข้าใช้: ใช้ตัวอักษร ตัวเลข และจุดเท่านั้น เช่น py.pupil5"), x, y, width, 14, RED, True) + 8
    c.box(x, y, width, 52, WHITE, 10, BRAND)
    c.icon("plus", x + 16, y + 20, BRAND)
    c.text(c.l("Add a row", "เพิ่มแถว"), x + 40, y + 13, 15, BRAND, True)
    y += 68
    y = consent(c, x, y, width)
    button(c, c.l("Next: Review", "ถัดไป: ตรวจสอบ"), x, y, width, True)
    footer(c)
    return c


# ---------- Registration -> class preview (item 7) ----------

def intake(size, lang):
    c = Canvas(f"s4-requests-prefill-{size}-{lang}", size, lang)
    x, y, width = shell(c, c.l("Set up from requests", "ตั้งค่าจากใบสมัคร"))
    c.text(c.l("‹ Inbox", "‹ กล่องงาน"), x, y - 6, 15, BRAND, True)
    y += 30
    cw = (width - 12) / 2
    for i, (rid, en, th) in enumerate([("R-001", "Synthetic pupil 1", "นักเรียนจำลอง 1"), ("R-002", "Synthetic pupil 3", "นักเรียนจำลอง 3")]):
        cx = x + i * (cw + 12)
        c.box(cx, y, cw, 128, SOFT, 10, BRAND, 2)
        c.box(cx + 14, cy := y + 14, 26, 26, BRAND, 5)
        c.icon("ok", cx + 21, cy + 8, WHITE, 2)
        c.text(rid + " · Python Start", cx + 52, y + 12, 16, INK, True, cw - 64)
        c.text(c.l(en, th), cx + 52, y + 42, 15, INK, False, cw - 64)
        c.text(c.l("Saturday morning · contact hidden", "เช้าวันเสาร์ · ซ่อนข้อมูลติดต่อ"), cx + 52, y + 70, 14, MUT, False, cw - 64)
    y += 148
    c.text(c.l("Setting up from these 2 requests fills in:", "ตั้งค่าจากใบสมัคร 2 ใบนี้จะกรอกให้:"), x, y, 18, INK, True, width)
    y += 40
    rows = [(c.l("Course", "หลักสูตร"), "Python Start", c.l("Both requests ask for it.", "ทั้งสองใบขอหลักสูตรนี้")),
            (c.l("Term pattern", "รูปแบบวันเรียน"), c.l("Saturdays 08:30–10:30 from 24 Oct, 4 weeks", "วันเสาร์ 08:30–10:30 เริ่ม 24 ต.ค. 4 สัปดาห์"),
             c.l("From the time preference “Saturday morning”. You can change it.", "จากเวลาที่ต้องการ “เช้าวันเสาร์” แก้ไขได้")),
            (c.l("Pupils", "นักเรียน"), c.l("Synthetic pupil 1, Synthetic pupil 3", "นักเรียนจำลอง 1, นักเรียนจำลอง 3"),
             c.l("Each keeps its request tag in the pupil grid.", "แต่ละคนมีป้ายใบสมัครในตารางนักเรียน")),
            (c.l("Parent emails", "อีเมลผู้ปกครอง"), c.l("2, hidden", "2 รายการ ซ่อนอยู่"),
             c.l("Shown only after you choose “Use details”. The reveal is logged.", "แสดงเมื่อเลือก “ใช้ข้อมูล” เท่านั้น และมีบันทึกการเปิดดู")),
            (c.l("Branch and teacher", "สาขาและครู"), c.l("Not in the requests", "ไม่มีในใบสมัคร"), c.l("You choose them in step 1.", "เลือกเองในขั้นตอนที่ 1"))]
    for label, value, note in rows:
        c.box(x, y, width, 96, WHITE, 8, LINE)
        c.text(label, x + 16, y + 10, 14, MUT, True, 200)
        c.text(value, x + 220, y + 10, 16, INK, True, width - 236)
        c.text(note, x + 220, y + 40, 14, MUT, False, width - 236)
        y += 104
    y += 8
    y = c.para(c.l("After Create, R-001 and R-002 are linked to this class one by one, each with its own receipt. Different courses or times are not merged for you.",
                   "หลังสร้าง ระบบเชื่อม R-001 และ R-002 กับชั้นเรียนนี้ทีละใบ แต่ละใบมีหลักฐานของตัวเอง ถ้าหลักสูตรหรือเวลาต่างกัน ระบบจะไม่รวมให้เอง"),
               x, y, width, 15, MUT) + 16
    bw = button(c, c.l("Use these 2 requests", "ใช้ใบสมัคร 2 ใบนี้"), x, y, None, True)
    button(c, c.l("Pick other requests", "เลือกใบสมัครอื่น"), x + bw + 12, y)
    footer(c)
    return c


# ---------- Review, Create running, Done (items 6 and 8) ----------

def review_sections(c):
    return [(c.l("Course and teacher", "หลักสูตรและครู"), [
                f"Python Start · {c.l('Ekkamai', 'เอกมัย')} · {c.l(*TEACHER)}", f"{CODE} · " + c.l("name and code edited", "แก้ชื่อและรหัสแล้ว")]),
            (c.l("Room and dates", "ห้องและวัน"), [
                c.l("EK2 08:30–10:30 · 24 Oct, 31 Oct, 14 Nov", "EK2 08:30–10:30 · 24 ต.ค., 31 ต.ค., 14 พ.ย."),
                c.l("EK3 08:30–10:30 · 7 Nov (moved for the clash)", "EK3 08:30–10:30 · 7 พ.ย. (ย้ายเพราะห้องชน)"),
                c.l("4 dates checked clear", "ตรวจแล้วว่าง 4 วัน")]),
            (c.l("Pupils and families", "นักเรียนและครอบครัว"), [
                c.l("5 pupils · 3 families · consent ticked for 3 of 3", "นักเรียน 5 คน · 3 ครอบครัว · ติ๊กยินยอมครบ 3 จาก 3"),
                c.l("Family C joins the existing family", "ครอบครัว C ใช้ครอบครัวที่มีอยู่")]),
            (c.l("Requests", "ใบสมัคร"), [c.l("R-001 and R-002 will be linked", "จะเชื่อม R-001 และ R-002")])]


def create_stages(c):
    return [c.l("Create the class and 5 pupil accounts", "สร้างชั้นเรียนและบัญชีนักเรียน 5 คน"),
            c.l("Link the course Python Start", "เชื่อมหลักสูตร Python Start"),
            c.l("Check again, then book 4 meetings", "ตรวจซ้ำ แล้วจองคาบเรียน 4 ครั้ง"),
            c.l("Link requests R-001 and R-002", "เชื่อมใบสมัคร R-001 และ R-002")]


def section_list(c, x, y, w):
    for title, items in review_sections(c):
        h = 52 + sum(lines(s, w - 32) * 24 + 4 for s in items)
        c.box(x, y, w, h, WHITE, 10, LINE)
        c.text(title, x + 16, y + 12, 16, INK, True, w - 120)
        edit = c.l("Edit", "แก้ไข")
        c.box(x + w - width_of(edit, 15, True) - 44, y + 4, width_of(edit, 15, True) + 32, 44, WHITE, 8)
        c.text(edit, x + w - width_of(edit, 15, True) - 28, y + 13, 15, BRAND, True)
        iy = y + 46
        for s in items:
            iy = c.para(s, x + 16, iy, w - 32, 15) + 4
        y += h + 10
    return y


def stage_rows(c, x, y, w, states):
    for i, (s, state) in enumerate(zip(create_stages(c), states)):
        c.box(x, y, w, 60, SOFT if state == "run" else WHITE, 8, BRAND if state == "run" else LINE)
        mark = {"done": BRAND, "run": AMBER, "next": WHITE, "plan": WHITE}[state]
        c.box(x + 14, y + 16, 28, 28, mark, 14, None if state in ("done", "run") else LINE)
        if state == "done":
            c.icon("ok", x + 22, y + 25, WHITE, 2)
        elif state == "run":
            c.icon("wait", x + 22, y + 24, WHITE, 1.8)
        else:
            c.text(str(i + 1), x + 24, y + 17, 15, MUT, True)
        c.text(s, x + 54, y + 8, 15, INK, state == "run", w - 70)
        sub = {"done": c.l("Done", "เสร็จแล้ว"), "run": c.l("Booking 2 of 4…", "กำลังจอง 2 จาก 4…"),
               "next": c.l("Waiting", "รอ"), "plan": c.l(f"Step {i + 1}", f"ขั้นที่ {i + 1}")}[state]
        c.text(sub, x + 54, y + 34, 14, AMBER if state == "run" else BRAND if state == "done" else MUT, state == "run")
        if state == "run":
            c.box(x + w - 140, y + 26, 120, 8, WHITE, 4)
            c.box(x + w - 140, y + 26, 60, 8, AMBER, 4)
        y += 68
    return y


def review(size, lang):
    phone = size == "phone"
    c = Canvas(f"s5-review-{size}-{lang}", size, lang, 1400 if phone else None)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 3)
    lw = width if phone else 640
    end = section_list(c, x, y, lw)
    sx, sy, sw = (x, end + 8, width) if phone else (x + lw + 24, y, width - lw - 24)
    c.text(c.l("Create runs these steps in order", "การสร้างจะทำตามขั้นตอนนี้"), sx, sy, 17, INK, True, sw)
    sy = stage_rows(c, sx, sy + 36, sw, ["plan"] * 4)
    sy = c.para(c.l("If a step fails, the steps before it stay saved and you retry from that step.",
                    "ถ้าขั้นไหนไม่สำเร็จ ขั้นก่อนหน้ายังบันทึกอยู่ และลองใหม่จากขั้นนั้นได้"), sx, sy, sw, 14, MUT) + 12
    button(c, c.l("Create class", "สร้างชั้นเรียน"), sx, sy, sw if phone else None, True)
    footer(c)
    return c


def running(size, lang):
    phone = size == "phone"
    c = Canvas(f"s6-create-running-{size}-{lang}", size, lang)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 3)
    c.text(c.l(f"Creating {CODE}", f"กำลังสร้าง {CODE}"), x, y, 20, INK, True)
    y += 40
    y = stage_rows(c, x, y, width, ["done", "done", "run", "next"]) + 4
    y = c.para(c.l("Keep this page open. If you leave, finished steps stay saved and you can resume from Inbox.",
                   "เปิดหน้านี้ไว้ ถ้าออกไป ขั้นที่เสร็จแล้วยังบันทึกอยู่ และทำต่อได้จากกล่องงาน"), x, y, width, 15, MUT) + 12
    button(c, c.l("Create class", "สร้างชั้นเรียน"), x, y, width if phone else None, disabled=True)
    c.text(c.l("Progress is read out as each step finishes.", "โปรแกรมอ่านหน้าจอจะแจ้งเมื่อแต่ละขั้นเสร็จ"),
           x, y + 56, 14, MUT, False, width)
    footer(c)
    return c


def done(size, lang):
    phone = size == "phone"
    c = Canvas(f"s7-created-{size}-{lang}", size, lang, 1100 if phone else None)
    x, y, width = shell(c, c.l("Set up a class", "ตั้งค่าชั้นเรียน"))
    y = stepper(c, x, y, width, 3, done=True)
    c.box(x, y, width, 64, SOFT, 10)
    c.icon("ok", x + 18, y + 26, BRAND, 2.4)
    c.text(c.l(f"{CODE} is created", f"สร้าง {CODE} แล้ว"), x + 44, y + 16, 20, BRAND, True, width - 60)
    y += 80
    rows = [(c.l("Class", "ชั้นเรียน"), f"Python Start · {c.l('Ekkamai', 'เอกมัย')} · {c.l(*TEACHER)}"),
            (c.l("Meetings", "คาบเรียน"), c.l("4 booked · Sat 24 Oct – 14 Nov · EK2, EK3 on 7 Nov", "จองแล้ว 4 ครั้ง · ส. 24 ต.ค. – 14 พ.ย. · EK2, 7 พ.ย. ใช้ EK3")),
            (c.l("Pupils", "นักเรียน"), c.l("5 accounts · 3 families", "บัญชี 5 คน · 3 ครอบครัว")),
            (c.l("Requests", "ใบสมัคร"), c.l("R-001 and R-002 linked", "เชื่อม R-001 และ R-002 แล้ว"))]
    for label, value in rows:
        h = 92 if phone else 56
        c.box(x, y, width, h, WHITE, 8, LINE)
        c.text(label, x + 16, y + 16, 14, MUT, True, 160)
        c.text(value, x + 16 if phone else x + 180, y + 44 if phone else y + 15, 15, INK, False, width - 32 if phone else width - 300)
        edit = c.l("Edit", "แก้ไข")
        c.text(edit, x + width - width_of(edit, 15, True) - 16, y + 15, 15, BRAND, True)
        y += h + 8
    c.text(c.l("History · 4 actions by Admin A, 24 Oct", "ประวัติ · ผู้ดูแล A ทำ 4 รายการ 24 ต.ค."), x, y + 6, 15, BRAND, True, width)
    y += 48
    actions = [(c.l("Open in Saturday schedule", "เปิดในตารางวันเสาร์"), True), (c.l("Create another", "สร้างอีกชั้นเรียน"), False),
               (c.l("Duplicate this setup", "ทำซ้ำการตั้งค่านี้"), False)]
    cx = x
    for s, primary in actions:
        if phone:
            button(c, s, x, y, width, primary)
            y += 54
        else:
            cx += button(c, s, cx, y, None, primary) + 12
    footer(c)
    return c


def frames(lang):
    return [step1("pc", lang), step1("phone", lang),
            step2("pc", lang), step2("tablet", lang), step2("phone", lang),
            step3_pc(lang), step3_phone(lang),
            intake("tablet", lang),
            review("pc", lang), review("phone", lang),
            running("tablet", lang), running("phone", lang),
            done("pc", lang), done("phone", lang)]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True, type=pathlib.Path)
    parser.add_argument("--cli", default="C:/Program Files/FigCraft/figcraft-cli.exe")
    parser.add_argument("--only", default="")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    records = []
    for lang in ["en", "th"]:
        for c in frames(lang):
            if args.only and args.only not in c.name:
                continue
            command, native, image = (args.out / (c.name + ext) for ext in (".commands.json", ".figcraft", ".png"))
            command.write_text(json.dumps(c.cmd, ensure_ascii=False, indent=2), encoding="utf-8")
            result = subprocess.run([args.cli, "run", str(command), "--out", str(native)], capture_output=True, text=True, encoding="utf-8")
            if result.returncode or '"ok":false' in result.stdout:
                raise RuntimeError(f"FigCraft failed: {c.name}\n{result.stdout[-800:]}\n{result.stderr[-800:]}")
            subprocess.run([args.cli, "render", str(native), "-o", str(image)], check=True, capture_output=True)
            records.append({"frame": c.name, "width": c.w, "height": c.h, "locale": lang, "png": image.name,
                            "native": native.name, "sha256": hashlib.sha256(image.read_bytes()).hexdigest(),
                            "scope": "Synthetic native sketch. Not browser or permission evidence."})
            print(c.name, flush=True)
    if not args.only:
        (args.out / "native-manifest.json").write_text(json.dumps(records, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

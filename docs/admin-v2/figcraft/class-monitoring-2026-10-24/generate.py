"""Rework row 4 sketch: class monitoring, sent-back reports and approving teaching feedback.

python generate.py --out <dir>   renders every frame with a manifest.
Invented classes, teachers and pupils only. No browser, network, database or school records.
"""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess

SIZES = {"pc": (1440, 900), "tablet": (820, 1180), "phone": (390, 844)}
INK, MUT, BRAND, SOFT, LINE = "#193C37", "#526B65", "#195B4E", "#DDECE5", "#CCDAD3"
RED, ROSE, WHITE, BG = "#A52D3F", "#FAE5E8", "#FFFFFF", "#F3F6F4"
AMBER, AMBERBG, BLUE, BLUEBG = "#7A4F00", "#FBEFD5", "#24567C", "#E5EFF8"
BRANCH = {"sy": ("Samyan", "สามย่าน", "#E5C1AF"), "pk": ("Pinklao", "ปิ่นเกล้า", "#C2EB84"),
          "ek": ("Ekkamai", "เอกมัย", "#B4DFBD"), "on": ("Online", "ออนไลน์", "#C5C2EE")}
# One report state per meeting. Each state has its own icon, so colour is never the only signal.
STATE = {
    "none": ("Not written", "ยังไม่เขียน", WHITE, MUT, "M0 5 H12"),
    "draft": ("Draft", "ฉบับร่าง", BLUEBG, BLUE, "M0 12 L3 11 L12 2 L10 0 L1 9 Z"),
    "wait": ("Waiting review", "รอตรวจ", AMBERBG, AMBER, "M6 0 A6 6 0 1 1 5.9 0 M6 3 V6 L9 8"),
    "back": ("Sent back", "ส่งกลับให้แก้", ROSE, RED, "M4 0 L0 4 L4 8 M0 4 H8 Q12 4 12 8 V12"),
    "ok": ("Approved", "อนุมัติแล้ว", SOFT, BRAND, "M0 5 L4 9 L12 0"),
    "soon": ("Upcoming", "ยังไม่ถึงวัน", BG, MUT, None),
}
DATES = ["3", "10", "17", "24", "31"]
# Synthetic October 2026 classes. Today is Sat 24 Oct; the 31st is upcoming.
CLASSES = [
    ("Python Start A", "SY-PY-01", "A", "sy", ["ok", "ok", "ok", "wait", "soon"]),
    ("Game Design B", "PK-GD-02", "B", "pk", ["ok", "ok", "back", "none", "soon"]),
    ("Visual Coding C", "EK-VC-03", "A", "ek", ["ok", "ok", "ok", "ok", "soon"]),
    ("Python Pro D", "ON-PP-04", "C", "on", ["ok", "wait", "wait", "draft", "soon"]),
    ("Web Sites E", "SY-WS-05", "D", "sy", ["none", "none", "ok", "none", "soon"]),
    ("Unity Games F", "PK-UG-06", "A", "pk", ["ok", "ok", "back", "wait", "soon"]),
]
TEACHER_CLASSES = [c for c in CLASSES if c[2] == "A"]


class Canvas:
    def __init__(self, name, size, lang, height=None):
        self.name, self.lang = name, lang
        self.w, self.h = SIZES[size]
        self.h = height or self.h
        self.size = size
        self.cmd = [{"command": "frame.create", "params": {
            "name": name, "width": self.w, "height": self.h, "props": {"fill": BG, "clip": True}}}]

    def l(self, en, th):
        return th if self.lang == "th" else en

    def box(self, x, y, w, h, fill=WHITE, r=0, stroke=None):
        props = {"fill": fill, "cornerRadius": r}
        if stroke:
            props.update(stroke=stroke, strokeWeight=1.5)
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

    def icon(self, path, x, y, color, weight=2):
        self.cmd.append({"command": "vector.create", "params": {
            "parent": 2, "x": x, "y": y, "path": path, "props": {"fills": [], "stroke": color, "strokeWeight": weight}}})


def button(c, s, x, y, w, primary=False, h=44, danger=False):
    fill = RED if danger else BRAND if primary else WHITE
    c.box(x, y, w, h, fill, 8, None if primary or danger else LINE)
    c.text(s, x + 14, y + (h - 24) / 2, 15, WHITE if primary or danger else INK, True)


def branch_chip(c, key, x, y):
    en, th, col = BRANCH[key]
    s = c.l(en, th)
    w = 16 + len(s) * (9 if c.lang == "en" else 8)
    c.box(x, y, w, 26, col, 4)
    c.text(s, x + 8, y + 1, 14, INK, True)
    return w


def meeting(c, state, date, x, y):
    """A 56x44 link to that meeting's report: date on the left, state icon on the right."""
    _, _, bg, fg, path = STATE[state]
    c.box(x, y, 56, 44, bg, 8, LINE if state in ("none", "soon") else None)
    c.text(date, x + 9, y + 10, 15, fg, True)
    if path:
        c.icon(path, x + 34, y + 16, fg)


def legend(c, x, y, width):
    cx, cy = x, y
    for key in ["none", "draft", "wait", "back", "ok", "soon"]:
        en, th, bg, fg, path = STATE[key]
        s = c.l(en, th)
        w = 40 + len(s) * (8 if c.lang == "en" else 7)
        if cx + w > x + width:
            cx, cy = x, cy + 34
        c.box(cx, cy + 3, 24, 24, bg, 6, LINE if key in ("none", "soon") else None)
        if path:
            c.icon(path, cx + 6, cy + 9, fg, 1.6)
        c.text(s, cx + 32, cy + 2, 14, MUT)
        cx += w + 12
    return cy + 34


def tile(c, label, value, x, y, w, state):
    _, _, bg, fg, path = STATE[state]
    c.box(x, y, w, 88, WHITE, 10, LINE)
    c.box(x, y, 6, 88, fg if state != "none" else MUT, 3)
    c.text(value, x + 20, y + 6, 30, INK, True)
    c.text(label, x + 20, y + 56, 14, MUT, width=w - 28)
    if path:
        c.box(x + w - 44, y + 14, 28, 28, bg, 6, LINE if state == "none" else None)
        c.icon(path, x + w - 36, y + 22, fg, 1.6)


def shell(c, role, active, title):
    """PC: side navigation. Tablet: top tabs. Phone: bottom tabs (Today, Calendar, Inbox, More)."""
    admin = role == "admin"
    nav = ([("Today", "วันนี้"), ("Classes", "ชั้นเรียน"), ("Calendar", "ตารางเวลา"), ("People", "ผู้คน"),
            ("Money", "การเงิน"), ("Records", "บันทึก"), ("Setup", "ตั้งค่า")] if admin else
           [("Today", "วันนี้"), ("My classes", "ชั้นเรียนของฉัน"), ("Class logs", "รายงานการสอน"),
            ("Calendar", "ตารางเวลา"), ("Income", "รายได้")])
    who = c.l("Admin A · synthetic", "ผู้ดูแล A · จำลอง") if admin else c.l("Teacher A · synthetic", "ครู A · จำลอง")
    if c.size == "pc":
        c.box(0, 0, 240, c.h, WHITE)
        c.box(240, 0, 1, c.h, LINE)
        c.text("Algorithmics", 28, 26, 20, BRAND, True)
        c.text(who, 28, 58, 14, MUT)
        for i, (en, th) in enumerate(nav):
            y = 110 + i * 52
            if i == active:
                c.box(16, y, 208, 44, SOFT, 8)
                c.box(16, y + 8, 4, 28, BRAND, 2)
            c.text(c.l(en, th), 36, y + 9, 16, BRAND if i == active else INK, i == active)
        c.text(title, 272, 28, 28, INK, True)
        return 272, 84, 1440 - 272 - 32
    if c.size == "tablet":
        c.box(0, 0, c.w, 116, WHITE)
        c.box(0, 116, c.w, 1, LINE)
        c.text("Algorithmics", 32, 18, 20, BRAND, True)
        c.text(who, c.w - 32 - len(who) * 8, 22, 14, MUT)
        x = 32
        for i, (en, th) in enumerate(nav[:5]):
            s = c.l(en, th)
            w = 28 + len(s) * (9 if c.lang == "en" else 8)
            if i == active:
                c.box(x, 62, w, 44, SOFT, 8)
            c.text(s, x + 14, 71, 15, BRAND if i == active else INK, i == active)
            x += w + 8
        if admin:
            c.text(c.l("More", "เพิ่มเติม"), x + 14, 71, 15, INK)
        c.text(title, 32, 140, 26, INK, True)
        return 32, 194, c.w - 64
    tabs = ([("Today", "วันนี้"), ("Classes", "ชั้นเรียน"), ("Inbox", "กล่องงาน"), ("More", "เพิ่มเติม")] if admin else
            [("Today", "วันนี้"), ("Classes", "ชั้นเรียน"), ("Reports", "รายงาน"), ("More", "เพิ่มเติม")])
    phone_active = 1 if (admin or active == 1) else 2
    c.box(0, 0, c.w, 60, WHITE)
    c.box(0, 60, c.w, 1, LINE)
    c.text(title, 16, 14, 21, INK, True)
    c.box(0, c.h - 68, c.w, 68, WHITE)
    c.box(0, c.h - 68, c.w, 1, LINE)
    for i, (en, th) in enumerate(tabs):
        x = i * (c.w / 4)
        if i == phone_active:
            c.box(x + 8, c.h - 60, c.w / 4 - 16, 52, SOFT, 8)
        c.text(c.l(en, th), x + 14, c.h - 48, 14, BRAND if i == phone_active else INK, i == phone_active)
    return 16, 76, c.w - 32


def footer(c):
    s = c.l("Sketch · synthetic data · not the app", "ภาพร่าง · ข้อมูลจำลอง · ไม่ใช่แอปจริง")
    if c.size == "phone":
        c.text(s, 16, c.h - 96, 13, MUT)
    else:
        c.text(s, c.w - 32 - len(s) * 7, c.h - 34, 13, MUT)


def segmented(c, items, active, x, y, width=None):
    cx = x
    for i, s in enumerate(items):
        w = 32 + len(s) * (8.4 if c.lang == "en" else 7.4)
        if width and cx + w > x + width:
            break
        c.box(cx, y, w, 44, BRAND if i == active else WHITE, 22, None if i == active else LINE)
        c.text(s, cx + 16, y + 10, 15, WHITE if i == active else INK, True)
        cx += w + 8
    return y + 56


def next_step(c, states, teacher):
    n = {k: states.count(k) for k in STATE}
    if teacher:
        if n["back"]:
            return c.l(f"Fix {n['back']} sent back", f"แก้รายงานที่ส่งกลับ {n['back']}"), RED
        if n["none"] or n["draft"]:
            k = n["none"] + n["draft"]
            return c.l(f"Write {k} report" + ("s" if k > 1 else ""), f"เขียนรายงาน {k} ครั้ง"), INK
        if n["wait"]:
            return c.l("Waiting for admin", "รอผู้ดูแลตรวจ"), AMBER
        return c.l("All approved", "อนุมัติครบแล้ว"), BRAND
    if n["wait"]:
        return c.l(f"Approve {n['wait']} report" + ("s" if n["wait"] > 1 else ""), f"อนุมัติ {n['wait']} รายงาน"), BRAND
    if n["back"]:
        return c.l("Waiting for teacher to fix", "รอครูแก้ไข"), RED
    if n["none"] or n["draft"]:
        k = n["none"] + n["draft"]
        return c.l(f"{k} not written yet", f"ยังไม่เขียน {k} ครั้ง"), AMBER
    return c.l("All approved", "อนุมัติครบแล้ว"), BRAND


def totals(classes):
    out = {k: 0 for k in STATE}
    for *_, states in classes:
        for s in states:
            out[s] += 1
    return out


def monitor(size, lang, role):
    teacher = role == "teacher"
    c = Canvas(f"a-monitor-{role}-{size}-{lang}", size, lang)
    rows = TEACHER_CLASSES if teacher else CLASSES
    title = c.l("My classes", "ชั้นเรียนของฉัน") if teacher else c.l("Classes", "ชั้นเรียน")
    x, y, width = shell(c, role, 1, title)
    pc, phone = c.size == "pc", c.size == "phone"
    if not teacher:
        y = segmented(c, [c.l("Monitor", "ติดตาม"), c.l("Approve reports · 5", "อนุมัติรายงาน · 5"),
                          c.l("Set up", "ตั้งค่าชั้นเรียน")], 0, x, y, width)
    t = totals(rows)
    if teacher and t["back"]:
        c.box(x, y, width, 96 if phone else 68, ROSE, 10)
        c.icon(STATE["back"][4], x + 16, y + 22, RED)
        c.text(c.l(f"{t['back']} reports were sent back to you. Fix them and send again.",
                   f"มี {t['back']} รายงานถูกส่งกลับ แก้ไขแล้วส่งอีกครั้ง"),
               x + 44, y + 10 if phone else y + 20, 15, INK, True, width - 60 if phone else width - 320)
        if phone:
            c.text(c.l("Open sent back ›", "เปิดรายงานที่ส่งกลับ ›"), x + 44, y + 60, 15, RED, True)
        else:
            button(c, c.l("Open sent back", "เปิดรายงานที่ส่งกลับ"), x + width - 236, y + 12, 220, True, 44, True)
        y += (96 if phone else 68) + 16
    tiles = ([(c.l("To write", "ต้องเขียน"), t["none"] + t["draft"], "none"), (c.l("Sent back", "ส่งกลับให้แก้"), t["back"], "back"),
              (c.l("Waiting for admin", "รอผู้ดูแลตรวจ"), t["wait"], "wait"), (c.l("Approved", "อนุมัติแล้ว"), t["ok"], "ok")] if teacher else
             [(c.l("Not written", "ยังไม่เขียน"), t["none"] + t["draft"], "none"), (c.l("Waiting review", "รอตรวจ"), t["wait"], "wait"),
              (c.l("Sent back to teachers", "ส่งกลับให้ครูแก้"), t["back"], "back"), (c.l("Approved", "อนุมัติแล้ว"), t["ok"], "ok")])
    cols = 2 if phone else 4
    tw = (width - (cols - 1) * 12) / cols
    for i, (label, value, state) in enumerate(tiles):
        tile(c, label, str(value), x + (i % cols) * (tw + 12), y + (i // cols) * 100, tw, state)
    y += (200 if phone else 100) + 12
    month = c.l("October 2026 · today Sat 24", "ตุลาคม 2569 · วันนี้ ส. 24")
    c.text(month, x, y, 17, INK, True)
    if not teacher and not phone:
        fx = x + width - 520
        for label, val in [(c.l("Branch", "สาขา"), c.l("All", "ทั้งหมด")), (c.l("Teacher", "ครู"), c.l("All", "ทั้งหมด"))]:
            c.box(fx, y - 8, 160, 44, WHITE, 8, LINE)
            c.text(f"{label}: {val}", fx + 12, y + 2, 14, INK)
            c.icon("M0 0 L5 5 L10 0", fx + 136, y + 12, MUT, 1.6)
            fx += 172
        c.box(fx, y - 8, 176, 44, WHITE, 22, LINE)
        c.text(c.l("Needs action only", "เฉพาะที่ต้องทำ"), fx + 16, y + 2, 14, INK, True)
    y += 40
    y = legend(c, x, y, width) + 4
    if phone:
        for name, code, tch, br, states in rows[:3 if not teacher else 3]:
            h = 196
            if y + h > c.h - 104:
                c.text(c.l(f"Scroll for {len(rows) - rows.index((name, code, tch, br, states))} more classes",
                           f"เลื่อนดูอีก {len(rows) - rows.index((name, code, tch, br, states))} ชั้นเรียน"), x, y, 14, MUT)
                break
            c.box(x, y, width, h, WHITE, 10, LINE)
            c.text(name, x + 16, y + 12, 17, INK, True)
            c.text(f"{code} · " + c.l(f"Teacher {tch}", f"ครู {tch}"), x + 16, y + 40, 14, MUT)
            branch_chip(c, br, x + width - 110, y + 14)
            for i, s in enumerate(states):
                meeting(c, s, DATES[i], x + 16 + i * 64, y + 76)
            step, col = next_step(c, states, teacher)
            c.box(x + 16, y + 136, width - 32, 1, LINE)
            c.text(step + " ›", x + 16, y + 150, 15, col, True)
            y += h + 12
        footer(c)
        return c
    # PC and tablet: a table with a fixed header; meeting cells link to the reports.
    c.box(x, y, width, 44, "#E6ECE8", 8)
    colx = ([0, 300, 440, 590, 920] if pc else [0, 0, 0, 260, 590])
    heads = [(c.l("Class", "ชั้นเรียน"), 0), (c.l("Teacher", "ครู"), 1), (c.l("Branch", "สาขา"), 2),
             (c.l("Meetings in October", "การเรียนเดือนตุลาคม"), 3), (c.l("Next step", "ขั้นต่อไป"), 4)]
    for s, i in heads:
        if pc or i in (0, 3, 4):
            c.text(s, x + 16 + colx[i], y + 10, 14, MUT, True)
    y += 44
    rh = 84
    for name, code, tch, br, states in rows:
        if y + rh > c.h - 50:
            break
        c.box(x, y, width, rh, WHITE)
        c.box(x, y + rh - 1, width, 1, LINE)
        c.text(name, x + 16, y + 12, 16, INK, True)
        if pc:
            c.text(code, x + 16, y + 42, 14, MUT)
            c.text(c.l(f"Teacher {tch}", f"ครู {tch}"), x + 16 + colx[1], y + 28, 15, INK)
            branch_chip(c, br, x + 16 + colx[2], y + 29)
        else:
            c.text(f"{code} · " + c.l(f"Teacher {tch}", f"ครู {tch}"), x + 16, y + 42, 14, MUT)
        for i, s in enumerate(states):
            meeting(c, s, DATES[i], x + 16 + colx[3] + i * 62, y + 20)
        step, col = next_step(c, states, teacher)
        c.text(step, x + 16 + colx[4], y + 18, 15, col, True, width - colx[4] - 60)
        c.icon("M0 0 L6 6 L0 12", x + width - 28, y + 36, MUT, 1.6)
        y += rh
    if c.size == "tablet":
        y += 24
        c.text(c.l("Tap a date to open that meeting's report. Tap a row to open the class.",
                   "แตะวันที่เพื่อเปิดรายงานของครั้งนั้น แตะแถวเพื่อเปิดชั้นเรียน"), x, y, 15, MUT, width=width)
    footer(c)
    return c


def reason_height(c, w, text):
    per_line = max(1, int((w - 40) / (8 if c.lang == "en" else 7)))
    return 46 + -(-len(text) // per_line) * 26 + 12


def reason_box(c, x, y, w, who, when, text, colour=RED, bg=ROSE, label=None):
    """Quoted reason or reply with its author and time; returns the next y."""
    h = reason_height(c, w, text)
    c.box(x, y, w, h, bg, 8)
    c.box(x, y, 4, h, colour, 2)
    c.text(label or f"{who} · {when}", x + 18, y + 10, 14, colour, True, w - 30)
    c.text(text, x + 18, y + 38, 15, INK, False, w - 34)
    return y + h + 12


REASON1 = ("Attendance says 6 of 7, but the sign-in sheet shows 7. Please check Pupil 4.",
           "บันทึกว่ามาเรียน 6 จาก 7 คน แต่ใบลงชื่อมี 7 คน กรุณาตรวจนักเรียนคนที่ 4")
REASON2 = ("The lesson is missing. Add the lesson you taught.", "ยังไม่ได้ระบุบทเรียน กรุณาเพิ่มบทเรียนที่สอน")
REPLY = ("Pupil 4 came 20 minutes late. Now marked present.", "นักเรียนคนที่ 4 มาสาย 20 นาที แก้เป็นมาเรียนแล้ว")


def sent_back(size, lang):
    c = Canvas(f"b-teacher-sent-back-{size}-{lang}", size, lang)
    x, y, width = shell(c, "teacher", 2, c.l("Class logs", "รายงานการสอน"))
    pc, phone = c.size == "pc", c.size == "phone"
    y = segmented(c, [c.l("Sent back to you · 2", "ส่งกลับมาให้แก้ · 2"), c.l("Write reports · 3", "เขียนรายงาน · 3"),
                      c.l("My reports", "รายงานของฉัน")], 0, x, y, width)
    # PC and tablet: list beside the fix form. Phone: the list here, the form is the next screen (b2).
    listw = 440 if pc else 300 if c.size == "tablet" else width
    cards = [("Game Design B", c.l("Sat 17 Oct · 13:00", "ส. 17 ต.ค. · 13:00"), REASON1, not phone),
             ("Unity Games F", c.l("Sat 17 Oct · 15:00", "ส. 17 ต.ค. · 15:00"), REASON2, False)]
    cy = y
    for name, when, reason, selected in cards:
        top = cy
        with_button = not selected
        h = 78 + reason_height(c, listw - 32, c.l(*reason)) + 12 + (56 if with_button else 0)
        c.box(x, top, listw, h, WHITE, 10, BRAND if selected else LINE)
        if selected:
            c.box(x, top, 6, h, BRAND, 3)
        c.text(name, x + 16, cy + 14, 17, INK, True)
        c.text(when, x + 16, cy + 42, 14, MUT)
        c.box(x + listw - 132, cy + 16, 116, 28, ROSE, 6)
        c.icon(STATE["back"][4], x + listw - 124, cy + 24, RED, 1.6)
        c.text(c.l("Sent back", "ส่งกลับ"), x + listw - 104, cy + 17, 14, RED, True)
        cy = reason_box(c, x + 16, cy + 78, listw - 32, c.l("From Admin A", "จากผู้ดูแล A"),
                        c.l("23 Oct, 17:10", "23 ต.ค. 17:10"), c.l(*reason))
        if with_button:
            button(c, c.l("Fix the report", "แก้ไขรายงาน"), x + 16, cy, 180, False)
            cy += 56
        cy = top + h + 12
    if not phone:
        fx, fw = x + listw + 24, width - listw - 24
        c.box(fx, y, fw, c.h - y - 60, WHITE, 10, LINE)
        fix_form(c, fx + 20, y + 16, fw - 40)
    footer(c)
    return c


def fix_phone(lang):
    """Phone fix screen as a full-length scroll capture, so every field is visible in one image."""
    c = Canvas(f"b2-teacher-fix-phone-{lang}", "phone", lang, 1300)
    x, y, width = shell(c, "teacher", 2, c.l("Fix report", "แก้ไขรายงาน"))
    c.text(c.l("‹ Sent back to you", "‹ ส่งกลับมาให้แก้"), x, y, 15, BRAND, True)
    y = reason_box(c, x, y + 40, width, "", "", c.l(*REASON1), label=c.l("From Admin A · 23 Oct, 17:10", "จากผู้ดูแล A · 23 ต.ค. 17:10"))
    fix_form(c, x, y + 4, width, True)
    footer(c)
    return c


def fix_form(c, px, py, pw, phone=False):
    title = c.l("Fix and send again · Game Design B, 17 Oct", "แก้ไขแล้วส่งอีกครั้ง · Game Design B 17 ต.ค.")
    c.text(title, px, py, 18, INK, True, pw)
    py += 40 if len(title) * 9 < pw else 66
    c.text(c.l("Lesson", "บทเรียน"), px, py, 14, MUT, True)
    c.box(px, py + 26, min(pw, 360), 44, WHITE, 8, LINE)
    c.text(c.l("M2 L3 · Loops", "M2 L3 · ลูป"), px + 12, py + 35, 15)
    py += 86
    c.text(c.l("Present", "มาเรียน"), px, py, 14, MUT, True)
    c.box(px, py + 26, 96, 44, WHITE, 8, BRAND)
    c.text("7", px + 14, py + 35, 16, INK, True)
    c.text(c.l("of 7 · was 6", "จาก 7 · เดิม 6"), px + 110, py + 36, 15, MUT)
    py += 84
    pupils = [("Synthetic pupil 3", "นักเรียนจำลอง 3", False), ("Synthetic pupil 4", "นักเรียนจำลอง 4", True)]
    for en, th, changed in pupils:
        c.box(px, py, pw, 48, BLUEBG if changed else BG, 8)
        c.text(c.l(en, th), px + 12, py + 11, 15, INK)
        lab = c.l("Present", "มาเรียน")
        c.box(px + pw - 124, py + 8, 112, 32, SOFT, 16)
        c.icon(STATE["ok"][4], px + pw - 114, py + 18, BRAND, 1.6)
        c.text(lab, px + pw - 96, py + 11, 14, BRAND, True)
        if changed and not phone:
            c.text(c.l("changed", "แก้แล้ว"), px + pw - 210, py + 12, 14, BLUE, True)
        py += 56
    py += 8
    c.text(c.l("Reply to admin", "ตอบผู้ดูแล"), px, py, 15, INK, True)
    hint = c.l("Optional. Admin sees it next to their reason.", "ไม่บังคับ ผู้ดูแลจะเห็นข้อความนี้คู่กับเหตุผลที่ส่งกลับ")
    c.text(hint, px, py + 26, 14, MUT, width=pw)
    py += 58 if len(hint) * 7.5 < pw else 84
    c.box(px, py, pw, 84, WHITE, 8, BRAND)
    c.text(c.l(*REPLY), px + 12, py + 10, 15, INK, width=pw - 24)
    py += 100
    if phone:
        button(c, c.l("Send again", "ส่งอีกครั้ง"), px, py, pw, True)
        py += 56
        button(c, c.l("Save draft", "บันทึกร่าง"), px, py, pw)
        py += 4
    else:
        button(c, c.l("Send again", "ส่งอีกครั้ง"), px, py, 180, True)
        button(c, c.l("Save draft", "บันทึกร่าง"), px + 192, py, 160)
    c.text(c.l("Sending again keeps the admin's reason and your reply in the report history.",
               "ส่งอีกครั้งแล้ว เหตุผลของผู้ดูแลและคำตอบของคุณยังอยู่ในประวัติรายงาน"),
           px, py + 60, 14, MUT, width=pw)


def approve(size, lang):
    c = Canvas(f"c-admin-approve-{size}-{lang}", size, lang)
    x, y, width = shell(c, "admin", 1, c.l("Classes", "ชั้นเรียน"))
    pc, phone = c.size == "pc", c.size == "phone"
    y = segmented(c, [c.l("Monitor", "ติดตาม"), c.l("Approve reports · 5", "อนุมัติรายงาน · 5"),
                      c.l("Set up", "ตั้งค่าชั้นเรียน")], 1, x, y, width)
    c.text(c.l("Clean reports can be approved together. Sending back needs a reason.",
               "อนุมัติรายงานที่ไม่มีปัญหาพร้อมกันได้ การส่งกลับต้องระบุเหตุผล"), x, y, 15, MUT, width=width)
    y += 34 if not phone else 56
    listw = 560 if pc else width
    # Bulk bar: selection count and one primary action.
    c.box(x, y, listw, 60, WHITE, 10, LINE)
    c.box(x + 14, y + 18, 24, 24, BRAND, 4)
    c.icon(STATE["ok"][4], x + 20, y + 25, WHITE, 1.8)
    c.text(c.l("3 clean selected", "เลือกที่ไม่มีปัญหา 3"), x + 48, y + 17, 15, INK, True)
    button(c, c.l("Approve 3", "อนุมัติ 3 รายงาน"), x + listw - (150 if c.lang == "en" else 170) - 10, y + 8,
           150 if c.lang == "en" else 170, True)
    y += 72
    groups = [("Python Start A · SY-PY-01", c.l("Teacher A", "ครู A"),
               [("24 Oct · 10:00", "24 ต.ค. · 10:00", "7/7", None, True, False)]),
              ("Python Pro D · ON-PP-04", c.l("Teacher C", "ครู C"),
               [("10 Oct · 17:00", "10 ต.ค. · 17:00", "5/6", None, True, False),
                ("17 Oct · 17:00", "17 ต.ค. · 17:00", "6/6", None, True, False)]),
              ("Unity Games F · PK-UG-06", c.l("Teacher A", "ครู A"),
               [("24 Oct · 15:00", "24 ต.ค. · 15:00", "8/8", c.l("Check: no lesson", "ตรวจ: ไม่มีบทเรียน"), False, False)]),
              ("Game Design B · PK-GD-02", c.l("Teacher B", "ครู B"),
               [("17 Oct · 13:00", "17 ต.ค. · 13:00", "7/7", None, False, True)])]
    rows_drawn = 0
    for gname, tch, items in groups:
        if y + 44 > c.h - (110 if phone else 60):
            break
        c.text(gname, x, y + 4, 15, INK, True)
        c.text(tch, x + listw - len(tch) * 8 - 8, y + 4, 14, MUT)
        y += 36
        for en, th, present, flag, clean, resent in items:
            selected = resent
            h = 64
            if phone and resent:
                h = 64
            if y + h > c.h - (110 if phone else 60):
                break
            c.box(x, y, listw, h, SOFT if selected and pc else WHITE, 8, BRAND if selected else LINE)
            if clean:
                c.box(x + 14, y + 20, 24, 24, BRAND, 4)
                c.icon(STATE["ok"][4], x + 20, y + 27, WHITE, 1.8)
            else:
                c.box(x + 14, y + 20, 24, 24, WHITE, 4, LINE)
            c.text(c.l(en, th), x + 50, y + 8, 15, INK, True)
            c.text(c.l(f"{present} present", f"มา {present}"), x + 50, y + 34, 14, MUT)
            tag_x = x + (200 if c.lang == "en" else 190)
            if flag:
                c.box(tag_x, y + 32, len(flag) * 8 + 16, 26, AMBERBG, 6)
                c.text(flag, tag_x + 8, y + 33, 14, AMBER, True)
            elif resent:
                lab = c.l("Resent · round 2", "ส่งใหม่ · รอบที่ 2")
                c.box(tag_x, y + 32, len(lab) * 8 + 16, 26, BLUEBG, 6)
                c.text(lab, tag_x + 8, y + 33, 14, BLUE, True)
            else:
                c.text(c.l("Matches the schedule", "ตรงกับตาราง"), tag_x, y + 34, 14, BRAND)
            c.icon("M0 0 L6 6 L0 12", x + listw - 26, y + 26, MUT, 1.6)
            y += h + 8
            rows_drawn += 1
        y += 6
    # Detail of the resent report: PC beside the list; tablet and phone open it as the next screen (frame d).
    if not pc:
        footer(c)
        return c
    dx, dy, dw = x + listw + 24, 196, width - listw - 24
    dh = c.h - dy - 60
    c.box(dx, dy, dw, dh, WHITE, 10, LINE)
    detail(c, dx + 20, dy + 16, dw - 40)
    footer(c)
    return c


def detail(c, px, py, pw, phone=False):
    c.text(c.l("Game Design B · Sat 17 Oct, 13:00", "Game Design B · ส. 17 ต.ค. 13:00"), px, py, 18, INK, True, pw)
    py += 32 if not phone or c.lang == "en" else 58
    lab = c.l("Resent · round 2 · 24 Oct, 08:40", "ส่งใหม่ · รอบที่ 2 · 24 ต.ค. 08:40")
    c.text(lab, px, py, 14, BLUE, True)
    py += 34
    py = reason_box(c, px, py, pw, "", "", c.l(*REASON1), label=c.l("Your reason · 23 Oct, 17:10", "เหตุผลของคุณ · 23 ต.ค. 17:10"))
    py = reason_box(c, px, py, pw, "", "", c.l(*REPLY), BLUE, BLUEBG, c.l("Teacher B replied · 24 Oct, 08:40", "ครู B ตอบ · 24 ต.ค. 08:40"))
    c.text(c.l("What changed", "สิ่งที่แก้"), px, py, 15, INK, True)
    py += 30
    for en, th in [("Present: 6 → 7", "มาเรียน: 6 → 7"), ("Synthetic pupil 4: absent → present", "นักเรียนจำลอง 4: ขาด → มาเรียน")]:
        c.box(px, py + 9, 8, 8, BLUE, 4)
        c.text(c.l(en, th), px + 18, py, 15, INK)
        py += 28
    py += 6
    evidence = c.l("Evidence: matches the schedule and class list", "หลักฐาน: ตรงกับตารางและรายชื่อในชั้น")
    eh = 40 if len(evidence) * 8 < pw - 44 else 64
    c.box(px, py, pw, eh, SOFT, 8)
    c.icon(STATE["ok"][4], px + 12, py + 14, BRAND, 1.8)
    c.text(evidence, px + 34, py + 8, 14, BRAND, True, pw - 44)
    py += eh + 16
    if phone:
        button(c, c.l("Approve", "อนุมัติ"), px, py, pw, True)
        py += 56
        button(c, c.l("Send back again", "ส่งกลับอีกครั้ง"), px, py, pw)
        return py + 56
    button(c, c.l("Approve", "อนุมัติ"), px, py, 150, True)
    button(c, c.l("Send back", "ส่งกลับ"), px + 162, py, 150)
    py += 64
    # Send back is a disclosure: the reason is required, quick picks fill it.
    c.box(px, py, pw, 1, LINE)
    py += 14
    c.text(c.l("Why send back? (required)", "เหตุผลที่ส่งกลับ (จำเป็น)"), px, py, 15, INK, True)
    py += 32
    cx = px
    for en, th in [("Attendance doesn't match", "จำนวนคนไม่ตรง"), ("Lesson missing", "ไม่มีบทเรียน"),
                   ("Comment needed", "ต้องมีความเห็น"), ("Other", "อื่น ๆ")]:
        s = c.l(en, th)
        w = 32 + len(s) * (8 if c.lang == "en" else 7.4)
        if cx + w > px + pw:
            cx, py = px, py + 52
        c.box(cx, py, w, 44, WHITE, 22, LINE)
        c.text(s, cx + 16, py + 10, 14, INK)
        cx += w + 8
    return py + 56


def resent_detail(size, lang):
    c = Canvas(f"d-admin-resent-detail-{size}-{lang}", size, lang)
    x, y, width = shell(c, "admin", 1, c.l("Report", "รายงาน"))
    c.text(c.l("‹ Approve reports", "‹ อนุมัติรายงาน"), x, y, 15, BRAND, True)
    y += 40
    detail(c, x, y, width, size == "phone")
    footer(c)
    return c


def frames(lang):
    out = []
    for size in SIZES:
        out += [monitor(size, lang, "admin"), monitor(size, lang, "teacher"), sent_back(size, lang), approve(size, lang)]
    out += [fix_phone(lang), resent_detail("tablet", lang), resent_detail("phone", lang)]
    return out


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True, type=pathlib.Path)
    parser.add_argument("--cli", default="C:/Program Files/FigCraft/figcraft-cli.exe")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    records = []
    for lang in ["en", "th"]:
        for c in frames(lang):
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
    (args.out / "native-manifest.json").write_text(json.dumps(records, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

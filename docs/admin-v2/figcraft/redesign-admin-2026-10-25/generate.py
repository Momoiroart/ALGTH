"""Admin redesign M0/M1 sketch: the Classes list and the Class page in the Today/Calendar grammar.

python generate.py --out <dir>   renders every frame with a manifest (FigCraft CLI).
Invented classes, teachers and pupils only. No browser, network, database or school records.
Reuses the drawing helpers of the class-monitoring sketch (same palette and type floor).
"""
import argparse
import hashlib
import importlib.util
import json
import pathlib
import subprocess

_spec = importlib.util.spec_from_file_location(
    "base", pathlib.Path(__file__).resolve().parent.parent / "class-monitoring-2026-10-24" / "generate.py")
base = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(base)
Canvas, button, branch_chip, footer = base.Canvas, base.button, base.branch_chip, base.footer
INK, MUT, BRAND, SOFT, LINE, WHITE, BG = base.INK, base.MUT, base.BRAND, base.SOFT, base.LINE, base.WHITE, base.BG
RED, ROSE, AMBER, AMBERBG, BLUE, BLUEBG = base.RED, base.ROSE, base.AMBER, base.AMBERBG, base.BLUE, base.BLUEBG
SIZES = base.SIZES
HEAD = "#E6ECE8"
CHEV = "M0 0 L6 6 L0 12"

# Synthetic classes: code, name, branch, teacher, weekly, pupils, course, status.
CLASSES = [
    ("SY-PY-07", "Python Start G", "sy", "C", ("Sat 10:00", "ส. 10:00"), 6, "Python Start", "review"),
    ("PK-GD-02", "Game Design B", "pk", "B", ("Sat 13:00", "ส. 13:00"), 8, "Game Design", "active"),
    ("EK-VC-03", "Visual Coding C", "ek", "A", ("Sun 09:30", "อา. 09:30"), 7, "Visual Coding", "active"),
    ("ON-PP-04", "Python Pro D", "on", "C", ("Wed 18:00", "พ. 18:00"), 5, "Python Pro", "active"),
    ("SY-WS-05", "Web Sites E", "sy", None, ("Sun 13:00", "อา. 13:00"), 0, None, "active"),
    ("PK-UG-06", "Unity Games F", "pk", "A", ("Sat 15:00", "ส. 15:00"), 9, "Unity Games", "paused"),
    ("EK-PY-08", "Python Start H", "ek", "B", ("Sun 15:00", "อา. 15:00"), 8, "Python Start", "active"),
]
STATUS = {"review": (("Needs review", "รอตรวจ"), AMBERBG, AMBER), "active": (("Active", "เปิดสอน"), SOFT, BRAND),
          "paused": (("Paused", "พักไว้"), BG, MUT), "archived": (("Archived", "เก็บแล้ว"), BG, MUT)}


def tw(c, s, size=15):
    """Rough text width for layout; Thai glyphs run narrower than this at the same size."""
    return len(s) * size * (0.56 if c.lang == "en" else 0.5)


def shell(c, title, active="classes"):
    """The admin-v2 frame: top bar, 192px side nav on PC, grid nav on tablet, bottom tabs on phone."""
    nav = [("today", "Today", "วันนี้"), ("schedule", "Schedule", "ตารางเวลา"), ("classes", "Classes", "ชั้นเรียน"),
           ("families", "Families", "ครอบครัว"), ("queue", "Queue", "คิวงาน"), ("more", "More tools", "เครื่องมือเพิ่มเติม")]
    c.box(0, 0, c.w, 56, WHITE)
    c.box(0, 56, c.w, 1, LINE)
    c.text("Algorithmics", 20 if c.size == "phone" else 28, 14, 19, BRAND, True)
    if c.size == "pc":
        c.box(0, 57, 224, c.h - 57, WHITE)
        c.box(224, 57, 1, c.h - 57, LINE)
        for i, (key, en, th) in enumerate(nav):
            y = 80 + i * 52
            if key == active:
                c.box(16, y, 192, 44, SOFT, 8)
            c.text(c.l(en, th), 32, y + 10, 15, BRAND if key == active else INK, key == active)
        c.text(title, 256, 80, 28, INK, True)
        return 256, 128, c.w - 256 - 32
    if c.size == "tablet":
        x = 24
        for key, en, th in nav:
            s = c.l(en, th)
            w = tw(c, s) + 28
            if key == active:
                c.box(x, 68, w, 44, SOFT, 8)
            c.text(s, x + 14, 78, 15, BRAND if key == active else INK, key == active)
            x += w + 6
        c.box(0, 124, c.w, 1, LINE)
        c.text(title, 24, 144, 26, INK, True)
        return 24, 190, c.w - 48
    tabs = [("today", "Today", "วันนี้"), ("schedule", "Schedule", "ตาราง"), ("classes", "Classes", "ชั้นเรียน"), ("more", "More", "เพิ่มเติม")]
    c.box(0, c.h - 68, c.w, 68, WHITE)
    c.box(0, c.h - 68, c.w, 1, LINE)
    for i, (key, en, th) in enumerate(tabs):
        x = i * (c.w / 4)
        if key == active:
            c.box(x + 6, c.h - 60, c.w / 4 - 12, 52, SOFT, 8)
        c.text(c.l(en, th), x + 14, c.h - 48, 14, BRAND if key == active else INK, key == active)
    c.text(title, 16, 72, 24, INK, True)
    return 16, 114, c.w - 32


def status_badge(c, key, x, y):
    (en, th), bg, fg = STATUS[key]
    s = c.l(en, th)
    w = tw(c, s, 14) + 20
    c.box(x, y, w, 26, bg, 13, LINE if bg == BG else None)
    c.text(s, x + 10, y + 1, 14, fg, True)
    return w


def segments(c, items, active, x, y, width):
    """aria-pressed filter buttons with counts; wraps to a second row instead of shrinking labels."""
    cx, cy = x, y
    for i, s in enumerate(items):
        w = tw(c, s) + 32
        if cx + w > x + width:
            cx, cy = x, cy + 52
        c.box(cx, cy, w, 44, BRAND if i == active else WHITE, 8, None if i == active else LINE)
        c.text(s, cx + 16, cy + 10, 15, WHITE if i == active else INK, True)
        cx += w + 8
    return cy + 56


def band(c, x, y, width, issues):
    """The Today attention band: soft risk ground, 6px bar, 'N need you', at most 4 cards with one action each."""
    phone = c.size == "phone"
    cols = 1 if phone else 2 if c.size == "tablet" else 4
    shown = issues[:2] if phone else issues[:4]
    cw = (width - 32 - (cols - 1) * 12) / cols
    ch = 132
    rows = -(-len(shown) // cols)
    h = 60 + rows * (ch + 12) + (40 if phone else 0)
    c.box(x, y, width, h, ROSE, 12)
    c.box(x, y, 6, h, RED, 3)
    c.text(c.l(f"{len(issues)} need you · oldest first", f"{len(issues)} รายการรอคุณ · เก่าสุดก่อน"), x + 20, y + 14, 17, INK, True)
    for i, (kind, title, sub, action) in enumerate(shown):
        cx, cy = x + 16 + (i % cols) * (cw + 12), y + 52 + (i // cols) * (ch + 12)
        c.box(cx, cy, cw, ch, WHITE, 10, LINE)
        c.text(kind, cx + 14, cy + 10, 14, RED, True, cw - 28)
        c.text(title, cx + 14, cy + 34, 15, INK, True, cw - 28)
        c.text(sub, cx + 14, cy + 58, 14, MUT, False, cw - 28)
        c.box(cx + 14, cy + ch - 44 - 10 + 2, min(cw - 28, tw(c, action) + 28), 40, BRAND, 8)
        c.text(action, cx + 28, cy + ch - 44, 15, WHITE, True)
    if phone:
        c.text(c.l(f"Show {len(issues) - 2} more ›", f"ดูอีก {len(issues) - 2} รายการ ›"), x + 20, y + h - 36, 15, BRAND, True)
    return y + h + 20


def class_issues(c):
    return [
        (c.l("Waiting your review", "รอคุณตรวจ"), "SY-PY-07 · Python Start G", c.l("Booked by Teacher C · 2 days", "ครู C จอง · 2 วันก่อน"), c.l("Review", "ตรวจ")),
        (c.l("No teacher", "ยังไม่มีครู"), "SY-WS-05 · Web Sites E", c.l("Starts Sun 1 Nov", "เริ่ม อา. 1 พ.ย."), c.l("Assign teacher", "เลือกครู")),
        (c.l("No pupils yet", "ยังไม่มีนักเรียน"), "SY-WS-05 · Web Sites E", c.l("0 of 8 seats", "0 จาก 8 ที่"), c.l("Add pupils", "เพิ่มนักเรียน")),
        (c.l("No course", "ยังไม่มีคอร์ส"), "SY-WS-05 · Web Sites E", c.l("Pay and lessons need one", "ค่าสอนและบทเรียนต้องใช้"), c.l("Pick course", "เลือกคอร์ส")),
        (c.l("No course", "ยังไม่มีคอร์ส"), "ON-PP-09 · Python Pro J", "", c.l("Pick course", "เลือกคอร์ส")),
    ]


def classes(size, lang):
    c = Canvas(f"a-classes-{size}-{lang}", size, lang, 1100 if size == "pc" else 1500 if size == "tablet" else 1700)
    x, y, width = shell(c, c.l("Classes", "ชั้นเรียน"))
    pc, phone = size == "pc", size == "phone"
    # One context line and one primary action, like Today's head.
    c.text(c.l("48 classes · all branches · 5 need you", "48 ชั้นเรียน · ทุกสาขา · 5 รายการรอคุณ"), x, y - 6 if not phone else y + 2, 15, MUT)
    if phone:
        button(c, c.l("+ New class", "+ สร้างชั้นเรียน"), x, y + 36, width, True)
        y += 96
    else:
        bw = tw(c, c.l("+ New class", "+ สร้างชั้นเรียน")) + 32
        button(c, c.l("+ New class", "+ สร้างชั้นเรียน"), x + width - bw, y - 54, bw, True)
        y += 32
    y = band(c, x, y, width, class_issues(c))
    # Toolbar: status segments, branch chips, search and a 'More filters' disclosure.
    y = segments(c, [c.l("All 48", "ทั้งหมด 48"), c.l("Needs review 1", "รอตรวจ 1"), c.l("Active 38", "เปิดสอน 38"),
                     c.l("Paused 4", "พักไว้ 4"), c.l("Archived 5", "เก็บแล้ว 5")], 0, x, y, width)
    cx, cy = x, y
    for key in ["sy", "pk", "ek", "on"]:
        w = base.BRANCH[key]
        s = c.l(w[0], w[1]) + " 12"
        bw = tw(c, s, 14) + 40
        if cx + bw > x + width:
            cx, cy = x, cy + 52
        c.box(cx, cy, bw, 44, WHITE, 22, LINE)
        c.box(cx + 12, cy + 15, 14, 14, w[2], 7)
        c.text(s, cx + 32, cy + 10, 14, INK, True)
        cx += bw + 8
    if pc:
        sx = x + width - 520
        c.box(sx, cy, 360, 44, WHITE, 8, LINE)
        c.text(c.l("Search code, class, teacher or pupil", "ค้นหารหัส ชั้นเรียน ครู หรือนักเรียน"), sx + 16, cy + 10, 15, MUT)
        c.box(sx + 372, cy, 148, 44, WHITE, 8, LINE)
        c.text(c.l("More filters", "ตัวกรองเพิ่ม"), sx + 388, cy + 10, 15, INK, True)
        y = cy + 60
    else:
        cy += 52
        c.box(x, cy, width - 140, 44, WHITE, 8, LINE)
        c.text(c.l("Search", "ค้นหา"), x + 16, cy + 10, 15, MUT)
        c.box(x + width - 128, cy, 128, 44, WHITE, 8, LINE)
        c.text(c.l("Filters", "ตัวกรอง"), x + width - 112, cy + 10, 15, INK, True)
        y = cy + 60
    c.text(c.l("48 shown · sorted: needs action, then start date", "แสดง 48 · เรียง: ต้องทำก่อน แล้วตามวันเริ่ม"), x, y, 14, MUT)
    y += 34
    if phone:
        for code, name, br, tch, weekly, pupils, course, st in CLASSES[:5]:
            h = 132
            if y + h > c.h - 120:
                break
            c.box(x, y, width, h, WHITE, 12, AMBER if st == "review" else LINE)
            c.text(code, x + 16, y + 12, 16, INK, True)
            status_badge(c, st, x + width - tw(c, c.l(*STATUS[st][0]), 14) - 36, y + 12)
            c.text(name, x + 16, y + 38, 15, INK)
            branch_chip(c, br, x + 16, y + 70)
            who = c.l(f"Teacher {tch}", f"ครู {tch}") if tch else c.l("No teacher", "ยังไม่มีครู")
            c.text(f"{c.l(*weekly)} · {who} · " + c.l(f"{pupils} pupils", f"{pupils} คน"), x + 16, y + 100, 14, RED if not tch else MUT)
            c.icon(CHEV, x + width - 24, y + 60, MUT, 1.6)
            y += h + 10
        footer(c)
        return c
    # PC and tablet: the class table; the whole row opens the class page.
    cols = [0, 330, 560, 680, 900] if pc else [0, 300, 470, 0, 0]
    heads = [c.l("Class", "ชั้นเรียน"), c.l("Teacher · weekly", "ครู · เวลาเรียน"), c.l("Pupils", "นักเรียน"),
             c.l("Course", "คอร์ส"), c.l("Status", "สถานะ")]
    c.box(x, y, width, 44, HEAD, 8)
    for i, s in enumerate(heads):
        if pc or i < 3:
            c.text(s, x + 16 + cols[i], y + 10, 14, MUT, True)
    if not pc:
        c.text(heads[4], x + width - 140, y + 10, 14, MUT, True)
    y += 44
    for code, name, br, tch, weekly, pupils, course, st in CLASSES:
        rh = 76
        if y + rh > c.h - 60:
            break
        c.box(x, y, width, rh, "#FFF8EA" if st == "review" else WHITE)
        c.box(x, y + rh - 1, width, 1, LINE)
        c.text(f"{code} · {name}", x + 16, y + 10, 15, INK, True, cols[1] - 24 if pc else 280)
        branch_chip(c, br, x + 16, y + 42)
        who = c.l(f"Teacher {tch}", f"ครู {tch}") if tch else c.l("No teacher", "ยังไม่มีครู")
        c.text(who, x + 16 + cols[1], y + 12, 15, INK if tch else RED, not tch)
        c.text(c.l(*weekly), x + 16 + cols[1], y + 40, 14, MUT)
        c.text(str(pupils), x + 16 + cols[2], y + 24, 16, INK if pupils else RED, True)
        if pc:
            c.text(course or c.l("No course", "ยังไม่มีคอร์ส"), x + 16 + cols[3], y + 24, 15, INK if course else RED, not course)
            status_badge(c, st, x + 16 + cols[4], y + 25)
        else:
            status_badge(c, st, x + width - 140, y + 25)
        c.icon(CHEV, x + width - 26, y + 32, MUT, 1.6)
        y += rh
    y += 28
    # Staff accounts, families and the register become jump tiles instead of blocks under the list.
    c.text(c.l("Also in Classes", "ในชั้นเรียนยังมี"), x, y, 17, INK, True)
    y += 36
    tiles = [(c.l("Class register", "ทะเบียนชั้นเรียน"), c.l("Every class, past and present", "ทุกชั้นเรียน ทั้งเก่าและปัจจุบัน")),
             (c.l("Staff accounts", "บัญชีครูและผู้ดูแล"), c.l("2 cards waiting", "รอการ์ด 2 ใบ")),
             (c.l("Families", "ครอบครัว"), c.l("Parent cards and family records", "การ์ดผู้ปกครองและประวัติครอบครัว"))]
    n = 3 if pc else 1
    w = (width - (n - 1) * 12) / n
    for i, (t, s) in enumerate(tiles):
        tx, ty = x + (i % n) * (w + 12), y + (i // n) * 84
        if ty + 72 > c.h - 50:
            break
        c.box(tx, ty, w, 72, WHITE, 12, LINE)
        c.text(t, tx + 16, ty + 10, 16, BRAND, True)
        c.text(s, tx + 16, ty + 40, 14, MUT)
        c.icon(CHEV, tx + w - 26, ty + 30, MUT, 1.6)
    footer(c)
    return c


def class_head(c, x, y, width, tab):
    """Crumb, name, facts line, then the sticky section tabs that replace the numbered jump buttons."""
    phone = c.size == "phone"
    c.text(c.l("‹ Classes", "‹ ชั้นเรียน"), x, y - 4, 15, BRAND, True)
    y += 30
    c.text("SY-PY-07 · Python Start G", x, y, 22, INK, True, width - (0 if phone else 160))
    if phone:
        y += 40
        status_badge(c, "review", x, y)
        y += 36
    else:
        status_badge(c, "review", x + width - 130, y + 4)
        y += 42
    bw = branch_chip(c, "sy", x, y + 2)
    facts = c.l("Sat 10:00–11:30 · Teacher C · 6 pupils · Python Start", "ส. 10:00–11:30 · ครู C · 6 คน · Python Start")
    if phone:
        c.text(facts, x, y + 36, 14, MUT, False, width)
        y += 90
    else:
        c.text(facts, x + bw + 12, y + 2, 15, MUT)
        y += 44
    items = [c.l("Overview", "ภาพรวม"), c.l("People 6", "ผู้คน 6"), c.l("Lessons 12", "บทเรียน 12"), c.l("Meetings", "การเรียน")]
    c.box(x, y + 49, width, 1, LINE)
    cx = x
    for i, s in enumerate(items):
        w = tw(c, s) + (24 if phone else 32)
        if i == tab:
            c.box(cx, y + 46, w, 4, BRAND, 2)
        c.text(s, cx + (12 if phone else 16), y + 12, 15, BRAND if i == tab else INK, i == tab)
        cx += w + (2 if phone else 8)
    return y + 66


def panel(c, x, y, w, h, title, action=None):
    c.box(x, y, w, h, WHITE, 12, LINE)
    c.text(title, x + 16, y + 14, 18, INK, True)
    if action:
        c.text(action, x + w - 16 - tw(c, action), y + 16, 15, BRAND, True)
    return y + 52


def review_band(c, x, y, width):
    phone = c.size == "phone"
    h = 168 if phone else 92
    c.box(x, y, width, h, AMBERBG, 12)
    c.box(x, y, 6, h, AMBER, 3)
    c.text(c.l("Waiting your review", "รอคุณตรวจ"), x + 20, y + 12, 16, INK, True)
    c.text(c.l("Teacher C booked this class 2 days ago. Confirm it or decline with a reason.",
               "ครู C จองชั้นเรียนนี้เมื่อ 2 วันก่อน ยืนยันหรือปฏิเสธพร้อมเหตุผล"), x + 20, y + 40, 14, MUT, False,
           width - 40 if phone else width - 360)
    if phone:
        button(c, c.l("Confirm", "ยืนยัน"), x + 20, y + 108, (width - 52) / 2, True)
        button(c, c.l("Decline…", "ปฏิเสธ…"), x + 32 + (width - 52) / 2, y + 108, (width - 52) / 2)
    else:
        button(c, c.l("Confirm", "ยืนยัน"), x + width - 316, y + 24, 140, True)
        button(c, c.l("Decline…", "ปฏิเสธ…"), x + width - 164, y + 24, 140)
    return y + h + 20


MEETINGS = [("Sat 31 Oct", "ส. 31 ต.ค.", ("Upcoming", "ยังไม่ถึงวัน"), MUT), ("Sat 24 Oct", "ส. 24 ต.ค.", ("Waiting review", "รอตรวจ"), AMBER),
            ("Sat 17 Oct", "ส. 17 ต.ค.", ("Approved", "อนุมัติแล้ว"), BRAND), ("Sat 10 Oct", "ส. 10 ต.ค.", ("Approved", "อนุมัติแล้ว"), BRAND)]


def class_overview(size, lang):
    c = Canvas(f"b-class-overview-{size}-{lang}", size, lang, 1100 if size == "pc" else 1560 if size == "tablet" else 1800)
    x, y, width = shell(c, "")
    phone, pc = size == "phone", size == "pc"
    y = class_head(c, x, y - 44 if not phone else y - 40, width, 0)
    y = review_band(c, x, y, width)
    cols = 2 if pc else 1
    w = (width - 16) / 2 if pc else width
    # Panel 1: class details (room, round, colour) with Edit; panel 2: course; panel 3: next meetings; panel 4: links.
    py = panel(c, x, y, w, 236, c.l("Class details", "รายละเอียดชั้นเรียน"), c.l("Edit", "แก้ไข"))
    for i, (k, v) in enumerate([(c.l("Code", "รหัส"), "SY-PY-07"), (c.l("Room", "ห้อง"), c.l("Room 2", "ห้อง 2")),
                                (c.l("Round", "รอบ"), c.l("Round 1 · 1 Oct – 20 Dec", "รอบ 1 · 1 ต.ค. – 20 ธ.ค.")),
                                (c.l("Platform", "แพลตฟอร์ม"), "Algorithmics")]):
        c.text(k, x + 16, py + i * 40, 14, MUT)
        c.text(v, x + (130 if c.lang == "en" else 110), py + i * 40, 15, INK, True, w - 150)
    y2 = y if pc else y + 252
    x2 = x + w + 16 if pc else x
    py = panel(c, x2, y2, w, 236, c.l("Course", "คอร์ส"))
    c.text("Python Start", x2 + 16, py, 17, INK, True)
    c.text(c.l("Regular · 12 lessons · pay rate set", "ปกติ · 12 บทเรียน · ตั้งค่าสอนแล้ว"), x2 + 16, py + 30, 14, MUT, False, w - 32)
    c.box(x2 + 16, py + 76, w - 32 - 140, 44, WHITE, 8, LINE)
    c.text("Python Start", x2 + 32, py + 86, 15, INK)
    button(c, c.l("Change", "เปลี่ยน"), x2 + w - 16 - 128, py + 76, 128)
    y = (y + 252) if pc else (y2 + 252)
    py = panel(c, x, y, w, 260, c.l("Meetings · round 1", "การเรียน · รอบ 1"), c.l("All 12", "ทั้ง 12"))
    for i, (en, th, (sen, sth), col) in enumerate(MEETINGS):
        ry = py + i * 48
        c.box(x + 16, ry + 44, w - 32, 1, LINE)
        c.text(c.l(en, th) + " · 10:00", x + 16, ry + 10, 15, INK)
        lab = c.l(sen, sth)
        c.text(lab, x + w - 16 - tw(c, lab, 14) - 8, ry + 10, 14, col, True)
    if pc:
        x2, y2 = x + w + 16, y
    else:
        x2, y2 = x, y + 276
    py = panel(c, x2, y2, w, 260, c.l("Go to", "ไปที่"))
    for i, (en, th) in enumerate([("Class logs for this class", "รายงานการสอนของชั้นนี้"), ("This class on the schedule", "ชั้นนี้ในตารางเวลา"),
                                  ("Book a chosen date", "จองวันที่เลือก"), ("Class register record", "ประวัติในทะเบียน")]):
        ry = py + i * 48
        c.box(x2 + 16, ry + 44, w - 32, 1, LINE)
        c.text(c.l(en, th), x2 + 16, ry + 10, 15, BRAND, True)
        c.icon(CHEV, x2 + w - 30, ry + 14, MUT, 1.6)
    footer(c)
    return c


PUPILS = [("Pupil 1", "ok", 7), ("Pupil 2", "ok", 7), ("Pupil 3", "card", 5), ("Pupil 4", "frozen", 6), ("Pupil 5", "none", 0), ("Pupil 6", "ok", 4)]
LOGIN = {"ok": (("Signed in", "เข้าใช้แล้ว"), BRAND), "card": (("Card not used yet", "ยังไม่ใช้การ์ด"), AMBER),
         "frozen": (("Paused", "พักบัญชี"), MUT), "none": (("No login", "ไม่มีบัญชี"), MUT)}


def class_people(size, lang):
    c = Canvas(f"c-class-people-{size}-{lang}", size, lang, 1000 if size == "pc" else 1300)
    x, y, width = shell(c, "")
    phone = size == "phone"
    y = class_head(c, x, y - 44 if not phone else y - 40, width, 1)
    # One 'Add pupils' action opens a panel with a 3-way choice; the three separate forms are gone from view.
    c.text(c.l("6 pupils · 1 card not used yet", "6 คน · การ์ดยังไม่ถูกใช้ 1 ใบ"), x, y + 10, 15, MUT)
    if phone:
        button(c, c.l("+ Add pupils", "+ เพิ่มนักเรียน"), x, y + 44, width, True)
        y += 104
    else:
        bw = tw(c, c.l("+ Add pupils", "+ เพิ่มนักเรียน")) + 32
        button(c, c.l("+ Add pupils", "+ เพิ่มนักเรียน"), x + width - bw, y, bw, True)
        y += 60
        c.box(x, y, width, 112, SOFT, 12)
        c.text(c.l("Add pupils", "เพิ่มนักเรียน"), x + 16, y + 12, 16, INK, True)
        segments(c, [c.l("Existing student", "นักเรียนที่มีบัญชี"), c.l("Without login", "ไม่มีบัญชีเข้าใช้"),
                     c.l("New accounts", "สร้างบัญชีใหม่")], 0, x + 16, y + 50, width - 32)
        y += 132
    if phone:
        for name, login, done in PUPILS:
            h = 112
            if y + h > c.h - 110:
                break
            (en, th), col = LOGIN[login]
            c.box(x, y, width, h, WHITE, 12, LINE)
            c.text(name, x + 16, y + 12, 16, INK, True)
            c.text(c.l(en, th), x + 16, y + 40, 14, col, True)
            c.box(x + 16, y + 76, width - 140, 10, HEAD, 5)
            c.box(x + 16, y + 76, (width - 140) * done / 12, 10, BRAND, 5)
            c.text(c.l(f"{done} of 12", f"{done} จาก 12"), x + width - 112, y + 68, 14, MUT)
            c.text(c.l("Manage ›", "จัดการ ›"), x + width - 92, y + 12, 14, BRAND, True)
            y += h + 10
        footer(c)
        return c
    # Roster: lesson progress is one meter (the per-lesson grid opens per pupil), so the table width is fixed.
    cols = [0, 240, 470, 0]
    c.box(x, y, width, 44, HEAD, 8)
    for i, s in enumerate([c.l("Pupil", "นักเรียน"), c.l("Account", "บัญชี"), c.l("Lessons done", "บทเรียนที่เรียนแล้ว")]):
        c.text(s, x + 16 + cols[i], y + 10, 14, MUT, True)
    y += 44
    for name, login, done in PUPILS:
        rh = 64
        (en, th), col = LOGIN[login]
        c.box(x, y, width, rh, WHITE)
        c.box(x, y + rh - 1, width, 1, LINE)
        c.text(name, x + 16, y + 20, 15, INK, True)
        c.text(c.l(en, th), x + 16 + cols[1], y + 20, 14, col, True, 220)
        mw = width - cols[2] - 300
        c.box(x + 16 + cols[2], y + 27, mw, 10, HEAD, 5)
        c.box(x + 16 + cols[2], y + 27, mw * done / 12, 10, BRAND, 5)
        c.text(c.l(f"{done} of 12", f"{done} จาก 12"), x + 28 + cols[2] + mw, y + 20, 14, MUT)
        c.box(x + width - 132, y + 10, 116, 44, WHITE, 8, LINE)
        c.text(c.l("Manage ▾", "จัดการ ▾"), x + width - 116, y + 20, 14, INK, True)
        y += rh
    y += 20
    c.text(c.l("Manage opens: reset password · invite parent · pause account · remove from class",
               "จัดการ: ตั้งรหัสใหม่ · เชิญผู้ปกครอง · พักบัญชี · นำออกจากชั้น"), x, y, 14, MUT, False, width)
    footer(c)
    return c


def frames(lang):
    out = [classes(s, lang) for s in SIZES]
    out += [class_overview(s, lang) for s in SIZES]
    out += [class_people(s, lang) for s in ("pc", "phone")]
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

"""Native F4 concepts; synthetic design fixtures only, no network or application writes."""
import argparse
import hashlib
import json
import pathlib
import re
import subprocess

HERE = pathlib.Path(__file__).resolve().parent
COL = dict(bg="#F3F6F4", ink="#193C37", muted="#526B65", border="#CCDAD3",
           brand="#195B4E", selected="#DDECE5", warning="#80520B", error="#A52D3F")
STATES = {
    "updated": ("Updated", "อัปเดตแล้ว", "#DDECE5", COL["brand"]),
    "updating": ("Updating", "กำลังอัปเดต", "#E5EFF8", "#24567C"),
    "stale": ("May be out of date", "ข้อมูลอาจไม่ล่าสุด", "#FFF0CD", COL["warning"]),
    "never-loaded": ("Not loaded yet", "ยังไม่เคยโหลด", "#E9EDEB", COL["muted"]),
    "error": ("Could not update", "อัปเดตไม่สำเร็จ", "#FAE5E8", COL["error"]),
}


class Canvas:
    def __init__(self, name, width, height, lang):
        self.name, self.w, self.h, self.lang = name, width, height, lang
        self.cmd = [{"command": "frame.create", "params": {
            "name": name, "width": width, "height": height,
            "props": {"fill": COL["bg"], "clip": True}}}]

    def l(self, en, th):
        return th if self.lang == "th" else en

    def box(self, x, y, w, h, fill="#FFFFFF", radius=0):
        self.cmd.append({"command": "node.create", "params": {
            "type": "rectangle", "x": x, "y": y, "width": w, "height": h, "parent": 2,
            "props": {"fill": fill, "cornerRadius": radius}}})

    def text(self, value, x, y, size=16, color=None, bold=False, width=None):
        p = {"text": value, "x": x, "y": y, "parent": 2, "props": {
            "fontFamily": "Leelawadee UI" if re.search("[\u0e00-\u0e7f]", value) else "Inter",
            "fontSize": size, "fontStyle": "Bold" if bold else "Regular",
            "fill": color or COL["ink"], "lineHeight": "160%"}}
        if width:
            p["width"] = width
        self.cmd.append({"command": "text.create", "params": p})

    def badge(self, state, x, y, wide=False):
        en, th, bg, fg = STATES[state]
        self.box(x, y, 244 if wide else 218, 40, bg, 8)
        self.text(self.l(en, th), x + 12, y + 6, 16, fg, True)

    def stamp(self, state, x, y, width=500):
        value = self.l("Last good: 20 Oct, 16:40 ICT", "ข้อมูลล่าสุด: 20 ต.ค. 16:40 ICT")
        if state == "never-loaded":
            value = self.l("Last good: none yet", "ข้อมูลล่าสุด: ยังไม่มี")
        self.text(value, x, y, 14, COL["muted"], width=width)

    def status_copy(self, state):
        return {
            "updated": self.l("Checks every minute while connected.", "ตรวจข้อมูลทุกนาทีเมื่อเชื่อมต่อ"),
            "updating": self.l("Checking for changes. Saved rows stay visible.", "กำลังตรวจการเปลี่ยนแปลง ยังดูข้อมูลเดิมได้"),
            "stale": self.l("No recent update. Check the old sheet before acting.", "ยังไม่มีข้อมูลใหม่ ตรวจชีตเดิมก่อนใช้งาน"),
            "never-loaded": self.l("Waiting for the first complete copy. No rows to show.", "รอข้อมูลชุดแรกที่ครบถ้วน ยังไม่มีรายการให้แสดง"),
            "error": self.l("Connection failed. Showing the last good copy.", "เชื่อมต่อไม่สำเร็จ กำลังแสดงข้อมูลชุดล่าสุดที่โหลดได้"),
        }[state]

    def footer(self, text=None):
        self.text(text or self.l("Static concept · synthetic data · read-only",
                                "แนวคิดภาพนิ่ง · ข้อมูลจำลอง · อ่านอย่างเดียว"),
                  20 if self.w == 390 else 32, self.h - 39, 14, COL["muted"])


def primary(concept, size, lang):
    w, h = size
    phone = w == 390
    c = Canvas(f"{concept}-{w}x{h}-{lang}", w, h, lang)
    pad = 20 if phone else 32
    c.text(c.l("From the old sheet", "จากชีตเดิม"), pad, 24, 25 if phone else 30, bold=True)
    c.text(c.l("Admins only · allowed fields", "เฉพาะผู้ดูแล · ข้อมูลที่อนุญาต"),
           pad, 70, 14, COL["muted"])
    # A integrates freshness directly above the record list. B gives source status
    # a separate column and turns each selected record into a readable document.
    state = "updated" if concept == "a" else "stale"
    if phone:
        c.text(c.l("Demo state · live sync is OFF", "สถานะจำลอง · ซิงก์จริงปิดอยู่"),
               20, 239, 14, COL["muted"])
        c.badge(state, 20, 112)
        c.stamp(state, 20, 162, 350)
        c.text(c.status_copy(state), 20, 194, 15, COL["muted"], width=350)
        c.box(20, 268, 350, 1, COL["border"])
        if concept == "a":
            c.text(c.l("3 visible records", "แสดง 3 รายการ"), 20, 290, 18, bold=True)
            for i, (code, time, room) in enumerate([
                    ("DEMO-101", "09:00–10:30", "PK1"),
                    ("DEMO-102", "10:30–12:00", "PK2"),
                    ("DEMO-103", "13:00–14:30", "PK3")]):
                y = 337 + i * 120
                c.text(code, 20, y, 19, bold=True)
                c.text("Python · " + time, 20, y + 35, 16)
                c.text(c.l("Room ", "ห้อง ") + room + c.l(" · Scheduled", " · ตามกำหนด"),
                       20, y + 65, 14, COL["muted"])
                c.box(20, y + 103, 350, 1, COL["border"])
        else:
            c.text(c.l("Selected record", "รายการที่เลือก"), 20, 290, 16, COL["muted"])
            c.text("DEMO-101", 20, 327, 28, bold=True)
            c.text(c.l("Saved copy · 20 Oct 2026", "ข้อมูลที่เก็บไว้ · 20 ต.ค. 2569"),
                   20, 377, 14, COL["muted"])
            for i, (en, th, value) in enumerate([
                    ("Course", "วิชา", "Python"), ("Time", "เวลา", "09:00–10:30"),
                    ("Room", "ห้อง", "PK1"), ("Status", "สถานะ", c.l("Scheduled", "ตามกำหนด"))]):
                y = 428 + i * 55
                c.text(c.l(en, th), 20, y, 15, COL["muted"])
                c.text(value, 170, y, 16, bold=True)
                c.box(20, y + 41, 350, 1, COL["border"])
            c.text(c.l("Record 1 of 3 visible", "รายการที่ 1 จาก 3 ที่ดูได้"), 20, 672, 14, COL["muted"])
        c.text(c.l("For changes, use the old system.", "แก้ไขข้อมูลในระบบเดิม"),
               20, 736, 15, COL["muted"])
    else:
        c.box(w - 390, 24, 358, 44, "#E9EDEB", 8)
        c.text(c.l("Live sync OFF · state demonstration", "ซิงก์จริงปิดอยู่ · แสดงสถานะจำลอง"),
               w - 378, 34, 14, COL["muted"], True)
        if concept == "a":
            c.box(32, 116, w - 64, 126)
            c.badge(state, 52, 136)
            c.stamp(state, 310, 144)
            c.text(c.status_copy(state), 52, 193, 16, COL["muted"])
            record_table(c, 32, 280, w - 64)
        else:
            c.box(32, 116, 380, h - 202)
            c.text(c.l("Source status", "สถานะแหล่งข้อมูล"), 56, 138, 20, bold=True)
            c.badge(state, 56, 188)
            c.stamp(state, 56, 246, 330)
            c.text(c.status_copy(state), 56, 290, 16, COL["muted"], width=325)
            c.text(c.l("Next check: in about 1 minute", "ตรวจครั้งถัดไป: ประมาณ 1 นาที"),
                   56, 382, 14, COL["muted"], width=320)
            c.text(c.l("Changes stay in the old system.", "แก้ไขข้อมูลในระบบเดิม"),
                   56, 430, 15, COL["muted"], width=320)
            c.box(444, 116, w - 476, h - 202)
            c.text("DEMO-101", 472, 140, 28, bold=True)
            c.text(c.l("Saved copy · 20 Oct 2026", "ข้อมูลที่เก็บไว้ · 20 ต.ค. 2569"),
                   472, 191, 15, COL["muted"])
            for i, (en, th, value) in enumerate([
                    ("Course", "วิชา", "Python"), ("Time", "เวลา", "09:00–10:30"),
                    ("Room", "ห้อง", "PK1"), ("Status", "สถานะ", c.l("Scheduled", "ตามกำหนด"))]):
                y = 252 + i * 56
                c.text(c.l(en, th), 472, y, 16, COL["muted"])
                c.text(value, 700, y, 18, bold=True)
                c.box(472, y + 43, w - 532, 1, COL["border"])
            c.text(c.l("Record 1 of 3 visible · read-only", "รายการที่ 1 จาก 3 ที่ดูได้ · อ่านอย่างเดียว"),
                   472, 504, 14, COL["muted"])
    c.footer()
    return c


def record_table(c, x, y, w):
    c.text(c.l("3 visible records", "แสดง 3 รายการ"), x, y, 20, bold=True)
    c.text(c.l("For changes, use the old system.", "แก้ไขข้อมูลในระบบเดิม"), x + 350, y + 4, 15, COL["muted"])
    cols = [0, .23, .46, .68, .82]
    c.box(x, y + 46, w, 42, "#E6ECE8")
    for k, (en, th) in enumerate([("Record", "รายการ"), ("Course", "วิชา"), ("Time", "เวลา"), ("Room", "ห้อง"), ("Status", "สถานะ")]):
        c.text(c.l(en, th), x + 16 + w * cols[k], y + 54, 15, COL["muted"], True)
    for i, time in enumerate(["09:00–10:30", "10:30–12:00", "13:00–14:30"]):
        yy = y + 88 + i * 60
        c.box(x, yy, w, 59)
        for k, value in enumerate([f"DEMO-{101+i}", "Python", time, f"PK{i+1}", c.l("Scheduled", "ตามกำหนด")]):
            c.text(value, x + 16 + w * cols[k], yy + 16, 16, bold=k == 0)


def state_sheet(concept, lang):
    c = Canvas(f"{concept}-freshness-states-{lang}", 1440, 900, lang)
    c.text(c.l("Freshness: what admins see", "ความสดใหม่: สิ่งที่ผู้ดูแลเห็น"), 32, 24, 30, bold=True)
    c.text(c.l("Last good time never changes until a complete copy succeeds.",
               "เวลาข้อมูลล่าสุดเปลี่ยนเมื่อโหลดข้อมูลครบชุดสำเร็จเท่านั้น"), 32, 78, 16, COL["muted"])
    for i, state in enumerate(STATES):
        y = 132 + i * 135
        c.box(32, y, 1376, 119)
        c.badge(state, 52, y + 16, True)
        c.stamp(state, 326, y + 23)
        c.text(c.status_copy(state), 52, y + 74, 16)
        action = c.l("Automatic next check · 1 min target", "ตรวจอัตโนมัติ · เป้าหมายทุก 1 นาที")
        if state == "never-loaded":
            action = c.l("Empty panel · no previous rows", "แผงว่าง · ไม่มีข้อมูลเดิม")
        if state == "error":
            action = c.l("Automatic retry · safe error only", "ลองใหม่อัตโนมัติ · ไม่แสดงข้อมูลลับ")
        c.text(action, 900, y + 23, 15, COL["muted"])
    c.footer(c.l("Synthetic states only · live sync defaults OFF · admin access only",
                "สถานะจำลองเท่านั้น · ซิงก์จริงปิดเป็นค่าเริ่มต้น · เฉพาะผู้ดูแล"))
    return c


def recovery(kind, size, lang):
    w, h = size
    phone = w == 390
    c = Canvas(f"recovery-{kind}-{w}x{h}-{lang}", w, h, lang)
    x = 20 if phone else 32
    c.text(c.l("Keep the last good copy", "เก็บข้อมูลชุดที่เชื่อถือได้"),
           x, 24, 24 if phone else 30, bold=True)
    c.text(c.l("Admins only · synthetic recovery scenario", "เฉพาะผู้ดูแล · จำลองการกู้คืน"),
           x, 72, 14, COL["muted"])
    if kind == "rollback":
        c.box(x, 116, w - 2*x, 52, "#E9EDEB", 8)
        c.text(c.l("Sync OFF", "ซิงก์ปิด"), x + 16, 130, 17, bold=True)
        c.box(w-x-76, 125, 60, 34, COL["muted"], 17)
        c.cmd.append({"command": "node.create", "params": {
            "type": "ellipse", "x": w-x-72, "y": 129, "width": 26, "height": 26,
            "parent": 2, "props": {"fill": "#FFFFFF"}}})
        c.text(c.l("Default: off. This server switch stops sync immediately.",
                   "ค่าเริ่มต้นปิด สวิตช์ฝั่งเซิร์ฟเวอร์หยุดซิงก์ทันที"),
               x, 190, 15, COL["muted"], width=w-2*x)
        y = 258 if phone else 246
        c.text(c.l("Restore a saved snapshot", "คืนค่าข้อมูลที่เก็บไว้"), x, y, 21, bold=True)
        c.text(c.l("Available: last 30 days", "เลือกได้จาก 30 วันที่ผ่านมา"), x, y+43, 15, COL["muted"])
        c.box(x, y+88, w-2*x, 91, "#FFFFFF", 8)
        c.text(c.l("Selected · 20 Oct, 16:30 ICT", "เลือกไว้ · 20 ต.ค. 16:30 ICT"), x+16, y+101, 17, bold=True)
        c.text(c.l("3 rows · snapshot S-DEMO-02", "3 รายการ · ชุด S-DEMO-02"), x+16, y+141, 14, COL["muted"])
        c.cmd.append({"command": "vector.create", "params": {
            "path": "M0 0 L6 6 L12 0", "x": w-x-28, "y": y+129, "parent": 2,
            "props": {"fills": [], "stroke": COL["muted"], "strokeWeight": 2}}})
        c.text(c.l("Changes only the visible mirror. No sheet read.",
                   "เปลี่ยนเฉพาะข้อมูลมิเรอร์ที่แสดง ไม่อ่านชีตใหม่"),
               x, y+204, 15, COL["muted"], width=w-2*x)
        c.box(x, y+266, 350 if phone else 400, 52, COL["brand"], 8)
        c.text(c.l("Restore selected snapshot", "คืนค่าชุดข้อมูลที่เลือก"), x+16, y+279, 17, "#FFFFFF", True)
        c.text(c.l("One admin action · sync stays OFF", "ผู้ดูแลกดครั้งเดียว · ซิงก์ยังปิดอยู่"),
               x, y+334, 14, COL["muted"], width=w-2*x)
        if phone:
            c.text(c.l("Removed rows kept 30 days.", "เก็บรายการที่ถูกลบไว้ 30 วัน"),
                   x, 715, 15, COL["muted"])
    else:
        c.box(x, 116, w-2*x, 65, "#FFF0CD", 8)
        c.text(c.l("Large deletion held", "พักการลบจำนวนมากไว้"), x+16, 131, 20, COL["warning"], True)
        c.text(c.l("Last good copy stays visible. Nothing published.",
                   "ยังแสดงข้อมูลชุดเดิม ไม่เผยแพร่ชุดนี้"),
               x, 201, 16, width=w-2*x)
        c.text(c.l("Quarantined run · sanitized record", "รันที่กักไว้ · บันทึกที่ไม่เปิดเผยค่า"),
               x, 256, 18, bold=True)
        details = [
            ("Run / source", "รัน / แหล่ง", "R-DEMO-04 / SOURCE-01"),
            ("Mapping", "การจับคู่", "v1"),
            ("Start / end", "เริ่ม / จบ", "16:41:00 / 16:41:02 ICT"),
            ("Before / received", "เดิม / ได้รับ", "100 / 10"),
            ("Removal count", "จำนวนที่ลบ", "90"),
            ("Code", "รหัส", "LARGE_DELETION"),
            ("Row / column", "แถว / คอลัมน์", c.l("None · count check", "ไม่มี · ตรวจจากจำนวน")),
        ]
        for i, (en, th, value) in enumerate(details):
            yy = 300 + i*(48 if phone else 35)
            if phone:
                c.text(c.l(en, th), x, yy, 14, COL["muted"])
                c.text(value, x+151, yy, 14, bold=True, width=199)
            else:
                c.text(c.l(en, th), x, yy, 15, COL["muted"])
                c.text(value, x+260, yy, 16, bold=True)
        c.text(c.l("Failed example: INVALID_DATE · row 7 · column 3",
                   "ตัวอย่างรันล้มเหลว: INVALID_DATE · แถว 7 · คอลัมน์ 3"),
               x, 657 if phone else 555, 14, COL["muted"], width=w-2*x)
        c.text(c.l("No cell values. Admin review required.",
                   "ไม่มีค่าจากเซลล์ ต้องให้ผู้ดูแลตรวจสอบ"),
               x, 730 if phone else 597, 14, COL["muted"], width=w-2*x)
    c.footer(c.l("Static concept · synthetic admin recovery",
                "แนวคิดภาพนิ่ง · จำลองการกู้คืนโดยผู้ดูแล"))
    return c


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", required=True, type=pathlib.Path)
    parser.add_argument("--cli", default="C:/Program Files/FigCraft/figcraft-cli.exe")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    records = []
    for concept in ["a", "b", "recovery"]:
        for lang in ["en", "th"]:
            if concept == "recovery":
                frames = [recovery(kind, size, lang) for kind in ["rollback", "quarantine"]
                          for size in [(1366, 657), (390, 844)]]
            else:
                frames = [primary(concept, size, lang) for size in [(1440, 900), (1366, 657), (390, 844)]]
                frames.append(state_sheet(concept, lang))
            for c in frames:
                command = args.out / (c.name + ".commands.json")
                native = args.out / (c.name + ".figcraft")
                image = args.out / (c.name + ".png")
                command.write_text(json.dumps(c.cmd, ensure_ascii=False, indent=2), encoding="utf-8")
                result = subprocess.run([args.cli, "run", str(command), "--out", str(native)],
                                        capture_output=True, text=True, encoding="utf-8")
                if result.returncode or '"ok":false' in result.stdout:
                    raise RuntimeError(f"FigCraft failed for {c.name}; inspect local CLI result")
                subprocess.run([args.cli, "render", str(native), "-o", str(image)], check=True,
                               capture_output=True)
                records.append({"frame": c.name, "width": c.w, "height": c.h, "locale": lang,
                                "concept": concept, "png": image.name, "native": native.name,
                                "sha256": hashlib.sha256(image.read_bytes()).hexdigest(),
                                "scope": "synthetic static native FigCraft concept; not browser evidence"})
                print(c.name, flush=True)
    (args.out / "native-manifest.json").write_text(json.dumps(records, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()

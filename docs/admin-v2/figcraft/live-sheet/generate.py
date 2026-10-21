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


STATES.update({
    "off": ("Off", "ปิดอยู่", "#E9EDEB", COL["muted"]),
    "held": ("Change held", "พักการเปลี่ยนแปลงไว้", "#FFF0CD", COL["warning"]),
    "rolled-back": ("Earlier copy shown", "แสดงข้อมูลชุดก่อนหน้า", "#E5EFF8", "#24567C"),
})


def button(c, text, x, y, width, primary=True):
    c.box(x, y, width, 48, COL["brand"] if primary else "#E6ECE8", 8)
    c.text(text, x+14, y+10, 16, "#FFFFFF" if primary else COL["ink"], True)


def shell(c, state):
    p = 20 if c.w == 390 else 32
    c.text(c.l("From the old sheet", "จากชีตเดิม"), p, 20, 25 if c.w == 390 else 30, bold=True)
    c.text(c.l("Admin access", "สำหรับผู้ดูแล"), p, 65, 14, COL["muted"])
    # A native switch: the labelled 48px row is the target, not only its track.
    enabled = state not in ["off", "rolled-back", "rollback"]
    sx = 224 if c.w == 390 else c.w-230
    c.text(c.l("Sync", "ซิงก์"), sx, 65, 14, COL["muted"])
    c.box(sx+78, 62, 52, 28, COL["brand"] if enabled else COL["muted"], 14)
    c.cmd.append({"command": "node.create", "params": {
        "type": "ellipse", "x": sx+(104 if enabled else 82), "y": 66,
        "width": 20, "height": 20, "parent": 2, "props": {"fill": "#FFFFFF"}}})
    return p


def rows(c, y, dense=False, total=3):
    phone = c.w == 390
    x = 20 if phone else 32
    c.text(c.l("Classes", "ชั้นเรียน"), x, y, 21, bold=True)
    count=20 if dense else total
    c.text(c.l(f"{count} records", f"{count} รายการ"),
           c.w-(150 if phone else 160), y+4, 14, COL["muted"])
    if phone:
        for i, time in enumerate(["09:00–10:30", "10:30–12:00", "13:00–14:30"]):
            yy = y+48+i*106
            c.text(c.l("Python class", "ชั้นเรียน Python"), x, yy, 18, bold=True)
            c.text(time + " · PK" + str(i+1), x, yy+34, 16)
            c.text(c.l("Scheduled", "ตามกำหนด"), x, yy+65, 14, COL["muted"])
            c.box(x, yy+96, 350, 1, COL["border"])
    else:
        # Header and body are separately clipped siblings; header stays fixed.
        c.box(x, y+42, c.w-2*x, 42, "#E6ECE8")
        for xx, en, th in [(16,"Course","วิชา"),(440,"Time","เวลา"),(760,"Room","ห้อง"),(1020,"Status","สถานะ")]:
            c.text(c.l(en, th), x+xx, y+51, 15, COL["muted"], True)
        body_y = y+84
        visible_height=min(20 if dense else 3,(c.h-body_y-20)//42)*42
        c.cmd.append({"command": "frame.create", "params": {
            "name": "Scrollable records", "x": x, "y": body_y, "width": c.w-2*x,
            "height": visible_height, "parent": 2, "props": {"clip": True, "fill": "#FFFFFF"}}})
        # IDs are sequential in the native command API. Capture the frame's id
        # from the number of prior create commands, including root page (id 1).
        parent_id = 1 + len(c.cmd)
        for i in range(20 if dense else 3):
            yy = i*42
            start = len(c.cmd)
            for xx,value in [(16,"Python"),(440,"09:00–10:30"),(760,f"PK{1+i%3}"),(1020,c.l("Scheduled","ตามกำหนด"))]:
                c.text(value, xx, yy+8, 15)
            c.box(0, yy+41, c.w-2*x, 1, COL["border"])
            for cmd in c.cmd[start:]:
                cmd["params"]["parent"] = parent_id
        if dense:
            c.box(c.w-39, body_y+4, 4, visible_height-8, "#E6ECE8", 2)
            c.box(c.w-39, body_y+4, 4, 56, COL["muted"], 2)
            c.text(c.l("Showing 1–6 of 20","แสดง 1–6 จาก 20"),x,body_y+visible_height+6,14,COL["muted"])
    if total>3 and not dense:
        c.text(c.l(f"Showing 1–3 of {total}",f"แสดง 1–3 จาก {total}"),
               x,y+(385 if phone else 240),14,COL["muted"])


def panel(state, size, lang, dense=False):
    c=Canvas(f"a-{state}{'-20rows' if dense else ''}-{size[0]}x{size[1]}-{lang}", *size, lang)
    x=shell(c,state)
    phone=c.w==390
    c.box(x,112,c.w-2*x,236 if phone else 146)
    c.badge(state,x+16,128,True)
    stamp = c.l("Last good: 20 Oct, 16:40 ICT","ข้อมูลล่าสุด: 20 ต.ค. 16:40 ICT")
    if state=="never-loaded": stamp=c.l("No saved copy yet","ยังไม่มีข้อมูลที่เก็บไว้")
    if state=="rolled-back": stamp=c.l("Showing: 20 Oct, 16:30 ICT","กำลังแสดง: 20 ต.ค. 16:30 ICT")
    c.text(stamp,x+16 if phone else x+300,180 if phone else 137,14,COL["muted"])
    messages={
        "off":("No new reads. Saved data stays visible.","ไม่อ่านข้อมูลใหม่ ยังดูข้อมูลที่เก็บไว้ได้"),
        "updated":("Checked successfully. Next check in about 1 minute.","ตรวจสำเร็จ ตรวจอีกครั้งในประมาณ 1 นาที"),
        "updating":("Checking for changes. Saved data stays visible.","กำลังตรวจข้อมูลใหม่ ยังดูข้อมูลเดิมได้"),
        "stale":("No recent update. Check the old system before acting.","ยังไม่มีข้อมูลใหม่ ตรวจระบบเดิมก่อนใช้งาน"),
        "error":("Could not load the new copy. Saved data stays visible.","โหลดข้อมูลใหม่ไม่ได้ ยังดูข้อมูลเดิมได้"),
        "never-loaded":("Waiting for the first complete copy.","กำลังรอข้อมูลชุดแรกที่ครบถ้วน"),
        "held":("90 of 100 records would disappear. Nothing changed.","90 จาก 100 รายการจะหายไป ยังไม่เปลี่ยนข้อมูล"),
        "rolled-back":("Earlier copy restored. Sync stays off.","คืนข้อมูลชุดก่อนหน้าแล้ว ซิงก์ยังปิดอยู่"),
    }
    c.text(c.l(*messages[state]),x+16,216 if phone else 184,15,COL["muted"],
           width=318 if phone else 820)
    actions={
        "stale":("See what happened","ดูว่าเกิดอะไรขึ้น"),
        "error":("See what happened","ดูว่าเกิดอะไรขึ้น"),
        "held":("Review held change","ตรวจการเปลี่ยนแปลง"),
        "off":("Choose an earlier copy","เลือกข้อมูลชุดก่อนหน้า"),
        "rolled-back":("Choose another copy","เลือกข้อมูลชุดอื่น"),
    }
    if state in actions:
        button(c,c.l(*actions[state]),x+16 if phone else c.w-332,284 if phone else 182,318 if phone else 284)
    elif state=="never-loaded":
        c.text(c.l("No records to show yet.","ยังไม่มีรายการให้แสดง"),x,392 if phone else 300,18)
    if state!="never-loaded": rows(c,376 if phone else 284,dense,100 if state=="held" else 104 if state=="rolled-back" else 3)
    return c


def action_frame(kind,size,lang):
    c=Canvas(f"a-{kind}-{size[0]}x{size[1]}-{lang}",*size,lang)
    x=shell(c,"rollback" if kind=="rollback" else "held")
    phone=c.w==390
    title={
        "held-review":("Review held change","ตรวจการเปลี่ยนแปลง"),
        "rollback":("Choose an earlier copy","เลือกข้อมูลชุดก่อนหน้า"),
        "failed-detail":("Why the update stopped","เหตุที่หยุดอัปเดต"),
    }[kind]
    c.text(c.l(*title),x,123,23,bold=True)
    if kind=="held-review":
        c.text(c.l("No changes published.","ยังไม่เผยแพร่การเปลี่ยนแปลง"),x,169,16,COL["muted"])
        pairs=[("Now shown","กำลังแสดง","100"),("Would show","จะแสดง","10"),("Would be removed","จะนำออก","90")]
        for i,(en,th,value) in enumerate(pairs):
            yy=224+i*67
            c.text(c.l(en,th),x,yy,16,COL["muted"])
            c.text(value+c.l(" records"," รายการ"),x+(210 if phone else 360),yy,19,bold=True)
            c.box(x,yy+46,c.w-2*x,1,COL["border"])
        c.text(c.l("Check the old sheet before accepting this deletion.",
                   "ตรวจชีตเดิมก่อนยอมรับการลบนี้"),x,444,16,width=c.w-2*x)
        button(c,c.l("Keep last good","เก็บข้อมูลชุดเดิม"),x,524,350 if phone else 320)
        button(c,c.l("Publish 10 records","เผยแพร่ 10 รายการ"),x if phone else x+344,588 if phone else 524,350 if phone else 320,False)
        c.text(c.l("Removed records stay recoverable for 30 days.",
                   "กู้คืนรายการที่ถูกนำออกได้ภายใน 30 วัน"),x,675 if phone else 594,14,COL["muted"],width=c.w-2*x)
    elif kind=="rollback":
        c.text(c.l("Available copies from the last 30 days.","เลือกข้อมูลได้จาก 30 วันที่ผ่านมา"),
               x,169,16,COL["muted"],width=c.w-2*x)
        c.box(x,226,c.w-2*x,68)
        c.text(c.l("Selected: 20 Oct, 16:30 ICT","เลือกไว้: 20 ต.ค. 16:30 ICT"),x+16,244,17,bold=True)
        c.cmd.append({"command":"vector.create","params":{"path":"M0 0 L6 6 L12 0","x":c.w-x-30,"y":254,"parent":2,"props":{"fills":[],"stroke":COL["muted"],"strokeWeight":2}}})
        for i,(en,th,time,n) in enumerate([("Now shown","กำลังแสดง","16:40","100"),("Will show","จะแสดง","16:30","104")]):
            yy=332+i*91
            c.text(c.l(en,th),x,yy,16,COL["muted"])
            c.text(time+" · "+n+c.l(" records"," รายการ"),x,yy+32,21,bold=True)
        button(c,c.l("Show the 16:30 copy","แสดงข้อมูลชุด 16:30"),x,547,350 if phone else 380)
        c.text(c.l("No new sheet read. Sync stays off.","ไม่อ่านชีตใหม่ ซิงก์ยังปิดอยู่"),
               x,615 if phone else 607,14,COL["muted"],width=c.w-2*x)
    else:
        c.text(c.l("A date could not be read. Saved data is unchanged.",
                   "อ่านวันที่ไม่ได้ ข้อมูลที่แสดงยังเหมือนเดิม"),
               x,174,16,width=c.w-2*x)
        details=[("Started","เริ่ม","16:41:00 ICT"),("Stopped","หยุด","16:41:02 ICT"),
                 ("Position","ตำแหน่ง",c.l("Row 7 · column 3","แถว 7 · คอลัมน์ 3")),
                 ("Error code","รหัสข้อผิดพลาด","INVALID_DATE")]
        for i,(en,th,val) in enumerate(details):
            yy=270+i*58
            c.text(c.l(en,th),x,yy,15,COL["muted"])
            c.text(val,x+(160 if phone else 300),yy,15,bold=True,width=190 if phone else 600)
        c.text(c.l("Correct the date in the old system, then wait for the next check.",
                   "แก้วันที่ในระบบเดิม แล้วรอการตรวจครั้งถัดไป"),
               x,524,16,width=c.w-2*x)
        button(c,c.l("Back to saved data","กลับไปดูข้อมูลเดิม"),x,642 if phone else 587,350 if phone else 380)
    return c


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--out",required=True,type=pathlib.Path)
    parser.add_argument("--cli",default="C:/Program Files/FigCraft/figcraft-cli.exe")
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    records=[]
    for lang in ["en","th"]:
        frames=[panel(state,size,lang) for state in ["off","updated","updating","stale","never-loaded","error","held","rolled-back"]
                for size in [(1366,657),(390,844)]]
        frames += [action_frame(kind,size,lang) for kind in ["held-review","rollback","failed-detail"]
                   for size in [(1366,657),(390,844)]]
        frames += [panel("updated",(1366,657),lang,True)]
        for c in frames:
            command=args.out/(c.name+".commands.json")
            native=args.out/(c.name+".figcraft")
            image=args.out/(c.name+".png")
            command.write_text(json.dumps(c.cmd,ensure_ascii=False,indent=2),encoding="utf-8")
            result=subprocess.run([args.cli,"run",str(command),"--out",str(native)],capture_output=True,text=True,encoding="utf-8")
            if result.returncode or '"ok":false' in result.stdout:
                raise RuntimeError(f"FigCraft failed: {c.name}")
            subprocess.run([args.cli,"render",str(native),"-o",str(image)],check=True,capture_output=True)
            records.append({"frame":c.name,"width":c.w,"height":c.h,"locale":lang,"png":image.name,
                            "native":native.name,"sha256":hashlib.sha256(image.read_bytes()).hexdigest(),
                            "scope":"Synthetic native concept. Enabled states demonstrate future behavior; live server remains OFF. Not browser evidence."})
            print(c.name,flush=True)
    (args.out/"native-manifest.json").write_text(json.dumps(records,indent=2),encoding="utf-8")


if __name__=="__main__":
    main()

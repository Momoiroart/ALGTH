#!/usr/bin/env python3
"""Build the manual/progress supplement from bilingual Markdown and reviewed PNGs.

Stdlib only; no browser, network, database, environment/credential reads or tests.
Run from its source checkout:
  python platform/scripts/review/build-launch-manual.py --repo D:/prototype1 \
    --out D:/prototype1/review/YYYY-MM-DD_HHMM_user-manual-update
Older manuals/decks are read and linked, never rewritten. Runtime/render verification
is a separate root-owned step; generation itself does not certify live role sign-ins.
"""
import argparse
import hashlib
import html
import json
import re
import struct
import subprocess
from pathlib import Path

GENERATOR = "build-launch-manual.py"
CHECKOUT = Path(__file__).resolve().parents[3]
CONTENT = CHECKOUT / "docs/user-manual/2026-10-01-operations-update.md"
PLAN = CHECKOUT / "docs/reviews/2026-10-01-first-launch-plan.md"
CLASS_PACK = "2026-10-01_0217_class-browser"
PAYROLL_PACK = "2026-10-01_0844_payroll-export"
FULL_MANUAL = "2026-09-30_2215_user-manual"
CURRENT_PACK = "2026-10-01_0032_current-build"
LIVE = "http://127.0.0.1:5175/login"
GALLERY = "http://127.0.0.1:5181/"
DEVICES = {"desktop": (1440, 900), "tablet": (834, 1112), "phone": (390, 844)}
DEVICE_LABEL = {"desktop": "PC 1440 × 900", "tablet": "Tablet 834 × 1112", "phone": "Phone 390 × 844"}
STEPS = [
    ("class-branches", CLASS_PACK, "01-branches"),
    ("class-rows", CLASS_PACK, "02-branch-list"),
    ("class-search", CLASS_PACK, "03-find-one-class"),
    ("class-open-back", CLASS_PACK, "04-class-detail"),
    ("payroll-dates", PAYROLL_PACK, "01-payroll-dates"),
    ("payroll-summary", PAYROLL_PACK, "02-payroll-populated"),
    ("payroll-empty-invalid", PAYROLL_PACK, "03-payroll-invalid"),
    ("payroll-download", PAYROLL_PACK, "04-payroll-downloaded"),
]
ROADMAP = ("current-platform", "milestones", "learner-roadmap", "owner-gates")


def require(condition, message):
    if not condition:
        raise ValueError(message)


def plain_dir(path):
    require(path.is_dir() and not path.is_symlink() and not (getattr(path.lstat(), "st_file_attributes", 0) & 0x400),
            f"Expected an ordinary directory without a reparse point: {path}")


def plain_file(path, missing=False):
    if missing and not path.exists() and not path.is_symlink():
        return
    require(path.is_file() and not path.is_symlink() and path.stat().st_nlink == 1
            and not (getattr(path.lstat(), "st_file_attributes", 0) & 0x400),
            f"Expected an ordinary single-link file: {path}")


def read_text(path):
    plain_file(path)
    return path.read_text(encoding="utf-8")


def source_identity():
    return subprocess.check_output(["git", "-C", str(CHECKOUT), "rev-parse", "HEAD"],
                                   text=True, encoding="utf-8").strip()


def parse_content(text):
    sections = {}
    for match in re.finditer(r"(?ms)^## ([a-z-]+)\s*\n(.*?)(?=^## |\Z)", text):
        key, body = match.groups()
        require(key not in sections, f"Duplicate manual section: {key}")
        translations = {}
        for item in re.finditer(r"(?ms)^### (th|en) \| ([^\n]+)\n(.*?)(?=^### |\Z)", body):
            lang, title, content = item.groups()
            require(lang not in translations and content.strip(), f"Invalid translation: {key}/{lang}")
            translations[lang] = {"title": title.strip(), "body": content.strip()}
        require(set(translations) == {"th", "en"}, f"Missing language: {key}")
        sections[key] = translations
    required = {"overview", "quickstart", "launch-status", "evidence-links", *ROADMAP, *(step[0] for step in STEPS)}
    require(set(sections) == required, "Manual must have exactly the documented bilingual sections")
    return sections


TOKEN = re.compile(r"(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*)")


def inline(text, source_refs=False):
    parts = []
    for token in TOKEN.split(text):
        if token.startswith("`") and token.endswith("`"):
            parts.append(f"<code>{html.escape(token[1:-1])}</code>")
        elif token.startswith("**") and token.endswith("**"):
            parts.append(f"<strong>{html.escape(token[2:-2])}</strong>")
        elif re.fullmatch(r"\[[^\]]+\]\([^)]+\)", token):
            label, target = re.fullmatch(r"\[([^\]]+)\]\(([^)]+)\)", token).groups()
            if target.startswith(GALLERY):
                target = "../" + target[len(GALLERY):]
            elif target == "../reviews/2026-10-01-first-launch-plan.md":
                target = "launch-plan.html"
            elif source_refs and not target.startswith(("http://", "https://", "#")):
                parts.append(f'<span class="source-reference">{html.escape(label)} <small>(source-file reference: <code>{html.escape(target)}</code>)</small></span>')
                continue
            elif source_refs and target.startswith(("http://127.0.0.1:", "#")):
                pass
            else:
                require(target == LIVE or target.startswith("#"), f"Unsupported manual link: {target}")
            parts.append(f'<a href="{html.escape(target, quote=True)}">{html.escape(label)}</a>')
        else:
            parts.append(html.escape(token))
    return "".join(parts)


def markdown(body, source_refs=False):
    result, paragraph, items, list_kind = [], [], [], None

    def flush():
        nonlocal list_kind
        if paragraph:
            result.append(f'<p>{inline(" ".join(paragraph), source_refs)}</p>')
            paragraph.clear()
        if items:
            result.append(f'<{list_kind}>' + "".join(f"<li>{inline(item, source_refs)}</li>" for item in items) + f"</{list_kind}>")
            items.clear()
        list_kind = None

    for line in body.splitlines() + [""]:
        line = line.strip()
        numbered = re.match(r"^\d+\. (.*)$", line)
        kind = "ul" if line.startswith("- ") else "ol" if numbered else None
        if not line:
            flush()
        elif kind:
            if paragraph or (list_kind and kind != list_kind):
                flush()
            list_kind = kind
            items.append(line[2:] if kind == "ul" else numbered.group(1))
        else:
            if items:
                flush()
            paragraph.append(line)
    return "".join(result)


def render_plan(text):
    """Render this approved proposal's headings/lists/tables; repo links stay labelled references."""
    result, chunk, lines, index = [], [], text.splitlines(), 0

    def flush():
        if chunk:
            result.append(markdown("\n".join(chunk), source_refs=True))
            chunk.clear()

    while index < len(lines):
        line = lines[index].strip()
        heading = re.match(r"^(#{1,4}) (.+)$", line)
        if heading:
            flush()
            level = len(heading.group(1))
            result.append(f'<h{level}>{inline(heading.group(2), True)}</h{level}>')
        elif line.startswith("|") and line.endswith("|"):
            flush()
            table = []
            while index < len(lines) and lines[index].strip().startswith("|"):
                table.append([cell.strip() for cell in lines[index].strip().strip("|").split("|")])
                index += 1
            require(len(table) >= 2 and all(re.fullmatch(r":?-{3,}:?", cell) for cell in table[1]), "Invalid proposal table")
            require(all(len(row) == len(table[0]) for row in table), "Proposal table width mismatch")
            header = "".join(f'<th scope="col">{inline(cell, True)}</th>' for cell in table[0])
            rows = "".join('<tr>' + "".join(f'<td>{inline(cell, True)}</td>' for cell in row) + '</tr>' for row in table[2:])
            result.append(f'<div class="table-wrap" tabindex="0" role="region" aria-label="Launch proposal table"><table><thead><tr>{header}</tr></thead><tbody>{rows}</tbody></table></div>')
            continue
        else:
            chunk.append(lines[index])
        index += 1
    flush()
    return "".join(result)


def language_block(lang, body, css=""):
    return f'<div data-language="{lang}" lang="{lang}" class="{css}"' + (" hidden" if lang == "en" else "") + f">{body}</div>"


CSS = r"""
:root{color-scheme:light;font:16px/1.7 system-ui,"Noto Sans Thai",Tahoma,sans-serif;--ink:#231438;--muted:#61556f;--line:#dfd7ec;--surface:#fff;--soft:#f3effb;--accent:#663bc4;--background:#faf8fe;color:var(--ink);background:var(--background)}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0}a{color:var(--accent);overflow-wrap:anywhere}code{font:0.92em ui-monospace,monospace;overflow-wrap:anywhere;white-space:normal}button{font:inherit;cursor:pointer;min-height:44px;padding:8px 14px;border:1px solid var(--line);border-radius:12px;color:var(--ink);background:var(--surface)}a:focus-visible,button:focus-visible{outline:3px solid var(--accent);outline-offset:4px}button[aria-pressed=true]{background:var(--accent);color:#fff;border-color:var(--accent)}
.skip{position:absolute;top:-100px;left:12px;padding:12px;background:#fff;z-index:100}.skip:focus{top:8px}.toolbar{position:sticky;top:0;z-index:20;padding:12px 16px;background:var(--surface);border-bottom:1px solid var(--line)}.toolbar-inner{max-width:1360px;margin:auto;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}.controls{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.brand{font-weight:800}.shell{max-width:1360px;margin:auto;padding:24px 16px 64px;min-width:0}h1{font-size:clamp(28px,4vw,42px);line-height:1.25;margin:0 0 16px}h2{font-size:clamp(22px,2.4vw,28px);line-height:1.35;margin:0 0 16px}p{margin:0 0 14px}li{margin:0 0 10px}strong{font-weight:750}
.cover,.quickstart,.step,.progress-card,.evidence{padding:24px;border:1px solid var(--line);border-radius:20px;background:var(--surface);margin:0 0 24px;scroll-margin-top:var(--anchor-space,150px);min-width:0}.cover{background:linear-gradient(125deg,#fff,var(--soft))}.edition{color:var(--muted);font-size:14px}.notice{padding:16px;background:var(--soft);border-left:4px solid var(--accent);border-radius:12px}.contents{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 24px}.contents a{display:flex;align-items:center;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:12px;background:white;text-decoration:none}.quickstart ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px;list-style:none;margin:0;padding:0}.quickstart li{margin:0;padding:16px;border:1px solid var(--line);border-radius:16px;background:var(--background);min-width:0}.step ol{padding-left:1.4em}.shots{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1.15fr) minmax(0,.8fr);gap:16px;align-items:start;margin:20px 0 0}.shots figure{margin:0;min-width:0}.shots img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:12px}.shots a{display:block}.shots figcaption{font-size:13px;color:var(--muted);line-height:1.6;margin:8px 0}.progress-layout{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:24px}.progress-card p{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--background)}.progress-card p:first-of-type{background:var(--soft)}.progress-thumb{display:grid;grid-template-columns:1fr 1fr;gap:16px}.progress-thumb img{width:100%;height:auto;border:1px solid var(--line);border-radius:12px}.progress-thumb figure{margin:0}.progress-thumb figcaption{font-size:14px;color:var(--muted)}footer{border-top:1px solid var(--line);padding-top:20px;color:var(--muted);font-size:14px}
.roadmap-layout{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.roadmap-card{margin:0}.roadmap-card h2{scroll-margin-top:var(--anchor-space,150px)}.roadmap-card li{padding:14px 16px;border:1px solid var(--line);border-radius:14px;background:var(--background);overflow-wrap:anywhere}.roadmap-card ul,.roadmap-card ol{padding-left:1.5em;margin-bottom:0}.roadmap-card#milestones{grid-column:1/-1}.roadmap-card#milestones ol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 32px}.roadmap-card#milestones li{margin:0}.progress-contents{margin-bottom:24px}
.progress-thumb .notice{grid-column:1/-1}.table-wrap{max-width:100%;overflow:auto;margin:20px 0;border:1px solid var(--line);border-radius:12px}.table-wrap:focus-visible{outline:3px solid var(--accent);outline-offset:4px}.table-wrap table{width:100%;border-collapse:collapse;font-size:14px}.table-wrap th,.table-wrap td{padding:12px;text-align:left;vertical-align:top;border:1px solid var(--line);min-width:160px}.table-wrap th{background:var(--soft)}.source-reference small{color:var(--muted)}
@media(min-width:761px) and (max-width:1100px){.shots{grid-template-columns:1fr 1fr}.shots figure[data-device=desktop]{grid-column:1/-1}}
@media(max-width:760px){.shots{grid-template-columns:1fr}.shots figure[data-device=phone]{max-width:390px;margin:auto}.cover,.quickstart,.step,.progress-card,.evidence{padding:20px 16px}.progress-layout,.roadmap-layout,.roadmap-card#milestones ol{grid-template-columns:1fr}.toolbar-inner{gap:8px}.controls{gap:6px}.brand{width:100%}.shell{padding-top:20px}.progress-thumb{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
@media print{@page{size:A4;margin:12mm}.toolbar,.skip,.contents,.print-hidden{display:none!important}body{background:#fff}.shell{max-width:none;padding:0}.cover,.quickstart,.step,.progress-card,.evidence{border-radius:0;padding:12px;margin-bottom:16px;break-inside:avoid;box-shadow:none}.step{break-before:page}.shots{grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:12px}.shots figure[data-device=tablet]{display:none}.shots img{max-height:260px;width:auto;max-width:100%;object-fit:contain}.progress-layout{display:block}.progress-thumb img{max-height:210px;width:auto;max-width:100%}a{color:inherit;text-decoration:underline}h1{font-size:28px}h2{font-size:22px}footer{margin-top:16px}}
@media print{.table-wrap{overflow:visible}.table-wrap table{table-layout:fixed}.table-wrap th,.table-wrap td{min-width:0;padding:8px;overflow-wrap:anywhere}}
@media print{.progress-contents{display:none!important}.roadmap-layout,.roadmap-card#milestones ol{display:block}.roadmap-card{break-inside:auto;margin-bottom:16px}.roadmap-card li{break-inside:avoid;margin-bottom:10px!important}.roadmap-card h2{break-after:avoid}}
"""

JS = r"""
(()=>{const root=document.documentElement;
 function lang(value){const next=value==='en'?'en':'th';root.lang=next;root.dataset.lang=next;
  document.querySelectorAll('[data-language]').forEach(node=>node.hidden=node.dataset.language!==next);
  document.querySelectorAll('[data-set-lang]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.setLang===next)));
  document.title=next==='en'?'Operations manual update · Algorithmics Thailand':'คู่มือเพิ่มเติม · Algorithmics Thailand';}
 function view(value){const next=value==='progress'?'progress':'guide';
  document.querySelectorAll('[data-panel]').forEach(node=>node.hidden=node.dataset.panel!==next);
  document.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===next)));}
 document.querySelectorAll('[data-set-lang]').forEach(button=>button.addEventListener('click',()=>lang(button.dataset.setLang)));
 document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>view(button.dataset.view)));
 document.querySelectorAll('[data-print]').forEach(button=>button.addEventListener('click',()=>window.print()));
 const toolbar=document.querySelector('.toolbar');
 if(toolbar){const offset=()=>root.style.setProperty('--anchor-space',`${Math.ceil(toolbar.getBoundingClientRect().height)+16}px`);offset();new ResizeObserver(offset).observe(toolbar);}
 const query=new URLSearchParams(location.search);lang(query.get('lang'));view(query.get('view'));
})();
"""


def build(args):
    repo = Path(args.repo).absolute()
    review = repo / "review"
    out = Path(args.out).absolute()
    plain_dir(repo)
    plain_dir(review)
    require(out.parent == review and re.fullmatch(r"\d{4}-\d{2}-\d{2}_\d{4}_user-manual-update", out.name),
            "Output must be a new dated user-manual-update folder directly under this repo's review/")
    require(not out.exists() and not out.is_symlink(), "Keep previous packs: choose a new output folder")
    text = read_text(CONTENT)
    sections = parse_content(text)
    plan = read_text(PLAN)
    for old in (FULL_MANUAL, CURRENT_PACK):
        plain_dir(review / old)
        plain_file(review / old / "index.html")
    old_manual_text = read_text(review / FULL_MANUAL / "index.html")
    old_card_count = len(re.findall(r'class="fn"', old_manual_text))
    require(old_card_count == 49, "Original 49-card manual must remain intact")
    images = []
    for pack in (CLASS_PACK, PAYROLL_PACK):
        folder = review / pack
        plain_dir(folder)
        plain_file(folder / "index.html")
        records = [json.loads(line) for line in read_text(folder / "manifest.jsonl").splitlines() if line.strip()]
        expected = {f"{device}/{pid}-{lang}.png" for _, source, pid in STEPS if source == pack for device in DEVICES for lang in ("th", "en")}
        require(len(records) == 24 and {record["file"] for record in records} == expected, f"Unexpected reviewed capture matrix: {pack}")
        for record in records:
            relative, device = record["file"], record["project"]
            require(device in DEVICES and relative.startswith(device + "/"), "Capture device/path mismatch")
            plain_dir(folder / device)
            image = folder / relative
            plain_file(image)
            payload = image.read_bytes()
            require(len(payload) > 24 and payload[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG: {image}")
            dimensions = struct.unpack(">II", payload[16:24])
            require(dimensions == DEVICES[device], f"Wrong viewport: {image}")
            images.append({"pack": pack, "file": relative, "width": dimensions[0], "height": dimensions[1],
                           "bytes": len(payload), "sha256": hashlib.sha256(payload).hexdigest()})
    require(len(images) == 48, "Expected exactly 48 reused reviewed illustrations")

    def pictures(pack, pid, lang):
        result = []
        if lang == "th":
            evidence = "1 ต.ค. 2569 · 02:17 · ชั้นเรียนเดโมชั่วคราว" if pack == CLASS_PACK else "1 ต.ค. 2569 · 08:44 · ข้อมูลการดำเนินงานจำลองในเบราว์เซอร์"
        else:
            evidence = "1 Oct 2026 · 02:17 · temporary synthetic class fixtures" if pack == CLASS_PACK else "1 Oct 2026 · 08:44 · browser-mocked operation rows"
        for device, size in DEVICES.items():
            file = f"{device}/{pid}-{lang}.png"
            title = next(record["title"] for record in records_by_pack[pack] if record["file"] == file)
            link = f"../{pack}/{file}"
            result.append(f'<figure data-device="{device}"><a href="{link}" target="_blank" rel="noopener">'
                          f'<img src="{link}" width="{size[0]}" height="{size[1]}" loading="lazy" alt="{html.escape(title, quote=True)}"></a>'
                          f'<figcaption>{DEVICE_LABEL[device]} · {html.escape(evidence)} · {lang.upper()}</figcaption></figure>')
        return '<div class="shots">' + "".join(result) + "</div>"

    records_by_pack = {pack: [json.loads(line) for line in read_text(review / pack / "manifest.jsonl").splitlines() if line.strip()]
                       for pack in (CLASS_PACK, PAYROLL_PACK)}

    def section(key, tag="section", css="", pictures_for=None, heading="h2"):
        blocks = []
        for lang in ("th", "en"):
            item = sections[key][lang]
            content = f'<{heading}>{html.escape(item["title"])}</{heading}>' + markdown(item["body"])
            if pictures_for:
                content += pictures(*pictures_for, lang)
            blocks.append(language_block(lang, content))
        return f'<{tag} id="{key}" class="{css}">' + "".join(blocks) + f"</{tag}>"

    overview = section("overview", css="cover", heading="h1")
    quickstart = section("quickstart", css="quickstart")
    links = section("evidence-links", css="evidence")
    contents = []
    for lang in ("th", "en"):
        nav = "".join(f'<a href="#{key}">{html.escape(sections[key][lang]["title"])}</a>' for key, _, _ in STEPS)
        contents.append(language_block(lang, f'<nav class="contents" aria-label="{"ขั้นตอน" if lang == "th" else "Steps"}">{nav}</nav>'))
    steps = "".join(section(key, tag="article", css="step", pictures_for=(pack, pid)) for key, pack, pid in STEPS)
    guide = '<div id="guide" data-panel="guide">' + overview + quickstart + "".join(contents) + steps + links + "</div>"
    roadmap_nav = "".join(language_block(lang, '<nav class="contents progress-contents" aria-label="' + ("เส้นทางเปิดใช้งาน" if lang == "th" else "Launch roadmap") + '">' + "".join(f'<a href="#{key}">{html.escape(sections[key][lang]["title"])}</a>' for key in ROADMAP) + '</nav>') for lang in ("th", "en"))
    roadmap = '<div class="roadmap-layout">' + "".join(section(key, css="progress-card roadmap-card") for key in ROADMAP) + '</div>'
    progress = '<div id="progress" data-panel="progress" hidden><div class="progress-layout">' + section("launch-status", css="progress-card", heading="h1")
    for lang in ("th", "en"):
        previews = []
        for pack, pid, key in ((CLASS_PACK, "02-branch-list", "class-rows"), (PAYROLL_PACK, "02-payroll-populated", "payroll-summary")):
            href = f"../{pack}/desktop/{pid}-{lang}.png"
            previews.append(f'<figure><a href="../{pack}/index.html"><img src="{href}" width="1440" height="900" alt="{html.escape(sections[key][lang]["title"], quote=True)}"></a>'
                            f'<figcaption>{html.escape(sections[key][lang]["title"])} · {pack}</figcaption></figure>')
        progress += language_block(lang, '<section class="progress-card"><h2>' + ("ภาพประกอบพร้อมชนิดหลักฐาน" if lang == "th" else "Illustrations and evidence scope")
                                   + '</h2><div class="progress-thumb">' + "".join(previews) + '<p class="notice">'
                                   + ("ชั้นเรียนใช้ข้อมูลเดโมชั่วคราว ค่าแรงใช้ข้อมูลจำลองในเบราว์เซอร์ ยอดในภาพไม่ใช่ยอดโรงเรียนจริง" if lang == "th" else "Classes use temporary synthetic fixtures. Payroll rows are browser mocks; pictured amounts are not the school's real totals.") + "</p></div></section>")
    progress += "</div>" + roadmap_nav + roadmap + links.replace('id="evidence-links"', 'id="progress-evidence-links"') + "</div>"
    toolbar = '<header class="toolbar"><div class="toolbar-inner"><span class="brand">Algorithmics Thailand · 1 Oct 2026</span><div class="controls" role="group" aria-label="View / มุมมอง">'
    toolbar += '<button data-view="guide" aria-controls="guide" aria-pressed="true">คู่มือ / Guide</button><button data-view="progress" aria-controls="progress" aria-pressed="false">ความคืบหน้า / Progress</button></div>'
    toolbar += '<div class="controls" role="group" aria-label="ภาษา / Language"><button data-set-lang="th" lang="th" aria-pressed="true">ไทย</button><button data-set-lang="en" lang="en" aria-pressed="false">English</button><button data-print>พิมพ์ / Print PDF</button></div></div></header>'
    footer = '<footer><p><a href="accounts.html">บัญชีเดโมและวิธีตรวจ / Demo accounts and inspection targets</a> · <a href="source.md">TH/EN source</a> · <a href="verification.json">Generation verification</a> · <a href="../index.html">All review packs</a></p><p>Local synthetic evidence · runtime/render verification is separate · hosted/physical/real-payroll acceptance pending.</p></footer>'
    page = '<!doctype html><html lang="th" data-lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>คู่มือเพิ่มเติม · Algorithmics Thailand</title>'
    page += f'<style>{CSS}</style></head><body><a class="skip" href="#main">ข้ามไปเนื้อหา / Skip to content</a>{toolbar}<main id="main" class="shell" tabindex="-1">{guide}{progress}{footer}</main><script>{JS}</script></body></html>'
    accounts = '<!doctype html><html lang="th" data-lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Demo accounts · Operations update</title>'
    accounts += f'<style>{CSS}</style></head><body>{toolbar}<main id="main" class="shell"><div id="guide" data-panel="guide">'
    accounts += f'<p><a href="index.html">คู่มือ / Manual</a> · <a href="{LIVE}">เปิดเดโม / Open local demo</a></p>{quickstart}</div><div id="progress" data-panel="progress" hidden>{section("launch-status", css="progress-card")}{roadmap_nav}{roadmap}</div>{footer}</main><script>{JS}</script></body></html>'
    provenance = {"generator": GENERATOR, "sourceCommit": source_identity(), "sourceMarkdown": str(CONTENT.relative_to(CHECKOUT)),
                  "sourceSHA256": hashlib.sha256(text.encode("utf-8")).hexdigest(), "generatorSHA256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
                  "launchPlanSHA256": hashlib.sha256(plan.encode("utf-8")).hexdigest(),
                  "roadmapSections": list(ROADMAP), "launchPlanStatus": "Historical proposal; conditional 14 October adopted. Current status is in the manual progress view.",
                  "sourceCommitNote": "Base commit plus explicit working-tree source hashes; generation may precede the documentation commit.",
                  "liveUrl": LIVE, "output": out.name, "newStepCards": 8, "uniqueReviewedImages": 48, "imageReferencesInGuideAndProgress": 52,
                  "preservedFullManual": FULL_MANUAL, "preservedManualCards": old_card_count,
                  "preservedManualSHA256": hashlib.sha256(old_manual_text.encode("utf-8")).hexdigest(),
                  "postW4ContextPack": CURRENT_PACK, "images": images}
    verification = {"generation": {"status": "passed", "checks": ["TH/EN content complete", "48 distinct PNGs present/hash recorded", "exact PC/tablet/phone dimensions", "reviewed manifests match expected images", "old manual/current pack linked and preserved"]},
                    "source": provenance, "runtime": {"status": "not-run-by-generator", "requiresRoot": ["served links/images", "Thai/English guide/progress at small phone/tablet/PC", "print layout", "advertised merged 5175 build and available roles"]},
                    "scope": "Class pictures use temporary synthetic fixtures; payroll pictures use read-only browser mocks with real local demo auth. Dashed download annotation is review-only. No hosted/physical/capacity/real-payroll certification."}
    plan_html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Historical first-launch proposal · Current roadmap linked</title>'
    plan_html += f'<style>{CSS}</style></head><body><main class="shell"><p><a href="index.html?view=progress&amp;lang=en">Current adopted roadmap and milestones</a> · <a href="launch-plan.md" download>Download dated proposal source</a></p><p class="notice" data-historical-proposal>Historical proposal preserved as written on 1 October 2026 before adoption. The Owner has since adopted the conditional 14 October teacher/admin operations-first target and approved R17 integration after the manual refresh. Session availability, hosted/private/device/payroll/capacity acceptance and the 12/13 October load-date decision remain open. Earlier 6 October / 4 October scenarios are historical. Use the linked current roadmap for status; old proposal wording below is not the current decision. Repository-relative citations are labelled source-file references, not browser links.</p>{render_plan(plan)}{footer}</main></body></html>'
    outputs = {"index.html": page, "accounts.html": accounts, "source.md": text, "launch-plan.md": plan, "launch-plan.html": plan_html,
               "build-manifest.json": json.dumps(provenance, ensure_ascii=False, indent=2) + "\n",
               "verification.json": json.dumps(verification, ensure_ascii=False, indent=2) + "\n"}
    out.mkdir()
    for name, content in outputs.items():
        target = out / name
        plain_file(target, missing=True)
        target.write_text(content, encoding="utf-8", newline="\n")
    print(json.dumps({"output": str(out), "steps": 8, "reusedImages": 48, "oldManualCardsPreserved": old_card_count,
                      "url": GALLERY + out.name + "/index.html", "runtimeVerification": "pending root"}, ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", required=True, help="Main repository root containing review/")
    parser.add_argument("--out", required=True, help="New dated root review/YYYY-MM-DD_HHMM_user-manual-update folder")
    build(parser.parse_args())

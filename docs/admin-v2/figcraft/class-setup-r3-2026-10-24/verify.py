"""Layout check for the rendered sketch: text overlaps, text past its box, text off the frame.

python verify.py <frames dir>   re-runs each frame's commands with node.get and reports problems.
"""
import json
import pathlib
import subprocess
import sys
import tempfile

CLI = "C:/Program Files/FigCraft/figcraft-cli.exe"


def bounds(commands):
    with tempfile.TemporaryDirectory() as tmp:
        script = pathlib.Path(tmp, "s.json")
        ids = list(range(2, len(commands) + 2))
        script.write_text(json.dumps(commands + [{"command": "node.get", "params": {"id": i}} for i in ids]), encoding="utf-8")
        out = subprocess.run([CLI, "run", str(script), "--out", str(pathlib.Path(tmp, "x.figcraft"))],
                             capture_output=True, text=True, encoding="utf-8").stdout
    nodes = []
    for line in out.splitlines():
        if line.startswith("{") and '"node.get"' in line:
            r = json.loads(line)["result"]
            b = r["absoluteBounds"]
            nodes.append((r["type"], r.get("characters", ""), b["x"], b["y"], b["width"], b["height"]))
    return nodes


def inside(p, box):
    return box[2] <= p[0] <= box[2] + box[4] and box[3] <= p[1] <= box[3] + box[5]


def check(path):
    commands = json.loads(path.read_text(encoding="utf-8"))
    frame = commands[0]["params"]
    nodes = bounds(commands)
    texts = [n for n in nodes if n[0] == "TEXT"]
    rects = [n for n in nodes if n[0] == "RECTANGLE" and n[4] > 30 and n[5] > 20]
    problems = []
    for t in texts:
        if t[2] + t[4] > frame["width"] + 0.5 or t[3] + t[5] > frame["height"] + 0.5:
            problems.append(f"off frame: {t[1][:40]!r}")
        bar = frame["height"] - 68  # phone bottom tab bar
        if frame["width"] == 390 and t[3] < bar < t[3] + t[5]:
            problems.append(f"under the tab bar: {t[1][:40]!r}")
        holders = [r for r in rects if inside((t[2] + 1, t[3] + 1), r)]
        if holders:
            r = min(holders, key=lambda r: r[4] * r[5])
            if t[2] + t[4] > r[2] + r[4] + 0.5 or t[3] + t[5] > r[3] + r[5] + 0.5:
                problems.append(f"past its box: {t[1][:40]!r}")
    for i, a in enumerate(texts):
        for b in texts[i + 1:]:
            w = min(a[2] + a[4], b[2] + b[4]) - max(a[2], b[2])
            h = min(a[3] + a[5], b[3] + b[5]) - max(a[3], b[3])
            if w > 1 and h > 3:
                problems.append(f"overlap: {a[1][:30]!r} / {b[1][:30]!r}")
    return problems


def main():
    folder = pathlib.Path(sys.argv[1])
    bad = 0
    for path in sorted(folder.glob("*.commands.json")):
        problems = check(path)
        bad += len(problems)
        for p in problems:
            print(f"{path.name.removesuffix('.commands.json')}: {p}")
    print(f"{bad} problems")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()

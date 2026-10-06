"""Independent, synthetic-only H0 v1 vectors; no H1 imports or original-file reads.

This fixture uses strings, integers and null only (no JSON number ambiguity).
Run manually from this directory to regenerate history-v1.json for review.
"""
import hashlib
import hmac
import json
from copy import deepcopy
from pathlib import Path

KEY = bytes(range(32))
def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
def digest(value):
    return hashlib.sha256(canonical(value).encode("utf-8")).hexdigest()
vectors = []
def key(label, kind, parts):
    preimage = canonical(["algth-history-key", 1, kind, *parts])
    result = kind + ":" + hmac.new(KEY, preimage.encode("utf-8"), hashlib.sha256).hexdigest()[:16]
    vectors.append(dict(label=label, kind=kind, parts=parts, preimage=preimage, result=result))
    return result

profile = "00000000-0000-0000-0000-000000000123"
key("current class", "hc", ["class", profile])
cls = key("ended class", "hc", ["ended", "a000", "Samyan", "2026-04-01"])
teacher = key("former teacher", "hst", ["teacher", "Demo instructor 0 0", None])
pupils = [key(f"former pupil {i}", "hst", ["pupil", cls, f"Demo pupil {i}", None]) for i in range(2)]
meeting = key("meeting minute", "hm", [cls, "2026-04-05T10:00"])
report = key("former report author", "hr", [meeting, teacher])
key("linked report author", "hr", [meeting, "pid:" + profile])
alias = key("integer discriminator alias", "hst", ["teacher", "Demo previous instructor", 2])
key("non-ASCII teacher", "hst", ["teacher", "ครูทดลอง é", None])
body = dict(source_key=report, author=teacher, submitted_at="2026-04-07T10:00:00+07:00",
            lessons=["M1L1"], reported_present=1, reported_total=2,
            class_note="Synthetic class note\nSecond line",
            attendance=sorted([dict(person=p, status="present" if i == 0 else "unknown", comment="Synthetic pupil comment")
                               for i, p in enumerate(pupils)], key=lambda a: a["person"]))
wire = dict(
    **{"class": dict(source_key=cls, class_id=None, code="a000", branch="Samyan", course_id=None,
                     starts_on="2026-04-01", ends_on="2026-10-04")},
    meeting=dict(source_key=meeting, starts_at="2026-04-05T10:00:00+07:00", ends_at="2026-04-05T11:30:00+07:00", room_id=None, kind="weekly"),
    people=sorted([dict(ref=ref, profile_id=None, display_name=name, aliases=[])
                   for ref, name in [(teacher, "Demo instructor 0 0"), *zip(pupils, ["Demo pupil 0", "Demo pupil 1"])]], key=lambda p: p["ref"]),
    reports=[dict(**body, decision_sha256=digest(body))])
special = {"z": "ไทย\n\"quoted\"\u0001", "a": [None, 2, "é"]}
aliased_wire = deepcopy(wire)
next(p for p in aliased_wire["people"] if p["ref"] == teacher)["aliases"] = [alias]
fixture = dict(version=1, key_hex=KEY.hex(), keys=vectors,
               canonical=dict(value=special, expected=canonical(special)), wire=wire,
               decision_sha256=digest(body), plan_sha256=digest([wire]),
               batch_sha256=digest([dict(**wire, row=1)]),
               aliased_wire=aliased_wire, aliased_plan_sha256=digest([aliased_wire]),
               aliased_batch_sha256=digest([dict(**aliased_wire, row=1)]),
               wire_keys={"row": ["class", "meeting", "people", "reports"],
                          "class": ["branch", "class_id", "code", "course_id", "ends_on", "source_key", "starts_on"],
                          "meeting": ["ends_at", "kind", "room_id", "source_key", "starts_at"],
                          "person": ["aliases", "display_name", "profile_id", "ref"],
                          "report": ["attendance", "author", "class_note", "decision_sha256", "lessons", "reported_present", "reported_total", "source_key", "submitted_at"],
                          "attendance": ["comment", "person", "status"]})
Path(__file__).with_name("history-v1.json").write_text(json.dumps(fixture, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

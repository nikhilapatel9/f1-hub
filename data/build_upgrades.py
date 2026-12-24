"""Turn data/upgrades_2026.txt into SQL for public.upgrades.

kind: evolution (permanent design change), track (circuit-specific spec), reliability.
area: fw front wing, sp sidepod/bodywork, rw rear wing, fl floor, ot other.
part: sub-part lit up on the diagram.
"""
import re, sys, json

TEAMS = {"Mercedes": "mer", "Ferrari": "fer", "Red Bull": "rbr", "McLaren": "mcl",
         "Racing Bulls": "rb", "Alpine": "alp", "Haas": "has", "Audi": "aud",
         "Williams": "wil", "Aston Martin": "ast", "Cadillac": "cad"}


def kind(reason):
    r = reason.lower()
    if "reliab" in r:
        return "reliability"
    if "circuit specific" in r or "mechanical setup" in r:
        return "track"
    if not r.startswith("performance") and ("cooling range" in r or "drag range" in r):
        return "track"
    return "evolution"


def area_part(comp, desc):
    c = comp.lower()
    d = desc.lower()
    if "rear wing" in c or "beam wing" in c:
        if "endplate" in c:
            return "rw", "ep"
        if "beam" in c or "beam" in d or "brace" in d:
            return "rw", "beam"
        if "pylon" in d or "pillar" in d:
            return "rw", "pylon"
        if "flap" in c or "flap" in d or "winglet" in d or "straight mode" in d or "actuator" in d:
            return "rw", "flap"
        return "rw", "main"
    if "front wing" in c or c == "nose":
        if "nose" in c:
            return "fw", "nose"
        if "endplate" in c:
            return "fw", "ep"
        if "flap" in c:
            return "fw", "flap"
        return "fw", "main"
    if any(k in c for k in ("floor", "diffuser", "bib")):
        if "diffuser" in c:
            return "fl", "dif"
        if "edge" in c:
            return "fl", "edge"
        if any(k in c for k in ("board", "fence", "bib")):
            return "fl", "front"
        return "fl", "body"
    if any(k in c for k in ("sidepod", "coke", "engine cover", "louvre", "bodywork", "halo", "mirror")):
        if "inlet" in c:
            return "sp", "inlet"
        if "louvre" in c:
            return "sp", "louvre"
        if "halo" in c or "mirror" in c:
            return "sp", "top"
        return "sp", "coke"
    return "ot", c.split("/")[0].strip()


def q(s):
    return "'" + s.replace("'", "''") + "'"


rows = []
key = src = None
for line in open(sys.argv[1], encoding="utf-8"):
    line = line.strip()
    if not line:
        continue
    if line.startswith("@"):
        k, src = line[1:].split(" ", 1)
        key = int(k)
        continue
    team, comp, reason, desc = [x.strip() for x in line.split("|")]
    a, p = area_part(comp, desc)
    rows.append((key, TEAMS[team], comp, reason, desc, a, p, kind(reason), src))

vals = ",\n".join("(%d,%s,%s,%s,%s,%s,%s,%s,%s)" % (r[0], q(r[1]), q(r[2]), q(r[3]), q(r[4]), q(r[5]), q(r[6]), q(r[7]), q(r[8])) for r in rows)
print("truncate public.upgrades restart identity;")
print("insert into public.upgrades (meeting_key,team_id,component,reason,description,area,part,kind,source) values\n" + vals + ";")
from collections import Counter
print("-- " + json.dumps(Counter(r[7] for r in rows)) + " " + json.dumps(Counter(r[5] for r in rows)), file=sys.stderr)

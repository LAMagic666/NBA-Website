# -*- coding: utf-8 -*-
"""retry_photos.py —— 对缺照片的球员慢速重试（图像代理有频率限制）"""
import json, os, re, time, unicodedata
import requests
import pandas as pd

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"}
OUT = "../images/players"

roster = json.load(open("roster75.json", encoding="utf-8"))
cur = "/* x */\nvar NBA75_PHOTO = {}"
pj = open("../js/photos.js", encoding="utf-8").read()
photos = json.loads(pj[pj.index("{"):pj.rindex("}") + 1])

df = pd.read_csv("raw/Seasons_Stats.csv", usecols=["Player"])
bbr_names = {}
for nm in df.Player.dropna().unique():
    bbr_names[re.sub(r"[^a-z]", "", str(nm).replace("*", "").lower())] = str(nm).replace("*", "")


def norm(s):
    s = unicodedata.normalize("NFKD", str(s))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", s.lower())


def slugify(full):
    parts = full.split()
    if len(parts) < 2:
        return []
    last = re.sub(r"[^a-z]", "", parts[-1].lower())[:5]
    first = re.sub(r"[^a-z]", "", parts[0].lower())[:2]
    base = last + first
    return [base + "01", base + "02", base + "03"]


def save(name, content, ext):
    fn = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") + ext
    open(os.path.join(OUT, fn), "wb").write(content)
    return "players/" + fn


missing = [p for p in roster if p["name"] not in photos]
print("待补:", len(missing))

for p in missing:
    name = p["name"]
    bname = bbr_names.get(norm(name), name)
    got = None
    for slug in slugify(bname):
        url = ("https://images.weserv.nl/?url=www.basketball-reference.com/req/"
               "202106291/images/headshots/%s.jpg&w=500" % slug)
        for attempt in range(3):
            try:
                r = requests.get(url, headers=UA, timeout=35)
                if r.status_code == 200 and len(r.content) > 3000 and r.content[:2] == b"\xff\xd8":
                    got = (slug, r.content)
                    break
                if r.status_code in (429, 503, 504):
                    time.sleep(3 + attempt * 3)
                    continue
                break
            except Exception:
                time.sleep(2)
        if got:
            break
        time.sleep(0.6)
    if got:
        photos[name] = save(name, got[1], ".jpg")
        print("OK  %-22s %-12s %d bytes" % (name, got[0], len(got[1])), flush=True)
    else:
        print("--  %-22s 仍未取得" % name, flush=True)
    time.sleep(0.8)

js = "/* 球员头像映射（本地文件，离线可用） */\nvar NBA75_PHOTO = "
js += json.dumps(photos, ensure_ascii=False, separators=(",", ":")) + ";\n"
open("../js/photos.js", "w", encoding="utf-8").write(js)
print("\n合计: %d/%d" % (len(photos), len(roster)))
print("仍缺:", [p["name"] for p in roster if p["name"] not in photos])

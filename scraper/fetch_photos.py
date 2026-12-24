# -*- coding: utf-8 -*-
"""fetch_photos.py —— 为 76 人下载真实球员头像
优先：NBA 官方 CDN（大图透明底） → 回退：Basketball-Reference 头像（经图像代理）
输出：../images/players/*.png|jpg  +  ../js/photos.js
"""
import json, os, re, unicodedata, time
from concurrent.futures import ThreadPoolExecutor
import requests
import pandas as pd

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"}
OUT = "../images/players"
os.makedirs(OUT, exist_ok=True)

roster = json.load(open("roster75.json", encoding="utf-8"))
ids = json.load(open("cache75/ids.json", encoding="utf-8"))

# ---- NBA 官方 ID：HF 比赛日志（现役）+ bttmly 名单 + 已核对的老球星 ----
nba_ids = {}
KNOWN = {
    "Michael Jordan": 893, "Kobe Bryant": 977, "Larry Bird": 1449, "Tim Duncan": 1495,
    "Dirk Nowitzki": 1717, "Karl Malone": 252, "John Stockton": 304, "Charles Barkley": 787,
    "Allen Iverson": 947, "Dwyane Wade": 2548, "Kevin Garnett": 708, "Steve Nash": 959,
    "Jason Kidd": 467, "Vince Carter": 1713, "Tracy McGrady": 1503, "Yao Ming": 2397,
    "Wilt Chamberlain": 76375, "Bill Russell": 78049, "LeBron James": 2544,
    "Kareem Abdul-Jabbar": 76002, "Magic Johnson": 76031, "Hakeem Olajuwon": 76102,
}
nba_ids.update(KNOWN)

for f in ["raw/game_logs_2025-26.parquet", "raw/game_logs_2024-25.parquet"]:
    if os.path.exists(f):
        d = pd.read_parquet(f)[["player_id", "player_name"]].drop_duplicates()
        for _, r in d.iterrows():
            nba_ids.setdefault(str(r["player_name"]), int(r["player_id"]))
if os.path.exists("raw/bttmly_players.json"):
    for x in json.load(open("raw/bttmly_players.json", encoding="utf-8")):
        nba_ids.setdefault("%s %s" % (x["firstName"], x["lastName"]), int(x["playerId"]))

# ---- BBR 头像 slug：名单里的 BBR 用名（部分球员是绰号，如 Tiny Archibald）----
df = pd.read_csv("raw/Seasons_Stats.csv", usecols=["Player"])
bbr_names = {}
for nm in df.Player.dropna().unique():
    bbr_names[re.sub(r"[^a-z]", "", str(nm).replace("*", "").lower())] = str(nm).replace("*", "")


def norm(s):
    s = unicodedata.normalize("NFKD", str(s))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z]", "", s.lower())


def bbr_slug(full):
    """由 BBR 用名生成 slug：姓前5字母 + 名前2字母 + 01"""
    parts = full.split()
    if len(parts) < 2:
        return None
    last = re.sub(r"[^a-z]", "", parts[-1].lower())[:5]
    first = re.sub(r"[^a-z]", "", parts[0].lower())[:2]
    return last + first + "01"


def save(name, content, ext):
    fn = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") + ext
    with open(os.path.join(OUT, fn), "wb") as fh:
        fh.write(content)
    return "players/" + fn


def job(p):
    name = p["name"]
    # 1) NBA 官方大图
    nid = nba_ids.get(name)
    if nid:
        try:
            r = requests.get("https://cdn.nba.com/headshots/nba/latest/1040x760/%d.png" % nid,
                             headers=UA, timeout=25)
            if r.status_code == 200 and len(r.content) > 15000:
                print("NBA  %-22s %6d bytes" % (name, len(r.content)), flush=True)
                return name, save(name, r.content, ".png")
        except Exception:
            pass
    # 2) BBR 头像（经图像代理）
    bname = bbr_names.get(norm(name), name)
    base = bbr_slug(bname)
    if not base:
        return name, None
    for suffix in ["", ]:
        slug = base + suffix
        url = ("https://images.weserv.nl/?url=www.basketball-reference.com/req/"
               "202106291/images/headshots/%s.jpg&w=500" % slug)
        try:
            r = requests.get(url, headers=UA, timeout=30)
            if r.status_code == 200 and len(r.content) > 3000 and r.content[:2] == b"\xff\xd8":
                print("BBR  %-22s %6d bytes  %s" % (name, len(r.content), slug), flush=True)
                return name, save(name, r.content, ".jpg")
        except Exception:
            pass
        # 同名 slug 冲突时试 02/03
        for i in (2, 3):
            s2 = base[:-2] + "%02d" % i
            url = ("https://images.weserv.nl/?url=www.basketball-reference.com/req/"
                   "202106291/images/headshots/%s.jpg&w=500" % s2)
            try:
                r = requests.get(url, headers=UA, timeout=30)
                if r.status_code == 200 and len(r.content) > 3000 and r.content[:2] == b"\xff\xd8":
                    print("BBR* %-22s %6d bytes  %s" % (name, len(r.content), s2), flush=True)
                    return name, save(name, r.content, ".jpg")
            except Exception:
                pass
    print("缺失 %-22s" % name, flush=True)
    return name, None


res = {}
with ThreadPoolExecutor(max_workers=6) as ex:
    for name, path in ex.map(job, roster):
        if path:
            res[name] = path
        time.sleep(0.02)

js = "/* 球员头像映射（本地文件，离线可用） */\nvar NBA75_PHOTO = "
js += json.dumps(res, ensure_ascii=False, separators=(",", ":")) + ";\n"
open("../js/photos.js", "w", encoding="utf-8").write(js)
print("\n完成：%d/%d 有照片" % (len(res), len(roster)))
miss = [p["name"] for p in roster if p["name"] not in res]
print("缺照片:", miss)

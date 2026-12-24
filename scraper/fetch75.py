# -*- coding: utf-8 -*-
"""fetch75.py —— 抓取 NBA 75 大巨星的逐年常规赛/季后赛场均数据（ESPN 公共接口）"""
import json, os, re, time, unicodedata, threading
from concurrent.futures import ThreadPoolExecutor
import requests

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"}
SEARCH_URL = "https://site.api.espn.com/apis/search/v2?query={q}&limit=8"
STATS_URL = ("https://site.web.api.espn.com/apis/common/v3/sports/basketball/"
             "nba/athletes/{aid}/stats?seasontype={st}")

os.makedirs("cache75", exist_ok=True)


def norm(s):
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z ]", "", s.lower()).strip()


def resolve_id(name, session):
    """用 ESPN 搜索解析运动员 ID，优先篮球(NBA)结果"""
    for attempt in range(4):
        try:
            r = session.get(SEARCH_URL.format(q=requests.utils.quote(name)),
                            headers=UA, timeout=25)
            d = r.json()
            n = norm(name)
            best = None
            for res in d.get("results", []):
                if res.get("type") != "player":
                    continue
                for item in res.get("contents", []):
                    uid = item.get("uid", "")
                    m = re.search(r"l:(\d+)~a:(\d+)", uid)
                    if not m:
                        continue
                    league, aid = m.group(1), m.group(2)
                    if norm(item.get("displayName", "")) == n and league == "46":
                        return aid          # 完全同名 + NBA
                    if league == "46" and best is None:
                        best = aid
            if best:
                return best
            return None
        except Exception:
            time.sleep(1.2 * (attempt + 1))
    return None


def fetch_stats(aid, session):
    out = {}
    for st, key in [(2, "regular"), (3, "playoffs")]:
        for attempt in range(4):
            try:
                r = session.get(STATS_URL.format(aid=aid, st=st), headers=UA, timeout=30)
                if r.status_code == 200 and r.text.lstrip().startswith("{"):
                    out[key] = r.json()
                    break
            except Exception:
                pass
            time.sleep(1.0 * (attempt + 1))
    return out


roster = json.load(open("roster75.json", encoding="utf-8"))
id_file = "cache75/ids.json"
ids = json.load(open(id_file, encoding="utf-8")) if os.path.exists(id_file) else {}
lock = threading.Lock()
stat = {"ok": 0, "no_reg": 0, "no_id": 0}


def worker(p):
    name = p["name"]
    s = requests.Session()
    with lock:
        aid = ids.get(name)
    if not aid:
        aid = resolve_id(name, s)
        with lock:
            ids[name] = aid
    if not aid:
        with lock:
            stat["no_id"] += 1
        print("无ID:", name, flush=True)
        return
    path = f"cache75/{aid}.json"
    if os.path.exists(path):
        with lock:
            stat["ok"] += 1
        return
    data = fetch_stats(aid, s)
    if "regular" in data:
        data.update({"espn_id": aid, "name": name})
        for _ in range(4):
            try:
                json.dump(data, open(path, "w", encoding="utf-8"), ensure_ascii=False)
                break
            except OSError:
                time.sleep(0.4)
        with lock:
            stat["ok"] += 1
        print("OK:", name, aid, "常规赛季数",
              len(data["regular"].get("categories", [{}])[0].get("statistics", [])), flush=True)
    else:
        with lock:
            stat["no_reg"] += 1
        print("无数据:", name, aid, flush=True)
    time.sleep(0.1)


with ThreadPoolExecutor(max_workers=5) as ex:
    list(ex.map(worker, roster))

json.dump(ids, open(id_file, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("汇总:", stat, "总人数", len(roster))

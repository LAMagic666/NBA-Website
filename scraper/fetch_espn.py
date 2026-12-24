# -*- coding: utf-8 -*-
"""
fetch_espn.py —— 从 ESPN 公开 API 抓取每位球员的逐年常规赛+季后赛场均数据
- 现役球员：从 espn_athletes.json 匹配 ID
- 历史球员：用 ESPN 搜索 API 解析 ID
- 每人 2 次请求（seasontype=2 常规赛 / 3 季后赛），本地缓存可断点续跑
输出 cache/stats/{espn_id}.json（含 regular + playoffs）
"""
import json, os, re, time, unicodedata, sys, threading
from concurrent.futures import ThreadPoolExecutor
import requests

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/129.0.0.0 Safari/537.36"}
SEARCH_URL = "https://site.api.espn.com/apis/search/v2?query={q}&limit=5"
STATS_URL = "https://site.web.api.espn.com/apis/common/v3/sports/basketball/nba/athletes/{aid}/stats?seasontype={st}"

os.makedirs("cache/stats", exist_ok=True)

def norm(s):
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z ]", "", s.lower()).strip()

# 现役球员 ID 表
athletes = json.load(open("raw/espn_athletes.json", encoding="utf-8"))["items"]
id_map = {}
for a in athletes:
    id_map[norm(a["displayName"])] = a["id"]
print("现役球员表:", len(id_map))

def resolve_id(name, session):
    """解析 ESPN 运动员 ID"""
    n = norm(name)
    if n in id_map:
        return id_map[n]
    # 搜索 API
    for attempt in range(3):
        try:
            r = session.get(SEARCH_URL.format(q=requests.utils.quote(name)),
                            headers=UA, timeout=30)
            d = r.json()
            for res in d.get("results", []):
                if res.get("type") != "player":
                    continue
                for item in res.get("contents", []):
                    uid = item.get("uid", "")
                    m = re.search(r"a:(\d+)", uid)
                    if not m:
                        continue
                    if norm(item.get("displayName", "")) == n:
                        return m.group(1)
                # 没有完全匹配则取第一个球员结果
                if res.get("contents"):
                    m = re.search(r"a:(\d+)", res["contents"][0].get("uid", ""))
                    if m:
                        return m.group(1)
            return None
        except Exception as e:
            time.sleep(1.5 * (attempt + 1))
    return None

def fetch_stats(aid, session):
    """抓取常规赛+季后赛数据"""
    out = {}
    for st, key in [(2, "regular"), (3, "playoffs")]:
        for attempt in range(3):
            try:
                r = session.get(STATS_URL.format(aid=aid, st=st), headers=UA, timeout=30)
                if r.status_code == 200 and r.text.startswith("{"):
                    out[key] = r.json()
                    break
            except Exception:
                pass
            time.sleep(1.5 * (attempt + 1))
    return out

roster = json.load(open("roster.json", encoding="utf-8"))

id_cache_file = "cache/ids.json"
id_cache = json.load(open(id_cache_file, encoding="utf-8")) if os.path.exists(id_cache_file) else {}
lock = threading.Lock()
counter = {"done": 0, "failed": 0}

def worker(p):
    name = p["name"].rstrip("*").strip()   # 去掉名人堂星号
    session = requests.Session()
    # 已抓过的跳过
    aid = id_cache.get(name)
    if aid and os.path.exists(f"cache/stats/{aid}.json"):
        with lock:
            counter["done"] += 1
        return
    if not aid:
        aid = resolve_id(name, session)
        with lock:
            id_cache[name] = aid
    if not aid:
        with lock:
            counter["failed"] += 1
        print("未找到ID:", name, flush=True)
        return
    data = fetch_stats(aid, session)
    if "regular" in data:
        data["espn_id"] = aid
        data["name"] = name
        for w in range(4):   # 文件写入重试（避免偶发占用）
            try:
                json.dump(data, open(f"cache/stats/{aid}.json", "w", encoding="utf-8"),
                          ensure_ascii=False)
                break
            except OSError:
                time.sleep(0.5)
        with lock:
            counter["done"] += 1
    else:
        with lock:
            counter["failed"] += 1
        print("抓取失败:", name, flush=True)
    time.sleep(0.15)
    with lock:
        n = counter["done"] + counter["failed"]
        if n % 50 == 0:
            json.dump(id_cache, open(id_cache_file, "w", encoding="utf-8"), ensure_ascii=False)
            print(f"进度 {n}/{len(roster)}  成功 {counter['done']}  失败 {counter['failed']}", flush=True)

with ThreadPoolExecutor(max_workers=4) as ex:
    list(ex.map(worker, roster))

failed = [p["name"] for p in roster
          if not (id_cache.get(p["name"]) and os.path.exists(f"cache/stats/{id_cache.get(p['name'])}.json"))]
json.dump(id_cache, open(id_cache_file, "w", encoding="utf-8"), ensure_ascii=False)
json.dump(failed, open("cache/failed.json", "w", encoding="utf-8"), ensure_ascii=False)
print(f"完成！成功 {counter['done']}，失败 {len(failed)}")
print("失败样例:", failed[:20])

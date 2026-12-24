# -*- coding: utf-8 -*-
"""fix_ids.py —— 为 76 人精确解析 ESPN ID：同名候选全部试一遍，按“赛季落在生涯区间内”的数量打分"""
import json, os, re, time, threading
from concurrent.futures import ThreadPoolExecutor
import requests

UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/129.0.0.0 Safari/537.36"}
SEARCH = "https://site.api.espn.com/apis/search/v2?query={q}&limit=10"
STATS = ("https://site.web.api.espn.com/apis/common/v3/sports/basketball/"
         "nba/athletes/{aid}/stats?seasontype={st}")

roster = json.load(open("roster75.json", encoding="utf-8"))
lock = threading.Lock()


def norm(s):
    return re.sub(r"[^a-z]", "", str(s).lower())


def candidates(name):
    """返回同名 NBA 候选 ID 列表（去重保序）"""
    for _ in range(3):
        try:
            r = requests.get(SEARCH.format(q=requests.utils.quote(name)), headers=UA, timeout=25)
            out = []
            for res in r.json().get("results", []):
                if res.get("type") != "player":
                    continue
                for it in res.get("contents", []):
                    m = re.search(r"l:(\d+)~a:(\d+)", it.get("uid", ""))
                    if not m or m.group(1) != "46":
                        continue
                    if norm(it.get("displayName")) == norm(name):
                        out.append(m.group(2))
            return list(dict.fromkeys(out))
        except Exception:
            time.sleep(1.5)
    return []


def get_stats(aid, st):
    for _ in range(3):
        try:
            r = requests.get(STATS.format(aid=aid, st=st), headers=UA, timeout=25)
            if r.status_code == 200 and r.text.lstrip().startswith("{"):
                return r.json()
            if r.status_code == 404:
                return None
        except Exception:
            pass
        time.sleep(1.0)
    return None


def years_of(d):
    try:
        return [int(s["season"]["year"]) for s in d["categories"][0]["statistics"]]
    except Exception:
        return []


def job(p):
    name, era = p["name"], p["era"]
    start = int(era[:4])
    end = int(era[5:9]) if len(era) > 5 else 2027
    ids = candidates(name) or []
    best, best_score, best_data = None, -1, None
    for aid in ids[:5]:
        reg = get_stats(aid, 2)
        if not reg:
            continue
        ys = years_of(reg)
        inside = sum(1 for y in ys if start - 1 <= y <= end + 1)
        score = inside * 10 + len(ys)
        if score > best_score:
            best, best_score, best_data = aid, score, {"regular": reg}
        if inside >= max(1, end - start - 3):
            break
    if not best:
        with lock:
            print("!! 未找到:", name, flush=True)
        return
    po = get_stats(best, 3)
    if po:
        best_data["playoffs"] = po
    best_data.update({"espn_id": best, "name": name})
    json.dump(best_data, open(f"cache75/{best}.json", "w", encoding="utf-8"), ensure_ascii=False)
    with lock:
        print("%-24s id=%-6s 常规赛%2d季 季后赛%2d季" %
              (name, best, len(years_of(best_data["regular"])),
               len(years_of(po)) if po else 0), flush=True)
    time.sleep(0.1)


if __name__ == "__main__":
    # 清掉旧的错误缓存
    for f in os.listdir("cache75"):
        if f.endswith(".json") and f != "ids.json":
            os.remove(os.path.join("cache75", f))
    with ThreadPoolExecutor(max_workers=5) as ex:
        list(ex.map(job, roster))
    print("完成")

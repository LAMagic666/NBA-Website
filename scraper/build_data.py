# -*- coding: utf-8 -*-
"""
build_data.py —— 把 cache/stats/*.json 聚合成网站数据 js/players_data.js
每位球员：基本信息 + 逐年常规赛场均 + 逐年季后赛场均
"""
import json, os, glob, re

CN = json.load(open("cn_names.json", encoding="utf-8"))

TEAM_ABBR = {
    "atlanta-hawks": "ATL", "boston-celtics": "BOS", "brooklyn-nets": "BKN",
    "charlotte-hornets": "CHA", "charlotte-bobcats": "CHA", "chicago-bulls": "CHI",
    "cleveland-cavaliers": "CLE", "dallas-mavericks": "DAL", "denver-nuggets": "DEN",
    "detroit-pistons": "DET", "golden-state-warriors": "GSW", "houston-rockets": "HOU",
    "indiana-pacers": "IND", "la-clippers": "LAC", "los-angeles-clippers": "LAC",
    "san-diego-clippers": "SDC", "los-angeles-lakers": "LAL", "memphis-grizzlies": "MEM",
    "vancouver-grizzlies": "VAN", "miami-heat": "MIA", "milwaukee-bucks": "MIL",
    "minnesota-timberwolves": "MIN", "new-orleans-pelicans": "NOP",
    "new-orleans-hornets": "NOH", "new-orleans/oklahoma-city-hornets": "NOH",
    "new-york-knicks": "NYK", "new-jersey-nets": "NJN", "oklahoma-city-thunder": "OKC",
    "seattle-supersonics": "SEA", "orlando-magic": "ORL", "philadelphia-76ers": "PHI",
    "phoenix-suns": "PHX", "portland-trail-blazers": "POR", "sacramento-kings": "SAC",
    "kansas-city-kings": "KCK", "san-antonio-spurs": "SAS", "toronto-raptors": "TOR",
    "utah-jazz": "UTA", "new-orleans-jazz": "NOJ", "washington-wizards": "WAS",
    "washington-bullets": "WSB", "san-diego-rockets": "SDR", "baltimore-bullets": "BAL",
    "capital-bullets": "CAP", "buffalo-braves": "BUF", "cincinnati-royals": "CIN",
    "st-louis-hawks": "STL", "milwaukee-hawks": "MIL", "tri-cities-blackhawks": "TCB",
    "syracuse-nationals": "SYR", "philadelphia-warriors": "PHW", "san-francisco-warriors": "SFW",
    "fort-wayne-pistons": "FWP", "minneapolis-lakers": "MNL", "rochester-royals": "ROC",
    "new-york-nets": "NYN", "kentucky-colonels": "KEN", "indianapolis-olympians": "INO",
    "chicago-stags": "CHS", "st-louis-bombers": "SLB", "washington-capitols": "WSC",
    "cleveland-rebels": "CLR", "detroit-falcons": "DTF", "pittsburgh-ironmen": "PIT",
    "providence-steamrollers": "PRO", "toronto-huskies": "TOR", "denver-nuggets-aba": "DNR",
    "charlotte-hornets-1988": "CHH", "new-orleans-hornets-2002": "NOH"
}

# BBR 头像 slug 特例
BBR_OVERRIDE = {
    "Magic Johnson": "johnsma02", "Dennis Johnson": "johnsde01",
    "Michael Jordan": "jordami01", "LeBron James": "jamesle01",
    "Kobe Bryant": "bryanko01", "Shaquille O'Neal": "onealsh01",
    "Kareem Abdul-Jabbar": "abdulka01", "Tim Duncan": "duncati01",
    "Stephen Curry": "curryst01", "Kevin Durant": "duranke01",
    "Giannis Antetokounmpo": "antetgi01", "Nikola Jokić": "jokicni01",
    "Luka Dončić": "doncilu01", "Victor Wembanyama": "wembavi01",
    "Yao Ming": "mingya01", "Jeremy Lin": "linje01", "Yi Jianlian": "jianlyi01",
    "Wang Zhizhi": "wangzh01", "Manu Ginóbili": "ginobma01",
    "Dražen Petrović": "petrodr01", "Hedo Türkoğlu": "turkohe01",
    "Nikola Vučević": "vucevni01", "Kristaps Porziņģis": "porzikr01",
    "Alperen Şengün": "sengual01", "Bojan Bogdanović": "bogdabo01",
    "Bogdan Bogdanović": "bogdabo02", "Goran Dragić": "dragigo01",
}

def bbr_slug(name):
    if name in BBR_OVERRIDE:
        return BBR_OVERRIDE[name]
    parts = re.sub(r"[^a-zA-Z \-']", "", name).replace("Jr.", "").replace("III", "").strip().split()
    if len(parts) < 2:
        return None
    first, last = parts[0], parts[-1]
    last = re.sub(r"[^a-zA-Z]", "", last).lower()[:5]
    first = re.sub(r"[^a-zA-Z]", "", first).lower()[:2]
    return f"{last}{first}01"

POS_CN = {"G": "后卫", "F": "前锋", "C": "中锋", "PG": "控球后卫", "SG": "得分后卫",
          "SF": "小前锋", "PF": "大前锋", "G-F": "后卫/前锋", "F-C": "前锋/中锋",
          "F-G": "前锋/后卫", "C-F": "中锋/前锋"}

def season_label(sp):
    disp = sp.get("season", {}).get("displayName", "")
    year = sp.get("season", {}).get("year")
    if "-" in disp:
        return disp
    if year:
        return f"{year-1}-{str(year)[2:]}"
    return disp

def parse_player(path):
    d = json.load(open(path, encoding="utf-8"))
    name = d["name"]
    out = {"id": d["espn_id"], "name": name, "cn": CN.get(name, ""),
           "bbr": bbr_slug(name), "regular": [], "playoffs": []}
    # 本地已下载的真实照片（传奇球星）
    local_photo = "../images/players/" + re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") + ".png"
    if os.path.exists(local_photo):
        out["photo"] = local_photo[3:]
    for key in ("regular", "playoffs"):
        block = d.get(key)
        if not block:
            continue
        cats = block.get("categories", [])
        avg = next((c for c in cats if c.get("name") == "averages"), None)
        if not avg:
            continue
        for sp in avg.get("statistics", []):
            st = sp.get("stats", [])
            if len(st) < 18:
                continue
            team = TEAM_ABBR.get(sp.get("teamSlug", ""), sp.get("teamSlug", "")[:3].upper())
            out[key].append([season_label(sp), team] + st)
            if sp.get("position"):
                out["pos"] = POS_CN.get(sp["position"], sp["position"])
        out[key].sort(key=lambda r: r[0])
    # 过滤：生涯常规赛出场太少的不收录
    def to_num(x):
        try:
            return float(x)
        except (ValueError, TypeError):
            return 0.0
    total_gp = sum(int(to_num(r[2])) for r in out["regular"])
    out["gp"] = total_gp
    return out

players = []
for path in glob.glob("cache/stats/*.json"):
    try:
        p = parse_player(path)
        if p["gp"] >= 30 and p["regular"]:
            players.append(p)
    except Exception as e:
        print("解析失败:", path, e)

players.sort(key=lambda p: -p["gp"])
print("聚合球员数:", len(players))
print("赛季记录总数:", sum(len(p["regular"]) + len(p["playoffs"]) for p in players))

js = "var ALL_PLAYERS = " + json.dumps(players, ensure_ascii=False, separators=(",", ":")) + ";"
os.makedirs("../js", exist_ok=True)
open("../js/players_data.js", "w", encoding="utf-8").write(js)
print("写出 ../js/players_data.js, 大小 %.1f KB" % (len(js.encode("utf-8")) / 1024))

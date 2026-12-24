# -*- coding: utf-8 -*-
"""
build75.py —— 生成 NBA 75 大巨星的逐年数据（常规赛 + 季后赛）
来源：
  1) Seasons_Stats.csv            1950-2017 常规赛赛季总计（→ 换算场均）
  2) pergame_stats_2018-*.csv     2018-2022 常规赛场均
  3) game_logs_*.parquet          2022-2026 常规赛比赛日志（→ 汇总场均）
  4) ESPN cache75/*.json          季后赛场均 + 缺失赛季兜底
输出：../js/data75.js
"""
import json, os, re, glob, unicodedata
import pandas as pd

BASE = os.path.dirname(os.path.abspath(__file__))
os.chdir(BASE)

# ---------------- 球队对照表 ----------------
TEAM = {
    "ATL": ("Atlanta Hawks", "亚特兰大老鹰"), "BOS": ("Boston Celtics", "波士顿凯尔特人"),
    "BKN": ("Brooklyn Nets", "布鲁克林篮网"), "NJN": ("New Jersey Nets", "新泽西篮网"),
    "NYK": ("New York Knicks", "纽约尼克斯"), "PHI": ("Philadelphia 76ers", "费城76人"),
    "TOR": ("Toronto Raptors", "多伦多猛龙"), "CHI": ("Chicago Bulls", "芝加哥公牛"),
    "CLE": ("Cleveland Cavaliers", "克利夫兰骑士"), "DET": ("Detroit Pistons", "底特律活塞"),
    "IND": ("Indiana Pacers", "印第安纳步行者"), "MIL": ("Milwaukee Bucks", "密尔沃基雄鹿"),
    "MIA": ("Miami Heat", "迈阿密热火"), "ORL": ("Orlando Magic", "奥兰多魔术"),
    "WAS": ("Washington Wizards", "华盛顿奇才"), "WSB": ("Washington Bullets", "华盛顿子弹"),
    "CAP": ("Capital Bullets", "首都子弹"), "BAL": ("Baltimore Bullets", "巴尔的摩子弹"),
    "CHA": ("Charlotte Hornets", "夏洛特黄蜂"), "CHH": ("Charlotte Hornets", "夏洛特黄蜂"),
    "CHO": ("Charlotte Hornets", "夏洛特黄蜂"),
    "DAL": ("Dallas Mavericks", "达拉斯独行侠"), "DEN": ("Denver Nuggets", "丹佛掘金"),
    "GSW": ("Golden State Warriors", "金州勇士"), "SFW": ("San Francisco Warriors", "旧金山勇士"),
    "PHW": ("Philadelphia Warriors", "费城勇士"),
    "HOU": ("Houston Rockets", "休斯敦火箭"), "SDR": ("San Diego Rockets", "圣迭戈火箭"),
    "LAC": ("Los Angeles Clippers", "洛杉矶快船"), "SDC": ("San Diego Clippers", "圣迭戈快船"),
    "BUF": ("Buffalo Braves", "布法罗勇士"),
    "LAL": ("Los Angeles Lakers", "洛杉矶湖人"), "MNL": ("Minneapolis Lakers", "明尼阿波利斯湖人"),
    "MEM": ("Memphis Grizzlies", "孟菲斯灰熊"), "VAN": ("Vancouver Grizzlies", "温哥华灰熊"),
    "MIN": ("Minnesota Timberwolves", "明尼苏达森林狼"),
    "NOP": ("New Orleans Pelicans", "新奥尔良鹈鹕"), "NOH": ("New Orleans Hornets", "新奥尔良黄蜂"),
    "NOK": ("New Orleans/Oklahoma City Hornets", "新奥尔良/俄城黄蜂"),
    "SAS": ("San Antonio Spurs", "圣安东尼奥马刺"), "PHO": ("Phoenix Suns", "菲尼克斯太阳"),
    "POR": ("Portland Trail Blazers", "波特兰开拓者"),
    "SAC": ("Sacramento Kings", "萨克拉门托国王"), "KCK": ("Kansas City Kings", "堪萨斯城国王"),
    "KCO": ("Kansas City-Omaha Kings", "堪萨斯城-奥马哈国王"),
    "CIN": ("Cincinnati Royals", "辛辛那提皇家"), "ROC": ("Rochester Royals", "罗切斯特皇家"),
    "SEA": ("Seattle SuperSonics", "西雅图超音速"), "OKC": ("Oklahoma City Thunder", "俄克拉荷马城雷霆"),
    "UTA": ("Utah Jazz", "犹他爵士"), "NOJ": ("New Orleans Jazz", "新奥尔良爵士"),
    "STL": ("St. Louis Hawks", "圣路易斯老鹰"), "MLH": ("Milwaukee Hawks", "密尔沃基老鹰"),
    "TRI": ("Tri-Cities Blackhawks", "三城黑鹰"), "SYR": ("Syracuse Nationals", "锡拉丘兹民族"),
    "INO": ("Indianapolis Olympians", "印第安纳波利斯奥林匹亚"),
    "AND": ("Anderson Packers", "安德森包装工"), "SHE": ("Sheboygan Redskins", "希博伊根红皮"),
    "WAT": ("Waterloo Hawks", "滑铁卢老鹰"), "NYA": ("New York Nets", "纽约篮网"),
    "WSH": ("Washington Wizards", "华盛顿奇才"),
}
SLUG2CODE = {
    "atlanta-hawks": "ATL", "boston-celtics": "BOS", "brooklyn-nets": "BKN",
    "new-jersey-nets": "NJN", "new-york-knicks": "NYK", "philadelphia-76ers": "PHI",
    "toronto-raptors": "TOR", "chicago-bulls": "CHI", "cleveland-cavaliers": "CLE",
    "detroit-pistons": "DET", "indiana-pacers": "IND", "milwaukee-bucks": "MIL",
    "miami-heat": "MIA", "orlando-magic": "ORL", "washington-wizards": "WAS",
    "charlotte-hornets": "CHA", "dallas-mavericks": "DAL", "denver-nuggets": "DEN",
    "golden-state-warriors": "GSW", "houston-rockets": "HOU", "los-angeles-clippers": "LAC",
    "los-angeles-lakers": "LAL", "memphis-grizzlies": "MEM", "minnesota-timberwolves": "MIN",
    "new-orleans-pelicans": "NOP", "san-antonio-spurs": "SAS", "phoenix-suns": "PHO",
    "portland-trail-blazers": "POR", "sacramento-kings": "SAC",
    "oklahoma-city-thunder": "OKC", "seattle-super-sonics": "SEA", "utah-jazz": "UTA",
    "atlanta-hawks-alt": "ATL", "new-orleans-hornets": "NOH", "vancouver-grizzlies": "VAN",
}


def norm(s):
    s = unicodedata.normalize("NFKD", str(s))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", s.lower())


def season_label(year):
    """2026 -> 2025-26 ; 1950 -> 1949-50"""
    y = int(year)
    return "%d-%02d" % (y - 1, y % 100)


def n(v):
    """安全数值：NaN / None -> 0.0"""
    try:
        f = float(v)
        return 0.0 if f != f else f
    except Exception:
        return 0.0


def r1(x):
    try:
        return round(n(x), 1)
    except Exception:
        return 0.0


def r3(x):
    try:
        return round(float(x), 3)
    except Exception:
        return 0.0


def norm_tm(tm):
    tm = str(tm).strip()
    if tm in ("TOT", "2TM", "3TM", "4TM"):
        return tm
    return tm.upper()


# ---------------- 读取名单 ----------------
roster = json.load(open("roster75.json", encoding="utf-8"))
by_key = {norm(p["name"]): p for p in roster}
for p in roster:
    p["regular"], p["playoffs"] = {}, {}

# 数据源里使用绰号的球员 -> 名单内标准名
ALIAS = {"tinyarchibald": "natearchibald", "pistolpete": "petemaravich",
         "bige": "elvinhayes", "thebigdipper": "wiltchamberlain"}

# ---------------- 1) 1950-2017 ----------------
df = pd.read_csv("raw/Seasons_Stats.csv")
df = df[df.Player.notna()]
df["key"] = df.Player.map(lambda x: norm(str(x).replace("*", "")))
hit = 0
for key, g in df.groupby("key"):
    key = ALIAS.get(key, key)
    if key not in by_key:
        continue
    p = by_key[key]
    hit += 1
    for year, gs in g.groupby("Year"):
        year = int(year)
        tot = gs[gs.Tm.isin(["TOT", "2TM", "3TM", "4TM"])]
        row = tot.iloc[0] if len(tot) else gs.iloc[0]
        gp = n(row.get("G"))
        if gp <= 0:
            continue
        teams = sorted({norm_tm(t) for t in gs.Tm if norm_tm(t) not in ("TOT", "2TM", "3TM", "4TM")})
        tm = norm_tm(row.Tm)
        if tm in ("TOT", "2TM", "3TM", "4TM"):
            tm = "/".join(teams) if teams else "TOT"
        fgm, fga = n(row.get("FG")), n(row.get("FGA"))
        tpm, tpa = n(row.get("3P")), n(row.get("3PA"))
        ftm, fta = n(row.get("FT")), n(row.get("FTA"))
        p["regular"][year] = [
            year, tm, int(gp), int(n(row.get("GS"))),
            r1(n(row.get("MP")) / gp),
            r1(fgm / gp), r1(fga / gp), r3(fgm / fga if fga else 0),
            r1(tpm / gp), r1(tpa / gp), r3(tpm / tpa if tpa else 0),
            r1(ftm / gp), r1(fta / gp), r3(ftm / fta if fta else 0),
            r1(n(row.get("ORB")) / gp), r1(n(row.get("DRB")) / gp),
            r1(n(row.get("TRB")) / gp), r1(n(row.get("AST")) / gp),
            r1(n(row.get("STL")) / gp), r1(n(row.get("BLK")) / gp),
            r1(n(row.get("TOV")) / gp), r1(n(row.get("PF")) / gp),
            r1(n(row.get("PTS")) / gp),
        ]
print("历史表命中球员:", hit, "/", len(roster))

# ---------------- 2) 2018-2022 场均 ----------------
for f in sorted(glob.glob("raw/pergame_stats_20*.csv")):
    year = int(re.search(r"(\d{4})-(\d{4})", f).group(2))
    d = pd.read_csv(f)
    d = d[d.Player.notna()]
    d["key"] = d.Player.map(lambda x: norm(str(x).replace("*", "")))
    for key, gs in d.groupby("key"):
        key = ALIAS.get(key, key)
        if key not in by_key:
            continue
        p = by_key[key]
        if year in p["regular"]:
            continue
        tot = gs[gs.Tm == "TOT"]
        row = tot.iloc[0] if len(tot) else gs.iloc[0]
        gp = n(row.get("G"))
        if gp <= 0:
            continue
        teams = sorted({norm_tm(t) for t in gs.Tm if norm_tm(t) != "TOT"})
        tm = norm_tm(row.Tm)
        if tm == "TOT":
            tm = "/".join(teams) if teams else "TOT"
        p["regular"][year] = [
            year, tm, int(gp), int(n(row.get("GS"))), r1(row.get("MP")),
            r1(row.get("FG")), r1(row.get("FGA")), r3(row.get("FG%")),
            r1(row.get("3P")), r1(row.get("3PA")), r3(row.get("3P%")),
            r1(row.get("FT")), r1(row.get("FTA")), r3(row.get("FT%")),
            r1(row.get("ORB")), r1(row.get("DRB")), r1(row.get("TRB")),
            r1(row.get("AST")), r1(row.get("STL")), r1(row.get("BLK")),
            r1(row.get("TOV")), r1(row.get("PF")), r1(row.get("PTS")),
        ]

# ---------------- 3) 2022-2026 比赛日志 ----------------
import collections
logs = {}
for f in sorted(glob.glob("raw/game_logs_20*.parquet")):
    try:
        d = pd.read_parquet(f)
    except Exception:
        continue
    for _, r in d.iterrows():
        nm = norm(str(r["player_name"]))
        nm = ALIAS.get(nm, nm)
        if nm not in by_key:
            continue
        season = str(r["season"])              # 2025-26
        year = 2000 + int(season.split("-")[1])
        if year <= 2022:                       # 已有场均表覆盖
            continue
        k = (nm, year)
        agg = logs.setdefault(k, {"g": 0, "min": 0.0, "pts": 0.0, "reb": 0.0, "ast": 0.0,
                                  "stl": 0.0, "blk": 0.0, "tov": 0.0, "pf": 0.0,
                                  "fgm": 0.0, "fga": 0.0, "tpm": 0.0, "tpa": 0.0,
                                  "ftm": 0.0, "fta": 0.0, "oreb": 0.0, "dreb": 0.0,
                                  "teams": collections.Counter()})
        agg["g"] += 1
        for fld in ("min", "pts", "reb", "ast", "stl", "blk", "tov", "pf",
                    "fgm", "fga", "tpm", "tpa", "ftm", "fta", "oreb", "dreb"):
            src = "minutes" if fld == "min" else fld
            try:
                agg[fld] += float(r[src])
            except Exception:
                pass
        agg["teams"][str(r["team"])] += 1

for (nm, year), a in logs.items():
    p = by_key[nm]
    if year in p["regular"]:
        continue
    g = a["g"]
    if g <= 0:
        continue
    tm = "/".join(t for t, _ in a["teams"].most_common()) if a["teams"] else "TOT"
    p["regular"][year] = [
        year, tm, g, 0, r1(a["min"] / g), r1(a["fgm"] / g), r1(a["fga"] / g),
        r3(a["fgm"] / a["fga"] if a["fga"] else 0),
        r1(a["tpm"] / g), r1(a["tpa"] / g), r3(a["tpm"] / a["tpa"] if a["tpa"] else 0),
        r1(a["ftm"] / g), r1(a["fta"] / g), r3(a["ftm"] / a["fta"] if a["fta"] else 0),
        r1(a["oreb"] / g), r1(a["dreb"] / g), r1(a["reb"] / g), r1(a["ast"] / g),
        r1(a["stl"] / g), r1(a["blk"] / g), r1(a["tov"] / g), r1(a["pf"] / g),
        r1(a["pts"] / g),
    ]

# ---------------- 4) ESPN：季后赛 + 缺失赛季兜底 ----------------
IDX = {"GP": 0, "GS": 1, "MIN": 2, "FG": 3, "FGP": 4, "TP": 5, "TPP": 6,
       "FT": 7, "FTP": 8, "OR": 9, "DR": 10, "REB": 11, "AST": 12,
       "BLK": 13, "STL": 14, "PF": 15, "TO": 16, "PTS": 17}


def made_att(s):
    if not s:
        return 0.0, 0.0
    parts = str(s).split("-")
    try:
        return fnum(parts[0]), fnum(parts[1]) if len(parts) > 1 else fnum(parts[0])
    except Exception:
        return 0.0, 0.0


def fnum(v):
    """ESPN 里缺失值可能是 '-'"""
    try:
        return float(v)
    except Exception:
        return 0.0


def parse_espn(d, key):
    """把 ESPN 一个 seasonType 的数据转为 {year: row}"""
    out = {}
    cats = d.get("categories") or []
    if not cats:
        return out
    c = cats[0]
    labels = c.get("labels") or []
    pos = {l: i for i, l in enumerate(labels)}
    for s in c.get("statistics", []):
        try:
            year = int(s["season"]["year"])
            st = s["stats"]
        except Exception:
            continue
        fgm, fga = made_att(st[pos.get("FG", 3)])
        tpm, tpa = made_att(st[pos.get("3PT", 5)])
        ftm, fta = made_att(st[pos.get("FT", 7)])
        tm = SLUG2CODE.get(s.get("teamSlug", ""), (s.get("teamSlug") or "TOT").upper())
        def gv(label, dflt):
            return fnum(st[pos.get(label, dflt)])

        row = [
            year, tm, int(gv("GP", 0)), int(gv("GS", 1)),
            r1(gv("MIN", 2)), r1(fgm), r1(fga), r3(gv("FG%", 4) / 100),
            r1(tpm), r1(tpa), r3(gv("3P%", 6) / 100),
            r1(ftm), r1(fta), r3(gv("FT%", 8) / 100),
            r1(gv("OR", 9)), r1(gv("DR", 10)), r1(gv("REB", 11)),
            r1(gv("AST", 12)), r1(gv("STL", 14)), r1(gv("BLK", 13)),
            r1(gv("TO", 16)), r1(gv("PF", 15)), r1(gv("PTS", 17)),
        ]
        prev = out.get(year)
        if prev:      # 同赛季多队 → 合并为一行
            g1, g2 = prev[2], row[2]
            g = g1 + g2
            if g:
                merged = list(prev)
                for i in range(4, 23):
                    merged[i] = r1((prev[i] * g1 + row[i] * g2) / g) if i not in (7, 10, 13) \
                        else r3((prev[i] * g1 + row[i] * g2) / g)
                merged[2] = g
                merged[3] = prev[3] + row[3]
                merged[1] = "%s/%s" % (prev[1], row[1])
                out[year] = merged
        else:
            out[year] = row
    return out


espn_ok, espn_po = 0, 0
for f in glob.glob("cache75/*.json"):
    if os.path.basename(f) == "ids.json":
        continue
    d = json.load(open(f, encoding="utf-8"))
    name = d.get("name", "")
    key = norm(name)
    if key not in by_key:
        continue
    p = by_key[key]
    po = parse_espn(d.get("playoffs") or {}, "playoffs") if d.get("playoffs") else {}
    if po:
        espn_po += 1
        p["playoffs"] = po
    reg = parse_espn(d.get("regular") or {}, "regular") if d.get("regular") else {}
    if reg:
        espn_ok += 1
        for y, row in reg.items():
            if y not in p["regular"]:
                p["regular"][y] = row
print("ESPN 命中:", espn_ok, "有季后赛:", espn_po)

# ---------------- 5) 汇总 ----------------
def totals(rows):
    rows = list(rows.values())
    g = sum(r[2] for r in rows)
    if not g:
        return None
    def w(i):
        return sum(r[i] * r[2] for r in rows) / g
    fgm, fga = w(5), w(6)
    tpm, tpa = w(8), w(9)
    ftm, fta = w(11), w(12)
    return {
        "g": g, "mp": r1(w(4)), "pts": r1(w(22)), "reb": r1(w(16)),
        "ast": r1(w(17)), "stl": r1(w(18)), "blk": r1(w(19)), "tov": r1(w(20)),
        "fgp": r3(fgm / fga if fga else 0), "tpp": r3(tpm / tpa if tpa else 0),
        "ftp": r3(ftm / fta if fta else 0),
        "total_pts": int(sum(w(22) * r[2] for r in rows)),
    }


out = []
for p in roster:
    teams = []
    for rows in (p["regular"], p["playoffs"]):
        for r in rows.values():
            for t in str(r[1]).split("/"):
                if t and t not in teams and t != "TOT":
                    teams.append(t)
    rec = {
        "name": p["name"], "cn": p["cn"], "pos": p["pos"], "era": p["era"],
        "teams": teams,
        "regular": sorted(p["regular"].values(), key=lambda r: r[0]),
        "playoffs": sorted(p["playoffs"].values(), key=lambda r: r[0]),
        "total": {"regular": totals(p["regular"]), "playoffs": totals(p["playoffs"])},
    }
    out.append(rec)

out.sort(key=lambda x: -(x["total"]["regular"]["total_pts"] if x["total"]["regular"] else 0))

meta = {
    "teams": {k: list(v) for k, v in TEAM.items()},
    "fields": ["season", "tm", "g", "gs", "mp", "fg", "fga", "fgp", "tp", "tpa",
               "tpp", "ft", "fta", "ftp", "orb", "drb", "trb", "ast", "stl",
               "blk", "tov", "pf", "pts"],
}

js = "/* NBA 75 大巨星逐年数据 —— 由爬虫脚本自动生成 */\n"
js += "var NBA75_META = " + json.dumps(meta, ensure_ascii=False, separators=(",", ":")) + ";\n"
js += "var NBA75 = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
open("../js/data75.js", "w", encoding="utf-8").write(js)

print("写入 ../js/data75.js  球员数:", len(out))
print("文件大小: %.1f KB" % (len(js.encode("utf-8")) / 1024))
for nm in ["Michael Jordan", "LeBron James", "George Mikan", "Pete Maravich", "Stephen Curry"]:
    r = next((x for x in out if x["name"] == nm), None)
    if r:
        print("  %-18s 常规赛 %2d 季  季后赛 %2d 季  生涯 %s 分" %
              (nm, len(r["regular"]), len(r["playoffs"]),
               r["total"]["regular"]["total_pts"] if r["total"]["regular"] else "-"))

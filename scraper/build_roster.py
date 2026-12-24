# -*- coding: utf-8 -*-
"""
build_roster.py —— 构建球员名单
1) 历史球星：Seasons_Stats.csv 中生涯总得分 >= 10000
2) 现役球星：2024-25 或 2025-26 赛季场均得分 >= 12（来自 HF game logs）
输出 roster.json: [{name, source}]
"""
import json
import pandas as pd

RAW = "raw"

# ---------- 1. 历史球星（生涯总得分 >= 10000） ----------
ss = pd.read_csv(f"{RAW}/Seasons_Stats.csv")
ss["PTS"] = pd.to_numeric(ss["PTS"], errors="coerce").fillna(0)
career_pts = ss.groupby("Player")["PTS"].sum().sort_values(ascending=False)
hist = set(career_pts[career_pts >= 10000].index)
print("历史球星(生涯>=10000分):", len(hist))

# ---------- 2. 现役球星（近两季场均 >= 12 分） ----------
current = {}
for season in ["2025-26", "2024-25"]:
    gl = pd.read_parquet(f"{RAW}/game_logs_{season}.parquet")
    g = gl.groupby("player_name").agg(games=("pts", "size"), pts=("pts", "sum"))
    g["ppg"] = g["pts"] / g["games"]
    for name, row in g.iterrows():
        if row["games"] >= 20 and row["ppg"] >= 12:
            current[name] = max(current.get(name, 0), row["ppg"])
print("现役球星(场均>=12分):", len(current))

# ---------- 3. 合并 ----------
roster = {}
for name in hist:
    roster[name] = {"source": "hist"}
for name in current:
    roster.setdefault(name, {"source": "current"})
print("合计名单:", len(roster))

# 手动补充的传奇（部分老球星总得分略低但地位高）
extra = ["Magic Johnson", "Larry Bird", "Bob Cousy", "Jerry West", "Elgin Baylor",
         "Bill Russell", "George Mikan", "Pete Maravich", "Isiah Thomas",
         "Dennis Rodman", "Bill Walton", "Wes Unseld", "Dave Cowens", "Willis Reed",
         "Earl Monroe", "Nate Archibald", "Dave Bing", "Elvin Hayes", "Walt Frazier",
         "George Gervin", "Rick Barry", "Bob McAdoo", "Moses Malone"]
for name in extra:
    roster.setdefault(name, {"source": "legend"})

names = sorted(roster.keys())
json.dump([{"name": n, "source": roster[n]["source"]} for n in names],
          open("roster.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("roster.json 写入完成, 共", len(names), "人")

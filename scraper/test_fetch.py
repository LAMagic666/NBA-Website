# -*- coding: utf-8 -*-
"""测试：抓取单个球员的逐年数据"""
import requests, re
import pandas as pd
from io import StringIO

url = "https://www.basketball-reference.com/players/j/jordami01.html"
headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
html = requests.get(url, headers=headers, timeout=30).text

# BBR 把部分表格放在 HTML 注释里，先去掉注释标记
html_clean = re.sub(r"<!--|-->", "", html)

tables = pd.read_html(StringIO(html_clean))
print("表格数量:", len(tables))
for i, t in enumerate(tables[:8]):
    cols = list(t.columns)[:6]
    print(i, t.shape, cols)

# 元信息：身高体重等
m = re.search(r'<span class="poptip" data-tip="([^"]*)"', html)
print("meta-tip:", m.group(1) if m else None)

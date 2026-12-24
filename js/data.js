/* ============================================================
 * data.js —— NBA 历史传奇球星数据库
 * 知识点：JavaScript 变量、数组(Array 对象)、对象字面量、注释
 * ============================================================ */

// 球员数据数组：每个元素是一个对象
var players = [
  {
    id: "jordan",
    name: "Michael Jordan",
    cnName: "迈克尔·乔丹",
    team: "芝加哥公牛",
    position: "得分后卫",
    number: 23,
    years: "1984–2003",
    intro: "被誉为“篮球之神”，6 次总冠军、6 次 FMVP、5 次 MVP、10 次得分王，是 NBA 历史上最具影响力的球员。",
    honors: ["6× NBA总冠军", "6× 总决赛MVP", "5× 常规赛MVP", "10× 得分王", "14× 全明星", "1988 最佳防守球员"],
    regular: { gp: 1072, mpg: 38.3, pts: 30.1, reb: 6.2, ast: 5.3, fg: 49.7 },
    playoff: { gp: 179,  mpg: 41.8, pts: 33.4, reb: 6.4, ast: 5.7, fg: 48.7 }
  },
  {
    id: "kobe",
    name: "Kobe Bryant",
    cnName: "科比·布莱恩特",
    team: "洛杉矶湖人",
    position: "得分后卫",
    number: 24,
    years: "1996–2016",
    intro: "“黑曼巴”精神代言人，20 年一人一城的传奇，单场 81 分震古烁今，退役战狂砍 60 分完美谢幕。",
    honors: ["5× NBA总冠军", "2× 总决赛MVP", "1× 常规赛MVP", "2× 得分王", "18× 全明星", "单场81分"],
    regular: { gp: 1346, mpg: 36.1, pts: 25.0, reb: 5.2, ast: 4.7, fg: 44.7 },
    playoff: { gp: 220,  mpg: 39.3, pts: 25.6, reb: 5.1, ast: 4.7, fg: 44.8 }
  },
  {
    id: "lebron",
    name: "LeBron James",
    cnName: "勒布朗·詹姆斯",
    team: "洛杉矶湖人",
    position: "小前锋",
    number: 23,
    years: "2003–至今",
    intro: "NBA 历史总得分王，首位达成“411 工程”（4万分+1万篮板+1万助攻）的球员，全能打法的定义者。",
    honors: ["4× NBA总冠军", "4× 总决赛MVP", "4× 常规赛MVP", "历史总得分王", "20× 全明星", "411工程"],
    regular: { gp: 1492, mpg: 38.0, pts: 27.1, reb: 7.5, ast: 7.4, fg: 50.6 },
    playoff: { gp: 287,  mpg: 41.3, pts: 28.4, reb: 9.0, ast: 7.2, fg: 49.7 }
  },
  {
    id: "kareem",
    name: "Kareem Abdul-Jabbar",
    cnName: "卡里姆·贾巴尔",
    team: "洛杉矶湖人",
    position: "中锋",
    number: 33,
    years: "1969–1989",
    intro: "“天勾”绝技无人能防，6 次 MVP 历史第一，曾长期保持历史总得分纪录，职业生涯长达 20 个赛季。",
    honors: ["6× NBA总冠军", "2× 总决赛MVP", "6× 常规赛MVP", "2× 得分王", "19× 全明星", "历史出场数前列"],
    regular: { gp: 1560, mpg: 36.8, pts: 24.6, reb: 11.2, ast: 3.6, fg: 55.9 },
    playoff: { gp: 237,  mpg: 36.6, pts: 24.3, reb: 10.5, ast: 3.2, fg: 53.3 }
  },
  {
    id: "magic",
    name: "Magic Johnson",
    cnName: "埃尔文·约翰逊",
    team: "洛杉矶湖人",
    position: "控球后卫",
    number: 32,
    years: "1979–1996",
    intro: "“魔术师”开创了 Showtime 时代，2.06 米的控球后卫，新秀赛季总决赛客串中锋夺冠并当选 FMVP。",
    honors: ["5× NBA总冠军", "3× 总决赛MVP", "3× 常规赛MVP", "4× 助攻王", "12× 全明星", "Showtime 核心"],
    regular: { gp: 906, mpg: 36.7, pts: 19.5, reb: 7.2, ast: 11.2, fg: 52.0 },
    playoff: { gp: 190, mpg: 39.7, pts: 19.5, reb: 7.7, ast: 12.3, fg: 50.6 }
  },
  {
    id: "bird",
    name: "Larry Bird",
    cnName: "拉里·伯德",
    team: "波士顿凯尔特人",
    position: "小前锋",
    number: 33,
    years: "1979–1992",
    intro: "“大鸟”伯德，垃圾话与关键球的艺术大师，连续三年蝉联 MVP（1984–1986），80 年代黄绿大战的主角。",
    honors: ["3× NBA总冠军", "2× 总决赛MVP", "3× 常规赛MVP(三连)", "12× 全明星", "3× 三分大赛冠军", "50-40-90 俱乐部"],
    regular: { gp: 897, mpg: 38.4, pts: 24.3, reb: 10.0, ast: 6.3, fg: 49.6 },
    playoff: { gp: 164, mpg: 42.0, pts: 23.8, reb: 10.3, ast: 6.5, fg: 47.2 }
  },
  {
    id: "duncan",
    name: "Tim Duncan",
    cnName: "蒂姆·邓肯",
    team: "圣安东尼奥马刺",
    position: "大前锋",
    number: 21,
    years: "1997–2016",
    intro: "“石佛”是历史第一大前锋，19 年坚守马刺，以 45 度打板跳投和教科书般的防守站位著称。",
    honors: ["5× NBA总冠军", "3× 总决赛MVP", "2× 常规赛MVP", "15× 全明星", "15× 最佳防守阵容", "千胜先生"],
    regular: { gp: 1392, mpg: 34.0, pts: 19.0, reb: 10.8, ast: 3.0, fg: 50.6 },
    playoff: { gp: 251,  mpg: 37.3, pts: 20.6, reb: 11.4, ast: 3.0, fg: 50.1 }
  },
  {
    id: "shaq",
    name: "Shaquille O'Neal",
    cnName: "沙奎尔·奥尼尔",
    team: "洛杉矶湖人",
    position: "中锋",
    number: 34,
    years: "1992–2011",
    intro: "“大鲨鱼”是史上最具统治力的中锋之一，三连冠时期场均 30+13，扣碎篮板的画面成为时代记忆。",
    honors: ["4× NBA总冠军", "3× 总决赛MVP(三连)", "1× 常规赛MVP", "2× 得分王", "15× 全明星", "历史得分前十"],
    regular: { gp: 1207, mpg: 34.7, pts: 23.7, reb: 10.9, ast: 2.5, fg: 58.2 },
    playoff: { gp: 216,  mpg: 37.5, pts: 24.3, reb: 11.6, ast: 2.7, fg: 56.3 }
  }
];

// 球队数据数组
var teams = [
  { name: "波士顿凯尔特人", en: "Boston Celtics",    founded: 1946, titles: 18, division: "大西洋赛区", arena: "TD 花园球馆",     star: "拉里·伯德" },
  { name: "洛杉矶湖人",     en: "Los Angeles Lakers", founded: 1947, titles: 17, division: "太平洋赛区", arena: "Crypto.com 球馆", star: "魔术师约翰逊" },
  { name: "金州勇士",       en: "Golden State Warriors", founded: 1946, titles: 7, division: "太平洋赛区", arena: "大通中心",  star: "斯蒂芬·库里" },
  { name: "芝加哥公牛",     en: "Chicago Bulls",      founded: 1966, titles: 6, division: "中部赛区",   arena: "联合中心",       star: "迈克尔·乔丹" },
  { name: "圣安东尼奥马刺", en: "San Antonio Spurs",  founded: 1967, titles: 5, division: "西南赛区",   arena: "弗罗斯特银行中心", star: "蒂姆·邓肯" },
  { name: "迈阿密热火",     en: "Miami Heat",         founded: 1988, titles: 3, division: "东南赛区",   arena: "卡西亚中心",     star: "德怀恩·韦德" }
];

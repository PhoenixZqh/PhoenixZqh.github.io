#!/usr/bin/env node
/* 紫云阁回归测试：node assets/apps/fortune/test/verify.mjs */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const APP = path.resolve(HERE, "..");
const ROOT = path.resolve(APP, "../../..");
const V = "?v=9";

const bazi = await import(`../engine/baziCore.js${V}`);
const solar = await import(`../engine/solarTime.js${V}`);
const nameCore = await import(`../engine/nameCore.js${V}`);
const life = await import(`../engine/lifeReport.js${V}`);
const yijing = await import(`../engine/yijingCore.js${V}`);
const fengshui = await import(`../engine/fengshuiCore.js${V}`);
const aiMaster = await import(`../engine/aiMaster.js${V}`);

let pass = 0;
const fails = [];
function ok(cond, msg) {
  if (cond) pass++;
  else fails.push(msg);
}
function eq(a, b, msg) {
  ok(JSON.stringify(a) === JSON.stringify(b), `${msg}（期望 ${JSON.stringify(b)}，实际 ${JSON.stringify(a)}）`);
}
function bt(y, m, d, h, mi, extra = {}) {
  return bazi.computeBazi({ y, m, d, h, mi, gender: "male", longitude: 120, trueSolar: false, dstEnabled: false, ...extra });
}
function th(fn, includes, msg) {
  try { fn(); fails.push(msg + "（未抛错）"); }
  catch (e) { ok(String(e.message).includes(includes), `${msg}（实际错误：${e.message}）`); }
}

/* 1. 基准日与历史 Bug 修复 */
{
  const r = bt(2000, 1, 1, 12, 0);
  eq(r.pillars[2].ganzhi, "戊午", "2000-01-01 12:00 日柱应为戊午");
  const r2 = bt(2000, 1, 1, 2, 30);
  eq(r2.pillars[3].ganzhi, "癸丑", "2000-01-01 02:30 时柱应为癸丑");
  const s1 = bt(2000, 1, 1, 23, 30, { ziHourSect: 1 });
  const s2 = bt(2000, 1, 1, 23, 30, { ziHourSect: 2 });
  eq([s1.pillars[2].ganzhi, s1.pillars[3].ganzhi], ["己未", "甲子"], "23:30 早子时（sect1）应为己未/甲子");
  eq([s2.pillars[2].ganzhi, s2.pillars[3].ganzhi], ["戊午", "甲子"], "23:30 晚子时（sect2）应为戊午/甲子");
  const pairs = [["甲", "戊", "偏财"], ["甲", "己", "正财"], ["甲", "庚", "七杀"], ["甲", "辛", "正官"], ["甲", "丙", "食神"], ["甲", "丁", "伤官"]];
  for (const [d, o, want] of pairs) eq(bazi.tenGod(d, o), want, `十神 ${d}见${o} 应为 ${want}`);
  th(() => bt(2020, 2, 30, 12, 0), "公历日期无效", "2020-02-30 应抛中文日期错误");
  th(() => bt(1899, 12, 31, 12, 0), "1900–2100", "1899 年应抛中文年份越界错误");
  th(() => bt(2101, 1, 1, 12, 0), "1900–2100", "2101 年应抛中文年份越界错误");
}

/* 2. 起运金标准（对齐 tyme 原值，关闭夏令时校正） */
{
  const r = bt(1990, 5, 15, 8, 0);
  eq([r.childLimit.years, r.childLimit.months, r.childLimit.days], [7, 3, 23], "起运应为 7 年 3 月 23 天");
  eq(r.childLimit.startDate, "1997-09-08", "起运日应为 1997-09-08");
}

/* 3. 全局状态隔离 */
{
  const a = bt(1988, 3, 8, 21, 10, { ziHourSect: 2 });
  bt(1988, 3, 8, 21, 10, { ziHourSect: 1 });
  const b = bt(1988, 3, 8, 21, 10, { ziHourSect: 2 });
  eq(b, a, "sect2 → sect1 → sect2 两次结果应完全一致");
}

/* 4. 真太阳时与双口径 */
{
  eq(Math.round(solar.longitudeOffsetMinutes(87.6) * 10) / 10, -129.6, "乌鲁木齐经度差应为 −129.6 分钟");
  eq(Math.round((solar.longitudeOffsetMinutes(87.6) - solar.longitudeOffsetMinutes(116.4)) * 10) / 10, -115.2, "相对北京经度差应约 −115 分钟");
  const st = { y: 2000, m: 1, d: 1, h: 0, mi: 30, s: 0 };
  const ts = solar.trueSolarTime(st, 87.6);
  eq(ts.d, 31, "乌鲁木齐真太阳时跨零点应退回前一日");
  eq(ts.m, 12, "跨零点应退回 12 月");
  const lichun = solar.solarTermTime(2024, "立春");
  const after = solar.shiftMinutes(lichun, 3);
  const withTs = bt(after.y, after.m, after.d, after.h, after.mi, { longitude: 75, trueSolar: true });
  const noTs = bt(after.y, after.m, after.d, after.h, after.mi, { longitude: 75, trueSolar: false });
  eq([withTs.pillars[0].ganzhi, withTs.pillars[1].ganzhi], [noTs.pillars[0].ganzhi, noTs.pillars[1].ganzhi],
    "跨交节真太阳时用例中年柱、月柱不应随真太阳时改变");
  ok(withTs.calendarInfo.trueSolarTime !== withTs.calendarInfo.stdTime, "真太阳时案例应产生时间偏移");
}

/* 5. 夏令时 */
{
  const on = bt(1988, 7, 1, 1, 30, { dstEnabled: true });
  eq(on.calendarInfo.dst.applied, true, "1988-07-01 01:30 应判定落入夏令时并校正");
  eq(on.calendarInfo.stdTime, "1988-07-01 00:30", "夏令时应扣 60 分钟");
  const off = bt(1988, 7, 1, 1, 30, { dstEnabled: false });
  ok(on.pillars[3].ganzhi !== off.pillars[3].ganzhi, "夏令时校正后时柱应发生变化");
  const no = bt(1988, 10, 1, 1, 30, { dstEnabled: true });
  eq(no.calendarInfo.dst.inRange, false, "1988-10-01 01:30 不应判定为夏令时");
  // 默认路径（未显式关闭夏令时）应自动应用 1990 夏令时校正
  const def = bazi.computeBazi({ y: 1990, m: 5, d: 15, h: 8, mi: 0, gender: "male", longitude: 120, trueSolar: false });
  eq([def.childLimit.years, def.childLimit.months, def.childLimit.days], [7, 3, 28], "1990-05-15 08:00 默认夏令时起运应为 7 年 3 月 28 天");
  eq(def.childLimit.startDate, "1997-09-13", "1990-05-15 08:00 默认夏令时起运日应为 1997-09-13");
}

/* 5b. 换时辰临界（23:02 距前一个奇数整点 2 分钟） */
{
  eq(solar.minutesToZiBoundary({ h: 23, mi: 2, s: 0 }), 2, "23:02 距换时辰应为 2 分钟");
  const r = bt(2000, 1, 1, 23, 2);
  eq(r.calendarInfo.critical, true, "23:02 应标记为换时辰临界");
}

/* 6. 交节临界与农历边界 */
{
  const t = solar.solarTermTime(2024, "立春");
  const before = solar.shiftMinutes(t, -0.5);
  const after = solar.shiftMinutes(t, 0.5);
  const rb = bt(before.y, before.m, before.d, before.h, before.mi, { s: before.s });
  const ra = bt(after.y, after.m, after.d, after.h, after.mi, { s: after.s });
  ok(rb.pillars[0].ganzhi !== ra.pillars[0].ganzhi || rb.pillars[1].ganzhi !== ra.pillars[1].ganzhi, "立春前后年/月柱应切换");
  ok(rb.calendarInfo.critical && ra.calendarInfo.critical, "立春 ±30 秒应标记临界");
  const ld = solar.solarToLunar({ y: 2020, m: 5, d: 23, h: 12, mi: 0 });
  eq([ld.m, ld.d, ld.isLeap], [4, 1, true], "2020-05-23 应为闰四月初一");
  th(() => solar.validateLunarInput(2021, 4, true, 1), "闰", "2021 闰四月应抛中文错误");
  th(() => solar.validateLunarInput(2020, 4, true, 30), "29 天", "闰四月三十应抛中文日期错误");
  const b1900 = solar.lunarToSolar(1900, 1, false, 1);
  const b2100 = solar.lunarToSolar(2100, 12, false, 1);
  ok(b1900.y === 1900 && b2100.y >= 2100, "1900 正月与 2100 腊月边界应可解析");
  ok(bt(b1900.y, b1900.m, b1900.d, 12, 0).pillars.length === 4, "1900 边界排盘应成功");
  ok(bt(2100, 1, 1, 12, 0).pillars.length === 4, "2100 排盘应成功");
}

/* 7. 四柱交叉对拍（lunar-javascript，≥2000 例） */
{
  let LunarSolar;
  try {
    const req = createRequire(import.meta.url);
    const candidates = [process.env.LUNAR_JS, path.join(process.env.BUILD_DIR || "/tmp/zyg-build", "node_modules/lunar-javascript")];
    let mod = null;
    for (const c of candidates) { if (c && fs.existsSync(c)) { mod = req(c); break; } }
    if (!mod) mod = req("lunar-javascript");
    LunarSolar = mod.Solar;
  } catch {
    fails.push("未找到 lunar-javascript；请设置 BUILD_DIR 或 LUNAR_JS 指向其安装目录");
  }
  if (LunarSolar) {
    const rnd = (() => { let s = 20261207; return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();
    let diff = 0;
    const N = 2000;
    for (let i = 0; i < N; i++) {
      const y = 1901 + Math.floor(rnd() * 199);
      const m = 1 + Math.floor(rnd() * 12);
      const d = 1 + Math.floor(rnd() * 28);
      const h = Math.floor(rnd() * 23);
      const mi = Math.floor(rnd() * 60);
      const mine = bt(y, m, d, h, mi);
      const e = LunarSolar.fromYmdHms(y, m, d, h, mi, 0).getLunar().getEightChar();
      const theirs = [e.getYear(), e.getMonth(), e.getDay(), e.getTime()];
      const ours = mine.pillars.map((p) => p.ganzhi);
      if (JSON.stringify(theirs) !== JSON.stringify(ours)) {
        diff++;
        if (diff <= 3) fails.push(`交叉对拍不一致 ${y}-${m}-${d} ${h}:${mi} 本地 ${ours} / lunar-javascript ${theirs}`);
      }
    }
    ok(diff === 0, `交叉对拍 ${N} 例应 0 不一致（实际 ${diff}）`);
  }
}

/* 8. 康熙字库金标准 */
{
  const gold = {
    刘: [15, "金"], 张: [11, "木"], 王: [4, "金"], 欧: [15, "土"], 阳: [17, "金"],
    诸: [16, "土"], 葛: [15, "木"], 淼: [12, "水"], 鑫: [24, "金"], 李: [7, "木"],
    明: [8, "火"], 陈: [16, "土"], 周: [8, "金"], 吴: [7, "金"], 郑: [19, "水"],
    赵: [14, "火"], 钱: [16, "金"], 孙: [10, "水"], 杨: [13, "木"], 黄: [12, "木"],
    林: [8, "木"], 徐: [10, "水"], 胡: [11, "木"], 朱: [6, "木"], 高: [10, "水"],
    何: [7, "金"], 郭: [15, "土"], 马: [10, "水"], 罗: [20, "水"], 梁: [11, "木"]
  };
  let bad = [];
  for (const [ch, [s, e]] of Object.entries(gold)) {
    const got = nameCore.kangxiOf(ch);
    if (!got || got.strokes !== s || got.element !== e) bad.push(`${ch}期望${s}${e}实际${got ? got.strokes + got.element : "无"}`);
  }
  ok(bad.length === 0, "30 字康熙金标准应全部准确：" + bad.join("，"));
  const unknown = nameCore.analyzeName("李𠮷", bt(2000, 1, 1, 12, 0));
  ok(unknown.valid === false && unknown.unknownChars.includes("𠮷"), "生僻字应进入 unknownChars 且不崩溃");
  // 数字字五行回归：一二木、三四火、五六土、七八金、九十水
  for (const [ch, e] of Object.entries({ 三: "火", 五: "土", 十: "水" })) {
    const g = nameCore.kangxiOf(ch);
    ok(g && g.element === e, `数字字 ${ch} 五行应为 ${e}（实际 ${g && g.element}）`);
  }
  // kRSUnicode 多部首/带标记字的笔画回归
  const strokes = { 万: 15, 琉: 12, 卿: 12, 滋: 14, 巡: 10, 蒸: 16, 迁: 19 };
  const badS = [];
  for (const [ch, s] of Object.entries(strokes)) {
    const g = nameCore.kangxiOf(ch);
    if (!g || g.strokes !== s) badS.push(`${ch}期望${s}实际${g ? g.strokes : "无"}`);
  }
  ok(badS.length === 0, "多部首字笔画应修正：" + badS.join("，"));
}

/* 9. 体积、gzip 与 ?v=9 一致性 */
{
  const DIRS = [path.join(APP, "vendor"), path.join(APP, "data"), path.join(APP, "engine")];
  const FILES = ["index.html", "style.css", "app.js"];
  const all = [];
  function walk(p) {
    if (!fs.existsSync(p)) return;
    const st = fs.statSync(p);
    if (st.isDirectory()) for (const f of fs.readdirSync(p)) walk(path.join(p, f));
    else if (!/\.md$/.test(p) || path.basename(p) !== "README.md") all.push(p);
  }
  for (const d of DIRS) walk(d);
  for (const f of FILES) if (fs.existsSync(path.join(APP, f))) all.push(path.join(APP, f));
  let total = 0, gz = 0;
  const sub = { vendor: 0, data: 0, self: 0 };
  for (const f of all) {
    const buf = fs.readFileSync(f);
    total += buf.length;
    gz += zlib.gzipSync(buf, { level: 9 }).length;
    if (f.includes("/vendor/")) sub.vendor += buf.length;
    else if (f.includes("/data/")) sub.data += buf.length;
    else sub.self += buf.length;
  }
  ok(total <= 465 * 1024, `部署总磁盘应 ≤465KB（实际 ${(total / 1024).toFixed(1)}KB）`);
  ok(gz <= 170 * 1024, `部署 gzip 应 ≤170KB（实际 ${(gz / 1024).toFixed(1)}KB）`);
  ok(sub.vendor <= 230 * 1024, `vendor 应 ≤230KB（实际 ${(sub.vendor / 1024).toFixed(1)}KB）`);
  ok(sub.data <= 60 * 1024, `data 应 ≤60KB（实际 ${(sub.data / 1024).toFixed(1)}KB）`);
  ok(sub.self <= 190 * 1024, `自写代码应 ≤190KB（实际 ${(sub.self / 1024).toFixed(1)}KB）`);

  const badV = [];
  for (const f of all) {
    if (/\.(md|txt)$/.test(f)) continue;
    const txt = fs.readFileSync(f, "utf8");
    for (const m of txt.matchAll(/\?v=(\d+)/g)) if (m[1] !== "9") badV.push(`${path.basename(f)}: ?v=${m[1]}`);
    for (const m of txt.matchAll(/from\s+["'](\.[^"']+)["']/g)) if (!m[1].endsWith("?v=9")) badV.push(`${path.basename(f)}: import ${m[1]} 缺 ?v=9`);
  }
  ok(badV.length === 0, "fortune 内全部 ?v= 与 import 应为 ?v=9：" + badV.slice(0, 5).join("；"));

  const main = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ok(main.includes("assets/apps/fortune/index.html?v=9"), "主站 PROJECTS 应引用 fortune/index.html?v=9");
  ok(main.includes('"紫云阁"'), "主站卡片应改名紫云阁");
  const html = fs.readFileSync(path.join(APP, "index.html"), "utf8");
  ok(!/user-scalable=no/.test(html), "viewport 不应包含 user-scalable=no");
  ok(/<script type="module" src="app\.js\?v=9"><\/script>/.test(html), "页面应只有 app.js?v=9 模块入口");
  ok(!/(src|href)="https?:\/\//.test(html), "页面不应外链 CDN");
}

/* 10. v5 阶段运势预测与大白话四维 */
{
  const a = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  const b = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  eq(a.liuyue.length, 12, "流月应返回 12 个月");
  eq([a.liuyue[0].label, a.liuyue[0].ganzhi], ["2026年12月", "庚子"], "流月首月应为 2026年12月庚子");
  eq([a.liuyue[1].label, a.liuyue[1].ganzhi], ["2027年1月", "辛丑"], "流月次月应为 2027年1月辛丑");
  eq(JSON.stringify(a.liuyue), JSON.stringify(b.liuyue), "同一 refDate 的流月结果应完全一致");
  eq(a.currentDayun.status, "active", "2026 年应处于某步大运中");
  eq(a.currentDayun.stepIndex, 3, "1990-05-15 出生在 2026 年应处于第 3 步大运");
  eq(a.liunian[0].isCurrent, true, "流年首年应标记为今年");

  const rep = life.buildReport(a, null);
  eq(rep.forecast.months12.length, 12, "forecast.months12 应含 12 个月");
  eq(rep.forecast.years5.length, 5, "forecast.years5 应含 5 年");
  eq(rep.forecast.dayunNotes.length, 10, "forecast.dayunNotes 应含 10 步大运");
  ok(Boolean(rep.forecast.overview && rep.forecast.currentStage && rep.forecast.currentStage.text), "forecast 概览与当前阶段应非空");
  ok(rep.forecast.months12.every((m) => m.theme && m.details.career && m.details.wealth && m.details.love && m.details.health && m.doTip && m.avoidTip), "每月应含主题、四维白话与宜忌");
  ok(rep.forecast.years5.every((y) => y.theme && y.plainForecast && y.tags.length), "每年应含主题、白话预测与标签");
  ok(!JSON.stringify(rep).includes("symbolic"), "四维与运势文本不应出现英文词 symbolic");
  for (const k of rep.order) {
    const d = rep[k];
    ok(d.headline && d.plainSummary && d.highlights.length && d.actionableTips.length && d.baziEvidence.length, `${k} 应含大白话字段与命盘依据`);
  }
}

/* 11. v6：八宅命卦金标准（《八宅明镜》跨世纪公式） */
{
  const G = [
    [1980, "male", "坤", 2, "西四命"], [1980, "female", "巽", 4, "东四命"],
    [1990, "male", "坎", 1, "东四命"], [1990, "female", "艮", 8, "西四命"],
    [1985, "male", "乾", 6, "西四命"], [1985, "female", "离", 9, "东四命"],
    [2000, "male", "离", 9, "东四命"], [2000, "female", "乾", 6, "西四命"],
    [2001, "male", "艮", 8, "西四命"], [2001, "female", "兑", 7, "西四命"]
  ];
  let bad = [];
  for (const [y, g, palace, n, type] of G) {
    const r = fengshui.mingGua(y, g);
    if (r.palace !== palace || r.n !== n || r.type !== type) bad.push(`${y}${g}期望${palace}${n}${type}实际${r.palace}${r.n}${r.type}`);
  }
  ok(bad.length === 0, "八宅命卦 10 组金标准应全部命中：" + bad.join("，"));

  /* 立春前出生按上一年命理年 */
  eq(fengshui.lifeYearOf({ y: 1990, m: 1, d: 20, h: 12, mi: 0 }), 1989, "1990-01-20（立春前）命理年应为 1989");
  eq(fengshui.lifeYearOf({ y: 1990, m: 5, d: 15, h: 12, mi: 0 }), 1990, "1990-05-15（立春后）命理年应为 1990");
  const beforeLc = bt(1990, 1, 20, 12, 0);
  const fsBefore = fengshui.computeFengshui(beforeLc);
  eq(fsBefore.gua.palace, fengshui.mingGua(1989, "male").palace, "立春前出生男命命卦应按 1989 计算");

  /* 四吉四凶方位完整且不重复 */
  const fs = fengshui.computeFengshui(bt(1990, 5, 15, 8, 0));
  eq(fs.lucky.map((x) => x.star), ["生气", "天医", "延年", "伏位"], "四吉方顺序应为 生气/天医/延年/伏位");
  eq(fs.unlucky.map((x) => x.star), ["祸害", "六煞", "五鬼", "绝命"], "四凶方顺序应为 祸害/六煞/五鬼/绝命");
  const dirs = [...fs.lucky, ...fs.unlucky].map((x) => x.direction);
  ok(new Set(dirs).size === 8, "八宅八方应互不重复（实际 " + new Set(dirs).size + " 个）");
  ok(["东四命", "西四命"].includes(fs.type), "八宅类型应为东四命或西四命");
  ok(Boolean(fs.advice.office && fs.advice.sleep && fs.advice.love && fs.advice.avoid && fs.advice.color), "八宅建议应含办公/睡眠/感情/避忌/色彩");
}

/* 12. v6：周易 64 卦完整性、变卦翻转与确定性 */
{
  eq(yijing.HEXAGRAMS.length, 64, "64 卦表应含 64 条");
  eq(new Set(yijing.HEXAGRAMS.map((h) => h.bits)).size, 64, "64 卦二进制键应全部唯一");
  eq(new Set(yijing.HEXAGRAMS.map((h) => h.n)).size, 64, "64 卦序号应全部唯一");
  ok(yijing.HEXAGRAMS.every((h) => h.symbol && h.judgment && h.plain && h.advice && h.bits.length === 6), "每卦应含卦象符号、卦辞、白话与锦囊");
  eq(yijing.HEXAGRAMS[0].symbol, "䷀", "第 1 卦应为乾 ䷀");
  eq(yijing.HEXAGRAMS[63].symbol, "䷿", "第 64 卦应为未济 ䷿");

  const b = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  const y1 = yijing.computeYijing(b, "2026-12-07");
  const y2 = yijing.computeYijing(bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" }), "2026-12-07");
  eq(JSON.stringify(y1), JSON.stringify(y2), "同一命盘的周易起卦结果应完全一致");
  ok(y1.main.ben && y1.main.changed && y1.main.changed.bits !== y1.main.ben.bits, "变卦应与本卦不同（动爻必翻转）");
  const flipAt = 6 - y1.main.yao;
  const expectBits = y1.main.ben.bits.slice(0, flipAt) + (y1.main.ben.bits[flipAt] === "1" ? "0" : "1") + y1.main.ben.bits.slice(flipAt + 1);
  eq(y1.main.changed.bits, expectBits, "变卦二进制应为动爻翻转结果");
  ok(y1.main.yao >= 1 && y1.main.yao <= 6, "动爻应在 1–6 之间");
  eq(y1.valueYear.year, 2026, "值年卦年份应为 2026");
  ok(Boolean(y1.valueYear.ben && y1.valueYear.changed), "值年卦应含本卦与变卦");
}

/* 13. v6：子平格局与穷通宝鉴调候 */
{
  const winter = bt(1985, 12, 20, 6, 0);
  const summer = bt(1985, 7, 20, 12, 0);
  eq(winter.tiaohou.season, "冬", "12 月生人调候季节应为冬");
  ok(winter.tiaohou.label.includes("寒"), "冬季生人调候应标注寒湿（实际 " + winter.tiaohou.label + "）");
  eq(summer.tiaohou.season, "夏", "7 月生人调候季节应为夏");
  ok(summer.tiaohou.label.includes("燥") || summer.tiaohou.label.includes("炎"), "夏季生人调候应标注炎燥（实际 " + summer.tiaohou.label + "）");

  const samples = [
    [1972, 3, 8, 6, 20, "male"], [1985, 11, 2, 23, 40, "female"], [1993, 7, 19, 14, 5, "male"],
    [1968, 1, 25, 9, 15, "female"], [2001, 9, 30, 20, 50, "male"], [1979, 6, 12, 3, 10, "female"],
    [1990, 5, 15, 8, 0, "male"], [1996, 2, 29, 17, 30, "female"], [1958, 12, 3, 11, 45, "male"],
    [1983, 4, 21, 22, 10, "female"], [2004, 8, 7, 5, 55, "male"], [1975, 10, 16, 13, 25, "female"],
    [1988, 2, 14, 19, 35, "male"], [1999, 12, 25, 7, 5, "female"], [1962, 9, 9, 15, 50, "male"],
    [2010, 3, 3, 10, 0, "female"], [1977, 5, 28, 1, 15, "male"], [1994, 11, 11, 18, 45, "female"],
    [1966, 7, 7, 12, 30, "male"], [1986, 4, 4, 4, 20, "female"]
  ];
  const built = samples.map(([y, m, d, h, mi, g]) => {
    const bz = bazi.computeBazi({ y, m, d, h, mi, gender: g, longitude: 120, trueSolar: false, dstEnabled: false, refDate: "2026-12-07" });
    return { bz, rep: life.buildReport(bz, null), yj: yijing.computeYijing(bz, "2026-12-07"), fs: fengshui.computeFengshui(bz) };
  });
  const patternSet = new Set(built.map((x) => x.bz.pattern.label));
  ok(patternSet.size >= 6, "20 人应命中 ≥6 种不同子平格局（实际 " + patternSet.size + "：" + [...patternSet].join("/") + "）");
  ok(built.every((x) => x.bz.pattern.key && x.bz.pattern.classic && x.bz.pattern.reason), "每个格局应含 key/典籍出处/判定依据");
  ok(built.every((x) => x.bz.auditTrail.some((a) => a.title === "子平格局")), "auditTrail 应含子平格局条目");
  ok(built.every((x) => x.bz.auditTrail.some((a) => a.title === "穷通宝鉴调候")), "auditTrail 应含穷通宝鉴调候条目");
  ok(built.every((x) => x.bz.auditTrail.some((a) => a.title === "日主本性")), "auditTrail 应含日主本性条目");

  /* 20 人差异度硬性防雷同断言 */
  for (const k of ["health", "wealth", "career", "marriage"]) {
    const scores = built.map((x) => x.rep[k].score);
    const spread = Math.max(...scores) - Math.min(...scores);
    ok(spread >= 25, `${k} 20 人分数极差应 ≥25（实际 ${spread}：${Math.min(...scores)}–${Math.max(...scores)}）`);
    const heads = new Set(built.map((x) => x.rep[k].headline));
    ok(heads.size >= 8, `${k} 唯一标题应 ≥8 种（实际 ${heads.size}）`);
    const tips = new Set(built.map((x) => JSON.stringify(x.rep[k].actionableTips)));
    ok(tips.size >= 10, `${k} 唯一建议组应 ≥10 种（实际 ${tips.size}）`);
  }
  ok(new Set(built.map((x) => x.yj.main.ben.name)).size >= 12, "20 人本命卦唯一数应 ≥12 种（实际 " + new Set(built.map((x) => x.yj.main.ben.name)).size + "）");
  const fsTypes = new Set(built.map((x) => x.fs.type));
  ok(fsTypes.has("东四命") && fsTypes.has("西四命"), "20 人八宅应同时覆盖东四命与西四命（实际 " + [...fsTypes].join("/") + "）");

  ok(!JSON.stringify(built.map((x) => x.rep)).includes("symbolic"), "v6 文本不应出现英文词 symbolic");
  ok(built.every((x) => x.rep.patternBadges && x.rep.patternBadges.length >= 3), "四维应带格局徽章（≥3 个标签）");
}

/* 14. v7：过去 5 年流年回溯与 BYOK AI 大师引擎 */
{
  const bz = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  eq(bz.pastLiunian.length, 5, "过去 5 年流年应返回 5 条（2021–2025）");
  eq(bz.pastLiunian.map((x) => x.year), [2021, 2022, 2023, 2024, 2025], "过去 5 年应按 2021–2025 升序");
  eq(bz.pastLiunian[3].ganzhi, "甲辰", "2024 年流年干支应为甲辰");
  const baby = bt(2025, 6, 1, 12, 0, { refDate: "2026-12-07" });
  eq(baby.pastLiunian.map((x) => x.year), [2025], "2025 年出生者过去流年不应早于出生年");

  const rep = life.buildReport(bz, nameCore.analyzeName("欧阳明", bz));
  const yj = yijing.computeYijing(bz, "2026-12-07");
  const fsRes = fengshui.computeFengshui(bz);
  const ctx = aiMaster.buildChartContext({ bazi: bz, nameResult: nameCore.analyzeName("欧阳明", bz), report: rep, yijing: yj, fengshui: fsRes, city: { label: "北京 · 北京市", lon: 116.41 } });
  ok(ctx.includes("过去 5 年流年") && ctx.includes("甲辰") && ctx.includes("比劫夺财") && ctx.includes("欧阳明"), "AI 命盘上下文应完整包含四柱、格局、过去5年流年与姓名");
  const copyP = aiMaster.buildCopyPrompt({ bazi: bz, nameResult: nameCore.analyzeName("欧阳明", bz), report: rep, yijing: yj, fengshui: fsRes, city: null });
  ok(copyP.includes("前事回溯验证") && copyP.includes("绝对信任输入盘面"), "复制提示词应包含系统铁律与前事回溯指令");
  ok(aiMaster.AI_PROVIDERS.length >= 6 && aiMaster.AI_TOPICS.length === 4 && aiMaster.FOLLOWUP_CHIPS.length >= 4, "AI 预设服务商/专题/快捷追问应完备");

  // 安全 Markdown 渲染：严格防 XSS
  const xss = aiMaster.renderSafeMarkdown('## 标题\n- **重点** <img src=x onerror="alert(1)"><script>evil()</script>\n| 年 | 事 |\n|---|---|\n| 2024 | 变动 |');
  ok(!xss.includes("<img") && !xss.includes("<script>") && xss.includes("&lt;img") && xss.includes("<strong>重点</strong>") && xss.includes("<table>"), "Markdown 渲染必须严格转义 HTML 防 XSS 且支持表格");

  // SSE 流式分片解析
  const sseRaw = 'data: {"choices":[{"delta":{"reasoning_content":"先看月令"}}]}\n\ndata: {"choices":[{"delta":{"content":"**结论**："}}]}\ndata: {"choices":[{"delta":{"content":"2024年有变动"}}]}\ndata: [DONE]\n';
  const parsed = aiMaster.parseSseChunk(sseRaw);
  eq(parsed.reasoning, "先看月令", "SSE 应正确解析 reasoning_content");
  eq(parsed.delta, "**结论**：2024年有变动", "SSE 应正确拼接 content 分片");
  eq(parsed.done, true, "SSE 遇到 [DONE] 应标记结束");
}

/* 15. v8：一简多繁姓氏本字康熙笔画修正 + 四维评分透明拆解 */
{
  const bz = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  const zqh = nameCore.analyzeName("占启航", { favorable: { yong: "土", xi: "金", ji: "水" } });
  eq(zqh.chars[0].strokes, 5, "姓氏「占」应按本字 5 画（不误转佔 7 画）");
  eq(zqh.chars[0].source, "姓氏本字", "姓氏「占」来源应标明姓氏本字");
  eq([zqh.grids.tian.num, zqh.grids.ren.num, zqh.grids.di.num, zqh.grids.wai.num, zqh.grids.zong.num], [6, 16, 21, 11, 26], "占启航修正后五格应为 6/16/21/11/26");
  const surCases = [["范明", 11], ["余明", 7], ["于明", 3], ["郁明", 13], ["游明", 13], ["后明", 6], ["丰明", 4], ["干明", 3], ["台明", 5]];
  for (const [nm, st] of surCases) {
    const r = nameCore.analyzeName(nm, bz);
    eq(r.chars[0].strokes, st, `姓氏 ${nm[0]} 应按本字 ${st} 画`);
  }
  const rep = life.buildReport(bz, zqh);
  for (const k of rep.order) {
    ok(rep[k].baziEvidence[0].startsWith("评分拆解："), `${k} 的命盘依据首条应透明列出评分拆解公式`);
  }
}

/* 16. v9：4 字单姓完整计画 + 边界截断透明标注 */
{
  const bz = bt(1990, 5, 15, 8, 0, { refDate: "2026-12-07" });
  const four = nameCore.analyzeName("李小龙一", bz);
  const sumStrokes = four.chars.reduce((a, c) => a + c.strokes, 0);
  eq(four.grids.zong.num, sumStrokes, "4 字单姓「李小龙一」总格应等于 4 字康熙笔画之和");
  eq(four.grids.di.num, four.chars[1].strokes + four.chars[2].strokes + four.chars[3].strokes, "4 字单姓地格应包含全部名用字笔画");
  eq(four.grids.wai.num, four.chars[2].strokes + four.chars[3].strokes + 1, "4 字单姓外格应包含第 2、3 名用字 + 1");

  // 确认任一命中 42/92 截断边界的命盘，拆解公式必须注明「截断于 42–92」
  let sawClamp = false;
  let clampOk = true;
  for (const [y, m, d, h, g] of [[1972, 3, 8, 6, "male"], [1985, 11, 2, 23, "female"], [1993, 7, 19, 14, "male"], [1968, 1, 25, 9, "female"], [1990, 5, 15, 8, "male"], [1988, 2, 14, 19, "male"], [1996, 2, 29, 17, "female"], [1958, 12, 3, 11, "male"]]) {
    const r = life.buildReport(bt(y, m, d, h, 0, { gender: g, refDate: "2026-12-07" }), null);
    for (const k of r.order) {
      if (r[k].score === 42 || r[k].score === 92) {
        sawClamp = true;
        if (!r[k].baziEvidence[0].includes("截断于 42–92") && !r[k].baziEvidence[0].includes(`= ${r[k].score}`)) clampOk = false;
      }
    }
  }
  ok(sawClamp && clampOk, "命中 42/92 截断边界的维度应在评分拆解中透明标注截断");
}

/* 输出 */
console.log(`\n紫云阁 verify：${pass} 通过，${fails.length} 失败`);
if (fails.length) {
  for (const f of fails) console.error(" ✗ " + f);
  process.exit(1);
}
console.log(" ✓ 全部断言通过");

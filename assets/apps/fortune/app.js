import { computeBazi, ELEMENTS } from "./engine/baziCore.js?v=6";
import { analyzeName } from "./engine/nameCore.js?v=6";
import { buildReport } from "./engine/lifeReport.js?v=6";
import { computeYijing } from "./engine/yijingCore.js?v=6";
import { computeFengshui } from "./engine/fengshuiCore.js?v=6";
import {
  isInDST, leapMonthOf, lunarMonthDays, validateLunarInput,
  solarToLunar, lunarToSolar, solarTermTime, minutesToZiBoundary
} from "./engine/solarTime.js?v=6";
import cities from "./data/cities.js?v=6";
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const clampPct = (n) => Math.max(0, Math.min(100, n));
let mode = "solar";
let current = null;
let customStrokes = {};
try { customStrokes = JSON.parse(localStorage.getItem("ziyunge_custom_strokes") || "{}"); } catch { customStrokes = {}; }
/* ---------- 城市 ---------- */
const cityIndex = new Map();
cities.forEach(([name, province, lon, lat]) => {
  const label = `${province} · ${name}`;
  cityIndex.set(label, { name, province, lon, lat, label });
});
const cityList = $("city-list");
[...cityIndex.values()].sort((a, b) => a.label.localeCompare(b.label, "zh")).forEach((c) => {
  const op = document.createElement("option");
  op.value = c.label;
  cityList.appendChild(op);
});
function resolveCity(text) {
  const t = String(text || "").trim();
  if (!t) return null;
  if (cityIndex.has(t)) return cityIndex.get(t);
  const hit = [...cityIndex.values()].find((c) => c.name === t || c.label.endsWith("· " + t));
  return hit || null;
}
function setCityNote(city) {
  const note = $("city-note");
  if (!city) { note.hidden = true; return; }
  note.hidden = false;
  note.classList.toggle("warn", city.province === "新疆" || city.province === "西藏");
  note.textContent = city.province === "新疆" || city.province === "西藏"
    ? `${city.label}：请按北京时间填写出生时刻；真太阳时已按经度 ${city.lon}° 校正。`
    : `${city.label}：经度 ${city.lon}°，用于真太阳时校正。`;
}
$("city").addEventListener("input", () => {
  const c = resolveCity($("city").value);
  setCityNote(c);
});
/* ---------- 公历 / 农历 ---------- */
const lunarYear = $("lunar-year");
for (let y = 1900; y <= 2100; y++) {
  const op = document.createElement("option");
  op.value = y; op.textContent = y;
  lunarYear.appendChild(op);
}
lunarYear.value = 1990;
const lunarMonth = $("lunar-month");
for (let m = 1; m <= 12; m++) {
  const op = document.createElement("option");
  op.value = m; op.textContent = `${m} 月`;
  lunarMonth.appendChild(op);
}
lunarMonth.value = 4;
function syncLunarDays() {
  const y = +lunarYear.value, m = +lunarMonth.value;
  const leap = leapMonthOf(y);
  const leapBox = $("lunar-leap");
  const canLeap = leap === m;
  leapBox.disabled = !canLeap;
  if (!canLeap) leapBox.checked = false;
  leapBox.parentElement.title = leap ? `农历 ${y} 年闰${leap}月` : `农历 ${y} 年无闰月`;
  const isLeap = leapBox.checked && canLeap;
  const days = lunarMonthDays(y, m, isLeap);
  const daySel = $("lunar-day");
  const prev = +daySel.value || 1;
  daySel.innerHTML = "";
  for (let d = 1; d <= days; d++) {
    const op = document.createElement("option");
    op.value = d; op.textContent = `${d} 日`;
    daySel.appendChild(op);
  }
  daySel.value = Math.min(prev, days);
}
function setMode(next) {
  if (next === mode) return;
  if (next === "lunar") {
    const d = $("solar-date").value;
    if (d) {
      const [y, m, day] = d.split("-").map(Number);
      const l = solarToLunar({ y, m, d: day, h: 12, mi: 0 });
      lunarYear.value = l.y; lunarMonth.value = l.m;
      $("lunar-leap").checked = l.isLeap;
      syncLunarDays();
      $("lunar-day").value = l.d;
      $("lunar-time").value = $("solar-time").value;
    }
  } else {
    const l = readLunar();
    if (l) {
      const s = lunarToSolar(l.y, l.m, l.isLeap, l.d);
      $("solar-date").value = `${s.y}-${pad(s.m)}-${pad(s.d)}`;
      $("solar-time").value = $("lunar-time").value;
    }
  }
  mode = next;
  $("tab-solar").classList.toggle("on", mode === "solar");
  $("tab-lunar").classList.toggle("on", mode === "lunar");
  $("tab-solar").setAttribute("aria-selected", mode === "solar");
  $("tab-lunar").setAttribute("aria-selected", mode === "lunar");
  $("solar-fields").hidden = mode !== "solar";
  $("lunar-fields").hidden = mode !== "lunar";
  $("cal-note").textContent = mode === "solar" ? "按公历填写" : "按农历填写（闰月可选）";
  updateDstNote();
}
$("tab-solar").addEventListener("click", () => setMode("solar"));
$("tab-lunar").addEventListener("click", () => setMode("lunar"));
[lunarYear, lunarMonth, $("lunar-leap")].forEach((el) => el.addEventListener("change", () => { syncLunarDays(); updateDstNote(); }));
$("lunar-day").addEventListener("change", updateDstNote);
$("lunar-time").addEventListener("input", updateDstNote);
$("solar-date").addEventListener("input", updateDstNote);
$("solar-time").addEventListener("input", updateDstNote);
$("true-solar").addEventListener("change", () => {
  $("city").disabled = !$("true-solar").checked;
});
/* ---------- 夏令时提示 ---------- */
function readSolar() {
  const d = $("solar-date").value || "1990-05-15";
  const t = $("solar-time").value || "08:00";
  const [y, m, day] = d.split("-").map(Number);
  const [h, mi] = t.split(":").map(Number);
  return { y, m, d: day, h, mi };
}
function readLunar() {
  try {
    const y = +lunarYear.value, m = +lunarMonth.value;
    const isLeap = $("lunar-leap").checked;
    const d = +$("lunar-day").value;
    validateLunarInput(y, m, isLeap, d);
    return { y, m, d, isLeap };
  } catch (e) {
    toast(e.message);
    return null;
  }
}
function updateDstNote() {
  const note = $("dst-note");
  const wrap = $("dst-wrap");
  let s;
  if (mode === "solar") {
    s = readSolar();
  } else {
    try {
      const l = readLunar();
      if (!l) return;
      const c = lunarToSolar(l.y, l.m, l.isLeap, l.d);
      const t = ($("lunar-time").value || "08:00").split(":").map(Number);
      s = { ...c, h: t[0], mi: t[1] };
    } catch { return; }
  }
  const inRange = isInDST({ ...s, s: 0 });
  wrap.hidden = !inRange;
  note.hidden = !inRange;
  if (inRange) {
    note.classList.add("warn");
    note.textContent = "出生时刻落在 1986–1991 中国夏令时区间；默认已按夏令时校正（−60 分钟），可手动关闭。";
  }
}
/* ---------- 历史 ---------- */
function loadHistory() {
  try { return JSON.parse(localStorage.getItem("ziyunge_history") || "[]"); } catch { return []; }
}
function renderHistory() {
  const list = loadHistory();
  $("history").hidden = !list.length;
  $("history-list").innerHTML = list.map((h, i) =>
    `<button type="button" class="history-item" data-h="${i}">${esc(h.label)}</button>`).join("");
}
function saveHistory(entry) {
  const list = loadHistory().filter((x) => x.label !== entry.label);
  list.unshift(entry);
  localStorage.setItem("ziyunge_history", JSON.stringify(list.slice(0, 6)));
  renderHistory();
}
$("history-list").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-h]");
  if (!btn) return;
  const h = loadHistory()[+btn.dataset.h];
  if (!h) return;
  $("solar-date").value = `${h.y}-${pad(h.m)}-${pad(h.d)}`;
  $("solar-time").value = `${pad(h.h)}:${pad(h.mi)}`;
  $("gender").value = h.gender;
  $("zi-sect").value = String(h.ziSect);
  $("true-solar").checked = h.trueSolar;
  $("dst").checked = h.dstEnabled;
  $("full-name").value = h.name || "";
  if (h.cityLabel) $("city").value = h.cityLabel;
  setMode("solar");
  run();
});
/* ---------- 提交 ---------- */
$("run").addEventListener("click", run);
$("back").addEventListener("click", () => {
  $("result").hidden = true;
  $("form-panel").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
});
$("sample").addEventListener("click", () => {
  $("solar-date").value = "1990-05-15";
  $("solar-time").value = "08:00";
  $("gender").value = "male";
  $("city").value = "北京 · 北京市";
  $("full-name").value = "欧阳明";
  $("dst").checked = true;
  setMode("solar");
  updateDstNote();
  run();
});
function toast(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.add("on");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove("on"), 2600);
}
function run() {
  let solar;
  if (mode === "lunar") {
    const l = readLunar();
    if (!l) return;
    const s = lunarToSolar(l.y, l.m, l.isLeap, l.d);
    const t = ($("lunar-time").value || "08:00").split(":").map(Number);
    solar = { ...s, h: t[0], mi: t[1] };
  } else {
    solar = readSolar();
  }
  if (!(solar.y >= 1900 && solar.y <= 2100)) { toast("年份需在 1900–2100 之间"); return; }
  const city = resolveCity($("city").value);
  const longitude = city ? city.lon : 120;
  const trueSolar = $("true-solar").checked;
  const dstEnabled = $("dst").checked;
  let bazi;
  try {
    bazi = computeBazi({
      ...solar, gender: $("gender").value, longitude, trueSolar, dstEnabled,
      ziHourSect: +$("zi-sect").value, cityName: city ? city.name : ""
    });
  } catch (e) {
    toast("排盘失败：" + e.message);
    return;
  }
  const nameText = $("full-name").value.trim();
  const nameResult = nameText ? analyzeName(nameText, bazi, customStrokes) : null;
  const report = buildReport(bazi, nameResult && nameResult.valid ? nameResult : null);
  const yijing = computeYijing(bazi, new Date());
  const fengshui = computeFengshui(bazi);
  current = { bazi, nameResult, report, solar, city, nameText, yijing, fengshui };
  renderAll();
  $("form-panel").hidden = true;
  $("result").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
  const label = `${solar.y}-${pad(solar.m)}-${pad(solar.d)} ${pad(solar.h)}:${pad(solar.mi)} · ${$("gender").value === "male" ? "男" : "女"}${nameText ? " · " + nameText : ""}`;
  saveHistory({
    label, y: solar.y, m: solar.m, d: solar.d, h: solar.h, mi: solar.mi,
    gender: $("gender").value, ziSect: +$("zi-sect").value,
    trueSolar, dstEnabled, name: nameText, cityLabel: city ? city.label : ""
  });
}
/* ---------- 渲染 ---------- */
function pillarCard(p) {
  return `<div class="pillar">
    <div class="pos">${esc(p.name)}</div>
    <div class="gz"><span class="g">${esc(p.stem)}</span><span>${esc(p.branch)}</span></div>
    <div class="meta">${esc(p.tenGod)} · ${esc(p.stemElement)}${esc(p.branchElement)}</div>
  </div>`;
}
function renderAll() {
  const { bazi, nameResult, report, city } = current;
  const ci = bazi.calendarInfo;
  const pillars = bazi.pillars;
  const fc = report.forecast;
  const cur = bazi.currentDayun;
  const nameTxt = nameResult && nameResult.valid ? `姓名 ${nameResult.name} · ${nameResult.score} 分（${nameResult.level}）` : nameResult ? "姓名待校准" : "未填姓名";
  const curStep = cur.status === "active" ? bazi.dayun[cur.stepIndex - 1] : null;
  const stageOneLine = cur.status === "active"
    ? `当前第 ${cur.stepIndex} 步大运 ${curStep.ganzhi}（${curStep.startAge}–${curStep.endAge} 岁）· ${fc.currentStage.label}`
    : fc.currentStage.label;
  $("summary").innerHTML = `
    <div class="summary-card">
      <div class="line1"><b>${pillars.map((p) => p.ganzhi).join(" · ")}</b><span class="tag good">${esc(bazi.dayMaster.stem)}${esc(bazi.dayMaster.element)}日主 · ${esc(bazi.strength.label)}</span></div>
      <p>${esc(ci.solar.y)}-${pad(ci.solar.m)}-${pad(ci.solar.d)} ${pad(ci.solar.h)}:${pad(ci.solar.mi)} · ${esc(ci.lunar.text)} · ${city ? esc(city.label) : "未选城市（按 120°E）"}</p>
      <p>${esc(stageOneLine)}</p>
      <p class="summary-forecast">未来半年：${esc(fc.overview)}</p>
    </div>
    <div class="summary-card">
      <div class="line1"><b>四维概览</b><span class="tag">大白话解读</span></div>
      <div class="mini-scores">${report.order.map((k) => `<span><i>${dimLabel(k)}</i><b>${report[k].score}</b></span>`).join("")}</div>
      <p>用神 <b>${esc(bazi.favorable.yong)}</b> · 喜神 ${esc(bazi.favorable.xi || "—")} · 忌神 ${esc(bazi.favorable.ji)}</p>
      <p>${esc(nameTxt)} · ${esc(bazi.childLimit.years)} 年 ${esc(bazi.childLimit.months)} 月后起运</p>
    </div>`;
  $("overview-plain").innerHTML = `
    <p><b>当前定位</b>${esc(fc.currentStage.text)}</p>
    ${fc.currentStage.remaining ? `<p><b>换运提醒</b>${esc(fc.currentStage.remaining)}</p>` : ""}`;
  $("pillars-mini").innerHTML = pillars.map(pillarCard).join("");
  const factRows = [
    ["公历", `${ci.solar.y}-${pad(ci.solar.m)}-${pad(ci.solar.d)} ${pad(ci.solar.h)}:${pad(ci.solar.mi)}`],
    ["农历", ci.lunar.text],
    ["标准北京时间", ci.stdTime],
    ["真太阳时", `${ci.trueSolarTime}（${ci.dayTimeBasis}）`],
    ["经度 / 校正", `${city ? city.lon + "°" : "120°"} / ${ci.trueSolarOffsetMin > 0 ? "+" : ""}${ci.trueSolarOffsetMin} 分钟`],
    ["夏令时", ci.dst.inRange ? (ci.dst.applied ? "区间内 · 已扣 60 分钟" : "区间内 · 未校正") : "不在区间"],
    ["距最近交节", `${ci.termMinutes} 分钟`],
    ["距换时辰", `${ci.ziMinutes} 分钟`]
  ];
  $("facts").innerHTML = factRows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  $("critical-note").hidden = !ci.critical;
  $("critical-note").textContent = ci.critical ? "临界：距交节或换时辰不足 5 分钟，不同历算口径结果可能不同。建议结合出生记录复核。" : "";
  const rows = [
    ["柱位", ...pillars.map((p) => p.name)],
    ["天干", ...pillars.map((p) => p.stem)],
    ["地支", ...pillars.map((p) => p.branch)],
    ["十神", ...pillars.map((p) => p.tenGod)],
    ["藏干", ...pillars.map((p) => p.hidden.map((h) => `${h.stem}·${h.tenGod}`).join("/"))],
    ["五行", ...pillars.map((p) => `${p.stemElement}${p.branchElement}`)]
  ];
  $("pillars-detail").innerHTML = rows.map((r, i) =>
    `<div class="prow${i === 0 ? " head" : ""}">${r.map((c, j) => `<div class="cell${i === 1 ? " gz" : ""}">${esc(c)}</div>`).join("")}</div>`).join("");
  $("relations").innerHTML = bazi.relations.length
    ? bazi.relations.map((r) => `<span class="tag ${/冲|刑|害|破/.test(r.type) ? "warn" : "good"}">${esc(r.type)} ${esc((r.chars || []).join(""))}${r.positions ? " · " + esc(r.positions.join("/")) : ""}</span>`).join("")
    : '<span class="tag">原局无明显刑冲合害</span>';
  const maxEl = [...ELEMENTS].sort((a, b) => bazi.wuxing.percent[b] - bazi.wuxing.percent[a])[0];
  $("wuxing-bars").innerHTML = ELEMENTS.map((e) => {
    const p = bazi.wuxing.percent[e];
    return `<div class="bar-row">
      <span class="el">${esc(e)}</span>
      <span class="bar-track"><span class="bar-fill${e === maxEl ? " hi" : ""}" style="width:${clampPct(p).toFixed(1)}%"></span></span>
      <span class="num">${p.toFixed(1)}%</span>
    </div>`;
  }).join("");
  const sp = bazi.special;
  $("strength-box").innerHTML = [
    ["同党占比 S", `${bazi.strength.score.toFixed(2)}%`, ""],
    ["身强弱", `${bazi.strength.label}${bazi.strength.critical ? "（临界）" : ""}`, "good"],
    ["特殊格局", sp.cong ? "从格倾向（不翻转喜忌）" : sp.zhuan ? "专旺倾向（不翻转喜忌）" : "未触发", ""],
    ["用神 / 喜神", `${bazi.favorable.yong} / ${bazi.favorable.xi || "—"}`, "good"],
    ["忌神", bazi.favorable.ji, ""],
    ["闲神", bazi.favorable.xian.join("、") || "—", ""]
  ].map(([k, v, cls]) => `<div class="kv"><span>${esc(k)}</span><b class="${cls}">${esc(v)}</b></div>`).join("");
  $("dims").innerHTML = report.order.map((k) => {
    const d = report[k];
    const badges = (report.patternBadges || []).map((b) => `<span class="p-badge">${esc(b)}</span>`).join("");
    return `<article class="dim">
      <div class="dim-badges">${badges}<span class="p-badge sub">${esc(bazi.pattern.classic)}</span></div>
      <div class="dim-head"><h3>${dimLabel(k)}</h3><span class="lv">${esc(d.levelLabel)}</span><span class="score">${d.score}</span></div>
      <p class="dim-headline">${esc(d.headline)}</p>
      <p class="dim-summary">${esc(d.plainSummary)}</p>
      <div class="tags">${d.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
      <ul class="plain-list">${d.highlights.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <ul class="tip-list">${d.actionableTips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      <details class="evidence"><summary>查看命盘依据</summary>
        ${d.baziEvidence.map((e) => `<p class="ev">${esc(e)}</p>`).join("")}
        <p class="ev">${esc(d.nameFactor)}</p>
        <p class="note">${esc(d.boundaryNote)}</p>
      </details>
    </article>`;
  }).join("");
  renderForecast(bazi, fc);
  renderYijing(current.yijing, current.fengshui);
  renderName(nameResult, bazi);
  $("audit").innerHTML = bazi.auditTrail.map((a) =>
    `<details><summary>${esc(a.title)}</summary><div style="font-size:.75rem;color:var(--muted);margin-top:6px">${esc(a.detail)}</div></details>`).join("");
}
function dimLabel(k) {
  return { health: "健康", wealth: "财富", career: "事业", marriage: "婚姻" }[k];
}
/* ---------- 阶段运势预测 ---------- */
function barChart(items, opts) {
  const W = 640, H = 176, PL = 30, PR = 10, PT = 18, PB = 34;
  const iw = W - PL - PR, ih = H - PT - PB;
  const n = items.length || 1;
  const gap = iw / n;
  const bw = Math.max(10, Math.min(40, gap * 0.6));
  const grid = [0, 50, 100].map((v) => {
    const yy = PT + ih - (v / 100) * ih;
    return `<line x1="${PL}" y1="${yy.toFixed(1)}" x2="${W - PR}" y2="${yy.toFixed(1)}" stroke="rgba(255,255,255,.07)"/>
      <text x="${PL - 6}" y="${(yy + 3).toFixed(1)}" fill="#666d7d" font-size="9" text-anchor="end">${v}</text>`;
  }).join("");
  const bars = items.map((d, i) => {
    const v = d[opts.score];
    const h = Math.max(2, (v / 100) * ih);
    const x = PL + gap * i + (gap - bw) / 2;
    const y = PT + ih - h;
    const cls = d[opts.current] ? "bar-current" : d[opts.peak] ? "bar-peak" : d[opts.dip] ? "bar-dip" : "";
    return `<rect class="tip-bar ${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="3"/>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" fill="#9aa0ae" font-size="9" text-anchor="middle">${v}</text>
      <text x="${(x + bw / 2).toFixed(1)}" y="${(PT + ih + 15).toFixed(1)}" fill="#666d7d" font-size="9" text-anchor="middle">${esc(d[opts.label])}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.title || "运势评分")}">${grid}${bars}</svg>`;
}
function renderForecast(bazi, fc) {
  $("forecast-overview").textContent = fc.overview;
  $("forecast-stage").innerHTML = `<div class="stage-card">
    <span class="stage-badge">${esc(fc.currentStage.label)}</span>
    <p>${esc(fc.currentStage.text)}</p>
    ${fc.currentStage.remaining ? `<p class="hint">${esc(fc.currentStage.remaining)}</p>` : ""}
  </div>`;
  $("month-chart").innerHTML = barChart(fc.months12, { score: "score", label: "shortLabel", current: "isCurrent", peak: "isPeak", dip: "isDip", title: "未来 12 个月运势评分" });
  $("month-strip").innerHTML = fc.months12.map((m, i) => {
    const cls = ["month-card", m.isCurrent ? "current" : "", m.isPeak ? "peak" : "", m.isDip ? "dip" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${cls}" data-m="${i}">
      <span class="m-label">${esc(m.shortLabel)}</span>
      <b>${esc(m.ganzhi)}</b>
      <span class="m-score">${m.score}</span>
      <span class="m-level">${esc(m.level)}</span>
    </button>`;
  }).join("");
  const firstCurrent = fc.months12.findIndex((m) => m.isCurrent);
  showMonth(firstCurrent >= 0 ? firstCurrent : 0);
  $("year-chart").innerHTML = barChart(fc.years5, { score: "score", label: "year", current: "isCurrent", title: "未来 5 年运势评分" });
  $("year-cards").innerHTML = fc.years5.map((y) => `
    <article class="year-card${y.isCurrent ? " current" : ""}">
      <div class="year-head"><b>${y.year} 年</b><span>${esc(y.ganzhi)} · ${y.age} 岁</span><span class="y-score">${y.score}</span></div>
      <div class="tags">${y.tags.map((t) => `<span class="tag ${t === "今年" ? "good" : /注意|变动/.test(t) ? "warn" : ""}">${esc(t)}</span>`).join("")}</div>
      <p class="y-theme">${esc(y.theme)}</p>
      <p>${esc(y.plainForecast)}</p>
      <p class="ev">${esc(y.level)} · 综合评分 ${y.score}</p>
    </article>`).join("");
  $("dayun-chart").innerHTML = barChart(bazi.dayun.map((d) => ({ ...d, isCurrent: bazi.currentDayun.status === "active" && bazi.currentDayun.stepIndex === d.index, label: `${d.startAge}` })), { score: "score", label: "label", current: "isCurrent", title: "10 步大运评分" });
  $("dayun-list").innerHTML = bazi.dayun.map((d) => {
    const on = bazi.currentDayun.status === "active" && bazi.currentDayun.stepIndex === d.index;
    return `<button type="button" class="dayun-item${on ? " current" : ""}" data-d="${d.index}"><span>${d.startAge}–${d.endAge}</span><b>${esc(d.ganzhi)}</b><span>${d.score}</span>${on ? '<em>当前</em>' : ""}</button>`;
  }).join("");
  const startIdx = bazi.currentDayun.status === "active" ? bazi.currentDayun.stepIndex - 1 : 0;
  showDayun(startIdx);
}
function showMonth(idx) {
  const fc = current.report.forecast;
  const m = fc.months12[idx];
  if (!m) return;
  document.querySelectorAll(".month-card").forEach((el) => el.classList.toggle("on", +el.dataset.m === idx));
  const rows = [["事业", "career"], ["财运", "wealth"], ["感情", "love"], ["健康", "health"]];
  $("month-detail").innerHTML = `
    <div class="md-head"><b>${esc(m.label)}</b><span>${esc(m.ganzhi)} · 评分 ${m.score} · ${esc(m.level)}</span>${m.isPeak ? '<span class="tag good">顺风月</span>' : ""}${m.isDip ? '<span class="tag warn">宜稳守</span>' : ""}</div>
    <p class="md-theme">${esc(m.theme)}</p>
    <div class="md-grid">${rows.map(([k, key]) => `<div><span>${k}</span><p>${esc(m.details[key])}</p></div>`).join("")}</div>
    <p class="md-tip"><b>本月宜</b>${esc(m.doTip)}</p>
    <p class="md-tip avoid"><b>本月忌</b>${esc(m.avoidTip)}</p>`;
}
$("month-strip").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-m]");
  if (btn) showMonth(+btn.dataset.m);
});
function showDayun(idx) {
  const bazi = current.bazi;
  const d = bazi.dayun[idx];
  if (!d) return;
  const note = current.report.forecast.dayunNotes[idx];
  document.querySelectorAll(".dayun-item").forEach((el) => el.classList.toggle("on", +el.dataset.d === d.index));
  $("dayun-detail").innerHTML = `<b style="color:var(--gold)">第 ${d.index} 步大运 ${esc(d.ganzhi)}</b>（${d.startAge}–${d.endAge} 岁）· 评分 ${d.score}
    ${bazi.currentDayun.status === "active" && bazi.currentDayun.stepIndex === d.index ? '<span class="tag good">当前所在</span>' : ""}
    <p>${esc(note.text)}</p>`;
}
$("dayun-list").addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-d]");
  if (btn) showDayun(+btn.dataset.d - 1);
});
document.querySelectorAll(".fc-tab").forEach((btn) => btn.addEventListener("click", () => {
  const key = btn.dataset.fc;
  document.querySelectorAll(".fc-tab").forEach((b) => {
    const on = b === btn;
    b.classList.toggle("on", on);
    b.setAttribute("aria-selected", String(on));
  });
  document.querySelectorAll(".fc-panel").forEach((p) => { p.hidden = p.id !== "fc-" + key; });
}));
/* ---------- 易经本命卦 & 八宅风水 ---------- */
function compassSvg(fs) {
  const C = 110, R = 96;
  const dirs = [
    [0, "南", 180], [45, "西南", 225], [90, "西", 270], [135, "西北", 315],
    [180, "北", 0], [225, "东北", 45], [270, "东", 90], [315, "东南", 135]
  ];
  const starByAngle = {};
  for (const s of [...fs.lucky, ...fs.unlucky]) starByAngle[s.angle] = s;
  const sectors = dirs.map(([deg, label, angle]) => {
    const s = starByAngle[angle];
    const lucky = s && fs.lucky.some((x) => x.star === s.star);
    const fill = lucky ? "rgba(127,184,164,0.22)" : "rgba(240,164,140,0.14)";
    const stroke = lucky ? "rgba(127,184,164,0.55)" : "rgba(240,164,140,0.35)";
    const rad = ((deg - 22.5) * Math.PI) / 180;
    const rad2 = ((deg + 22.5) * Math.PI) / 180;
    const x1 = C + R * Math.sin(rad), y1 = C - R * Math.cos(rad);
    const x2 = C + R * Math.sin(rad2), y2 = C - R * Math.cos(rad2);
    const lx = C + R * 0.66 * Math.sin(((deg) * Math.PI) / 180);
    const ly = C - R * 0.66 * Math.cos(((deg) * Math.PI) / 180);
    return `<path d="M ${C} ${C} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${fill}" stroke="${stroke}" stroke-width="0.8"/>
      <text x="${lx.toFixed(1)}" y="${(ly - 5).toFixed(1)}" fill="#9aa0ae" font-size="8" text-anchor="middle">${esc(label)}</text>
      <text x="${lx.toFixed(1)}" y="${(ly + 7).toFixed(1)}" fill="${lucky ? "#7fb8a4" : "#f0a48c"}" font-size="8.5" font-weight="700" text-anchor="middle">${s ? esc(s.star) : "—"}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${C * 2} ${C * 2}" role="img" aria-label="八宅八方位吉凶罗盘">
    <circle cx="${C}" cy="${C}" r="${R}" fill="rgba(255,255,255,0.02)" stroke="rgba(212,175,85,0.3)"/>
    ${sectors}
    <circle cx="${C}" cy="${C}" r="30" fill="#121826" stroke="rgba(212,175,85,0.45)"/>
    <text x="${C}" y="${C - 2}" fill="#d4af37" font-size="15" font-weight="700" text-anchor="middle">${esc(fs.gua.palace)}</text>
    <text x="${C}" y="${C + 12}" fill="#9aa0ae" font-size="8" text-anchor="middle">${esc(fs.type)}</text>
  </svg>`;
}
function renderYijing(yj, fs) {
  if (!yj || !fs) return;
  const m = yj.main;
  const v = yj.valueYear;
  $("yj-card").innerHTML = `
    <h3 class="block-title">《周易》本命卦 <small>${esc(yj.method)}</small></h3>
    <div class="gua-main">
      <div class="gua-symbol">${esc(m.ben.symbol)}</div>
      <div class="gua-meta">
        <b>${esc(m.ben.name)}卦</b>
        <span>${esc(m.ben.upper)}上 ${esc(m.ben.lower)}下 · 第 ${m.yao} 爻动</span>
        <span class="tag good">变 ${esc(m.changed.symbol)} ${esc(m.changed.name)}卦</span>
      </div>
    </div>
    <p class="gua-judgment">卦辞：${esc(m.ben.judgment)}</p>
    <p><b>本命解读</b>${esc(m.ben.plain)}</p>
    <p><b>处世锦囊</b>${esc(m.ben.advice)}</p>
    <p><b>中晚年 / 事态演变</b>变卦为 ${esc(m.changed.symbol)} ${esc(m.changed.name)}：${esc(m.changed.plain)}</p>
    <div class="gua-year">
      <span class="tag">${v.year} 年值年卦</span>
      <b>${esc(v.ben.symbol)} ${esc(v.ben.name)}卦</b> · 第 ${v.yao} 爻动
      <p>${esc(v.ben.advice)}</p>
    </div>
    <p class="ev">起卦参数：年支序 ${yj.inputs.yearZhiNum} · 农历 ${yj.inputs.lunarMonth} 月 ${yj.inputs.lunarDay} 日 · 时支序 ${yj.inputs.hourZhiNum}</p>`;
  $("fs-card").innerHTML = `
    <h3 class="block-title">《八宅明镜》个人风水 <small>${esc(fs.method)}</small></h3>
    <div class="fs-head">
      <div class="compass">${compassSvg(fs)}</div>
      <div class="fs-meta">
        <p><b>${esc(fs.type)}</b> · 本命卦 ${esc(fs.gua.palace)}（${fs.gua.n}）</p>
        <p class="ev">命理年 ${fs.year}（立春为界）· ${esc(fs.gender)}命${fs.gua.note ? " · " + esc(fs.gua.note) : ""}</p>
        <div class="tags">${fs.lucky.map((s) => `<span class="tag good">${esc(s.star)} ${esc(s.direction)}</span>`).join("")}</div>
        <div class="tags">${fs.unlucky.map((s) => `<span class="tag warn">${esc(s.star)} ${esc(s.direction)}</span>`).join("")}</div>
      </div>
    </div>
    <ul class="plain-list">
      <li><b>办公</b>${esc(fs.advice.office)}</li>
      <li><b>睡眠</b>${esc(fs.advice.sleep)}</li>
      <li><b>感情</b>${esc(fs.advice.love)}</li>
      <li><b>避忌</b>${esc(fs.advice.avoid)}</li>
    </ul>
    <p class="fs-color">${esc(fs.advice.color)}</p>`;
}
/* ---------- 复制完整命盘 ---------- */
function buildChartText() {
  const { bazi, report, nameResult, yijing, fengshui, city } = current;
  const ci = bazi.calendarInfo;
  const L = [];
  L.push("# 紫云阁命盘（本地确定性推算）", "");
  L.push(`## 基本信息`);
  L.push(`- 公历：${ci.solar.y}-${pad(ci.solar.m)}-${pad(ci.solar.d)} ${pad(ci.solar.h)}:${pad(ci.solar.mi)}`);
  L.push(`- 农历：${ci.lunar.text}`);
  L.push(`- 性别：${bazi.input.gender === "female" ? "女" : "男"}；出生地：${city ? city.label : "未选（按 120°E）"}`);
  L.push(`- 真太阳时：${ci.trueSolarTime}（${ci.dayTimeBasis}，校正 ${ci.trueSolarOffsetMin} 分钟）`);
  L.push(`- 夏令时：${ci.dst.inRange ? (ci.dst.applied ? "区间内，已扣 60 分钟" : "区间内，未校正") : "不在区间"}`);
  L.push("", "## 四柱", "| 柱位 | 天干 | 地支 | 十神 | 藏干 |", "|---|---|---|---|---|");
  for (const p of bazi.pillars) L.push(`| ${p.name} | ${p.stem} | ${p.branch} | ${p.tenGod} | ${p.hidden.map((h) => h.stem + "·" + h.tenGod).join("/")} |`);
  L.push("", `## 五行与格局`);
  L.push(`- 五行占比：${ELEMENTS.map((e) => e + " " + bazi.wuxing.percent[e].toFixed(1) + "%").join("、")}`);
  L.push(`- 身强弱：${bazi.strength.label}（同党占比 ${bazi.strength.score.toFixed(2)}%）`);
  L.push(`- 喜用神：用 ${bazi.favorable.yong}、喜 ${bazi.favorable.xi || "—"}、忌 ${bazi.favorable.ji}`);
  L.push(`- 子平格局：${bazi.pattern.label}（${bazi.pattern.classic}）—— ${bazi.pattern.reason}`);
  L.push(`- 调候：${bazi.tiaohou.label}，宜取「${bazi.tiaohou.need}」`);
  L.push(`- 日主：${bazi.dayMaster.stem}${bazi.dayMaster.element}，取象「${bazi.dayMaster.trait.image}」`);
  L.push("", "## 四维评分（大白话版）");
  for (const k of report.order) {
    const d = report[k];
    L.push(`### ${dimLabel(k)} ${d.score} 分（${d.levelLabel}）`);
    L.push(`- 标题：${d.headline}`);
    L.push(`- 概要：${d.plainSummary}`);
    for (const t of d.actionableTips) L.push(`- 建议：${t}`);
  }
  L.push("", "## 周易本命卦", `- 本命卦：${yijing.main.ben.symbol} ${yijing.main.ben.name}（${yijing.main.ben.upper}上${yijing.main.ben.lower}下），第 ${yijing.main.yao} 爻动，变 ${yijing.main.changed.name}卦`);
  L.push(`- 卦辞：${yijing.main.ben.judgment}`);
  L.push(`- 今年值年卦：${yijing.valueYear.year} 年 ${yijing.valueYear.ben.symbol} ${yijing.valueYear.ben.name}，第 ${yijing.valueYear.yao} 爻动`);
  L.push("", "## 八宅风水", `- ${fengshui.type} · 本命卦 ${fengshui.gua.palace}（命理年 ${fengshui.year}）`);
  L.push(`- 四吉方：${fengshui.lucky.map((s) => s.star + s.direction).join("、")}`);
  L.push(`- 四凶方：${fengshui.unlucky.map((s) => s.star + s.direction).join("、")}`);
  L.push(`- ${fengshui.advice.office}`);
  L.push(`- ${fengshui.advice.color}`);
  if (nameResult && nameResult.valid) {
    L.push("", "## 姓名五格", `- ${nameResult.name}：${nameResult.score} 分（${nameResult.level}），三才 ${nameResult.sancai.join("·")}，喜用补益 ${nameResult.match} 分`);
  }
  const cur = bazi.currentDayun;
  L.push("", "## 大运与流年");
  L.push(`- 起运：${bazi.childLimit.years} 年 ${bazi.childLimit.months} 月 ${bazi.childLimit.days} 天后（${bazi.childLimit.startDate}）`);
  L.push(`- 当前：${cur.status === "active" ? `第 ${cur.stepIndex} 步大运 ${bazi.dayun[cur.stepIndex - 1].ganzhi}，剩约 ${cur.remainingYears} 年` : "尚未进入大运"}`);
  L.push(`- 未来 5 年：${report.forecast.years5.map((y) => `${y.year}(${y.ganzhi})${y.score}分`).join("、")}`);
  L.push("", "> 以上为传统命理模型的确定性推算，属文化参考，不构成医学、投资或婚姻建议。");
  return L.join("\n");
}
async function copyChart() {
  const text = buildChartText();
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove();
    }
    toast("完整命盘已复制，可直接粘贴给 AI 追问");
  } catch {
    toast("复制失败，请手动选择文本复制");
  }
}
["copy-chart", "copy-chart-top"].forEach((id) => {
  const el = $(id);
  if (el) el.addEventListener("click", copyChart);
});
/* ---------- 姓名 ---------- */
function renderName(nr, bazi) {
  const box = $("name-body");
  if (!nr) { box.innerHTML = '<p class="hint">填写姓名后显示康熙笔画、三才五格与八字喜用补益匹配。</p>'; return; }
  if (!nr.valid) {
    if (nr.unknownChars && nr.unknownChars.length) {
      box.innerHTML = `<p class="hint warn">以下生僻字未收录，请手动校准笔画与五行：</p>
        <div class="unknown-box" id="unknown-box">${nr.unknownChars.map((ch, i) => `
          <div class="row" data-ch="${esc(ch)}">
            <b style="font-family:var(--serif);font-size:1.05rem">${esc(ch)}</b>
            <label>笔画 <input type="number" min="1" max="60" class="u-strokes" value="${customStrokes[ch] && Number.isFinite(+customStrokes[ch].strokes) && +customStrokes[ch].strokes > 0 ? Math.min(60, Math.max(1, Math.round(+customStrokes[ch].strokes))) : ""}" placeholder="如 12"></label>
            <label>五行 <select class="u-element">${ELEMENTS.map((e) => `<option value="${e}" ${customStrokes[ch] && customStrokes[ch].element === e ? "selected" : ""}>${e}</option>`).join("")}</select></label>
          </div>`).join("")}
          <div class="row"><button type="button" id="save-unknown">保存并重算</button></div>
        </div>`;
      $("save-unknown").addEventListener("click", () => {
        document.querySelectorAll("#unknown-box .row[data-ch]").forEach((row) => {
          const ch = row.dataset.ch;
          const st = +row.querySelector(".u-strokes").value;
          const el = row.querySelector(".u-element").value;
          if (st > 0) customStrokes[ch] = { strokes: st, element: el };
        });
        localStorage.setItem("ziyunge_custom_strokes", JSON.stringify(customStrokes));
        const next = analyzeName(current.nameText, current.bazi, customStrokes);
        current.nameResult = next;
        current.report = buildReport(current.bazi, next.valid ? next : null);
        renderAll();
        toast("已保存手动校准");
      });
    } else {
      box.innerHTML = `<p class="hint warn">${esc(nr.message || "姓名无法解析")}</p>`;
    }
    return;
  }
  const g = nr.grids;
  const namePlain = `${nr.name} 这个名字综合 ${nr.score} 分（${nr.level}），三才 ${nr.sancai.join("·")}，与八字喜用方向匹配 ${nr.match} 分。${nr.match >= 60 ? "用字方向与你的喜用较合，可以放心使用。" : "匹配度一般，不必为改名焦虑，把生活节奏和选择做好更重要。"}`;
  box.innerHTML = `
    <p class="name-plain">${esc(namePlain)}</p>
    <div class="name-grid">
      ${[["天格", g.tian], ["人格", g.ren], ["地格", g.di], ["外格", g.wai], ["总格", g.zong]].map(([k, v]) =>
        `<div class="name-cell"><span class="k">${k}</span><span class="v">${v.num}</span><span class="e">${v.element}</span></div>`).join("")}
    </div>
    <div class="char-list">${nr.chars.map((c) => `<span class="char-pill"><b>${esc(c.char)}</b> ${c.strokes}画 · ${esc(c.element)} <span style="color:var(--dim)">${esc(c.source)}</span></span>`).join("")}</div>
    <div class="kv-grid">
      <div class="kv"><span>复姓识别</span><b>${nr.isCompound ? "是（" + esc(nr.surname) + "）" : "单姓"}</b></div>
      <div class="kv"><span>三才配置</span><b>${esc(nr.sancai.join(" · "))} · ${nr.sancaiScore} 分</b></div>
      <div class="kv"><span>喜用补益匹配</span><b class="good">${nr.match} 分</b></div>
      <div class="kv"><span>姓名综合</span><b class="good">${nr.score} 分 · ${esc(nr.level)}</b></div>
    </div>
    ${nr.auditTrail.map((a) => `<details><summary>${esc(a.title)}</summary><div style="font-size:.75rem;color:var(--muted);margin-top:4px">${esc(a.detail)}</div></details>`).join("")}
    <p class="hint">康熙笔画优先按显性部首取五行，无显性部首时按笔画尾数取象；五格与三才为传统姓名学模型，仅作结构参考。</p>`;
}
/* ---------- 初始化 ---------- */
setCityNote(resolveCity($("city").value));
syncLunarDays();
updateDstNote();
renderHistory();

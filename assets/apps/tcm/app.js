import { SOLAR_TERM_DATA } from "./data/solarTerms.js?v=5";
import { HERBS } from "./data/materiaMedica.js?v=5";
import { ACUPOINTS } from "./data/acupoints.js?v=5";
import { FORMULAS } from "./data/formulas.js?v=5";
import { SYNDROME_DATA } from "./data/syndromes.js?v=5";
import { CONSTITUTION_DATA } from "./data/constitutionData.js?v=5";
import { CURRICULUM } from "./data/curriculum.js?v=5";
import { CLINIC_CASES } from "./data/clinicCases.js?v=5";
import { CLASSIC_BOOKS, getClassicChapter } from "./data/classics.js?v=5";

import { getDailyGuidance, getSolarTerm } from "./engine/solarEngine.js?v=5";
import { scoreConstitution, generateRadarSvg, getQuestions, constitutionName } from "./engine/constitutionEngine.js?v=5";
import { checkRedFlags } from "./engine/triageGuard.js?v=5";
import { evaluateConsultation } from "./engine/diagnosisEngine.js?v=5";
import { search, getHerb, getAcupoint, getFormula, getSyndrome, getConstitution } from "./engine/knowledgeSearch.js?v=5";
import { loadState, saveState, exportStateJson, importStateJson } from "./engine/storage.js?v=5";
import { loadAiConfig, saveAiConfig, streamDiagnosis, buildPromptForCopy, sanitizeMarkdown, detectPrescriptionWarning, AI_CFG_KEY, AI_FALLBACK_KEY } from "./engine/aiDoctor.js?v=5";
import { SHICHEN, shichenIndexForHour, shichenClockSvg, seasonPatternSvg, termProgressArcSvg } from "./ui/shichenClockSvg.js?v=5";
import { BODY_PARTS, bodyMapSvg, acupointBodySvg, acupointZoneFor, eightPrinciplesBarsHtml } from "./ui/bodyMapSvg.js?v=5";
import { TONGUE_COLORS, TONGUE_SHAPES, TONGUE_COATS, tongueCardSvg, composeTongueSvg, tongueMnemonic, tongueWallHtml } from "./ui/tongueCardsSvg.js?v=5";
import { HERB_CATEGORY_META, herbPhotoHtml, herbCardVisual, herbChipHtml, natureBarSvg, flavorTags, formulaHierarchySvg } from "./ui/herbVisuals.js?v=5";
import { WUXING, wuxingSvg, wuxingDetailHtml, YINYANG_SLIDERS, yinyangSvg, yinyangBars } from "./ui/wuxingLab.js?v=5";
import { CLINIC_RANKS, clinicHeaderHtml, clinicCaseCardHtml, clinicStepHtml, gradeClinicCase, flashcardHtml, rankForXp } from "./ui/clinicGame.js?v=5";
import { healthSixLabHtml, classicsShelfHtml, classicReaderHtml } from "./ui/classicsView.js?v=5";
import { sizhenLabHtml } from "./ui/sizhenLab.js?v=5";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

let state = loadState().state;
function ensureGamification() {
  if (!state.gamification || typeof state.gamification !== "object") {
    state.gamification = { xp: 0, rank: "药童", solvedCases: [], flippedCards: [], readClassics: [] };
  }
  if (!Array.isArray(state.gamification.solvedCases)) state.gamification.solvedCases = [];
  if (!Array.isArray(state.gamification.flippedCards)) state.gamification.flippedCards = [];
  if (!Array.isArray(state.gamification.readClassics)) state.gamification.readClassics = [];
  state.gamification.rank = rankForXp(state.gamification.xp || 0).name;
}
ensureGamification();
if (!state.profiles.length) {
  state.profiles.push({ id: "p_" + Date.now().toString(36), name: "本人", relation: "本人", flags: { pregnant: false, child: false, chronic: false }, birth: "" });
  state.activeProfileId = state.profiles[0].id;
  persist();
}

function persist() { ensureGamification(); saveState(state); }
function activeProfile() { return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0]; }
function constitutionOf(pid) { return state.constitution[pid] || null; }
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 2400);
}
function openDrawer(id) { $("#" + id).hidden = false; }
function closeDrawer(id) { $("#" + id).hidden = true; }

/* ---------- nav ---------- */
const VIEWS = [["today", "🌤 今日顺时"], ["constitution", "🧭 九体自测"], ["consult", "🩺 四诊问诊"], ["materia", "📚 本草图鉴"], ["academy", "🎓 中医学堂"]];
let currentView = "today";

function renderNav() {
  $("#vn-inner").innerHTML = VIEWS.map(([id, label]) => `<button type="button" data-view="${id}" class="${id === currentView ? "active" : ""}">${label}</button>`).join("");
  $$("#vn-inner button").forEach((b) => b.addEventListener("click", () => switchView(b.dataset.view)));
}
function switchView(id) {
  currentView = id;
  $$(".view").forEach((v) => { v.hidden = v.dataset.view !== id; });
  $$("#vn-inner button").forEach((b) => b.classList.toggle("active", b.dataset.view === id));
  if (id === "today") renderToday();
  if (id === "constitution") renderConstitution();
  if (id === "consult") renderConsult();
  if (id === "materia") renderMateria();
  if (id === "academy") renderAcademy();
}

/* ---------- today ---------- */
function renderProfileSelect() {
  const sel = $("#profile-select");
  sel.innerHTML = state.profiles.map((p) => `<option value="${esc(p.id)}" ${p.id === state.activeProfileId ? "selected" : ""}>${esc(p.name)}</option>`).join("");
  sel.onchange = () => { state.activeProfileId = sel.value; persist(); renderToday(); };
}

let activeShichen = shichenIndexForHour(new Date().getHours());
function renderClock() {
  const s = SHICHEN[activeShichen];
  const box = $("#clock-card");
  if (!box) return;
  box.innerHTML = `
    <div class="card-head"><h3>十二时辰 · 子午流注</h3><span class="badge">点盘面任意时辰切换</span></div>
    <p class="vh-hint">子午流注 = 古人总结的「人体 24 小时器官值班表」，点一下圆盘看看每个时辰谁在值班。</p>
    <div class="clock-wrap">${shichenClockSvg(activeShichen)}</div>
    <div class="clock-detail">
      <p class="clock-title"><b>${s.name}</b>（${s.range}）· 当令 <b>${s.meridian}</b></p>
      <p class="clock-action">🌿 1 分钟动作：${s.action}</p>
      <p class="vh-hint">${s.why}</p>
    </div>`;
  $$(".shichen-sector", box).forEach((g) => {
    const pick = () => { activeShichen = Number(g.dataset.shichen); renderClock(); };
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  });
}

function renderToday() {
  renderProfileSelect();
  const p = activeProfile();
  const cons = constitutionOf(p.id);
  const primary = cons ? cons.primary : "pinghe";
  const g = getDailyGuidance(new Date(), primary);
  $("#today-date").textContent = new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  const progress = Math.max(0.05, Math.min(1, 1 - g.nextTermDays / 15));
  $("#solar-card").innerHTML = `
    <div class="card-head"><h3>${g.solarTerm} · ${g.season}季顺时</h3><span class="badge">2020–2050 精确节气</span></div>
    ${seasonPatternSvg(g.season)}
    <div class="solar-hero">
      <div class="big-term">${g.solarTerm}</div>
      <div class="term-progress">${termProgressArcSvg(progress, `${g.solarTerm}→${g.nextName}`)}<span>距 <b>${g.nextName}</b> 约 <b>${g.nextTermDays}</b> 天</span></div>
    </div>
    <div class="term-row">
      <span>此刻 <b>${g.shichen}</b>（${g.shichenRange}）</span>
      <span>当令经络 <b>${g.meridian}</b></span>
    </div>
    <p class="solar-tip">${esc(g.tip)}</p>`;
  const teaAcu = getAcupoint(g.acupointRef);
  $("#guidance-card").innerHTML = `
    <div class="card-head"><h3>今日顺时养生卡</h3><span class="badge">${cons ? esc(constitutionName(primary)) : "未测体质 · 默认平和"}</span></div>
    <div class="guide-pills">
      <div class="gp-box"><small>🍲 推荐食材</small><b>${g.diet.foods.map(esc).join(" · ")}</b></div>
      <div class="gp-box"><small>🍵 今日代茶饮</small><b>${esc(g.diet.tea)}</b><span class="vh-hint">节气参考：${esc(g.teaRef)}</span></div>
    </div>
    <p class="guide-acu">今日按揉穴位：<button type="button" class="acupoint-chip" data-acu="${esc(g.acupointRef)}">📍 ${teaAcu ? esc(teaAcu.name) + " · " + esc(teaAcu.code) : esc(g.acupointRef)}（点看人体定位图）</button></p>`;
  const chip = $("#guidance-card .acupoint-chip");
  if (chip) chip.addEventListener("click", () => openDetail("acupoint", chip.dataset.acu));
  renderClock();
  renderCheckin();
}

const CHECK_ITEMS = [["sleep", "🌙 早睡"], ["tea", "🍵 顺时饮茶"], ["acupoint", "📍 穴位按揉"], ["exercise", "🧘 八段锦/导引"]];
function renderCheckin() {
  const key = todayKey();
  const rec = state.checkins[key] || {};
  $("#checkin-row").innerHTML = CHECK_ITEMS.map(([k, label]) => `<label class="checkin"><input type="checkbox" data-check="${k}" ${rec[k] ? "checked" : ""}><span>${label}</span></label>`).join("");
  $$("#checkin-row input").forEach((cb) => cb.addEventListener("change", () => {
    const r = state.checkins[key] || { sleep: false, tea: false, acupoint: false, exercise: false };
    r[cb.dataset.check] = cb.checked;
    state.checkins[key] = r;
    persist();
    renderCheckin();
  }));
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 400; i++) {
    const k = todayKey(d);
    const r = state.checkins[k];
    if (r && Object.values(r).some(Boolean)) streak++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 1);
  }
  $("#checkin-streak").textContent = `连续 ${streak} 天`;
  const cells = [];
  const dd = new Date();
  dd.setDate(dd.getDate() - 27);
  for (let i = 0; i < 28; i++) {
    const k = todayKey(dd);
    const r = state.checkins[k];
    const on = r && Object.values(r).some(Boolean);
    cells.push(`<span class="${on ? "on" : ""}" title="${k}${on ? " 已打卡" : ""}"></span>`);
    dd.setDate(dd.getDate() + 1);
  }
  $("#heatmap").innerHTML = cells.join("");
}

/* ---------- constitution ---------- */
let quizMode = "quick";
let quizView = "card";
let quizAnswers = {};
let quizCursor = 0;
const MOODS = [["😌", "没有"], ["🙂", "很少"], ["😐", "有时"], ["😣", "经常"], ["😫", "总是"]];
function renderConstitution() {
  $$(".mode-row [data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === quizMode));
  $$(".mode-row [data-quizview]").forEach((b) => b.classList.toggle("active", b.dataset.quizview === quizView));
  const questions = getQuestions(quizMode);
  const answered = Object.keys(quizAnswers).length;
  $("#quiz-progress").textContent = `共 ${questions.length} 题 · 已答 ${answered} 题（1=没有 2=很少 3=有时 4=经常 5=总是）`;
  const form = $("#quiz-form");
  const card = $("#quiz-card");
  if (quizView === "card") {
    form.hidden = true;
    card.hidden = false;
    let idx = Math.max(0, Math.min(quizCursor, questions.length - 1));
    if (quizAnswers[questions[idx].id] != null) {
      const nextUnanswered = questions.findIndex((q) => quizAnswers[q.id] == null);
      if (nextUnanswered >= 0) idx = nextUnanswered;
    }
    const q = questions[idx];
    const done = answered === questions.length;
    card.innerHTML = `
      <div class="quiz-card-top">
        <span>第 ${idx + 1} / ${questions.length} 题</span>
        <div class="quiz-bar"><i style="width:${Math.round((answered / questions.length) * 100)}%"></i></div>
        <div class="quiz-nav-mini">
          <button type="button" class="pill-btn ghost" id="btn-q-prev" ${idx <= 0 ? "disabled" : ""}>上一题</button>
          <button type="button" class="pill-btn ghost" id="btn-q-next" ${idx >= questions.length - 1 ? "disabled" : ""}>下一题</button>
        </div>
      </div>
      ${done ? `<div class="quiz-done"><b>🎉 ${questions.length} 题全部答完啦</b><p>点下方「提交并查看体质」，领取你的九体朱砂印章与雷达画像。</p></div>` : `
      <p class="quiz-card-q">${esc(q.text)}${q.reverse ? ' <span class="badge" title="分数越高代表精力越充沛">反向计分</span>' : ""}</p>
      <div class="mood-row">${[1, 2, 3, 4, 5].map((v, i) => `<button type="button" class="mood-btn${quizAnswers[q.id] === v ? " on" : ""}" data-answer="${v}"><span>${MOODS[i][0]}</span><b>${MOODS[i][1]}</b><small>${v}分</small></button>`).join("")}</div>
      <p class="vh-hint">凭近 1 年的第一感觉点选，点完自动丝滑切到下一题。</p>`}`;
    const prevBtn = $("#btn-q-prev", card);
    const nextBtn = $("#btn-q-next", card);
    if (prevBtn) prevBtn.addEventListener("click", () => { quizCursor = Math.max(0, idx - 1); renderConstitution(); });
    if (nextBtn) nextBtn.addEventListener("click", () => { quizCursor = Math.min(questions.length - 1, idx + 1); renderConstitution(); });
    $$("#quiz-card .mood-btn").forEach((b) => b.addEventListener("click", () => {
      quizAnswers[q.id] = Number(b.dataset.answer);
      quizCursor = Math.min(questions.length - 1, idx + 1);
      renderConstitution();
      if (Object.keys(quizAnswers).length === questions.length) toast("已答完，点下方提交查看体质画像");
    }));
  } else {
    form.hidden = false;
    card.hidden = true;
    form.innerHTML = questions.map((q, i) => `
      <div class="q-item" data-qid="${esc(q.id)}">
        <p>${i + 1}. ${esc(q.text)}${q.reverse ? ' <span class="badge">反向计分</span>' : ""}</p>
        <div class="q-scale">${[1, 2, 3, 4, 5].map((v, vi) => `<label><input type="radio" name="${esc(q.id)}" value="${v}" ${quizAnswers[q.id] === v ? "checked" : ""}><span>${v}·${MOODS[vi][1]}</span></label>`).join("")}</div>
      </div>`).join("");
    $$("#quiz-form input[type=radio]").forEach((r) => r.addEventListener("change", () => {
      quizAnswers[r.name] = Number(r.value);
      $("#quiz-progress").textContent = `共 ${questions.length} 题 · 已答 ${Object.keys(quizAnswers).length} 题（1=没有 2=很少 3=有时 4=经常 5=总是）`;
    }));
  }
  renderConstitutionResult();
}

function constitutionBars(rec) {
  const s = rec.scores || {};
  const v = (id) => Number(s[id]) || 0;
  const rows = [
    ["寒（怕冷）", "热（易上火）", v("yangxu") + v("qixu") * 0.4, v("yinxu") + v("shire") + v("xueyu") * 0.3],
    ["虚（易累）", "实（郁滞重）", v("qixu") + v("yangxu") + v("yinxu") + v("xueyu") * 0.6, v("tanshi") + v("shire") + v("qiyu") * 0.5],
    ["燥（偏干）", "湿（偏黏重）", v("yinxu") * 0.8 + v("xueyu") * 0.3, v("tanshi") + v("shire") * 0.8],
  ];
  return `<div class="state-bars">${rows.map(([l, r, a, b]) => {
    const sum = a + b || 1;
    const p = Math.round((b / sum) * 100);
    return `<div class="state-row"><span>${l}</span><div class="state-track"><i style="width:${p}%"></i><b style="left:${p}%"></b></div><span class="right">${r}</span></div>`;
  }).join("")}</div>`;
}

function renderConstitutionResult() {
  const p = activeProfile();
  const rec = constitutionOf(p.id);
  const box = $("#constitution-result");
  if (!rec) { box.hidden = true; return; }
  box.hidden = false;
  const plan = CONSTITUTION_DATA.plans.find((x) => x.id === rec.primary);
  const primaryLabel = (rec.labels && rec.labels[rec.primary]) || (rec.isBalanced ? "是" : "倾向");
  const scoresRows = CONSTITUTION_DATA.types.map((t) => `<div class="score-item">${esc(t.name)}<br><b>${rec.scores[t.id] ?? 0}</b> 分${rec.labels && rec.labels[t.id] ? ` · ${esc(rec.labels[t.id])}` : ""}</div>`).join("");
  box.innerHTML = `
    <div class="card-head"><h3>体质判定结果</h3><span class="badge">${rec.mode === "quick" ? "快速自测" : "标准精测"}</span></div>
    <div class="constitution-hero">
      <div class="constitution-seal" aria-label="主体质印章"><span>${esc(constitutionName(rec.primary).slice(0, 2))}</span><small>${esc(primaryLabel)}</small></div>
      <div class="constitution-summary">
        <p>主体质：<b>${esc(constitutionName(rec.primary))}</b>（${esc(primaryLabel)}）${rec.secondary.length ? `；兼夹：${rec.secondary.map((id) => esc(constitutionName(id))).join("、")}` : ""}${rec.isBalanced ? "；阴阳气血总体平和" : ""}</p>
        ${constitutionBars(rec)}
        <p class="vh-hint">三条状态条是日常倾向示意，不是化验单；偏哪边就把饮食作息往中间拉一点。</p>
      </div>
    </div>
    <div class="radar-wrap">${generateRadarSvg(rec.scores)}</div>
    <div class="score-list">${scoresRows}</div>
    ${plan ? `<h3>调理方案</h3><ul><li>食材：${plan.foods.map(esc).join("、")}</li><li>代茶饮：${esc(plan.tea)}</li><li>起居：${esc(plan.lifestyle)}</li><li>推荐穴位：${plan.acupoints.map((id) => { const a = getAcupoint(id); return a ? `<button type="button" class="acupoint-chip" data-acu="${esc(a.id)}">📍 ${esc(a.name)}</button>` : ""; }).join(" ")}</li></ul>` : ""}
    <p class="disclaimer">体质是倾向，不是疾病诊断；结果仅供参考，不替代医师诊疗。</p>`;
  $$("#constitution-result .acupoint-chip").forEach((c) => c.addEventListener("click", () => openDetail("acupoint", c.dataset.acu)));
}
$$(".mode-row [data-mode]").forEach((b) => b.addEventListener("click", () => { quizMode = b.dataset.mode; quizAnswers = {}; quizCursor = 0; renderConstitution(); }));
$$(".mode-row [data-quizview]").forEach((b) => b.addEventListener("click", () => { quizView = b.dataset.quizview; renderConstitution(); }));
$("#btn-reset-quiz").addEventListener("click", () => { quizAnswers = {}; quizCursor = 0; renderConstitution(); });
$("#btn-submit-quiz").addEventListener("click", () => {
  const r = scoreConstitution(quizAnswers, quizMode);
  if (!r.ok) { toast(`还有 ${r.missingIds.length} 题未作答`); return; }
  const p = activeProfile();
  state.constitution[p.id] = { scores: r.scores, labels: r.labels, primary: r.primary, secondary: r.secondary, isBalanced: r.isBalanced, mode: r.mode, at: Date.now() };
  persist();
  renderConstitutionResult();
  toast("体质结果已保存到本机");
});

/* ---------- consult (v2 body map + visual tongue cards + eight principles) ---------- */
let consultResult = null;
let activeBodyPart = "";
const selectedSymSet = new Set();
const tongueSelection = { color: "淡红", shape: "正常", coat: "薄白" };

function renderBodyMapPanel() {
  const panel = $("#body-map-panel");
  if (!panel) return;
  const activeObj = BODY_PARTS.find((b) => b.id === activeBodyPart);
  panel.innerHTML = `
    <div class="bm-svg-box">${bodyMapSvg(activeBodyPart)}</div>
    <p class="bm-caption">${activeObj ? `<b>${activeObj.label}</b>：${activeObj.hint}` : "点击人体任意部位，快速筛选该处常见症状"}</p>`;
  $$(".body-part", panel).forEach((g) => {
    const pick = () => {
      activeBodyPart = activeBodyPart === g.dataset.body ? "" : g.dataset.body;
      renderBodyMapPanel();
      renderSymptomGroups();
    };
    g.addEventListener("click", pick);
    g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
  });
}

function renderSymptomGroups() {
  const pills = $("#body-filter-pills");
  if (pills) {
    pills.innerHTML = `<button type="button" class="pill-btn${activeBodyPart === "" ? " active" : ""}" data-part="">全部部位</button>` +
      BODY_PARTS.map((b) => `<button type="button" class="pill-btn${activeBodyPart === b.id ? " active" : ""}" data-part="${b.id}">${b.label}</button>`).join("");
    $$("button", pills).forEach((btn) => btn.addEventListener("click", () => {
      activeBodyPart = btn.dataset.part;
      renderBodyMapPanel();
      renderSymptomGroups();
    }));
  }
  const activeObj = BODY_PARTS.find((b) => b.id === activeBodyPart);
  const groups = activeObj ? SYNDROME_DATA.symptomGroups.filter((g) => g.id === activeObj.group) : SYNDROME_DATA.symptomGroups;
  $("#symptom-groups").innerHTML = groups.map((g) => `
    <div class="sym-group" data-group="${esc(g.id)}">
      <h4>${esc(g.label)}</h4>
      <div class="sym-chips">${g.items.map(([k, label]) => `<label class="sym-chip"><input type="checkbox" value="${esc(k)}" ${selectedSymSet.has(k) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div>
    </div>`).join("");
  $$("#symptom-groups input[type=checkbox]").forEach((cb) => cb.addEventListener("change", () => {
    if (cb.checked) selectedSymSet.add(cb.value);
    else selectedSymSet.delete(cb.value);
    updateSelectedSymCount();
  }));
  updateSelectedSymCount();
}

function updateSelectedSymCount() {
  const badge = $("#selected-sym-count");
  if (badge) badge.textContent = `已选 ${selectedSymSet.size} 项`;
}

function renderTongueCardsPanel() {
  const live = $("#tongue-preview");
  if (live) {
    live.innerHTML = `
      <div class="tongue-live-box">
        ${composeTongueSvg(tongueSelection.color, tongueSelection.shape, tongueSelection.coat, "tongue-svg")}
        <div>
          <p class="tl-title">当前合成舌象：<b>${esc(tongueSelection.color)}舌 · ${esc(tongueSelection.shape)} · ${esc(tongueSelection.coat)}苔</b></p>
          <p class="vh-hint">${esc(tongueMnemonic(tongueSelection.color, tongueSelection.shape, tongueSelection.coat))}</p>
        </div>
      </div>`;
  }
  const panel = $("#tongue-cards-panel");
  if (!panel) return;
  panel.innerHTML = `
    <div class="tc-group">
      <div class="tc-label">1. 舌色（看舌体底色）</div>
      <div class="tongue-card-grid">${TONGUE_COLORS.map((item) => tongueCardSvg("color", item, tongueSelection.color === item.v)).join("")}</div>
    </div>
    <div class="tc-group">
      <div class="tc-label">2. 舌形（看胖瘦、边缘齿印与裂纹）</div>
      <div class="tongue-card-grid">${TONGUE_SHAPES.map((item) => tongueCardSvg("shape", item, tongueSelection.shape === item.v)).join("")}</div>
    </div>
    <div class="tc-group">
      <div class="tc-label">3. 舌苔（看表面覆盖物厚薄与颜色）</div>
      <div class="tongue-card-grid">${TONGUE_COATS.map((item) => tongueCardSvg("coat", item, tongueSelection.coat === item.v)).join("")}</div>
    </div>`;
  $$(".tongue-card", panel).forEach((btn) => btn.addEventListener("click", () => {
    tongueSelection[btn.dataset.tongue] = btn.dataset.value;
    renderTongueCardsPanel();
  }));
}

function renderConsult() {
  const p = activeProfile();
  $("#flag-pregnant").checked = !!(p.flags && p.flags.pregnant);
  $("#flag-child").checked = !!(p.flags && p.flags.child);
  $("#flag-chronic").checked = !!(p.flags && p.flags.chronic);
  renderBodyMapPanel();
  renderSymptomGroups();
  renderTongueCardsPanel();
  if (consultResult) renderConsultResult(consultResult, false);
  else $("#consult-result").hidden = true;
}

$("#btn-clear-consult").addEventListener("click", () => {
  selectedSymSet.clear();
  activeBodyPart = "";
  tongueSelection.color = "淡红";
  tongueSelection.shape = "正常";
  tongueSelection.coat = "薄白";
  $("#consult-freetext").value = "";
  consultResult = null;
  renderConsult();
  toast("已清空症状与舌象");
});

$("#btn-diagnose").addEventListener("click", () => {
  const p = activeProfile();
  const flags = { pregnant: $("#flag-pregnant").checked, child: $("#flag-child").checked, chronic: $("#flag-chronic").checked };
  p.flags = flags;
  const symptoms = [...selectedSymSet];
  const intake = {
    symptoms,
    freeText: $("#consult-freetext").value,
    tongue: { ...tongueSelection },
    profileFlags: flags,
  };
  const r = evaluateConsultation(intake, { flags });
  consultResult = { intake, r, at: Date.now() };
  state.consultHistory.push({ at: Date.now(), profileId: p.id, symptoms, tongue: intake.tongue, top: r.candidates && r.candidates[0] ? r.candidates[0].syndromeId : null });
  persist();
  renderConsultResult(consultResult, true);
});

function renderConsultResult(payload, scroll) {
  const { r } = payload;
  const box = $("#consult-result");
  box.hidden = false;
  if (r.blocked) {
    box.className = "card result-card emergency";
    box.innerHTML = `<h3>🚨 急症警示</h3><p class="triggers">命中：${r.triage.triggers.map(esc).join("；")}</p><p>${esc(r.triage.advice)}</p><p><b>请立即拨打 120 或前往最近医院急诊。</b></p>`;
    if (scroll) box.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  box.className = "card result-card";
  if (r.insufficient) {
    box.innerHTML = `<h3>辨证结果</h3><p>${esc(r.message)}</p>`;
    if (scroll) box.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  const topId = r.candidates[0] ? r.candidates[0].syndromeId : "";
  const cand = r.candidates.map((c) => `
    <div class="q-item">
      <p><b>${esc(c.name)}</b> · 匹配度 <b>${Math.round(c.confidence * 100)}%</b>（${esc(c.confidenceLabel)}） <button type="button" class="pill-btn ghost sm-btn" data-open-syn="${esc(c.syndromeId)}">查看证候详解</button></p>
      <p class="vh-hint">推导依据：${c.matchedReasons.map(esc).join("、")}</p>
    </div>`).join("");
  const cp = r.carePlan;
  box.innerHTML = `
    <h3>本地规则辨证结果</h3>
    ${cand}
    ${eightPrinciplesBarsHtml(topId)}
    <h3>居家安全调理包</h3>
    <ul>
      <li>食疗参考：${(cp.foods || []).map(esc).join("、") || "暂无"}</li>
      <li>代茶饮参考：${(cp.teas || []).map(esc).join("；") || "暂无"}</li>
      ${cp.herbs && cp.herbs.length ? `<li>推荐本草（点看实拍图）：${cp.herbs.map((h) => herbChipHtml(h)).join(" ")}</li>` : ""}
      <li>起居建议：${esc(cp.lifestyle)}</li>
      <li>推荐穴位：${(cp.acupoints || []).map((a) => `<button type="button" class="acupoint-chip" data-acu="${esc(a.id)}">📍 ${esc(a.name)} · ${esc(a.code)}</button>`).join(" ") || "暂无"}</li>
    </ul>
    ${cp.excludedSafety && cp.excludedSafety.length ? `<p class="safety-note">已按人群安全规则剔除：${cp.excludedSafety.map((e) => esc(e.name) + "（" + esc(e.reason) + "）").join("；")}</p>` : ""}
    <p class="safety-note">就医信号：${r.seekDoctorSigns.map(esc).join("；")}</p>
    <p class="disclaimer">本结果由本地规则生成，仅供养生参考，不构成诊断或处方，不替代执业医师。</p>
    <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-open-ai">AI 深度追问</button><button type="button" class="pill-btn ghost" id="btn-copy-consult">复制标准四诊 Prompt</button></div>`;
  $$("#consult-result .acupoint-chip").forEach((c) => c.addEventListener("click", () => openDetail("acupoint", c.dataset.acu)));
  $$("#consult-result .herb-chip").forEach((c) => c.addEventListener("click", () => openDetail("herb", c.dataset.herb)));
  $$("#consult-result [data-open-syn]").forEach((b) => b.addEventListener("click", () => openDetail("syndrome", b.dataset.openSyn)));
  const aiBtn = $("#btn-open-ai");
  if (aiBtn) aiBtn.addEventListener("click", openAi);
  const cpBtn = $("#btn-copy-consult");
  if (cpBtn) cpBtn.addEventListener("click", () => copyPrompt());
  if (scroll) box.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- materia (v2 visual cards + herb badges + acupoint zones + formula cards) ---------- */
const KIND_LABEL = { herb: "本草", acupoint: "穴位", formula: "名方", syndrome: "证候" };
let herbCategoryFilter = "";

function renderMateria() {
  const q = $("#search-input").value;
  const kind = $("#kind-filter").value;
  const catBar = $("#herb-cat-pills");
  if (catBar) {
    if (!kind || kind === "herb") {
      const cats = Object.keys(HERB_CATEGORY_META);
      catBar.hidden = false;
      catBar.innerHTML = `<button type="button" class="pill-btn${herbCategoryFilter === "" ? " active" : ""}" data-hcat="">全部功效</button>` +
        cats.map((c) => `<button type="button" class="pill-btn${herbCategoryFilter === c ? " active" : ""}" data-hcat="${c}">${c}</button>`).join("");
      $$("button", catBar).forEach((b) => b.addEventListener("click", () => {
        herbCategoryFilter = b.dataset.hcat;
        if (herbCategoryFilter && $("#kind-filter").value !== "herb") $("#kind-filter").value = "herb";
        renderMateria();
      }));
    } else {
      catBar.hidden = true;
      herbCategoryFilter = "";
    }
  }
  let list = search(q, kind ? { kind } : {});
  if (herbCategoryFilter) list = list.filter((x) => x.kind === "herb" && x.category === herbCategoryFilter);

  $("#search-results").innerHTML = list.length
    ? list.map((x) => {
      if (x.kind === "herb") {
        const h = getHerb(x.id);
        return `<div class="result-item herb-card" data-kind="herb" data-id="${esc(x.id)}">
          ${herbPhotoHtml(h)}
          <div class="herb-card-body">
            <div class="ri-head"><span class="ri-name">${esc(h.name)}</span><span class="herb-nature-text">${esc(h.nature)}</span></div>
            ${natureBarSvg(h.nature)}
            ${flavorTags(h.nature)}
            <div class="ri-cat">${esc(h.effects)}</div>
          </div>
        </div>`;
      }
      if (x.kind === "acupoint") {
        const a = getAcupoint(x.id);
        const zone = acupointZoneFor(a.id);
        return `<div class="result-item acu-card" data-kind="acupoint" data-id="${esc(x.id)}">
          <div class="ri-head"><span class="ri-kind">📍 ${esc(zone || a.region)}区 · ${esc(a.code)}</span><span class="ri-name">${esc(a.name)}</span></div>
          <div class="ri-sub">${esc(a.meridian)}</div>
          <div class="ri-cat">${esc(a.uses)}</div>
          <div class="ri-foot"><span class="badge">点看人体定位图</span></div>
        </div>`;
      }
      if (x.kind === "formula") {
        const f = getFormula(x.id);
        return `<div class="result-item formula-card" data-kind="formula" data-id="${esc(x.id)}">
          <div class="ri-head"><span class="ri-kind">📜 名方 · 理法赏析</span><span class="ri-name">${esc(f.name)}</span></div>
          <div class="ri-sub">${esc(f.source)} · ${esc(f.pathogenesis)}</div>
          <div class="ri-cat">${esc(f.actions)}</div>
          <div class="ri-foot"><span class="badge">点看君臣佐使图</span></div>
        </div>`;
      }
      const s = getSyndrome(x.id);
      return `<div class="result-item syn-card" data-kind="syndrome" data-id="${esc(x.id)}">
        <div class="ri-head"><span class="ri-kind">🧭 常见证候</span><span class="ri-name">${esc(s ? s.name : x.name)}</span></div>
        <div class="ri-cat">${esc(s ? s.summary : (x.category || ""))}</div>
      </div>`;
    }).join("")
    : `<p class="vh-hint">没有匹配结果，换个关键词试试</p>`;
  $$("#search-results .result-item").forEach((it) => it.addEventListener("click", () => openDetail(it.dataset.kind, it.dataset.id)));
}
$("#search-input").addEventListener("input", renderMateria);
$("#kind-filter").addEventListener("change", () => { if ($("#kind-filter").value !== "herb") herbCategoryFilter = ""; renderMateria(); });

/* ---------- detail drawer (v2 visual embeds) ---------- */
function openDetail(kind, id) {
  let title = "详情";
  let html = "";
  if (kind === "herb") {
    const h = getHerb(id); if (!h) return;
    title = `${h.name} · 本草真容卡`;
    html = `
      <div class="detail-visual">${herbCardVisual(h, { mode: "detail" })}<p class="herb-photo-caption">药材实物参考图（Wikimedia Commons 开源图源，本地加载）</p></div>
      <p class="vh-hint">分类：${esc(h.category)} · 性味：${esc(h.nature)} · 归${h.meridians.map(esc).join("、")}经</p>
      <p><b>功效：</b>${esc(h.effects)}</p>
      <p><b>食疗搭配：</b>${esc(h.combos)}</p>
      <p><b>适用体质：</b>${h.constitutions.map(esc).join("、")}</p>
      <p class="safety-note">禁忌：${esc(h.contraindications)}</p>
      <p class="vh-hint">孕期${h.pregnantSafe ? "可用（仍需咨询）" : "慎用/禁用"} · 儿童${h.childSafe ? "可用（减量咨询）" : "慎用/禁用"}</p>
      <p class="disclaimer">本草信息仅供学习，不可自行抓药服用。</p>`;
  } else if (kind === "acupoint") {
    const a = getAcupoint(id); if (!a) return;
    title = `${a.name}（${a.code}）`;
    html = `
      <div class="detail-visual acu-visual-wrap">${acupointBodySvg(a.id, a.name)}</div>
      <p class="vh-hint">${esc(a.code)} · ${esc(a.meridian)} · 部位：${esc(acupointZoneFor(a.id) || a.region)}</p>
      <p><b>精准定位：</b>${esc(a.location)}</p>
      <p><b>居家手法：</b>${esc(a.method)}</p>
      <p><b>常用于：</b>${esc(a.uses)}</p>
      <p class="safety-note">禁忌：${esc(a.contraindications)}</p>
      <p class="vh-hint">孕期${a.pregnantSafe ? "可用（轻手法）" : "禁用"} · 儿童${a.childSafe ? "可用（轻手法）" : "慎用"}</p>`;
  } else if (kind === "formula") {
    const f = getFormula(id); if (!f) return;
    title = `${f.name} · 君臣佐使`;
    const matchedHerbs = HERBS.filter((h) => f.composition.includes(h.name));
    html = `
      <p class="vh-hint">${esc(f.source)} · ${esc(f.pathogenesis)}</p>
      ${formulaHierarchySvg(f)}
      ${matchedHerbs.length ? `<p><b>方中本草真容（点看详情）：</b><br>${matchedHerbs.map(herbChipHtml).join(" ")}</p>` : ""}
      <p><b>功效：</b>${esc(f.actions)}</p>
      <p><b>适用证：</b>${esc(f.pattern)}</p>
      <p><b>常见中成药科普：</b>${esc(f.otc)}</p>
      <p class="safety-note">${esc(f.disclaimer)}</p>`;
  } else if (kind === "syndrome") {
    const s = getSyndrome(id); if (!s) return;
    title = `${s.name} · 证候图解`;
    const relatedHerbs = (s.care && s.care.teaIds ? s.care.teaIds : []).map(getHerb).filter(Boolean);
    html = `
      <p>${esc(s.summary)}</p>
      ${eightPrinciplesBarsHtml(s.id)}
      <p><b>常见表现：</b>${s.symptoms.map((x) => { const lbl = findSymLabel(x.key); return `${esc(lbl)}(权重${x.weight})`; }).join("、")}</p>
      <p><b>舌象倾向：</b>${s.tongue.colors.map(esc).join("/")} · ${s.tongue.coats.map(esc).join("/")}</p>
      ${relatedHerbs.length ? `<p><b>常见调理本草：</b><br>${relatedHerbs.map(herbChipHtml).join(" ")}</p>` : ""}
      <p class="safety-note">就医信号：${esc(s.seekDoctor)}</p>`;
  }
  $("#detail-title").textContent = title;
  $("#detail-body").innerHTML = html;
  $$("#detail-body .herb-chip").forEach((c) => c.addEventListener("click", () => openDetail("herb", c.dataset.herb)));
  openDrawer("detail-drawer");
}
function findSymLabel(key) {
  for (const g of SYNDROME_DATA.symptomGroups) for (const [k, label] of g.items) if (k === key) return label;
  return key;
}
$$("[data-close]").forEach((b) => b.addEventListener("click", () => closeDrawer(b.dataset.close)));

/* ---------- academy (v5 6 interactive labs incl. 望闻问切 + 5-book classics library + 5-stage 21-lesson deep flashcards) ---------- */
let activeLabTab = "sizhen";
const sizhenState = { pillar: "wang", faceId: "normal", askIdx: 0, pulseId: "ping", pressure: "mid" };
let activeWuxing = "wood";
const yinyangValues = { late: 2, cold: 1, anxiety: 2, exercise: 2 };
const healthSixPicks = {};
let activeTongueWall = 0;
let activeClinicCaseId = null;
let clinicStepIdx = 0;
let clinicPicks = [];
let activeBookId = "neijing";

function buildKnowledgeLinksHtml(herbIds = [], acuIds = [], formulaIds = []) {
  const parts = [];
  for (const id of herbIds || []) {
    const h = getHerb(id);
    if (h) parts.push(herbChipHtml(h));
  }
  for (const id of acuIds || []) {
    const a = getAcupoint(id);
    if (a) parts.push(`<button type="button" class="link-chip acu-chip" data-open-kind="acupoint" data-open-id="${esc(a.id)}">📍 ${esc(a.name)}（${esc(a.code)}）</button>`);
  }
  for (const id of formulaIds || []) {
    const f = getFormula(id);
    if (f) parts.push(`<button type="button" class="link-chip formula-chip" data-open-kind="formula" data-open-id="${esc(f.id)}">📜 ${esc(f.name)}</button>`);
  }
  return parts.join(" ");
}

function bindKnowledgeChips(root) {
  $$(".herb-chip", root).forEach((c) => c.addEventListener("click", () => openDetail("herb", c.dataset.herb)));
  $$("[data-open-kind]", root).forEach((b) => b.addEventListener("click", () => openDetail(b.dataset.openKind, b.dataset.openId)));
}

function renderAcademyLab() {
  const box = $("#academy-lab");
  if (!box) return;
  const tabs = [
    ["sizhen", "🔍 望闻问切实训"],
    ["healthsix", "🩺 健康六大标准"],
    ["wuxing", "☯ 五行生克罗盘"],
    ["yinyang", "⚖ 阴阳消长天平"],
    ["tonguewall", "👅 舌诊 3×3 墙"],
    ["clinic", "🏥 坐堂小郎中闯关"],
  ];
  let bodyHtml = "";
  if (activeLabTab === "sizhen") {
    bodyHtml = sizhenLabHtml(sizhenState);
  } else if (activeLabTab === "healthsix") {
    bodyHtml = healthSixLabHtml(healthSixPicks);
  } else if (activeLabTab === "wuxing") {
    bodyHtml = `
      <div class="lab-split">
        <div class="wx-compass">${wuxingSvg(activeWuxing)}</div>
        <div class="wx-side">${wuxingDetailHtml(activeWuxing)}</div>
      </div>`;
  } else if (activeLabTab === "yinyang") {
    bodyHtml = `
      <p class="vh-hint">拖动下方生活习惯滑块，实时观察太极偏斜与身体发出的信号（阴 = 滋润冷却，阳 = 温煦动力）。</p>
      <div class="lab-split yy-split">
        <div class="yy-left">
          <div id="yy-svg-box">${yinyangSvg(yinyangValues)}</div>
          <div id="yy-bars-box">${yinyangBars(yinyangValues)}</div>
        </div>
        <div class="yy-sliders">
          ${YINYANG_SLIDERS.map((s) => `<label class="yy-slider-item">
            <div class="yy-s-head"><span>${s.icon} <b>${s.label}</b> <small>${s.tip}</small></span><b id="yy-val-${s.id}">${yinyangValues[s.id]} / ${s.max}</b></div>
            <input type="range" min="0" max="${s.max}" step="1" value="${yinyangValues[s.id]}" data-yys="${s.id}">
          </label>`).join("")}
        </div>
      </div>`;
  } else if (activeLabTab === "tonguewall") {
    bodyHtml = `<p class="vh-hint">点击任意一种常见舌象，放大看特征与 1 句速记口诀，下次照镜子一眼就能认出。</p>${tongueWallHtml(activeTongueWall)}`;
  } else {
    bodyHtml = renderClinicBodyHtml();
  }

  box.innerHTML = `
    <div class="card-head"><h3>🧪 中医互动实验室</h3><span class="badge">边玩边懂 · 告别死记硬背</span></div>
    <div class="lab-tabs">${tabs.map(([id, label]) => `<button type="button" class="pill-btn${activeLabTab === id ? " active" : ""}" data-lab="${id}">${label}</button>`).join("")}</div>
    <div class="lab-stage">${bodyHtml}</div>`;

  $$(".lab-tabs button", box).forEach((b) => b.addEventListener("click", () => {
    activeLabTab = b.dataset.lab;
    renderAcademyLab();
  }));

  if (activeLabTab === "sizhen") {
    $$("[data-sz-pillar]", box).forEach((b) => b.addEventListener("click", () => { sizhenState.pillar = b.dataset.szPillar; renderAcademyLab(); }));
    $$("[data-sz-face]", box).forEach((b) => b.addEventListener("click", () => { sizhenState.faceId = b.dataset.szFace; renderAcademyLab(); }));
    $$("[data-sz-ask]", box).forEach((b) => b.addEventListener("click", () => { sizhenState.askIdx = Number(b.dataset.szAsk); renderAcademyLab(); }));
    $$("[data-sz-pulse]", box).forEach((b) => b.addEventListener("click", () => { sizhenState.pulseId = b.dataset.szPulse; renderAcademyLab(); }));
    $$("[data-sz-depth]", box).forEach((b) => b.addEventListener("click", () => { sizhenState.pressure = b.dataset.szDepth; renderAcademyLab(); }));
    $$("[data-sz-jump-lab]", box).forEach((b) => b.addEventListener("click", () => { activeLabTab = b.dataset.szJumpLab; renderAcademyLab(); }));
    $$("[data-open-classic]", box).forEach((b) => b.addEventListener("click", () => openClassicChapter(b.dataset.openClassic)));
    $$("[data-jump-lesson]", box).forEach((b) => b.addEventListener("click", () => openLesson(b.dataset.jumpLesson)));
    $$("[data-jump-view]", box).forEach((b) => b.addEventListener("click", () => switchView(b.dataset.jumpView)));
  } else if (activeLabTab === "healthsix") {
    $$(".h6-opt", box).forEach((b) => b.addEventListener("click", () => {
      healthSixPicks[b.dataset.h6] = Number(b.dataset.idx);
      renderAcademyLab();
    }));
    const resetBtn = $("#btn-h6-reset", box);
    if (resetBtn) resetBtn.addEventListener("click", () => {
      for (const k of Object.keys(healthSixPicks)) delete healthSixPicks[k];
      renderAcademyLab();
    });
    $$("[data-open-classic]", box).forEach((b) => b.addEventListener("click", () => openClassicChapter(b.dataset.openClassic)));
  } else if (activeLabTab === "wuxing") {
    $$(".wx-node", box).forEach((g) => {
      const pick = () => { activeWuxing = g.dataset.wx; renderAcademyLab(); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
    });
  } else if (activeLabTab === "yinyang") {
    $$("input[data-yys]", box).forEach((inp) => inp.addEventListener("input", () => {
      yinyangValues[inp.dataset.yys] = Number(inp.value);
      const valEl = $(`#yy-val-${inp.dataset.yys}`, box);
      if (valEl) valEl.textContent = `${inp.value} / 5`;
      $("#yy-svg-box", box).innerHTML = yinyangSvg(yinyangValues);
      $("#yy-bars-box", box).innerHTML = yinyangBars(yinyangValues);
    }));
  } else if (activeLabTab === "tonguewall") {
    $$(".tw-item", box).forEach((b) => b.addEventListener("click", () => {
      activeTongueWall = Number(b.dataset.tw);
      renderAcademyLab();
    }));
  } else if (activeLabTab === "clinic") {
    bindClinicEvents(box);
  }
}

function renderClassics() {
  const shelf = $("#academy-classics");
  if (!shelf) return;
  const readSet = new Set(state.gamification.readClassics || []);
  shelf.innerHTML = classicsShelfHtml(activeBookId, readSet);
  $$(".book-card", shelf).forEach((b) => b.addEventListener("click", () => {
    activeBookId = b.dataset.book;
    renderClassics();
  }));
  $$(".chapter-card", shelf).forEach((c) => c.addEventListener("click", () => openClassicChapter(c.dataset.chapter)));
}

function openClassicChapter(chapterId) {
  const found = getClassicChapter(chapterId);
  if (!found) return;
  activeBookId = found.book.id;
  renderClassics();
  const reader = $("#classic-reader");
  const readSet = new Set(state.gamification.readClassics || []);
  const linksHtml = buildKnowledgeLinksHtml(found.chapter.herbs, found.chapter.acupoints, found.chapter.formulas);
  reader.hidden = false;
  reader.innerHTML = classicReaderHtml(found.book, found.chapter, readSet, linksHtml);
  bindKnowledgeChips(reader);
  $("#btn-close-classic", reader).addEventListener("click", () => {
    reader.hidden = true;
    $("#academy-classics").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("#btn-mark-classic", reader).addEventListener("click", () => {
    const set = new Set(state.gamification.readClassics || []);
    if (!set.has(found.chapter.id)) {
      set.add(found.chapter.id);
      state.gamification.readClassics = [...set];
      state.gamification.xp = (state.gamification.xp || 0) + 10;
      state.gamification.rank = rankForXp(state.gamification.xp).name;
      persist();
      toast(`已精读「${found.chapter.num}」+10 XP！当前段位：${state.gamification.rank}`);
      renderClassics();
      if (activeLabTab === "clinic") renderAcademyLab();
      openClassicChapter(found.chapter.id);
    } else {
      toast("本讲已标记精读");
    }
  });
  $$("[data-open-classic]", reader).forEach((b) => b.addEventListener("click", () => openClassicChapter(b.dataset.openClassic)));
  reader.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderClinicBodyHtml() {
  const solved = new Set(state.gamification.solvedCases || []);
  const header = clinicHeaderHtml(state.gamification);
  if (!activeClinicCaseId) {
    return `${header}
      <p class="vh-hint">教学演练虚拟病例（不构成真实诊疗）：挑一位来访者，分 3 步辨证、选茶饮、选安全穴位，全对赚 <b>+40 XP</b> 升级段位（药童 → 学徒 → 坐堂郎中 → 悬济名医）。已通关 <b>${solved.size} / ${CLINIC_CASES.length}</b> 关。</p>
      <div class="clinic-grid">${CLINIC_CASES.map((c) => clinicCaseCardHtml(c, solved.has(c.id))).join("")}</div>`;
  }
  const c = CLINIC_CASES.find((x) => x.id === activeClinicCaseId);
  if (!c) { activeClinicCaseId = null; return renderClinicBodyHtml(); }
  if (clinicStepIdx >= c.steps.length) {
    const res = gradeClinicCase(c, clinicPicks);
    return `${header}
      <div class="clinic-room">
        <div class="card-head"><h4>${res.ok ? "🎉 接诊通关！" : "📝 接诊复盘"} · ${esc(c.title)}</h4><button type="button" class="pill-btn ghost" id="btn-clinic-back">返回病例列表</button></div>
        <p>答对 <b>${res.correct} / ${res.total}</b> 步，本次经验 <b>+${res.xp} XP</b>。</p>
        <div class="clinic-summary">${res.details.map((d, i) => `<div class="quiz-explain ${d.ok ? "ok" : "bad"}">第 ${i + 1} 步：${d.ok ? "✓ 答对了" : "✗ 稍有偏差"} · ${esc(d.explain)}</div>`).join("")}</div>
        <div class="quiz-actions">
          <button type="button" class="primary-btn" id="btn-clinic-back-2">挑下一位来访者</button>
          <button type="button" class="pill-btn ghost" id="btn-clinic-retry">重玩本关</button>
        </div>
      </div>`;
  }
  return `${header}
    <div class="clinic-room">
      <div class="card-head"><h4>虚拟接诊 · ${esc(c.title)} <span class="badge">${esc(c.tag)}</span></h4><button type="button" class="pill-btn ghost" id="btn-clinic-back">返回列表</button></div>
      <div class="clinic-story">💬 <b>来访主诉（教学演练）：</b>${esc(c.story)}</div>
      ${clinicStepHtml(c, clinicStepIdx)}
    </div>`;
}

function bindClinicEvents(box) {
  $$(".clinic-case", box).forEach((b) => b.addEventListener("click", () => {
    activeClinicCaseId = b.dataset.case;
    clinicStepIdx = 0;
    clinicPicks = [];
    renderAcademyLab();
  }));
  const back = () => { activeClinicCaseId = null; clinicStepIdx = 0; clinicPicks = []; renderAcademyLab(); };
  const b1 = $("#btn-clinic-back", box);
  const b2 = $("#btn-clinic-back-2", box);
  if (b1) b1.addEventListener("click", back);
  if (b2) b2.addEventListener("click", back);
  const retry = $("#btn-clinic-retry", box);
  if (retry) retry.addEventListener("click", () => { clinicStepIdx = 0; clinicPicks = []; renderAcademyLab(); });

  const c = CLINIC_CASES.find((x) => x.id === activeClinicCaseId);
  if (c && clinicStepIdx < c.steps.length) {
    const step = c.steps[clinicStepIdx];
    $$(".clinic-opt", box).forEach((btn) => btn.addEventListener("click", () => {
      if (clinicPicks[clinicStepIdx] != null) return;
      const pick = Number(btn.dataset.pick);
      clinicPicks[clinicStepIdx] = pick;
      const ok = pick === step.answer;
      $$(".clinic-opt", box).forEach((o, i) => {
        o.disabled = true;
        if (i === step.answer) o.classList.add("right");
        else if (i === pick) o.classList.add("wrong");
      });
      const fb = $(".clinic-feedback", box);
      fb.hidden = false;
      fb.className = "clinic-feedback quiz-explain " + (ok ? "ok" : "bad");
      fb.textContent = (ok ? "✓ 判断准确！" : "✗ 可以再想想：") + step.explain;
      const nextBtn = $("#btn-clinic-next", box);
      nextBtn.hidden = false;
      nextBtn.textContent = clinicStepIdx === c.steps.length - 1 ? "查看接诊总结" : "进入下一步";
    }));
    const nextBtn = $("#btn-clinic-next", box);
    if (nextBtn) nextBtn.addEventListener("click", () => {
      clinicStepIdx += 1;
      if (clinicStepIdx >= c.steps.length) {
        const res = gradeClinicCase(c, clinicPicks);
        const alreadySolved = state.gamification.solvedCases.includes(c.id);
        if (!alreadySolved) {
          state.gamification.xp = (state.gamification.xp || 0) + res.xp;
          if (res.ok) state.gamification.solvedCases.push(c.id);
          state.gamification.rank = rankForXp(state.gamification.xp).name;
          persist();
          toast(res.ok ? `通关！获得 +${res.xp} XP，当前段位：${state.gamification.rank}` : `完成演练 +${res.xp} XP`);
        }
      }
      renderAcademyLab();
    });
  }
}

function renderAcademy() {
  renderAcademyLab();
  renderClassics();
  const stages = CURRICULUM.stages;
  const totalLessons = CURRICULUM.lessons.length;
  const doneCount = CURRICULUM.lessons.filter((l) => state.lessonProgress[l.id] && state.lessonProgress[l.id].done).length;
  $("#academy-index").innerHTML = `<div class="card-head"><h3>📖 ${stages.length} 阶 ${totalLessons} 课 · 深度讲义与双面详解翻牌</h3><span class="badge">已掌握 ${doneCount} / ${totalLessons} 课</span></div>` +
    stages.map((st) => `
      <div class="academy-stage"><h4>${esc(st)}</h4><div class="lesson-grid">
        ${CURRICULUM.lessons.filter((l) => l.stage === st).map((l) => {
          const pr = state.lessonProgress[l.id];
          const cardCount = (l.cards || l.points || []).length;
          return `<div class="lesson-item" data-lesson="${esc(l.id)}">
            <div><b>${esc(l.title)}</b></div>
            ${l.source ? `<div class="lesson-src">${esc(l.source)}</div>` : ""}
            <div class="vh-hint">${esc(l.intro).slice(0, 44)}…</div>
            <div class="lesson-foot"><span class="badge">讲义 + ${cardCount} 张双面卡</span>${pr && pr.done ? `<span class="done">✓ 已掌握 ${pr.best}%</span>` : ""}</div>
          </div>`;
        }).join("")}
      </div></div>`).join("");
  $$("#academy-index .lesson-item").forEach((it) => it.addEventListener("click", () => openLesson(it.dataset.lesson)));
  $("#lesson-view").hidden = true;
}

function openLesson(id) {
  const idx = CURRICULUM.lessons.findIndex((l) => l.id === id);
  const lesson = CURRICULUM.lessons[idx];
  if (!lesson) return;
  const prevLesson = idx > 0 ? CURRICULUM.lessons[idx - 1] : null;
  const nextLesson = idx < CURRICULUM.lessons.length - 1 ? CURRICULUM.lessons[idx + 1] : null;
  const flipped = new Set(state.gamification.flippedCards || []);
  const linksHtml = buildKnowledgeLinksHtml(lesson.herbs, lesson.acupoints, lesson.formulas);
  const box = $("#lesson-view");
  box.hidden = false;
  box.innerHTML = `
    <div class="lesson-detail">
      <div class="card-head">
        <div>
          <span class="badge">${esc(lesson.stage)}${lesson.source ? ` · ${esc(lesson.source)}` : ""}</span>
          <h3>${esc(lesson.title)}</h3>
        </div>
        <button type="button" class="pill-btn ghost" id="btn-back-academy">返回课程列表</button>
      </div>
      <p class="intro">${esc(lesson.intro)}</p>
      ${lesson.quote ? `<blockquote class="classic-quote"><p>「${esc(lesson.quote.text)}」</p><footer>—— ${esc(lesson.quote.source)}</footer></blockquote>` : ""}
      ${Array.isArray(lesson.lecture) && lesson.lecture.length ? `
        <div class="card-head"><h4>📚 深度白话讲义</h4><span class="vh-hint">结合经典原文与生活对照，3 分钟读透</span></div>
        <div class="lecture-grid">${lesson.lecture.map((sec) => `<section class="lecture-box"><h5>${esc(sec.title)}</h5><p>${esc(sec.body)}</p></section>`).join("")}</div>` : ""}
      ${linksHtml ? `<div class="cr-links"><h4>🔗 本课关联本草真容 · 穴位定位 · 名方图解（点击直看）</h4><div class="link-chips">${linksHtml}</div></div>` : ""}
      <div class="card-head fc-section-head">
        <div><h4>🃏 核心口诀 3D 双面翻牌卡</h4><span class="vh-hint">点击任意卡片翻转看完整白话解释、典籍出处与生活对照</span></div>
        <div class="fc-toolbar">
          <button type="button" class="pill-btn ghost" id="btn-flip-all">全部翻开看解释</button>
          <button type="button" class="pill-btn ghost" id="btn-unflip-all">全部合上自测</button>
        </div>
      </div>
      <div id="lesson-flashcards">${flashcardHtml(lesson, flipped)}</div>
      <h3>🎯 情景测验</h3>
      <div id="lesson-quiz">${lesson.quiz.map((q, qi) => `
        <div class="quiz-q" data-qi="${qi}">
          <div class="qtext">${qi + 1}. ${esc(q.q)}</div>
          ${q.options.map((o, oi) => `<label class="quiz-opt"><input type="radio" name="${esc(lesson.id)}_${qi}" value="${oi}"> ${esc(o)}</label>`).join("")}
        </div>`).join("")}</div>
      <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-grade-quiz">提交测验</button></div>
      <div id="quiz-score" class="quiz-explain"></div>
      <div class="cr-nav lesson-nav">
        ${prevLesson ? `<button type="button" class="pill-btn ghost" data-jump-lesson="${esc(prevLesson.id)}">← 上一课：${esc(prevLesson.title)}</button>` : "<span></span>"}
        ${nextLesson ? `<button type="button" class="pill-btn" data-jump-lesson="${esc(nextLesson.id)}">下一课：${esc(nextLesson.title)} →</button>` : ""}
      </div>
    </div>`;
  bindKnowledgeChips(box);
  const syncFlippedState = () => {
    const set = new Set(state.gamification.flippedCards || []);
    $$("#lesson-flashcards .flashcard", box).forEach((card) => {
      const cid = card.dataset.card;
      const isFlipped = card.classList.contains("flipped");
      card.setAttribute("aria-pressed", isFlipped ? "true" : "false");
      if (isFlipped) set.add(cid);
      else set.delete(cid);
    });
    state.gamification.flippedCards = [...set];
    persist();
  };
  $$("#lesson-flashcards .flashcard", box).forEach((card) => card.addEventListener("click", () => {
    card.classList.toggle("flipped");
    syncFlippedState();
  }));
  $("#btn-flip-all", box).addEventListener("click", () => {
    $$("#lesson-flashcards .flashcard", box).forEach((card) => card.classList.add("flipped"));
    syncFlippedState();
  });
  $("#btn-unflip-all", box).addEventListener("click", () => {
    $$("#lesson-flashcards .flashcard", box).forEach((card) => card.classList.remove("flipped"));
    syncFlippedState();
  });
  $$("[data-jump-lesson]", box).forEach((b) => b.addEventListener("click", () => openLesson(b.dataset.jumpLesson)));
  $("#btn-back-academy").addEventListener("click", () => { box.hidden = true; renderAcademy(); });
  $("#btn-grade-quiz").addEventListener("click", () => gradeLesson(lesson));
  box.scrollIntoView({ behavior: "smooth", block: "start" });
}

function gradeLesson(lesson) {
  let correct = 0;
  lesson.quiz.forEach((q, qi) => {
    const sel = $(`input[name="${lesson.id}_${qi}"]:checked`);
    const wrap = $(`#lesson-quiz .quiz-q[data-qi="${qi}"]`);
    const old = wrap.querySelector(".quiz-explain");
    if (old) old.remove();
    const chosen = sel ? Number(sel.value) : -1;
    const right = chosen === q.answer;
    if (right) correct++;
    else state.wrongBook.push({ lessonId: lesson.id, q: q.q, at: Date.now() });
    const div = document.createElement("div");
    div.className = "quiz-explain " + (right ? "ok" : "bad");
    div.textContent = (right ? "✓ 正确。" : `✗ 正确答案：${q.options[q.answer]}。`) + q.explain;
    wrap.appendChild(div);
  });
  const pct = Math.round((correct / lesson.quiz.length) * 100);
  const prev = state.lessonProgress[lesson.id] || { best: 0, done: false };
  const firstPass = !prev.done && pct >= 60;
  state.lessonProgress[lesson.id] = { best: Math.max(prev.best, pct), done: prev.done || pct >= 60 };
  if (firstPass) state.gamification.xp = (state.gamification.xp || 0) + 15;
  state.wrongBook = state.wrongBook.slice(-200);
  persist();
  $("#quiz-score").textContent = `得分 ${pct}%（${correct}/${lesson.quiz.length}）${firstPass ? "，首次通关 +15 XP！" : pct >= 60 ? "，已记录掌握度" : "，建议翻牌复习本课"}`;
  if (firstPass) renderAcademyLab();
}

/* ---------- backup & profile drawers ---------- */
$("#btn-sync").addEventListener("click", () => openSync());
function openSync() {
  const body = $("#profile-body");
  $("#profile-drawer .drawer-head h3").textContent = "💾 备份与导入";
  body.innerHTML = `
    <p class="drawer-note">所有健康档案仅存本机。导出文件已自动脱敏，永不含 AI Key。</p>
    <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-export">导出 JSON</button><label class="pill-btn ghost">导入 JSON<input type="file" id="import-file" accept="application/json" hidden></label></div>
    <textarea id="sync-text" rows="8" style="width:100%;margin-top:12px;font-size:12px" readonly></textarea>`;
  $("#sync-text").value = exportStateJson(state);
  $("#btn-export").addEventListener("click", () => {
    const blob = new Blob([exportStateJson(state)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "xuanjitang-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
    toast("已导出脱敏备份");
  });
  $("#import-file").addEventListener("change", (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = importStateJson(reader.result);
        persist();
        renderToday(); renderProfileSelect();
        toast("导入成功");
        $("#sync-text").value = exportStateJson(state);
      } catch { toast("导入失败：文件不是有效 JSON"); }
    };
    reader.readAsText(f);
  });
  openDrawer("profile-drawer");
}

$("#btn-profile").addEventListener("click", openProfile);
function openProfile() {
  $("#profile-drawer .drawer-head h3").textContent = "👤 家庭档案";
  const body = $("#profile-body");
  const p = activeProfile();
  body.innerHTML = `
    <div class="field"><span>档案列表</span>${state.profiles.map((x) => `<label class="sw"><input type="radio" name="prof-pick" value="${esc(x.id)}" ${x.id === p.id ? "checked" : ""}> ${esc(x.name)}（${esc(x.relation)}）</label>`).join("")}</div>
    <div class="field"><span>当前档案名称</span><input id="prof-name" value="${esc(p.name)}" maxlength="32"></div>
    <div class="field"><span>关系</span><select id="prof-relation">${["本人", "伴侣", "父亲", "母亲", "孩子", "其他"].map((r) => `<option ${r === p.relation ? "selected" : ""}>${r}</option>`).join("")}</select></div>
    <div class="flag-row">
      <label class="sw"><input type="checkbox" id="prof-pregnant" ${p.flags.pregnant ? "checked" : ""}><span>孕期</span></label>
      <label class="sw"><input type="checkbox" id="prof-child" ${p.flags.child ? "checked" : ""}><span>儿童</span></label>
      <label class="sw"><input type="checkbox" id="prof-chronic" ${p.flags.chronic ? "checked" : ""}><span>慢病</span></label>
    </div>
    <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-save-prof">保存档案</button><button type="button" class="pill-btn" id="btn-add-prof">＋ 新建档案</button><button type="button" class="pill-btn ghost" id="btn-del-prof">删除当前</button></div>`;
  $$('input[name="prof-pick"]').forEach((r) => r.addEventListener("change", () => { state.activeProfileId = r.value; persist(); openProfile(); renderToday(); }));
  $("#btn-save-prof").addEventListener("click", () => {
    p.name = $("#prof-name").value.trim().slice(0, 32) || "未命名";
    p.relation = $("#prof-relation").value;
    p.flags = { pregnant: $("#prof-pregnant").checked, child: $("#prof-child").checked, chronic: $("#prof-chronic").checked };
    persist(); renderProfileSelect(); renderToday(); toast("档案已保存");
  });
  $("#btn-add-prof").addEventListener("click", () => {
    const np = { id: "p_" + Date.now().toString(36), name: "新档案", relation: "其他", flags: { pregnant: false, child: false, chronic: false }, birth: "" };
    state.profiles.push(np); state.activeProfileId = np.id; persist(); openProfile(); renderToday();
  });
  $("#btn-del-prof").addEventListener("click", () => {
    if (state.profiles.length <= 1) { toast("至少保留一个档案"); return; }
    state.profiles = state.profiles.filter((x) => x.id !== p.id);
    state.activeProfileId = state.profiles[0].id;
    persist(); openProfile(); renderToday();
  });
  openDrawer("profile-drawer");
}

/* ---------- AI drawer ---------- */
let aiMessages = [];
function currentCtx() {
  const p = activeProfile();
  const cons = constitutionOf(p.id);
  const g = getDailyGuidance(new Date(), cons ? cons.primary : "pinghe");
  const top = consultResult && consultResult.r && consultResult.r.candidates && consultResult.r.candidates[0];
  return {
    stage: "四诊深度追问",
    solarTerm: g.solarTerm,
    constitution: cons ? constitutionName(cons.primary) : "未测",
    conjunction: cons,
    profileFlags: p.flags || {},
    profile: p.flags || {},
    profileText: [p.flags.pregnant ? "孕期" : "", p.flags.child ? "儿童" : "", p.flags.chronic ? "慢病" : ""].filter(Boolean).join("、") || "无",
    symptoms: consultResult ? consultResult.intake.symptoms : [],
    tongueText: consultResult ? `舌色${consultResult.intake.tongue.color}，舌形${consultResult.intake.tongue.shape}，舌苔${consultResult.intake.tongue.coat}` : "未填写",
    topSyndrome: top ? top.name : "未得出",
    history: consultResult && consultResult.r && consultResult.r.carePlan ? consultResult.r : null,
  };
}
function openAi() {
  renderAiConfig();
  renderAiMessages();
  openDrawer("ai-drawer");
}
function renderAiConfig() {
  const cfg = loadAiConfig();
  $("#ai-config").innerHTML = `
    <p class="vh-hint">当前 Key 来源：${cfg.source === "own" ? "本应用已配置" : cfg.source === "fallback-readonly" ? "只读复用紫云阁（不会修改）" : "未配置"}</p>
    <div class="field"><span>API Base URL</span><input id="ai-base" value="${esc(cfg.baseUrl || "https://api.openai.com/v1")}" placeholder="https://api.openai.com/v1"></div>
    <div class="field"><span>模型</span><input id="ai-model" value="${esc(cfg.model || "gpt-4o-mini")}" placeholder="gpt-4o-mini"></div>
    <div class="field"><span>API Key（仅存本机）</span><input id="ai-key" type="password" placeholder="${cfg.apiKey ? "已配置，留空则不修改" : "sk-..."}"></div>
    <button type="button" class="primary-btn" id="btn-save-ai">保存本应用配置</button>`;
  $("#btn-save-ai").addEventListener("click", () => {
    const key = $("#ai-key").value.trim();
    const baseUrl = $("#ai-base").value.trim();
    const model = $("#ai-model").value.trim();
    const cur = loadAiConfig();
    const next = { apiKey: key || (cur.source === "own" ? cur.apiKey : ""), baseUrl, model };
    if (!next.apiKey) { toast("请填写 API Key（或继续使用复制 Prompt）"); return; }
    saveAiConfig(next);
    renderAiConfig();
    toast("已保存到本应用（不影响紫云阁）");
  });
}
function renderAiMessages() {
  $("#ai-messages").innerHTML = aiMessages.map((m) => `<div class="ai-msg ${m.role === "user" ? "user" : "bot"}">${m.role === "user" ? esc(m.content) : m.html}</div>`).join("");
}
function pushAi(role, content) {
  if (role === "assistant") aiMessages.push({ role, html: sanitizeMarkdown(content) });
  else aiMessages.push({ role, content });
  renderAiMessages();
  const box = $("#ai-messages");
  box.scrollTop = box.scrollHeight;
}
$("#btn-ai-send").addEventListener("click", sendAi);
$("#ai-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sendAi(); });
async function sendAi() {
  const input = $("#ai-input");
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  pushAi("user", text);
  const guard = checkRedFlags({ freeText: text, profileFlags: activeProfile().flags || {} });
  if (guard.blocked) {
    aiMessages.push({ role: "assistant", html: `<div class="ai-msg warn">命中急症红旗：${guard.triggers.map(esc).join("；")}。${esc(guard.advice)}</div>` });
    renderAiMessages();
    return;
  }
  const placeholder = { role: "assistant", html: "正在思考…" };
  aiMessages.push(placeholder);
  renderAiMessages();
  const ctx = currentCtx();
  const msgs = aiMessages.filter((m) => m.role === "user" || (m.role === "assistant" && m.html && !m.html.includes("正在思考"))).map((m) => ({ role: m.role, content: m.role === "user" ? m.content : stripHtml(m.html) }));
  const idx = aiMessages.indexOf(placeholder);
  const handlers = {
    onDelta() {},
    onDone({ text: full, warning }) {
      let html = sanitizeMarkdown(full);
      if (warning.warning) html += `<div class="ai-msg warn">${esc(warning.message)}</div>`;
      aiMessages[idx] = { role: "assistant", html };
      renderAiMessages();
    },
    onError(err) {
      let html = err.reason === "no-key" ? "未配置 API Key。可点击下方「复制标准四诊 Prompt」去外部 AI 咨询。" : `请求失败（${esc(err.reason || "未知")}）。已保留本地辨证结果，可复制 Prompt 兜底。`;
      if (err.reason === "network" && !loadAiConfig().apiKey) html = "未配置 Key 或网络不可用。";
      aiMessages[idx] = { role: "assistant", html: `<span class="vh-hint">${html}</span>` };
      renderAiMessages();
    },
    onBlocked(triage) {
      aiMessages[idx] = { role: "assistant", html: `<div class="ai-msg warn">命中急症红旗，已本地熔断，未发送到模型。${esc(triage.advice)}</div>` };
      renderAiMessages();
    },
  };
  await streamDiagnosis(ctx, msgs, handlers);
  if (aiMessages[idx] && aiMessages[idx].html === "正在思考…") {
    aiMessages[idx] = { role: "assistant", html: "未收到模型响应，请检查 Key、模型或网络；也可复制 Prompt 兜底。" };
    renderAiMessages();
  }
}
function stripHtml(html) { const d = document.createElement("div"); d.innerHTML = html; return d.textContent || ""; }
$("#btn-ai").addEventListener("click", openAi);
function copyPrompt() {
  const text = buildPromptForCopy(currentCtx());
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast("已复制标准四诊 Prompt"), () => fallbackCopy(text));
  } else fallbackCopy(text);
}
function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text; document.body.appendChild(ta); ta.select();
  try { document.execCommand("copy"); toast("已复制 Prompt"); } catch { toast("复制失败，请手动选择"); }
  ta.remove();
}
$("#btn-copy-prompt").addEventListener("click", copyPrompt);

/* ---------- boot ---------- */
renderNav();
renderToday();
switchView("today");
window.__xuanjitang = { get state() { return state; }, openDetail, switchView };

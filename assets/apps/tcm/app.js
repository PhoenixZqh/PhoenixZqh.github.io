import { SOLAR_TERM_DATA } from "./data/solarTerms.js?v=1";
import { HERBS } from "./data/materiaMedica.js?v=1";
import { ACUPOINTS } from "./data/acupoints.js?v=1";
import { FORMULAS } from "./data/formulas.js?v=1";
import { SYNDROME_DATA } from "./data/syndromes.js?v=1";
import { CONSTITUTION_DATA } from "./data/constitutionData.js?v=1";
import { CURRICULUM } from "./data/curriculum.js?v=1";

import { getDailyGuidance, getSolarTerm } from "./engine/solarEngine.js?v=1";
import { scoreConstitution, generateRadarSvg, getQuestions, constitutionName } from "./engine/constitutionEngine.js?v=1";
import { checkRedFlags } from "./engine/triageGuard.js?v=1";
import { evaluateConsultation } from "./engine/diagnosisEngine.js?v=1";
import { search, getHerb, getAcupoint, getFormula, getSyndrome, getConstitution } from "./engine/knowledgeSearch.js?v=1";
import { loadState, saveState, exportStateJson, importStateJson } from "./engine/storage.js?v=1";
import { loadAiConfig, saveAiConfig, streamDiagnosis, buildPromptForCopy, sanitizeMarkdown, detectPrescriptionWarning, AI_CFG_KEY, AI_FALLBACK_KEY } from "./engine/aiDoctor.js?v=1";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

let state = loadState().state;
if (!state.profiles.length) {
  state.profiles.push({ id: "p_" + Date.now().toString(36), name: "本人", relation: "本人", flags: { pregnant: false, child: false, chronic: false }, birth: "" });
  state.activeProfileId = state.profiles[0].id;
  persist();
}

function persist() { saveState(state); }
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

function renderToday() {
  renderProfileSelect();
  const p = activeProfile();
  const cons = constitutionOf(p.id);
  const primary = cons ? cons.primary : "pinghe";
  const g = getDailyGuidance(new Date(), primary);
  $("#today-date").textContent = new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" });
  $("#solar-card").innerHTML = `
    <h3>${g.solarTerm} · ${g.season}季</h3>
    <div class="big-term">${g.solarTerm}</div>
    <div class="term-row">
      <span>距 <b>${g.nextName}</b> 约 <b>${g.nextTermDays}</b> 天</span>
      <span>当前 <b>${g.shichen}</b>（${g.shichenRange}）</span>
      <span>当令经络 <b>${g.meridian}</b></span>
    </div>
    <p>${esc(g.tip)}</p>`;
  const teaAcu = getAcupoint(g.acupointRef);
  $("#guidance-card").innerHTML = `
    <h3>今日顺时养生卡${cons ? ` · ${esc(constitutionName(primary))}` : ""}</h3>
    <ul>
      <li>推荐食材：${g.diet.foods.map(esc).join("、")}</li>
      <li>今日代茶饮：${esc(g.diet.tea)}（节气参考：${esc(g.teaRef)}）</li>
      <li>起居贴士：${esc(g.tip)}</li>
    </ul>
    <p>今日按揉穴位：<span class="acupoint-chip" data-acu="${esc(g.acupointRef)}">${teaAcu ? esc(teaAcu.name) + " · " + esc(teaAcu.code) : esc(g.acupointRef)}</span></p>`;
  const chip = $("#guidance-card .acupoint-chip");
  if (chip) chip.addEventListener("click", () => openDetail("acupoint", chip.dataset.acu));
  renderCheckin();
}

const CHECK_ITEMS = [["sleep", "早睡"], ["tea", "顺时饮茶"], ["acupoint", "穴位按揉"], ["exercise", "八段锦/导引"]];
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
let quizAnswers = {};
function renderConstitution() {
  $$(".mode-row [data-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === quizMode));
  const questions = getQuestions(quizMode);
  $("#quiz-progress").textContent = `共 ${questions.length} 题 · 已答 ${Object.keys(quizAnswers).length} 题（1=没有 2=很少 3=有时 4=经常 5=总是）`;
  $("#quiz-form").innerHTML = questions.map((q, i) => `
    <div class="q-item" data-qid="${esc(q.id)}">
      <p>${i + 1}. ${esc(q.text)}${q.reverse ? ' <span class="badge">反向计分</span>' : ""}</p>
      <div class="q-scale">${[1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${esc(q.id)}" value="${v}" ${quizAnswers[q.id] === v ? "checked" : ""}><span>${v}</span></label>`).join("")}</div>
    </div>`).join("");
  $$("#quiz-form input[type=radio]").forEach((r) => r.addEventListener("change", () => {
    quizAnswers[r.name] = Number(r.value);
    $("#quiz-progress").textContent = `共 ${questions.length} 题 · 已答 ${Object.keys(quizAnswers).length} 题（1=没有 2=很少 3=有时 4=经常 5=总是）`;
  }));
  renderConstitutionResult();
}
function renderConstitutionResult() {
  const p = activeProfile();
  const rec = constitutionOf(p.id);
  const box = $("#constitution-result");
  if (!rec) { box.hidden = true; return; }
  box.hidden = false;
  const plan = CONSTITUTION_DATA.plans.find((x) => x.id === rec.primary);
  const scoresRows = CONSTITUTION_DATA.types.map((t) => `<div class="score-item">${esc(t.name)}<br><b>${rec.scores[t.id] ?? 0}</b> 分 · ${esc(rec.labels ? rec.labels[t.id] || "" : "")}</div>`).join("");
  box.innerHTML = `
    <div class="card-head"><h3>体质判定结果</h3><span class="badge">${rec.mode === "quick" ? "快速自测" : "标准精测"}</span></div>
    <p>主体质：<b>${esc(constitutionName(rec.primary))}</b>（${esc(rec.labels && rec.labels[rec.primary] || "")}）${rec.secondary.length ? `；兼夹：${rec.secondary.map((id) => esc(constitutionName(id))).join("、")}` : ""}${rec.isBalanced ? "；阴阳气血总体平和" : ""}</p>
    <div class="radar-wrap">${generateRadarSvg(rec.scores)}</div>
    <div class="score-list">${scoresRows}</div>
    ${plan ? `<h3>调理方案</h3><ul><li>食材：${plan.foods.map(esc).join("、")}</li><li>代茶饮：${esc(plan.tea)}</li><li>起居：${esc(plan.lifestyle)}</li><li>推荐穴位：${plan.acupoints.map((id) => { const a = getAcupoint(id); return a ? `<span class="acupoint-chip" data-acu="${esc(a.id)}">${esc(a.name)}</span>` : ""; }).join(" ")}</li></ul>` : ""}
    <p class="disclaimer">体质是倾向，不是疾病诊断；结果仅供参考，不替代医师诊疗。</p>`;
  $$("#constitution-result .acupoint-chip").forEach((c) => c.addEventListener("click", () => openDetail("acupoint", c.dataset.acu)));
}
$$(".mode-row [data-mode]").forEach((b) => b.addEventListener("click", () => { quizMode = b.dataset.mode; quizAnswers = {}; renderConstitution(); }));
$("#btn-reset-quiz").addEventListener("click", () => { quizAnswers = {}; renderConstitution(); });
$("#btn-submit-quiz").addEventListener("click", () => {
  const r = scoreConstitution(quizAnswers, quizMode);
  if (!r.ok) { toast(`还有 ${r.missingIds.length} 题未作答`); return; }
  const p = activeProfile();
  state.constitution[p.id] = { scores: r.scores, labels: r.labels, primary: r.primary, secondary: r.secondary, isBalanced: r.isBalanced, mode: r.mode, at: Date.now() };
  persist();
  renderConstitutionResult();
  toast("体质结果已保存到本机");
});

/* ---------- consult ---------- */
let consultResult = null;
function renderConsult() {
  const p = activeProfile();
  $("#flag-pregnant").checked = !!(p.flags && p.flags.pregnant);
  $("#flag-child").checked = !!(p.flags && p.flags.child);
  $("#flag-chronic").checked = !!(p.flags && p.flags.chronic);
  $("#symptom-groups").innerHTML = SYNDROME_DATA.symptomGroups.map((g) => `
    <div class="sym-group"><h4>${esc(g.label)}</h4><div class="sym-chips">${g.items.map(([k, label]) => `<label class="sym-chip"><input type="checkbox" value="${esc(k)}"><span>${esc(label)}</span></label>`).join("")}</div></div>`).join("");
  const opt = (list) => list.map(([v, label]) => `<option value="${esc(v)}">${esc(label)}</option>`).join("");
  $("#tongue-color").innerHTML = opt(SYNDROME_DATA.tongueOptions.colors);
  $("#tongue-shape").innerHTML = opt(SYNDROME_DATA.tongueOptions.shapes);
  $("#tongue-coat").innerHTML = opt(SYNDROME_DATA.tongueOptions.coats);
  ["tongue-color", "tongue-shape", "tongue-coat"].forEach((id) => $("#" + id).addEventListener("change", renderTonguePreview));
  renderTonguePreview();
  if (consultResult) renderConsultResult(consultResult, false);
  else $("#consult-result").hidden = true;
}
function tongueSvg(color, coat) {
  const colorMap = { "淡白": "#f2e6e0", "淡红": "#e8a098", "红": "#d9554b", "绛": "#a92f2b", "紫暗": "#7d3b55" };
  const coatMap = { "薄白": "#f7f3ea", "白腻": "#e9e4d4", "黄腻": "#d9c27a", "黄燥": "#cfae5a", "少苔": "#e0b6b0" };
  const c = colorMap[color] || "#e8a098";
  const k = coatMap[coat] || "#f7f3ea";
  return `<svg class="tongue-svg" viewBox="0 0 120 90" role="img" aria-label="舌象示意图"><path d="M60 6c20 0 34 12 34 30 0 22-16 46-34 48C42 82 26 58 26 36 26 18 40 6 60 6Z" fill="${c}" stroke="#9c6b63" stroke-width="2"/><path d="M60 16c13 0 23 9 23 22 0 16-11 34-23 36-12-2-23-20-23-36 0-13 10-22 23-22Z" fill="${k}" opacity=".82"/><line x1="60" y1="30" x2="60" y2="70" stroke="rgba(120,70,60,.35)" stroke-width="1.5"/></svg>`;
}
function renderTonguePreview() {
  $("#tongue-preview").innerHTML = tongueSvg($("#tongue-color").value, $("#tongue-coat").value);
}
$("#btn-diagnose").addEventListener("click", () => {
  const p = activeProfile();
  const flags = { pregnant: $("#flag-pregnant").checked, child: $("#flag-child").checked, chronic: $("#flag-chronic").checked };
  p.flags = flags;
  const symptoms = $$("#symptom-groups input:checked").map((c) => c.value);
  const intake = {
    symptoms,
    freeText: $("#consult-freetext").value,
    tongue: { color: $("#tongue-color").value, shape: $("#tongue-shape").value, coat: $("#tongue-coat").value },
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
  const cand = r.candidates.map((c) => `<div class="q-item"><p><b>${esc(c.name)}</b> · 匹配度 ${Math.round(c.confidence * 100)}%（${esc(c.confidenceLabel)}）</p><p class="vh-hint">依据：${c.matchedReasons.map(esc).join("、")}</p></div>`).join("");
  const cp = r.carePlan;
  box.innerHTML = `
    <h3>本地规则辨证结果</h3>
    ${cand}
    <h3>居家安全调理包</h3>
    <ul>
      <li>食疗参考：${(cp.foods || []).map(esc).join("、") || "暂无"}</li>
      <li>代茶饮参考：${(cp.teas || []).map(esc).join("；") || "暂无"}</li>
      <li>起居建议：${esc(cp.lifestyle)}</li>
      <li>推荐穴位：${(cp.acupoints || []).map((a) => `<span class="acupoint-chip" data-acu="${esc(a.id)}">${esc(a.name)} · ${esc(a.code)}</span>`).join(" ") || "暂无"}</li>
    </ul>
    ${cp.excludedSafety && cp.excludedSafety.length ? `<p class="safety-note">已按人群安全规则剔除：${cp.excludedSafety.map((e) => esc(e.name) + "（" + esc(e.reason) + "）").join("；")}</p>` : ""}
    <p class="safety-note">就医信号：${r.seekDoctorSigns.map(esc).join("；")}</p>
    <p class="disclaimer">本结果由本地规则生成，仅供养生参考，不构成诊断或处方，不替代执业医师。</p>
    <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-open-ai">AI 深度追问</button><button type="button" class="pill-btn ghost" id="btn-copy-consult">复制标准四诊 Prompt</button></div>`;
  $$("#consult-result .acupoint-chip").forEach((c) => c.addEventListener("click", () => openDetail("acupoint", c.dataset.acu)));
  const aiBtn = $("#btn-open-ai");
  if (aiBtn) aiBtn.addEventListener("click", openAi);
  const cpBtn = $("#btn-copy-consult");
  if (cpBtn) cpBtn.addEventListener("click", () => copyPrompt());
  if (scroll) box.scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---------- materia ---------- */
const KIND_LABEL = { herb: "本草", acupoint: "穴位", formula: "名方", syndrome: "证候" };
function renderMateria() {
  const q = $("#search-input").value;
  const kind = $("#kind-filter").value;
  const list = search(q, kind ? { kind } : {});
  $("#search-results").innerHTML = list.length
    ? list.map((x) => `<div class="result-item" data-kind="${x.kind}" data-id="${esc(x.id)}"><div class="ri-kind">${KIND_LABEL[x.kind] || x.kind}</div><div class="ri-name">${esc(x.name)}</div><div class="ri-cat">${esc(x.category || "")}</div></div>`).join("")
    : `<p class="vh-hint">没有匹配结果</p>`;
  $$("#search-results .result-item").forEach((it) => it.addEventListener("click", () => openDetail(it.dataset.kind, it.dataset.id)));
}
$("#search-input").addEventListener("input", renderMateria);
$("#kind-filter").addEventListener("change", renderMateria);

/* ---------- detail drawer ---------- */
function openDetail(kind, id) {
  let title = "详情";
  let html = "";
  if (kind === "herb") {
    const h = getHerb(id); if (!h) return;
    title = h.name;
    html = `<p class="vh-hint">${esc(h.category)} · ${esc(h.nature)} · 归${h.meridians.map(esc).join("、")}经</p>
      <p><b>功效：</b>${esc(h.effects)}</p><p><b>食疗搭配：</b>${esc(h.combos)}</p>
      <p><b>适用体质：</b>${h.constitutions.map(esc).join("、")}</p>
      <p class="safety-note">禁忌：${esc(h.contraindications)}</p>
      <p class="vh-hint">孕期${h.pregnantSafe ? "可用（仍需咨询）" : "慎用/禁用"} · 儿童${h.childSafe ? "可用（减量咨询）" : "慎用/禁用"}</p>
      <p class="disclaimer">本草信息仅供学习，不可自行抓药服用。</p>`;
  } else if (kind === "acupoint") {
    const a = getAcupoint(id); if (!a) return;
    title = a.name;
    html = `<p class="vh-hint">${esc(a.code)} · ${esc(a.meridian)} · 部位：${esc(a.region)}</p>
      <p><b>定位：</b>${esc(a.location)}</p><p><b>手法：</b>${esc(a.method)}</p><p><b>适用：</b>${esc(a.uses)}</p>
      <p class="safety-note">禁忌：${esc(a.contraindications)}</p>
      <p class="vh-hint">孕期${a.pregnantSafe ? "可用（轻手法）" : "禁用"} · 儿童${a.childSafe ? "可用（轻手法）" : "慎用"}</p>`;
  } else if (kind === "formula") {
    const f = getFormula(id); if (!f) return;
    title = f.name;
    html = `<p class="vh-hint">${esc(f.source)} · ${esc(f.pathogenesis)}</p>
      <p><b>组成：</b>${esc(f.composition)}</p><p><b>功效：</b>${esc(f.actions)}</p><p><b>适用证：</b>${esc(f.pattern)}</p>
      <p><b>君臣佐使：</b>君—${esc(f.structure.jun)}；臣—${esc(f.structure.chen)}；佐—${esc(f.structure.zuo)}；使—${esc(f.structure.shi)}</p>
      <p><b>常见中成药科普：</b>${esc(f.otc)}</p>
      <p class="safety-note">${esc(f.disclaimer)}</p>`;
  } else if (kind === "syndrome") {
    const s = getSyndrome(id); if (!s) return;
    title = s.name;
    html = `<p>${esc(s.summary)}</p>
      <p><b>常见表现：</b>${s.symptoms.map((x) => { const lbl = findSymLabel(x.key); return `${esc(lbl)}(${x.weight})`; }).join("、")}</p>
      <p><b>舌象倾向：</b>${s.tongue.colors.map(esc).join("/")} · ${s.tongue.coats.map(esc).join("/")}</p>
      <p class="safety-note">就医信号：${esc(s.seekDoctor)}</p>`;
  }
  $("#detail-title").textContent = title;
  $("#detail-body").innerHTML = html;
  openDrawer("detail-drawer");
}
function findSymLabel(key) {
  for (const g of SYNDROME_DATA.symptomGroups) for (const [k, label] of g.items) if (k === key) return label;
  return key;
}
$$("[data-close]").forEach((b) => b.addEventListener("click", () => closeDrawer(b.dataset.close)));

/* ---------- academy ---------- */
function renderAcademy() {
  const stages = CURRICULUM.stages;
  $("#academy-index").innerHTML = stages.map((st) => `
    <div class="academy-stage"><h4>${esc(st)}</h4><div class="lesson-grid">
      ${CURRICULUM.lessons.filter((l) => l.stage === st).map((l) => {
        const pr = state.lessonProgress[l.id];
        return `<div class="lesson-item" data-lesson="${esc(l.id)}"><div><b>${esc(l.title)}</b></div><div class="vh-hint">${esc(l.intro).slice(0, 40)}…</div>${pr && pr.done ? `<div class="done">✓ 已掌握 ${pr.best}%</div>` : ""}</div>`;
      }).join("")}
    </div></div>`).join("");
  $$("#academy-index .lesson-item").forEach((it) => it.addEventListener("click", () => openLesson(it.dataset.lesson)));
  $("#lesson-view").hidden = true;
}
function openLesson(id) {
  const lesson = CURRICULUM.lessons.find((l) => l.id === id);
  if (!lesson) return;
  const box = $("#lesson-view");
  box.hidden = false;
  box.innerHTML = `
    <div class="lesson-detail">
      <div class="card-head"><h3>${esc(lesson.stage)} · ${esc(lesson.title)}</h3><button type="button" class="pill-btn ghost" id="btn-back-academy">返回课程列表</button></div>
      <p class="intro">${esc(lesson.intro)}</p>
      <ul>${lesson.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
      <h3>情景测验</h3>
      <div id="lesson-quiz">${lesson.quiz.map((q, qi) => `
        <div class="quiz-q" data-qi="${qi}">
          <div class="qtext">${qi + 1}. ${esc(q.q)}</div>
          ${q.options.map((o, oi) => `<label class="quiz-opt"><input type="radio" name="${esc(lesson.id)}_${qi}" value="${oi}"> ${esc(o)}</label>`).join("")}
        </div>`).join("")}</div>
      <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-grade-quiz">提交测验</button></div>
      <div id="quiz-score" class="quiz-explain"></div>
    </div>`;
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
  state.lessonProgress[lesson.id] = { best: Math.max(prev.best, pct), done: pct >= 60 };
  state.wrongBook = state.wrongBook.slice(-200);
  persist();
  $("#quiz-score").textContent = `得分 ${pct}%（${correct}/${lesson.quiz.length}）${pct >= 60 ? "，已记录掌握度" : "，建议再复习本课"}`;
}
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

/* ---------- profile drawer ---------- */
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
    tongueText: consultResult ? `舌色${consultResult.intake.tongue.color}，舌苔${consultResult.intake.tongue.coat}` : "未填写",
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
window.__xuanjitang = { get state() { return state; }, openDetail };

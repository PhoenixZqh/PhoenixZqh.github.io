/* 冉冉升学记 · 主控：视图路由、表单抽屉、探校打勾、PK、AI 与导入导出（ESM，零依赖） */

import { SCHEMA_VERSION, createEmptyState, sanitizeState, sanitizeZone, sanitizeSchool, sanitizeCombo, stripSecretsForExport, calcEnrollmentYears, uid } from "./engine/schema.js?v=5";
import { getActiveWeights, scoreSchool, scoreZone, scoreCombo, calcMonthlyCost, calcComboMonthlyCost, evaluateRedlines, computeSensitivity } from "./engine/scoring.js?v=5";
import { loadState, saveState, exportStateJson, buildExportFilename, previewMerge, applyMerge, createMemoryAdapter } from "./engine/storage.js?v=5";
import { buildCommuteLinks, buildPoiSearchLinks, isAllowedMapUrl, MAP_MODES } from "./engine/mapLinks.js?v=5";
import { renderRadarSvg, renderRadarLegend, renderCostBarSvg } from "./engine/radarSvg.js?v=5";
import { AI_PROVIDERS, loadAiConfig, saveAiConfig, clearAiConfig, maskApiKey, buildCopyPrompt, buildDecisionContext, parseTextToDraft, streamAdvice, renderSafeMarkdown, wrapUntrusted, SYSTEM_PROMPT, EXTRACT_SCHEMA_PROMPT, buildGenerateCandidatesPrompt, parseCandidateBundle, applyCandidateBundle } from "./engine/aiAdvisor.js?v=5";
import { hasLocalCatalog, getLocalCatalogMeta, generateLocalCandidates } from "./engine/localGenerator.js?v=5";
import { renderNearbyRentalsHtml } from "./engine/nearbyRentals.js?v=5";
import { STAGE_META, STAGES, CHECKLISTS, DIMENSIONS, PERSPECTIVES, TIMELINE_STEPS, VIEWS, AI_TOPICS } from "./data/templates.js?v=5";

/* ---------- 工具 ---------- */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const fmt = (v) => (isNum(v) ? Math.round(v).toLocaleString("zh-CN") : "—");
const stageOf = (id) => STAGE_META[id] || STAGE_META.kindergarten;

let state = createEmptyState();
let ui = { view: "kindergarten", selected: {}, pkTab: "school", pkSel: { school: [], combo: [] }, merge: null, singletonPolicy: "keepLocal", aiBusy: false, genScope: "all", genBundle: null, genSel: null, genBusy: false };

/* ---------- toast ---------- */
let toastTimer = null;
function toast(msg) {
  const t = $("toast");
  if (!t) return;
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

/* ---------- 持久化 ---------- */
function persist() {
  const r = saveState(state);
  if (!r.ok) toast(r.error || "保存失败");
  else state = r.state;
}

function load() {
  const r = loadState();
  if (!r.ok) { toast(r.error || "读取本机数据失败"); state = createEmptyState(); return; }
  if (!r.state) {
    state = createEmptyState();
    persist();
  } else {
    state = r.state;
    if (r.reason === "legacy-demo-cleared") {
      persist();
      toast("已移除旧版示例数据，请填写条件后生成真实候选");
    }
  }
}

/* ---------- 顶部条件条 ---------- */
function renderProfileBar() {
  const p = state.profile;
  $("p-child").value = p.childName || "";
  $("p-birth").value = p.birthYm || "";
  $("p-city").value = p.city || "";
  $("p-area").value = p.targetArea || "";
  $("p-dad").value = p.dadWorkplace || "";
  $("p-mom").value = p.momWorkplace || "";

  $("b-enabled").checked = p.budget.enabled === true;
  $("b-total").value = p.budget.maxMonthlyTotal ?? "";
  $("b-rent").value = p.budget.maxRentMonthly ?? "";
  $("b-tuition").value = p.budget.maxTuitionMonthly ?? "";
  $("b-total").disabled = !p.budget.enabled;
  $("b-rent").disabled = !p.budget.enabled;
  $("b-tuition").disabled = !p.budget.enabled;

  $("r-commute").checked = p.redlines.maxCommuteEnabled === true;
  $("r-commute-min").value = p.redlines.maxSingleCommuteMin ?? 45;
  $("r-nursery").checked = p.redlines.requireNursery2yo === true;
  $("r-outdoor").checked = p.redlines.requireOutdoorYard === true;
  $("r-reno").checked = p.redlines.rejectNewRenovation === true;
  $("r-rentenroll").checked = p.redlines.requireRentEligible === true;

  const years = calcEnrollmentYears(p.birthYm);
  $("enroll-hint").textContent = years
    ? `${years.nursery2} 年 9 月可入托班 · ${years.small3} 年小班 · ${years.primary6} 年小学 · ${years.middle12} 年初中（按 9 月 1 日界推算）`
    : "幼·小·初全周期择校 × 租房 × 通勤决策台";

  const onCount = [
    p.budget.enabled,
    p.redlines.maxCommuteEnabled,
    p.redlines.requireNursery2yo,
    p.redlines.requireOutdoorYard,
    p.redlines.rejectNewRenovation,
    p.redlines.requireRentEligible
  ].filter(Boolean).length;
  $("pb-hint").textContent = onCount ? `已启用 ${onCount} 条红线，未填字段归待核实` : "红线全部关闭，未填字段不淘汰";

  renderPerspectives();
}

function renderPerspectives() {
  const ps = state.perspectives;
  $("persp-row").innerHTML = PERSPECTIVES.map((it) =>
    `<button type="button" class="persp-btn${ps.activeId === it.id ? " on" : ""}" data-persp="${esc(it.id)}">${esc(it.name)}</button>`
  ).join("") + `<button type="button" class="persp-btn${ps.activeId === "custom" ? " on" : ""}" data-persp="custom">自定义</button>`;

  const w = getActiveWeights(ps);
  $("slider-grid").innerHTML = DIMENSIONS.map((d) =>
    `<label class="sl-row"><span>${esc(d.label)}</span><input type="range" min="1" max="7" step="1" value="${w[d.key]}" data-w="${esc(d.key)}"><b data-wv="${esc(d.key)}">${w[d.key]}</b></label>`
  ).join("");
}

/* ---------- 视图导航 ---------- */
function renderNav() {
  const items = VIEWS.map((v) => `<button type="button" class="vn-btn${ui.view === v.id ? " on" : ""}" data-view="${esc(v.id)}">${v.icon} ${esc(v.label)}</button>`);
  items.push(`<button type="button" class="vn-btn${ui.view === "more" ? " on" : ""}" data-view="more">⋯ 更多</button>`);
  $("vn-inner").innerHTML = items.join("");
}

function switchView(id) {
  ui.view = id;
  for (const v of [...VIEWS.map((x) => x.id), "more"]) {
    const el = $(`view-${v}`);
    if (el) el.hidden = v !== id;
  }
  renderNav();
  if (id === "kindergarten" || id === "primary" || id === "middle") renderStage(id);
  if (id === "zones") renderZones();
  if (id === "pk") renderPk();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- 列表与详情 ---------- */
function schoolsOf(stage) {
  return state.schools.filter((s) => s.stage === stage);
}

function rankOf(stage) {
  const w = getActiveWeights(state.perspectives);
  const list = schoolsOf(stage);
  const totals = list.map((s) => calcMonthlyCost(s, zoneOf(s.zoneId)).totalMonthly);
  return list.map((s) => {
    const zone = zoneOf(s.zoneId);
    const r = scoreSchool(s, zone, state.profile, w, totals);
    return { school: s, zone, ...r };
  }).sort((a, b) => {
    if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
    return (b.total ?? -1) - (a.total ?? -1);
  });
}

function zoneOf(id) {
  return id ? state.zones.find((z) => z.id === id) || null : null;
}
function schoolOf(id) {
  return id ? state.schools.find((s) => s.id === id) || null : null;
}

function renderStage(stage) {
  const meta = stageOf(stage);
  const ranked = rankOf(stage);
  const alive = ranked.filter((r) => !r.eliminated).length;
  $(`count-${stage}`).textContent = `${ranked.length} 所 · 通过红线 ${alive} 所`;

  if (!ranked.length) {
    $(`list-${stage}`).innerHTML = `<div class="empty-guide">
      <h3>还没有${esc(meta.label)}候选</h3>
      <p>内置浙江嘉兴真实片区与幼/小/初库，无需填 Key 即可按条件一键生成；也保留可选 AI Key 与手动新增。</p>
      <div class="eg-actions">
        <button type="button" class="btn primary" data-gen-scope="${esc(stage)}">✨ 按条件自动生成候选</button>
        <button type="button" class="btn" data-add="${esc(stage)}">＋ 手动新增</button>
        <button type="button" class="btn ghost" data-sync-open="1">💾 导入备份</button>
      </div>
    </div>`;
    $(`detail-${stage}`).innerHTML = `<p class="empty">生成或添加后可查看评分依据与探校清单</p>`;
    return;
  }

  $(`list-${stage}`).innerHTML = ranked.map((r, i) => {
    const s = r.school;
    const dims = DIMENSIONS.map((d) => {
      const v = r.dims[d.key];
      return isNum(v) ? `<span class="dp">${esc(d.label)} <b>${v}</b></span>` : `<span class="dp na">${esc(d.label)} —</span>`;
    }).join("");
    const tags = [];
    if (r.zone) tags.push(`<span class="tag gray">${esc(r.zone.name)}</span>`);
    else tags.push(`<span class="tag gray">未绑定片区</span>`);
    if (r.unvisited) tags.push(`<span class="tag gray">未探校</span>`);
    if (s.aiGenerated) tags.push(`<span class="tag ai">🤖 AI 候选·待核实</span>`);
    if (r.renormalized) tags.push(`<span class="tag gray">缺省维度已重归一</span>`);
    if (r.eliminated) tags.push(`<span class="tag warn">红线淘汰</span>`);
    const fails = r.eliminated ? `<p class="rc-fails">${r.redlines.fails.map((f) => esc(f.message)).join("；")}</p>` : "";
    const cost = r.cost.totalMonthly;
    return `<article class="rc${r.eliminated ? " elim" : ""}${ui.selected[stage] === s.id ? " on" : ""}" data-pick="${esc(s.id)}" data-stage="${esc(stage)}" tabindex="0" role="button">
      <div class="rc-top">
        <div class="rc-rank">${i + 1}</div>
        <div class="rc-main">
          <h3 class="rc-name">${esc(s.name)}</h3>
          <p class="rc-meta">${tags.join(" ")} · 月账 ${cost === null ? "待填" : fmt(cost) + " 元"}</p>
        </div>
        <div class="rc-score"><b>${r.total === null ? "—" : r.total}</b><span>综合分</span></div>
      </div>
      <div class="rc-dims">${dims}</div>
      ${fails}
    </article>`;
  }).join("");

  const selId = ui.selected[stage];
  const target = ranked.find((r) => r.school.id === selId) || ranked[0];
  ui.selected[stage] = target.school.id;
  renderDetail(stage, target);
}

function renderDetail(stage, r) {
  const s = r.school;
  const meta = stageOf(stage);
  const zone = r.zone;
  const audit = r.auditTrail.map((a) => `<li><b>${esc(a.label)} ${a.score === null ? "—" : a.score}</b>（权重 ${a.weight}）：${esc(a.detail)}</li>`).join("");

  const feeItems = [
    ["学费/月", s.fees.tuitionMonthly],
    ["餐费/月", s.fees.mealMonthly],
    ["其他/月", s.fees.otherMonthly]
  ].filter(([, v]) => isNum(v));
  const feeText = feeItems.length ? feeItems.map(([k, v]) => `${k} ${fmt(v)} 元`).join(" · ") : "未填写";

  const metaRows = meta.fields.map((f) => {
    const v = s.stageMeta[f.key];
    if (v === null || v === undefined || v === "") return `<dt>${esc(f.label)}</dt><dd>待核实</dd>`;
    const text = f.type === "tri" ? (v === true ? "是" : "否") : v;
    return `<dt>${esc(f.label)}</dt><dd>${esc(text)}</dd>`;
  }).join("");

  const ckItems = CHECKLISTS[stage] || [];
  const doneCount = ckItems.filter((c) => s.checklist[c.id] === true).length;
  const ckHtml = ckItems.map((c) => {
    const on = s.checklist[c.id] === true;
    return `<label class="ck${on ? " done" : ""}"><input type="checkbox" data-ck="${esc(c.id)}" data-school="${esc(s.id)}"${on ? " checked" : ""}><span>${esc(c.label)}</span></label>`;
  }).join("");

  const linkOpts = { from: state.profile.dadWorkplace, to: s.name, city: state.profile.city, mode: "drive", fromCoord: null, toCoord: s.poi };
  const links = buildCommuteLinks(linkOpts);
  const mapHtml = mapBtns(links, s.poi);

  $(`detail-${stage}`).innerHTML = `
    <div class="dt-head">
      <div>
        <h3>${esc(s.name)} ${s.aiGenerated ? `<span class="tag ai">🤖 AI 候选·待核实</span>` : ""}</h3>
        <p class="dt-sub">${esc(meta.label)} · ${zone ? esc(zone.name) : "未绑定片区"} · ${esc(s.note || "无备注")}</p>
      </div>
      <div class="dt-score"><b>${r.total === null ? "—" : r.total}</b><span>综合分</span></div>
    </div>
    ${r.eliminated ? `<p class="rc-fails">${r.redlines.fails.map((f) => esc(f.message)).join("；")}</p>` : ""}
    <div class="dt-sec"><h4>💰 费用与月账</h4>
      <dl class="kv">
        <dt>学校费用</dt><dd>${esc(feeText)}</dd>
        <dt>片区租金</dt><dd>${zone ? (isNum(r.cost.rentMonthly) ? fmt(r.cost.rentMonthly) + " 元/月（中值）" : "未填写") : "未绑定片区"}</dd>
        <dt>当前月账</dt><dd>${r.cost.totalMonthly === null ? "待填" : "<b>" + fmt(r.cost.totalMonthly) + " 元/月</b>（" + (r.cost.completeness === "full" ? "完整" : "部分缺失") + "）"}</dd>
      </dl>
    </div>
    ${renderNearbyRentalsHtml(s, zone, state.profile.city, esc)}
    <div class="dt-sec"><h4>📊 评分依据</h4><ul class="audit">${audit}</ul></div>
    <div class="dt-sec"><h4>📋 ${esc(meta.label)}关键信息</h4><dl class="kv">${metaRows}</dl></div>
    <div class="dt-sec"><h4>✅ 探校清单 ${doneCount}/${ckItems.length}</h4><div class="ck-list">${ckHtml}</div></div>
    <div class="dt-sec"><h4>🗺️ 查真实通勤</h4>${mapHtml}</div>
    <div class="dt-actions">
      <button type="button" class="btn sm" data-edit-school="${esc(s.id)}">编辑</button>
      <button type="button" class="btn sm danger" data-del-school="${esc(s.id)}">删除</button>
    </div>`;
}

function mapBtns(links, coord) {
  const a = links.amap;
  const b = links.baidu;
  const coordNote = coord && isNum(coord.lat) && isNum(coord.lng)
    ? "已填经纬度，使用坐标版导航"
    : "未填经纬度，使用纯名称路线规划";
  const aHtml = a.enabled
    ? `<a class="map-btn" href="${esc(a.url)}" target="_blank" rel="noopener noreferrer">高德路线 ↗</a>`
    : `<span class="map-btn off" title="${esc(a.reason)}">高德路线（缺地址）</span>`;
  const bHtml = b.enabled
    ? `<a class="map-btn" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer">百度路线 ↗</a>`
    : `<span class="map-btn off" title="${esc(b.reason)}">百度路线（${esc(b.reason)}）</span>`;
  return `<div class="map-row">${aHtml}${bHtml}</div><p class="map-note">${esc(coordNote)}；跳转官方页面，本应用不采集位置数据。</p>`;
}

/* ---------- 片区 ---------- */
function renderZones() {
  const w = getActiveWeights(state.perspectives);
  const list = state.zones.map((z) => ({ zone: z, ...scoreZone(z, state.schools, state.profile, w) }))
    .sort((a, b) => (b.zoneScore ?? -1) - (a.zoneScore ?? -1));

  $("count-zones").textContent = `${list.length} 个片区`;

  if (!list.length) {
    $("list-zones").innerHTML = `<div class="empty-guide">
      <h3>还没有片区</h3>
      <p>填好顶部城市与目标区域，一键生成真实片区候选；也可以先手动新增。</p>
      <div class="eg-actions">
        <button type="button" class="btn primary" data-gen-scope="zones">✨ 按条件自动生成候选</button>
        <button type="button" class="btn" data-add="zone">＋ 手动新增</button>
        <button type="button" class="btn ghost" data-sync-open="1">💾 导入备份</button>
      </div>
    </div>`;
    return;
  }

  $("list-zones").innerHTML = list.map((r) => {
    const z = r.zone;
    const c = z.commute;
    const rt = z.rent;
    const lv = z.living;
    const rentText = isNum(rt.minMonthly) && isNum(rt.maxMonthly)
      ? `${fmt(rt.minMonthly)}–${fmt(rt.maxMonthly)} 元`
      : isNum(rt.minMonthly) ? `≥ ${fmt(rt.minMonthly)} 元` : isNum(rt.maxMonthly) ? `≤ ${fmt(rt.maxMonthly)} 元` : "未填";
    const canText = rt.canRentEnroll === true ? "可入学" : rt.canRentEnroll === false ? "不可入学" : "待核实";

    const links = buildCommuteLinks({ from: state.profile.dadWorkplace, to: z.name, city: state.profile.city, mode: "drive", fromCoord: null, toCoord: z.poi });
    const poi = buildPoiSearchLinks({ anchor: z.name, city: state.profile.city, keyword: "租房" });
    const ckItems = CHECKLISTS.zone;
    const done = ckItems.filter((k) => z.checklist[k.id] === true).length;

    const segBadges = [
      z.aiGenerated ? `<span class="tag ai">🤖 AI 候选·待核实</span>` : "",
      r.kCount ? `<span class="tag">幼 ${r.kCount}</span>` : "",
      r.pCount ? `<span class="tag">小 ${r.pCount}</span>` : "",
      r.mCount ? `<span class="tag">初 ${r.mCount}</span>` : "",
      `<span class="tag gray">${esc(r.continuityLabel)}</span>`
    ].filter(Boolean).join("");

    return `<article class="zc">
      <div class="zc-head">
        <div><h3>${esc(z.name)}</h3><p class="zc-meta">${esc(z.note || "无备注")}</p></div>
        <div class="zc-score">${r.zoneScore === null ? "—" : r.zoneScore}<span>安家分</span></div>
      </div>
      <div class="zc-grid">
        <div class="zc-cell"><span>爸爸通勤</span><b>${isNum(c.dadMin) ? c.dadMin + " 分钟" : "待填"}</b></div>
        <div class="zc-cell"><span>妈妈通勤</span><b>${isNum(c.momMin) ? c.momMin + " 分钟" : "待填"}</b></div>
        <div class="zc-cell"><span>月租区间</span><b>${esc(rentText)}</b></div>
        <div class="zc-cell"><span>租房入学</span><b>${esc(canText)}</b></div>
        <div class="zc-cell"><span>生活便利</span><b>${isNum(r.dims.living) ? r.dims.living : "待填"}</b></div>
        <div class="zc-cell"><span>看房清单</span><b>${done}/${ckItems.length}</b></div>
      </div>
      <div class="seg-badges">${segBadges}</div>
      <div class="map-row">
        ${links.amap.enabled ? `<a class="map-btn" href="${esc(links.amap.url)}" target="_blank" rel="noopener noreferrer">高德通勤 ↗</a>` : `<span class="map-btn off">高德（缺地址）</span>`}
        ${links.baidu.enabled ? `<a class="map-btn" href="${esc(links.baidu.url)}" target="_blank" rel="noopener noreferrer">百度通勤 ↗</a>` : `<span class="map-btn off" title="${esc(links.baidu.reason)}">百度（${esc(links.baidu.reason)}）</span>`}
        ${poi.enabled ? `<a class="map-btn" href="${esc(poi.url)}" target="_blank" rel="noopener noreferrer">周边租房 ↗</a>` : `<span class="map-btn off">周边检索</span>`}
      </div>
      <div class="dt-actions">
        <button type="button" class="btn sm" data-edit-zone="${esc(z.id)}">编辑</button>
        <button type="button" class="btn sm danger" data-del-zone="${esc(z.id)}">删除</button>
      </div>
    </article>`;
  }).join("");
}

/* ---------- PK ---------- */
function renderPk() {
  const isSchool = ui.pkTab === "school";
  const w = getActiveWeights(state.perspectives);

  let pool;
  let ranked;
  if (isSchool) {
    const all = STAGES.flatMap((st) => rankOf(st).map((r) => ({ ...r, stageKey: st })));
    pool = all;
    ranked = all;
  } else {
    ranked = state.combos.map((c) => {
      const r = scoreCombo(c, state, w);
      return { combo: c, name: c.name, ...r };
    }).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
    pool = ranked;
  }

  let sel = ui.pkSel[ui.pkTab];
  const validIds = pool.map((r) => (isSchool ? r.school.id : r.combo.id));
  sel = sel.filter((id) => validIds.includes(id));
  if (sel.length === 0) sel = validIds.slice(0, 3);
  ui.pkSel[ui.pkTab] = sel.slice(0, 4);

  const chips = pool.map((r) => {
    const id = isSchool ? r.school.id : r.combo.id;
    const label = isSchool ? `${stageOf(r.stageKey).icon} ${r.school.name}` : r.combo.name;
    return `<button type="button" class="pk-chip${sel.includes(id) ? " on" : ""}" data-pk-pick="${esc(id)}">${esc(label)}</button>`;
  }).join("");

  if (!pool.length) {
    $("pk-body").innerHTML = `<div class="empty-guide">
      <h3>还没有可 PK 的${isSchool ? "学校" : "安家组合"}</h3>
      <p>填好顶部城市与条件，一键生成真实片区与幼/小/初候选，即可查看五维雷达与月度账本。</p>
      <div class="eg-actions">
        <button type="button" class="btn primary" data-gen-scope="all">✨ 按条件自动生成候选</button>
        ${!isSchool ? `<button type="button" class="btn" data-add="combo">＋ 手动新增组合</button>` : ""}
      </div>
    </div>`;
    return;
  }

  const chosen = ranked.filter((r) => sel.includes(isSchool ? r.school.id : r.combo.id));

  const series = chosen.map((r) => ({
    name: isSchool ? r.school.name : r.combo.name,
    dims: r.dims,
    total: r.total
  }));

  const tableRows = DIMENSIONS.map((d) => {
    const cells = chosen.map((r) => {
      const v = r.dims[d.key];
      return `<td class="num">${isNum(v) ? v : "—"}</td>`;
    }).join("");
    return `<tr><th>${esc(d.label)}</th>${cells}</tr>`;
  }).join("");

  const totalRow = `<tr><th>综合分</th>${chosen.map((r) => `<td class="num"><b>${r.total === null ? "—" : r.total}</b></td>`).join("")}</tr>`;

  const costRows = chosen.map((r) => {
    const c = r.cost;
    if (isSchool) {
      return `<tr><td>${esc(r.school.name)}</td><td class="num">${isNum(c.rentMonthly) ? fmt(c.rentMonthly) : "—"}</td><td class="num">${isNum(c.schoolMonthly) ? fmt(c.schoolMonthly) : "—"}</td><td class="num"><b>${isNum(c.totalMonthly) ? fmt(c.totalMonthly) : "—"}</b></td></tr>`;
    }
    return `<tr><td>${esc(r.combo.name)}</td><td class="num">${isNum(c.rentMonthly) ? fmt(c.rentMonthly) : "—"}</td><td class="num">${isNum(c.schoolMonthly) ? fmt(c.schoolMonthly) : "—"}</td><td class="num"><b>${isNum(c.totalMonthly) ? fmt(c.totalMonthly) : "—"}</b></td></tr>`;
  }).join("");

  const futureRows = !isSchool && chosen.some((r) => r.cost.futureRef)
    ? `<tr><td class="future" colspan="4">未来学段参考（不计入当前月账）：${chosen.map((r) => `${esc(r.combo.name)} 小学 ${isNum(r.cost.futureRef.primaryMonthly) ? fmt(r.cost.futureRef.primaryMonthly) : "—"} / 初中 ${isNum(r.cost.futureRef.middleMonthly) ? fmt(r.cost.futureRef.middleMonthly) : "—"} 元`).join("；")}</td></tr>`
    : "";

  const sensList = chosen.map((r) => ({
    name: isSchool ? r.school.name : r.combo.name,
    total: r.total,
    dims: r.dims,
    eliminated: r.eliminated === true
  }));
  const sens = computeSensitivity(sensList, state.profile, w);
  const sensHtml = sens.flips.length
    ? `<div class="sens">${sens.flips.map((f) => "⚡ " + esc(f.message)).join("<br>")}</div>`
    : `<div class="sens none">✓ ${esc(sens.note)}</div>`;

  const bars = chosen.map((r) => {
    const c = r.cost;
    return `<div class="pk-card" style="padding:10px"><h4 style="font-size:.82rem;margin-bottom:6px">${esc(isSchool ? r.school.name : r.combo.name)}</h4>${renderCostBarSvg({ rentMonthly: c.rentMonthly, schoolMonthly: c.schoolMonthly })}</div>`;
  }).join("");

  $("pk-body").innerHTML = `
    <div class="pk-card">
      <h4 style="font-size:.84rem;margin-bottom:8px">选择 2–4 项对比</h4>
      <div class="pk-pick">${chips}</div>
    </div>
    <div class="pk-card">
      <h4 style="font-size:.84rem;margin-bottom:8px">五维雷达</h4>
      <div class="pk-charts">
        <div>${renderRadarSvg(series)}${renderRadarLegend(series)}</div>
        <div style="overflow-x:auto">
          <table class="pk-table">
            <thead><tr><th>维度</th>${chosen.map((r) => `<th>${esc(isSchool ? r.school.name : r.combo.name)}</th>`).join("")}</tr></thead>
            <tbody>${tableRows}${totalRow}</tbody>
          </table>
        </div>
      </div>
      ${sensHtml}
    </div>
    <div class="pk-card">
      <h4 style="font-size:.84rem;margin-bottom:8px">月度支出${isSchool ? "（学校月费 + 片区房租）" : "（当前阶段：幼儿园 + 房租）"}</h4>
      <div style="overflow-x:auto">
        <table class="pk-table">
          <thead><tr><th>${isSchool ? "学校" : "组合"}</th><th>房租</th><th>学校月费</th><th>当前月账</th></tr></thead>
          <tbody>${costRows}${futureRows}</tbody>
        </table>
      </div>
      <div class="pk-charts" style="margin-top:10px">${bars}</div>
    </div>`;
}

/* ---------- 抽屉控制 ---------- */
function openDrawer(id) {
  const d = $(`drawer-${id}`);
  if (!d) return;
  d.hidden = false;
  document.body.style.overflow = "hidden";
}
function closeDrawer(id) {
  const d = $(`drawer-${id}`);
  if (!d) return;
  d.hidden = true;
  document.body.style.overflow = "";
}

/* ---------- 表单 ---------- */
let formCtx = { kind: null, id: null, stage: null };

function openForm(kind, id, stage) {
  // data-add 传的是学段名，统一归到 school 表单
  if (kind === "kindergarten" || kind === "primary" || kind === "middle") {
    stage = stage || kind;
    kind = "school";
  }
  formCtx = { kind, id: id || null, stage: stage || null };
  const title = $(`dr-form-title`);
  const body = $("form-body");

  if (kind === "zone") {
    const z = id ? zoneOf(id) : null;
    title.textContent = z ? `编辑片区 · ${z.name}` : "新增片区";
    body.innerHTML = `
      <p class="fm-note">只需填写片区名称即可保存，其余留空为待核实。</p>
      <div class="fm-sec"><h4>基本信息</h4><div class="fm-grid one">
        <label class="fm-field"><span>片区名称 <i>*</i></span><input id="f-name" value="${esc(z ? z.name : "")}" placeholder="如 望京花园片区" autocomplete="off"></label>
        <label class="fm-field"><span>备注</span><input id="f-note" value="${esc(z ? z.note : "")}" placeholder="如 老小区，生活方便" autocomplete="off"></label>
      </div></div>
      <div class="fm-sec"><h4>上班通勤（分钟）</h4><div class="fm-grid">
        <label class="fm-field"><span>爸爸单程</span><input type="number" id="f-dad" min="0" max="300" value="${z && isNum(z.commute.dadMin) ? z.commute.dadMin : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>妈妈单程</span><input type="number" id="f-mom" min="0" max="300" value="${z && isNum(z.commute.momMin) ? z.commute.momMin : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>接送绕行</span><input type="number" id="f-drop" min="0" max="120" value="${z && isNum(z.commute.dropoffMin) ? z.commute.dropoffMin : ""}" placeholder="如 10"></label>
        <label class="fm-field"><span>高峰稳定性（1–5 星）</span><input type="number" id="f-peak" min="1" max="5" value="${z && isNum(z.commute.peakStability) ? z.commute.peakStability : ""}" placeholder="5 最稳"></label>
      </div></div>
      <div class="fm-sec"><h4>租金与租房入学</h4><div class="fm-grid">
        <label class="fm-field"><span>月租下限（元）</span><input type="number" id="f-rmin" min="0" step="100" value="${z && isNum(z.rent.minMonthly) ? z.rent.minMonthly : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>月租上限（元）</span><input type="number" id="f-rmax" min="0" step="100" value="${z && isNum(z.rent.maxMonthly) ? z.rent.maxMonthly : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>租房可入学</span><select id="f-canrent"><option value=""${!z || z.rent.canRentEnroll === null ? " selected" : ""}>待核实</option><option value="1"${z && z.rent.canRentEnroll === true ? " selected" : ""}>是</option><option value="0"${z && z.rent.canRentEnroll === false ? " selected" : ""}>否</option></select></label>
        <label class="fm-field"><span>房源供给（1–5 星）</span><input type="number" id="f-supply" min="1" max="5" value="${z && isNum(z.rent.supplyScore) ? z.rent.supplyScore : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>小区品质（1–5 星）</span><input type="number" id="f-comm" min="1" max="5" value="${z && isNum(z.rent.communityQuality) ? z.rent.communityQuality : ""}" placeholder="留空待核实"></label>
        <label class="fm-field"><span>租房入学友好（1–5 星）</span><input type="number" id="f-friend" min="1" max="5" value="${z && isNum(z.rent.rentEnrollFriendly) ? z.rent.rentEnrollFriendly : ""}" placeholder="留空待核实"></label>
      </div></div>
      <div class="fm-sec"><h4>生活便利（1–5 星）</h4><div class="fm-grid">
        <label class="fm-field"><span>买菜购物</span><input type="number" id="f-market" min="1" max="5" value="${z && isNum(z.living.marketScore) ? z.living.marketScore : ""}"></label>
        <label class="fm-field"><span>医疗</span><input type="number" id="f-medical" min="1" max="5" value="${z && isNum(z.living.medicalScore) ? z.living.medicalScore : ""}"></label>
        <label class="fm-field"><span>公园遛娃</span><input type="number" id="f-park" min="1" max="5" value="${z && isNum(z.living.parkScore) ? z.living.parkScore : ""}"></label>
        <label class="fm-field"><span>公共交通</span><input type="number" id="f-transit" min="1" max="5" value="${z && isNum(z.living.transitScore) ? z.living.transitScore : ""}"></label>
      </div></div>
      <div class="fm-sec"><h4>坐标（可选，填了可走高德坐标版导航）</h4><div class="fm-grid">
        <label class="fm-field"><span>纬度 lat</span><input type="number" id="f-lat" step="0.000001" value="${z && isNum(z.poi.lat) ? z.poi.lat : ""}" placeholder="如 39.9776"></label>
        <label class="fm-field"><span>经度 lng</span><input type="number" id="f-lng" step="0.000001" value="${z && isNum(z.poi.lng) ? z.poi.lng : ""}" placeholder="如 116.4788"></label>
      </div></div>`;
  } else if (kind === "school") {
    const s = id ? schoolOf(id) : null;
    const st = stage || (s ? s.stage : "kindergarten");
    const meta = stageOf(st);
    title.textContent = s ? `编辑${meta.label} · ${s.name}` : `新增${meta.label}`;
    const metaFields = meta.fields.map((f) => {
      const v = s ? s.stageMeta[f.key] : null;
      if (f.type === "tri") {
        return `<label class="fm-field"><span>${esc(f.label)}</span><select data-sm="${esc(f.key)}">
          <option value=""${v === null || v === undefined ? " selected" : ""}>待核实</option>
          <option value="1"${v === true ? " selected" : ""}>是</option>
          <option value="0"${v === false ? " selected" : ""}>否</option></select></label>`;
      }
      return `<label class="fm-field"><span>${esc(f.label)}</span><input data-sm="${esc(f.key)}" value="${esc(v ?? "")}" placeholder="${esc(f.hint)}" autocomplete="off"></label>`;
    }).join("");

    const zoneOpts = [`<option value="">未绑定片区</option>`].concat(
      state.zones.map((z) => `<option value="${esc(z.id)}"${s && s.zoneId === z.id ? " selected" : ""}>${esc(z.name)}</option>`)
    ).join("");

    body.innerHTML = `
      <p class="fm-note">只需填写${esc(meta.label)}名称即可保存，其余留空为待核实，不会因此被淘汰。</p>
      <div class="fm-sec"><h4>基本信息</h4><div class="fm-grid">
        <label class="fm-field"><span>${esc(meta.label)}名称 <i>*</i></span><input id="f-name" value="${esc(s ? s.name : "")}" placeholder="如 示例幼儿园" autocomplete="off"></label>
        <label class="fm-field"><span>所属片区</span><select id="f-zone">${zoneOpts}</select></label>
        <label class="fm-field"><span>备注</span><input id="f-note" value="${esc(s ? s.note : "")}" placeholder="如 公办一级园，需摇号" autocomplete="off"></label>
      </div></div>
      <div class="fm-sec"><h4>费用（元/月，留空待核实）</h4><div class="fm-grid">
        <label class="fm-field"><span>学费</span><input type="number" id="f-tuition" min="0" step="50" value="${s && isNum(s.fees.tuitionMonthly) ? s.fees.tuitionMonthly : ""}"></label>
        <label class="fm-field"><span>餐费</span><input type="number" id="f-meal" min="0" step="50" value="${s && isNum(s.fees.mealMonthly) ? s.fees.mealMonthly : ""}"></label>
        <label class="fm-field"><span>其他</span><input type="number" id="f-other" min="0" step="50" value="${s && isNum(s.fees.otherMonthly) ? s.fees.otherMonthly : ""}"></label>
      </div></div>
      <div class="fm-sec"><h4>四项星级（1–5 星，留空待核实）</h4><div class="fm-grid">
        <label class="fm-field"><span>综合口碑</span><input type="number" id="f-overall" min="1" max="5" value="${s && isNum(s.scores.overallScore) ? s.scores.overallScore : ""}"></label>
        <label class="fm-field"><span>师资</span><input type="number" id="f-teacher" min="1" max="5" value="${s && isNum(s.scores.teacherScore) ? s.scores.teacherScore : ""}"></label>
        <label class="fm-field"><span>硬件</span><input type="number" id="f-facility" min="1" max="5" value="${s && isNum(s.scores.facilityScore) ? s.scores.facilityScore : ""}"></label>
        <label class="fm-field"><span>安全</span><input type="number" id="f-safety" min="1" max="5" value="${s && isNum(s.scores.safetyScore) ? s.scores.safetyScore : ""}"></label>
      </div></div>
      <div class="fm-sec"><h4>${esc(meta.label)}专属信息</h4><div class="fm-grid">${metaFields}</div></div>
      <div class="fm-sec"><h4>坐标（可选）</h4><div class="fm-grid">
        <label class="fm-field"><span>纬度 lat</span><input type="number" id="f-lat" step="0.000001" value="${s && isNum(s.poi.lat) ? s.poi.lat : ""}"></label>
        <label class="fm-field"><span>经度 lng</span><input type="number" id="f-lng" step="0.000001" value="${s && isNum(s.poi.lng) ? s.poi.lng : ""}"></label>
      </div></div>`;
    formCtx.stage = st;
  } else if (kind === "combo") {
    const c = id ? state.combos.find((x) => x.id === id) : null;
    title.textContent = c ? `编辑组合 · ${c.name}` : "新增安家组合";
    const opts = (stage, cur) => [`<option value="">未关联</option>`].concat(
      state.schools.filter((s) => s.stage === stage).map((s) => `<option value="${esc(s.id)}"${cur === s.id ? " selected" : ""}>${esc(s.name)}</option>`)
    ).join("");
    body.innerHTML = `
      <p class="fm-note">组合月账只计算「幼儿园 + 房租」，小学与初中费用单列为未来参考。</p>
      <div class="fm-sec"><h4>基本信息</h4><div class="fm-grid">
        <label class="fm-field"><span>组合名称 <i>*</i></span><input id="f-name" value="${esc(c ? c.name : "")}" placeholder="如 梧桐里 12 年一条线" autocomplete="off"></label>
        <label class="fm-field"><span>备注</span><input id="f-note" value="${esc(c ? c.note : "")}" placeholder="如 通勤最短" autocomplete="off"></label>
      </div></div>
      <div class="fm-sec"><h4>关联对象</h4><div class="fm-grid">
        <label class="fm-field"><span>片区</span><select id="f-zone"><option value="">未关联</option>${state.zones.map((z) => `<option value="${esc(z.id)}"${c && c.zoneId === z.id ? " selected" : ""}>${esc(z.name)}</option>`).join("")}</select></label>
        <label class="fm-field"><span>幼儿园</span><select id="f-kg">${opts("kindergarten", c ? c.kindergartenId : null)}</select></label>
        <label class="fm-field"><span>小学</span><select id="f-pri">${opts("primary", c ? c.primaryId : null)}</select></label>
        <label class="fm-field"><span>初中</span><select id="f-mid">${opts("middle", c ? c.middleId : null)}</select></label>
      </div></div>`;
  }

  openDrawer("form");
}

function numOf(id) {
  const el = $(id);
  if (!el) return null;
  const v = el.value.trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function triOf(id) {
  const el = $(id);
  if (!el) return null;
  if (el.value === "1") return true;
  if (el.value === "0") return false;
  return null;
}

function saveForm() {
  const { kind, id, stage } = formCtx;
  const nameEl = $("f-name");
  const name = nameEl ? nameEl.value.trim() : "";
  if (!name) { toast("请至少填写名称"); nameEl && nameEl.focus(); return; }

  if (kind === "zone") {
    const raw = {
      id: id || uid("z"),
      name,
      note: $("f-note").value.trim(),
      commute: { dadMin: numOf("f-dad"), momMin: numOf("f-mom"), dropoffMin: numOf("f-drop"), peakStability: numOf("f-peak") },
      rent: {
        minMonthly: numOf("f-rmin"), maxMonthly: numOf("f-rmax"), canRentEnroll: triOf("f-canrent"),
        supplyScore: numOf("f-supply"), communityQuality: numOf("f-comm"), rentEnrollFriendly: numOf("f-friend")
      },
      living: { marketScore: numOf("f-market"), medicalScore: numOf("f-medical"), parkScore: numOf("f-park"), transitScore: numOf("f-transit") },
      poi: { lat: numOf("f-lat"), lng: numOf("f-lng") },
      checklist: id ? (zoneOf(id)?.checklist || {}) : {},
      aiGenerated: false,
      updatedAt: Date.now()
    };
    const clean = sanitizeZone(raw);
    if (id) state.zones = state.zones.map((z) => (z.id === id ? clean : z));
    else state.zones.push(clean);
  } else if (kind === "school") {
    const st = stage || formCtx.stage || "kindergarten";
    const meta = {};
    for (const f of stageOf(st).fields) {
      const el = document.querySelector(`[data-sm="${f.key}"]`);
      if (!el) continue;
      if (f.type === "tri") meta[f.key] = el.value === "1" ? true : el.value === "0" ? false : null;
      else meta[f.key] = el.value.trim();
    }
    const raw = {
      id: id || uid("s"),
      stage: st,
      name,
      zoneId: $("f-zone").value || null,
      note: $("f-note").value.trim(),
      fees: { tuitionMonthly: numOf("f-tuition"), mealMonthly: numOf("f-meal"), otherMonthly: numOf("f-other") },
      scores: { overallScore: numOf("f-overall"), teacherScore: numOf("f-teacher"), facilityScore: numOf("f-facility"), safetyScore: numOf("f-safety") },
      stageMeta: meta,
      poi: { lat: numOf("f-lat"), lng: numOf("f-lng") },
      checklist: id ? (schoolOf(id)?.checklist || {}) : {},
      aiGenerated: false,
      updatedAt: Date.now()
    };
    const clean = sanitizeSchool(raw);
    if (id) state.schools = state.schools.map((s) => (s.id === id ? clean : s));
    else state.schools.push(clean);
  } else if (kind === "combo") {
    const raw = {
      id: id || uid("c"),
      name,
      note: $("f-note").value.trim(),
      zoneId: $("f-zone").value || null,
      kindergartenId: $("f-kg").value || null,
      primaryId: $("f-pri").value || null,
      middleId: $("f-mid").value || null,
      updatedAt: Date.now()
    };
    const clean = sanitizeCombo(raw);
    if (id) state.combos = state.combos.map((c) => (c.id === id ? clean : c));
    else state.combos.push(clean);
  }

  if (state.isDemo) state.isDemo = false;
  state = sanitizeState(state);
  persist();
  closeDrawer("form");
  toast("已保存");
  refresh();
}

/* ---------- 时间线 ---------- */
function renderTimeline() {
  const years = calcEnrollmentYears(state.profile.birthYm);
  const done = new Set(state.timeline.completedIds);
  const html = TIMELINE_STEPS.map((step) => {
    const year = years && step.yearOffset > 0 ? years.batchBase + step.yearOffset : null;
    const isDone = done.has(step.id);
    const items = step.items.map((it) => {
      const id = `${step.id}:${it}`;
      return `<label class="ck${done.has(id) ? " done" : ""}"><input type="checkbox" data-tl="${esc(id)}"${done.has(id) ? " checked" : ""}><span>${esc(it)}</span></label>`;
    }).join("");
    const note = state.timeline.customNotes[step.id] || "";
    return `<div class="tl-item${isDone ? " done" : ""}">
      <div class="tl-head"><h4>${esc(step.title)}</h4>${year ? `<span class="tl-year">${year} 年</span>` : `<span class="tl-year">每年</span>`}</div>
      <div class="tl-items">${items}</div>
      <div class="tl-note"><textarea data-tlnote="${esc(step.id)}" placeholder="备注：要联系谁、拿到什么材料">${esc(note)}</textarea></div>
      <div class="dt-actions"><button type="button" class="btn sm" data-tlstep="${esc(step.id)}">标记整个阶段完成</button></div>
    </div>`;
  }).join("");

  $("timeline-body").innerHTML = `
    <p class="fm-note">${years ? `按出生 ${esc(state.profile.birthYm)} 推算：托班 ${years.nursery2} 年 · 小班 ${years.small3} 年 · 小学 ${years.primary6} 年 · 初中 ${years.middle12} 年。${esc(years.note)}` : "先在顶部填写出生年月，可自动推算关键年份。"}</p>
    <div class="tl-list">${html}</div>`;
}

/* ---------- AI 抽屉 ---------- */
function renderAi() {
  const cfg = loadAiConfig();
  const inherited = cfg.inheritedFrom === "ziyunge";
  const provider = AI_PROVIDERS.find((p) => p.id === cfg.provider) || AI_PROVIDERS[0];
  const models = provider.models;

  const provOpts = AI_PROVIDERS.map((p) => `<option value="${esc(p.id)}"${cfg.provider === p.id ? " selected" : ""}>${esc(p.name)}</option>`).join("");
  const modelOpts = models.map((m) => `<option value="${esc(m)}"${cfg.model === m ? " selected" : ""}>${esc(m)}</option>`).join("");

  const keyBadge = cfg.apiKey
    ? `<span class="badge">已配置 ${esc(maskApiKey(cfg.apiKey))}</span>`
    : `<span class="badge gray">未配置 Key</span>`;
  const inheritBadge = inherited ? `<span class="badge gold">复用紫云阁本机 Key</span>` : "";
  const placeholder = inherited
    ? `已复用紫云阁本机 Key：${esc(maskApiKey(cfg.apiKey))}，留空即继续沿用`
    : "粘贴你的 API Key（仅存本机）";

  $("ai-body").innerHTML = `
    <div class="ai-sec">
      <h4>① 接口配置 ${keyBadge} ${inheritBadge}</h4>
      <p class="fm-note">Key 仅保存在本机浏览器，不会上传；导出的 JSON 会自动剥离任何 AI 配置。</p>
      <div class="fm-grid">
        <label class="fm-field"><span>服务商</span><select id="ai-provider">${provOpts}</select></label>
        <label class="fm-field"><span>模型</span><select id="ai-model">${modelOpts}</select></label>
        <label class="fm-field"><span>API Key</span><input type="password" id="ai-key" value="" placeholder="${placeholder}" autocomplete="off"></label>
        <label class="fm-field"><span>接口地址</span><input id="ai-endpoint" value="${esc(cfg.endpoint || provider.endpoint)}" autocomplete="off"></label>
      </div>
      <label class="sw" style="margin-top:8px"><input type="checkbox" id="ai-session"${cfg.sessionOnly ? " checked" : ""}><span>仅本次会话有效（关掉浏览器即清除）</span></label>
      <div class="sync-row" style="margin-top:10px">
        <button type="button" class="btn primary sm" id="ai-save">保存配置</button>
        <button type="button" class="btn sm danger" id="ai-clear">清除本应用 Key</button>
      </div>
    </div>
    <div class="ai-sec">
      <h4>② 粘贴简章/中介文案 → 解析成候选</h4>
      <p class="fm-note">文本会被包裹在不可信数据围栏内，只做字段抽取；解析结果需你确认后才写入。</p>
      <label class="fm-field"><span>原始文本</span><textarea id="ai-raw" placeholder="把幼儿园招生简章或中介房源文案粘贴到这里"></textarea></label>
      <div class="sync-row" style="margin-top:8px">
        <button type="button" class="btn sm" id="ai-extract">解析为草稿</button>
      </div>
      <div id="ai-preview"></div>
    </div>
    <div class="ai-sec">
      <h4>③ 专题分析</h4>
      <div class="ai-topic-row" id="ai-topics">${AI_TOPICS.map((t) => `<button type="button" class="pk-chip" data-ai-topic="${esc(t.id)}">${esc(t.label)}</button>`).join("")}</div>
      <div class="sync-row"><button type="button" class="btn sm" id="ai-copy">📋 复制完整决策包</button><button type="button" class="btn sm ghost" id="ai-stop" hidden>停止</button></div>
      <div class="ai-out" id="ai-out"><p class="empty" style="color:var(--dim)">分析结果会显示在这里。未配置 Key 也可以先复制决策包，粘贴到任意 AI 使用。</p></div>
      <p class="ai-status" id="ai-status"></p>
    </div>`;
}

function aiStatus(msg) {
  const el = $("ai-status");
  if (el) el.textContent = msg || "";
}

function collectRanked() {
  return STAGES.flatMap((st) => rankOf(st).map((r) => ({
    name: `${stageOf(st).label}·${r.school.name}`,
    total: r.total,
    dims: r.dims,
    eliminated: r.eliminated
  }))).sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
}

async function aiExtract() {
  const raw = $("ai-raw").value.trim();
  if (!raw) { toast("请先粘贴文本"); return; }
  const cfg = loadAiConfig();
  if (!cfg.apiKey) { toast("请先在①配置 API Key，或手动填写"); return; }
  aiStatus("解析中…");
  try {
    const text = await streamAdvice({
      endpoint: cfg.endpoint,
      apiKey: cfg.apiKey,
      model: cfg.model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT + "\n\n" + EXTRACT_SCHEMA_PROMPT },
        { role: "user", content: wrapUntrusted(raw) }
      ]
    });
    const parsed = parseTextToDraft(text);
    aiStatus("");
    if (!parsed.ok) { toast(parsed.error); return; }
    showDraftPreview(parsed.kind, parsed.draft);
  } catch (e) {
    aiStatus("");
    toast(e.message || "解析失败");
  }
}

function showDraftPreview(kind, draft) {
  const box = $("ai-preview");
  if (!box) return;
  const clean = kind === "school" ? sanitizeSchool(draft) : sanitizeZone(draft);
  const rows = kind === "school"
    ? [["名称", clean.name], ["学段", stageOf(clean.stage).label], ["学费/月", clean.fees.tuitionMonthly], ["餐费/月", clean.fees.mealMonthly], ["综合星级", clean.scores.overallScore]]
    : [["名称", clean.name], ["爸爸通勤", clean.commute.dadMin], ["妈妈通勤", clean.commute.momMin], ["月租下限", clean.rent.minMonthly], ["月租上限", clean.rent.maxMonthly]];

  box.innerHTML = `<div class="preview-box">
    <h5>解析预览（请确认后再写入）</h5>
    <ul>${rows.map(([k, v]) => `<li>${esc(k)}：${v === null || v === undefined || v === "" ? "<span style='color:var(--dim)'>未识别</span>" : esc(v)}</li>`).join("")}</ul>
    <div class="sync-row">
      <button type="button" class="btn primary sm" id="ai-accept">确认写入</button>
      <button type="button" class="btn sm ghost" id="ai-reject">放弃</button>
    </div>
  </div>`;

  $("ai-accept").onclick = () => {
    if (kind === "school") {
      state.schools.push(sanitizeSchool({ ...draft, id: uid("s"), checklist: {}, updatedAt: Date.now() }));
      ui.view = clean.stage;
    } else {
      state.zones.push(sanitizeZone({ ...draft, id: uid("z"), checklist: {}, updatedAt: Date.now() }));
      ui.view = "zones";
    }
    state.isDemo = false;
    state = sanitizeState(state);
    persist();
    box.innerHTML = `<div class="preview-box"><h5>已写入</h5><p style="margin:0">可在对应视图查看并补充字段。</p></div>`;
    toast("已写入候选");
    refresh();
  };
  $("ai-reject").onclick = () => { box.innerHTML = ""; };
}

let aiAbort = null;
async function aiAnalyze(topicId) {
  const cfg = loadAiConfig();
  const out = $("ai-out");
  if (!cfg.apiKey) { toast("请先配置 API Key，或复制决策包到任意 AI"); return; }
  const topic = AI_TOPICS.find((t) => t.id === topicId) || AI_TOPICS[0];
  const ranked = collectRanked();
  const ctx = buildDecisionContext(state, ranked);

  out.innerHTML = "";
  aiStatus("生成中…");
  $("ai-stop").hidden = false;
  aiAbort = new AbortController();
  let acc = "";
  try {
    await streamAdvice({
      endpoint: cfg.endpoint,
      apiKey: cfg.apiKey,
      model: cfg.model,
      signal: aiAbort.signal,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `${ctx}\n\n---\n\n${topic.prompt}` }
      ],
      onChunk: (d) => {
        acc += d;
        out.innerHTML = renderSafeMarkdown(acc);
        out.scrollTop = out.scrollHeight;
      }
    });
    aiStatus("完成");
  } catch (e) {
    if (e && e.name === "AbortError") aiStatus("已停止");
    else { aiStatus(""); toast(e.message || "分析失败"); }
  } finally {
    $("ai-stop").hidden = true;
    aiAbort = null;
  }
}

async function copyDecisionPack() {
  const ranked = collectRanked();
  const text = buildCopyPrompt(state, ranked, "compare");
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    toast("完整决策包已复制，可直接粘贴给任意 AI");
  } catch {
    toast("复制失败，请手动选择文本复制");
  }
}

/* ---------- 条件生成候选 ---------- */
const GEN_SCOPES = [
  ["all", "全学段"],
  ["kindergarten", "🍼 幼儿园"],
  ["primary", "🎒 小学"],
  ["middle", "📐 初中"],
  ["zones", "🏘️ 仅片区"]
];

function copyText(text, okMsg) {
  const done = () => toast(okMsg);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(() => toast("复制失败，请手动选择文本复制"));
      return;
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    done();
  } catch {
    toast("复制失败，请手动选择文本复制");
  }
}

function renderGen(scope) {
  if (scope) ui.genScope = scope;
  const cfg = loadAiConfig();
  const p = state.profile;
  const meta = getLocalCatalogMeta();
  const localOk = hasLocalCatalog(p.city);
  const scopeBtns = GEN_SCOPES.map(([id, label]) =>
    `<button type="button" class="gen-pill${ui.genScope === id ? " on" : ""}" data-gen-range="${id}">${esc(label)}</button>`
  ).join("");
  const curArea = (p.targetArea || "").trim();
  const areaBtns = meta.quickAreas.map((a) =>
    `<button type="button" class="gen-area${curArea === a.value ? " on" : ""}" data-gen-area="${esc(a.value)}">${esc(a.label)}</button>`
  ).join("");
  const rl = p.redlines;
  const rlCount = [rl.maxCommuteEnabled, rl.requireNursery2yo, rl.requireRentEligible, rl.requireOutdoorYard, rl.rejectNewRenovation].filter(Boolean).length;
  const cond = [
    p.city ? `城市 ${p.city}` : `默认 ${meta.city}`,
    curArea ? `区域 ${curArea}` : "区域不限",
    p.dadWorkplace ? `爸爸 ${p.dadWorkplace}` : "",
    p.momWorkplace ? `妈妈 ${p.momWorkplace}` : "",
    p.budget.enabled ? "预算已启用" : "预算不限",
    rlCount ? `${rlCount} 条红线` : "无红线"
  ].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join("");
  const openAdv = !localOk || Boolean(cfg.apiKey);

  $("gen-body").innerHTML = `
    <p class="fm-note">内置 <b>${esc(meta.city)}</b> 真实片区与幼/小/初库，<b>无需 API Key</b> 即可按条件秒出候选；也保留可选 AI Key 补充冷门新园或其他城市。</p>
    <div class="gen-sec"><h4>① 生成范围</h4><div class="gen-pills">${scopeBtns}</div></div>
    <div class="gen-sec"><h4>② 嘉兴目标板块与偏好</h4>
      ${localOk ? `<div class="gen-area-pills">${areaBtns}</div>` : ""}
      <div class="fm-grid">
        <label class="fm-field"><span>补充偏好</span><input id="gen-prefs" value="${esc(p.extraPrefs || "")}" placeholder="如 公办、省一级、托班、双语、次新电梯好租"></label>
        <label class="fm-field"><span>每类数量</span><select id="gen-count"><option value="3">3 个</option><option value="5" selected>5 个</option><option value="8">8 个</option><option value="20">全部匹配</option></select></label>
      </div>
      <div class="gen-cond" style="margin-top:8px">${cond}</div>
    </div>
    <div class="gen-sec"><h4>③ 免 Key 直接生成（推荐）</h4>
      <div class="sync-row">
        <button type="button" class="btn primary sm" id="gen-local"${localOk ? "" : " disabled"}>✨ 免 Key 立即生成（嘉兴真实库）</button>
      </div>
      <p class="fm-note">${localOk ? esc(meta.policyHint) : `当前城市「${esc(p.city)}」不在内置嘉兴库中，请使用下方可选 AI Key 或复制提示词生成。`}</p>
      <p class="ai-status" id="gen-local-status"></p>
    </div>
    <div class="gen-sec"><h4>④ 候选审核与导入</h4><div id="gen-review"></div></div>
    <details class="gen-adv"${openAdv ? " open" : ""}>
      <summary>🤖 可选：使用 AI Key / 外部联网 AI 生成（补充新园或其他城市） ▾</summary>
      <div class="sync-row">
        <button type="button" class="btn sm${cfg.apiKey ? " primary" : ""}" id="gen-ai"${cfg.apiKey && (p.city || localOk) ? "" : " disabled"}>🤖 用本机 AI Key 生成</button>
        <button type="button" class="btn sm ghost" id="gen-stop" hidden>停止</button>
        <button type="button" class="btn sm ghost" id="gen-open-ai">⚙️ 配置 Key</button>
        <button type="button" class="btn sm" id="gen-copy">📋 复制提示词（豆包/Kimi/DeepSeek）</button>
      </div>
      <p class="fm-note">${cfg.apiKey ? `已检测到本机 AI Key（${cfg.inheritedFrom === "ziyunge" ? "复用紫云阁 " : ""}${esc(maskApiKey(cfg.apiKey))}），可直接使用。` : "不填 Key 完全不影响上方免 Key 生成；若需联网 AI 查最新划片或非嘉兴城市，可点「配置 Key」或复制提示词后粘回下方。"}</p>
      <p class="ai-status" id="gen-status"></p>
      <label class="fm-field" style="margin-top:8px"><span>粘贴外部 AI 返回的 JSON</span><textarea id="gen-paste" placeholder='支持 {"zones":[...],"schools":[...],"combos":[...]}，也支持带 JSON 围栏或纯数组'></textarea></label>
      <div class="sync-row"><button type="button" class="btn sm" id="gen-parse">🔍 解析并勾选导入</button><button type="button" class="btn sm ghost" id="gen-clear">清空</button></div>
    </details>`;

  renderGenReview();
}

function genTypeGroups() {
  const b = ui.genBundle;
  if (!b) return [];
  const groups = [];
  if (b.zones.length) groups.push({ key: "zone", type: "zone", title: "🏘️ 片区", items: b.zones });
  for (const st of STAGES) {
    const items = b.schools.filter((s) => s.stage === st);
    if (items.length) groups.push({ key: st, type: "school", title: `${stageOf(st).icon} ${stageOf(st).label}`, items });
  }
  if (b.combos.length) groups.push({ key: "combo", type: "combo", title: "🧩 安家组合", items: b.combos });
  return groups;
}

function genSelectedSet(type) {
  if (!ui.genSel) ui.genSel = { zone: new Set(), school: new Set(), combo: new Set() };
  return ui.genSel[type];
}

function renderGenReview() {
  const box = $("gen-review");
  if (!box) return;
  const b = ui.genBundle;
  if (!b) { box.innerHTML = `<p class="empty">点上方「✨ 免 Key 立即生成」即可直接出嘉兴候选；也可用下方可选 AI 通道。</p>`; return; }
  if (b.strictEmpty) {
    const why = (b.filterReasons || []).length ? b.filterReasons.join("；") : "当前红线或区域筛选较严格";
    box.innerHTML = `<p class="warn-line">当前条件下暂无完全匹配项（${esc(why)}）。</p>
      <div class="sync-row"><button type="button" class="btn primary sm" id="gen-local-relax">放宽红线查看最接近候选</button></div>`;
    return;
  }

  const groups = genTypeGroups();
  const html = groups.map((g) => {
    const rows = g.items.map((it) => {
      const sel = genSelectedSet(g.type).has(it.id);
      const meta = g.type === "zone"
        ? `${it.commute.dadMin ?? "?"} / ${it.commute.momMin ?? "?"} 分钟 · 租 ${it.rent.minMonthly ?? "?"}–${it.rent.maxMonthly ?? "?"}`
        : g.type === "school"
          ? `${it.zoneName || "未绑定片区"} · 学费 ${it.fees.tuitionMonthly ?? "待核实"} · 星级 ${it.scores.overallScore ?? "?"}`
          : `${it.zoneName || "未绑定片区"} · 幼 ${it.kindergartenName || "—"} / 小 ${it.primaryName || "—"} / 初 ${it.middleName || "—"}`;
      const srcTag = it.sourceTag === "jiaxing" ? `<span class="tag local">嘉兴库</span>` : `<span class="tag ai">AI</span>`;
      return `<label class="gen-item${sel ? " on" : ""}">
        <input type="checkbox" data-gen-pick="${g.type}:${esc(it.id)}"${sel ? " checked" : ""}>
        <span class="gi-main"><b>${esc(it.name)}</b><small>${esc(meta)}</small></span>
        ${it.isDuplicate ? `<span class="tag gray">重复</span>` : ""}
        ${srcTag}
      </label>`;
    }).join("");
    return `<div class="gen-group"><div class="gg-head"><h5>${g.title}（${g.items.length}）</h5>
      <button type="button" class="btn sm ghost" data-gen-all="${g.key}">全选/反选</button></div>${rows}</div>`;
  }).join("");

  const count = genSelectedSet("zone").size + genSelectedSet("school").size + genSelectedSet("combo").size;
  const note = b.filterReasons && b.filterReasons.length ? `<p class="fm-note">筛选说明：${esc(b.filterReasons.join("；"))}。</p>` : "";
  box.innerHTML = `${note}${html}
    <p class="fm-note">重复项默认不勾选；勾选后点确认即可入库，之后可随时编辑、查高德通勤或探校打勾。</p>
    <div class="sync-row"><button type="button" class="btn primary" id="gen-import"${count ? "" : " disabled"}>确认导入选中项（${count} 条）</button></div>`;
}

function genAfterParse(res) {
  if (!res.ok) { toast(res.error); return; }
  ui.genBundle = { source: res.source || "ai", city: res.city || "", strictEmpty: Boolean(res.strictEmpty), filterReasons: res.filterReasons || [], zones: res.zones, schools: res.schools, combos: res.combos };
  ui.genSel = {
    zone: new Set(res.zones.filter((z) => !z.isDuplicate).map((z) => z.id)),
    school: new Set(res.schools.filter((s) => !s.isDuplicate).map((s) => s.id)),
    combo: new Set(res.combos.filter((c) => !c.isDuplicate).map((c) => c.id))
  };
  renderGenReview();
  if (!res.strictEmpty) {
    toast(`已生成 ${res.stats.zoneCount} 个片区、${res.stats.kCount + res.stats.pCount + res.stats.mCount} 所学校`);
  }
}

function genLocal(relaxFilters = false) {
  state.profile.extraPrefs = String($("gen-prefs")?.value || "").trim();
  persist();
  const res = generateLocalCandidates(state, {
    scope: ui.genScope,
    count: Number($("gen-count")?.value || 5),
    extraPrefs: state.profile.extraPrefs,
    relaxFilters
  });
  const stEl = $("gen-local-status");
  if (!res.ok) {
    if (stEl) stEl.textContent = res.error;
    toast(res.error);
    return;
  }
  if (stEl) {
    const s = res.stats;
    stEl.textContent = res.strictEmpty
      ? "当前红线筛掉了全部匹配项，可点下方放宽查看最接近候选。"
      : `已从嘉兴真实库匹配：片区 ${s.zoneCount} · 幼 ${s.kCount} · 小 ${s.pCount} · 初 ${s.mCount}${s.comboCount ? ` · 组合 ${s.comboCount}` : ""}${res.relaxed ? "（已放宽红线）" : ""}`;
  }
  genAfterParse(res);
}

function genParse() {
  const ta = $("gen-paste");
  if (!ta || !ta.value.trim()) { toast("请先粘贴 AI 返回的 JSON"); return; }
  genAfterParse(parseCandidateBundle(ta.value, state));
}

let genAbort = null;
async function genAi() {
  const effectiveState = state.profile.city ? state : { ...state, profile: { ...state.profile, city: getLocalCatalogMeta().city } };
  const built = buildGenerateCandidatesPrompt(effectiveState, {
    scope: ui.genScope,
    count: Number($("gen-count")?.value || 5),
    extraPrefs: $("gen-prefs")?.value || ""
  });
  if (!built.ok) { toast(built.error); return; }
  const cfg = loadAiConfig();
  if (!cfg.apiKey) { toast("本机未配置 Key，可用上方免 Key 生成或先配置 Key"); return; }
  state.profile.extraPrefs = String($("gen-prefs")?.value || "").trim();
  persist();

  const status = $("gen-status");
  const btn = $("gen-ai");
  const stopBtn = $("gen-stop");
  ui.genBusy = true;
  if (btn) btn.disabled = true;
  if (stopBtn) stopBtn.hidden = false;
  if (status) status.textContent = "生成中，请稍候…";
  genAbort = new AbortController();
  let acc = "";
  try {
    const text = await streamAdvice({
      endpoint: cfg.endpoint,
      apiKey: cfg.apiKey,
      model: cfg.model,
      signal: genAbort.signal,
      messages: [
        { role: "system", content: built.systemPrompt },
        { role: "user", content: built.prompt }
      ],
      onChunk: (d) => {
        acc += d;
        if (status) status.textContent = `生成中… 已收到 ${acc.length} 字`;
      }
    });
    const ta = $("gen-paste");
    if (ta) ta.value = text;
    if (status) status.textContent = "生成完成，请在下方勾选要导入的候选";
    genAfterParse(parseCandidateBundle(text, state));
  } catch (e) {
    if (e && e.name === "AbortError") { if (status) status.textContent = "已停止"; }
    else { if (status) status.textContent = ""; toast(e.message || "生成失败"); }
  } finally {
    ui.genBusy = false;
    if (btn) btn.disabled = false;
    if (stopBtn) stopBtn.hidden = true;
    genAbort = null;
  }
}

function genImport() {
  if (!ui.genBundle) return;
  const pick = (type, arr) => arr.filter((it) => genSelectedSet(type).has(it.id));
  const selected = {
    zones: pick("zone", ui.genBundle.zones),
    schools: pick("school", ui.genBundle.schools),
    combos: pick("combo", ui.genBundle.combos)
  };
  if (!selected.zones.length && !selected.schools.length && !selected.combos.length) { toast("请至少勾选一项"); return; }
  const r = applyCandidateBundle(state, selected);
  if (!r.ok) { toast("导入失败"); return; }
  state = r.state;
  if (!state.profile.city && ui.genBundle.city) state.profile.city = ui.genBundle.city;
  state.isDemo = false;
  persist();
  const st = selected.schools.map((s) => s.stage);
  const target = st.includes("kindergarten") ? "kindergarten" : st.includes("primary") ? "primary" : st.includes("middle") ? "middle" : "zones";
  ui.genBundle = null;
  ui.genSel = null;
  closeDrawer("gen");
  refresh();
  switchView(target);
  toast(`已导入：片区 ${r.stats.addedZones} · 学校 ${r.stats.addedSchools} · 组合 ${r.stats.addedCombos}`);
}

/* ---------- 同步抽屉 ---------- */
function renderSync() {
  const stateInfo = `片区 ${state.zones.length} · 学校 ${state.schools.length} · 组合 ${state.combos.length} · 时间线已勾 ${state.timeline.completedIds.length} 项`;
  $("sync-body").innerHTML = `
    <div class="ai-sec">
      <h4>导出备份</h4>
      <p class="fm-note">文件名固定为 school-compass-YYYYMMDD.json，导出会强制剥离任何 AI 配置。</p>
      <div class="sync-row"><button type="button" class="btn primary sm" id="sy-export">下载 JSON 备份</button></div>
    </div>
    <div class="ai-sec">
      <h4>导入与增量合并</h4>
      <p class="fm-note">当前本机：${esc(stateInfo)}</p>
      <div class="sync-row"><label class="btn sm" style="cursor:pointer">选择 JSON 文件<input type="file" id="sy-file" accept=".json,application/json" hidden></label></div>
      <div id="sy-preview"></div>
    </div>
    <div class="ai-sec">
      <h4>清空与重置</h4>
      <div class="sync-row">
        <button type="button" class="btn sm danger" id="sy-reset">清空全部数据</button>
      </div>
      <p class="fm-note">仅清空本机全部片区、学校、组合与设置，操作前会二次确认。</p>
    </div>`;
}

function renderMergePreview(preview) {
  const box = $("sy-preview");
  if (!preview.ok) {
    box.innerHTML = `<div class="preview-box"><h5>无法导入</h5><p class="warn-line">${esc(preview.error)}</p></div>`;
    return;
  }
  const c = preview.counts;
  const diffLines = preview.profileDiff.map((d) =>
    `<li${d.budget ? ' class="warn-line"' : ""}>${esc(d.label)}：本机 ${esc(d.local ?? "空")} → 导入 ${esc(d.imported ?? "空")}${d.budget ? "（预算/红线变化）" : ""}</li>`
  ).join("");

  box.innerHTML = `<div class="preview-box">
    <h5>合并预览</h5>
    <ul>
      <li>片区：新增 ${c.zones.added} · 更新 ${c.zones.updated} · 仅本机 ${c.zones.localOnly}</li>
      <li>学校：新增 ${c.schools.added} · 更新 ${c.schools.updated} · 仅本机 ${c.schools.localOnly}</li>
      <li>组合：新增 ${c.combos.added} · 更新 ${c.combos.updated} · 仅本机 ${c.combos.localOnly}</li>
      <li>时间线：新增已勾 ${preview.timelineNewDoneCount} 项（合并时始终取并集）</li>
      <li>权重视角：${preview.perspectivesChanged ? "有差异" : "一致"}</li>
    </ul>
    ${diffLines ? `<h5>家庭设置差异</h5><ul>${diffLines}</ul>` : ""}
    <h5>家庭设置（预算/红线/权重视角/时间线备注）以谁为准？</h5>
    <div class="singleton-row">
      <button type="button" class="sg-btn${ui.singletonPolicy === "keepLocal" ? " on" : ""}" data-sg="keepLocal">以本机为准</button>
      <button type="button" class="sg-btn${ui.singletonPolicy === "useImported" ? " on" : ""}" data-sg="useImported">以导入文件为准</button>
    </div>
    <div class="sync-row">
      <button type="button" class="btn primary sm" id="sy-apply">确认合并</button>
      <button type="button" class="btn sm ghost" id="sy-cancel">取消</button>
    </div>
  </div>`;
}

/* ---------- 刷新 ---------- */
function refresh() {
  renderProfileBar();
  renderNav();
  if (ui.view === "kindergarten" || ui.view === "primary" || ui.view === "middle") renderStage(ui.view);
  if (ui.view === "zones") renderZones();
  if (ui.view === "pk") renderPk();
}

/* ---------- 事件绑定 ---------- */
function bind() {
  const embed = new URLSearchParams(location.search).get("embed") === "1";
  if (embed) document.body.classList.add("embed");

  document.addEventListener("click", (ev) => {
    const t = ev.target;

    const vn = t.closest("[data-view]");
    if (vn) { switchView(vn.getAttribute("data-view")); return; }

    const pick = t.closest("[data-pick]");
    if (pick) {
      const stage = pick.getAttribute("data-stage");
      ui.selected[stage] = pick.getAttribute("data-pick");
      renderStage(stage);
      return;
    }

    const addBtn = t.closest("[data-add]");
    if (addBtn) { openForm(addBtn.getAttribute("data-add")); return; }

    const genBtn = t.closest("[data-gen-scope]");
    if (genBtn) { ui.genBundle = null; ui.genSel = null; renderGen(genBtn.getAttribute("data-gen-scope")); openDrawer("gen"); return; }
    if (t.closest("[data-sync-open]")) { renderSync(); openDrawer("sync"); return; }
    if (t.closest("[data-gen-focus-city]")) { closeDrawer("gen"); $("p-city").focus(); return; }

    const genRange = t.closest("[data-gen-range]");
    if (genRange) { ui.genBundle = null; ui.genSel = null; renderGen(genRange.getAttribute("data-gen-range")); return; }

    const genArea = t.closest("[data-gen-area]");
    if (genArea) {
      state.profile.targetArea = genArea.getAttribute("data-gen-area") || "";
      persist();
      renderProfileBar();
      ui.genBundle = null; ui.genSel = null;
      renderGen();
      return;
    }

    const genAll = t.closest("[data-gen-all]");
    if (genAll) {
      const key = genAll.getAttribute("data-gen-all");
      const group = genTypeGroups().find((g) => g.key === key);
      if (group) {
        const set = genSelectedSet(group.type);
        const allOn = group.items.every((it) => set.has(it.id));
        for (const it of group.items) { if (allOn) set.delete(it.id); else set.add(it.id); }
      }
      renderGenReview();
      return;
    }

    if (t.id === "gen-local") { genLocal(false); return; }
    if (t.id === "gen-local-relax") { genLocal(true); return; }
    if (t.id === "gen-open-ai") { closeDrawer("gen"); renderAi(); openDrawer("ai"); return; }
    if (t.id === "gen-ai") { genAi(); return; }
    if (t.id === "gen-stop") { if (genAbort) genAbort.abort(); return; }
    if (t.id === "gen-copy") {
      const effectiveState = state.profile.city ? state : { ...state, profile: { ...state.profile, city: getLocalCatalogMeta().city } };
      const built = buildGenerateCandidatesPrompt(effectiveState, {
        scope: ui.genScope,
        count: Number($("gen-count")?.value || 5),
        extraPrefs: $("gen-prefs")?.value || ""
      });
      if (!built.ok) { toast(built.error); return; }
      copyText(built.prompt, "提示词已复制，去豆包/Kimi/DeepSeek 联网跑完粘回下方");
      return;
    }
    if (t.id === "gen-parse") { genParse(); return; }
    if (t.id === "gen-clear") { const ta = $("gen-paste"); if (ta) ta.value = ""; ui.genBundle = null; ui.genSel = null; renderGenReview(); return; }
    if (t.id === "gen-import") { genImport(); return; }

    const editS = t.closest("[data-edit-school]");
    if (editS) { openForm("school", editS.getAttribute("data-edit-school")); return; }
    const delS = t.closest("[data-del-school]");
    if (delS) { delSchool(delS.getAttribute("data-del-school")); return; }
    const editZ = t.closest("[data-edit-zone]");
    if (editZ) { openForm("zone", editZ.getAttribute("data-edit-zone")); return; }
    const delZ = t.closest("[data-del-zone]");
    if (delZ) { delZone(delZ.getAttribute("data-del-zone")); return; }

    const closeEl = t.closest("[data-close]");
    if (closeEl) { closeDrawer(closeEl.getAttribute("data-close")); return; }

    const persp = t.closest("[data-persp]");
    if (persp) {
      state.perspectives.activeId = persp.getAttribute("data-persp");
      persist(); renderProfileBar(); refresh();
      return;
    }

    const pkTab = t.closest("[data-pk]");
    if (pkTab) {
      ui.pkTab = pkTab.getAttribute("data-pk");
      document.querySelectorAll(".pk-tab").forEach((b) => b.classList.toggle("on", b === pkTab));
      renderPk();
      return;
    }

    const pkPick = t.closest("[data-pk-pick]");
    if (pkPick) {
      const id = pkPick.getAttribute("data-pk-pick");
      const arr = ui.pkSel[ui.pkTab];
      const i = arr.indexOf(id);
      if (i >= 0) { if (arr.length > 2) arr.splice(i, 1); }
      else if (arr.length < 4) arr.push(id);
      else toast("最多同时对比 4 项");
      renderPk();
      return;
    }

    const sg = t.closest("[data-sg]");
    if (sg) {
      ui.singletonPolicy = sg.getAttribute("data-sg");
      document.querySelectorAll("[data-sg]").forEach((b) => b.classList.toggle("on", b === sg));
      return;
    }

    const tlStep = t.closest("[data-tlstep]");
    if (tlStep) {
      const stepId = tlStep.getAttribute("data-tlstep");
      const step = TIMELINE_STEPS.find((s) => s.id === stepId);
      const ids = step.items.map((it) => `${stepId}:${it}`);
      const allDone = ids.every((id) => state.timeline.completedIds.includes(id));
      if (allDone) state.timeline.completedIds = state.timeline.completedIds.filter((id) => !ids.includes(id));
      else state.timeline.completedIds = Array.from(new Set([...state.timeline.completedIds, ...ids, stepId]));
      persist();
      renderTimeline();
      return;
    }

    const aiTopic = t.closest("[data-ai-topic]");
    if (aiTopic) { aiAnalyze(aiTopic.getAttribute("data-ai-topic")); return; }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target;

    if (t.matches("[data-gen-pick]")) {
      const [type, id] = t.getAttribute("data-gen-pick").split(":");
      const set = genSelectedSet(type);
      if (t.checked) set.add(id); else set.delete(id);
      renderGenReview();
      return;
    }

    if (t.matches("[data-ck]")) {
      const sid = t.getAttribute("data-school");
      const ck = t.getAttribute("data-ck");
      const s = schoolOf(sid);
      if (s) {
        s.checklist[ck] = t.checked;
        s.aiGenerated = false;
        s.updatedAt = Date.now();
        state.isDemo = false;
        persist();
        renderStage(s.stage);
        toast(t.checked ? "已打勾，评分实时更新" : "已取消");
      }
      return;
    }

    if (t.matches("[data-tl]")) {
      const id = t.getAttribute("data-tl");
      const set = new Set(state.timeline.completedIds);
      if (t.checked) set.add(id); else set.delete(id);
      state.timeline.completedIds = Array.from(set);
      persist();
      renderTimeline();
      return;
    }

    if (t.matches("[data-tlnote]")) {
      state.timeline.customNotes[t.getAttribute("data-tlnote")] = t.value;
      persist();
      return;
    }

    if (t.id === "sy-file") {
      const file = t.files && t.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result));
          const preview = previewMerge(state, parsed);
          ui.merge = { raw: parsed, preview };
          renderMergePreview(preview);
        } catch {
          renderMergePreview({ ok: false, error: "文件不是有效的 JSON，请确认是本应用导出的备份" });
        }
      };
      reader.readAsText(file);
      return;
    }

    if (t.id === "ai-provider") {
      const p = AI_PROVIDERS.find((x) => x.id === t.value) || AI_PROVIDERS[0];
      $("ai-endpoint").value = p.endpoint;
      $("ai-model").innerHTML = p.models.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
      return;
    }

    // 家庭条件条
    if (t.id === "p-child" || t.id === "p-city" || t.id === "p-area" || t.id === "p-dad" || t.id === "p-mom") {
      const map = { "p-child": "childName", "p-city": "city", "p-area": "targetArea", "p-dad": "dadWorkplace", "p-mom": "momWorkplace" };
      state.profile[map[t.id]] = t.value.trim();
      persist(); refresh();
      return;
    }
    if (t.id === "gen-prefs") {
      state.profile.extraPrefs = t.value.trim();
      persist();
      return;
    }
    if (t.id === "p-birth") {
      state.profile.birthYm = t.value;
      persist(); refresh();
      return;
    }
    if (t.id === "b-enabled") {
      state.profile.budget.enabled = t.checked;
      persist(); refresh();
      return;
    }
    if (t.id === "b-total" || t.id === "b-rent" || t.id === "b-tuition") {
      const map = { "b-total": "maxMonthlyTotal", "b-rent": "maxRentMonthly", "b-tuition": "maxTuitionMonthly" };
      state.profile.budget[map[t.id]] = numOf(t.id);
      persist(); refresh();
      return;
    }
    if (t.id === "r-commute") { state.profile.redlines.maxCommuteEnabled = t.checked; persist(); refresh(); return; }
    if (t.id === "r-commute-min") { state.profile.redlines.maxSingleCommuteMin = numOf(t.id) ?? 45; persist(); refresh(); return; }
    if (t.id === "r-nursery") { state.profile.redlines.requireNursery2yo = t.checked; persist(); refresh(); return; }
    if (t.id === "r-outdoor") { state.profile.redlines.requireOutdoorYard = t.checked; persist(); refresh(); return; }
    if (t.id === "r-reno") { state.profile.redlines.rejectNewRenovation = t.checked; persist(); refresh(); return; }
    if (t.id === "r-rentenroll") { state.profile.redlines.requireRentEligible = t.checked; persist(); refresh(); return; }
  });

  document.addEventListener("input", (ev) => {
    const t = ev.target;
    if (t.matches("[data-w]")) {
      const k = t.getAttribute("data-w");
      const v = Number(t.value);
      state.perspectives.activeId = "custom";
      state.perspectives.customWeights[k] = v;
      const badge = document.querySelector(`[data-wv="${k}"]`);
      if (badge) badge.textContent = v;
      persist();
      renderPerspectives();
      if (ui.view === "pk") renderPk();
      return;
    }
  });

  $("toggle-filters").addEventListener("click", () => {
    const btn = $("toggle-filters");
    const panel = $("pb-panel");
    const open = panel.hidden;
    panel.hidden = !open;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.textContent = open ? "筛选与预算 ▴" : "筛选与预算 ▾";
  });

  const openTl = () => { renderTimeline(); openDrawer("timeline"); };
  const openAi = () => { renderAi(); openDrawer("ai"); };
  const openSync = () => { renderSync(); openDrawer("sync"); };
  $("btn-timeline").addEventListener("click", openTl);
  $("btn-timeline-2").addEventListener("click", openTl);
  $("btn-ai").addEventListener("click", openAi);
  $("btn-ai-2").addEventListener("click", openAi);
  $("btn-sync").addEventListener("click", openSync);
  $("btn-sync-2").addEventListener("click", openSync);

  $("form-save").addEventListener("click", saveForm);

  document.addEventListener("click", (ev) => {
    const t = ev.target;
    if (t.id === "ai-save") {
      const provider = $("ai-provider").value;
      const p = AI_PROVIDERS.find((x) => x.id === provider) || AI_PROVIDERS[0];
      const typed = $("ai-key").value.trim();
      const cur = loadAiConfig();
      const key = typed || (cur.inheritedFrom === "ziyunge" ? cur.apiKey : cur.apiKey);
      if (!key) { toast("请填写 API Key"); return; }
      const r = saveAiConfig({
        provider,
        endpoint: $("ai-endpoint").value.trim() || p.endpoint,
        model: $("ai-model").value || p.defaultModel,
        apiKey: key,
        sessionOnly: $("ai-session").checked
      });
      toast(r.ok ? "配置已保存（仅本机）" : r.error);
      renderAi();
      return;
    }
    if (t.id === "ai-clear") {
      clearAiConfig();
      toast("已清除本应用 Key");
      renderAi();
      return;
    }
    if (t.id === "ai-extract") { aiExtract(); return; }
    if (t.id === "ai-copy") { copyDecisionPack(); return; }
    if (t.id === "ai-stop") { if (aiAbort) aiAbort.abort(); return; }

    if (t.id === "sy-export") {
      const blob = new Blob([exportStateJson(state)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = buildExportFilename();
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
      toast("已导出 " + buildExportFilename());
      return;
    }
    if (t.id === "sy-apply") {
      if (!ui.merge) { toast("请先选择文件"); return; }
      const r = applyMerge(state, ui.merge.raw, { mode: "merge", singletonPolicy: ui.singletonPolicy });
      if (!r.ok) { toast(r.error); return; }
      state = r.state;
      persist();
      ui.merge = null;
      $("sy-preview").innerHTML = "";
      toast("合并完成");
      refresh();
      renderSync();
      return;
    }
    if (t.id === "sy-cancel") { ui.merge = null; $("sy-preview").innerHTML = ""; return; }
    if (t.id === "sy-reset") {
      if (!confirm("确定清空本机全部片区、学校、组合与设置？此操作不可撤销。")) return;
      state = createEmptyState();
      persist(); refresh(); renderSync();
      toast("已清空全部数据");
      return;
    }
  });

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      for (const id of ["form", "timeline", "ai", "sync", "gen"]) closeDrawer(id);
    }
  });
}

function delSchool(id) {
  if (!confirm("确定删除这所学校？相关组合会自动解除关联。")) return;
  state.schools = state.schools.filter((s) => s.id !== id);
  state.combos = state.combos.map((c) => ({
    ...c,
    kindergartenId: c.kindergartenId === id ? null : c.kindergartenId,
    primaryId: c.primaryId === id ? null : c.primaryId,
    middleId: c.middleId === id ? null : c.middleId
  }));
  state.isDemo = false;
  state = sanitizeState(state);
  persist(); refresh();
  toast("已删除");
}

function delZone(id) {
  if (!confirm("确定删除这个片区？绑定它的学校会解除片区关联。")) return;
  state.zones = state.zones.filter((z) => z.id !== id);
  state.schools = state.schools.map((s) => (s.zoneId === id ? { ...s, zoneId: null } : s));
  state.combos = state.combos.map((c) => (c.zoneId === id ? { ...c, zoneId: null } : c));
  state.isDemo = false;
  state = sanitizeState(state);
  persist(); refresh();
  toast("已删除");
}

/* ---------- 启动 ---------- */
load();
bind();
renderProfileBar();
switchView("kindergarten");

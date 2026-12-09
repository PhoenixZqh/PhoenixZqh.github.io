/* 择校安家罗盘 · 评分引擎：可选预算/红线、5 维评分、片区、组合、敏感度（无 DOM 依赖） */

import { PERSPECTIVES, DIM_KEYS, DIMENSIONS } from "../data/templates.js?v=1";

const DIM_LABEL = DIMENSIONS.reduce((acc, d) => (acc[d.key] = d.label, acc), {});

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round1 = (v) => Math.round(v * 10) / 10;
const starTo100 = (s) => (typeof s === "number" && Number.isFinite(s) ? clamp(s, 1, 5) * 20 : null);
const isNum = (v) => typeof v === "number" && Number.isFinite(v);

/* 分段线性插值：pts = [[x0,y0],[x1,y1],...] 按 x 升序 */
function piecewise(x, pts) {
  if (!isNum(x)) return null;
  if (x <= pts[0][0]) return pts[0][1];
  const last = pts[pts.length - 1];
  if (x >= last[0]) return last[1];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) {
      const t = x1 === x0 ? 0 : (x - x0) / (x1 - x0);
      return y0 + t * (y1 - y0);
    }
  }
  return null;
}

/* 权重解析：自定义优先 [S7] */
export function getActiveWeights(perspectives) {
  const p = perspectives || {};
  const activeId = p.activeId || "balanced";
  if (activeId === "custom" && p.customWeights) {
    const w = {};
    for (const k of DIM_KEYS) w[k] = clamp(Number(p.customWeights[k]) || 1, 1, 7);
    return w;
  }
  const found = (Array.isArray(p.list) ? p.list : []).find((it) => it.id === activeId)
    || PERSPECTIVES.find((it) => it.id === activeId)
    || PERSPECTIVES[0];
  const w = {};
  for (const k of DIM_KEYS) w[k] = clamp(Number(found.weights?.[k]) || 1, 1, 7);
  return w;
}

/* 归一化加权：忽略 null 维度 */
function weightedScore(dims, weights) {
  let sum = 0;
  let wsum = 0;
  const used = [];
  for (const k of DIM_KEYS) {
    const v = dims[k];
    if (!isNum(v)) continue;
    const w = isNum(weights[k]) && weights[k] > 0 ? weights[k] : 0;
    if (w <= 0) continue;
    sum += v * w;
    wsum += w;
    used.push(k);
  }
  if (wsum === 0) return { score: null, usedDims: [], renormalized: false };
  return { score: round1(sum / wsum), usedDims: used, renormalized: used.length < DIM_KEYS.length };
}

/* 单校月账：学校月费 + 片区租金中值 */
export function calcMonthlyCost(school, zone) {
  const f = (school && school.fees) || {};
  const items = [f.tuitionMonthly, f.mealMonthly, f.otherMonthly].filter(isNum);
  const schoolMonthly = items.length ? items.reduce((a, b) => a + b, 0) : null;

  const rt = (zone && zone.rent) || {};
  const lo = isNum(rt.minMonthly) ? rt.minMonthly : null;
  const hi = isNum(rt.maxMonthly) ? rt.maxMonthly : null;
  let rentMonthly = null;
  if (lo !== null && hi !== null) rentMonthly = Math.round((lo + hi) / 2);
  else if (lo !== null) rentMonthly = lo;
  else if (hi !== null) rentMonthly = hi;

  const totalMonthly = schoolMonthly === null && rentMonthly === null
    ? null
    : (schoolMonthly ?? 0) + (rentMonthly ?? 0);
  const completeness = schoolMonthly !== null && rentMonthly !== null ? "full"
    : (schoolMonthly !== null || rentMonthly !== null) ? "partial" : "none";
  return { schoolMonthly, rentMonthly, totalMonthly, completeness };
}

/* 组合当前月账：只算幼儿园 + 房租，绝不累加小初 [B4] */
export function calcComboMonthlyCost(combo, state) {
  const zones = (state && state.zones) || [];
  const schools = (state && state.schools) || [];
  const zone = zones.find((z) => z.id === combo.zoneId) || null;
  const kg = schools.find((s) => s.id === combo.kindergartenId && s.stage === "kindergarten") || null;
  const pri = schools.find((s) => s.id === combo.primaryId && s.stage === "primary") || null;
  const mid = schools.find((s) => s.id === combo.middleId && s.stage === "middle") || null;

  const kgCost = calcMonthlyCost(kg, null);
  const priCost = calcMonthlyCost(pri, null);
  const midCost = calcMonthlyCost(mid, null);

  const rt = (zone && zone.rent) || {};
  const lo = isNum(rt.minMonthly) ? rt.minMonthly : null;
  const hi = isNum(rt.maxMonthly) ? rt.maxMonthly : null;
  let rentMonthly = null;
  if (lo !== null && hi !== null) rentMonthly = Math.round((lo + hi) / 2);
  else if (lo !== null) rentMonthly = lo;
  else if (hi !== null) rentMonthly = hi;

  const schoolMonthly = kgCost.schoolMonthly;
  const totalMonthly = schoolMonthly === null && rentMonthly === null
    ? null
    : (schoolMonthly ?? 0) + (rentMonthly ?? 0);

  return {
    schoolMonthly,
    rentMonthly,
    totalMonthly,
    completeness: schoolMonthly !== null && rentMonthly !== null ? "full"
      : (schoolMonthly !== null || rentMonthly !== null) ? "partial" : "none",
    futureRef: { primaryMonthly: priCost.schoolMonthly, middleMonthly: midCost.schoolMonthly }
  };
}

/* 可选预算与防误杀红线 [B5, N1] */
export function evaluateRedlines(school, zone, profile) {
  const p = profile || {};
  const budget = p.budget || {};
  const rl = p.redlines || {};
  const cost = calcMonthlyCost(school, zone);

  const fails = [];
  const skippedRules = [];
  const passedRules = [];

  const budgetOn = budget.enabled === true;

  // 预算三项：各自独立对比，未填归 skipped
  const budgetChecks = [
    { key: "maxTuitionMonthly", label: "月学费上限", value: cost.schoolMonthly, limit: budget.maxTuitionMonthly },
    { key: "maxRentMonthly", label: "月租上限", value: (zone && zone.rent ? (zone.rent.maxMonthly ?? zone.rent.minMonthly) : null) ?? null, limit: budget.maxRentMonthly },
    { key: "maxMonthlyTotal", label: "月总支出上限", value: cost.totalMonthly, limit: budget.maxMonthlyTotal }
  ];
  for (const c of budgetChecks) {
    if (!budgetOn) { skippedRules.push(c.key); continue; }
    if (!isNum(c.limit) || c.limit <= 0) { skippedRules.push(c.key); continue; }
    if (!isNum(c.value)) { skippedRules.push(c.key); continue; }
    if (c.value > c.limit) {
      fails.push({ rule: c.key, label: c.label, value: c.value, limit: c.limit, message: `${c.label} ${Math.round(c.value)} 元超过设定上限 ${Math.round(c.limit)} 元` });
    } else {
      passedRules.push(c.key);
    }
  }

  // 通勤红线
  if (rl.maxCommuteEnabled === true && isNum(rl.maxSingleCommuteMin) && rl.maxSingleCommuteMin > 0) {
    const validCommutes = [zone && zone.commute ? zone.commute.dadMin : null, zone && zone.commute ? zone.commute.momMin : null]
      .filter((v) => isNum(v) && v >= 0);
    if (validCommutes.length === 0) {
      skippedRules.push("maxCommute");
    } else {
      const worst = Math.max(...validCommutes);
      if (worst > rl.maxSingleCommuteMin) {
        fails.push({ rule: "maxCommute", label: "单人通勤上限", value: worst, limit: rl.maxSingleCommuteMin, message: `单程通勤 ${worst} 分钟超过上限 ${rl.maxSingleCommuteMin} 分钟` });
      } else {
        passedRules.push("maxCommute");
      }
    }
  } else {
    skippedRules.push("maxCommute");
  }

  // 租房入学
  if (rl.requireRentEligible === true) {
    const can = zone && zone.rent ? zone.rent.canRentEnroll : null;
    if (can === false) {
      fails.push({ rule: "requireRentEligible", label: "租房可入学", value: false, limit: true, message: "该片区租房家庭不可入学" });
    } else if (can === null || can === undefined) {
      skippedRules.push("requireRentEligible");
    } else {
      passedRules.push("requireRentEligible");
    }
  } else {
    skippedRules.push("requireRentEligible");
  }

  // 幼儿园专属
  const isKg = school && school.stage === "kindergarten";
  const kgRules = [
    { on: rl.requireNursery2yo === true, key: "requireNursery2yo", label: "收 2 岁+托班", field: "hasNursery2yo", want: true, failMsg: "该园不收 2 岁+托班" },
    { on: rl.requireOutdoorYard === true, key: "requireOutdoorYard", label: "独立户外场地", field: "hasOutdoorYard", want: true, failMsg: "该园无独立户外活动场地" },
    { on: rl.rejectNewRenovation === true, key: "rejectNewRenovation", label: "排除新装修", field: "isNewRenovation", want: false, failMsg: "该园近 1 年新装修" }
  ];
  for (const r of kgRules) {
    if (!r.on || !isKg) { skippedRules.push(r.key); continue; }
    const v = school.stageMeta ? school.stageMeta[r.field] : null;
    if (v === null || v === undefined) { skippedRules.push(r.key); continue; }
    if (v !== r.want) {
      fails.push({ rule: r.key, label: r.label, value: v, limit: r.want, message: r.failMsg });
    } else {
      passedRules.push(r.key);
    }
  }

  return {
    eliminated: fails.length > 0,
    fails,
    skippedRules,
    passedRules,
    cost
  };
}

/* 教育维度 */
function educationScore(school) {
  const sc = (school && school.scores) || {};
  const base = [sc.overallScore, sc.teacherScore, sc.facilityScore, sc.safetyScore]
    .map(starTo100).filter((v) => v !== null);
  if (!base.length) return { value: null, audit: "四项星级评分全空，教育维度不参与" };
  const avg = base.reduce((a, b) => a + b, 0) / base.length;

  const ck = (school && school.checklist) || {};
  const ids = Object.keys(ck);
  const done = ids.filter((k) => ck[k] === true).length;
  if (ids.length === 0) {
    return { value: round1(avg), audit: `星级均分 ${round1(avg)}（未设探校清单，按 unvisited 处理）`, unvisited: true };
  }
  const pct = (done / ids.length) * 100;
  const v = 0.75 * avg + 0.25 * pct;
  return { value: round1(v), audit: `星级均分 ${round1(avg)} ×0.75 + 探校完成 ${done}/${ids.length}（${round1(pct)}）×0.25 = ${round1(v)}` };
}

/* 通勤维度 */
function commuteScore(zone) {
  const c = (zone && zone.commute) || {};
  const dad = isNum(c.dadMin) ? c.dadMin : null;
  const mom = isNum(c.momMin) ? c.momMin : null;
  const valid = [dad, mom].filter((v) => v !== null);
  if (!valid.length) return { value: null, audit: "爸妈通勤时间均未填，通勤维度不参与" };

  let effMin;
  let how;
  if (valid.length === 1) {
    effMin = valid[0];
    how = `仅填单程 ${effMin} 分钟`;
  } else {
    effMin = 0.6 * ((dad + mom) / 2) + 0.4 * Math.max(dad, mom);
    how = `0.6×均值 ${round1((dad + mom) / 2)} + 0.4×最远 ${Math.max(dad, mom)} = ${round1(effMin)} 分钟`;
  }
  let base = piecewise(effMin, [[15, 100], [30, 82], [45, 62], [60, 42], [90, 12], [120, 0]]);
  const parts = [`${how} → 基础分 ${round1(base)}`];

  const dropoff = isNum(c.dropoffMin) ? c.dropoffMin : null;
  if (dropoff !== null && dropoff > 15) {
    const penalty = Math.min(15, Math.ceil((dropoff - 15) / 5) * 3);
    base -= penalty;
    parts.push(`接送绕行 ${dropoff} 分钟，扣 ${penalty} 分`);
  }
  const stab = isNum(c.peakStability) ? c.peakStability : null;
  if (stab !== null) {
    const adj = (stab - 3) * 3;
    base += adj;
    parts.push(`高峰稳定性 ${stab} 星，${adj >= 0 ? "+" : ""}${adj} 分`);
  }
  const v = clamp(base, 0, 100);
  parts.push(`合计 ${round1(v)}`);
  return { value: round1(v), audit: parts.join("；") };
}

/* 租房维度 */
function rentScore(zone) {
  const rt = (zone && zone.rent) || {};
  const parts = [
    { v: starTo100(rt.supplyScore), w: 0.35, label: "房源供给" },
    { v: starTo100(rt.communityQuality), w: 0.35, label: "小区品质" },
    { v: starTo100(rt.rentEnrollFriendly), w: 0.30, label: "租房入学友好" }
  ].filter((p) => p.v !== null);
  if (!parts.length) return { value: null, audit: "租房三项评分全空，租房维度不参与" };
  const wsum = parts.reduce((a, b) => a + b.w, 0);
  const v = parts.reduce((a, b) => a + b.v * b.w, 0) / wsum;
  const detail = parts.map((p) => `${p.label} ${round1(p.v)}×${p.w}`).join(" + ");
  return { value: round1(v), audit: `${detail} → ${round1(v)}（有效权重归一 ${round1(wsum)}）` };
}

/* 生活维度 */
function livingScore(zone) {
  const lv = (zone && zone.living) || {};
  const parts = [
    { v: starTo100(lv.marketScore), w: 0.25, label: "买菜购物" },
    { v: starTo100(lv.medicalScore), w: 0.30, label: "医疗" },
    { v: starTo100(lv.parkScore), w: 0.25, label: "公园遛娃" },
    { v: starTo100(lv.transitScore), w: 0.20, label: "公共交通" }
  ].filter((p) => p.v !== null);
  if (!parts.length) return { value: null, audit: "生活四项评分全空，生活维度不参与" };
  const wsum = parts.reduce((a, b) => a + b.w, 0);
  const v = parts.reduce((a, b) => a + b.v * b.w, 0) / wsum;
  const detail = parts.map((p) => `${p.label} ${round1(p.v)}×${p.w}`).join(" + ");
  return { value: round1(v), audit: `${detail} → ${round1(v)}（有效权重归一 ${round1(wsum)}）` };
}

/* 成本维度：兼容可选预算与相对性价比 */
function costScore(totalMonthly, profile, peerTotals) {
  if (!isNum(totalMonthly)) return { value: null, audit: "月总账缺失，成本维度不参与（权重自动重分配）" };
  const budget = (profile && profile.budget) || {};
  if (budget.enabled === true && isNum(budget.maxMonthlyTotal) && budget.maxMonthlyTotal > 0) {
    const ratio = totalMonthly / budget.maxMonthlyTotal;
    const v = piecewise(ratio, [[0.5, 100], [0.75, 85], [1.0, 60], [1.25, 30], [1.5, 5]]);
    return { value: round1(clamp(v, 0, 100)), audit: `月账 ${Math.round(totalMonthly)} 元 / 预算上限 ${Math.round(budget.maxMonthlyTotal)} 元 = ${round1(ratio)} → 预算映射 ${round1(clamp(v, 0, 100))}` };
  }
  const pool = (peerTotals || []).filter(isNum);
  if (pool.length < 2) return { value: null, audit: "有效价格候选不足 2 条，成本维度不参与（权重自动重分配）" };
  const minCost = Math.min(...pool);
  const maxCost = Math.max(...pool);
  if (!(maxCost > minCost)) return { value: null, audit: "候选价格全部相同，成本维度不参与" };
  const v = Math.round(95 - ((totalMonthly - minCost) / (maxCost - minCost)) * 65);
  return { value: round1(clamp(v, 0, 100)), audit: `相对性价比：最低 ${Math.round(minCost)} / 最高 ${Math.round(maxCost)} 元，本项 ${Math.round(totalMonthly)} 元 → ${round1(clamp(v, 0, 100))}` };
}

/* 单校评分 */
export function scoreSchool(school, zone, profile, weights, peerTotals) {
  const w = weights || getActiveWeights(profile && profile.perspectives);
  const cost = calcMonthlyCost(school, zone);
  const ed = educationScore(school);
  const cm = commuteScore(zone);
  const rt = rentScore(zone);
  const lv = livingScore(zone);
  const cs = costScore(cost.totalMonthly, profile, peerTotals);

  const dims = { education: ed.value, commute: cm.value, rent: rt.value, living: lv.value, cost: cs.value };
  const { score, usedDims, renormalized } = weightedScore(dims, w);
  const redlines = evaluateRedlines(school, zone, profile);

  const auditTrail = [
    { dim: "education", label: DIM_LABEL.education, score: ed.value, weight: w.education, detail: ed.audit },
    { dim: "commute", label: DIM_LABEL.commute, score: cm.value, weight: w.commute, detail: cm.audit },
    { dim: "rent", label: DIM_LABEL.rent, score: rt.value, weight: w.rent, detail: rt.audit },
    { dim: "living", label: DIM_LABEL.living, score: lv.value, weight: w.living, detail: lv.audit },
    { dim: "cost", label: DIM_LABEL.cost, score: cs.value, weight: w.cost, detail: cs.audit }
  ];

  return {
    dims,
    total: score,
    usedDims,
    renormalized,
    unvisited: ed.unvisited === true,
    cost,
    redlines,
    eliminated: redlines.eliminated,
    auditTrail
  };
}

/* 片区安家评分 [S6] */
export function scoreZone(zone, schools, profile, weights) {
  const w = weights || getActiveWeights(profile && profile.perspectives);
  const cm = commuteScore(zone);
  const rt = rentScore(zone);
  const lv = livingScore(zone);

  const zoneWeights = { commute: w.commute, rent: w.rent, living: w.living };
  const zoneDims = { commute: cm.value, rent: rt.value, living: lv.value };
  const zoneBase = weightedScore(zoneDims, zoneWeights);

  const linked = (schools || []).filter((s) => s.zoneId === zone.id && !(evaluateRedlines(s, zone, profile).eliminated));
  const edValues = linked.map((s) => educationScore(s).value).filter((v) => v !== null);
  const linkedSchoolAvg = edValues.length ? round1(edValues.reduce((a, b) => a + b, 0) / edValues.length) : null;

  const kCount = linked.filter((s) => s.stage === "kindergarten").length;
  const pCount = linked.filter((s) => s.stage === "primary").length;
  const mCount = linked.filter((s) => s.stage === "middle").length;
  const continuityCount = [kCount, pCount, mCount].filter((n) => n > 0).length;

  let zoneScore = null;
  if (zoneBase.score !== null && linkedSchoolAvg !== null) zoneScore = round1(0.70 * zoneBase.score + 0.30 * linkedSchoolAvg);
  else if (zoneBase.score !== null) zoneScore = zoneBase.score;
  else if (linkedSchoolAvg !== null) zoneScore = linkedSchoolAvg;

  const segNames = [];
  if (kCount) segNames.push("幼");
  if (pCount) segNames.push("小");
  if (mCount) segNames.push("初");

  return {
    zoneScore,
    zoneBaseScore: zoneBase.score,
    linkedSchoolAvg,
    kCount,
    pCount,
    mCount,
    continuityCount,
    continuityLabel: continuityCount === 0 ? "暂无挂载学校" : `${segNames.join("/")} ${continuityCount}段${continuityCount === 3 ? "齐备" : "可延伸"}`,
    dims: zoneDims,
    auditTrail: [
      { dim: "commute", label: DIM_LABEL.commute, score: cm.value, weight: zoneWeights.commute, detail: cm.audit },
      { dim: "rent", label: DIM_LABEL.rent, score: rt.value, weight: zoneWeights.rent, detail: rt.audit },
      { dim: "living", label: DIM_LABEL.living, score: lv.value, weight: zoneWeights.living, detail: lv.audit }
    ],
    linkedCount: linked.length
  };
}

/* 安家组合评分 [B4] */
export function scoreCombo(combo, state, weights, peerStats) {
  const w = weights || getActiveWeights(state && state.perspectives);
  const zones = (state && state.zones) || [];
  const schools = (state && state.schools) || [];
  const zone = zones.find((z) => z.id === combo.zoneId) || null;

  const cm = commuteScore(zone);
  const rt = rentScore(zone);
  const lv = livingScore(zone);
  const cost = calcComboMonthlyCost(combo, state);

  const peerTotals = peerStats && Array.isArray(peerStats.totals)
    ? peerStats.totals
    : ((state && state.combos) || []).map((c) => calcComboMonthlyCost(c, state).totalMonthly);
  const cs = costScore(cost.totalMonthly, state && state.profile, peerTotals);

  const kg = schools.find((s) => s.id === combo.kindergartenId && s.stage === "kindergarten") || null;
  const pri = schools.find((s) => s.id === combo.primaryId && s.stage === "primary") || null;
  const mid = schools.find((s) => s.id === combo.middleId && s.stage === "middle") || null;

  const edParts = [
    { v: kg ? educationScore(kg).value : null, w: 0.55, label: "幼儿园" },
    { v: pri ? educationScore(pri).value : null, w: 0.25, label: "小学" },
    { v: mid ? educationScore(mid).value : null, w: 0.20, label: "初中" }
  ].filter((p) => p.v !== null);
  let edValue = null;
  let edAudit = "未关联任何学段学校，教育维度不参与";
  if (edParts.length) {
    const wsum = edParts.reduce((a, b) => a + b.w, 0);
    edValue = round1(edParts.reduce((a, b) => a + b.v * b.w, 0) / wsum);
    edAudit = edParts.map((p) => `${p.label} ${p.v}×${p.w}`).join(" + ") + ` → ${edValue}（有效权重归一 ${round1(wsum)}）`;
  }

  const dims = { education: edValue, commute: cm.value, rent: rt.value, living: lv.value, cost: cs.value };
  const { score, usedDims, renormalized } = weightedScore(dims, w);

  const segCount = [kg, pri, mid].filter(Boolean).length;
  const continuityScore = segCount === 3 ? 100 : segCount === 2 ? 70 : segCount === 1 ? 40 : 0;

  return {
    dims,
    total: score,
    usedDims,
    renormalized,
    cost,
    segCount,
    continuityScore,
    continuityLabel: `覆盖 ${segCount}/3 学段`,
    linked: { zone, kg, pri, mid },
    auditTrail: [
      { dim: "education", label: DIM_LABEL.education, score: edValue, weight: w.education, detail: edAudit },
      { dim: "commute", label: DIM_LABEL.commute, score: cm.value, weight: w.commute, detail: cm.audit },
      { dim: "rent", label: DIM_LABEL.rent, score: rt.value, weight: w.rent, detail: rt.audit },
      { dim: "living", label: DIM_LABEL.living, score: lv.value, weight: w.living, detail: lv.audit },
      { dim: "cost", label: DIM_LABEL.cost, score: cs.value, weight: w.cost, detail: cs.audit }
    ]
  };
}

/* 敏感度翻盘分析 */
export function computeSensitivity(rankedList, profile, weights) {
  const list = (rankedList || []).filter((it) => it && isNum(it.total) && !it.eliminated);
  if (list.length < 2) return { flips: [], note: "通过红线的候选少于 2 个，无法做翻盘分析" };

  const baseWeights = weights || getActiveWeights(profile && profile.perspectives);
  const baseTop = list[0];
  const flips = [];

  for (const dim of DIM_KEYS) {
    const sim = { ...baseWeights, [dim]: Math.min(7, (baseWeights[dim] || 3) + 2) };
    const rescored = list.map((it) => {
      const { score } = weightedScore(it.dims || {}, sim);
      return { item: it, score };
    }).filter((r) => r.score !== null).sort((a, b) => b.score - a.score);
    if (!rescored.length) continue;
    if (rescored[0].item !== baseTop) {
      flips.push({
        dim,
        label: DIM_LABEL[dim],
        newTop: rescored[0].item,
        newTopScore: rescored[0].score,
        baseTopScore: baseTop.total,
        message: `若更看重「${DIM_LABEL[dim]}」，${rescored[0].item.name || "第 2 名"}（${rescored[0].score} 分）会反超当前第 1 名 ${baseTop.name || ""}（${baseTop.total} 分）`
      });
    }
  }
  return {
    flips,
    note: flips.length ? `共 ${flips.length} 个维度可能导致排名反转` : "当前排序在各维度加权下均稳固，无明显翻盘风险"
  };
}

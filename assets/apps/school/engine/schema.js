/* 冉冉升学记 · Schema 工厂、清洗校验、孤立引用修复、导出脱敏（无 DOM 依赖，可 Node 单测） */

export const SCHEMA_VERSION = 1;

const DIM_KEYS = ["education", "commute", "rent", "living", "cost"];

export class SchemaVersionError extends Error {
  constructor(v) {
    super(`该备份文件来自更新版本（v${v}），当前仅支持 v${SCHEMA_VERSION}`);
    this.name = "SchemaVersionError";
    this.version = v;
  }
}

export const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const numOrNull = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};
const nonNegOrNull = (v) => {
  const n = numOrNull(v);
  return n === null ? null : Math.max(0, n);
};
const str = (v, fallback = "") => (typeof v === "string" ? v : v === null || v === undefined ? fallback : String(v));
const triOrNull = (v) => (v === true ? true : v === false ? false : null);
const clampStar = (v) => {
  const n = numOrNull(v);
  return n === null ? null : Math.min(5, Math.max(1, Math.round(n)));
};
const boolOr = (v, fallback) => (typeof v === "boolean" ? v : fallback);

export function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    isDemo: false,
    profile: {
      childName: "冉冉",
      birthYm: "",
      city: "",
      targetArea: "",
      extraPrefs: "",
      dadWorkplace: "",
      momWorkplace: "",
      budget: { enabled: false, maxMonthlyTotal: null, maxRentMonthly: null, maxTuitionMonthly: null },
      redlines: {
        maxCommuteEnabled: false,
        maxSingleCommuteMin: 45,
        requireNursery2yo: false,
        requireRentEligible: false,
        requireOutdoorYard: false,
        rejectNewRenovation: false
      }
    },
    perspectives: {
      activeId: "balanced",
      customWeights: { education: 5, commute: 4, rent: 4, living: 4, cost: 3 }
    },
    zones: [],
    schools: [],
    combos: [],
    timeline: { completedIds: [], customNotes: {} }
  };
}

function sanitizeChecklist(raw, stage) {
  const src = isObj(raw) ? raw : {};
  const out = {};
  for (const k of Object.keys(src)) {
    if (/^[a-z]_[a-z0-9_]+$/i.test(k)) out[k] = src[k] === true;
  }
  return out;
}

export function sanitizeZone(raw) {
  const r = isObj(raw) ? raw : {};
  const c = isObj(r.commute) ? r.commute : {};
  const rt = isObj(r.rent) ? r.rent : {};
  const lv = isObj(r.living) ? r.living : {};
  const poi = isObj(r.poi) ? r.poi : {};
  return {
    id: str(r.id) || uid("z"),
    name: str(r.name).trim() || "未命名片区",
    note: str(r.note),
    commute: {
      dadMin: nonNegOrNull(c.dadMin),
      momMin: nonNegOrNull(c.momMin),
      dropoffMin: nonNegOrNull(c.dropoffMin),
      peakStability: clampStar(c.peakStability)
    },
    rent: {
      minMonthly: nonNegOrNull(rt.minMonthly),
      maxMonthly: nonNegOrNull(rt.maxMonthly),
      canRentEnroll: triOrNull(rt.canRentEnroll),
      supplyScore: clampStar(rt.supplyScore),
      communityQuality: clampStar(rt.communityQuality),
      rentEnrollFriendly: clampStar(rt.rentEnrollFriendly)
    },
    living: {
      marketScore: clampStar(lv.marketScore),
      medicalScore: clampStar(lv.medicalScore),
      parkScore: clampStar(lv.parkScore),
      transitScore: clampStar(lv.transitScore)
    },
    poi: { lat: numOrNull(poi.lat), lng: numOrNull(poi.lng) },
    checklist: sanitizeChecklist(r.checklist, "zone"),
    aiGenerated: boolOr(r.aiGenerated, false),
    updatedAt: numOrNull(r.updatedAt) ?? Date.now()
  };
}

export function sanitizeSchool(raw) {
  const r = isObj(raw) ? raw : {};
  const stage = ["kindergarten", "primary", "middle"].includes(r.stage) ? r.stage : "kindergarten";
  const fees = isObj(r.fees) ? r.fees : {};
  const sc = isObj(r.scores) ? r.scores : {};
  const sm = isObj(r.stageMeta) ? r.stageMeta : {};
  const poi = isObj(r.poi) ? r.poi : {};

  const meta = {};
  const textKeys = {
    kindergarten: ["enrollMonth", "ratioText", "separationPolicy"],
    primary: ["enrollRule", "hukouYears", "rentPolicy", "aftercareText", "feedMiddleName"],
    middle: ["enrollRule", "highSchoolRate", "eveningStudy", "boarding"]
  }[stage];
  const triKeys = {
    kindergarten: ["hasNursery2yo", "hasOutdoorYard", "isNewRenovation", "hasCctv"],
    primary: [],
    middle: []
  }[stage];
  for (const k of textKeys) meta[k] = str(sm[k]);
  for (const k of triKeys) meta[k] = triOrNull(sm[k]);

  return {
    id: str(r.id) || uid("s"),
    stage,
    name: str(r.name).trim() || "未命名学校",
    zoneId: r.zoneId === null || r.zoneId === undefined || r.zoneId === "" ? null : str(r.zoneId),
    note: str(r.note),
    fees: {
      tuitionMonthly: nonNegOrNull(fees.tuitionMonthly),
      mealMonthly: nonNegOrNull(fees.mealMonthly),
      otherMonthly: nonNegOrNull(fees.otherMonthly)
    },
    scores: {
      overallScore: clampStar(sc.overallScore),
      teacherScore: clampStar(sc.teacherScore),
      facilityScore: clampStar(sc.facilityScore),
      safetyScore: clampStar(sc.safetyScore)
    },
    stageMeta: meta,
    poi: { lat: numOrNull(poi.lat), lng: numOrNull(poi.lng) },
    checklist: sanitizeChecklist(r.checklist, stage),
    aiGenerated: boolOr(r.aiGenerated, false),
    updatedAt: numOrNull(r.updatedAt) ?? Date.now()
  };
}

export function sanitizeCombo(raw) {
  const r = isObj(raw) ? raw : {};
  const ref = (v) => (v === null || v === undefined || v === "" ? null : str(v));
  return {
    id: str(r.id) || uid("c"),
    name: str(r.name).trim() || "未命名组合",
    zoneId: ref(r.zoneId),
    kindergartenId: ref(r.kindergartenId),
    primaryId: ref(r.primaryId),
    middleId: ref(r.middleId),
    note: str(r.note),
    updatedAt: numOrNull(r.updatedAt) ?? Date.now()
  };
}

function sanitizePerspectives(raw) {
  const r = isObj(raw) ? raw : {};
  const clampW = (v) => {
    const n = numOrNull(v);
    return n === null ? 3 : Math.min(7, Math.max(1, Math.round(n)));
  };
  const weightsOf = (w) => {
    const src = isObj(w) ? w : {};
    const out = {};
    for (const k of DIM_KEYS) out[k] = clampW(src[k]);
    return out;
  };
  const activeId = ["balanced", "dad", "mom", "elder", "custom"].includes(r.activeId) ? r.activeId : "balanced";
  return {
    activeId,
    customWeights: weightsOf(r.customWeights),
    list: Array.isArray(r.list)
      ? r.list
          .filter((it) => isObj(it) && str(it.id) && str(it.name))
          .map((it) => ({ id: str(it.id), name: str(it.name), weights: weightsOf(it.weights) }))
      : []
  };
}

function sanitizeProfile(raw) {
  const r = isObj(raw) ? raw : {};
  const b = isObj(r.budget) ? r.budget : {};
  const rl = isObj(r.redlines) ? r.redlines : {};
  const maxSingle = numOrNull(rl.maxSingleCommuteMin);
  return {
    childName: str(r.childName, "冉冉").trim() || "冉冉",
    birthYm: /^\d{4}-\d{2}$/.test(str(r.birthYm)) ? str(r.birthYm) : "",
    city: str(r.city).trim(),
    targetArea: str(r.targetArea).trim(),
    extraPrefs: str(r.extraPrefs).trim(),
    dadWorkplace: str(r.dadWorkplace).trim(),
    momWorkplace: str(r.momWorkplace).trim(),
    budget: {
      enabled: boolOr(b.enabled, false),
      maxMonthlyTotal: nonNegOrNull(b.maxMonthlyTotal),
      maxRentMonthly: nonNegOrNull(b.maxRentMonthly),
      maxTuitionMonthly: nonNegOrNull(b.maxTuitionMonthly)
    },
    redlines: {
      maxCommuteEnabled: boolOr(rl.maxCommuteEnabled, false),
      maxSingleCommuteMin: maxSingle === null ? 45 : Math.max(0, maxSingle),
      requireNursery2yo: boolOr(rl.requireNursery2yo, false),
      requireRentEligible: boolOr(rl.requireRentEligible, false),
      requireOutdoorYard: boolOr(rl.requireOutdoorYard, false),
      rejectNewRenovation: boolOr(rl.rejectNewRenovation, false)
    }
  };
}

function sanitizeTimeline(raw) {
  const r = isObj(raw) ? raw : {};
  const ids = Array.isArray(r.completedIds) ? r.completedIds.filter((v) => typeof v === "string" && v) : [];
  const notes = {};
  if (isObj(r.customNotes)) {
    for (const k of Object.keys(r.customNotes)) notes[str(k)] = str(r.customNotes[k]);
  }
  return { completedIds: Array.from(new Set(ids)), customNotes: notes };
}

/* 旧版纯示例数据识别：isDemo 且所有 ID 均为 demo 前缀（或集合为空） */
export function isPureLegacyDemoState(raw) {
  if (!isObj(raw) || raw.isDemo !== true) return false;
  const ids = [];
  for (const key of ["zones", "schools", "combos"]) {
    const arr = Array.isArray(raw[key]) ? raw[key] : [];
    for (const it of arr) ids.push(str(isObj(it) ? it.id : ""));
  }
  return ids.every((id) => id === "" || /^(z|s|c)_demo_/.test(id));
}

/* 全量清洗 + 孤立引用修复 [S4] */
export function sanitizeState(raw) {
  if (raw && typeof raw.schemaVersion === "number" && raw.schemaVersion > SCHEMA_VERSION) {
    throw new SchemaVersionError(raw.schemaVersion);
  }
  const r = isObj(raw) ? raw : {};
  const state = {
    schemaVersion: SCHEMA_VERSION,
    isDemo: boolOr(r.isDemo, false),
    profile: sanitizeProfile(r.profile),
    perspectives: sanitizePerspectives(r.perspectives),
    zones: (Array.isArray(r.zones) ? r.zones : []).map(sanitizeZone),
    schools: (Array.isArray(r.schools) ? r.schools : []).map(sanitizeSchool),
    combos: (Array.isArray(r.combos) ? r.combos : []).map(sanitizeCombo),
    timeline: sanitizeTimeline(r.timeline)
  };

  // 去重 ID（保留首个）
  const dedupe = (arr) => {
    const seen = new Set();
    return arr.filter((it) => (seen.has(it.id) ? false : (seen.add(it.id), true)));
  };
  state.zones = dedupe(state.zones);
  state.schools = dedupe(state.schools);
  state.combos = dedupe(state.combos);

  const zoneIds = new Set(state.zones.map((z) => z.id));
  const schoolById = new Map(state.schools.map((s) => [s.id, s]));

  for (const s of state.schools) {
    if (s.zoneId !== null && !zoneIds.has(s.zoneId)) s.zoneId = null;
  }
  for (const c of state.combos) {
    if (c.zoneId !== null && !zoneIds.has(c.zoneId)) c.zoneId = null;
    const fit = (id, stage) => {
      if (id === null) return null;
      const s = schoolById.get(id);
      return s && s.stage === stage ? id : null;
    };
    c.kindergartenId = fit(c.kindergartenId, "kindergarten");
    c.primaryId = fit(c.primaryId, "primary");
    c.middleId = fit(c.middleId, "middle");
  }
  return state;
}

/* 导出强制剥离任何 AI 配置与内部字段 [S1, S2] */
export function stripSecretsForExport(state) {
  const s = sanitizeState(state);
  const out = {
    schemaVersion: SCHEMA_VERSION,
    isDemo: s.isDemo,
    profile: s.profile,
    perspectives: s.perspectives,
    zones: s.zones,
    schools: s.schools,
    combos: s.combos,
    timeline: s.timeline
  };
  const json = JSON.stringify(out, (k, v) => {
    if (/apikey|api_key|token|secret|password|endpoint|sessionOnly/i.test(k)) return undefined;
    return v;
  });
  return JSON.parse(json);
}

/* 入学年份推算：9 月 1 日为界 [S10] */
export function calcEnrollmentYears(birthYm) {
  const m = /^(\d{4})-(\d{2})$/.exec(str(birthYm));
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  if (!(year >= 1990 && year <= 2100) || !(month >= 1 && month <= 12)) return null;
  const batchBase = month <= 8 ? year : year + 1;
  return {
    batchBase,
    nursery2: batchBase + 2,
    small3: batchBase + 3,
    primary6: batchBase + 6,
    middle12: batchBase + 12,
    note: "按 9 月 1 日界推算，各地政策不同仅供参考"
  };
}

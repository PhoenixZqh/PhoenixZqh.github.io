/* 冉冉升学记 · 持久化：可注入 storageAdapter、JSON 导出、增量合并预览与执行（无 DOM 依赖） */

import { SCHEMA_VERSION, sanitizeState, stripSecretsForExport, SchemaVersionError, createEmptyState, isPureLegacyDemoState } from "./schema.js?v=3";

export const STORAGE_KEY = "school_compass_state_v1";

/* 默认适配器：浏览器 localStorage；Node 下由测试注入内存实现 [S5] */
function defaultAdapter() {
  try {
    if (typeof localStorage !== "undefined" && localStorage) {
      return {
        getItem: (k) => localStorage.getItem(k),
        setItem: (k, v) => localStorage.setItem(k, v),
        removeItem: (k) => localStorage.removeItem(k)
      };
    }
  } catch { /* ignore */ }
  const mem = new Map();
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k)
  };
}

export function createMemoryAdapter(seed) {
  const mem = new Map(Object.entries(seed || {}));
  return {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
    _dump: () => Object.fromEntries(mem)
  };
}

export function loadState(adapter) {
  const a = adapter || defaultAdapter();
  try {
    const raw = a.getItem(STORAGE_KEY);
    if (!raw) return { ok: true, state: null, reason: "empty" };
    const parsed = JSON.parse(raw);
    if (isPureLegacyDemoState(parsed)) {
      return { ok: true, state: createEmptyState(), reason: "legacy-demo-cleared" };
    }
    return { ok: true, state: sanitizeState(parsed), reason: "loaded" };
  } catch (e) {
    if (e instanceof SchemaVersionError) {
      return { ok: false, state: null, error: e.message, reason: "version" };
    }
    return { ok: false, state: null, error: "本机保存的数据已损坏，已为你从空白状态重新开始", reason: "corrupt" };
  }
}

export function saveState(state, adapter) {
  const a = adapter || defaultAdapter();
  try {
    const clean = sanitizeState(state);
    a.setItem(STORAGE_KEY, JSON.stringify(clean));
    return { ok: true, state: clean };
  } catch (e) {
    return { ok: false, error: e instanceof SchemaVersionError ? e.message : "保存失败，请检查浏览器是否禁用了本地存储" };
  }
}

export function exportStateJson(state) {
  return JSON.stringify(stripSecretsForExport(state), null, 2);
}

export function buildExportFilename(date) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `school-compass-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}.json`;
}

const byId = (arr) => new Map((arr || []).map((it) => [it.id, it]));

function diffCollection(localArr, importedArr) {
  const lm = byId(localArr);
  const im = byId(importedArr);
  let added = 0;
  let updated = 0;
  for (const id of im.keys()) {
    if (lm.has(id)) updated += 1;
    else added += 1;
  }
  return { added, updated, localOnly: [...lm.keys()].filter((id) => !im.has(id)).length };
}

const PROFILE_LABELS = {
  "budget.enabled": "预算红线总开关",
  "budget.maxMonthlyTotal": "月总支出上限",
  "budget.maxRentMonthly": "月租上限",
  "budget.maxTuitionMonthly": "月学费上限",
  "redlines.maxCommuteEnabled": "通勤红线开关",
  "redlines.maxSingleCommuteMin": "单人通勤上限",
  "redlines.requireNursery2yo": "要求收 2 岁托班",
  "redlines.requireRentEligible": "要求租房可入学",
  "redlines.requireOutdoorYard": "要求独立户外场地",
  "redlines.rejectNewRenovation": "排除新装修",
  childName: "宝宝昵称",
  birthYm: "出生年月",
  city: "城市",
  targetArea: "目标区域/板块",
  extraPrefs: "补充偏好",
  dadWorkplace: "爸爸上班地",
  momWorkplace: "妈妈上班地"
};

function flatProfile(p) {
  const out = {};
  for (const k of Object.keys(PROFILE_LABELS)) {
    const [a, b] = k.split(".");
    out[k] = b ? p?.[a]?.[b] ?? null : p?.[a] ?? null;
  }
  return out;
}

export function previewMerge(localState, importedRaw) {
  let imported;
  try {
    imported = sanitizeState(importedRaw);
  } catch (e) {
    return { ok: false, error: e instanceof SchemaVersionError ? e.message : "导入文件格式不正确，请确认是本应用导出的 JSON" };
  }
  const local = sanitizeState(localState);

  const localFlat = flatProfile(local.profile);
  const impFlat = flatProfile(imported.profile);
  const profileDiff = [];
  for (const k of Object.keys(PROFILE_LABELS)) {
    if (String(localFlat[k]) !== String(impFlat[k])) {
      profileDiff.push({ key: k, label: PROFILE_LABELS[k], local: localFlat[k], imported: impFlat[k], budget: k.startsWith("budget.") || k.startsWith("redlines.") });
    }
  }

  const localDone = new Set(local.timeline.completedIds);
  const timelineNewDone = imported.timeline.completedIds.filter((id) => !localDone.has(id));

  return {
    ok: true,
    imported,
    counts: {
      zones: diffCollection(local.zones, imported.zones),
      schools: diffCollection(local.schools, imported.schools),
      combos: diffCollection(local.combos, imported.combos)
    },
    profileDiff,
    budgetChanged: profileDiff.some((d) => d.budget),
    perspectivesChanged: JSON.stringify(local.perspectives) !== JSON.stringify(imported.perspectives),
    timelineNewDoneCount: timelineNewDone.length,
    timelineNewDone
  };
}

function mergeChecklist(localCk, impCk) {
  const out = { ...(localCk || {}) };
  for (const k of Object.keys(impCk || {})) {
    out[k] = Boolean(out[k]) || Boolean(impCk[k]);
  }
  return out;
}

function mergeCollection(localArr, importedArr) {
  const lm = byId(localArr);
  const out = [];
  for (const [id, imp] of byId(importedArr)) {
    const loc = lm.get(id);
    if (!loc) {
      out.push(imp);
      continue;
    }
    const newer = (imp.updatedAt || 0) > (loc.updatedAt || 0) ? imp : loc;
    const older = newer === imp ? loc : imp;
    const merged = { ...older, ...newer };
    merged.checklist = mergeChecklist(loc.checklist, imp.checklist);
    merged.updatedAt = Math.max(loc.updatedAt || 0, imp.updatedAt || 0);
    out.push(merged);
  }
  for (const [id, loc] of lm) if (!byId(importedArr).has(id)) out.push(loc);
  return out;
}

export function applyMerge(localState, importedRaw, options) {
  const opts = options || {};
  const mode = opts.mode === "overwrite" ? "overwrite" : "merge";
  const singletonPolicy = opts.singletonPolicy === "useImported" ? "useImported" : "keepLocal";

  let imported;
  try {
    imported = sanitizeState(importedRaw);
  } catch (e) {
    return { ok: false, error: e instanceof SchemaVersionError ? e.message : "导入文件格式不正确" };
  }
  const local = sanitizeState(localState);

  if (mode === "overwrite") {
    const merged = {
      ...imported,
      timeline: {
        completedIds: Array.from(new Set([...local.timeline.completedIds, ...imported.timeline.completedIds])),
        customNotes: singletonPolicy === "useImported" ? imported.timeline.customNotes : local.timeline.customNotes
      }
    };
    return { ok: true, state: sanitizeState(merged), mode };
  }

  const pick = singletonPolicy === "useImported";
  const notes = { ...local.timeline.customNotes };
  for (const k of Object.keys(imported.timeline.customNotes)) {
    if (!(k in notes)) notes[k] = imported.timeline.customNotes[k];
    else if (pick) notes[k] = imported.timeline.customNotes[k];
  }

  const merged = {
    schemaVersion: SCHEMA_VERSION,
    isDemo: false,
    profile: pick ? imported.profile : local.profile,
    perspectives: pick ? imported.perspectives : local.perspectives,
    zones: mergeCollection(local.zones, imported.zones),
    schools: mergeCollection(local.schools, imported.schools),
    combos: mergeCollection(local.combos, imported.combos),
    timeline: {
      completedIds: Array.from(new Set([...local.timeline.completedIds, ...imported.timeline.completedIds])),
      customNotes: notes
    }
  };
  return { ok: true, state: sanitizeState(merged), mode };
}

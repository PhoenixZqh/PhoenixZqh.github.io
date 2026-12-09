import { sanitizeState, defaultState, stripSecretsForExport } from "./schema.js?v=2";

export const STORAGE_KEY = "xuanjitang_state_v1";

export function createMemoryAdapter(seed) {
  const map = new Map();
  if (seed && typeof seed === "object") for (const [k, v] of Object.entries(seed)) map.set(k, String(v));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
  };
}

function resolveAdapter(adapter) {
  if (adapter) return adapter;
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch {}
  return null;
}

export function loadState(adapter) {
  const a = resolveAdapter(adapter);
  const fallback = { state: defaultState(), degraded: false, reason: "" };
  if (!a) return { ...fallback, degraded: true, reason: "storage-unavailable" };
  let raw;
  try {
    raw = a.getItem(STORAGE_KEY);
  } catch {
    return { ...fallback, degraded: true, reason: "storage-read-failed" };
  }
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return { state: sanitizeState(parsed), degraded: false, reason: "" };
  } catch {
    return { ...fallback, degraded: true, reason: "json-corrupt" };
  }
}

export function saveState(state, adapter) {
  const a = resolveAdapter(adapter);
  const clean = sanitizeState(state);
  if (!a) return { ok: false, reason: "storage-unavailable" };
  try {
    a.setItem(STORAGE_KEY, JSON.stringify(clean));
    return { ok: true };
  } catch {
    return { ok: false, reason: "storage-write-failed" };
  }
}

export function exportStateJson(state) {
  return JSON.stringify(stripSecretsForExport(state), null, 2);
}

export function importStateJson(raw) {
  let parsed;
  try {
    parsed = JSON.parse(String(raw));
  } catch {
    throw new Error("INVALID_JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("INVALID_SHAPE");
  return sanitizeState(parsed);
}

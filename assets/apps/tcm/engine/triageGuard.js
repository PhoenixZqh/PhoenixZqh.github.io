import { SYNDROME_DATA } from "../data/syndromes.js?v=4";

const RED_FLAGS = SYNDROME_DATA.redFlags;

const TRAD_TO_SIMP = {
  胸悶: "胸闷",
  壓: "压",
  絞: "绞",
  痛: "痛",
  嘔: "呕",
  血: "血",
  暈: "晕",
  厥: "厥",
  癱: "瘫",
  癱: "瘫",
  呼: "呼",
  吸: "吸",
  困: "困",
  難: "难",
  窒: "窒",
  息: "息",
  黑: "黑",
  便: "便",
  腹: "腹",
  痛: "痛",
  意: "意",
  識: "识",
  昏: "昏",
  迷: "迷",
};

export function normalizeText(text) {
  let s = String(text || "");
  for (const [k, v] of Object.entries(TRAD_TO_SIMP)) s = s.split(k).join(v);
  return s.toLowerCase().replace(/\s+/g, "");
}

function collectText(input) {
  const parts = [];
  if (input && typeof input.freeText === "string") parts.push(input.freeText);
  if (input && Array.isArray(input.history)) {
    for (const m of input.history) {
      if (m && typeof m.content === "string") parts.push(m.content);
      else if (typeof m === "string") parts.push(m);
    }
  }
  return normalizeText(parts.join(" "));
}

export function checkRedFlags(input = {}) {
  const triggers = [];
  const redFlagIds = Array.isArray(input.redFlagIds) ? input.redFlagIds : [];
  const text = collectText(input);
  for (const flag of RED_FLAGS) {
    if (redFlagIds.includes(flag.id)) {
      triggers.push(flag.label);
      continue;
    }
    const hit = flag.keywords.some((kw) => text.includes(normalizeText(kw)));
    if (hit) triggers.push(flag.label);
  }
  const profileFlags = input.profileFlags || {};
  const safetyTags = [];
  if (profileFlags.pregnant) safetyTags.push("孕期");
  if (profileFlags.child) safetyTags.push("儿童");
  if (profileFlags.chronic) safetyTags.push("慢病服药中");
  const blocked = triggers.length > 0;
  return {
    blocked,
    triggers,
    safetyTags,
    advice: blocked
      ? "检测到急症危险信号，请立即拨打 120 或前往最近医院急诊，本站不提供任何居家调理或 AI 辨证建议。"
      : "未检测到急症红旗信号。如有持续加重或不适，请及时线下就医。",
  };
}

export function filterUnsafeItems(items = [], profileFlags = {}) {
  const safe = [];
  const excluded = [];
  const needPregnant = !!profileFlags.pregnant;
  const needChild = !!profileFlags.child;
  for (const item of items) {
    if (!item || typeof item !== "object") {
      excluded.push({ item, reason: "条目数据异常，已隐藏" });
      continue;
    }
    if (needPregnant && item.pregnantSafe !== true) {
      excluded.push({ item, reason: "孕期慎用/禁用，已剔除" });
      continue;
    }
    if (needChild && item.childSafe !== true) {
      excluded.push({ item, reason: "儿童慎用/禁用，已剔除" });
      continue;
    }
    safe.push(item);
  }
  return { safe, excluded };
}

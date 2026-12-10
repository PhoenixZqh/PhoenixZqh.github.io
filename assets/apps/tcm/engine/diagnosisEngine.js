import { SYNDROME_DATA } from "../data/syndromes.js?v=5";
import { HERBS } from "../data/materiaMedica.js?v=5";
import { ACUPOINTS } from "../data/acupoints.js?v=5";
import { checkRedFlags, filterUnsafeItems } from "./triageGuard.js?v=5";

const HERB_MAP = new Map(HERBS.map((h) => [h.id, h]));
const ACU_MAP = new Map(ACUPOINTS.map((a) => [a.id, a]));
const LABELS = {};
for (const g of SYNDROME_DATA.symptomGroups) for (const [k, label] of g.items) LABELS[k] = label;

function selectedSymptoms(intake) {
  const set = new Set();
  const s = intake && intake.symptoms;
  if (Array.isArray(s)) for (const k of s) set.add(String(k));
  else if (s && typeof s === "object") {
    for (const [k, v] of Object.entries(s)) if (v) set.add(String(k));
  }
  return set;
}

export function evaluateConsultation(intake = {}, profile = {}) {
  const profileFlags = profile.flags || intake.profileFlags || {};
  const triage = checkRedFlags({
    redFlagIds: intake.redFlagIds || [],
    freeText: intake.freeText || "",
    profileFlags,
  });
  if (triage.blocked) {
    return { blocked: true, triage, candidates: [], carePlan: null, seekDoctorSigns: ["请立即急诊就医"] };
  }

  const selected = selectedSymptoms(intake);
  const tongue = intake.tongue || {};
  const tongueColor = tongue.color || "";
  const tongueCoat = tongue.coat || "";

  const scored = [];
  for (const syn of SYNDROME_DATA.syndromes) {
    let score = 0;
    let total = 0;
    const matchedReasons = [];
    for (const item of syn.symptoms) {
      total += item.weight;
      if (selected.has(item.key)) {
        score += item.weight;
        matchedReasons.push(`${LABELS[item.key] || item.key}(权重${item.weight})`);
      }
    }
    let tongueHit = 0;
    if (tongueColor && syn.tongue.colors.includes(tongueColor)) {
      score += 3;
      tongueHit += 1;
      matchedReasons.push(`舌色 ${tongueColor}`);
    }
    if (tongueCoat && syn.tongue.coats.includes(tongueCoat)) {
      score += 3;
      tongueHit += 1;
      matchedReasons.push(`舌苔 ${tongueCoat}`);
    }
    const denom = total + 6;
    const confidence = Math.max(0, Math.min(1, score / denom));
    if (score > 0) scored.push({ syndromeId: syn.id, name: syn.name, score, confidence, matchedReasons, tongueHit });
  }
  scored.sort((a, b) => b.score - a.score || b.confidence - a.confidence);
  const candidates = scored.slice(0, 2).map((c) => ({
    ...c,
    confidence: Math.round(c.confidence * 100) / 100,
    confidenceLabel: c.confidence >= 0.6 ? "较高" : c.confidence >= 0.4 ? "中等" : "偏低",
  }));

  const top = scored[0];
  if (!top || top.score < 4 || top.confidence < 0.3) {
    return {
      blocked: false,
      triage,
      insufficient: true,
      message: "症状信号不足，建议补充舌象或更多伴随症状；如持续不适请前往线下诊查。",
      candidates,
      carePlan: null,
      seekDoctorSigns: ["症状持续或加重时请及时就医"],
    };
  }

  const syn = SYNDROME_DATA.syndromes.find((s) => s.id === top.syndromeId);
  const herbItems = (syn.care.teaIds || []).map((id) => HERB_MAP.get(id)).filter(Boolean);
  const acuItems = (syn.care.acupointIds || []).map((id) => ACU_MAP.get(id)).filter(Boolean);
  const herbFilter = filterUnsafeItems(herbItems, profileFlags);
  const acuFilter = filterUnsafeItems(acuItems, profileFlags);
  const excludedSafety = [
    ...herbFilter.excluded.map((e) => ({ name: e.item.name, reason: e.reason })),
    ...acuFilter.excluded.map((e) => ({ name: e.item.name, reason: e.reason })),
  ];

  const carePlan = {
    foods: herbFilter.safe.map((h) => h.name),
    teas: herbFilter.safe.map((h) => `${h.name}（${h.combos.split("、")[0]}）`),
    herbs: herbFilter.safe.map((h) => ({ id: h.id, name: h.name, combo: h.combos.split("、")[0] })),
    acupoints: acuFilter.safe.map((a) => ({ id: a.id, name: a.name, code: a.code, method: a.method })),
    lifestyle: syn.care.lifestyle,
    excludedSafety,
  };

  return {
    blocked: false,
    triage,
    insufficient: false,
    candidates,
    carePlan,
    seekDoctorSigns: [syn.seekDoctor],
  };
}

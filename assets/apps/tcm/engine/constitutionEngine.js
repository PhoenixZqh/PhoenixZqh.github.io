import { CONSTITUTION_DATA } from "../data/constitutionData.js?v=3";

const TYPE_IDS = CONSTITUTION_DATA.types.map((t) => t.id);
const BALANCED = "pinghe";

export function getQuestions(mode = "standard") {
  return mode === "quick" ? CONSTITUTION_DATA.quick : CONSTITUTION_DATA.standard;
}

export function scoreConstitution(answers, mode = "standard") {
  const questions = getQuestions(mode);
  const missingIds = [];
  for (const q of questions) {
    const v = answers && answers[q.id];
    if (!(Number.isInteger(v) && v >= 1 && v <= 5)) missingIds.push(q.id);
  }
  if (missingIds.length) return { ok: false, missingIds };

  const sums = {};
  const counts = {};
  for (const q of questions) {
    const raw = answers[q.id];
    const val = q.reverse ? 6 - raw : raw;
    sums[q.type] = (sums[q.type] || 0) + val;
    counts[q.type] = (counts[q.type] || 0) + 1;
  }
  const scores = {};
  for (const tid of TYPE_IDS) {
    const n = counts[tid] || 0;
    scores[tid] = n ? Math.round(((sums[tid] - n) / (n * 4)) * 100 * 10) / 10 : 0;
  }

  const others = TYPE_IDS.filter((id) => id !== BALANCED);
  const otherScores = others.map((id) => scores[id]);
  const maxOther = Math.max(...otherScores);
  let isBalanced = false;
  if (scores[BALANCED] >= 60 && maxOther < 30) isBalanced = true;
  else if (scores[BALANCED] >= 60 && maxOther < 40) isBalanced = true;

  const labels = {};
  for (const tid of others) {
    labels[tid] = scores[tid] >= 40 ? "是" : scores[tid] >= 30 ? "倾向是" : "否";
  }
  labels[BALANCED] =
    scores[BALANCED] >= 60 && maxOther < 30 ? "是" : scores[BALANCED] >= 60 && maxOther < 40 ? "基本是" : "否";

  let primary;
  let secondary = [];
  if (isBalanced) {
    primary = BALANCED;
  } else {
    const ranked = others.slice().sort((a, b) => scores[b] - scores[a]);
    primary = ranked[0];
    secondary = ranked.slice(1).filter((id) => scores[id] >= 30).slice(0, 2);
  }

  return {
    ok: true,
    mode,
    scores,
    labels,
    primary,
    secondary,
    isBalanced,
    primaryLabel: labels[primary],
  };
}

const TYPE_NAMES = Object.fromEntries(CONSTITUTION_DATA.types.map((t) => [t.id, t.name]));

export function constitutionName(id) {
  return TYPE_NAMES[id] || id;
}

export function generateRadarSvg(scores, size = 260) {
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 42;
  const n = TYPE_IDS.length;
  const pt = (i, radius) => {
    const ang = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [cx + Math.cos(ang) * radius, cy + Math.sin(ang) * radius];
  };
  const rings = [0.25, 0.5, 0.75, 1]
    .map((f) => {
      const pts = TYPE_IDS.map((_, i) => pt(i, r * f).map((x) => x.toFixed(1)).join(",")).join(" ");
      return `<polygon points="${pts}" fill="none" stroke="rgba(30,77,64,.18)" stroke-width="1"/>`;
    })
    .join("");
  const axes = TYPE_IDS.map((_, i) => {
    const [x, y] = pt(i, r);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(30,77,64,.15)" stroke-width="1"/>`;
  }).join("");
  const valuePts = TYPE_IDS.map((id, i) => pt(i, (r * Math.max(0, Math.min(100, scores[id] || 0))) / 100).map((x) => x.toFixed(1)).join(",")).join(" ");
  const dots = TYPE_IDS.map((id, i) => {
    const [x, y] = pt(i, (r * Math.max(0, Math.min(100, scores[id] || 0))) / 100);
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6" fill="#C59B4E"/>`;
  }).join("");
  const labels = TYPE_IDS.map((id, i) => {
    const [x, y] = pt(i, r + 18);
    return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="10" fill="#1E4D40" text-anchor="middle" dominant-baseline="middle">${TYPE_NAMES[id]}</text>`;
  }).join("");
  return `<svg viewBox="0 0 ${size} ${size}" width="100%" role="img" aria-label="九种体质雷达图"><rect width="${size}" height="${size}" fill="transparent"/>${rings}${axes}<polygon points="${valuePts}" fill="rgba(197,155,78,.28)" stroke="#C59B4E" stroke-width="2"/>${dots}${labels}</svg>`;
}

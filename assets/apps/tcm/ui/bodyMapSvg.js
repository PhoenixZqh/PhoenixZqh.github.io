export const BODY_PARTS = [
  { id: "head", label: "头面五官", group: "head", hint: "头痛、目赤、口苦、咽干" },
  { id: "resp", label: "咽喉呼吸", group: "chest", hint: "咳嗽、痰多、胸闷、口渴" },
  { id: "heart", label: "胸腹心神", group: "sleep", hint: "失眠、心慌、健忘、情绪" },
  { id: "belly", label: "脾胃消化", group: "digest", hint: "食欲、腹胀、大便、反酸" },
  { id: "waist", label: "腰背全身", group: "body", hint: "腰酸、乏力、身重、水肿" },
  { id: "limbs", label: "四肢寒热", group: "cold", hint: "手脚凉、怕冷、出汗、发热" },
];

const PART_PATHS = {
  head: '<circle cx="100" cy="34" r="22"/><rect x="88" y="55" width="24" height="10" rx="4"/>',
  resp: '<path d="M74 66h52l6 28H68z"/>',
  heart: '<path d="M70 96h60l-3 32H73z"/>',
  belly: '<path d="M74 130h52l-4 34H78z"/>',
  waist: '<path d="M78 166h44l-4 28H82z"/>',
  limbs: '<path d="M68 72l-26 92 14 4 22-80z"/><path d="M132 72l26 92-14 4-22-80z"/><path d="M82 196l-8 88 15 2 9-86z"/><path d="M118 196l8 88-15 2-9-86z"/>',
};

const PART_LABEL_POS = {
  head: [100, 38],
  resp: [100, 84],
  heart: [100, 116],
  belly: [100, 151],
  waist: [100, 184],
  limbs: [100, 248],
};

export function bodyMapSvg(activePart = "") {
  const parts = BODY_PARTS.map((p) => {
    const [lx, ly] = PART_LABEL_POS[p.id];
    const on = p.id === activePart;
    return `<g class="body-part${on ? " on" : ""}" data-body="${p.id}" tabindex="0" role="button" aria-label="${p.label}：${p.hint}">
      ${PART_PATHS[p.id]}
      <text x="${lx}" y="${ly}" text-anchor="middle" font-size="9.5" pointer-events="none">${p.label.slice(0, 2)}</text>
      <title>${p.label} · ${p.hint}</title>
    </g>`;
  }).join("");
  return `<svg class="body-map" viewBox="0 0 200 300" role="img" aria-label="人体分部位导诊图">
    <ellipse cx="100" cy="290" rx="52" ry="7" fill="rgba(30,77,64,.08)"/>
    ${parts}
  </svg>`;
}

export const ACUPOINT_ZONES = {
  head: "头面", arm: "上肢", torso: "胸腹", back: "背腰", lower: "下肢",
};

export const ACUPOINT_POS = {
  gv20: [100, 26, "head"], gb20: [80, 44, "head"],
  gv14: [100, 78, "back"], gb21: [70, 92, "back"], si11: [130, 102, "back"],
  bl13: [128, 112, "back"], bl15: [128, 126, "back"], bl18: [128, 142, "back"],
  bl20: [128, 156, "back"], bl23: [128, 174, "back"],
  cv17: [100, 118, "torso"], cv12: [100, 150, "torso"], cv6: [100, 172, "torso"], cv4: [100, 184, "torso"],
  li11: [52, 132, "arm"], li10: [48, 152, "arm"], sj5: [40, 174, "arm"],
  pc6: [36, 186, "arm"], ht7: [31, 196, "arm"], lu7: [44, 190, "arm"], lu5: [50, 162, "arm"],
  si3: [162, 182, "arm"], li4: [32, 206, "arm"],
  st36: [86, 250, "lower"], st37: [86, 266, "lower"], sp9: [114, 254, "lower"],
  sp6: [114, 280, "lower"], sp10: [120, 234, "lower"], gb34: [72, 244, "lower"],
  gb39: [68, 274, "lower"], lr3: [90, 300, "lower"], ki3: [112, 300, "lower"],
  ki1: [92, 326, "lower"], sp4: [80, 310, "lower"], bl60: [118, 314, "lower"], bl67: [125, 328, "lower"],
};

export function acupointZoneFor(id) {
  const p = ACUPOINT_POS[id];
  return p ? ACUPOINT_ZONES[p[2]] : "";
}

export function acupointBodySvg(id, name = "") {
  const pos = ACUPOINT_POS[id];
  if (!pos) return "";
  const [x, y, zone] = pos;
  const zoneBox = {
    head: [58, 6, 84, 58],
    arm: x > 100 ? [124, 88, 58, 140] : [18, 88, 58, 140],
    torso: [70, 100, 60, 96],
    back: [58, 64, 88, 128],
    lower: [56, 216, 88, 128],
  }[zone];
  const [zx, zy, zw, zh] = zoneBox;
  const rightSide = x > 130;
  const tx = rightSide ? x - 12 : x + 12;
  const anchor = rightSide ? "end" : "start";
  const sideLabel = zone === "back" ? "背面区 · " : "正面区 · ";
  return `<svg class="acu-body" viewBox="0 0 200 356" role="img" aria-label="${name} 人体定位示意图">
    <rect x="${zx}" y="${zy}" width="${zw}" height="${zh}" rx="14" fill="rgba(197,155,78,.18)" stroke="rgba(197,155,78,.55)" stroke-dasharray="3 3"/>
    <circle cx="100" cy="34" r="21" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M82 62h36l10 44H72z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M72 106h56l-3 50H75z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M74 158h52l-4 44H78z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M70 108l-30 64 11 6 28-56z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M130 108l30 64-11 6-28-56z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M80 204l-8 104 13 2 9-100z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <path d="M120 204l8 104-13 2-9-100z" fill="#f4ead8" stroke="#1E4D40" stroke-width="1.3"/>
    <circle class="acu-pulse-ring" cx="${x}" cy="${y}" r="12" fill="none" stroke="#C59B4E" stroke-width="2"/>
    <circle class="acu-pulse" cx="${x}" cy="${y}" r="5" fill="#b43a2e"/>
    <text x="${tx}" y="${Math.max(16, y - 8)}" text-anchor="${anchor}" font-size="11" font-weight="700" fill="#1E4D40">${name}</text>
    <text x="100" y="348" text-anchor="middle" font-size="10" fill="#5c6b62">${sideLabel}${ACUPOINT_ZONES[zone]}定位示意</text>
  </svg>`;
}

const EIGHT_PROFILES = {
  fenghan_shubiao: { biaoLi: 20, hanRe: 18, xuShi: 68, tip: "外感风寒初起，偏表、偏寒、偏实" },
  fenghan_fanfei: { biaoLi: 24, hanRe: 80, xuShi: 74, tip: "风热犯肺，偏表、偏热、偏实" },
  ganyupixu: { biaoLi: 76, hanRe: 48, xuShi: 46, tip: "肝气郁结夹脾虚，偏里、寒热平和、虚实夹杂" },
  xinpixuliangxu: { biaoLi: 82, hanRe: 38, xuShi: 20, tip: "心脾气血不足，偏里、略偏寒、偏虚" },
  pixushikun: { biaoLi: 78, hanRe: 36, xuShi: 44, tip: "脾运偏弱而湿停，偏里、偏寒湿、本虚标实" },
  ganhuoshangyan: { biaoLi: 74, hanRe: 88, xuShi: 84, tip: "肝经实火上攻，偏里、偏热、偏实" },
  weiyinbuzu: { biaoLi: 80, hanRe: 74, xuShi: 26, tip: "胃阴亏虚内生虚热，偏里、偏虚热、偏虚" },
  shenyangxushuai: { biaoLi: 86, hanRe: 16, xuShi: 18, tip: "肾阳温煦不足，偏里、偏寒、偏虚" },
  tanre_raoxin: { biaoLi: 78, hanRe: 80, xuShi: 76, tip: "痰热内扰心神，偏里、偏热、偏实" },
  qizhi_xueyu: { biaoLi: 76, hanRe: 50, xuShi: 70, tip: "气血运行不畅，偏里、偏实滞" },
  xinyinxu: { biaoLi: 82, hanRe: 74, xuShi: 24, tip: "心阴不足虚火扰神，偏里、偏虚热、偏虚" },
  feiqixu: { biaoLi: 62, hanRe: 40, xuShi: 22, tip: "肺卫之气偏弱，偏虚、略偏寒" },
  shenyinxu: { biaoLi: 86, hanRe: 76, xuShi: 22, tip: "肾阴亏虚，偏里、偏虚热、偏虚" },
  piweixuhan: { biaoLi: 80, hanRe: 20, xuShi: 26, tip: "脾胃中阳不足，偏里、偏寒、偏虚" },
  shire_yunjie: { biaoLi: 76, hanRe: 84, xuShi: 80, tip: "湿热内蕴难解，偏里、偏热、偏实" },
  danyu_tanrao: { biaoLi: 72, hanRe: 68, xuShi: 68, tip: "胆郁夹痰热，偏里、略偏热、偏实" },
  qixue_liangxu: { biaoLi: 82, hanRe: 36, xuShi: 18, tip: "气血俱虚，偏里、略偏寒、偏虚" },
  pishen_yangxu: { biaoLi: 88, hanRe: 14, xuShi: 18, tip: "脾肾阳虚水湿不化，偏里、偏寒、偏虚" },
};

export function eightPrinciplesBarsHtml(syndromeId) {
  const p = EIGHT_PROFILES[syndromeId] || { biaoLi: 65, hanRe: 50, xuShi: 50, tip: "八纲为表里、寒热、虚实三大方向，帮助快速看懂身体偏向" };
  const rows = [
    ["表（外感浅层）", "里（脏腑内在）", p.biaoLi, "#5f9fa8", "#1E4D40"],
    ["寒（怕冷喜温）", "热（口干怕热）", p.hanRe, "#3f76b0", "#b43a2e"],
    ["虚（精力不足）", "实（郁滞/积热）", p.xuShi, "#7d9a58", "#C59B4E"],
  ];
  return `<div class="eight-bars" aria-label="八纲辨证天平条">
    <div class="eb-head"><b>八纲倾向天平</b><span class="vh-hint">表里 · 寒热 · 虚实（白话直觉图）</span></div>
    ${rows.map(([l, r, pct, c1, c2]) => `<div class="eb-row">
      <span class="eb-side">${l}</span>
      <div class="eb-track" style="background:linear-gradient(90deg,${c1}33,${c2}33)"><b style="left:${pct}%;background:${pct >= 50 ? c2 : c1}"></b></div>
      <span class="eb-side right">${r}</span>
    </div>`).join("")}
    <p class="vh-hint">${p.tip}</p>
  </div>`;
}

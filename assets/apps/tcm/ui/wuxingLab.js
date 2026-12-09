export const WUXING = [
  { id: "wood", name: "木", organ: "肝", color: "#7d9a58", case: "木对应肝，主疏泄。长期憋火、久坐不动，容易像堵住的水管，胁胀、爱叹气。", chengWu: "肝木乘脾土：压力一大、一生气就胃胀不想吃饭或拉肚子，就是情绪（肝）压垮了消化（脾）。" },
  { id: "fire", name: "火", organ: "心", color: "#b45c5c", case: "火对应心，主血脉与神明。熬夜刷手机到兴奋，心火上来会口舌生疮、入睡难。", chengWu: "心火克肺金：连续熬夜上火时，往往同时咽干、干咳、皮肤冒痘，就是火旺烤干了肺的津液。" },
  { id: "earth", name: "土", organ: "脾", color: "#C59B4E", case: "土对应脾，主运化。冰饮甜食吃太多，脾像超载的传送带，腹胀、身重、大便黏。", chengWu: "脾土制肾水：脾胃运化水液无力，湿气下沉，就容易出现下肢沉重、晨起浮肿。" },
  { id: "metal", name: "金", organ: "肺", color: "#8a978f", case: "金对应肺，主气与皮毛。秋燥或空调房待久，咽干、干咳、皮肤紧绷都常见。", chengWu: "肺金生肾水：肺气宣降顺畅，津液才能下达滋养肾；反之久咳耗气，常连带腰酸乏力。" },
  { id: "water", name: "水", organ: "肾", color: "#3f76b0", case: "水对应肾，主藏精与水液。长期熬夜、过劳，腰酸、夜尿多、怕冷会慢慢出现。", chengWu: "水不涵木：肾阴亏虚（水少）养不住肝木，容易出现眼睛干涩、烦躁易怒、耳鸣。" },
];

export const SHENG = [["wood", "fire"], ["fire", "earth"], ["earth", "metal"], ["metal", "water"], ["water", "wood"]];
export const KE = [["wood", "earth"], ["earth", "water"], ["water", "fire"], ["fire", "metal"], ["metal", "wood"]];

const CX = 150;
const CY = 150;
const R = 104;

function pos(i, radius = R) {
  const ang = (Math.PI * 2 * i) / 5 - Math.PI / 2;
  return [CX + Math.cos(ang) * radius, CY + Math.sin(ang) * radius];
}

export function wuxingNodeAt(id) {
  return WUXING.find((x) => x.id === id) || WUXING[0];
}

function shorten(x1, y1, x2, y2, padA, padB) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const d = Math.hypot(dx, dy) || 1;
  return [x1 + (dx * padA) / d, y1 + (dy * padA) / d, x2 - (dx * padB) / d, y2 - (dy * padB) / d];
}

export function wuxingSvg(activeId = "wood") {
  const idx = Math.max(0, WUXING.findIndex((x) => x.id === activeId));
  const active = WUXING[idx];
  const shengOut = SHENG.filter(([a]) => a === activeId).map(([, b]) => b);
  const keOut = KE.filter(([a]) => a === activeId).map(([, b]) => b);
  const nodes = WUXING.map((e, i) => {
    const [x, y] = pos(i);
    const on = e.id === activeId;
    return `<g class="wx-node${on ? " on" : ""}" data-wx="${e.id}" tabindex="0" role="button" aria-label="${e.name} ${e.organ}" style="--wc:${e.color}">
      <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${on ? 30 : 25}" fill="${on ? e.color : "#fdf9ef"}" stroke="${e.color}" stroke-width="2"/>
      <text x="${x.toFixed(1)}" y="${(y - 3).toFixed(1)}" text-anchor="middle" font-size="${on ? 16 : 14}" fill="${on ? "#fff" : e.color}">${e.name}</text>
      <text x="${x.toFixed(1)}" y="${(y + 14).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${on ? "#fff" : "#5c6b62"}">${e.organ}</text>
    </g>`;
  }).join("");
  const shengLines = SHENG.map(([a, b]) => {
    const ia = WUXING.findIndex((x) => x.id === a);
    const ib = WUXING.findIndex((x) => x.id === b);
    const [ax, ay] = pos(ia);
    const [bx, by] = pos(ib);
    const [x1, y1, x2, y2] = shorten(ax, ay, bx, by, a === activeId ? 32 : 27, b === activeId ? 35 : 30);
    const on = a === activeId || b === activeId;
    return `<line class="wx-line sheng${on ? " on" : ""}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#C59B4E" stroke-width="${on ? 3 : 1.5}" opacity="${on ? ".95" : ".32"}" marker-end="url(#wx-arrow)"/>`;
  }).join("");
  const keLines = KE.map(([a, b]) => {
    const ia = WUXING.findIndex((x) => x.id === a);
    const ib = WUXING.findIndex((x) => x.id === b);
    const [ax, ay] = pos(ia);
    const [bx, by] = pos(ib);
    const [x1, y1, x2, y2] = shorten(ax, ay, bx, by, a === activeId ? 32 : 27, b === activeId ? 35 : 30);
    const on = a === activeId || b === activeId;
    return `<line class="wx-line ke${on ? " on" : ""}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#3f76b0" stroke-width="${on ? 2.5 : 1.1}" opacity="${on ? ".8" : ".2"}" stroke-dasharray="5 4" marker-end="url(#wx-ke-arrow)"/>`;
  }).join("");
  return `<svg class="wuxing-svg" viewBox="0 0 300 300" role="img" aria-label="五行生克乘侮交互罗盘">
    <defs>
      <marker id="wx-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#C59B4E"/></marker>
      <marker id="wx-ke-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="#3f76b0"/></marker>
    </defs>
    <circle cx="${CX}" cy="${CY}" r="128" fill="none" stroke="rgba(30,77,64,.12)" stroke-dasharray="3 6"/>
    ${keLines}${shengLines}${nodes}
    <text x="${CX}" y="18" text-anchor="middle" font-size="11" font-weight="600" fill="#1E4D40">${active.name}（${active.organ}）：生${shengOut.map((id) => wuxingNodeAt(id).name).join("、")} · 克${keOut.map((id) => wuxingNodeAt(id).name).join("、")}</text>
  </svg>`;
}

export function wuxingDetailHtml(activeId = "wood") {
  const e = wuxingNodeAt(activeId);
  const mother = wuxingNodeAt(SHENG.find(([, b]) => b === e.id)[0]);
  const child = wuxingNodeAt(SHENG.find(([a]) => a === e.id)[1]);
  const over = wuxingNodeAt(KE.find(([a]) => a === e.id)[1]);
  const under = wuxingNodeAt(KE.find(([, b]) => b === e.id)[0]);
  return `<div class="wx-info">
    <h4><span class="wx-dot" style="background:${e.color}"></span>${e.name}行 · 对应「${e.organ}」</h4>
    <div class="wx-rel-grid">
      <span><b>生我（母）：</b>${mother.name}（${mother.organ}）</span>
      <span><b>我生（子）：</b>${child.name}（${child.organ}）</span>
      <span><b>我克（制约）：</b>${over.name}（${over.organ}）</span>
      <span><b>克我（被制约）：</b>${under.name}（${under.organ}）</span>
    </div>
    <p>${e.case}</p>
    <p class="wx-example"><b>生活里的生克案例：</b>${e.chengWu}</p>
    <p class="vh-hint">金实线 = 相生（滋养助力）；蓝虚线 = 相克（相互制衡，防某脏过旺）。</p>
  </div>`;
}

export const YINYANG_SLIDERS = [
  { id: "late", label: "熬夜", tip: "越晚睡越耗阴", max: 5, icon: "🌙" },
  { id: "cold", label: "贪凉冷饮", tip: "冰冷入口先伤脾阳", max: 5, icon: "🧊" },
  { id: "anxiety", label: "情绪焦虑", tip: "紧绷会同时耗气耗血", max: 5, icon: "🌀" },
  { id: "exercise", label: "适度运动", tip: "动则生阳，过则耗气", max: 5, icon: "🏃" },
];

const clamp = (v) => Math.max(0, Math.min(100, v));

export function calcYinYang(values = {}) {
  const late = Number(values.late) || 0;
  const cold = Number(values.cold) || 0;
  const anxiety = Number(values.anxiety) || 0;
  const exercise = Number(values.exercise) || 0;
  const yin = clamp(52 - late * 5 - anxiety * 2 + exercise * 1.5);
  const yang = clamp(52 - cold * 4 - late * 1.5 - anxiety * 1 + exercise * 5);
  const diff = yang - yin;
  const state = Math.abs(diff) <= 8 ? "相对平衡" : diff > 8 ? "阳气偏亢或阴不足" : "阳气偏弱或阴偏盛";
  const warnings = [];
  if (late >= 4) warnings.push("连续熬夜：先出现口干、眼干、入睡难，这是阴液在报警。");
  if (cold >= 4) warnings.push("贪凉较多：容易腹胀、便溏、手脚凉，脾阳在抗议。");
  if (anxiety >= 4) warnings.push("焦虑偏高：气机绷紧，可能心慌、叹气、胃口差。");
  if (exercise >= 4) warnings.push("运动量偏大：出汗太多也会耗气，记得补水和休息。");
  if (!warnings.length) warnings.push("当前输入较温和，保持规律作息就是最好的调平。");
  return { yin, yang, diff, state, warnings, tilt: Math.max(-10, Math.min(10, diff / 8)) };
}

export function yinyangSvg(values = {}) {
  const r = calcYinYang(values);
  const rotate = r.tilt * 2;
  return `<svg class="yinyang-svg" viewBox="0 0 160 160" role="img" aria-label="阴阳消长太极图">
    <g transform="rotate(${rotate.toFixed(1)} 80 80)">
      <circle cx="80" cy="80" r="62" fill="#1E4D40"/>
      <path d="M80 18a31 31 0 0 1 0 62 31 31 0 0 0 0 62 62 62 0 0 1 0-124Z" fill="#FAF6EE"/>
      <circle cx="80" cy="49" r="9" fill="#FAF6EE"/>
      <circle cx="80" cy="111" r="9" fill="#1E4D40"/>
    </g>
    <circle cx="80" cy="80" r="66" fill="none" stroke="rgba(197,155,78,.5)"/>
  </svg>`;
}

export function yinyangBars(values = {}) {
  const r = calcYinYang(values);
  return `<div class="yy-bars">
    <div class="yy-row"><span>阴</span><div class="yy-track"><i style="width:${r.yin}%;background:#3f76b0"></i></div><b>${Math.round(r.yin)}</b></div>
    <div class="yy-row"><span>阳</span><div class="yy-track"><i style="width:${r.yang}%;background:#C59B4E"></i></div><b>${Math.round(r.yang)}</b></div>
    <p class="yy-state">状态：<b>${r.state}</b></p>
    <ul class="yy-warn">${r.warnings.map((w) => `<li>${w}</li>`).join("")}</ul>
  </div>`;
}

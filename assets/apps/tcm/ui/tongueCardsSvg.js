export const TONGUE_COLORS = [
  { v: "淡白", hex: "#f2e6e0", desc: "偏气血不足或虚寒" },
  { v: "淡红", hex: "#e8a098", desc: "相对正常、柔和" },
  { v: "红", hex: "#d9554b", desc: "偏热，虚火或实火" },
  { v: "绛", hex: "#a92f2b", desc: "热入营血，颜色更深" },
  { v: "紫暗", hex: "#7d3b55", desc: "偏血瘀或寒凝" },
];

export const TONGUE_SHAPES = [
  { v: "正常", desc: "大小适中、边缘平整" },
  { v: "胖大齿痕", desc: "舌体胖、边缘有齿印，偏脾虚湿重" },
  { v: "瘦薄", desc: "舌体偏瘦薄，偏阴血不足" },
  { v: "裂纹", desc: "舌面有裂纹，偏阴虚或津伤" },
];

export const TONGUE_COATS = [
  { v: "薄白", hex: "#f7f3ea", desc: "薄而均匀，常见于正常或轻表证" },
  { v: "白腻", hex: "#e9e4d4", desc: "白厚黏腻，偏寒湿痰浊" },
  { v: "黄腻", hex: "#d9c27a", desc: "黄厚黏腻，偏湿热" },
  { v: "黄燥", hex: "#cfae5a", desc: "黄而干，偏热伤津" },
  { v: "少苔", hex: "#e0b6b0", desc: "苔少或剥落，偏阴虚胃气不足" },
];

const COLOR_HEX = Object.fromEntries(TONGUE_COLORS.map((x) => [x.v, x.hex]));
const COAT_HEX = Object.fromEntries(TONGUE_COATS.map((x) => [x.v, x.hex]));

function tongueShape(shape, color) {
  if (shape === "瘦薄") return `<path d="M45 8c15 0 24 11 24 28 0 21-11 43-24 45C33 79 22 57 22 36 22 19 31 8 45 8Z" fill="${color}" stroke="#9c6b63" stroke-width="2"/>`;
  if (shape === "胖大齿痕") return `<path d="M45 6c19 0 31 11 31 27 0 21-14 47-31 50C28 80 14 54 14 33 14 17 26 6 45 6Z" fill="${color}" stroke="#9c6b63" stroke-width="2"/>`;
  return `<path d="M45 7c17 0 29 11 29 28 0 21-13 44-29 47C29 79 16 56 16 35 16 18 28 7 45 7Z" fill="${color}" stroke="#9c6b63" stroke-width="2"/>`;
}

function shapeDetail(shape) {
  if (shape === "胖大齿痕") return [12, 18, 22, 28, 34, 42, 52, 62, 68, 74].map((y, i) => `<path d="M${14 + (i % 2) * 2} ${y} q-4 3 0 6" stroke="#9c6b63" stroke-width="1.4" fill="none" opacity=".6"/>`).join("") + [12, 18, 22, 28, 34, 42, 52, 62, 68, 74].map((y, i) => `<path d="M${76 - (i % 2) * 2} ${y} q4 3 0 6" stroke="#9c6b63" stroke-width="1.4" fill="none" opacity=".6"/>`).join("");
  if (shape === "裂纹") return `<path d="M45 22v14M45 42l-6 10M45 42l6 10M30 35c6 2 9 6 10 12M60 35c-6 2-9 6-10 12" stroke="#8f5b55" stroke-width="1.3" fill="none" opacity=".65"/>`;
  return "";
}

function coatDetail(coat, coatHex) {
  if (coat === "少苔") return `<path d="M28 32c7-6 15-6 20 0 5 6 12 6 20 1" stroke="#e0b6b0" stroke-width="5" fill="none" opacity=".55"/><path d="M32 58c8-5 16-5 24 0" stroke="#e0b6b0" stroke-width="4" fill="none" opacity=".45"/>`;
  if (coat === "黄燥") return `<path d="M22 40c12-8 34-8 46 0" stroke="${coatHex}" stroke-width="9" fill="none" opacity=".75"/><path d="M28 28l4 6M58 27l-4 7M44 22v7" stroke="#a98d4c" stroke-width="1" opacity=".6"/>`;
  if (coat === "白腻" || coat === "黄腻") return `<path d="M20 38c10-9 40-9 50 0 3 8-6 14-25 14S17 46 20 38Z" fill="${coatHex}" opacity=".8"/><circle cx="34" cy="34" r="1.4" fill="#fff" opacity=".6"/><circle cx="52" cy="31" r="1.2" fill="#fff" opacity=".5"/><circle cx="58" cy="39" r="1.3" fill="#fff" opacity=".5"/>`;
  return `<path d="M18 38c12-8 42-8 54 0 3 7-7 12-27 12S15 45 18 38Z" fill="${coatHex}" opacity=".72"/>`;
}

export function composeTongueSvg(color = "淡红", shape = "正常", coat = "薄白", cls = "tongue-svg") {
  const c = COLOR_HEX[color] || "#e8a098";
  const k = COAT_HEX[coat] || "#f7f3ea";
  return `<svg class="${cls}" viewBox="0 0 90 90" role="img" aria-label="舌象：${color}，${shape}，${coat}">
    ${tongueShape(shape, c)}
    <path d="M45 16c12 0 20 8 20 20 0 16-9 33-20 35-11-2-20-19-20-35 0-12 8-20 20-20Z" fill="#c97a72" opacity=".25"/>
    ${coatDetail(coat, k)}
    ${shapeDetail(shape)}
    <line x1="45" y1="26" x2="45" y2="70" stroke="rgba(120,70,60,.25)" stroke-width="1"/>
  </svg>`;
}

function cardPreview(kind, v) {
  if (kind === "color") return composeTongueSvg(v, "正常", "薄白", "tc-svg");
  if (kind === "shape") return composeTongueSvg("淡红", v, "薄白", "tc-svg");
  return composeTongueSvg("淡红", "正常", v, "tc-svg");
}

export function tongueCardSvg(kind, item, selected) {
  return `<button type="button" class="tongue-card${selected ? " on" : ""}" data-tongue="${kind}" data-value="${item.v}" aria-pressed="${selected ? "true" : "false"}">
    ${cardPreview(kind, item.v)}
    <b>${item.v}</b><small>${item.desc}</small>
  </button>`;
}

export function tongueMnemonic(color, shape, coat) {
  const parts = [];
  parts.push(`${color}舌`);
  if (shape !== "正常") parts.push(shape);
  parts.push(`${coat}苔`);
  const map = [
    [/淡白.*(白腻|白苔)/, "偏虚寒或气血不足，先保暖、少生冷。"],
    [/红|绛/, "偏热，注意少辛辣熬夜，多温水。"],
    [/紫暗/, "偏血瘀或寒凝，适度活动、避免久坐受寒。"],
    [/黄腻/, "偏湿热，清淡饮食、少油甜。"],
    [/少苔|剥苔/, "偏阴虚或胃气不足，少熬夜、别过度节食。"],
    [/齿痕/, "常见脾虚湿重，少甜腻、规律运动。"],
    [/裂纹/, "常见阴津不足，注意补水与睡眠。"],
  ];
  for (const [re, tip] of map) if (re.test(`${color}${shape}${coat}`)) return `${parts.join(" · ")}：${tip}`;
  return `${parts.join(" · ")}：整体较平和，继续规律作息。`;
}

export const TONGUE_WALL_CASES = [
  { name: "平和健康舌", color: "淡红", shape: "正常", coat: "薄白", tip: "淡红舌、薄白苔，大小适中，说明气血与脾胃大致平稳。" },
  { name: "脾虚湿重舌", color: "淡白", shape: "胖大齿痕", coat: "白腻", tip: "舌胖边有牙印、苔白腻，像泡胀的海绵，常见久坐、困重、大便偏稀。" },
  { name: "湿热偏盛舌", color: "红", shape: "正常", coat: "黄腻", tip: "舌红配黄厚黏苔，常见爱吃油腻辛辣、口苦、长痘、大便黏马桶。" },
  { name: "阴虚内热舌", color: "红", shape: "瘦薄", coat: "少苔", tip: "舌偏红瘦、苔很少像缺水的土地，常见熬夜、口干、手心热、盗汗。" },
  { name: "津伤裂纹舌", color: "红", shape: "裂纹", coat: "少苔", tip: "舌面裂纹如旱地，多提示阴津偏亏，需早睡补水、少燥辣。" },
  { name: "阳虚寒湿舌", color: "淡白", shape: "胖大齿痕", coat: "薄白", tip: "舌色偏淡、胖嫩，常见怕冷、手脚凉、吃冷饮就胃不舒服。" },
  { name: "实热上火舌", color: "红", shape: "正常", coat: "黄燥", tip: "舌红、苔黄偏干，常见咽痛、口渴喜冷饮、大便偏干。" },
  { name: "气滞血瘀舌", color: "紫暗", shape: "正常", coat: "薄白", tip: "舌色偏紫暗，多见久坐循环差、痛有定处或情绪郁结。" },
  { name: "营热深重舌", color: "绛", shape: "裂纹", coat: "黄燥", tip: "舌色深红如绛、苔干少津，若伴高热或明显不适需及时就医。" },
];

export function tongueWallHtml(activeIdx = 0) {
  const cur = TONGUE_WALL_CASES[activeIdx] || TONGUE_WALL_CASES[0];
  return `<div class="tongue-wall-wrap">
    <div class="tongue-wall-grid">${TONGUE_WALL_CASES.map((t, i) => `
      <button type="button" class="tw-item${i === activeIdx ? " on" : ""}" data-tw="${i}" aria-pressed="${i === activeIdx ? "true" : "false"}">
        ${composeTongueSvg(t.color, t.shape, t.coat, "tw-svg")}
        <b>${t.name}</b>
        <small>${t.color}·${t.coat}</small>
      </button>`).join("")}
    </div>
    <div class="tw-detail">
      ${composeTongueSvg(cur.color, cur.shape, cur.coat, "tw-big")}
      <div>
        <h4>${cur.name} <span class="badge">${cur.color}舌 · ${cur.shape} · ${cur.coat}苔</span></h4>
        <p>${cur.tip}</p>
        <p class="vh-hint">速记口诀：${tongueMnemonic(cur.color, cur.shape, cur.coat)}</p>
      </div>
    </div>
  </div>`;
}

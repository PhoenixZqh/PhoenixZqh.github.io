export const HERB_CATEGORY_META = {
  补气: { color: "#C59B4E", icon: '<path d="M20 44c0-12 8-20 20-20s20 8 20 20M34 24v-8M46 24v-8M26 44c0-8 6-14 14-14s14 6 14 14"/><circle cx="40" cy="34" r="5"/>' },
  养血: { color: "#b45c5c", icon: '<path d="M40 16c8 10 14 17 14 25a14 14 0 0 1-28 0c0-8 6-15 14-25Z"/><path d="M34 42c2 4 5 6 9 6"/>' },
  滋阴: { color: "#5c86a8", icon: '<path d="M40 14c10 10 16 18 16 26a16 16 0 0 1-32 0c0-8 6-16 16-26Z"/><path d="M28 44c4 4 8 6 13 5"/>' },
  温阳: { color: "#d98245", icon: '<circle cx="40" cy="40" r="10"/><path d="M40 12v8M40 60v8M12 40h8M60 40h8M20 20l6 6M54 54l6 6M60 20l-6 6M26 54l-6 6"/>' },
  理气: { color: "#7d9a58", icon: '<path d="M18 42c8-10 18-14 30-10M34 20c8 2 12 8 12 16M52 48c-8 6-16 8-26 6"/><circle cx="24" cy="46" r="3"/><circle cx="56" cy="34" r="3"/>' },
  祛湿: { color: "#4f8f86", icon: '<path d="M18 50c6-6 12-6 18 0s12 6 18 0 10-5 16 0M18 36c6-6 12-6 18 0s12 6 18 0 10-5 16 0M26 22c4-4 9-4 13 0"/>' },
  清热: { color: "#3f76b0", icon: '<path d="M40 12v18M40 50v18M12 40h18M50 40h18M20 20l12 12M48 48l12 12M60 20L48 32M32 48L20 60"/>' },
  安神: { color: "#8a6fa8", icon: '<path d="M24 52c0-12 7-20 16-20s16 8 16 20M40 32V18M32 24h16"/><path d="M22 58h36"/>' },
};

const NATURE_STOPS = [
  ["寒", "#3f76b0", 0],
  ["凉", "#5f9fa8", 1],
  ["平", "#7d9a58", 2],
  ["温", "#d98245", 3],
  ["热", "#b43a2e", 4],
];

export function natureLevel(nature = "") {
  if (/大热|热/.test(nature)) return 4;
  if (/温/.test(nature)) return 3;
  if (/凉/.test(nature)) return 1;
  if (/寒/.test(nature)) return 0;
  return 2;
}

export function natureLabel(nature = "") {
  return NATURE_STOPS[natureLevel(nature)][0];
}

export function natureBarSvg(nature = "") {
  const lvl = natureLevel(nature);
  return `<div class="nature-bar" title="四气：${nature}">
    ${NATURE_STOPS.map(([label, color, i]) => `<span class="nb-seg${i === lvl ? " on" : ""}" style="--nb:${color}">${label}</span>`).join("")}
  </div>`;
}

const FLAVOR_COLORS = { 辛: "#d98245", 甘: "#C59B4E", 酸: "#7d9a58", 苦: "#6b5b4a", 咸: "#3f76b0", 淡: "#8a978f", 涩: "#8a6fa8" };

export function flavorTags(nature = "") {
  const text = String(nature || "");
  const found = [...new Set(["辛", "甘", "酸", "苦", "咸", "淡", "涩"].filter((f) => text.includes(f)))];
  return `<div class="flavor-tags">${found.map((f) => `<span style="--fc:${FLAVOR_COLORS[f]}">${f}味</span>`).join("") || '<span>气味平和</span>'}</div>`;
}

export function herbBadgeSvg(category) {
  const meta = HERB_CATEGORY_META[category] || HERB_CATEGORY_META.补气;
  return `<svg class="herb-badge" viewBox="0 0 80 80" role="img" aria-label="${category}类本草徽图" style="--hc:${meta.color}">
    <circle cx="40" cy="40" r="34" fill="rgba(250,246,238,.9)" stroke="${meta.color}" stroke-width="1.5"/>
    <circle cx="40" cy="40" r="28" fill="none" stroke="${meta.color}" stroke-width=".6" opacity=".45" stroke-dasharray="2 4"/>
    <g fill="none" stroke="${meta.color}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${meta.icon}</g>
    <text x="40" y="72" text-anchor="middle" font-size="9" fill="${meta.color}">${category}</text>
  </svg>`;
}

export const HERB_PHOTO_VER = "v=3";

export function herbPhotoUrl(id) {
  const safeId = String(id || "").replace(/[^a-z0-9_-]/gi, "");
  return `img/herbs/${safeId}.webp?${HERB_PHOTO_VER}`;
}

export function herbPhotoHtml(herb, { large = false } = {}) {
  const meta = HERB_CATEGORY_META[herb.category] || HERB_CATEGORY_META.补气;
  const alt = `${herb.name}药材实拍图`;
  return `<div class="herb-photo-box${large ? " herb-photo-lg" : ""}" style="--hc:${meta.color}">
    <img class="herb-photo" src="${herbPhotoUrl(herb.id)}" alt="${alt}" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false">
    <div class="herb-photo-fallback" hidden>${herbBadgeSvg(herb.category)}</div>
    <span class="herb-cat-tag">🌿 ${herb.category}</span>
  </div>`;
}

export function herbChipHtml(herb) {
  return `<button type="button" class="herb-chip" data-herb="${herb.id}"><img src="${herbPhotoUrl(herb.id)}" alt="${herb.name}" loading="lazy" decoding="async" onerror="this.style.display='none'"><span>${herb.name}</span></button>`;
}

export function herbCardVisual(herb, { mode = "card" } = {}) {
  const isDetail = mode === "detail";
  return `<div class="herb-visual${isDetail ? " herb-visual-detail" : ""}">
    ${herbPhotoHtml(herb, { large: isDetail })}
    <div class="herb-meta">
      ${natureBarSvg(herb.nature)}
      <div class="herb-meta-row">${flavorTags(herb.nature)}<span class="herb-nature-text">${herb.nature}</span></div>
    </div>
  </div>`;
}

const LAYERS = [
  ["jun", "君", "核心方向", "#C59B4E"],
  ["chen", "臣", "协同增效", "#2a6a58"],
  ["zuo", "佐", "兼顾兼证", "#3f76b0"],
  ["shi", "使", "调和引经", "#8a978f"],
];

export function formulaHierarchySvg(formula) {
  return `<div class="formula-hierarchy" role="group" aria-label="君臣佐使配伍图解">
    ${LAYERS.map(([key, label, role, color]) => `<div class="fh-layer" style="--fc:${color}">
      <div class="fh-label"><b>${label}</b><small>${role}</small></div>
      <div class="fh-text">${formula.structure && formula.structure[key] ? formula.structure[key] : role}</div>
    </div>`).join("")}
    <p class="fh-note">组成：${formula.composition}。本图为理法学习示意，不构成居家处方。</p>
  </div>`;
}

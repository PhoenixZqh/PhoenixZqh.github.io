/* 择校安家罗盘 · 纯字符串 SVG：5 维雷达图与月度成本堆叠条（无 DOM 依赖，可 Node 单测） */

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const isNum = (v) => typeof v === "number" && Number.isFinite(v);
const r1 = (v) => Math.round(v * 10) / 10;

const PALETTE = ["#0f9d76", "#2f7bdb", "#e0552b", "#7c4dff"];

const DEFAULT_DIMS = [
  { key: "education", label: "教育" },
  { key: "commute", label: "通勤" },
  { key: "rent", label: "租房" },
  { key: "living", label: "生活" },
  { key: "cost", label: "成本" }
];

function pt(cx, cy, radius, index, count) {
  const angle = (Math.PI * 2 * index) / count - Math.PI / 2;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

/* seriesList: [{ name, dims: {education, commute, ...}, color? }] */
export function renderRadarSvg(seriesList, options) {
  const opts = options || {};
  const dims = opts.dims || DEFAULT_DIMS;
  const size = opts.size || 260;
  const series = (seriesList || []).filter((s) => s && s.dims);

  if (!series.length) {
    return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="雷达图占位" class="radar-svg"><text x="${size / 2}" y="${size / 2}" text-anchor="middle" fill="#98a2b3" font-size="12">暂无评分数据</text></svg>`;
  }

  const pad = opts.pad || 34;
  const cx = size / 2;
  const cy = size / 2;
  const R = size / 2 - pad;
  const n = dims.length;

  const rings = [0.25, 0.5, 0.75, 1];
  const out = [`<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="五维评分雷达图" class="radar-svg">`];

  for (const ring of rings) {
    const pts = dims.map((_, i) => pt(cx, cy, R * ring, i, n).map((v) => r1(v)).join(",")).join(" ");
    out.push(`<polygon points="${pts}" fill="none" stroke="#dbe3ee" stroke-width="1"/>`);
  }

  for (let i = 0; i < n; i++) {
    const [x, y] = pt(cx, cy, R, i, n);
    out.push(`<line x1="${r1(cx)}" y1="${r1(cy)}" x2="${r1(x)}" y2="${r1(y)}" stroke="#e6ecf5" stroke-width="1"/>`);
    const [lx, ly] = pt(cx, cy, R + 18, i, n);
    const anchor = Math.abs(lx - cx) < 6 ? "middle" : lx > cx ? "start" : "end";
    out.push(`<text x="${r1(lx)}" y="${r1(ly + 3)}" text-anchor="${anchor}" font-size="11" fill="#5a6b82">${esc(dims[i].label)}</text>`);
  }

  series.forEach((s, si) => {
    const color = s.color || PALETTE[si % PALETTE.length];
    const coords = dims.map((d, i) => {
      const v = isNum(s.dims[d.key]) ? Math.min(100, Math.max(0, s.dims[d.key])) : 0;
      return pt(cx, cy, (R * v) / 100, i, n);
    });
    const pts = coords.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
    out.push(`<polygon points="${pts}" fill="${color}" fill-opacity="0.16" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`);
    coords.forEach(([x, y]) => out.push(`<circle cx="${r1(x)}" cy="${r1(y)}" r="2.6" fill="${color}"/>`));
  });

  out.push("</svg>");
  return out.join("");
}

export function renderRadarLegend(seriesList) {
  const series = (seriesList || []).filter((s) => s && s.name);
  if (!series.length) return "";
  return `<div class="radar-legend">${series.map((s, i) => {
    const color = s.color || PALETTE[i % PALETTE.length];
    const total = isNum(s.total) ? ` · <b>${s.total}</b>` : "";
    return `<span class="rl-item"><i style="background:${color}"></i>${esc(s.name)}${total}</span>`;
  }).join("")}</div>`;
}

/* costBreakdown: { rentMonthly, schoolMonthly, futurePrimary, futureMiddle } */
export function renderCostBarSvg(costBreakdown) {
  const c = costBreakdown || {};
  const rent = isNum(c.rentMonthly) ? c.rentMonthly : 0;
  const school = isNum(c.schoolMonthly) ? c.schoolMonthly : 0;
  const total = rent + school;
  const width = 320;
  const height = 46;
  const barH = 16;

  if (total <= 0) {
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="月度成本占位" class="cost-bar-svg"><text x="4" y="26" fill="#98a2b3" font-size="11">暂无费用数据</text></svg>`;
  }

  const rentW = (rent / total) * width;
  const schoolW = width - rentW;
  const out = [`<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="月度支出堆叠条" class="cost-bar-svg">`];
  out.push(`<rect x="0" y="4" width="${r1(width)}" height="${barH}" rx="8" fill="#f1f5f9"/>`);
  if (rentW > 0) out.push(`<rect x="0" y="4" width="${r1(rentW)}" height="${barH}" rx="8" fill="#2f7bdb"/>`);
  if (schoolW > 0) out.push(`<rect x="${r1(rentW)}" y="4" width="${r1(schoolW)}" height="${barH}" rx="8" fill="#0f9d76"/>`);
  out.push(`<text x="0" y="${barH + 20}" font-size="10" fill="#2f7bdb">房租 ${Math.round(rent)} 元</text>`);
  out.push(`<text x="${r1(width)}" y="${barH + 20}" text-anchor="end" font-size="10" fill="#0f9d76">学校月费 ${Math.round(school)} 元</text>`);
  out.push(`<text x="${r1(width / 2)}" y="${barH + 20}" text-anchor="middle" font-size="10" fill="#475467">合计 ${Math.round(total)} 元/月</text>`);
  out.push("</svg>");
  return out.join("");
}

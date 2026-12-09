/* 择校安家罗盘 · 地图 Deep Link：高德双分支 + 百度（含 city 校验）与 URL 白名单（无 DOM 依赖） */

const ALLOWED_HOSTS = new Set(["uri.amap.com", "ditu.amap.com", "api.map.baidu.com"]);

const AMAP_MODE = { drive: "car", subway: "bus", bus: "bus", walk: "walk", ebike: "ride" };
const BAIDU_MODE = { drive: "driving", ebike: "riding", subway: "transit", bus: "transit", walk: "walking" };

const enc = (s) => encodeURIComponent(String(s == null ? "" : s).trim());

export function isAllowedMapUrl(url) {
  if (typeof url !== "string" || !url) return false;
  let u;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  return ALLOWED_HOSTS.has(u.hostname);
}

function hasCoord(c) {
  return c && typeof c.lat === "number" && typeof c.lng === "number"
    && Number.isFinite(c.lat) && Number.isFinite(c.lng)
    && Math.abs(c.lat) <= 90 && Math.abs(c.lng) <= 180;
}

/* 高德通勤双分支 [B1] */
export function buildAmapCommute({ from, to, fromCoord, toCoord, mode }) {
  const f = String(from || "").trim();
  const t = String(to || "").trim();
  if (!f || !t) return { enabled: false, url: null, reason: "请先填写起点与终点地址" };
  const amapMode = AMAP_MODE[mode] || "car";

  if (hasCoord(fromCoord) && hasCoord(toCoord)) {
    const url = `https://uri.amap.com/navigation?from=${fromCoord.lng},${fromCoord.lat},${enc(f)}`
      + `&to=${toCoord.lng},${toCoord.lat},${enc(t)}&mode=${amapMode}&policy=1&src=phoenix_school`;
    return { enabled: true, url, variant: "coord", mode: amapMode, reason: "" };
  }
  const url = `https://ditu.amap.com/dir?from%5Bname%5D=${enc(f)}&to%5Bname%5D=${enc(t)}`;
  return { enabled: true, url, variant: "name", mode: amapMode, reason: "" };
}

/* 百度通勤：缺 city 禁用 [B2] */
export function buildBaiduCommute({ from, to, city, mode }) {
  const f = String(from || "").trim();
  const t = String(to || "").trim();
  const c = String(city || "").trim();
  if (!f || !t) return { enabled: false, url: null, reason: "请先填写起点与终点地址" };
  if (!c) return { enabled: false, url: null, reason: "请先在顶部填写城市" };
  const bMode = BAIDU_MODE[mode] || "driving";
  const url = `https://api.map.baidu.com/direction?origin=${enc(f)}&destination=${enc(t)}`
    + `&mode=${bMode}&region=${enc(c)}&output=html&src=phoenix_school`;
  return { enabled: true, url, mode: bMode, reason: "" };
}

export function buildCommuteLinks(opts) {
  const o = opts || {};
  return {
    amap: buildAmapCommute(o),
    baidu: buildBaiduCommute(o)
  };
}

/* 周边配套检索 */
export function buildPoiSearchLinks({ anchor, city, keyword }) {
  const a = String(anchor || "").trim();
  const k = String(keyword || "").trim();
  const c = String(city || "").trim();
  if (!a || !k) return { enabled: false, url: null, reason: "请先填写片区名称与检索关键词" };
  const q = (c ? c + " " : "") + a + " " + k;
  return { enabled: true, url: `https://ditu.amap.com/search?query=${enc(q)}`, reason: "" };
}

export const MAP_MODES = [
  { id: "drive", label: "驾车" },
  { id: "subway", label: "地铁" },
  { id: "bus", label: "公交" },
  { id: "ebike", label: "电动车" },
  { id: "walk", label: "步行" }
];

/* 冉冉升学记 · 学校周边租房小区推荐与距离估算模块（无 DOM 依赖，可 Node 单测） */
import { JIAXING_RENTALS } from "../data/jiaxingRentals.js?v=5";
import { hasLocalCatalog } from "./localGenerator.js?v=5";
import { buildAmapCommute, buildPoiSearchLinks } from "./mapLinks.js?v=5";

function haversineKm(a, b) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLng / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function hasCoord(p) {
  return p && typeof p.lat === "number" && typeof p.lng === "number" && Number.isFinite(p.lat) && Number.isFinite(p.lng);
}

function isInJiaxingBounds(p) {
  return hasCoord(p) && p.lat >= 30.45 && p.lat <= 31.05 && p.lng >= 120.35 && p.lng <= 121.25;
}

export function formatDistance(roadKm) {
  if (roadKm == null || !Number.isFinite(roadKm)) return "距离待实测";
  if (roadKm <= 0.16) return "小区内 / 约 150 米";
  if (roadKm < 1) return `约 ${Math.round((roadKm * 1000) / 50) * 50} 米`;
  return `约 ${roadKm.toFixed(1)} 公里`;
}

export function formatTravelHint(roadKm, isKindergarten = true) {
  const act = isKindergarten ? "接送" : "上学";
  if (roadKm == null || !Number.isFinite(roadKm)) return `${act}耗时待实测`;
  if (roadKm <= 0.16) return `步行约 2 分钟${act}`;
  if (roadKm <= 1.2) {
    const mins = Math.max(3, Math.round(roadKm / 0.075));
    return `步行约 ${mins} 分钟${act}`;
  }
  const mins = Math.max(4, Math.round(roadKm / 0.25));
  return `电瓶车约 ${mins} 分钟${act}`;
}

export function findNearbyRentals(school, zone, city, limit = 5) {
  const s = school || {};
  const z = zone || null;
  const anchorPoi = hasCoord(s.poi) ? s.poi : (z && hasCoord(z.poi) ? z.poi : null);
  const zoneMatch = z && JIAXING_RENTALS.some((r) => r.zoneName === z.name);
  const inJiaxing = isInJiaxingBounds(anchorPoi) || zoneMatch || (!String(city || "").trim() ? false : hasLocalCatalog(city));
  const useCoord = isInJiaxingBounds(anchorPoi);

  if (!inJiaxing) {
    return { ok: false, supported: false, items: [], anchorKind: "none" };
  }

  const cityName = String(city || "").trim() || "浙江嘉兴";
  const isKg = s.stage === "kindergarten";

  let scored = JIAXING_RENTALS.map((r) => {
    const sameZone = Boolean(z && r.zoneName === z.name);
    const straightKm = useCoord ? haversineKm(anchorPoi, r.poi) : null;
    // 道路系数 1.25（若坐标重合则视为小区内/紧邻）
    const roadKm = straightKm === null ? null : (straightKm < 0.08 ? 0.12 : Math.max(0.15, straightKm * 1.25));
    const mode = roadKm !== null && roadKm <= 1.2 ? "walk" : "ebike";
    const route = buildAmapCommute({
      from: r.name,
      to: s.name || "",
      fromCoord: r.poi,
      toCoord: hasCoord(s.poi) ? s.poi : null,
      mode
    });
    const search = buildPoiSearchLinks({ anchor: r.name, city: cityName, keyword: "租房" });
    return {
      ...r,
      sameZone,
      roadKm,
      distanceText: formatDistance(roadKm),
      travelText: formatTravelHint(roadKm, isKg),
      routeUrl: route.enabled ? route.url : null,
      searchUrl: search.enabled ? search.url : null
    };
  });

  if (useCoord) {
    scored.sort((a, b) => a.roadKm - b.roadKm);
    const near = scored.filter((x) => x.roadKm <= 3.5);
    scored = (near.length >= 2 ? near : scored).slice(0, limit);
  } else if (zoneMatch) {
    scored = scored.filter((x) => x.sameZone).slice(0, limit);
  } else {
    scored = scored.slice(0, limit);
  }

  return {
    ok: true,
    supported: true,
    anchorKind: hasCoord(s.poi) ? "school" : (z && hasCoord(z.poi) ? "zone" : "zoneName"),
    items: scored
  };
}

export function renderNearbyRentalsHtml(school, zone, city, esc) {
  const res = findNearbyRentals(school, zone, city, 5);
  const cityName = String(city || "").trim() || "浙江嘉兴";
  const fallbackSearch = buildPoiSearchLinks({ anchor: school?.name || zone?.name || "", city: cityName, keyword: "附近小区 租房" });
  const moreBtn = fallbackSearch.enabled
    ? `<a class="map-btn" href="${esc(fallbackSearch.url)}" target="_blank" rel="noopener noreferrer">高德搜更多周边小区 ↗</a>`
    : "";

  if (!res.ok || !res.items.length) {
    return `<div class="dt-sec"><h4>🏠 周边租房小区</h4>
      <p class="map-note">暂无该校内置周边小区数据（当前内置库覆盖浙江嘉兴 7 大板块）。可直接用高德检索该校周边小区与租房：</p>
      <div class="map-row">${moreBtn || `<span class="map-btn off">请先填写学校名</span>`}</div>
    </div>`;
  }

  const fmt = (n) => Math.round(n).toLocaleString("zh-CN");
  const rows = res.items.map((r) => {
    const tags = (r.tags || []).slice(0, 3).map((t) => `<span class="tag gray">${esc(t)}</span>`).join("");
    const routeHtml = r.routeUrl
      ? `<a class="nb-link" href="${esc(r.routeUrl)}" target="_blank" rel="noopener noreferrer">接送路线 ↗</a>`
      : "";
    const rentHtml = r.searchUrl
      ? `<a class="nb-link" href="${esc(r.searchUrl)}" target="_blank" rel="noopener noreferrer">查小区租房 ↗</a>`
      : "";
    return `<div class="nb-card">
      <div class="nb-top">
        <div class="nb-title"><b>${esc(r.name)}</b><span class="nb-dist">${esc(r.distanceText)} · ${esc(r.travelText)}</span></div>
        <div class="nb-links">${routeHtml}${rentHtml}</div>
      </div>
      <div class="nb-rent">两居约 <b>${fmt(r.r2[0])}–${fmt(r.r2[1])}</b> 元/月 · 三居约 <b>${fmt(r.r3[0])}–${fmt(r.r3[1])}</b> 元/月</div>
      <div class="nb-meta">${tags}<span class="nb-note">${esc(r.note)}</span></div>
    </div>`;
  }).join("");

  const hint = res.anchorKind === "school"
    ? "距离按学校与小区位置估算（含道路折算），点击「接送路线」可看高德实测步行/骑行时间；月租为 2026 参考范围。"
    : "该校未填精准坐标，已按所属片区匹配周边热门小区；点击「接送路线」可在高德查精准步行/骑行距离。";

  return `<div class="dt-sec"><h4>🏠 周边租房小区（按距离推荐 · ${res.items.length} 个）</h4>
    <div class="nb-list">${rows}</div>
    <div class="map-row" style="margin-top:8px">${moreBtn}</div>
    <p class="map-note">${esc(hint)}</p>
  </div>`;
}

/* 冉冉升学记 · 免 Key 本地条件生成引擎（内置浙江嘉兴真实库，无 DOM 依赖，可 Node 单测） */
import { JIAXING_META, JIAXING_WORKPLACES, JIAXING_ZONES, JIAXING_SCHOOLS, JIAXING_COMBOS } from "../data/jiaxingCatalog.js?v=5";
import { sanitizeZone, sanitizeSchool, uid } from "./schema.js?v=5";
import { getActiveWeights, scoreSchool, scoreZone, calcMonthlyCost } from "./scoring.js?v=5";

const norm = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, "");
const tokenize = (s) => String(s || "").split(/[\s,，、/|+；;]+/).map((x) => x.trim().toLowerCase()).filter(Boolean);

export function hasLocalCatalog(city) {
  const c = norm(city);
  if (!c) return true; // 留空默认匹配内置主城市（浙江嘉兴）
  const stripped = c.replace(/^浙江省?/, "").replace(/市$/, "");
  return JIAXING_META.aliases.some((a) => {
    const na = norm(a).replace(/^浙江省?/, "").replace(/市$/, "");
    return stripped === na || c.includes("嘉兴") || c.includes("jiaxing");
  });
}

export function getLocalCatalogMeta() {
  return JIAXING_META;
}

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

function matchWorkplaceCoord(text) {
  const t = norm(text);
  if (!t) return null;
  for (const wp of JIAXING_WORKPLACES) {
    if (wp.keys.some((k) => t.includes(k.toLowerCase()))) return { lat: wp.lat, lng: wp.lng };
  }
  for (const z of JIAXING_ZONES) {
    if (z.keywords.some((k) => t.includes(k.toLowerCase())) || t.includes(z.district.replace("区", ""))) {
      return z.poi;
    }
  }
  return null;
}

export function estimateCommuteMin(zonePoi, workplaceText) {
  if (!zonePoi || zonePoi.lat == null || zonePoi.lng == null) return null;
  const target = matchWorkplaceCoord(workplaceText);
  if (!target) return null;
  const km = haversineKm(zonePoi, target);
  return Math.min(65, Math.max(10, Math.round(9 + km * 3.1)));
}

function zoneAreaBlob(z) {
  return `${z.name} ${z.district} ${(z.keywords || []).join(" ")}`.toLowerCase();
}

function zoneTextBlob(z) {
  return `${zoneAreaBlob(z)} ${z.note || ""}`.toLowerCase();
}

function schoolTextBlob(s, z) {
  return `${s.name} ${(s.tags || []).join(" ")} ${s.note || ""} ${z ? `${z.name} ${z.district} ${(z.keywords || []).join(" ")}` : ""}`.toLowerCase();
}

function prefBonus(blob, tokens, s, z, rl) {
  let bonus = 0;
  for (const tk of tokens) {
    if (blob.includes(tk)) bonus += 8;
    if ((tk === "托班" || tk === "2岁" || tk === "小龄") && s?.stageMeta?.hasNursery2yo === true) bonus += 12;
    if ((tk === "公办" || tk === "省一级" || tk === "普惠") && (s?.tags || []).some((x) => x.includes(tk))) bonus += 6;
    if ((tk === "双语" || tk === "民办" || tk === "国际") && (s?.tags || []).some((x) => x.includes(tk))) bonus += 6;
    if ((tk === "好租" || tk === "租房" || tk === "租房友好") && ((s?.tags || []).includes("租房友好") || (z?.rent?.rentEnrollFriendly || 0) >= 4)) bonus += 6;
  }
  if (rl?.requireNursery2yo && s?.stage === "kindergarten" && s?.stageMeta?.hasNursery2yo === true) bonus += 10;
  if (rl?.requireRentEligible && ((s?.tags || []).includes("租房友好") || (z?.rent?.rentEnrollFriendly || 0) >= 4)) bonus += 8;
  return bonus;
}

export function generateLocalCandidates(state, opts = {}) {
  const st = state || {};
  const p = st.profile || {};
  const cityRaw = String(p.city || "").trim();
  if (cityRaw && !hasLocalCatalog(cityRaw)) {
    return {
      ok: false,
      unsupportedCity: true,
      error: `当前免 Key 本地库已内置「${JIAXING_META.city}」，暂未覆盖「${cityRaw}」；请使用下方可选 AI Key 或复制提示词生成。`
    };
  }

  const scope = ["all", "kindergarten", "primary", "middle", "zones"].includes(opts.scope) ? opts.scope : "all";
  const count = Math.max(1, Math.min(30, Number(opts.count) || 5));
  const relax = Boolean(opts.relaxFilters);
  const areaInput = opts.targetArea !== undefined && opts.targetArea !== null ? String(opts.targetArea) : String(p.targetArea || "");
  const prefsInput = opts.extraPrefs !== undefined && opts.extraPrefs !== null ? String(opts.extraPrefs) : String(p.extraPrefs || "");
  const areaTokens = tokenize(areaInput);
  const prefTokens = tokenize(prefsInput);
  const budget = p.budget || {};
  const rl = p.redlines || {};
  const weights = getActiveWeights(st.perspectives);
  const existZones = new Set((st.zones || []).map((z) => z.name));
  const existSchools = new Set((st.schools || []).map((s) => `${s.stage}:${s.name}`));
  const existCombos = new Set((st.combos || []).map((c) => c.name));

  const reasons = new Set();

  // 1. 构造带估算通勤的嘉兴片区列表
  const allZones = JIAXING_ZONES.map((raw) => {
    const dadMin = estimateCommuteMin(raw.poi, p.dadWorkplace);
    const momMin = estimateCommuteMin(raw.poi, p.momWorkplace);
    const estNote = dadMin !== null || momMin !== null ? "（通勤按板块距离估算，点高德/百度查早高峰实测）" : "";
    const z = sanitizeZone({
      ...raw,
      id: uid("z"),
      note: `${raw.note}${estNote}`,
      commute: { ...raw.commute, dadMin, momMin },
      aiGenerated: false
    });
    z._catId = raw.id;
    z._district = raw.district;
    z._keywords = raw.keywords || [];
    z.sourceTag = "jiaxing";
    z.isDuplicate = existZones.has(z.name);
    return z;
  });

  // 2. 按目标区域筛选片区
  let matchedZones = allZones;
  let areaUnmatched = false;
  if (areaTokens.length) {
    const hits = allZones.filter((z) => {
      const blob = zoneAreaBlob({ ...z, district: z._district, keywords: z._keywords });
      return areaTokens.some((tk) => blob.includes(tk));
    });
    if (hits.length) matchedZones = hits;
    else {
      areaUnmatched = true;
      reasons.add(`目标区域「${areaInput.trim()}」未精准匹配嘉兴预设板块，已展示全嘉兴候选`);
    }
  }

  // 3. 应用片区级预算与红线（非放宽模式）
  const activeZones = [];
  for (const z of matchedZones) {
    if (!relax) {
      if (budget.enabled && budget.maxRentMonthly != null) {
        const rv = z.rent.maxMonthly ?? z.rent.minMonthly;
        if (rv != null && rv > budget.maxRentMonthly) {
          reasons.add(`月租上限 ≤ ${budget.maxRentMonthly} 元筛掉部分板块`);
          continue;
        }
      }
      if (rl.maxCommuteEnabled && rl.maxSingleCommuteMin != null) {
        const dm = z.commute.dadMin;
        const mm = z.commute.momMin;
        if ((dm != null && dm > rl.maxSingleCommuteMin) || (mm != null && mm > rl.maxSingleCommuteMin)) {
          reasons.add(`单程通勤 ≤ ${rl.maxSingleCommuteMin} 分钟筛掉较远板块`);
          continue;
        }
      }
      if (rl.requireRentEligible && z.rent.canRentEnroll === false) {
        reasons.add("租房入学红线筛掉部分板块");
        continue;
      }
    }
    const baseScore = scoreZone(z, [], p, weights)?.total ?? 60;
    const bonus = prefBonus(zoneTextBlob({ ...z, district: z._district, keywords: z._keywords }), prefTokens, null, z, rl);
    z._rankScore = baseScore + bonus;
    activeZones.push(z);
  }
  activeZones.sort((a, b) => b._rankScore - a._rankScore);

  const zoneByCatId = new Map(activeZones.map((z) => [z._catId, z]));
  const allZoneByCatId = new Map(allZones.map((z) => [z._catId, z]));

  // 4. 构造并筛选各学段学校
  const stagesWanted = scope === "all" ? ["kindergarten", "primary", "middle"] : scope === "zones" ? [] : [scope];
  const pickedSchools = [];
  const usedZoneCatIds = new Set();

  for (const stage of stagesWanted) {
    const pool = [];
    for (const raw of JIAXING_SCHOOLS) {
      if (raw.stage !== stage) continue;
      const z = zoneByCatId.get(raw.zoneId);
      if (!z) continue;
      const sc = sanitizeSchool({
        ...raw,
        id: uid("s"),
        zoneId: z.id,
        aiGenerated: false
      });
      sc._tags = raw.tags || [];
      sc._zoneCatId = raw.zoneId;
      sc.zoneName = z.name;
      sc.sourceTag = "jiaxing";
      sc.isDuplicate = existSchools.has(`${sc.stage}:${sc.name}`);

      if (!relax) {
        const cost = calcMonthlyCost(sc, z);
        if (budget.enabled && budget.maxTuitionMonthly != null && cost.schoolMonthly != null && cost.schoolMonthly > budget.maxTuitionMonthly) {
          reasons.add(`月学费上限 ≤ ${budget.maxTuitionMonthly} 元筛掉部分学校`);
          continue;
        }
        if (budget.enabled && budget.maxMonthlyTotal != null && cost.totalMonthly != null && cost.totalMonthly > budget.maxMonthlyTotal) {
          reasons.add(`月总支出上限 ≤ ${budget.maxMonthlyTotal} 元筛掉部分组合`);
          continue;
        }
        if (stage === "kindergarten") {
          if (rl.requireNursery2yo && sc.stageMeta.hasNursery2yo === false) {
            reasons.add("2岁+托班红线筛掉部分幼儿园");
            continue;
          }
          if (rl.requireOutdoorYard && sc.stageMeta.hasOutdoorYard === false) {
            reasons.add("独立户外场地红线筛掉部分幼儿园");
            continue;
          }
          if (rl.rejectNewRenovation && sc.stageMeta.isNewRenovation === true) {
            reasons.add("排除新装修红线筛掉部分幼儿园");
            continue;
          }
        }
      }

      const scored = scoreSchool(sc, z, p, weights);
      const base = scored?.total ?? 60;
      const bonus = prefBonus(schoolTextBlob({ ...sc, tags: sc._tags }, z), prefTokens, { ...sc, tags: sc._tags }, z, rl);
      sc._rankScore = base + bonus;
      pool.push(sc);
    }
    pool.sort((a, b) => b._rankScore - a._rankScore);
    const chosen = pool.slice(0, count);
    for (const s of chosen) {
      pickedSchools.push(s);
      usedZoneCatIds.add(s._zoneCatId);
    }
  }

  // 5. 确定最终返回的片区：仅片区模式按 count 截断；学校模式附带所选学校对应的片区；全学段返回匹配片区
  let outZones;
  if (scope === "zones") {
    outZones = activeZones.slice(0, count);
  } else if (scope === "all") {
    outZones = activeZones.slice(0, Math.max(count, usedZoneCatIds.size));
    for (const cid of usedZoneCatIds) {
      const z = zoneByCatId.get(cid) || allZoneByCatId.get(cid);
      if (z && !outZones.includes(z)) outZones.push(z);
    }
  } else {
    outZones = activeZones.filter((z) => usedZoneCatIds.has(z._catId));
  }

  // 6. 全学段时匹配安家组合
  const outZoneNames = new Set([...outZones.map((z) => z.name), ...existZones]);
  const outSchoolNames = new Set([...pickedSchools.map((s) => s.name), ...(st.schools || []).map((s) => s.name)]);
  const outCombos = scope === "all"
    ? JIAXING_COMBOS.filter((c) => outZoneNames.has(c.zoneName) && (outSchoolNames.has(c.kindergartenName) || outSchoolNames.has(c.primaryName) || outSchoolNames.has(c.middleName)))
        .slice(0, count)
        .map((c) => ({
          id: uid("c"),
          name: c.name,
          note: c.note,
          zoneName: c.zoneName,
          kindergartenName: c.kindergartenName,
          primaryName: c.primaryName,
          middleName: c.middleName,
          sourceTag: "jiaxing",
          isDuplicate: existCombos.has(c.name),
          updatedAt: Date.now()
        }))
    : [];

  // 清理内部临时字段
  const cleanOut = (arr) => arr.map((it) => {
    const copy = { ...it };
    delete copy._catId;
    delete copy._district;
    delete copy._keywords;
    delete copy._tags;
    delete copy._zoneCatId;
    delete copy._rankScore;
    return copy;
  });

  const zones = cleanOut(outZones);
  const schools = cleanOut(pickedSchools);
  const kCount = schools.filter((s) => s.stage === "kindergarten").length;
  const pCount = schools.filter((s) => s.stage === "primary").length;
  const mCount = schools.filter((s) => s.stage === "middle").length;
  const strictEmpty = (scope === "zones" ? zones.length === 0 : schools.length === 0);

  return {
    ok: true,
    source: "local",
    city: JIAXING_META.city,
    relaxed: relax,
    areaUnmatched,
    strictEmpty,
    filterReasons: Array.from(reasons),
    zones,
    schools,
    combos: outCombos,
    stats: {
      zoneCount: zones.length,
      kCount,
      pCount,
      mCount,
      comboCount: outCombos.length,
      duplicateCount: zones.filter((z) => z.isDuplicate).length + schools.filter((s) => s.isDuplicate).length + outCombos.filter((c) => c.isDuplicate).length
    }
  };
}

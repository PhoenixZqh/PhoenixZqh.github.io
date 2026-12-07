/* 八字核心：双口径排盘、五行权重、身强弱、喜用神、大运流年、刑冲合害（ESM） */
import {
  SolarTime, LunarHour, ChildLimit, Gender,
  DefaultEightCharProvider, LunarSect2EightCharProvider, DefaultChildLimitProvider,
  HeavenStem, EarthBranch, SixtyCycleYear
} from "../vendor/tyme4ts-1.5.6.min.mjs?v=5";
import {
  isInDST, shiftMinutes, toTrueSolar, fmt, toSolarTime, solarToLunar, minutesToNearestTerm, minutesToZiBoundary
} from "./solarTime.js?v=5";

export const ELEMENTS = ["木", "火", "土", "金", "水"];
export const STEM_ELEMENT = { 甲: "木", 乙: "木", 丙: "火", 丁: "火", 戊: "土", 己: "土", 庚: "金", 辛: "金", 壬: "水", 癸: "水" };
export const BRANCH_ELEMENT = { 寅: "木", 卯: "木", 巳: "火", 午: "火", 辰: "土", 戌: "土", 丑: "土", 未: "土", 申: "金", 酉: "金", 亥: "水", 子: "水" };
export const GENERATES = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
export const CONTROLS = { 木: "土", 火: "金", 土: "水", 金: "木", 水: "火" };
export const GENERATED_BY = Object.fromEntries(Object.entries(GENERATES).map(([a, b]) => [b, a]));
export const CONTROLLED_BY = Object.fromEntries(Object.entries(CONTROLS).map(([a, b]) => [b, a]));

export const HIDDEN = {
  子: [["癸", 1.0]], 丑: [["己", 0.6], ["癸", 0.3], ["辛", 0.1]],
  寅: [["甲", 0.6], ["丙", 0.3], ["戊", 0.1]], 卯: [["乙", 1.0]],
  辰: [["戊", 0.6], ["乙", 0.3], ["癸", 0.1]], 巳: [["丙", 0.6], ["庚", 0.3], ["戊", 0.1]],
  午: [["丁", 0.7], ["己", 0.3]], 未: [["己", 0.6], ["丁", 0.3], ["乙", 0.1]],
  申: [["庚", 0.6], ["壬", 0.3], ["戊", 0.1]], 酉: [["辛", 1.0]],
  戌: [["戊", 0.6], ["辛", 0.3], ["丁", 0.1]], 亥: [["壬", 0.7], ["甲", 0.3]]
};
export const MAIN_QI = Object.fromEntries(Object.entries(HIDDEN).map(([b, arr]) => [b, arr[0][0]]));

export const PILLAR_NAMES = ["年柱", "月柱", "日柱", "时柱"];

export function withProviders(ziHourSect, fn) {
  const oldHour = LunarHour.provider;
  const oldChild = ChildLimit.provider;
  try {
    LunarHour.provider = ziHourSect === 2 ? new LunarSect2EightCharProvider() : new DefaultEightCharProvider();
    ChildLimit.provider = new DefaultChildLimitProvider();
    return fn();
  } finally {
    LunarHour.provider = oldHour;
    ChildLimit.provider = oldChild;
  }
}

function pillar(cycle) {
  const stem = cycle.getHeavenStem().toString();
  const branch = cycle.getEarthBranch().toString();
  return {
    stem, branch, ganzhi: stem + branch,
    stemElement: STEM_ELEMENT[stem], branchElement: BRANCH_ELEMENT[branch],
    hidden: HIDDEN[branch].map(([s, w]) => ({ stem: s, element: STEM_ELEMENT[s], weight: w }))
  };
}

export function tenGod(dayStem, otherStem) {
  return new HeavenStem(dayStem).getTenStar(new HeavenStem(otherStem)).toString();
}

export function computeWuxing(pillars) {
  const raw = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  const detail = [];
  for (let i = 0; i < 4; i++) {
    const p = pillars[i];
    raw[p.stemElement] += 1;
    detail.push({ part: `${PILLAR_NAMES[i]}天干`, char: p.stem, element: p.stemElement, score: 1 });
  }
  for (let i = 0; i < 4; i++) {
    const p = pillars[i];
    const mult = i === 1 ? 2 : 1;
    for (const h of p.hidden) {
      const s = h.weight * mult;
      raw[h.element] += s;
      detail.push({ part: `${PILLAR_NAMES[i]}地支藏干`, char: h.stem, element: h.element, score: s, note: mult === 2 ? "月支×2" : "" });
    }
  }
  const total = 9;
  const percent = {};
  for (const e of ELEMENTS) percent[e] = (raw[e] / total) * 100;
  return { raw, total, percent, detail };
}

export function strengthOf(dayElement, percent) {
  const same = dayElement;
  const support = GENERATED_BY[dayElement];
  const S = percent[same] + percent[support];
  let label;
  if (S >= 70) label = "极强";
  else if (S >= 55) label = "偏强";
  else if (S >= 45) label = "中和";
  else if (S >= 30) label = "偏弱";
  else label = "极弱";
  const thresholds = [30, 45, 55, 70];
  const critical = thresholds.some((t) => Math.abs(S - t) <= 2);
  return { score: S, label, critical, same, support };
}

export function favorableOf(dayElement, percent, strength, pillars) {
  const strong = strength.label === "偏强" || strength.label === "极强";
  const weak = strength.label === "偏弱" || strength.label === "极弱";
  const order = ELEMENTS;
  const sortAsc = (arr) => [...arr].sort((a, b) => (percent[a] - percent[b]) || (order.indexOf(a) - order.indexOf(b)));
  if (strong || weak) {
    const like = strong
      ? [GENERATES[dayElement], CONTROLS[dayElement], CONTROLLED_BY[dayElement]]
      : [GENERATED_BY[dayElement], dayElement];
    const dislike = strong
      ? [GENERATED_BY[dayElement], dayElement]
      : [GENERATES[dayElement], CONTROLS[dayElement], CONTROLLED_BY[dayElement]];
    const sortedLike = sortAsc(like);
    const yong = sortedLike[0];
    const xi = sortedLike[1] || null;
    const ji = [...dislike].sort((a, b) => (percent[b] - percent[a]) || (order.indexOf(a) - order.indexOf(b)))[0];
    const xian = ELEMENTS.filter((e) => e !== yong && e !== xi && e !== ji);
    return { mode: strong ? "扶抑·偏强用泄耗" : "扶抑·偏弱用生扶", yong, xi, ji, xian, like, dislike };
  }
  const asc = sortAsc(ELEMENTS);
  return { mode: "中和·取最低为用", yong: asc[0], xi: asc[1], ji: asc[4], xian: [asc[2], asc[3]] };
}

export function specialPattern(dayElement, percent, strength, pillars) {
  const support = GENERATED_BY[dayElement];
  const sameParty = new Set([dayElement, support]);
  const hasRoot = pillars.some((p) => HIDDEN[p.branch].some(([s]) => sameParty.has(STEM_ELEMENT[s])));
  const cong = strength.score < 30 && !hasRoot;
  const monthMain = MAIN_QI[pillars[1].branch];
  const zhuan = strength.score >= 70 && sameParty.has(STEM_ELEMENT[monthMain]);
  return { cong, zhuan, hasRoot };
}

const STEM_HE = [["甲", "己"], ["乙", "庚"], ["丙", "辛"], ["丁", "壬"], ["戊", "癸"]];
const BRANCH_HE = [["子", "丑"], ["寅", "亥"], ["卯", "戌"], ["辰", "酉"], ["巳", "申"], ["午", "未"]];
const BRANCH_CHONG = [["子", "午"], ["丑", "未"], ["寅", "申"], ["卯", "酉"], ["辰", "戌"], ["巳", "亥"]];
const BRANCH_HAI = [["子", "未"], ["丑", "午"], ["寅", "巳"], ["卯", "辰"], ["申", "亥"], ["酉", "戌"]];
const BRANCH_PO = [["子", "酉"], ["丑", "辰"], ["寅", "亥"], ["卯", "午"], ["巳", "申"], ["未", "戌"]];
const SAN_HE = [["申", "子", "辰", "水"], ["亥", "卯", "未", "木"], ["寅", "午", "戌", "火"], ["巳", "酉", "丑", "金"]];
const SAN_HUI = [["寅", "卯", "辰", "木"], ["巳", "午", "未", "火"], ["申", "酉", "戌", "金"], ["亥", "子", "丑", "水"]];
const SAN_XING = [["寅", "巳", "申"], ["丑", "戌", "未"]];
const SELF_XING = ["辰", "午", "酉", "亥"];

export function relationsOf(pillars) {
  const out = [];
  const stems = pillars.map((p) => p.stem);
  const branches = pillars.map((p) => p.branch);
  const eq = (pair, a, b) => (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);
  const pair = (list, type) => {
    const src = type.startsWith("天干") ? stems : branches;
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      for (const item of list) {
        if (eq(item, src[i], src[j])) {
          out.push({ type, positions: [PILLAR_NAMES[i], PILLAR_NAMES[j]], chars: [src[i], src[j]] });
        }
      }
    }
  };
  pair(STEM_HE, "天干五合");
  pair(BRANCH_HE, "地支六合");
  pair(BRANCH_CHONG, "地支六冲");
  pair(BRANCH_HAI, "地支六害");
  pair(BRANCH_PO, "地支六破");
  for (const g of SAN_HE) {
    const hit = g.slice(0, 3).filter((b) => branches.includes(b));
    if (hit.length === 3) out.push({ type: "地支三合", chars: hit, element: g[3] });
    else if (hit.length === 2 && hit.some((b) => ["子", "午", "卯", "酉"].includes(b))) out.push({ type: "地支半合", chars: hit, element: g[3] });
  }
  for (const g of SAN_HUI) {
    const hit = g.slice(0, 3).filter((b) => branches.includes(b));
    if (hit.length === 3) out.push({ type: "地支三会", chars: hit, element: g[3] });
  }
  for (const g of SAN_XING) {
    if (g.every((b) => branches.includes(b))) out.push({ type: "地支三刑", chars: g });
  }
  if (branches.includes("子") && branches.includes("卯")) out.push({ type: "地支相刑", chars: ["子", "卯"] });
  for (const b of SELF_XING) if (branches.filter((x) => x === b).length >= 2) out.push({ type: "地支自刑", chars: [b, b] });
  return out;
}

export function scoreCycle(ganzhi, favorable, pillars) {
  const stem = ganzhi[0], branch = ganzhi[1];
  let score = 50;
  const stemEl = STEM_ELEMENT[stem];
  const branchEl = STEM_ELEMENT[MAIN_QI[branch]];
  const rate = (el, w) => {
    if (el === favorable.yong) return 20 * w;
    if (el === favorable.xi) return 10 * w;
    if (el === favorable.ji) return -20 * w;
    return 0;
  };
  score += rate(stemEl, 1);
  score += rate(branchEl, 0.5);
  for (const pb of [pillars[2].branch, pillars[1].branch]) {
    const hit = BRANCH_CHONG.some(([a, b]) => (a === branch && b === pb) || (b === branch && a === pb));
    if (hit) score -= 10;
  }
  return Math.max(0, Math.min(100, Math.round(score)));
}

function relationFlags(branch, pillars) {
  const dayBranch = pillars[2].branch;
  const monthBranch = pillars[1].branch;
  const pairHit = (list, a, b) => list.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  return {
    clashDay: pairHit(BRANCH_CHONG, branch, dayBranch),
    clashMonth: pairHit(BRANCH_CHONG, branch, monthBranch),
    combineDay: pairHit(BRANCH_HE, branch, dayBranch)
  };
}

export function computeBazi(input) {
  const { y, m, d, h, mi } = input;
  if (!Number.isInteger(y) || y < 1900 || y > 2100) {
    throw new Error("年份超出支持范围（1900–2100），请重新填写出生年份");
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(d) || d < 1 || d > 31 ||
    dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) {
    throw new Error("公历日期无效，请检查出生年月日是否正确");
  }
  const refSource = input.refDate ? new Date(input.refDate) : new Date();
  const refDate = Number.isNaN(refSource.getTime()) ? new Date() : refSource;
  const refYear = refDate.getFullYear();
  const refMonth = refDate.getMonth() + 1;
  const genderKey = input.gender === "female" ? Gender.WOMAN : Gender.MAN;
  const longitude = input.longitude != null ? input.longitude : 120;
  const ziHourSect = input.ziHourSect === 2 ? 2 : 1;
  let stdTime = { y, m, d, h, mi, s: input.s || 0 };
  const dstIn = isInDST(stdTime);
  const dstApplied = dstIn && input.dstEnabled !== false;
  if (dstApplied) stdTime = shiftMinutes(stdTime, -60);
  const trueSolarOn = input.trueSolar !== false;
  const tsr = toTrueSolar(stdTime, longitude);
  const dayTime = trueSolarOn ? tsr.time : stdTime;

  return withProviders(ziHourSect, () => {
    const stdST = toSolarTime(stdTime);
    const dayST = toSolarTime(dayTime);
    const stdEC = stdST.getLunarHour().getEightChar();
    const dayEC = dayST.getLunarHour().getEightChar();
    const cycles = [stdEC.getYear(), stdEC.getMonth(), dayEC.getDay(), dayEC.getHour()];
    const pillars = cycles.map(pillar);
    const dayStem = pillars[2].stem;
    for (const p of pillars) for (const hh of p.hidden) hh.tenGod = tenGod(dayStem, hh.stem);

    const wx = computeWuxing(pillars);
    const strength = strengthOf(pillars[2].stemElement, wx.percent);
    const favorable = favorableOf(pillars[2].stemElement, wx.percent, strength, pillars);
    const special = specialPattern(pillars[2].stemElement, wx.percent, strength, pillars);
    const relations = relationsOf(pillars);

    const cl = ChildLimit.fromSolarTime(stdST, genderKey);
    const startTime = cl.getEndTime();
    const childLimit = {
      forward: cl.isForward(),
      years: cl.getYearCount(), months: cl.getMonthCount(), days: cl.getDayCount(),
      hours: cl.getHourCount(), minutes: cl.getMinuteCount(),
      startDate: `${startTime.getYear()}-${String(startTime.getMonth()).padStart(2, "0")}-${String(startTime.getDay()).padStart(2, "0")}`,
      startAge: cl.getStartAge(),
      label: "起运算法：tyme 默认（精确到分钟）"
    };

    const dayun = [];
    let df = cl.getStartDecadeFortune();
    for (let i = 0; i < 10; i++) {
      const gz = df.getSixtyCycle().toString();
      const stem = gz[0], branch = gz[1];
      dayun.push({
        index: i + 1, startAge: df.getStartAge(), endAge: df.getEndAge(),
        ganzhi: gz, stem, branch,
        stemElement: STEM_ELEMENT[stem], branchElement: BRANCH_ELEMENT[branch],
        stemTenGod: tenGod(dayStem, stem), branchTenGod: tenGod(dayStem, MAIN_QI[branch]),
        ...relationFlags(branch, pillars),
        score: scoreCycle(gz, favorable, pillars)
      });
      df = df.next(1);
    }

    const currentAge = refYear - y + 1;
    let currentDayun = { age: currentAge, status: "before", stepIndex: null, remainingYears: null, isTransition: false };
    const hitDayun = dayun.find((d) => currentAge >= d.startAge && currentAge <= d.endAge);
    if (hitDayun) {
      const remaining = hitDayun.endAge - currentAge + 1;
      currentDayun = { age: currentAge, status: "active", stepIndex: hitDayun.index, remainingYears: remaining, isTransition: remaining <= 2 };
    } else if (currentAge > dayun[dayun.length - 1].endAge) {
      currentDayun = { age: currentAge, status: "after", stepIndex: null, remainingYears: 0, isTransition: false };
    }

    const baseYear = Math.max(refYear, y);
    const liunian = [];
    for (let i = 0; i < 10; i++) {
      const year = baseYear + i;
      const gz = SixtyCycleYear.fromYear(year).getSixtyCycle().toString();
      const stem = gz[0], branch = gz[1];
      liunian.push({
        year, age: year - y + 1, ganzhi: gz, stem, branch,
        stemElement: STEM_ELEMENT[stem], branchElement: BRANCH_ELEMENT[branch],
        stemTenGod: tenGod(dayStem, stem), branchTenGod: tenGod(dayStem, MAIN_QI[branch]),
        ...relationFlags(branch, pillars),
        score: scoreCycle(gz, favorable, pillars),
        isCurrent: year === refYear
      });
    }

    const liuyue = [];
    for (let i = 0; i < 12; i++) {
      const seq = refYear * 12 + (refMonth - 1) + i;
      const yy = Math.floor(seq / 12);
      const mm = (seq % 12) + 1;
      const mST = SolarTime.fromYmdHms(yy, mm, 15, 12, 0, 0);
      const gz = mST.getLunarHour().getEightChar().getMonth().toString();
      const stem = gz[0], branch = gz[1];
      liuyue.push({
        year: yy, month: mm, label: `${yy}年${mm}月`, shortLabel: `${mm}月`,
        ganzhi: gz, stem, branch,
        stemElement: STEM_ELEMENT[stem], branchElement: BRANCH_ELEMENT[branch],
        stemTenGod: tenGod(dayStem, stem), branchTenGod: tenGod(dayStem, MAIN_QI[branch]),
        ...relationFlags(branch, pillars),
        score: scoreCycle(gz, favorable, pillars),
        isCurrent: yy === refYear && mm === refMonth
      });
    }

    const lunar = solarToLunar(dayTime);
    const termMin = minutesToNearestTerm(stdTime);
    const ziMin = minutesToZiBoundary(dayTime);
    const calendarInfo = {
      solar: { y, m, d, h, mi },
      stdTime: fmt(stdTime),
      trueSolarTime: fmt(dayTime),
      dayTimeBasis: trueSolarOn ? "真太阳时" : "标准北京时间",
      trueSolarOffsetMin: Math.round(tsr.offset * 10) / 10,
      dst: { inRange: dstIn, applied: dstApplied },
      lunar: { y: lunar.y, m: lunar.m, d: lunar.d, isLeap: lunar.isLeap, text: lunar.name },
      termMinutes: Math.round(termMin * 10) / 10,
      ziMinutes: Math.round(ziMin * 10) / 10,
      critical: termMin < 5 || ziMin < 5
    };

    const auditTrail = [
      { title: "时间口径", detail: `年柱、月柱、起运用标准北京时间 ${fmt(stdTime)}；日柱、时柱用${trueSolarOn ? "真太阳时" : "标准北京时间"} ${fmt(dayTime)}。` },
      { title: "夏令时", detail: dstIn ? (dstApplied ? "出生时刻落在 1986–1991 法定夏令时区间，已扣 60 分钟。" : "落在夏令时区间，但用户关闭了自动校正。") : "出生时刻不在 1986–1991 夏令时区间。" },
      { title: "真太阳时", detail: `经度 ${longitude}°，经度差 ${(trueSolarOn ? Math.round(tsr.offset * 10) / 10 : 0)} 分钟（经度偏移 + 均时差）。` },
      { title: "五行权重", detail: "四天干各 1.0；四地支按藏干拆分合计 1.0，月支 ×2.0；总分 9.0，归一化百分比。" },
      { title: "身强弱", detail: `同党（比劫+印）占比 S=${strength.score.toFixed(2)}%，判为「${strength.label}」${strength.critical ? "，接近阈值（临界）" : ""}。` },
      { title: "喜用神", detail: `${favorable.mode}：用神 ${favorable.yong}，喜神 ${favorable.xi || "—"}，忌神 ${favorable.ji}，闲神 ${favorable.xian.join("、")}。` },
      { title: "起运", detail: `${childLimit.forward ? "顺" : "逆"}排，${childLimit.years} 年 ${childLimit.months} 月 ${childLimit.days} 天后起运（${childLimit.startDate}）。` },
      { title: "大运/流年评分", detail: "基础 50；天干用神 +20 / 喜神 +10 / 忌神 −20；地支本气减半；与原局日支或月支六冲每处 −10，截断 0–100。" },
      { title: "阶段运势预测", detail: "流月/流年基于 tyme4ts 节气干支，沿用同一套确定性喜用神评分规则（基础 50 + 天干/地支喜忌 + 冲合关系），无随机数。" },
      { title: "特殊格局", detail: special.cong ? "日主极弱且地支无根，结构上呈从格倾向（不翻转喜忌）。" : special.zhuan ? "日主极强且月支本气同党，结构上呈专旺倾向（不翻转喜忌）。" : "未触发从格/专旺结构提示。" }
    ];

    return {
      input,
      pillars: pillars.map((p, i) => ({ ...p, name: PILLAR_NAMES[i], tenGod: i === 2 ? "日主" : tenGod(dayStem, p.stem) })),
      dayMaster: { stem: dayStem, element: pillars[2].stemElement },
      wuxing: wx,
      strength,
      favorable,
      special,
      relations,
      childLimit,
      dayun,
      currentDayun,
      liunian,
      liuyue,
      calendarInfo,
      auditTrail
    };
  });
}

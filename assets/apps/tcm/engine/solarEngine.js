import { SOLAR_TERM_DATA } from "../data/solarTerms.js?v=3";

const { names, table, info, care, shichen } = SOLAR_TERM_DATA;
const RAD = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;

function solarLon(jd) {
  const T = (jd - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * RAD;
  const C =
    (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) +
    (0.019993 - 0.000101 * T) * Math.sin(2 * M) +
    0.000289 * Math.sin(3 * M);
  const omega = (125.04 - 1934.136 * T) * RAD;
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin(omega));
}

function calcTermDay(year, index) {
  const target = norm(285 + 15 * index);
  let jd = 2451545 + (Date.UTC(year, 0, 6) / 86400000 - 10957.5) + index * 15.2184;
  for (let k = 0; k < 10; k++) {
    const d = ((target - solarLon(jd) + 540) % 360) - 180;
    jd += d / 0.98564736;
  }
  return new Date((jd - 2440587.5) * 86400000 + 8 * 3600000).getUTCDate();
}

function termDay(year, index) {
  if (table[year]) return table[year][index];
  return calcTermDay(year, index);
}

function termMonth(index) {
  return Math.floor(index / 2) + 1;
}

function termDate(year, index) {
  return new Date(year, termMonth(index) - 1, termDay(year, index));
}

export function getSolarTerm(date = new Date()) {
  const d = date instanceof Date && !isNaN(date) ? date : new Date();
  const y = d.getFullYear();
  let current = { name: names[23], index: 23, year: y - 1, date: termDate(y - 1, 23) };
  for (let i = 0; i < 24; i++) {
    const td = termDate(y, i);
    if (d >= td) current = { name: names[i], index: i, year: y, date: td };
    else break;
  }
  let nextIndex = current.index + 1;
  let nextYear = current.year;
  if (nextIndex > 23) {
    nextIndex = 0;
    nextYear += 1;
  }
  const nextDate = termDate(nextYear, nextIndex);
  const nextTermDays = Math.max(0, Math.ceil((nextDate - d) / 86400000));
  const season = info[current.name] ? info[current.name].season : "春";
  return {
    name: current.name,
    index: current.index,
    date: current.date,
    season,
    tip: (info[current.name] && info[current.name].tip) || "",
    nextName: names[nextIndex],
    nextTermDays,
  };
}

export function getShichen(date = new Date()) {
  const d = date instanceof Date && !isNaN(date) ? date : new Date();
  const h = d.getHours();
  const idx = h >= 23 || h < 1 ? 0 : Math.floor((h + 1) / 2);
  const [name, range, meridian] = shichen[idx];
  return { name, range, meridian, index: idx };
}

const CONSTITUTION_PLAN = {
  pinghe: { foods: ["山药", "小米", "时令蔬果"], tea: "陈皮山楂茶", acupoint: "st36" },
  qixu: { foods: ["山药", "大枣", "小米"], tea: "黄芪红枣茶", acupoint: "st36" },
  yangxu: { foods: ["核桃仁", "生姜"], tea: "生姜红枣茶", acupoint: "ki3" },
  yinxu: { foods: ["银耳", "百合", "梨"], tea: "麦冬玉竹茶", acupoint: "ki3" },
  tanshi: { foods: ["薏苡仁", "赤小豆", "冬瓜"], tea: "陈皮茯苓茶", acupoint: "sp9" },
  shire: { foods: ["绿豆", "冬瓜", "苦瓜适量"], tea: "菊花金银花茶", acupoint: "li11" },
  xueyu: { foods: ["山楂", "黑木耳"], tea: "玫瑰花山楂茶", acupoint: "sp10" },
  qiyu: { foods: ["佛手", "陈皮"], tea: "玫瑰花佛手茶", acupoint: "lr3" },
  tebing: { foods: ["山药", "大枣", "小米"], tea: "黄芪防风茶（少量）", acupoint: "st36" },
};

export function getDailyGuidance(date = new Date(), primaryConstitution = "pinghe") {
  const term = getSolarTerm(date);
  const shi = getShichen(date);
  const seasonCare = care[term.season] || care["春"];
  const plan = CONSTITUTION_PLAN[primaryConstitution] || CONSTITUTION_PLAN.pinghe;
  const foods = Array.from(new Set([...plan.foods, ...seasonCare.foods]));
  return {
    solarTerm: term.name,
    solarTermIndex: term.index,
    season: term.season,
    nextName: term.nextName,
    nextTermDays: term.nextTermDays,
    shichen: shi.name,
    shichenRange: shi.range,
    meridian: shi.meridian,
    diet: { foods, tea: plan.tea },
    teaRef: seasonCare.tea,
    acupointRef: plan.acupoint || seasonCare.acupoint,
    tip: `${seasonCare.tip}${term.tip}`,
  };
}

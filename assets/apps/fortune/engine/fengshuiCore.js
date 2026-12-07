import { solarTermTime } from "./solarTime.js?v=6";
const PALACE_ORDER = ["乾", "坎", "艮", "震", "巽", "离", "坤", "兑"];
const PALACE_INFO = {
  乾: { num: 6, direction: "西北", angle: 315, type: "西四命" },
  坎: { num: 1, direction: "正北", angle: 0, type: "东四命" },
  艮: { num: 8, direction: "东北", angle: 45, type: "西四命" },
  震: { num: 3, direction: "正东", angle: 90, type: "东四命" },
  巽: { num: 4, direction: "东南", angle: 135, type: "东四命" },
  离: { num: 9, direction: "正南", angle: 180, type: "东四命" },
  坤: { num: 2, direction: "西南", angle: 225, type: "西四命" },
  兑: { num: 7, direction: "正西", angle: 270, type: "西四命" }
};
const NUM_TO_PALACE = { 1: "坎", 2: "坤", 3: "震", 4: "巽", 6: "乾", 7: "兑", 8: "艮", 9: "离" };
const YOU_NIAN = {
  乾: "乾六天五祸绝延生",
  坎: "坎五天生延绝祸六",
  艮: "艮六绝祸生延天五",
  震: "震延生祸绝五天六",
  巽: "巽天五六祸生绝延",
  离: "离六五绝延祸生天",
  坤: "坤天延绝生祸五六",
  兑: "兑生祸延绝六五天"
};
const STAR = { 生: "生气", 天: "天医", 延: "延年", 伏: "伏位", 祸: "祸害", 六: "六煞", 五: "五鬼", 绝: "绝命" };
export const LUCKY_STARS = ["生气", "天医", "延年", "伏位"];
export const UNLUCKY_STARS = ["祸害", "六煞", "五鬼", "绝命"];
const STAR_MEANING = {
  生气: "事业与活力，宜书桌、办公位、常活动区域",
  天医: "健康与睡眠，宜卧室、床头、休息区",
  延年: "感情与人际，宜主卧、客厅交流区",
  伏位: "稳健与静思，宜书房、打坐与长期学习位",
  祸害: "易招口舌小耗，宜储物、过道，少长期停留",
  六煞: "易扰情绪人际，宜卫浴、杂物间，忌床头",
  五鬼: "易生变动是非，宜储物，忌工位正对",
  绝命: "冲击与消耗最大，宜卫浴、储物，忌长期坐卧"
};
const COLOR = {
  木: { palette: "青绿、原木色、棉麻", items: "绿植、木质家具、竹帘" },
  火: { palette: "红、橙、暖紫", items: "暖光灯、红色软装、香薰" },
  土: { palette: "米黄、咖啡、陶土色", items: "陶瓷、石材、大地色地毯" },
  金: { palette: "白、金、银、浅灰", items: "金属摆件、浅色墙面、圆形饰品" },
  水: { palette: "深蓝、黑、灰蓝", items: "水景、鱼缸、深色玻璃" }
};
export function mingGua(year, gender) {
  const r = ((year - 1) % 9) + 1;
  let n = gender === "female" ? ((r + 4) % 9 || 9) : ((11 - r) % 9 || 9);
  let note = "";
  if (n === 5) {
  if (gender === "female") { n = 8; note = "女命得 5，按《八宅明镜》寄艮（8）"; }
  else { n = 2; note = "男命得 5，按《八宅明镜》寄坤（2）"; }
  }
  const palace = NUM_TO_PALACE[n];
  return { year, r, n, palace, ...PALACE_INFO[palace], note };
}
export function lifeYearOf(ymd) {
  const { y, m, d, h = 12, mi = 0 } = ymd;
  const lichun = solarTermTime(y, "立春");
  const birth = Date.UTC(y, m - 1, d, h, mi, 0);
  const lc = Date.UTC(lichun.y, lichun.m - 1, lichun.d, lichun.h, lichun.mi, lichun.s || 0);
  return birth < lc ? y - 1 : y;
}
export function starMapOf(palace) {
  const line = YOU_NIAN[palace];
  const idx = PALACE_ORDER.indexOf(palace);
  const rotated = [...PALACE_ORDER.slice(idx), ...PALACE_ORDER.slice(0, idx)];
  const map = {};
  for (let i = 0; i < 8; i++) {
  const p = rotated[i];
  const star = i === 0 ? "伏位" : STAR[line[i]];
  map[star] = { palace: p, direction: PALACE_INFO[p].direction, angle: PALACE_INFO[p].angle, num: PALACE_INFO[p].num, type: PALACE_INFO[p].type, meaning: STAR_MEANING[star] };
  }
  return map;
}
export function computeFengshui(bazi) {
  const input = bazi.input || {};
  const gender = input.gender === "female" ? "female" : "male";
  const year = lifeYearOf(input);
  const gua = mingGua(year, gender);
  const stars = starMapOf(gua.palace);
  const element = bazi.favorable.yong;
  const color = COLOR[element];
  const lucky = LUCKY_STARS.map((s) => ({ star: s, ...stars[s] }));
  const unlucky = UNLUCKY_STARS.map((s) => ({ star: s, ...stars[s] }));
  const advice = {
  office: `${stars.生气.direction}（生气方）适合书桌或办公位，桌面向此方更利于专注和事业推进。`,
  sleep: `${stars.天医.direction}（天医方）适合卧室与床头，睡眠浅的人优先把床头靠向此方。`,
  love: `${stars.延年.direction}（延年方）适合主卧与客厅交流区，利于关系稳定与人际和合。`,
  steady: `${stars.伏位.direction}（伏位）适合书房、长期学习与静思，能稳住节奏。`,
  avoid: `${stars.绝命.direction}（绝命）、${stars.五鬼.direction}（五鬼）不宜长期坐卧，可作储物、卫浴或过道。`,
  color: `喜用五行为「${element}」，幸运色系为${color.palette}，可搭配${color.items}；不必全屋改色，局部软装即可。`
  };
  return {
  method: "《八宅明镜》命卦公式（以立春为界）",
  year, gender: gender === "female" ? "女" : "男", gua,
  type: gua.type,
  stars, lucky, unlucky,
  element, color, advice,
  summary: `${gua.year} 年命理年（立春为界），${gender === "female" ? "女" : "男"}命本命卦为 ${gua.palace}（${gua.n}，${gua.type}）；四吉方：${lucky.map((x) => x.star + x.direction).join("、")}。`
  };
}

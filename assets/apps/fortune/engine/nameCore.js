import kangxiGroups from "../data/kangxi.js?v=9";
import { ELEMENTS, GENERATES, CONTROLS } from "./baziCore.js?v=9";

/* 一简多繁姓氏本字康熙笔画修正表（避免简转繁把姓氏转成同形异义词，如 占→佔、范→範、余→餘） */
export const SURNAME_KANGXI = {
  占: [5, "土"], 范: [11, "木"], 余: [7, "金"], 于: [3, "火"],
  郁: [13, "火"], 后: [6, "土"], 丰: [4, "火"], 干: [3, "火"],
  台: [5, "土"], 游: [13, "水"]
};
export const COMPOUND_SURNAMES = [
  "欧阳", "太史", "端木", "上官", "司马", "东方", "独孤", "南宫", "万俟", "闻人",
  "夏侯", "诸葛", "尉迟", "公羊", "赫连", "澹台", "皇甫", "宗政", "濮阳", "公冶",
  "太叔", "申屠", "公孙", "慕容", "仲孙", "钟离", "长孙", "宇文", "司徒", "鲜于",
  "司空", "闾丘", "子车", "亓官", "司寇", "巫马", "公西", "颛孙", "壤驷", "公良",
  "漆雕", "乐正", "宰父", "谷梁", "拓跋", "夹谷", "轩辕", "令狐", "段干", "百里",
  "呼延", "东郭", "南门", "羊舌", "微生", "公户", "公玉", "公仪", "梁丘", "公仲",
  "公上", "公门", "公山", "公坚", "左丘", "公伯", "西门", "公祖", "第五", "公乘",
  "贯丘", "公皙", "南荣", "东里", "东宫", "仲长", "子书", "子桑", "即墨", "达奚",
  "褚师", "吴铭", "纳兰", "归海", "刘付"
];
const KANGXI = {};
for (const el of Object.keys(kangxiGroups)) {
  for (const s of Object.keys(kangxiGroups[el])) {
  for (const ch of kangxiGroups[el][s]) KANGXI[ch] = { strokes: +s, element: el };
  }
}
export function kangxiOf(char, custom = {}) {
  if (custom && custom[char]) {
  const v = custom[char];
  return { strokes: +v.strokes, element: v.element, source: "手动校准" };
  }
  const hit = KANGXI[char];
  if (hit) return { ...hit, source: "康熙字库" };
  return null;
}
export function gridElement(num) {
  const d = num % 10;
  if (d === 1 || d === 2) return "木";
  if (d === 3 || d === 4) return "火";
  if (d === 5 || d === 6) return "土";
  if (d === 7 || d === 8) return "金";
  return "水";
}
export function splitName(fullName) {
  const name = String(fullName || "").replace(/\s+/g, "");
  const two = name.slice(0, 2);
  const isCompound = name.length >= 3 && COMPOUND_SURNAMES.includes(two);
  const surname = isCompound ? two : name.slice(0, 1);
  return { name, surname, given: name.slice(surname.length), isCompound };
}
function relationScore(a, b) {
  if (a === b) return 78;
  if (GENERATES[a] === b || GENERATES[b] === a) return 92;
  if (CONTROLS[a] === b || CONTROLS[b] === a) return 46;
  return 60;
}
export function analyzeName(fullName, bazi, custom = {}) {
  const { name, surname, given, isCompound } = splitName(fullName);
  if (!name || !given) {
  return { valid: false, message: "请输入完整姓名（姓 + 名，至少 2 个字）" };
  }
  const surnameLen = [...surname].length;
  const chars = [...name].map((ch, idx) => {
    const c = custom && custom[ch];
    if (c && Number.isFinite(+c.strokes) && +c.strokes > 0) {
      return { char: ch, strokes: Math.round(+c.strokes), element: c.element || gridElement(Math.round(+c.strokes)), source: "手动校准" };
    }
    if (idx < surnameLen && SURNAME_KANGXI[ch]) {
      const [strokes, element] = SURNAME_KANGXI[ch];
      return { char: ch, strokes, element, source: "姓氏本字" };
    }
    return { char: ch, ...(kangxiOf(ch, custom) || { strokes: 0, element: "?", source: "未知" }) };
  });
  const unknownChars = chars.filter((c) => !c.strokes).map((c) => c.char);
  if (unknownChars.length) {
  return { valid: false, unknownChars, chars, message: "有生僻字未收录，请手动校准笔画与五行。" };
  }
  const sIdx = chars.slice(0, surnameLen);
  const gIdx = chars.slice(surnameLen);
  const s1 = sIdx[0].strokes;
  const s2 = sIdx.length > 1 ? sIdx[1].strokes : 0;
  const surSum = sIdx.reduce((a, c) => a + c.strokes, 0);
  const g1 = gIdx[0].strokes;
  const givenSum = gIdx.reduce((a, c) => a + c.strokes, 0);
  const gRest = givenSum - g1;
  let tian, ren, di, wai, zong;
  if (isCompound && gIdx.length === 1) {
    tian = surSum; ren = s2 + g1; di = g1 + 1; wai = s1 + 1;
  } else if (isCompound && gIdx.length >= 2) {
    tian = surSum; ren = s2 + g1; di = givenSum; wai = s1 + gRest;
  } else if (!isCompound && gIdx.length === 1) {
    tian = s1 + 1; ren = s1 + g1; di = g1 + 1; wai = 2;
  } else {
    tian = s1 + 1; ren = s1 + g1; di = givenSum; wai = gRest + 1;
  }
  zong = surSum + givenSum;
  const grids = {
  tian: { num: tian, element: gridElement(tian), label: "天格" },
  ren: { num: ren, element: gridElement(ren), label: "人格" },
  di: { num: di, element: gridElement(di), label: "地格" },
  wai: { num: wai, element: gridElement(wai), label: "外格" },
  zong: { num: zong, element: gridElement(zong), label: "总格" }
  };
  const sancai = [grids.tian.element, grids.ren.element, grids.di.element];
  const sancaiBase = (relationScore(sancai[0], sancai[1]) + relationScore(sancai[1], sancai[2])) / 2;
  const fav = bazi && bazi.favorable ? bazi.favorable : { yong: null, xi: null, ji: null };
  const favHit = sancai.filter((e) => e === fav.yong || e === fav.xi).length;
  const sancaiScore = Math.max(0, Math.min(100, Math.round(sancaiBase + favHit * 3)));
  let match = 50;
  for (const g of Object.values(grids)) {
  if (g.element === fav.yong) match += 12;
  else if (g.element === fav.xi) match += 8;
  else if (g.element === fav.ji) match -= 10;
  }
  for (const c of gIdx) {
  if (c.element === fav.yong) match += 6;
  else if (c.element === fav.xi) match += 4;
  else if (c.element === fav.ji) match -= 5;
  }
  match = Math.max(0, Math.min(100, match));
  const score = Math.round(match * 0.55 + sancaiScore * 0.45);
  const level = score >= 80 ? "相得益彰" : score >= 65 ? "补益良好" : score >= 50 ? "平稳可用" : score >= 35 ? "略需调和" : "侧重结构";
  return {
  valid: true,
  name, surname, given, isCompound, chars,
  grids, sancai, sancaiScore, match, score, level,
  auditTrail: [
  { title: "笔画口径", detail: "康熙笔画：繁体计画（简转繁）+ 部首原字笔画（如氵按水 4 画、艹按艸 6 画、辶按辵 7 画）。" },
  { title: "复姓识别", detail: isCompound ? `识别为复姓「${surname}」。` : "按单姓计算。" },
  { title: "五格", detail: `天格 ${tian} / 人格 ${ren} / 地格 ${di} / 外格 ${wai} / 总格 ${zong}。` },
  { title: "三才", detail: `${sancai.join("·")}，按五行生克得 ${sancaiScore} 分。` },
  { title: "补益匹配", detail: `八字用神 ${fav.yong || "—"}、喜神 ${fav.xi || "—"}、忌神 ${fav.ji || "—"}；五格与名字五行匹配得 ${match} 分。` },
  { title: "综合", detail: `姓名综合分 ${score}（三才 45% + 补益 55%）。` }
  ]
  };
}

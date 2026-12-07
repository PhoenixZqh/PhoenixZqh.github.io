import { RAW_HEXAGRAMS as RAW } from "../data/hexagrams.js?v=8";
export const TRIGRAMS = {
  乾: { num: 1, bits: "111", symbol: "☰", nature: "天" },
  兑: { num: 2, bits: "011", symbol: "☱", nature: "泽" },
  离: { num: 3, bits: "101", symbol: "☲", nature: "火" },
  震: { num: 4, bits: "001", symbol: "☳", nature: "雷" },
  巽: { num: 5, bits: "110", symbol: "☴", nature: "风" },
  坎: { num: 6, bits: "010", symbol: "☵", nature: "水" },
  艮: { num: 7, bits: "100", symbol: "☶", nature: "山" },
  坤: { num: 8, bits: "000", symbol: "☷", nature: "地" }
};
export const NUM_TO_TRIGRAM = Object.fromEntries(Object.entries(TRIGRAMS).map(([k, v]) => [v.num, { name: k, ...v }]));
export const HEXAGRAMS = RAW.map(([n, name, upper, lower, judgment, plain, advice]) => {
  const bits = TRIGRAMS[upper].bits + TRIGRAMS[lower].bits;
  return {
  n, name, upper, lower, bits,
  symbol: String.fromCodePoint(0x4dc0 + n - 1),
  upperNature: TRIGRAMS[upper].nature,
  lowerNature: TRIGRAMS[lower].nature,
  judgment, plain, advice
  };
});
export const BY_BITS = Object.fromEntries(HEXAGRAMS.map((h) => [h.bits, h]));
const BRANCH_NUM = { 子: 1, 丑: 2, 寅: 3, 卯: 4, 辰: 5, 巳: 6, 午: 7, 未: 8, 申: 9, 酉: 10, 戌: 11, 亥: 12 };
function guaFromNumbers(upperNum, lowerNum, yao, title) {
  const upper = NUM_TO_TRIGRAM[upperNum];
  const lower = NUM_TO_TRIGRAM[lowerNum];
  const ben = BY_BITS[upper.bits + lower.bits];
  const flipAt = 6 - yao;
  const flipped = ben.bits.slice(0, flipAt) + (ben.bits[flipAt] === "1" ? "0" : "1") + ben.bits.slice(flipAt + 1);
  const changed = BY_BITS[flipped];
  return { title, yao, upper: upper.name, lower: lower.name, ben, changed };
}
export function computeYijing(bazi, refDate) {
  const lunar = bazi.calendarInfo.lunar;
  const yearZhiNum = BRANCH_NUM[bazi.pillars[0].branch];
  const hourZhiNum = BRANCH_NUM[bazi.pillars[3].branch];
  const lunarMonth = lunar.m;
  const lunarDay = lunar.d;
  const upperSum = yearZhiNum + lunarMonth + lunarDay;
  const lowerSum = upperSum + hourZhiNum;
  const upperNum = upperSum % 8 || 8;
  const lowerNum = lowerSum % 8 || 8;
  const yao = lowerSum % 6 || 6;
  const main = guaFromNumbers(upperNum, lowerNum, yao, "本命卦");
  const ref = refDate ? new Date(refDate) : new Date();
  const refYear = Number.isNaN(ref.getTime()) ? new Date().getFullYear() : ref.getFullYear();
  const valueBranch = bazi.liunian.find((x) => x.year === refYear)?.branch || bazi.liunian[0].branch;
  const vyNum = BRANCH_NUM[valueBranch];
  const vUpper = (vyNum + lunarMonth + lunarDay) % 8 || 8;
  const vLower = (vyNum + lunarMonth + lunarDay + hourZhiNum) % 8 || 8;
  const vYao = (vyNum + lunarMonth + lunarDay + hourZhiNum) % 6 || 6;
  const valueYear = { year: refYear, ...guaFromNumbers(vUpper, vLower, vYao, "今年值年卦") };
  return {
  method: "《梅花易数》先天时间起卦法",
  inputs: { yearZhiNum, lunarMonth, lunarDay, hourZhiNum },
  main,
  valueYear,
  summary: `${main.ben.symbol} ${main.ben.name} 之第 ${main.yao} 爻，变 ${main.changed.symbol} ${main.changed.name}；今年值年卦 ${valueYear.ben.symbol} ${valueYear.ben.name}。`
  };
}

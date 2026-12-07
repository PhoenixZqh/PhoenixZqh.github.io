/* 四维客观推演：健康 / 财富 / 事业 / 婚姻（ESM，确定性因子驱动） */
import { ELEMENTS, GENERATED_BY, CONTROLS, CONTROLLED_BY } from "./baziCore.js?v=4";

const LEVELS = [
  [80, "结构顺遂"], [65, "较为稳健"], [50, "平衡发展"], [35, "需要调和"], [0, "宜稳中求进"]
];

function levelOf(score) {
  return LEVELS.find(([min]) => score >= min)[1];
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

function dimScore(base, bazi, nameScore, extra = 0) {
  return clamp(base + extra + (nameScore ? (nameScore - 50) * 0.08 : 0));
}

export function buildReport(bazi, nameResult) {
  const pct = bazi.wuxing.percent;
  const dayEl = bazi.dayMaster.element;
  const strength = bazi.strength;
  const strong = strength.label === "偏强" || strength.label === "极强";
  const weak = strength.label === "偏弱" || strength.label === "极弱";
  const nameScore = nameResult && nameResult.valid ? nameResult.score : 0;
  const clashes = bazi.relations.filter((r) => r.type === "地支六冲");
  const dayClash = clashes.filter((r) => r.positions.includes("日柱"));
  const maxPct = Math.max(...ELEMENTS.map((e) => pct[e]));
  const weakest = [...ELEMENTS].sort((a, b) => pct[a] - pct[b])[0];
  const strongest = [...ELEMENTS].sort((a, b) => pct[b] - pct[a])[0];
  const balance = 100 - maxPct;

  const wealthEl = CONTROLS[dayEl];
  const officerEl = CONTROLLED_BY[dayEl];
  const resourceEl = GENERATED_BY[dayEl];

  // 健康：五行均衡 + 冲克扰动
  const healthScore = dimScore(62 + balance * 0.18 - clashes.length * 2, bazi, nameScore);
  const health = {
    score: healthScore,
    levelLabel: levelOf(healthScore),
    tags: ["五行均衡", weakest + "偏弱", clashes.length ? "冲克扰动" : "结构平稳"],
    baziEvidence: [
      `五行占比：木 ${pct.木.toFixed(1)}% · 火 ${pct.火.toFixed(1)}% · 土 ${pct.土.toFixed(1)}% · 金 ${pct.金.toFixed(1)}% · 水 ${pct.水.toFixed(1)}%`,
      `最旺 ${strongest} ${pct[strongest].toFixed(1)}%，最弱 ${weakest} ${pct[weakest].toFixed(1)}%；地支六冲 ${clashes.length} 处。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名补益分 ${nameResult.score}，三才 ${nameResult.sancai.join("·")}` : "未填写姓名，仅按八字分析",
    objectiveAnalysis: `五行分布${balance > 45 ? "较为均衡" : "集中度较高"}。传统命理把「${weakest}」偏弱视为需要照拂的方向，可理解为作息、饮食与运动结构中相应维度的提醒；地支冲克${clashes.length ? "较多，节律上宜留缓冲" : "较少，整体节律较稳"}。`,
    actionableTips: [
      `日常可适度增加与「${weakest}」相关的生活元素（颜色、饮食、运动类型任选其一，不必叠加）。`,
      "保持固定作息与年度体检，把体质变化交给医学指标判断。",
      clashes.length ? "冲克较多时，避免长期高强度透支，安排恢复期。" : "维持现有节律即可，不必额外进补。"
    ],
    boundaryNote: "健康部分为传统五行结构的 symbolic 描述，不构成医学诊断或治疗建议。"
  };

  // 财富：财星占比 + 身强能否任财
  const wealthBase = 52 + pct[wealthEl] * 0.8 + (strong ? 8 : weak ? -6 : 2) - clashes.length * 1.5;
  const wealthScore = dimScore(wealthBase, bazi, nameScore);
  const wealth = {
    score: wealthScore,
    levelLabel: levelOf(wealthScore),
    tags: ["财星 " + wealthEl, strong ? "身强任财" : weak ? "宜先固本" : "中和取稳"],
    baziEvidence: [
      `日主 ${bazi.dayMaster.stem}${dayEl}，财星为「${wealthEl}」，占比 ${pct[wealthEl].toFixed(1)}%。`,
      `身强弱：${strength.label}（同党 ${strength.score.toFixed(1)}%）。`
    ],
    nameFactor: nameResult && nameResult.valid ? `五格五行与用神匹配度 ${nameResult.match}` : "未填写姓名",
    objectiveAnalysis: `财星「${wealthEl}」在原局占 ${pct[wealthEl].toFixed(1)}%，${pct[wealthEl] >= 18 ? "资源信号较明显" : "资源信号偏平"}；日主${strength.label}，${strong ? "传统口径认为可承载较多机会，但仍需控制杠杆" : weak ? "传统口径主张先稳固现金流，再谈扩张" : "适合稳健配置、分散风险"}。`,
    actionableTips: [
      "把收入分为日常、储备、长期三档，比例按家庭责任调整。",
      "任何投资先看最大回撤与流动性，不用单一信号做决策。",
      "年度复盘一次资产结构，避免情绪化追涨杀跌。"
    ],
    boundaryNote: "财富部分不构成投资建议，市场结果由宏观与个人决策共同决定。"
  };

  // 事业：官杀与印星结构
  const careerBase = 54 + (pct[officerEl] + pct[resourceEl]) * 0.42 + (strength.critical ? -2 : 2);
  const careerScore = dimScore(careerBase, bazi, nameScore);
  const career = {
    score: careerScore,
    levelLabel: levelOf(careerScore),
    tags: ["官杀 " + officerEl, "印星 " + resourceEl, bazi.special.zhuan ? "专旺结构" : bazi.special.cong ? "从格倾向" : "常规扶抑"],
    baziEvidence: [
      `官杀五行「${officerEl}」占 ${pct[officerEl].toFixed(1)}%，印星「${resourceEl}」占 ${pct[resourceEl].toFixed(1)}%。`,
      `喜用：用神 ${bazi.favorable.yong}、喜神 ${bazi.favorable.xi || "—"}。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名综合 ${nameResult.score}（${nameResult.level}）` : "未填写姓名",
    objectiveAnalysis: `官杀与印星合计 ${(pct[officerEl] + pct[resourceEl]).toFixed(1)}%，${pct[officerEl] >= pct[resourceEl] ? "外部责任与竞争信号更强" : "学习、资质与支持系统信号更强"}。${bazi.special.cong || bazi.special.zhuan ? "结构提示较集中，适合把长板做深，而非平均用力。" : "结构较常规，适合在稳定赛道中积累可迁移能力。"}`,
    actionableTips: [
      "每年确定一项可验证的硬技能，用作品或证书留痕。",
      `多接触与「${bazi.favorable.yong}」相关的工作环境与协作方式，作为环境调适参考。`,
      "重要选择列清收益、成本、可逆性三项再决定。"
    ],
    boundaryNote: "事业部分为结构性倾向描述，不替代行业研究、能力评估与职业咨询。"
  };

  // 婚姻：配偶星 + 日支关系
  const spouseEl = bazi.input && bazi.input.gender === "female" ? officerEl : wealthEl;
  const dayBranch = bazi.pillars[2].branch;
  const dayHe = bazi.relations.some((r) => r.type === "地支六合" && r.positions.includes("日柱"));
  const marriageBase = 56 + pct[spouseEl] * 0.5 + (dayHe ? 6 : 0) - dayClash.length * 6;
  const marriageScore = dimScore(marriageBase, bazi, nameScore);
  const marriage = {
    score: marriageScore,
    levelLabel: levelOf(marriageScore),
    tags: ["配偶星 " + spouseEl, dayHe ? "日支逢合" : "日支平顺", dayClash.length ? "日支逢冲" : "关系稳定"],
    baziEvidence: [
      `配偶星取「${spouseEl}」，占 ${pct[spouseEl].toFixed(1)}%；日支为「${dayBranch}」。`,
      `日支六合 ${dayHe ? "有" : "无"}，日支六冲 ${dayClash.length} 处。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名人格 ${nameResult.grids.ren.num}（${nameResult.grids.ren.element}）` : "未填写姓名",
    objectiveAnalysis: `配偶星「${spouseEl}」占 ${pct[spouseEl].toFixed(1)}%，${dayClash.length ? "日支逢冲，传统解读偏向关系节奏需要更多沟通与边界协商" : "日支关系较平顺，传统解读偏向稳定经营"}。${dayHe ? "日支逢合，强调黏性与互相支持。" : ""}以上只描述结构倾向，不代表关系结果。`,
    actionableTips: [
      "把重要分歧拆成事实、感受、需求三层再沟通。",
      "保留各自独立空间与共同目标，避免把命理标签当作对方的解释。",
      "涉及重大共同决策时，优先书面确认责任与预期。"
    ],
    boundaryNote: "婚姻部分不预测具体对象或结果，关系的质量取决于双方持续选择。"
  };

  return { health, wealth, career, marriage, order: ["health", "wealth", "career", "marriage"] };
}

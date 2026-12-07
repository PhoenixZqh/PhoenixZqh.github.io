/* 四维大白话解读 + 阶段运势预测（ESM，全部确定性因子驱动，无随机数） */
import { ELEMENTS, GENERATED_BY, CONTROLS, CONTROLLED_BY } from "./baziCore.js?v=5";

const LEVELS = [
  [80, "结构顺遂"], [65, "较为稳健"], [50, "平衡发展"], [35, "需要调和"], [0, "宜稳中求进"]
];
const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));

function levelOf(score) {
  return LEVELS.find(([min]) => score >= min)[1];
}

function dimScore(base, nameScore, extra = 0) {
  return clamp(base + extra + (nameScore ? (nameScore - 50) * 0.08 : 0));
}

const FAMILY = {
  比肩: "比劫", 劫财: "比劫", 食神: "食伤", 伤官: "食伤",
  正财: "财星", 偏财: "财星", 正官: "官杀", 七杀: "官杀",
  正印: "印星", 偏印: "印星"
};
function familyOf(tg) { return FAMILY[tg] || "印星"; }

function godCounts(bazi) {
  const c = { 比劫: 0, 食伤: 0, 财星: 0, 官杀: 0, 印星: 0 };
  for (const p of bazi.pillars) {
    c[familyOf(p.tenGod)] += 1;
    for (const h of p.hidden) c[familyOf(h.tenGod)] += h.weight;
  }
  return c;
}
function dominant(counts, order) {
  return [...order].sort((a, b) => (counts[b] - counts[a]) || (order.indexOf(a) - order.indexOf(b)))[0];
}

const HEALTH_BODY = {
  木: { organ: "肝胆与代谢", signals: "眼睛酸涩、颈肩筋骨发紧、容易憋气上火", check: "肝功能与血脂", tip: "每坐一小时起来伸展，少熬夜，多安排散步或拉伸" },
  火: { organ: "心血管与睡眠", signals: "入睡浅、多梦、心烦急躁、精力大起大落", check: "血压与心率", tip: "睡前一小时远离手机，下午少喝浓咖啡和功能饮料" },
  土: { organ: "脾胃与消化", signals: "胃口忽好忽坏、容易犯困、湿气重、想太多操心", check: "胃肠与血糖", tip: "三餐定时、少吃生冷宵夜，给大脑留出不操心的空档" },
  金: { organ: "呼吸道与皮肤", signals: "咽喉鼻炎、皮肤干燥敏感、换季容易感冒咳嗽", check: "肺功能与过敏原", tip: "换季注意保暖和加湿，规律做有氧，别长期待在烟尘环境" },
  水: { organ: "肾脏泌尿与腰膝", signals: "腰膝酸软、熬夜后恢复慢、手脚偏凉或内分泌波动", check: "肾功能与甲状腺", tip: "保证睡眠、注意腰腹保暖，别靠咖啡硬撑疲劳" }
};

const INDUSTRY = {
  木: "教育、医疗健康、内容传媒、绿色环保",
  火: "AI 与互联网、能源、文化娱乐、餐饮",
  土: "企业管理、咨询、地产基建、实体运营",
  金: "金融、硬件制造、法律合规、精密工程",
  水: "贸易物流、文旅、数据信息、跨区域业务"
};

const ROLE = {
  官杀: "大平台、管理协调、带项目，适合在有规则的环境里担责任",
  印星: "技术研发、考证进修、专业顾问，靠专业深度建立不可替代性",
  食伤: "创意、产品、内容、自由职业，靠表达与作品打开局面",
  比劫: "销售拓展、合伙、一线实战，靠行动力和人脉推进"
};

const PARTNER = {
  正财: "务实顾家、重承诺，会把日子安排得有条理",
  偏财: "爽快大方、有商业头脑，但花钱和社交节奏偏快",
  正官: "责任感强、讲规矩，遇事愿意扛事",
  七杀: "有冲劲、行动快，脾气也比较直",
  食神: "爱聊天、懂生活，重视精神上的舒服",
  伤官: "有才气、表达欲强，喜欢新鲜和浪漫",
  正印: "温和细心、会照顾人，偏安全感型",
  偏印: "想法多、有距离感，重视个人空间",
  比肩: "像朋友一样平等相处，但也容易各执己见",
  劫财: "热情直接、愿意付出，边界感需要一起磨"
};

const MONTH_THEME = {
  比劫: "人际互动变多，合伙与开销要分清楚",
  食伤: "表达与创意顺畅，适合推进作品与副业",
  财星: "财气更集中，适合谈钱、增收和项目结算",
  官杀: "责任与压力并行，稳住节奏比硬扛更重要",
  印星: "学习与沉淀加分，适合考证、复盘和蓄力"
};

const monthLevel = (s) => s >= 70 ? "顺风上扬" : s >= 55 ? "平稳向好" : s >= 40 ? "蓄力稳守" : "偏波动宜保守";

function monthText(m, bazi) {
  const fam = familyOf(m.stemTenGod);
  const good = m.score >= 55;
  const career = m.clashMonth
    ? "工作节奏容易被临时任务打乱，重要沟通留好书面记录"
    : good ? "工作推进相对顺手，关键任务尽量放在本月前半月" : "工作宜按部就班，先把手头事收尾，别同时开太多新坑";
  const wealth = fam === "财星"
    ? (good ? "财气信号活跃，适合谈加薪、结算或小步增收，别一次性押重注" : "有花钱冲动，先分清想要和需要，大额支出隔一天再决定")
    : fam === "比劫"
      ? "人情往来和聚会开销偏多，提前设好本月娱乐预算"
      : good ? "收入以稳为主，适合整理账单、做储蓄和长期配置" : "财运偏平，先守住现金流，别被短期高收益故事带走";
  const love = m.combineDay
    ? "感情互动升温，适合约会、表达心意或把误会说开"
    : m.clashDay
      ? "容易因小事起摩擦，先听完对方再回应，别翻旧账"
      : "感情平稳，规律陪伴比昂贵惊喜更有效";
  const health = m.stemElement === bazi.favorable.ji || m.branchElement === bazi.favorable.ji
    ? `注意${HEALTH_BODY[m.stemElement === bazi.favorable.ji ? m.stemElement : m.branchElement].organ}，别熬夜硬撑`
    : "身体状态整体平稳，保持作息和适量运动即可";
  return { career, wealth, love, health };
}

function monthTips(m) {
  const fam = familyOf(m.stemTenGod);
  const doMap = {
    比劫: "适合见人、谈合作、把资源串起来",
    食伤: "适合输出内容、做方案、推进副业",
    财星: "适合谈钱、结算、做预算和增收计划",
    官杀: "适合处理正事、向上沟通、把责任理清",
    印星: "适合学习、考证、复盘和补短板"
  };
  const avoidMap = {
    比劫: "忌冲动合伙、替人担保和情绪化消费",
    食伤: "忌话说太满、口舌争执和频繁改方向",
    财星: "忌追高、重仓和为了面子买单",
    官杀: "忌硬扛压力、和上级正面冲突",
    印星: "忌只想不做、拖到最后一刻"
  };
  return { doTip: doMap[fam], avoidTip: avoidMap[fam] };
}

function yearTheme(ln) {
  const tg = ln.stemTenGod;
  if (ln.score >= 65) {
    return {
      正财: "正财发力·稳步增收", 偏财: "偏财活跃·副业亮眼",
      正官: "贵人提携·职位进阶", 七杀: "迎难而上·破局突围",
      正印: "学习进修·口碑加分", 偏印: "深耕专长·另辟蹊径",
      食神: "顺心发挥·作品出彩", 伤官: "创意爆发·打破常规",
      比肩: "同行助力·稳健拓展", 劫财: "人脉广开·合作增量"
    }[tg] || "顺风发力·把握窗口";
  }
  if (ln.score < 45) {
    return {
      正财: "收支偏紧·先守后攻", 偏财: "财路波动·忌追高",
      正官: "规矩变严·稳妥应付", 七杀: "压力偏大·以退为进",
      正印: "节奏放慢·修整打底", 偏印: "思虑偏多·防内耗",
      食神: "安稳过渡·不急求成", 伤官: "情绪起伏·管住言行",
      比肩: "竞争加剧·守好主业", 劫财: "开销偏多·严防破耗"
    }[tg] || "偏波动·稳守为先";
  }
  return {
    正财: "正财平稳·踏实攒钱", 偏财: "弹性机会·见好就收",
    正官: "按部就班·责任在肩", 七杀: "挑战增多·化压为力",
    正印: "沉淀学习·厚积薄发", 偏印: "独立钻研·静心蓄力",
    食神: "发挥手艺·细水长流", 伤官: "小步试错·打磨作品",
    比肩: "平级协作·各司其职", 劫财: "社交走动·分清账目"
  }[tg] || "稳中积累·按部就班";
}

function yearForecast(ln) {
  const tg = ln.stemTenGod;
  const chance = {
    正财: "主业与固定收入相对踏实，适合靠绩效、加薪或老客户稳步攒钱",
    偏财: "额外收入与副业机会更活跃，适合尝试弹性项目，但忌重仓追高",
    正官: "工作上更讲章法与资历，适合争取正式岗位、职称或长期平台",
    七杀: "外部挑战与竞争变强，容易接手硬骨头项目，扛下来就是履历加分",
    正印: "学习吸收和长辈/上级支持更顺，适合考证、进修或系统补齐短板",
    偏印: "适合静下心做深度研究、小众技能或独立思考，别被外界喧闹带偏",
    食神: "个人节奏相对舒展，适合打磨手艺、做内容或享受生活与工作平衡",
    伤官: "想法多、表达欲强，适合做新产品、创意输出或推动流程改进",
    比肩: "同龄人或同行互动增多，适合抱团取暖、交流经验，靠实力赢口碑",
    劫财: "社交和合伙机会明显增加，利于拓展人脉，但涉及钱财要白纸黑字"
  }[tg] || "按原有主线稳步推进即可";
  const branchHint = {
    比劫: "下半年人情往来偏多，提前留好预算",
    食伤: "适合把想法落成具体作品或副业成果",
    财星: "留意项目结算与家庭大额开销规划",
    官杀: "职场节点和考核偏多，提前备好交付物",
    印星: "适合通过学习复盘与规律休息充电"
  }[familyOf(ln.branchTenGod)];
  const risk = ln.clashDay
    ? "感情和家庭容易起波动，重要决定先沟通再行动"
    : ln.clashMonth
      ? "工作和居住环境可能有变动，合同与承诺要留痕"
      : ln.combineDay
        ? "感情与人缘互动偏暖，适合推进亲密关系或家庭计划"
        : ln.score < 45
          ? "整体节奏偏紧，别同时开太多战线，先保住基本盘"
          : branchHint;
  const fam = familyOf(tg);
  const focus = fam === "财星" ? "把增收和储蓄同时抓" : fam === "官杀" ? "把责任边界谈清楚" : fam === "印星" ? "把学习变成可验证的证书或作品" : fam === "食伤" ? "把想法做成可交付的成果" : "把合作关系和开销写明白";
  return `${chance}。另外，${risk}。这一年的重心是${focus}。`;
}

function forecastOf(bazi) {
  const months12 = bazi.liuyue.map((m) => {
    const level = monthLevel(m.score);
    return {
      label: m.label, shortLabel: m.shortLabel, ganzhi: m.ganzhi, score: m.score, level,
      isCurrent: m.isCurrent, theme: `${m.score >= 70 ? "顺风月：" : m.score < 40 ? "稳守月：" : ""}${MONTH_THEME[familyOf(m.stemTenGod)]}`,
      details: monthText(m, bazi), ...monthTips(m)
    };
  });
  const sorted = [...months12].sort((a, b) => b.score - a.score);
  const peakScores = new Set(sorted.slice(0, 2).map((m) => m.label));
  const dipScore = sorted[sorted.length - 1].label;
  for (const m of months12) {
    m.isPeak = peakScores.has(m.label);
    m.isDip = m.label === dipScore;
  }

  const years5 = bazi.liunian.slice(0, 5).map((ln) => {
    const theme = yearTheme(ln);
    const tags = [];
    if (ln.isCurrent) tags.push("今年");
    if (ln.score >= 65) tags.push("运势亮眼");
    if (ln.score < 45) tags.push("注意变动");
    if (ln.combineDay) tags.push("感情升温");
    if (ln.clashMonth) tags.push("工作变动");
    if (!tags.length) tags.push("稳中积累");
    return { year: ln.year, age: ln.age, ganzhi: ln.ganzhi, score: ln.score, level: monthLevel(ln.score), isCurrent: ln.isCurrent, theme, plainForecast: yearForecast(ln), tags };
  });

  const cur = bazi.currentDayun;
  const curStep = cur.status === "active" ? bazi.dayun[cur.stepIndex - 1] : null;
  const stageTone = curStep ? (curStep.score >= 70 ? "顺风发力期" : curStep.score >= 55 ? "稳步爬坡期" : curStep.score >= 40 ? "蓄力打底期" : "换运调整期") : null;
  let currentStage;
  if (cur.status === "before") {
    currentStage = { label: "起运前打基础", text: `你还没进入第一步大运（约 ${bazi.dayun[0].startAge} 岁起运），现在更像是按原局节奏打基础，先把健康、现金流和一项硬技能站稳。`, remaining: "" };
  } else if (cur.status === "active") {
    currentStage = {
      label: stageTone,
      text: `你当前就在${dayunNote(curStep, bazi).replace("是「", "，属于「")}`,
      remaining: cur.isTransition ? `这步大运只剩约 ${cur.remainingYears} 年，属于换运过渡期，适合提前为下一步铺路，不宜突然重仓或裸辞。` : `距离下次换运还有约 ${cur.remainingYears} 年，节奏可以更主动一些。`
    };
  } else {
    currentStage = { label: "原局节奏", text: "10 步大运已经走完，后续按原局喜用继续稳守和调整即可。", remaining: "" };
  }

  const topMonths = [...months12].sort((a, b) => b.score - a.score).slice(0, 2).map((m) => m.shortLabel);
  const dipMonth = [...months12].sort((a, b) => a.score - b.score)[0].shortLabel;
  const overview = `当前在「${currentStage.label}」，未来 12 个月整体${months12.slice(0, 3).some((m) => m.score >= 55) ? "前段就有可发力的窗口" : "以稳守和打底为主"}。相对顺风的是 ${topMonths.join("、")}，${dipMonth} 前后宜放慢节奏、少做重大决定。`;

  const dayunNotes = bazi.dayun.map((d) => ({ index: d.index, text: dayunNote(d, bazi) }));

  return { overview, currentStage, months12, years5, dayunNotes };
}

function dayunNote(d, bazi) {
  const fam = familyOf(d.stemTenGod);
  const tone = d.score >= 70 ? "顺风发力" : d.score >= 55 ? "稳步爬坡" : d.score >= 40 ? "蓄力打底" : "调整换挡";
  const desc = {
    比劫: "人际和合作机会增多，适合组队、拓客，但合伙和借贷要把规则写清楚",
    食伤: "表达和创意是主线，适合做作品、带项目、开副业，忌口舌和频繁换方向",
    财星: "收入和资源是主线，适合增收、结算和长期配置，忌追高和替人担保",
    官杀: "责任和职位变化是主线，适合争取平台与头衔，忌硬扛压力和正面冲突",
    印星: "学习和专业积累是主线，适合考证、进修、做顾问，忌只想不做"
  }[fam];
  const extra = d.clashDay ? "这步大运冲夫妻宫，感情和家庭需要更多沟通。" : d.clashMonth ? "这步大运冲事业宫，工作环境可能变化，合同要留痕。" : "";
  return `第 ${d.index} 步 ${d.ganzhi}（${d.startAge}–${d.endAge} 岁）是「${tone}」阶段：${desc}。${extra}`;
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
  const counts = godCounts(bazi);

  const wealthEl = CONTROLS[dayEl];
  const officerEl = CONTROLLED_BY[dayEl];
  const resourceEl = GENERATED_BY[dayEl];

  /* ---------- 健康 ---------- */
  const body = HEALTH_BODY[weakest];
  const healthScore = dimScore(62 + balance * 0.18 - clashes.length * 2, nameScore);
  const health = {
    score: healthScore,
    levelLabel: levelOf(healthScore),
    headline: `最需要照顾的是${body.organ}，别等累垮了才休息`,
    tags: [`${weakest}偏弱`, `${strongest}偏旺`, clashes.length ? "冲克扰动" : "结构平稳"],
    plainSummary: `你的五行里「${weakest}」偏弱、「${strongest}」偏旺。日常最容易在${body.signals}上先有感觉；不是说你一定生病，而是这些地方更容易被熬夜、久坐和情绪放大。`,
    highlights: [
      `最容易累在：${body.signals}`,
      `体检重点盯：${body.check}`,
      `相对强项：${HEALTH_BODY[strongest].organ}底子相对扎实，但仍别长期透支`
    ],
    actionableTips: [body.tip, "固定作息和年度体检，把身体变化交给医学指标判断。", clashes.length ? "冲克较多时，别长期高强度透支，每周留出恢复日。" : "维持现有节律即可，不必盲目进补。"],
    baziEvidence: [
      `五行占比：木 ${pct.木.toFixed(1)}% · 火 ${pct.火.toFixed(1)}% · 土 ${pct.土.toFixed(1)}% · 金 ${pct.金.toFixed(1)}% · 水 ${pct.水.toFixed(1)}%`,
      `最旺 ${strongest} ${pct[strongest].toFixed(1)}%，最弱 ${weakest} ${pct[weakest].toFixed(1)}%；地支六冲 ${clashes.length} 处。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名补益分 ${nameResult.score}，三才 ${nameResult.sancai.join("·")}` : "未填写姓名，仅按八字分析",
    boundaryNote: "健康部分只是传统五行结构的提醒，不构成医学诊断或治疗建议；不舒服请直接就医。"
  };

  /* ---------- 财富 ---------- */
  const wealthBase = 52 + pct[wealthEl] * 0.8 + (strong ? 8 : weak ? -6 : 2) - clashes.length * 1.5;
  const wealthScore = dimScore(wealthBase, nameScore);
  const earningStyle = counts.食伤 >= counts.财星
    ? "你更像靠专业、表达、作品或副业带来弹性收入的人，死工资不是唯一答案"
    : "你更适合靠稳定薪资、专业手艺和长期客户积累，收入增长偏稳步型";
  const keepStyle = counts.比劫 >= 2 || counts.比劫 > counts.印星
    ? "人情往来和冲动消费容易让钱漏出去，建议发薪日先自动转一笔强制储蓄"
    : "守财能力相对较好，适合按目标分批存钱，把钱放在看得懂的地方";
  const leverage = strong
    ? "你身强能扛事，可以适度拓宽副业和长期投资，但单一标的别超过能承受的范围"
    : weak ? "你身偏弱，先攒够 6 个月应急金，少碰高杠杆、借贷担保和短期投机" : "你结构中和，适合稳健配置、分散风险，别把鸡蛋放一个篮子";
  const y5 = bazi.liunian.slice(0, 5);
  const bestYear = [...y5].sort((a, b) => b.score - a.score)[0];
  const worstYear = [...y5].sort((a, b) => a.score - b.score)[0];
  const wealth = {
    score: wealthScore,
    levelLabel: levelOf(wealthScore),
    headline: `赚钱靠${counts.食伤 >= counts.财星 ? "专业与副业弹性" : "稳定积累与手艺"}，守钱靠${counts.比劫 >= 2 ? "管住人情和冲动" : "分批储蓄"}`,
    tags: [`财星 ${wealthEl}`, strong ? "身强能任财" : weak ? "宜先固本" : "中和取稳"],
    plainSummary: `${earningStyle}。${keepStyle}。${leverage}。`,
    highlights: [
      `赚钱方式：${earningStyle}`,
      `守财能力：${keepStyle}`,
      `未来 5 年财运相对最好的是 ${bestYear.year} 年，${worstYear.year} 年花钱宜更保守`
    ],
    actionableTips: [
      "把收入分成日常、储备、长期三档，发薪日先存后花。",
      "任何投资先看最大回撤和流动性，不用单一信号做决定。",
      "每年复盘一次资产结构，避免情绪化追涨杀跌。"
    ],
    baziEvidence: [
      `日主 ${bazi.dayMaster.stem}${dayEl}，财星为「${wealthEl}」，占比 ${pct[wealthEl].toFixed(1)}%。`,
      `身强弱：${strength.label}（同党 ${strength.score.toFixed(1)}%）；十神计数 财星 ${counts.财星.toFixed(1)} / 食伤 ${counts.食伤.toFixed(1)} / 比劫 ${counts.比劫.toFixed(1)}。`
    ],
    nameFactor: nameResult && nameResult.valid ? `五格五行与用神匹配度 ${nameResult.match}` : "未填写姓名",
    boundaryNote: "财富部分不构成投资建议，市场结果由宏观环境和个人决策共同决定。"
  };

  /* ---------- 事业 ---------- */
  const careerBase = 54 + (pct[officerEl] + pct[resourceEl]) * 0.42 + (strength.critical ? -2 : 2);
  const careerScore = dimScore(careerBase, nameScore);
  const careerKey = dominant(counts, ["官杀", "印星", "食伤", "比劫"]);
  const career = {
    score: careerScore,
    levelLabel: levelOf(careerScore),
    headline: `你更适合「${ROLE[careerKey].split("，")[0]}」的路子`,
    tags: [`${careerKey}为主`, `${bazi.favorable.yong}方向`, bazi.special.zhuan ? "专旺结构" : bazi.special.cong ? "从格倾向" : "常规扶抑"],
    plainSummary: `你结构里「${careerKey}」的信号最突出，${ROLE[careerKey]}。行业上可以多留意与「${bazi.favorable.yong}」相关的方向，比如${INDUSTRY[bazi.favorable.yong]}。这些是环境调适参考，不是给你限定死。`,
    highlights: [
      `角色定位：${ROLE[careerKey]}`,
      `行业方向：${INDUSTRY[bazi.favorable.yong]}`,
      careerKey === "官杀" ? "避坑：别把硬扛当忠诚，责任边界要提前谈" : careerKey === "印星" ? "避坑：别只考证不产出，要把学习变成作品" : careerKey === "食伤" ? "避坑：想法多但落地少，先做完一个再开下一个" : "避坑：合伙先写规则，别只靠义气"
    ],
    actionableTips: [
      "每年确定一项可验证的硬技能，用作品、证书或项目留痕。",
      `多接触与「${bazi.favorable.yong}」相关的工作环境和协作方式。`,
      "重要选择列清收益、成本、可逆性三项再决定。"
    ],
    baziEvidence: [
      `官杀五行「${officerEl}」占 ${pct[officerEl].toFixed(1)}%，印星「${resourceEl}」占 ${pct[resourceEl].toFixed(1)}%。`,
      `十神计数 官杀 ${counts.官杀.toFixed(1)} / 印星 ${counts.印星.toFixed(1)} / 食伤 ${counts.食伤.toFixed(1)} / 比劫 ${counts.比劫.toFixed(1)}；喜用 ${bazi.favorable.yong}/${bazi.favorable.xi || "—"}。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名综合 ${nameResult.score}（${nameResult.level}）` : "未填写姓名",
    boundaryNote: "事业部分只描述结构倾向，不替代行业研究、能力评估和职业咨询。"
  };

  /* ---------- 婚姻 ---------- */
  const spouseEl = bazi.input && bazi.input.gender === "female" ? officerEl : wealthEl;
  const dayBranch = bazi.pillars[2].branch;
  const dayHe = bazi.relations.some((r) => r.type === "地支六合" && r.positions.includes("日柱"));
  const marriageBase = 56 + pct[spouseEl] * 0.5 + (dayHe ? 6 : 0) - dayClash.length * 6;
  const marriageScore = dimScore(marriageBase, nameScore);
  const dayMainTg = bazi.pillars[2].hidden[0].tenGod;
  const selfTrait = strong
    ? `你${dayEl}日主偏强，感情里有主见、行动快，但容易把「我为你好」变成替对方做决定`
    : weak ? `你${dayEl}日主偏弱，感情里更在意安全感和被回应，遇事容易先内耗再开口` : `你${dayEl}日主中和，感情里讲道理也讲感受，整体比较好相处`;
  const loveYears = y5.filter((ln) => ln.combineDay || familyOf(ln.stemTenGod) === (bazi.input && bazi.input.gender === "female" ? "官杀" : "财星")).map((ln) => `${ln.year} 年`);
  const marriage = {
    score: marriageScore,
    levelLabel: levelOf(marriageScore),
    headline: `你在感情里${strong ? "有主见但要留空间" : weak ? "重安全感要多表达" : "好沟通但别憋着"}`,
    tags: [`配偶星 ${spouseEl}`, dayHe ? "日支逢合" : "日支平顺", dayClash.length ? "日支逢冲" : "关系稳定"],
    plainSummary: `${selfTrait}。你容易被「${PARTNER[dayMainTg]}」这类气质吸引。相处里${dayClash.length ? "容易因为节奏和边界起摩擦，重要分歧要拆成事实、感受、需求三层再聊" : "整体比较平顺，规律沟通比猜心思更有用"}。`,
    highlights: [
      `你的感情性格：${selfTrait}`,
      `另一半常见气质：${PARTNER[dayMainTg]}`,
      loveYears.length ? `未来 5 年感情信号较明显的年份：${loveYears.join("、")}` : "未来 5 年感情信号偏平，重点在持续经营"
    ],
    actionableTips: [
      "把重要分歧拆成事实、感受、需求三层再沟通。",
      "保留各自独立空间和共同目标，别用命理标签解释对方。",
      "涉及重大共同决策时，优先书面确认责任和预期。"
    ],
    baziEvidence: [
      `配偶星取「${spouseEl}」，占 ${pct[spouseEl].toFixed(1)}%；日支为「${dayBranch}」，主气十神 ${dayMainTg}。`,
      `日支六合 ${dayHe ? "有" : "无"}，日支六冲 ${dayClash.length} 处。`
    ],
    nameFactor: nameResult && nameResult.valid ? `姓名人格 ${nameResult.grids.ren.num}（${nameResult.grids.ren.element}）` : "未填写姓名",
    boundaryNote: "婚姻部分不预测具体对象或结果，关系质量取决于双方持续选择。"
  };

  return { health, wealth, career, marriage, order: ["health", "wealth", "career", "marriage"], forecast: forecastOf(bazi) };
}

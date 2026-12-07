import { ELEMENTS, GENERATED_BY, CONTROLS, CONTROLLED_BY, GENERATES } from "./baziCore.js?v=9";
const LEVELS = [
  [80, "顺遂有力"], [68, "较为稳健"], [56, "平衡发展"], [48, "略有波折"], [0, "宜稳守调和"]
];
const clamp = (n, lo = 42, hi = 92) => Math.max(lo, Math.min(hi, Math.round(n)));
const fmtSign = (n) => `${n >= 0 ? "+" : ""}${Math.round(n * 10) / 10}`;
const fmtEnd = (raw, final) => Math.round(raw) === final ? `= ${final}` : `= ${Math.round(raw * 10) / 10}（截断于 42–92 得 ${final}）`;
function levelOf(score) {
  return LEVELS.find(([min]) => score >= min)[1];
}
const FAMILY = {
  比肩: "比劫", 劫财: "比劫", 食神: "食伤", 伤官: "食伤",
  正财: "财星", 偏财: "财星", 正官: "官杀", 七杀: "官杀",
  正印: "印星", 偏印: "印星"
};
function familyOf(tg) { return FAMILY[tg] || "印星"; }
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
const P = {
  shishen_shengcai: {
  wealth: ["靠手艺与口碑滚出复利", "食神生财，你的钱多半来自一门能反复交付的手艺、内容或服务，客户回头率比一次性暴利更可靠。", "把最赚钱的那项手艺做成标准化产品，明码标价，别用免费帮忙换人情。"],
  career: ["走专业输出与产品化路线", "食神生财，适合把专业做成看得见的作品或产品，靠稳定交付积累口碑，而不是靠抢风口。", "每年沉淀一个可展示的案例集，让机会主动找你。"],
  marriage: ["温和相处是你的加分项", "食神生财的人重生活质感，感情里愿意付出也懂享受，但要防止把照顾变成理所当然。", "把「我想要什么」直接说出口，别用做饭和送礼代替沟通。"],
  health: ["吃得香也要动得够", "食神旺的人胃口与享受欲都强，最容易在饮食过量、久坐和作息松散上累积问题。", "每周固定三次有氧，把夜宵改成水果或酸奶。"]
  },
  shangguan_peiyin: {
  wealth: ["才华要靠专业定价", "伤官配印，你的点子值钱，但必须被专业框架收束，否则容易接一堆低价又耗神的活。", "先立作品集再谈报价，拒绝用低价证明自己。"],
  career: ["专业深度换话语权", "伤官配印，适合在强专业赛道做难而正确的事，才华配上学养才能真正上位。", "盯住一个细分领域做到前 20%，别同时开五个方向。"],
  marriage: ["嘴快心软，需找稳的人", "伤官配印的人才气足、表达快，容易一句话伤到对方，找情绪稳定、包容度高的人最合拍。", "争执时先复述对方意思，再表达自己的观点。"],
  health: ["思虑与表达都在耗神", "伤官配印的人脑子转得快，容易用脑过度、睡眠浅，注意神经系统和咽喉。", "每天留 20 分钟不看屏幕的静默时间。"]
  },
  shayin_xiangsheng: {
  wealth: ["压力能换成稀缺能力", "杀印相生，你的钱往往来自别人扛不住的高门槛任务，越难越能体现价值。", "主动接有挑战的项目，但把风险和回报写进合同。"],
  career: ["强竞争赛道靠专业升管理", "杀印相生，能扛大事、先苦后甜，适合进强竞争行业，靠专业打底再转管理。", "把每次硬仗复盘成方法论，别只留下疲惫。"],
  marriage: ["强势外表下需要被理解", "杀印相生的人在外能扛，在亲密关系里反而需要被看见脆弱，别把压力全闷着。", "每周固定一次不谈工作的相处时间。"],
  health: ["高压下先护住睡眠", "杀印相生的人长期承压，最容易在睡眠、血压和肩颈上出问题。", "把恢复当任务排进日程，别等崩了才休息。"]
  },
  caiguan_shuangmei: {
  wealth: ["财官互护，收入有台阶", "财官双美，财生官、官护财，收入随职位和责任同步上台阶，适合长期主义。", "把加薪、职级和股权当成主要财富杠杆，而不是短线投机。"],
  career: ["规则内稳步上位", "财官双美，适合在成熟组织里走正规晋升路线，责任越清晰越能发挥。", "主动争取能见度高的正式职位，别只做幕后。"],
  marriage: ["稳定与责任是底色", "财官双美的人重承诺、讲体面，感情里可靠但也容易把责任变成控制。", "大事一起定，小事给对方留决定权。"],
  health: ["应酬与责任要设上限", "财官双美的人社交与责任偏多，注意肝胃、血脂和过劳。", "应酬能推就推，酒局后给自己留一天恢复。"]
  },
  shangguan_jianguan: {
  wealth: ["别和规则硬碰硬", "伤官见官，才华与规则容易冲突，赚钱路上最忌意气用事、跟平台或客户正面顶撞。", "有异议先走流程和书面沟通，别在公开场合逞口舌。"],
  career: ["先收敛锋芒再谈突破", "伤官见官，能力强但容易和上级、制度起摩擦，换工作前先想清楚是环境问题还是表达问题。", "把批评改成建议，把情绪留到私下。"],
  marriage: ["少争对错，多讲感受", "伤官见官的人嘴上不让人，感情里最容易赢道理输关系。", "吵架时设一个暂停词，冷静半小时再继续。"],
  health: ["情绪先伤肝胃", "伤官见官的人情绪起伏大，容易肝气郁结、胃部不适和失眠。", "把运动当成情绪出口，别用酒精和熬夜消化情绪。"]
  },
  bijie_duocai: {
  wealth: ["钱一到手先变成资产", "比劫夺财，最忌轻易合伙、借钱和替人担保，钱一到手就该买成难变现的稳健资产。", "合伙必须白纸黑字，借款一律走转账留痕。"],
  career: ["靠实力单点突破", "比劫夺财的人竞争心和行动力都强，适合靠个人战绩说话，不适合含糊的多人分账。", "先把自己的核心客户和作品握在手里。"],
  marriage: ["边界感是必修课", "比劫夺财的人重朋友义气，容易让伴侣觉得被排在后面，金钱与异性边界都要清楚。", "涉及共同财产和异性交往，提前把底线讲明白。"],
  health: ["别用逞强透支身体", "比劫旺的人爱硬扛，受伤和过劳后也不肯休息，注意筋骨与意外磕碰。", "运动做好热身，疲劳时允许自己停下来。"]
  },
  xiaoshen_duoshi: {
  wealth: ["先防漏财再谈增收", "枭神夺食，表达与享受容易被内耗打断，赚钱点子多但落地慢，先堵住情绪性消费。", "大额消费隔三天再决定，把预算写下来。"],
  career: ["把想法落成一个成品", "枭神夺食的人思虑深、独立性强，但容易只想不做，或被完美主义拖住。", "先交出 60 分版本，再迭代到 90 分。"],
  marriage: ["别让沉默代替沟通", "枭神夺食的人内心戏多、表达少，伴侣容易猜不透，冷处理最伤关系。", "不舒服当天说，别攒到爆发。"],
  health: ["脾胃与情绪互相拖累", "枭神夺食的人容易思虑伤脾、食欲不稳，睡眠也偏浅。", "规律吃饭、少想未发生的事，必要时找专业帮助。"]
  },
  zhengguan: {
  wealth: ["稳定现金流是主战场", "正官格，收入随责任和资历稳步增长，适合长期平台与制度化积累。", "把职业信用当资产，别为短期利益毁长期口碑。"],
  career: ["在规则里做到不可替代", "正官格，重规则、名分与责任，适合大组织、公共机构或成熟企业。", "把分内事做到超出预期，机会自然来。"],
  marriage: ["可靠但别太讲道理", "正官格的人责任感强、讲规矩，感情里可靠，但容易用对错代替共情。", "先接住情绪，再讨论解决办法。"],
  health: ["久坐与压力是主线", "正官格的人自我要求高，容易久坐、肩颈紧张和肠胃不适。", "每小时起身活动，周末安排一次户外。"]
  },
  qisha: {
  wealth: ["敢打敢拼但要留后手", "七杀格，赚钱靠魄力和执行力，但波动也大，必须留足应急现金。", "高风险投入不超过可承受亏损，永远留六个月生活费。"],
  career: ["硬仗里建立威信", "七杀格，压力大但行动力与胜负心强，适合竞争激烈、结果导向的环境。", "把脾气用在推进事情上，别用在人身上。"],
  marriage: ["强势要给对方空间", "七杀格的人有冲劲、脾气直，感情里容易主导，需学会示弱和倾听。", "做决定前先问一句「你怎么看」。"],
  health: ["谨防过劳与外伤", "七杀格的人拼起来不顾身体，注意血压、肝胆和运动损伤。", "再忙也要睡够，极限运动做好防护。"]
  },
  zhengyin: {
  wealth: ["专业与口碑慢慢变现", "正印格，财富靠学习力、专业度和贵人信任逐步积累，不适合快进快出。", "把证书、作品和客户评价沉淀成可复用的信用资产。"],
  career: ["靠深度建立护城河", "正印格，学习力、保护力与贵人缘偏强，适合研究、教育、顾问和专业服务。", "每年完成一项系统性进修，别只碎片化学习。"],
  marriage: ["温和但要主动表达", "正印格的人温和细心、会照顾人，但容易被动等待对方读懂自己。", "需要什么直接说，别让对方猜。"],
  health: ["养护优先，别过度进补", "正印格的人整体底子不差，但容易因思虑和久坐导致代谢变慢。", "规律运动比盲目进补更重要。"]
  },
  zhuan: {
  wealth: ["气势专一，忌盲目扩张", "专旺倾向，能量集中、执行力强，但财路容易一条道走到黑，需要主动分散风险。", "主业做深的同时，留一部分稳健资产对冲。"],
  career: ["一条主线做到极致", "专旺倾向，适合把全部资源压在一个方向，做成专家或带头人。", "定期找外部视角校准方向，避免自我强化。"],
  marriage: ["强气场需要柔软出口", "专旺倾向的人自我强、主见大，感情里需要刻意留出对方的位置。", "重大决定让对方参与，而不是通知。"],
  health: ["偏旺之气要找出口", "专旺倾向的人某一五行过旺，容易在对应脏腑上亢进或失衡。", "用运动、创作和规律作息把过剩能量泄出去。"]
  },
  cong: {
  wealth: ["顺势借力，别逆势硬扛", "从格倾向，气势偏从，顺势合作比单打独斗更容易得利，但要把依附关系的规则写清楚。", "选择强平台或强搭档时，先谈好分成与退出机制。"],
  career: ["跟对人比单干更重要", "从格倾向，适合依附强平台、强团队借势成长，不适合过早独立门户。", "把平台资源转化为个人能力，别只做执行工具。"],
  marriage: ["需要稳定依靠也要保有自我", "从格倾向的人在关系里容易迁就对方，长期压抑会积累委屈。", "定期确认自己的需求，别一味配合。"],
  health: ["根基偏弱，重在养护", "从格倾向的人本气偏弱，恢复力有限，最忌熬夜和过度消耗。", "把睡眠和饮食当成第一优先级。"]
  },
  pinghe: {
  wealth: ["均衡结构，稳中求进", "平和中正格，五行与十神较均衡，没有暴富结构也没有明显破财点，靠长期积累最稳。", "设定年度储蓄率，把结余自动转走。"],
  career: ["综合能力强，适合复合角色", "平和中正格，适应面广，适合需要协调多方、复合能力的岗位。", "选一个主攻方向深耕，别什么都会一点。"],
  marriage: ["好相处也要有主张", "平和中正格的人情绪稳定、好沟通，但容易为了和谐委屈自己。", "小事先让，大事要有明确立场。"],
  health: ["底子均衡，贵在坚持", "平和中正格的人五行相对均衡，健康更取决于生活习惯而非结构短板。", "固定运动与体检节奏，别靠年轻硬撑。"]
  }
};
const CLIMATE_TIP = {
  春: "春季生发，重点是舒展筋骨、规律作息，别把压力闷在身体里。",
  夏: "夏季炎燥，重点是补水润燥、少熬夜少辛辣，给心血管减负。",
  秋: "秋季肃降，重点是润肺防燥、注意呼吸道与皮肤保湿。",
  冬: "冬季寒湿，重点是腰腹保暖、少生冷，别让寒气和疲劳叠加。"
};
const CLIMATE_HEAD = {
  春: "春木生发", 夏: "炎燥需润", 秋: "秋燥宜润", 冬: "寒湿需暖"
};
function buildTips(list) {
  return list.filter(Boolean);
}
function forecastOf(bazi) {
  const MONTH_THEME = {
  比劫: "人际互动变多，合伙与开销要分清楚",
  食伤: "表达与创意顺畅，适合推进作品与副业",
  财星: "财气更集中，适合谈钱、增收和项目结算",
  官杀: "责任与压力并行，稳住节奏比硬扛更重要",
  印星: "学习与沉淀加分，适合考证、复盘和蓄力"
  };
  const monthLevel = (s) => s >= 70 ? "顺风上扬" : s >= 55 ? "平稳向好" : s >= 40 ? "蓄力稳守" : "偏波动宜保守";
  function monthText(m, bz) {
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
  const health = m.stemElement === bz.favorable.ji || m.branchElement === bz.favorable.ji
  ? `注意${HEALTH_BODY[m.stemElement === bz.favorable.ji ? m.stemElement : m.branchElement].organ}，别熬夜硬撑`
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
  const dayStem = bazi.dayMaster.stem;
  const trait = bazi.dayMaster.trait;
  const strength = bazi.strength;
  const pattern = bazi.pattern;
  const play = P[pattern.key] || P.pinghe;
  const tiao = bazi.tiaohou;
  const counts = bazi.tenGodCounts;
  const strong = strength.label === "偏强" || strength.label === "极强";
  const weak = strength.label === "偏弱" || strength.label === "极弱";
  const extreme = strength.label === "极强" || strength.label === "极弱";
  const nameScore = nameResult && nameResult.valid ? nameResult.score : 0;
  const nameAdj = nameScore ? Math.round((nameScore - 50) * 0.08) : 0;
  const dayHe = bazi.relations.some((r) => r.type === "地支六合" && r.positions.includes("日柱"));
  const allClashes = bazi.relations.filter((r) => r.type === "地支六冲");
  const dayClash = allClashes.filter((r) => r.positions.includes("日柱")).length;
  const clashCount = allClashes.length;
  const maxPct = Math.max(...ELEMENTS.map((e) => pct[e]));
  const strongest = [...ELEMENTS].sort((a, b) => pct[b] - pct[a])[0];
  const weakest = [...ELEMENTS].sort((a, b) => pct[a] - pct[b])[0];
  const deviation = ELEMENTS.reduce((s, e) => s + Math.abs(pct[e] - 20), 0) / 2;
  const body = HEALTH_BODY[weakest];
  const wealthEl = CONTROLS[dayEl];
  const officerEl = CONTROLLED_BY[dayEl];
  const resourceEl = GENERATED_BY[dayEl];
  const spouseEl = bazi.input && bazi.input.gender === "female" ? officerEl : wealthEl;
  const dayMainTg = bazi.pillars[2].hidden[0].tenGod;
  const y5 = bazi.liunian.slice(0, 5);
  const bestYear = [...y5].sort((a, b) => b.score - a.score)[0];
  const worstYear = [...y5].sort((a, b) => a.score - b.score)[0];
  const curStep = bazi.currentDayun && bazi.currentDayun.status === "active" ? bazi.dayun[bazi.currentDayun.stepIndex - 1] : null;
  const dayunAdj = curStep ? (curStep.score - 50) * 0.22 : 0;
  const outputEl = GENERATES[dayEl];
  const tiaoHit = bazi.favorable.yong === tiao.need;
  const extremeSeason = tiao.season === "夏" || tiao.season === "冬";
  const nameTag = nameScore ? `姓名补益 ${nameScore}` : "未填姓名";

  const hDev = -deviation * 0.8;
  const hClash = -clashCount * 3.2;
  const hStr = extreme ? -6 : strong || weak ? -1.5 : 2;
  const hSeason = (extremeSeason ? -3 : 1) + (tiaoHit ? 7 : -3.5) + (dayHe ? 2.5 : 0);
  const hRaw = 82 + hDev + hClash + hStr + hSeason + dayunAdj * 0.5 + nameAdj;
  const healthScore = clamp(hRaw, 42, 92);
  const healthFormula = `基础 82 + 五行偏离(${fmtSign(hDev)}) + 六冲(${fmtSign(hClash)}) + 强弱(${fmtSign(hStr)}) + 调候合冲(${fmtSign(hSeason)}) + 大运(${fmtSign(dayunAdj * 0.5)}) + 姓名(${fmtSign(nameAdj)}) ${fmtEnd(hRaw, healthScore)}`;
  const health = {
  score: healthScore,
  levelLabel: levelOf(healthScore),
  headline: `${pattern.label}·${dayStem}${dayEl}日主：${body.organ}最先报警`,
  tags: [`${weakest}偏弱`, `${strongest}偏旺`, CLIMATE_HEAD[tiao.season], clashCount ? "冲克扰动" : "结构平稳", nameTag],
  plainSummary: `你是${trait.image}的${dayStem}日主，命局判为「${pattern.label}」，${tiao.text}五行里「${weakest}」${pct[weakest].toFixed(1)}% 最弱、「${strongest}」${pct[strongest].toFixed(1)}% 最旺，寒暖燥湿上属于「${tiao.label}」，日常最容易在${body.signals}上先有感觉。${play.health[1]}`,
  highlights: [
  `格局体质：${play.health[1]}`,
  `季节调候：${tiao.text}`,
  `体检重点盯：${body.check}；${strongest}偏旺则留意${HEALTH_BODY[strongest].organ}的亢进信号`,
  `日主盲点：${trait.blindspot}，长期会放大${body.organ}的负担`
  ],
  actionableTips: buildTips([
  `${dayStem}日主的养法：${body.tip}`,
  CLIMATE_TIP[tiao.season],
  play.health[2],
  clashCount ? `原局有 ${clashCount} 处地支六冲，${dayClash ? "且冲在夫妻宫，" : ""}别长期高强度透支，每周留一天恢复日。` : "原局无明显地支六冲，维持现有节律即可，不必盲目进补。",
  tiaoHit ? `喜用神正好补到「${tiao.need}」，多接触${tiao.need}属性环境（如${tiao.need === "水" ? "近水、游泳、深色系" : tiao.need === "火" ? "日照、暖光、运动出汗" : tiao.need === "木" ? "绿植、公园、拉伸" : tiao.need === "金" ? "通风、金属器械、规律有氧" : "登山、徒步、泥土接触"}）。` : `喜用神是「${bazi.favorable.yong}」而非调候所需的「${tiao.need}」，更要主动补${tiao.need}，别只顺着本性走。`
  ]),
  baziEvidence: [
  `评分拆解：${healthFormula}。`,
  `五行占比：木 ${pct.木.toFixed(1)}% · 火 ${pct.火.toFixed(1)}% · 土 ${pct.土.toFixed(1)}% · 金 ${pct.金.toFixed(1)}% · 水 ${pct.水.toFixed(1)}%`,
  `最旺 ${strongest} ${pct[strongest].toFixed(1)}%，最弱 ${weakest} ${pct[weakest].toFixed(1)}%；失衡度 ${deviation.toFixed(1)}，地支六冲 ${clashCount} 处。`,
  `调候：${tiao.season}季生，判「${tiao.label}」，调候取「${tiao.need}」，${tiaoHit ? "与喜用神一致（得济）" : "与喜用神不一致（需主动补）"}。`
  ],
  nameFactor: nameResult && nameResult.valid ? `姓名补益分 ${nameResult.score}，三才 ${nameResult.sancai.join("·")}` : "未填写姓名，仅按八字分析",
  boundaryNote: "健康部分只是传统五行结构的提醒，不构成医学诊断或治疗建议；不舒服请直接就医。"
  };
  const wealthPower = pct[wealthEl] + pct[outputEl] * 0.45;
  const wSrc = (wealthPower - 24) * 0.95;
  const wPat = pattern.bias.wealth * 1.15;
  const wStr = strong ? 5 : weak ? -5 : 2;
  const wClash = -clashCount * 1.6;
  const wTrend = dayunAdj + (bestYear.score - 55) * 0.12;
  const wRaw = 64 + wSrc + wPat + wStr + wClash + wTrend + nameAdj;
  const wealthScore = clamp(wRaw, 42, 92);
  const wealthFormula = `基础 64 + 财星与食伤财源(${fmtSign(wSrc)}) + 格局(${fmtSign(wPat)}) + 承载力(${fmtSign(wStr)}) + 六冲(${fmtSign(wClash)}) + 大运流年(${fmtSign(wTrend)}) + 姓名(${fmtSign(nameAdj)}) ${fmtEnd(wRaw, wealthScore)}`;
  const earningStyle = counts.食伤 >= counts.财星
  ? "靠专业、表达、作品或副业带来弹性收入"
  : "靠稳定薪资、专业手艺和长期客户积累";
  const keepStyle = counts.比劫 >= 2.2
  ? "人情往来和冲动消费容易让钱漏出去"
  : counts.印星 >= 2.2
  ? "偏保守，钱容易躺在账户里跑不赢通胀"
  : "守财能力中等，关键是建立自动化储蓄";
  const wealth = {
  score: wealthScore,
  levelLabel: levelOf(wealthScore),
  headline: `${dayStem}${dayEl}·${pattern.label}：${play.wealth[0]}`,
  tags: [`财星 ${wealthEl}`, strong ? "身强能任财" : weak ? "身弱宜固本" : "中和取稳", `${counts.财星.toFixed(1)} 财`, nameTag],
  plainSummary: `你日主${dayStem}${dayEl}、${strength.label}，财星为「${wealthEl}」占 ${pct[wealthEl].toFixed(1)}%。${play.wealth[1]}整体上你${earningStyle}，但${keepStyle}。`,
  highlights: [
  `格局财路：${play.wealth[1]}`,
  `赚钱方式：${earningStyle}`,
  `守财短板：${keepStyle}`,
  `未来 5 年财运相对最好 ${bestYear.year} 年（${bestYear.score} 分），最需保守的是 ${worstYear.year} 年（${worstYear.score} 分）`
  ],
  actionableTips: buildTips([
  play.wealth[2],
  `${dayStem}日主${strong ? "身强" : weak ? "身弱" : "中和"}：${strong ? "可适度拓宽副业与长期投资，但单一标的别超过可承受范围。" : weak ? "先攒够 6 个月应急金，少碰高杠杆、借贷担保和短期投机。" : "稳健配置、分散风险，别把鸡蛋放一个篮子。"}`,
  counts.比劫 >= 2.2 ? "发薪日先自动转走 20% 到难变现的稳健账户，合伙与借款一律白纸黑字。" : "把收入分成日常、储备、长期三档，发薪日先存后花。",
  `${bestYear.year} 年可主动谈加薪、结算或小步扩张；${worstYear.year} 年先守现金流，别追高。`
  ]),
  baziEvidence: [
  `评分拆解：${wealthFormula}。`,
  `日主 ${dayStem}${dayEl}，财星「${wealthEl}」占 ${pct[wealthEl].toFixed(1)}%，食伤财源「${outputEl}」占 ${pct[outputEl].toFixed(1)}%。`,
  `身强弱：${strength.label}（同党 ${strength.score.toFixed(1)}%）；十神计数 财星 ${counts.财星.toFixed(1)} / 食伤 ${counts.食伤.toFixed(1)} / 比劫 ${counts.比劫.toFixed(1)}。`,
  `格局加分：${pattern.label}（${pattern.classic}），财富维度修正 ${pattern.bias.wealth > 0 ? "+" : ""}${pattern.bias.wealth}。`
  ],
  nameFactor: nameResult && nameResult.valid ? `五格五行与用神匹配度 ${nameResult.match}` : "未填写姓名",
  boundaryNote: "财富部分不构成投资建议，市场结果由宏观环境和个人决策共同决定。"
  };
  const careerKey = dominant(counts, ["官杀", "印星", "食伤", "比劫"]);
  const careerFocusPct = careerKey === "食伤" ? (pct[outputEl] + pct[wealthEl]) : careerKey === "比劫" ? (pct[dayEl] + pct[wealthEl]) : (pct[officerEl] + pct[resourceEl]);
  const cFocus = (careerFocusPct - 38) * 0.7;
  const cPat = pattern.bias.career * 1.25;
  const cStr = (strong ? 4 : weak ? -4 : 2) + (bazi.special.zhuan ? 3 : 0) - (strength.critical ? 2 : 0);
  const cRaw = 65 + cFocus + cPat + cStr + dayunAdj + nameAdj;
  const careerScore = clamp(cRaw, 42, 92);
  const careerFormula = `基础 65 + 主导做功(${careerKey} ${fmtSign(cFocus)}) + 格局(${fmtSign(cPat)}) + 强弱(${fmtSign(cStr)}) + 大运(${fmtSign(dayunAdj)}) + 姓名(${fmtSign(nameAdj)}) ${fmtEnd(cRaw, careerScore)}`;
  const career = {
  score: careerScore,
  levelLabel: levelOf(careerScore),
  headline: `${dayStem}${dayEl}·${pattern.label}：${play.career[0]}`,
  tags: [`${careerKey}为主`, `${bazi.favorable.yong}方向`, bazi.special.zhuan ? "专旺结构" : bazi.special.cong ? "从格倾向" : "常规扶抑", nameTag],
  plainSummary: `你结构里「${careerKey}」最突出，${ROLE[careerKey]}。${play.career[1]}行业上优先看「${bazi.favorable.yong}」相关方向，比如${INDUSTRY[bazi.favorable.yong]}；这些是环境调适参考，不是给你限定死。`,
  highlights: [
  `格局事业线：${play.career[1]}`,
  `角色定位：${ROLE[careerKey]}`,
  `行业方向：${INDUSTRY[bazi.favorable.yong]}`,
  `日主优势：${trait.strengths}；要防的盲点：${trait.blindspot}`
  ],
  actionableTips: buildTips([
  play.career[2],
  `把「${trait.strengths.split("、")[0]}」变成可验证的交付物，每年留一个代表作。`,
  careerKey === "官杀" ? "责任边界提前谈，别把硬扛当忠诚。" : careerKey === "印星" ? "别只考证不产出，把学习变成作品或方案。" : careerKey === "食伤" ? "想法多容易落地少，先做完一个再开下一个。" : "合伙先写规则，别只靠义气。",
  `多接触「${bazi.favorable.yong}」相关的工作环境与协作方式，调候需「${tiao.need}」也要同步补。`
  ]),
  baziEvidence: [
  `评分拆解：${careerFormula}。`,
  `官杀五行「${officerEl}」占 ${pct[officerEl].toFixed(1)}%，印星「${resourceEl}」占 ${pct[resourceEl].toFixed(1)}%，主导做功「${careerKey}」相关占比 ${careerFocusPct.toFixed(1)}%。`,
  `十神计数 官杀 ${counts.官杀.toFixed(1)} / 印星 ${counts.印星.toFixed(1)} / 食伤 ${counts.食伤.toFixed(1)} / 比劫 ${counts.比劫.toFixed(1)}。`,
  `格局：${pattern.label}（${pattern.classic}），事业维度修正 ${pattern.bias.career > 0 ? "+" : ""}${pattern.bias.career}。`
  ],
  nameFactor: nameResult && nameResult.valid ? `姓名综合 ${nameResult.score}（${nameResult.level}）` : "未填写姓名",
  boundaryNote: "事业部分只描述结构倾向，不替代行业研究、能力评估和职业咨询。"
  };
  const spPct = pct[spouseEl];
  const mSpouse = spPct >= 10 && spPct <= 30 ? 6 : spPct < 10 ? -(10 - spPct) * 1.0 : -(spPct - 30) * 0.65;
  const mPat = pattern.bias.marriage * 1.35;
  const mPalace = (dayHe ? 10 : 0) - dayClash * 14;
  const mStr = strong ? -2 : weak ? -2 : 4;
  const mRaw = 65 + mSpouse + mPat + mPalace + mStr + dayunAdj * 0.6 + nameAdj;
  const marriageScore = clamp(mRaw, 42, 92);
  const marriageFormula = `基础 65 + 配偶星清纯度(${fmtSign(mSpouse)}) + 格局(${fmtSign(mPat)}) + 夫妻宫合冲(${fmtSign(mPalace)}) + 强弱(${fmtSign(mStr)}) + 大运(${fmtSign(dayunAdj * 0.6)}) + 姓名(${fmtSign(nameAdj)}) ${fmtEnd(mRaw, marriageScore)}`;
  const selfTrait = strong
  ? `你${dayStem}${dayEl}日主偏强，感情里有主见、行动快，但容易把「我为你好」变成替对方做决定`
  : weak
  ? `你${dayStem}${dayEl}日主偏弱，感情里更在意安全感和被回应，遇事容易先内耗再开口`
  : `你${dayStem}${dayEl}日主中和，感情里讲道理也讲感受，整体比较好相处`;
  const loveYears = y5.filter((ln) => ln.combineDay || familyOf(ln.stemTenGod) === (bazi.input && bazi.input.gender === "female" ? "官杀" : "财星")).map((ln) => `${ln.year} 年`);
  const marriage = {
  score: marriageScore,
  levelLabel: levelOf(marriageScore),
  headline: `${dayStem}${dayEl}·${pattern.label}：${play.marriage[0]}`,
  tags: [`配偶星 ${spouseEl}`, dayHe ? "日支逢合" : "日支平顺", dayClash ? "日支逢冲" : "关系稳定", nameTag],
  plainSummary: `${selfTrait}。${play.marriage[1]}你容易被「${PARTNER[dayMainTg]}」这类气质吸引；相处里${dayClash ? "容易因为节奏和边界起摩擦，重要分歧要拆成事实、感受、需求三层再聊" : dayHe ? "日支逢合，互动黏性高，但也要防止过度依赖" : "整体比较平顺，规律沟通比猜心思更有用"}。`,
  highlights: [
  `格局感情线：${play.marriage[1]}`,
  `你的感情性格：${selfTrait}`,
  `另一半常见气质：${PARTNER[dayMainTg]}`,
  loveYears.length ? `未来 5 年感情信号较明显的年份：${loveYears.join("、")}` : "未来 5 年感情信号偏平，重点在持续经营"
  ],
  actionableTips: buildTips([
  play.marriage[2],
  dayClash ? "日支逢冲：争执升级前先暂停，24 小时内只谈一件事。" : dayHe ? "日支逢合：保留各自独立空间，别把依赖当成亲密。" : "把重要分歧拆成事实、感受、需求三层再沟通。",
  `${dayStem}日主盲点「${trait.blindspot}」，在亲密关系里最容易重复这个模式，请伴侣直接提醒你。`,
  "别用命理标签解释对方，关系质量取决于双方持续选择。"
  ]),
  baziEvidence: [
  `评分拆解：${marriageFormula}。`,
  `配偶星取「${spouseEl}」，占 ${pct[spouseEl].toFixed(1)}%（10%–30% 视为清纯适中）；日支为「${bazi.pillars[2].branch}」，主气十神 ${dayMainTg}。`,
  `日支六合 ${dayHe ? "有" : "无"}，日支六冲 ${dayClash} 处，原局六冲合计 ${clashCount} 处。`,
  `格局：${pattern.label}（${pattern.classic}），婚姻维度修正 ${pattern.bias.marriage > 0 ? "+" : ""}${pattern.bias.marriage}。`
  ],
  nameFactor: nameResult && nameResult.valid ? `姓名人格 ${nameResult.grids.ren.num}（${nameResult.grids.ren.element}）` : "未填写姓名",
  boundaryNote: "婚姻部分不预测具体对象或结果，关系质量取决于双方持续选择。"
  };
  return {
  health, wealth, career, marriage,
  order: ["health", "wealth", "career", "marriage"],
  patternBadges: [pattern.label, tiao.label, `${dayStem}日主`],
  forecast: forecastOf(bazi)
  };
}

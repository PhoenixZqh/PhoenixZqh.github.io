/* 择校安家罗盘 · 静态元数据：三学段字段、探校/看房 Checklist、权重视角、升学时间线（无 DOM 依赖） */

export const STAGES = ["kindergarten", "primary", "middle"];

export const STAGE_META = {
  kindergarten: {
    label: "幼儿园",
    icon: "🍼",
    minAge: 2,
    fields: [
      { key: "hasNursery2yo", label: "收 2 岁+托班", type: "tri", hint: "红线项：明确不收才淘汰" },
      { key: "enrollMonth", label: "招生/入园月份", type: "text", hint: "如 9月 / 春季插班" },
      { key: "ratioText", label: "师生配比", type: "text", hint: "如 1:6（两教一保）" },
      { key: "hasOutdoorYard", label: "独立户外场地", type: "tri", hint: "红线项：明确没有才淘汰" },
      { key: "isNewRenovation", label: "近 1 年新装修", type: "tri", hint: "红线排除项：明确是才淘汰" },
      { key: "hasCctv", label: "监控与开放策略", type: "tri", hint: "教室/活动区是否可远程查看" },
      { key: "separationPolicy", label: "分离焦虑过渡", type: "text", hint: "如允许家长陪园 3 天" }
    ]
  },
  primary: {
    label: "小学",
    icon: "🎒",
    minAge: 6,
    fields: [
      { key: "enrollRule", label: "入学方式", type: "text", hint: "单校划片 / 多校派位 / 民办摇号" },
      { key: "hukouYears", label: "落户或房产年限", type: "text", hint: "如 落户满3年 / 无年限" },
      { key: "rentPolicy", label: "租房家庭政策", type: "text", hint: "如 租房统筹 / 居住证积分" },
      { key: "aftercareText", label: "课后延时托管", type: "text", hint: "如 晚托至18:00" },
      { key: "feedMiddleName", label: "对口或常见初中", type: "text", hint: "直升 / 派位去向" }
    ]
  },
  middle: {
    label: "初中",
    icon: "📐",
    minAge: 12,
    fields: [
      { key: "enrollRule", label: "小升初方式", type: "text", hint: "对口直升 / 电脑派位 / 民办摇号" },
      { key: "highSchoolRate", label: "升学口碑", type: "text", hint: "如 普高率约80% / 重高指标生" },
      { key: "eveningStudy", label: "晚自习安排", type: "text", hint: "如 初三晚自习至20:30" },
      { key: "boarding", label: "走读或住校", type: "text", hint: "走读 / 可选住校" }
    ]
  }
};

/* 探校与看房 Checklist（id 稳定，增量合并做逻辑或并集） */
export const CHECKLISTS = {
  kindergarten: [
    { id: "k_tour", label: "已实地探园并观察在园孩子状态" },
    { id: "k_yard", label: "确认户外活动场地面积与日照" },
    { id: "k_ratio", label: "核实班级实际师生配比" },
    { id: "k_meal", label: "看过厨房卫生与一周食谱" },
    { id: "k_sleep", label: "确认午睡室通风与床距" },
    { id: "k_toilet", label: "确认如厕与洗手设施适龄" },
    { id: "k_teacher", label: "与主班老师沟通过带班年限" },
    { id: "k_commute", label: "早高峰实测过一次接送通勤" }
  ],
  primary: [
    { id: "p_tour", label: "已到校门口看放学秩序" },
    { id: "p_policy", label: "核对当年招生简章与划片范围" },
    { id: "p_rent", label: "确认租房家庭实际录取先例" },
    { id: "p_after", label: "确认课后托管时间与费用" },
    { id: "p_feed", label: "问清对口初中与派位比例" },
    { id: "p_commute", label: "早高峰实测过一次送学通勤" }
  ],
  middle: [
    { id: "m_tour", label: "已了解分班与师资配置" },
    { id: "m_rate", label: "核实近三年普高率与指标生" },
    { id: "m_evening", label: "确认晚自习与晚餐安排" },
    { id: "m_commute", label: "测算过 12 岁独立通学路线" },
    { id: "m_peer", label: "了解生源结构与校风口碑" }
  ],
  zone: [
    { id: "z_rent", label: "已看过 2 套以上真实房源" },
    { id: "z_price", label: "核实挂牌价与成交价差距" },
    { id: "z_noise", label: "早晚各听一次楼道与临街噪音" },
    { id: "z_market", label: "步行确认菜场或超市距离" },
    { id: "z_medical", label: "确认最近的社区医院或儿科" },
    { id: "z_park", label: "确认可遛娃的公园或广场" },
    { id: "z_commute", label: "早高峰实测爸妈双方通勤" }
  ]
};

export const DIMENSIONS = [
  { key: "education", label: "教育管理", color: "#0f9d76" },
  { key: "commute", label: "上班通勤", color: "#2f7bdb" },
  { key: "rent", label: "租房友好", color: "#b8730f" },
  { key: "living", label: "生活便利", color: "#7c4dff" },
  { key: "cost", label: "成本性价比", color: "#e0552b" }
];

export const DIM_KEYS = DIMENSIONS.map((d) => d.key);

/* 4 套预设视角 + 自定义槽位 [S7] */
export const PERSPECTIVES = [
  { id: "balanced", name: "均衡默认", weights: { education: 5, commute: 4, rent: 4, living: 4, cost: 3 } },
  { id: "dad", name: "爸爸视角", weights: { education: 4, commute: 5, rent: 4, living: 3, cost: 4 } },
  { id: "mom", name: "妈妈视角", weights: { education: 5, commute: 3, rent: 4, living: 5, cost: 3 } },
  { id: "elder", name: "老人接送", weights: { education: 4, commute: 2, rent: 4, living: 5, cost: 3 } }
];

/* 升学时间线 5 阶段（按 9 月 1 日口径推算年份） */
export const TIMELINE_STEPS = [
  {
    id: "t_tuoban",
    title: "托班入园（满 2 周岁）",
    yearOffset: 2,
    items: ["锁定 2–3 个候选片区", "确认目标园是否收 2 岁托班", "预约探园并核对师生配比", "确认报名材料与户籍要求"]
  },
  {
    id: "t_xiaoban",
    title: "小班入园（满 3 周岁）",
    yearOffset: 3,
    items: ["确认最终入园园所", "签订租房合同并留存备案", "办理居住证或积分材料", "完成入园体检与疫苗查验"]
  },
  {
    id: "t_primary",
    title: "小学入学（满 6 周岁）",
    yearOffset: 6,
    items: ["核对当年划片范围", "确认落户或房产年限是否达标", "准备租房家庭统筹材料", "关注民办摇号时间节点"]
  },
  {
    id: "t_middle",
    title: "初中入学（满 12 周岁）",
    yearOffset: 12,
    items: ["确认对口或派位规则", "评估是否需要换片区", "测算 12 岁独立通学路线", "了解目标初中分班与师资"]
  },
  {
    id: "t_review",
    title: "每年复盘",
    yearOffset: 0,
    items: ["复核租金与预算变化", "更新通勤实测时间", "复核红线是否仍成立", "刷新候选排序"]
  }
];

export const VIEWS = [
  { id: "kindergarten", label: "幼儿园", icon: "🍼", stage: "kindergarten" },
  { id: "primary", label: "小学", icon: "🎒", stage: "primary" },
  { id: "middle", label: "初中", icon: "📐", stage: "middle" },
  { id: "zones", label: "片区安家", icon: "🏘️", stage: null },
  { id: "pk", label: "横向 PK", icon: "⚖️", stage: null }
];

export const AI_TOPICS = [
  {
    id: "compare",
    label: "帮我横向对比",
    prompt: "请基于上面的候选数据，从教育管理、上班通勤、租房友好、生活便利、成本五个维度横向对比排名前 3 的候选，指出各自的致命短板与最大优势，最后给一句可执行的建议。"
  },
  {
    id: "risk",
    label: "帮我找风险",
    prompt: "请基于上面的候选数据，找出每个候选最可能让家庭后悔的 1–2 个风险点（尤其是通勤、租房入学政策、预算超支），并给出可验证的核实动作。"
  },
  {
    id: "next",
    label: "下一步怎么走",
    prompt: "请基于上面的候选数据与时间线，给出未来 3 个月的具体行动清单，按周排列，每项写明要联系谁、要拿到什么材料、判断标准是什么。"
  }
];

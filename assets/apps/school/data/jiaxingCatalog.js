/* 冉冉升学记 · 浙江嘉兴真实片区与幼/小/初参考库（无 DOM 依赖，离线免 Key）
 * 说明：学校与片区均为嘉兴市区（南湖区、秀洲区、经开区）真实对象；保教费、月租及通勤为参考范围，以当年官方简章与实地探校为准。
 */

export const JIAXING_META = {
  city: "浙江嘉兴",
  aliases: ["嘉兴", "嘉兴市", "浙江嘉兴", "浙江省嘉兴市", "jiaxing"],
  updatedLabel: "2026 参考库",
  policyHint: "嘉兴公办幼升小按「房户一致优先」，租房/新居民需居住证 + 社保 + 积分统筹（每年约 6 月 15 日前截止认定）；民办与普惠园对租房家庭较友好。",
  quickAreas: [
    { label: "全部区域", value: "" },
    { label: "南湖新区", value: "南湖新区" },
    { label: "南湖老城", value: "南湖老城" },
    { label: "科技城", value: "科技城" },
    { label: "国际商务区", value: "国际商务区" },
    { label: "经开城南/姚家荡", value: "姚家荡" },
    { label: "秀洲新区/秀湖", value: "秀洲新区" },
    { label: "秀洲高照", value: "高照" }
  ]
};

/* 嘉兴常见上班地标坐标（用于免 Key 估算板块通勤分钟数，精确路线仍走高德/百度深链接） */
export const JIAXING_WORKPLACES = [
  { keys: ["科技城", "大桥", "亚欧路", "清华", "软件园", "智慧产业", "中关村", "柔性电子"], lat: 30.748, lng: 120.848 },
  { keys: ["南湖新区", "凌公塘", "南湖天地", "万达", "东栅", "欧尚", "中港路", "总部花园"], lat: 30.742, lng: 120.785 },
  { keys: ["老城", "市中心", "月河", "八佰伴", "江南大厦", "旭辉", "建国路", "中山路", "市政府", "南湖", "市二院"], lat: 30.766, lng: 120.757 },
  { keys: ["国际商务区", "国商", "高铁", "嘉兴南站", "南站", "长水", "会展", "合乐城"], lat: 30.713, lng: 120.780 },
  { keys: ["经开", "城南", "姚家荡", "经开万达", "中禾", "市一院", "妇保院", "汽车商贸", "马家浜"], lat: 30.728, lng: 120.741 },
  { keys: ["秀洲新区", "秀湖", "新城", "江南摩尔", "吾悦", "秀洲万达", "秀洲区政府", "亚太路"], lat: 30.772, lng: 120.703 },
  { keys: ["高照", "秀洲高新", "光伏", "运河新区", "加创", "王江泾"], lat: 30.786, lng: 120.675 },
  { keys: ["嘉北", "城北", "昌盛", "越秀"], lat: 30.782, lng: 120.735 }
];

export const JIAXING_ZONES = [
  {
    id: "jx_z_nanhu_new",
    district: "南湖区",
    name: "南湖新区·凌公塘板块",
    keywords: ["南湖", "南湖区", "南湖新区", "凌公塘", "东栅", "南湖天地", "成熟", "公园", "次新", "电梯"],
    note: "嘉兴成熟宜居板块，凌公塘公园与商圈完善，品质次新房与电梯两三居供给充足；租房入学需办居住证与新居民积分。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 4 },
    rent: { minMonthly: 1800, maxMonthly: 3400, canRentEnroll: null, supplyScore: 5, communityQuality: 5, rentEnrollFriendly: 3 },
    living: { marketScore: 5, medicalScore: 4, parkScore: 5, transitScore: 4 },
    poi: { lat: 30.742, lng: 120.785 }
  },
  {
    id: "jx_z_old_city",
    district: "南湖区",
    name: "南湖老城·月河东栅板块",
    keywords: ["南湖", "南湖区", "老城", "老城区", "月河", "东栅", "市中心", "八佰伴", "市一院", "市二院", "三甲", "儿科", "学区"],
    note: "老牌核心生活圈，近市二院/八佰伴/月河，公办百年名校集中；老小区租金门槛低但电梯次新较少，早晚高峰主干道偏堵。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 3 },
    rent: { minMonthly: 1500, maxMonthly: 2800, canRentEnroll: null, supplyScore: 4, communityQuality: 3, rentEnrollFriendly: 3 },
    living: { marketScore: 5, medicalScore: 5, parkScore: 4, transitScore: 5 },
    poi: { lat: 30.768, lng: 120.758 }
  },
  {
    id: "jx_z_tech_city",
    district: "南湖区",
    name: "南湖科技城·大桥板块",
    keywords: ["南湖", "南湖区", "科技城", "大桥", "亚欧路", "次新", "电梯", "产业园", "清华"],
    note: "高新产业与高校合作名校集聚，中海/宏润等次新电梯盘多、居住品质高；商圈和儿科医疗仍在完善中，次新三居租金偏高。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 4 },
    rent: { minMonthly: 2000, maxMonthly: 3800, canRentEnroll: null, supplyScore: 4, communityQuality: 5, rentEnrollFriendly: 3 },
    living: { marketScore: 3, medicalScore: 3, parkScore: 4, transitScore: 3 },
    poi: { lat: 30.748, lng: 120.845 }
  },
  {
    id: "jx_z_cbd",
    district: "经开区",
    name: "经开国际商务区·高铁南站板块",
    keywords: ["经开", "经开区", "国际商务区", "国商", "长水", "高铁", "南站", "次新", "电梯", "性价比"],
    note: "现代化新城，近嘉兴高铁南站与长水商圈，安置房与次新商品房租金跨度大、选择面广，适合兼顾沪杭高铁通勤家庭。",
    commute: { dadMin: null, momMin: null, dropoffMin: 12, peakStability: 4 },
    rent: { minMonthly: 1600, maxMonthly: 3500, canRentEnroll: null, supplyScore: 5, communityQuality: 4, rentEnrollFriendly: 4 },
    living: { marketScore: 4, medicalScore: 3, parkScore: 4, transitScore: 5 },
    poi: { lat: 30.713, lng: 120.779 }
  },
  {
    id: "jx_z_yaojiadang",
    district: "经开区",
    name: "经开城南·姚家荡板块",
    keywords: ["经开", "经开区", "城南", "姚家荡", "经开万达", "市一院", "三甲", "儿科", "公园", "性价比", "安静"],
    note: "环姚家荡生态宜居板块，紧邻嘉兴市第一医院与经开万达，环境安静、社区成熟、两三居租金性价比高。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 4 },
    rent: { minMonthly: 1600, maxMonthly: 3100, canRentEnroll: null, supplyScore: 4, communityQuality: 4, rentEnrollFriendly: 4 },
    living: { marketScore: 4, medicalScore: 5, parkScore: 5, transitScore: 4 },
    poi: { lat: 30.728, lng: 120.741 }
  },
  {
    id: "jx_z_xiuzhou_new",
    district: "秀洲区",
    name: "秀洲新区·秀湖新城板块",
    keywords: ["秀洲", "秀洲区", "秀洲新区", "秀湖", "新城", "江南摩尔", "吾悦", "次新", "电梯", "公园", "商圈"],
    note: "秀洲核心宜居带，环秀湖公园与江南摩尔/吾悦商业成熟，世外/上外/秀洲实验教育集中，两三居房源选择丰富。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 4 },
    rent: { minMonthly: 1800, maxMonthly: 3600, canRentEnroll: null, supplyScore: 5, communityQuality: 5, rentEnrollFriendly: 4 },
    living: { marketScore: 5, medicalScore: 4, parkScore: 5, transitScore: 4 },
    poi: { lat: 30.772, lng: 120.703 }
  },
  {
    id: "jx_z_gaozhao",
    district: "秀洲区",
    name: "秀洲高照·运河新区板块",
    keywords: ["秀洲", "秀洲区", "高照", "运河", "高新区", "性价比", "次新", "电梯", "好租"],
    note: "紧邻秀洲新区与高新产业园，次新电梯小区月租门槛低，部分社区辐射上外秀洲与浙师大附属秀洲实验，性价比突出。",
    commute: { dadMin: null, momMin: null, dropoffMin: 10, peakStability: 4 },
    rent: { minMonthly: 1400, maxMonthly: 2600, canRentEnroll: null, supplyScore: 4, communityQuality: 4, rentEnrollFriendly: 4 },
    living: { marketScore: 3, medicalScore: 3, parkScore: 4, transitScore: 3 },
    poi: { lat: 30.784, lng: 120.678 }
  }
];

export const JIAXING_SCHOOLS = [
  /* ---------- 幼儿园（15 所真实嘉兴园） ---------- */
  {
    id: "jx_k_sanyou_nh",
    stage: "kindergarten",
    zoneId: "jx_z_nanhu_new",
    name: "嘉兴市第三幼儿园（南湖新区园）",
    tags: ["公办", "省一级", "普惠", "南湖新区", "托管名园"],
    note: "市三幼直接托管的高标准公办园（中港路附近），省一级品质；保教费参考嘉兴公办省一级标准，托班名额以当年招生公告为准。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（约5–6月浙里办报名）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实新生适应安排" },
    poi: { lat: 30.744, lng: 120.788 }
  },
  {
    id: "jx_k_daidaikang",
    stage: "kindergarten",
    zoneId: "jx_z_nanhu_new",
    name: "代代康南湖新区幼儿园",
    tags: ["民办", "普惠", "省一级", "托班", "南湖新区", "租房友好"],
    note: "南湖新区口碑较好的省一级民办品牌园，设有托班，对租房与新居民家庭报名友好；保教费按当年物价备案参考。",
    fees: { tuitionMonthly: 1800, mealMonthly: 400, otherMonthly: 150 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollMonth: "春季/秋季滚动可询", hasNursery2yo: true, ratioText: "约 1:6–1:8（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "支持渐进适应，探园核实细节" },
    poi: { lat: 30.740, lng: 120.782 }
  },
  {
    id: "jx_k_yiyou",
    stage: "kindergarten",
    zoneId: "jx_z_old_city",
    name: "嘉兴市第一幼儿园",
    tags: ["公办", "省一级", "普惠", "市属名园", "老城"],
    note: "嘉兴市属省级示范性公办标杆园，师资与教研底蕴深厚；片区与户籍竞争相对集中，托班计划需看当年简章。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（5–6月统一登记）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "老牌公办体系成熟，需探园确认" },
    poi: { lat: 30.766, lng: 120.756 }
  },
  {
    id: "jx_k_eryou",
    stage: "kindergarten",
    zoneId: "jx_z_old_city",
    name: "嘉兴市第二幼儿园",
    tags: ["公办", "省一级", "普惠", "市属名园", "老城"],
    note: "嘉兴市属老牌省一级公办名园，园务规范、师资稳定；收费透明亲民，租房家庭需留意当年富余学位政策。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（5–6月登记）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实陪园政策" },
    poi: { lat: 30.769, lng: 120.761 }
  },
  {
    id: "jx_k_shiyanyou",
    stage: "kindergarten",
    zoneId: "jx_z_old_city",
    name: "嘉兴市实验幼儿园",
    tags: ["公办", "省一级", "普惠", "市属名园", "老城"],
    note: "市教育局直属省级示范实验园，保教口碑与活动课程在市区居前列，收费按省一级公办执行。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（5–6月登记）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实" },
    poi: { lat: 30.764, lng: 120.752 }
  },
  {
    id: "jx_k_yishu_kjc",
    stage: "kindergarten",
    zoneId: "jx_z_tech_city",
    name: "嘉兴市艺术幼儿园（科技城中心园）",
    tags: ["公办", "普惠", "科技城", "艺体特色", "硬件新"],
    note: "南湖区重点打造的科技城核心公办园（18 班规模、天骄花苑旁），硬件与艺体设施现代化；开办年限较新，探园建议关注空气与托班设置。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
    stageMeta: { enrollMonth: "9月（5–6月登记）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实" },
    poi: { lat: 30.749, lng: 120.846 }
  },
  {
    id: "jx_k_lvcheng",
    stage: "kindergarten",
    zoneId: "jx_z_tech_city",
    name: "嘉兴绿城育华附属幼儿园",
    tags: ["民办", "品牌", "托班", "双语", "全学段", "租房友好"],
    note: "绿城教育品牌配套园，环境精致、生活照护与人文特色突出，支持托班且不限户籍；学费属中高端民办档位，以园方公示为准。",
    fees: { tuitionMonthly: 3500, mealMonthly: 550, otherMonthly: 200 },
    scores: { overallScore: 5, teacherScore: 4, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollMonth: "春秋两季可询", hasNursery2yo: true, ratioText: "约 1:6（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "支持亲子过渡与个性化照护（探园确认）" },
    poi: { lat: 30.743, lng: 120.832 }
  },
  {
    id: "jx_k_shixue",
    stage: "kindergarten",
    zoneId: "jx_z_cbd",
    name: "嘉兴经开石雪幼儿园",
    tags: ["公办", "普惠", "托班", "国际商务区", "长水", "性价比"],
    note: "经开长水/国际商务区公办配套园，常态化开展 0–3 岁科学育儿与托幼衔接，保教费按经开公办普惠标准执行，性价比高。",
    fees: { tuitionMonthly: 700, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollMonth: "9月（5–6月登记）", hasNursery2yo: true, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "设有早期育儿衔接指导" },
    poi: { lat: 30.715, lng: 120.777 }
  },
  {
    id: "jx_k_nord",
    stage: "kindergarten",
    zoneId: "jx_z_cbd",
    name: "嘉兴诺德安达学校幼儿园部",
    tags: ["民办", "双语", "国际", "托班", "小班化", "租房友好"],
    note: "诺德安达国际化双语教育集团旗下幼儿园部，小班化中外教配合、硬件顶尖、支持 2 岁+ 托班且不限户籍；费用较高，以官方学年报价为准。",
    fees: { tuitionMonthly: 6800, mealMonthly: 700, otherMonthly: 300 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollMonth: "全年滚动面试/春秋入学", hasNursery2yo: true, ratioText: "小班化双语配比（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "支持分阶段渐进适应" },
    poi: { lat: 30.711, lng: 120.768 }
  },
  {
    id: "jx_k_qingan_xf",
    stage: "kindergarten",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴经开庆安幸福家园幼儿园",
    tags: ["民办", "普惠", "托班", "庆安系", "城南", "租房友好"],
    note: "经开城南街道天佑社区成熟品牌园（庆安幼教体系），管理扎实、开设托班、对周边租房家庭接纳度高。",
    fees: { tuitionMonthly: 1600, mealMonthly: 380, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollMonth: "春秋可询", hasNursery2yo: true, ratioText: "约 1:7（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "支持新生过渡期安抚" },
    poi: { lat: 30.731, lng: 120.744 }
  },
  {
    id: "jx_k_qingan_qh",
    stage: "kindergarten",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴庆安清华府邸幼儿园",
    tags: ["民办", "普惠", "托班", "庆安系", "城南", "租房友好"],
    note: "位于城南路与中环南路交叉口赞成清华府邸小区内，接送便利、开设托班，适合姚家荡与城南片区家庭。",
    fees: { tuitionMonthly: 1700, mealMonthly: 380, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollMonth: "春秋可询", hasNursery2yo: true, ratioText: "约 1:7（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实" },
    poi: { lat: 30.734, lng: 120.748 }
  },
  {
    id: "jx_k_shihe",
    stage: "kindergarten",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴世合双语幼儿园",
    tags: ["民办", "双语", "托班", "自然户外", "租房友好"],
    note: "依托世合生态社区打造的自然双语特色园，户外绿化空间充裕、支持托班且户籍不限；距市区中心略南，建议结合通勤实测。",
    fees: { tuitionMonthly: 4200, mealMonthly: 600, otherMonthly: 200 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
    stageMeta: { enrollMonth: "春秋可询", hasNursery2yo: true, ratioText: "小班双语配比（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "自然体验式过渡" },
    poi: { lat: 30.708, lng: 120.736 }
  },
  {
    id: "jx_k_shiwai_xh",
    stage: "kindergarten",
    zoneId: "jx_z_xiuzhou_new",
    name: "上海世外教育附属嘉兴秀湖实验幼儿园",
    tags: ["公办", "省一级", "普惠", "秀洲新区", "秀湖", "名校托管"],
    note: "秀洲区政府联合上海世外教育集团打造的公办托管标杆园（环秀路秀湖畔），公办收费享受优质品牌课程，人气极高。",
    fees: { tuitionMonthly: 750, mealMonthly: 320, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（5–6月秀洲登记）", hasNursery2yo: null, ratioText: "公办高配两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实适应机制" },
    poi: { lat: 30.775, lng: 120.698 }
  },
  {
    id: "jx_k_xz_shiyan",
    stage: "kindergarten",
    zoneId: "jx_z_xiuzhou_new",
    name: "嘉兴市秀洲区实验幼儿园（新城园区）",
    tags: ["公办", "省一级", "普惠", "秀洲新区", "龙头公办"],
    note: "秀洲区公办省一级龙头幼儿园，办学规模大、师资与教研积淀深厚，收费透明，属秀洲新区稳妥首选之一。",
    fees: { tuitionMonthly: 750, mealMonthly: 300, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollMonth: "9月（5–6月秀洲登记）", hasNursery2yo: null, ratioText: "公办两教一保（参考）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "需探园核实" },
    poi: { lat: 30.770, lng: 120.707 }
  },
  {
    id: "jx_k_aier",
    stage: "kindergarten",
    zoneId: "jx_z_gaozhao",
    name: "嘉兴爱尔幼儿园",
    tags: ["民办", "双语", "托班", "秀洲", "租房友好"],
    note: "嘉兴口碑较稳的民办多元特色幼儿园，开设托班、注重全人发展与生活习惯培养，对租房家庭报名较灵活。",
    fees: { tuitionMonthly: 2200, mealMonthly: 420, otherMonthly: 150 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollMonth: "春秋可询", hasNursery2yo: true, ratioText: "约 1:6–1:7（探园核实）", hasOutdoorYard: true, isNewRenovation: false, hasCctv: true, separationPolicy: "支持渐进陪园过渡" },
    poi: { lat: 30.779, lng: 120.692 }
  },

  /* ---------- 小学（11 所真实嘉兴小学） ---------- */
  {
    id: "jx_p_fucheng",
    stage: "primary",
    zoneId: "jx_z_old_city",
    name: "嘉兴市辅成小学",
    tags: ["公办", "名校", "老城", "百年名校"],
    note: "嘉兴市区百年公办顶流小学，校风严谨、素拓丰富；热门施教区常有学位预警，房户一致优先。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollRule: "公办划片（房户一致优先，关注预警）", hukouYears: "热门年份看落户先后，每年6月15日截止认定", rentPolicy: "纯租房按新居民积分统筹，难直接入热点校", aftercareText: "校内课后晚托至约17:30", feedMiddleName: "嘉兴市实验初级中学" },
    poi: { lat: 30.766, lng: 120.759 }
  },
  {
    id: "jx_p_shiyan",
    stage: "primary",
    zoneId: "jx_z_nanhu_new",
    name: "嘉兴市实验小学",
    tags: ["公办", "名校", "市直属", "南湖新区", "科创体育"],
    note: "嘉兴市教育局直属龙头公办小学，多校区集团化办学，师资与科创体育口碑领先。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "公办划片（房户一致优先）", hukouYears: "按当年招生公告与预警执行", rentPolicy: "租房需居住证+社保+积分统筹", aftercareText: "有校内课后托管服务", feedMiddleName: "嘉兴市清河中学" },
    poi: { lat: 30.745, lng: 120.778 }
  },
  {
    id: "jx_p_nanhu_sy",
    stage: "primary",
    zoneId: "jx_z_nanhu_new",
    name: "嘉兴南湖实验学校（小学部）",
    tags: ["公办", "南湖新区", "集团化", "九年一贯"],
    note: "南湖区优质集团化办学代表，现代化管理与教学质量在南湖新区广受认可。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
    stageMeta: { enrollRule: "公办划片", hukouYears: "房户一致优先", rentPolicy: "新居民积分统筹", aftercareText: "校内课后服务", feedMiddleName: "嘉兴市清河中学" },
    poi: { lat: 30.741, lng: 120.790 }
  },
  {
    id: "jx_p_tsinghua",
    stage: "primary",
    zoneId: "jx_z_tech_city",
    name: "清华附中嘉兴实验学校（小学部）",
    tags: ["公办", "名校合作", "科技城", "十二年一贯"],
    note: "清华大学附属中学与嘉兴市/南湖区共建市属公办名校，贯通培养起点高，是科技城核心教育名片。",
    fees: { tuitionMonthly: 0, mealMonthly: 300, otherMonthly: 150 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "市属公办划片/按当年细则", hukouYears: "关注科技城施教区当年政策", rentPolicy: "需居住证+积分按统筹政策", aftercareText: "校内课后托管", feedMiddleName: "清华附中嘉兴实验学校（初中部）" },
    poi: { lat: 30.751, lng: 120.849 }
  },
  {
    id: "jx_p_lvcheng",
    stage: "primary",
    zoneId: "jx_z_tech_city",
    name: "嘉兴绿城育华学校（小学部）",
    tags: ["民办", "品牌", "双语", "九年一贯", "租房友好"],
    note: "民办品牌全学段学校，校园环境与综合素养课程亮眼，支持走读/寄宿，招生不限学区房（超额摇号）。",
    fees: { tuitionMonthly: 3200, mealMonthly: 550, otherMonthly: 250 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "民办同步招生（超额电脑派位）", hukouYears: "不限学区房，符合市本级报名条件即可", rentPolicy: "租房/居住证合规可报民办摇号", aftercareText: "晚托与寄宿可选", feedMiddleName: "嘉兴一实学校" },
    poi: { lat: 30.742, lng: 120.831 }
  },
  {
    id: "jx_p_nenu",
    stage: "primary",
    zoneId: "jx_z_cbd",
    name: "嘉兴市东北师大南湖实验学校（小学部）",
    tags: ["公办", "高校合作", "九年一贯", "经开", "南湖"],
    note: "东北师范大学合作办学新秀，课程体系创新、热度上升快，小初衔接顺畅。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 4, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "公办划片（按施教区）", hukouYears: "房户一致优先", rentPolicy: "新居民积分统筹", aftercareText: "校内课后晚托", feedMiddleName: "嘉兴市东北师大南湖实验学校（初中部）" },
    poi: { lat: 30.723, lng: 120.786 }
  },
  {
    id: "jx_p_jk_sy",
    stage: "primary",
    zoneId: "jx_z_cbd",
    name: "嘉兴经开实验小学",
    tags: ["公办", "经开", "国际商务区", "性价比"],
    note: "经开区重点投入的新优质公办配套小学，硬件现代化，服务国际商务区与长水片区。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 100 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollRule: "经开区公办划片", hukouYears: "房户一致优先", rentPolicy: "经开新居民积分统筹", aftercareText: "校内课后托管", feedMiddleName: "嘉兴经开实验初级中学" },
    poi: { lat: 30.715, lng: 120.781 }
  },
  {
    id: "jx_p_yishi_jk",
    stage: "primary",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴一中实验经开学校（小学部）",
    tags: ["民办", "九年一贯", "姚家荡", "城南", "租房友好"],
    note: "姚家荡板块地标九年一贯制民办学校（腊梅路），传承嘉兴一实基因，小初衔接便利，无学区房硬门槛。",
    fees: { tuitionMonthly: 2600, mealMonthly: 450, otherMonthly: 200 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "民办同步招生（超额摇号）", hukouYears: "无房产学区要求，符合市区条件可报", rentPolicy: "租房持居住证合规可报民办", aftercareText: "完善晚托与寄宿可选", feedMiddleName: "嘉兴一中实验经开学校（初中部）" },
    poi: { lat: 30.724, lng: 120.736 }
  },
  {
    id: "jx_p_xz_sy",
    stage: "primary",
    zoneId: "jx_z_xiuzhou_new",
    name: "嘉兴市秀洲实验小学",
    tags: ["公办", "名校", "秀洲新区", "老牌"],
    note: "秀洲区本土老牌优质公办小学（吴越路附近），教学扎实、口碑长年在线。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 100 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollRule: "秀洲区公办划片", hukouYears: "房户一致优先，留意预警", rentPolicy: "秀洲新居民积分统筹", aftercareText: "校内课后托管", feedMiddleName: "嘉兴秀洲现代实验学校" },
    poi: { lat: 30.771, lng: 120.708 }
  },
  {
    id: "jx_p_shiwai_xh",
    stage: "primary",
    zoneId: "jx_z_xiuzhou_new",
    name: "上海世外教育附属嘉兴秀湖学校（小学部）",
    tags: ["公办", "名校合作", "秀湖", "秀洲新区", "国际化"],
    note: "秀湖核心板块引入上海世外品牌合作办学的现代化公办学校，与秀湖实验幼儿园同片区衔接方便。",
    fees: { tuitionMonthly: 0, mealMonthly: 300, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 4, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "秀洲区公办划片", hukouYears: "房户一致优先", rentPolicy: "新居民积分统筹", aftercareText: "校内课后服务", feedMiddleName: "嘉兴秀洲现代实验学校" },
    poi: { lat: 30.776, lng: 120.699 }
  },
  {
    id: "jx_p_sisu_xz",
    stage: "primary",
    zoneId: "jx_z_gaozhao",
    name: "上外秀洲外国语学校（小学部）",
    tags: ["公办", "九年一贯", "外语特色", "秀洲", "高照"],
    note: "上海外国语大学与秀洲区合作创办的公办九年一贯制学校，覆盖新城与高照交界多个社区，外语特色鲜明。",
    fees: { tuitionMonthly: 0, mealMonthly: 280, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
    stageMeta: { enrollRule: "秀洲区公办划片（覆盖新城/高照部分社区）", hukouYears: "房户一致优先", rentPolicy: "秀洲新居民积分统筹", aftercareText: "校内课后服务", feedMiddleName: "上外秀洲外国语学校（初中部）" },
    poi: { lat: 30.781, lng: 120.688 }
  },

  /* ---------- 初中（9 所真实嘉兴初中） ---------- */
  {
    id: "jx_m_shiyan",
    stage: "middle",
    zoneId: "jx_z_old_city",
    name: "嘉兴市实验初级中学",
    tags: ["公办", "名校", "老城", "口碑强校"],
    note: "嘉兴历史悠久的龙头公办初中集团（范蠡湖等校区），生源与师资稳居市区前列。",
    fees: { tuitionMonthly: 0, mealMonthly: 320, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollRule: "公办划片/学籍对口", highSchoolRate: "嘉兴市区公办第一梯队口碑", eveningStudy: "初三视安排有晚自习", boarding: "走读为主" },
    poi: { lat: 30.761, lng: 120.752 }
  },
  {
    id: "jx_m_qinghe",
    stage: "middle",
    zoneId: "jx_z_nanhu_new",
    name: "嘉兴市清河中学",
    tags: ["公办", "名校", "南湖新区", "加工能力强"],
    note: "嘉兴老牌稳妥公办强校，低调务实、教师团队经验足、中考加工能力口碑极佳。",
    fees: { tuitionMonthly: 0, mealMonthly: 320, otherMonthly: 120 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollRule: "公办划片对口", highSchoolRate: "公办中坚强校，口碑稳", eveningStudy: "有课后答疑与晚自习安排", boarding: "走读为主" },
    poi: { lat: 30.747, lng: 120.774 }
  },
  {
    id: "jx_m_tsinghua",
    stage: "middle",
    zoneId: "jx_z_tech_city",
    name: "清华附中嘉兴实验学校（初中部）",
    tags: ["公办", "十二年一贯", "科技城", "名校合作"],
    note: "市属公办十二年一贯制名校初中部，硬件与教研资源突出，科技城家庭重点关注标的。",
    fees: { tuitionMonthly: 0, mealMonthly: 350, otherMonthly: 150 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "公办一贯制/划片", highSchoolRate: "重点合作公办标杆（以官方发布为准）", eveningStudy: "有晚自习管理", boarding: "视当年政策提供住宿" },
    poi: { lat: 30.751, lng: 120.849 }
  },
  {
    id: "jx_m_nenu",
    stage: "middle",
    zoneId: "jx_z_cbd",
    name: "嘉兴市东北师大南湖实验学校（初中部）",
    tags: ["公办", "九年一贯", "高校合作", "经开"],
    note: "高校合作九年一贯制初中部，与小学部无缝衔接，免去小升初换校折腾。",
    fees: { tuitionMonthly: 0, mealMonthly: 320, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "九年一贯制/公办划片", highSchoolRate: "成长型名校合作校", eveningStudy: "校内晚托自习", boarding: "走读为主" },
    poi: { lat: 30.723, lng: 120.786 }
  },
  {
    id: "jx_m_jk_sy",
    stage: "middle",
    zoneId: "jx_z_cbd",
    name: "嘉兴经开实验初级中学",
    tags: ["公办", "经开", "国际商务区", "性价比"],
    note: "经开国际商务区重点公办初中，配套新、管理严，承接经开实验小学等周边生源。",
    fees: { tuitionMonthly: 0, mealMonthly: 320, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 4, safetyScore: 4 },
    stageMeta: { enrollRule: "经开区公办划片", highSchoolRate: "经开公办重点建设校", eveningStudy: "常规晚自习", boarding: "走读为主" },
    poi: { lat: 30.716, lng: 120.783 }
  },
  {
    id: "jx_m_yishi_jk",
    stage: "middle",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴一中实验经开学校（初中部）",
    tags: ["民办", "九年一贯", "姚家荡", "城南", "租房友好"],
    note: "姚家荡民办九年一贯初中部，依托嘉兴一实体系，管理精细，适合想省去学区房顾虑的家庭。",
    fees: { tuitionMonthly: 2800, mealMonthly: 480, otherMonthly: 220 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "民办九年一贯直升/摇号", highSchoolRate: "民办口碑强校梯队", eveningStudy: "统一晚自习", boarding: "支持走读/寄宿" },
    poi: { lat: 30.724, lng: 120.736 }
  },
  {
    id: "jx_m_yishi",
    stage: "middle",
    zoneId: "jx_z_yaojiadang",
    name: "嘉兴一实学校（原嘉兴一中实验学校）",
    tags: ["民办", "名校", "口碑强校", "寄宿", "租房友好"],
    note: "嘉兴家长圈口碑极高的知名完全中学初中部，管理严谨、学风浓厚，全市本级可报（超额摇号）。",
    fees: { tuitionMonthly: 2800, mealMonthly: 500, otherMonthly: 220 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 5, safetyScore: 5 },
    stageMeta: { enrollRule: "民办同步招生（超额摇号）", highSchoolRate: "嘉兴头部口碑民办初中", eveningStudy: "规范晚自习", boarding: "支持寄宿/走读" },
    poi: { lat: 30.739, lng: 120.739 }
  },
  {
    id: "jx_m_xz_xd",
    stage: "middle",
    zoneId: "jx_z_xiuzhou_new",
    name: "嘉兴秀洲现代实验学校",
    tags: ["名校", "秀洲新区", "口碑强校", "精细管理"],
    note: "秀洲区乃至嘉兴市区极具口碑的优质初中，管理精细、学风扎实，中考升学表现长年坚挺。",
    fees: { tuitionMonthly: 0, mealMonthly: 350, otherMonthly: 150 },
    scores: { overallScore: 5, teacherScore: 5, facilityScore: 4, safetyScore: 5 },
    stageMeta: { enrollRule: "按当年秀洲区公办/体制招生政策执行", highSchoolRate: "嘉兴市区头部初中口碑", eveningStudy: "规范晚自习", boarding: "走读/视情况申请" },
    poi: { lat: 30.773, lng: 120.706 }
  },
  {
    id: "jx_m_sisu_xz",
    stage: "middle",
    zoneId: "jx_z_gaozhao",
    name: "上外秀洲外国语学校（初中部）",
    tags: ["公办", "九年一贯", "外语特色", "高照", "秀洲"],
    note: "公办九年一贯制初中部，小学部直升衔接顺滑，外语特色突出，适合扎根秀洲高照/新城家庭。",
    fees: { tuitionMonthly: 0, mealMonthly: 320, otherMonthly: 120 },
    scores: { overallScore: 4, teacherScore: 4, facilityScore: 5, safetyScore: 4 },
    stageMeta: { enrollRule: "九年一贯公办划片", highSchoolRate: "秀洲合作办学优质公办", eveningStudy: "常规晚自习", boarding: "走读为主" },
    poi: { lat: 30.781, lng: 120.688 }
  }
];

/* 7 条对应各板块的 12 年安家组合模板（按名称映射到上述真实对象） */
export const JIAXING_COMBOS = [
  { name: "南湖新区·成熟宜居公办线", zoneName: "南湖新区·凌公塘板块", kindergartenName: "嘉兴市第三幼儿园（南湖新区园）", primaryName: "嘉兴市实验小学", middleName: "嘉兴市清河中学", note: "公园+商圈+市直名校，兼顾居住品质与稳妥升学" },
  { name: "南湖老城·传统名校便利线", zoneName: "南湖老城·月河东栅板块", kindergartenName: "嘉兴市第一幼儿园", primaryName: "嘉兴市辅成小学", middleName: "嘉兴市实验初级中学", note: "百年名校与三甲医疗最集中，房租门槛友好" },
  { name: "科技城·次新盘贯通名校线", zoneName: "南湖科技城·大桥板块", kindergartenName: "嘉兴市艺术幼儿园（科技城中心园）", primaryName: "清华附中嘉兴实验学校（小学部）", middleName: "清华附中嘉兴实验学校（初中部）", note: "次新电梯盘集中，清华附中公办贯通培养" },
  { name: "经开国商·高铁新城普惠线", zoneName: "经开国际商务区·高铁南站板块", kindergartenName: "嘉兴经开石雪幼儿园", primaryName: "嘉兴市东北师大南湖实验学校（小学部）", middleName: "嘉兴市东北师大南湖实验学校（初中部）", note: "近高铁南站，普惠托幼衔接+高校合作九年一贯" },
  { name: "经开姚家荡·租房友好省心线", zoneName: "经开城南·姚家荡板块", kindergartenName: "嘉兴经开庆安幸福家园幼儿园", primaryName: "嘉兴一中实验经开学校（小学部）", middleName: "嘉兴一中实验经开学校（初中部）", note: "紧邻市一院与姚家荡公园，民办托班+九年一贯不绑死学区房" },
  { name: "秀洲秀湖·世外名校生态线", zoneName: "秀洲新区·秀湖新城板块", kindergartenName: "上海世外教育附属嘉兴秀湖实验幼儿园", primaryName: "上海世外教育附属嘉兴秀湖学校（小学部）", middleName: "嘉兴秀洲现代实验学校", note: "环秀湖生态+商业成熟+世外公办托管+秀洲口碑强校" },
  { name: "秀洲高照·高性价比九年一贯线", zoneName: "秀洲高照·运河新区板块", kindergartenName: "嘉兴爱尔幼儿园", primaryName: "上外秀洲外国语学校（小学部）", middleName: "上外秀洲外国语学校（初中部）", note: "月租低门槛+民办托班过渡+上外九年一贯衔接" }
];

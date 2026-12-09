export const CLINIC_CASES = [
  {
    id: "late_night_yin",
    title: "熬夜追剧的编辑",
    tag: "熬夜伤阴",
    story: "小林连续两周凌晨两点睡，白天口干、手心发热，晚上反而更精神。",
    steps: [
      { q: "这更像哪一类状态？", options: ["阳虚畏寒", "阴虚内热", "痰湿困重"], answer: 1, explain: "长期熬夜先耗阴液，常见口干、手足心热、入睡难。" },
      { q: "哪杯代茶饮更合适？", options: [{ label: "枸杞菊花茶", id: "gouqizi" }, { label: "干姜红枣茶", id: "ganjiang" }, { label: "陈皮山楂茶", id: "chenpi" }], answer: 0, explain: "枸杞滋补肝肾、益精明目，适合熬夜后的阴虚倾向。" },
      { q: "睡前按哪个穴位更稳妥？", options: [{ label: "合谷", id: "li4" }, { label: "风池", id: "gb20" }, { label: "太溪", id: "ki3" }], answer: 2, explain: "太溪为肾经原穴，轻揉有助于缓解腰酸咽干。" },
    ],
  },
  {
    id: "sitting_phlegm",
    title: "久坐工位的设计师",
    tag: "久坐痰湿",
    story: "阿青每天坐十小时，下午困重、腹胀，舌苔厚腻，脸上容易出油。",
    steps: [
      { q: "最贴近哪种证型？", options: ["脾虚湿困", "肝火上炎", "风寒束表"], answer: 0, explain: "久坐少动、甜腻饮食易生痰湿，表现为身重、腹胀、苔腻。" },
      { q: "哪味药食同源更合适？", options: [{ label: "阿胶", id: "ejiao" }, { label: "陈皮", id: "chenpi" }, { label: "肉桂", id: "rougui" }], answer: 1, explain: "陈皮理气健脾、燥湿化痰，适合湿重腹胀。" },
      { q: "配哪个穴位帮助祛湿？", options: [{ label: "百会", id: "gv20" }, { label: "阴陵泉", id: "sp9" }, { label: "肩井", id: "gb21" }], answer: 1, explain: "阴陵泉为脾经合穴，常按有助于健脾利湿。" },
    ],
  },
  {
    id: "ac_cold",
    title: "空调房里的程序员",
    tag: "空调风寒",
    story: "小周在空调风口坐了一天，晚上怕冷、无汗、清鼻涕，肩颈发紧。",
    steps: [
      { q: "这更像哪一类？", options: ["风热犯肺", "湿热蕴结", "风寒束表"], answer: 2, explain: "受凉后怕冷重、无汗、清涕，是风寒束表的典型表现。" },
      { q: "哪杯热饮更合适？", options: [{ label: "菊花茶", id: "juhua" }, { label: "生姜紫苏茶", id: "shengjiang" }, { label: "薏米赤小豆汤", id: "yiyiren" }], answer: 1, explain: "生姜、紫苏辛温解表，适合受寒初起。" },
      { q: "哪个穴位适合颈肩受寒？", options: [{ label: "大椎", id: "gv14" }, { label: "血海", id: "sp10" }, { label: "太冲", id: "lr3" }], answer: 0, explain: "大椎在颈后正中，热敷或轻揉有助于散寒。" },
    ],
  },
  {
    id: "pressure_liver",
    title: "赶项目的产品经理",
    tag: "压力肝郁",
    story: "小陈连续赶版本，胸口发闷、爱叹气、两胁胀，情绪一紧张就胃口差。",
    steps: [
      { q: "最贴近哪种证型？", options: ["肾阳虚衰", "肝郁脾虚", "心阴虚"], answer: 1, explain: "压力大、爱叹气、胸胁胀，常见肝气郁结兼脾运不健。" },
      { q: "哪杯茶更适合？", options: [{ label: "黄芪党参茶", id: "huangqi" }, { label: "肉桂红茶", id: "rougui" }, { label: "玫瑰花陈皮茶", id: "meiguihua" }], answer: 2, explain: "玫瑰花疏肝解郁，陈皮理气健脾。" },
      { q: "哪个穴位适合疏肝？", options: [{ label: "足三里", id: "st36" }, { label: "太冲", id: "lr3" }, { label: "肺俞", id: "bl13" }], answer: 1, explain: "太冲为肝经原穴，轻揉有助于舒畅情绪。" },
    ],
  },
  {
    id: "overeating",
    title: "聚餐后的胃胀",
    tag: "食积胃胀",
    story: "老王火锅烧烤连吃两顿，嗳气反酸、肚子胀，舌苔厚。",
    steps: [
      { q: "这类不适更偏向？", options: ["食积气滞", "气血两虚", "肾阴虚"], answer: 0, explain: "暴饮暴食后腹胀嗳气，多属食积气滞。" },
      { q: "哪味药食同源更适合？", options: [{ label: "熟地黄", id: "shudihuang" }, { label: "杜仲", id: "duzhong" }, { label: "山楂", id: "shanzha" }], answer: 2, explain: "山楂消食健胃、行气散瘀，适合肉食积滞。" },
      { q: "哪个穴位适合胃胀？", options: [{ label: "太溪", id: "ki3" }, { label: "中脘", id: "cv12" }, { label: "后溪", id: "si3" }], answer: 1, explain: "中脘在脐上四寸，掌心轻摩有助于和胃。" },
    ],
  },
  {
    id: "liver_fire",
    title: "火锅加熬夜的年轻人",
    tag: "肝火上炎",
    story: "小赵吃完麻辣火锅又熬夜，目赤、口苦、易怒，太阳穴胀痛。",
    steps: [
      { q: "最贴近哪种证型？", options: ["脾虚湿困", "肺气虚", "肝火上炎"], answer: 2, explain: "辛辣熬夜后目赤口苦、烦躁头痛，多属肝火上炎。" },
      { q: "哪杯茶更适合？", options: [{ label: "菊花决明子茶", id: "juhua" }, { label: "红枣桂圆茶", id: "dazao" }, { label: "生姜红糖茶", id: "shengjiang" }], answer: 0, explain: "菊花清肝明目，适合肝火偏旺的目赤口苦。" },
      { q: "哪个穴位可辅助清肝？", options: [{ label: "关元", id: "cv4" }, { label: "曲池", id: "li11" }, { label: "百会", id: "gv20" }], answer: 1, explain: "曲池为大肠经合穴，常按有助于清热。" },
    ],
  },
  {
    id: "worry_insomnia",
    title: "思虑过度的备考党",
    tag: "心脾两虚",
    story: "小许复习到深夜，心慌、健忘、睡不踏实，白天没胃口。",
    steps: [
      { q: "最贴近哪种证型？", options: ["肝火上炎", "心脾两虚", "湿热蕴结"], answer: 1, explain: "思虑过度耗伤心脾，常见心悸、健忘、食少乏力。" },
      { q: "哪味药食同源更适合？", options: [{ label: "薏苡仁", id: "yiyiren" }, { label: "菊花", id: "juhua" }, { label: "龙眼肉", id: "longyanrou" }], answer: 2, explain: "龙眼肉补益心脾、养血安神。" },
      { q: "哪个穴位适合安神？", options: [{ label: "神门", id: "ht7" }, { label: "合谷", id: "li4" }, { label: "阳陵泉", id: "gb34" }], answer: 0, explain: "神门为心经原穴，轻柔按揉有助于安神。" },
    ],
  },
  {
    id: "cold_diarrhea",
    title: "冰饮后的腹泻",
    tag: "脾胃虚寒",
    story: "小何连喝三杯冰奶茶，腹痛喜温、大便稀，手脚发凉。",
    steps: [
      { q: "这更像哪一类？", options: ["胃阴不足", "风热犯肺", "脾胃虚寒"], answer: 2, explain: "生冷伤中阳，腹痛喜温、便溏、手脚凉，多属脾胃虚寒。" },
      { q: "哪杯热饮更合适？", options: [{ label: "桑葚汁", id: "sangshen" }, { label: "干姜红枣茶（少量）", id: "ganjiang" }, { label: "菊花茶", id: "juhua" }], answer: 1, explain: "干姜温中散寒，适合受凉后的脘腹冷痛。" },
      { q: "哪个穴位适合健脾温中？", options: [{ label: "太冲", id: "lr3" }, { label: "风池", id: "gb20" }, { label: "足三里", id: "st36" }], answer: 2, explain: "足三里为胃经合穴，常按有助于健脾和胃。" },
    ],
  },
  {
    id: "waist_cold",
    title: "腰酸怕冷的办公室人",
    tag: "肾阳虚",
    story: "老李腰膝酸软、夜尿多、怕冷，久坐后腰更沉。",
    steps: [
      { q: "最贴近哪种证型？", options: ["肾阳虚衰", "肾阴虚", "肝郁脾虚"], answer: 0, explain: "腰酸、夜尿多、畏寒，多属肾阳不足。" },
      { q: "哪味药食同源更适合？", options: [{ label: "麦冬", id: "maidong" }, { label: "杜仲", id: "duzhong" }, { label: "菊花", id: "juhua" }], answer: 1, explain: "杜仲补肝肾、强筋骨，适合腰膝酸软。" },
      { q: "哪个穴位适合温补肾阳？", options: [{ label: "神门", id: "ht7" }, { label: "曲池", id: "li11" }, { label: "肾俞", id: "bl23" }], answer: 2, explain: "肾俞在腰部，搓热双手上下摩有助于温养。" },
    ],
  },
  {
    id: "autumn_dry_cough",
    title: "秋燥干咳的老师",
    tag: "肺阴不足",
    story: "秋天气候干燥，小唐讲课多，咽干、干咳少痰、声音发哑。",
    steps: [
      { q: "这更像哪一类？", options: ["风寒束表", "肺阴不足", "痰湿困脾"], answer: 1, explain: "秋燥伤肺阴，常见咽干、干咳少痰。" },
      { q: "哪杯代茶饮更合适？", options: [{ label: "麦冬玉竹茶", id: "maidong" }, { label: "生姜紫苏茶", id: "shengjiang" }, { label: "陈皮山楂茶", id: "chenpi" }], answer: 0, explain: "麦冬养阴生津、润肺清心，适合咽干干咳。" },
      { q: "哪个穴位适合润肺利咽？", options: [{ label: "关元", id: "cv4" }, { label: "列缺", id: "lu7" }, { label: "血海", id: "sp10" }], answer: 1, explain: "列缺为肺经络穴，常按有助于缓解咽部不适。" },
    ],
  },
  {
    id: "period_stasis",
    title: "久坐痛经的上班族",
    tag: "气滞血瘀",
    story: "小周经期小腹刺痛、血块多，久坐后腰腹更胀。",
    steps: [
      { q: "最贴近哪种证型？", options: ["气血两虚", "肾阳虚衰", "气滞血瘀"], answer: 2, explain: "痛有定处、血块多，多属气滞血瘀。" },
      { q: "哪杯茶更合适（非孕期）？", options: [{ label: "阿胶红枣羹", id: "ejiao" }, { label: "玫瑰花山楂茶", id: "meiguihua" }, { label: "黄芪山药粥", id: "huangqi" }], answer: 1, explain: "玫瑰花行气解郁，山楂行气散瘀；孕期慎用。" },
      { q: "哪个穴位适合活血（非孕期）？", options: [{ label: "血海", id: "sp10" }, { label: "百会", id: "gv20" }, { label: "列缺", id: "lu7" }], answer: 0, explain: "血海与血分相关，孕期慎用，经期量多者轻手法。" },
    ],
  },
  {
    id: "damp_heat_acne",
    title: "爱奶茶烧烤的痘痘肌",
    tag: "湿热蕴结",
    story: "小梁爱喝奶茶吃烧烤，面部油腻、口苦、痘痘反复，大便黏。",
    steps: [
      { q: "最贴近哪种证型？", options: ["肺气虚", "湿热蕴结", "心阴虚"], answer: 1, explain: "油腻甜食加熬夜，面垢口苦、痘多、便黏，多属湿热。" },
      { q: "哪味药食同源更适合？", options: [{ label: "肉桂", id: "rougui" }, { label: "阿胶", id: "ejiao" }, { label: "薏苡仁", id: "yiyiren" }], answer: 2, explain: "薏苡仁利水渗湿、健脾除痹，适合湿热偏盛。" },
      { q: "哪个穴位适合清热利湿？", options: [{ label: "阴陵泉", id: "sp9" }, { label: "大椎", id: "gv14" }, { label: "神门", id: "ht7" }], answer: 0, explain: "阴陵泉健脾利湿，配合清淡饮食更稳妥。" },
    ],
  },
];

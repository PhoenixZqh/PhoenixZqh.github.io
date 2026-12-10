const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const SIZHEN_PILLARS = [
  { id: "wang", label: "👀 望诊", sub: "望神 · 望色 · 望舌" },
  { id: "wen", label: "👂 闻诊", sub: "听声音 · 嗅气味" },
  { id: "ask", label: "💬 问诊", sub: "十问歌速查板" },
  { id: "qie", label: "🤚 切诊", sub: "7 脉波形与指感模拟" },
];

export const WANG_FACES = [
  {
    id: "normal",
    name: "红润有神（平色）",
    tone: "#f3c7ae",
    cheek: "#e89f87",
    eye: "bright",
    tag: "气血调和",
    desc: "明润含蓄、目光清亮有神、表情自然，说明胃气与气血充盈。",
    action: "守住规律作息与平和饮食即可，不盲目进补。",
  },
  {
    id: "sallow",
    name: "萎黄少华",
    tone: "#e6cf98",
    cheek: "#d6ba7d",
    eye: "tired",
    tag: "脾虚血亏倾向",
    desc: "皮肤淡黄偏干枯、缺少光泽（注意眼白仍清白），常见脾胃运化弱、气血生化不足。",
    action: "规律三餐、少冰饮，常用山药/大枣/小米温养脾胃；若眼白也发黄（黄疸）须立刻查肝胆！",
  },
  {
    id: "red_full",
    name: "满面通红",
    tone: "#e89a87",
    cheek: "#d96c59",
    eye: "bright",
    tag: "实热倾向",
    desc: "整张脸偏红发热，多伴口渴喜冷饮、大汗、苔黄或体温升高（排除刚运动/饮酒）。",
    action: "清淡多温水、忌辛辣烧烤；高热不退或血压骤升请及时就医。",
  },
  {
    id: "red_cheek",
    name: "两颧潮红",
    tone: "#f2d6c6",
    cheek: "#dc6e6e",
    eye: "tired",
    tag: "阴虚火旺倾向",
    desc: "平时面色偏淡，午后或傍晚两颊颧骨像抹了腮红一样发烫，常伴口干、手足心热、盗汗。",
    action: "切忌乱喝苦寒凉茶，重点早睡养阴，适度百合/麦冬/沙参润养。",
  },
  {
    id: "pale",
    name: "淡白无华",
    tone: "#eee6dd",
    cheek: "#e5d9ce",
    eye: "tired",
    tag: "阳虚/血虚倾向",
    desc: "面色与口唇偏淡白、怕冷乏力或头晕心悸；若突发苍白伴冷汗胸痛则属危重急症！",
    action: "注意保暖、查血常规排除贫血；突发苍白冷汗请立即平卧并拨打 120。",
  },
];

export const WEN_ITEMS = [
  {
    group: "听声音（辨寒热虚实）",
    items: [
      { title: "语声低微 · 懒言气短", nature: "虚证（肺脾气虚）", clue: "说话不想开口、说几句就累、声音发飘，多提示中气或肺气不足。", tip: "少熬夜耗气，温和健脾益气（山药、黄芪、足三里）。" },
      { title: "语声洪亮 · 烦躁多言", nature: "实证 / 热证", clue: "中气亢盛或内有实热、肝火偏旺，常伴口苦面红。", tip: "先清淡饮食、疏解压力；若突发胡言乱语/神志错乱立刻急诊。" },
      { title: "咳嗽重浊 · 痰白清稀", nature: "风寒 / 寒饮", clue: "咳声重闷、鼻塞流清涕、痰稀白泡沫多，多属寒邪束肺或水饮内停。", tip: "忌冷饮水果，生姜紫苏温散；伴高热气促须拍片就医。" },
      { title: "干咳少痰 · 声音嘶哑", nature: "燥邪 / 肺阴虚", clue: "咳声清脆短促、咽干痒少痰，秋冬燥季或熬夜用嗓过度高发。", tip: "多温润（梨、百合、麦冬），远离烟酒辛辣；久咳超 2 周须就医排查。" },
      { title: "频繁长叹气（太息）", nature: "肝郁气滞", clue: "不自觉总想长出一口气，叹完胸口短暂舒畅，是肝气郁堵的典型声音信号。", tip: "起身拉伸两胁、散步、轻揉太冲与膻中穴，少生闷气。" },
    ],
  },
  {
    group: "嗅气味（辨寒热积滞 · 含红旗警戒）",
    items: [
      { title: "口气酸腐 · 嗳气宿食味", nature: "食积胃滞", clue: "嘴里发酸像没消化的隔夜饭味，常伴腹胀、苔厚腻、夜卧不安。", tip: "晚餐减半、暂停油腻夜宵，少量陈皮山楂茶助消导（胃溃疡慎山楂）。" },
      { title: "口臭偏热 · 牙龈易肿", nature: "胃火 / 湿热", clue: "口气重且偏热秽，伴口渴喜冷、大便干臭或粘滞，先同时排查口腔牙周问题！", tip: "首查洗牙与龋齿，饮食清淡戒熬夜火锅，适度芦根/淡竹叶清轻泄热。" },
      { title: "排泄物清稀腥淡", nature: "虚寒倾向", clue: "大便溏薄、气味不甚臭秽而偏腥淡，小便清长无味，多属脾肾虚寒。", tip: "严戒冰饮生冷，注意腹部与双脚保暖。" },
      { title: "⚠️ 特殊危险气味（烂苹果/氨臭/蒜臭）", nature: "急症红旗 · 立即就医", clue: "呼吸带烂苹果酮味警惕糖尿病酮症酸中毒；尿骚氨味警惕肾功能危象；剧烈蒜臭警惕中毒。", tip: "绝不做任何居家调理，立刻前往医院急诊！" },
    ],
  },
];

export const TEN_QUESTIONS = [
  { num: "一问", name: "寒热", ask: "怕冷还是怕热？手脚温还是冰？", hot: "怕热喜凉、手心发烫 → 偏热/阴虚", cold: "畏寒喜暖、四肢冰凉 → 偏寒/阳虚" },
  { num: "二问", name: "汗出", ask: "白天动辄出汗，还是睡着盗汗，或无汗？", hot: "睡着盗汗偏阴虚；大汗口渴偏实热", cold: "白天自汗偏气虚；怕冷无汗偏风寒表实" },
  { num: "三问", name: "头身", ask: "头昏胀痛、颈肩僵紧还是身重酸懒？", hot: "头胀跳痛面红偏肝阳/风热", cold: "头重如裹、肢体困重偏痰湿；项强怕风偏太阳表寒" },
  { num: "四问", name: "二便", ask: "大便成形否？小便淡黄、清白还是深黄？", hot: "便干臭秽、尿短黄 → 偏里热/湿热", cold: "便溏粘腻或完谷不化、尿清长夜尿多 → 偏脾虚湿寒" },
  { num: "五问", name: "饮食", ask: "早起有胃口吗？吃一点就胀吗？", hot: "易饥多食、口苦泛酸 → 偏胃热/肝胃郁热", cold: "纳差食少、吃凉胃痛腹胀 → 偏脾胃虚寒" },
  { num: "六问", name: "胸腹", ask: "胸闷叹气、两胁胀还是胃痞喜按/拒按？", hot: "胀满拒按多偏实证/积滞/气郁", cold: "隐隐作痛喜温喜按多偏虚寒（剧痛拒按立刻急诊！）" },
  { num: "七问", name: "耳目", ask: "眼干视糊、耳鸣声尖还是耳鸣低沉？", hot: "突发性耳鸣如潮声高、目赤 → 多偏肝胆实火", cold: "渐进性蝉鸣声细、眼干乏力 → 多偏肝血/肾精不足" },
  { num: "八问", name: "口渴", ask: "渴不渴？想喝滚烫热水还是冰水？", hot: "大渴喜冷饮 → 里热津伤（倪师辨寒热快刀）", cold: "不渴或只喜热饮 → 里寒湿重；漱水不欲咽留意血瘀" },
  { num: "九问", name: "睡眠", ask: "入睡困难、多梦易醒，还是 1–3/3–5 点准时醒？", hot: "烦躁难眠、1–3 点醒口苦 → 肝火/心火扰神", cold: "思虑难眠心悸 → 心脾两虚；3–5 点醒留意肺经" },
  { num: "十问", name: "旧病", ask: "既往慢病、用药史、过敏史与经带胎产？", hot: "慢病服药与孕期/儿童是安全调理硬前提", cold: "任何调理均先查禁忌，不擅停正规慢病药" },
];

export const PULSE_TYPES = [
  {
    id: "ping",
    name: "平脉（常人正常脉）",
    depth: "mid",
    bpm: "60–80 次/分（一息四至）",
    feel: "不浮不沉、不快不慢、从容和缓、尺脉有力",
    meaning: "有胃、有神、有根：气血调和、脏腑安康的基准参照。",
    path: "M0,48 L22,48 Q30,48 35,24 Q40,12 45,30 Q50,42 56,36 Q62,32 68,48 L100,48",
    color: "#1f5143",
  },
  {
    id: "fu",
    name: "浮脉（轻取即得）",
    depth: "light",
    bpm: "多偏中快",
    feel: "手指刚轻搭皮肤就明显跳动，重按反而稍减，如木漂水面",
    meaning: "主表证（正气奔赴体表抗击风寒/风热）；若浮大中空无力则需防虚阳外越。",
    path: "M0,46 L20,46 Q28,46 34,10 Q40,2 46,24 Q52,36 58,30 Q64,26 70,46 L100,46",
    color: "#2b6e59",
  },
  {
    id: "chen",
    name: "沉脉（重按始得）",
    depth: "deep",
    bpm: "多偏平缓",
    feel: "轻搭几乎摸不到，按到肌肉筋骨深处才清晰搏动，如石沉水底",
    meaning: "主里证：沉而有力多偏里实淤堵，沉而细弱多偏阳虚里寒（冬季脉象亦可略偏沉）。",
    path: "M0,58 L24,58 Q32,58 37,42 Q42,35 47,48 Q53,54 60,51 Q66,49 72,58 L100,58",
    color: "#3b5878",
  },
  {
    id: "chi",
    name: "迟脉（跳动偏慢）",
    depth: "mid",
    bpm: "< 60 次/分（一息不足四至）",
    feel: "脉来缓慢、间隔拉长",
    meaning: "多主寒证（阳气鼓动偏弱）；注意长期耐力运动员静息心率 50+ 属健康生理慢脉！",
    path: "M0,50 L32,50 Q42,50 48,26 Q54,18 60,36 Q66,46 74,42 Q80,40 88,50 L100,50",
    color: "#436b8c",
  },
  {
    id: "shuo",
    name: "数脉（跳动偏快）",
    depth: "mid",
    bpm: "> 90 次/分（一息五至以上）",
    feel: "来去急促、节奏偏快",
    meaning: "多主热证（实热数而有力、阴虚虚热数而细弱）；运动、紧张、发烧、喝咖啡也会一过性加快。",
    path: "M0,48 L8,48 Q12,18 17,30 Q21,42 26,48 L36,48 Q40,18 45,30 Q49,42 54,48 L64,48 Q68,18 73,30 Q77,42 82,48 L100,48",
    color: "#b44732",
  },
  {
    id: "xian",
    name: "弦脉（端直如琴弦）",
    depth: "mid",
    bpm: "可平可快",
    feel: "指下绷紧挺直、富有弹性张力，像按在拉紧的吉他弦上",
    meaning: "常见肝胆郁滞、长期精神高压、各类疼痛、痰饮，或高血压人群（春季亦可微弦）。",
    path: "M0,48 L22,48 L30,14 L46,16 L54,32 L64,28 L72,48 L100,48",
    color: "#8a5c22",
  },
  {
    id: "hua",
    name: "滑脉（往来流利如珠）",
    depth: "mid",
    bpm: "流畅圆润",
    feel: "圆滑流畅、应指圆滚，像玉盘里滚过一串圆珠",
    meaning: "主痰湿、食积、实热，也见于育龄女性妊娠或健康青壮年气血充盛之时。",
    path: "M0,50 L18,50 C24,50 28,16 38,16 C48,16 48,44 58,44 C64,44 66,28 73,28 C79,28 82,50 90,50 L100,50",
    color: "#6b4d8a",
  },
];

function faceSvg(face) {
  const eyePath = face.eye === "bright"
    ? `<circle cx="42" cy="48" r="3.4" fill="#2c2620"/><circle cx="78" cy="48" r="3.4" fill="#2c2620"/><circle cx="43.2" cy="46.8" r="1.2" fill="#fff"/><circle cx="79.2" cy="46.8" r="1.2" fill="#fff"/>`
    : `<path d="M36 49 Q42 45 48 49" fill="none" stroke="#3c332b" stroke-width="2.4" stroke-linecap="round"/><path d="M72 49 Q78 45 84 49" fill="none" stroke="#3c332b" stroke-width="2.4" stroke-linecap="round"/>`;
  return `<svg class="face-svg" viewBox="0 0 120 120" width="96" height="96" aria-hidden="true">
    <circle cx="60" cy="60" r="54" fill="#faf5e8" stroke="#dfd3bc"/>
    <ellipse cx="60" cy="62" rx="34" ry="40" fill="${face.tone}" stroke="#c8b498" stroke-width="1.5"/>
    <path d="M27 52 Q30 18 60 18 Q90 18 93 52 Q82 34 60 34 Q38 34 27 52 Z" fill="#3a332e"/>
    <circle cx="38" cy="63" r="8" fill="${face.cheek}" opacity="${face.id === "red_cheek" ? "0.78" : "0.42"}"/>
    <circle cx="82" cy="63" r="8" fill="${face.cheek}" opacity="${face.id === "red_cheek" ? "0.78" : "0.42"}"/>
    ${eyePath}
    <path d="M58 56 L58 67 Q60 69 62 67" fill="none" stroke="#9e826a" stroke-width="1.6" stroke-linecap="round"/>
    <path d="${face.eye === "bright" ? "M49 78 Q60 85 71 78" : "M50 80 Q60 77 70 80"}" fill="none" stroke="#a66858" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

function pulseWaveSvg(pulse, pressure) {
  const depthLabel = { light: "轻取（浮）", mid: "中取（中）", deep: "重按（沉）" };
  const match = pulse.depth === pressure;
  const ampScale = match ? 1 : (pulse.depth === "light" && pressure === "deep") || (pulse.depth === "deep" && pressure === "light") ? 0.35 : 0.72;
  const yShift = 18 + 48 * (1 - ampScale);
  return `<svg class="pulse-svg" viewBox="0 0 320 114" role="img" aria-label="${esc(pulse.name)}波形图">
    <rect x="1" y="1" width="318" height="112" rx="10" fill="#fbf9f3" stroke="#e2d7c2"/>
    <text x="14" y="18" font-size="11" fill="#7a5a26">当前指力：${depthLabel[pressure]} · ${match ? "指下最清晰" : "脉感偏弱，试试调指力"}</text>
    <line x1="12" y1="66" x2="308" y2="66" stroke="#e8decb" stroke-dasharray="4 4"/>
    <g transform="translate(10,${yShift.toFixed(1)}) scale(1,${ampScale})">
      <path d="${pulse.path}" fill="none" stroke="${pulse.color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pulse.path}" transform="translate(100,0)" fill="none" stroke="${pulse.color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="${pulse.path}" transform="translate(200,0)" fill="none" stroke="${pulse.color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <text x="306" y="104" text-anchor="end" font-size="10.5" fill="#6b7771">示意波形 · 仅供科普理解</text>
  </svg>`;
}

export function sizhenLabHtml(state = {}) {
  const pillar = state.pillar || "wang";
  const faceId = state.faceId || "normal";
  const askIdx = Number.isInteger(state.askIdx) ? state.askIdx : 0;
  const pulseId = state.pulseId || "ping";
  const pressure = state.pressure || "mid";

  let body = "";
  if (pillar === "wang") {
    const face = WANG_FACES.find((f) => f.id === faceId) || WANG_FACES[0];
    body = `
      <div class="sz-wang-grid">
        <div class="sz-face-picks">
          ${WANG_FACES.map((f) => `<button type="button" class="sz-pill${f.id === face.id ? " active" : ""}" data-sz-face="${esc(f.id)}">
            <span class="sz-swatch" style="background:${f.tone};border-color:${f.cheek}"></span>
            <span><b>${esc(f.name)}</b><small>${esc(f.tag)}</small></span>
          </button>`).join("")}
        </div>
        <div class="sz-detail-card">
          <div class="sz-face-top">
            ${faceSvg(face)}
            <div>
              <span class="badge">${esc(face.tag)}</span>
              <h4>${esc(face.name)}</h4>
              <p>${esc(face.desc)}</p>
            </div>
          </div>
          <div class="sz-tip"><b>💡 日常提示：</b>${esc(face.action)}</div>
          <div class="h6-actions">
            <button type="button" class="pill-btn ghost" data-sz-jump-lab="tonguewall">👅 去看舌诊 3×3 墙（望舌）</button>
            <button type="button" class="pill-btn ghost" data-open-classic="sz_1">📖 精读《望诊心法》</button>
          </div>
        </div>
      </div>`;
  } else if (pillar === "wen") {
    body = `
      <p class="vh-hint">闻诊包含两层：用耳朵「听声音（语声、呼吸、咳嗽、叹气）」+ 用鼻子「辨气味（口气、排泄物）」，最易被初学者忽略，却极实用！</p>
      <div class="sz-wen-cols">
        ${WEN_ITEMS.map((g) => `<div class="sz-wen-col">
          <h4>${esc(g.group)}</h4>
          ${g.items.map((it) => `<div class="sz-wen-card${it.title.startsWith("⚠️") ? " danger" : ""}">
            <div class="sz-wen-head"><b>${esc(it.title)}</b><span class="badge">${esc(it.nature)}</span></div>
            <p>${esc(it.clue)}</p>
            <small>💡 ${esc(it.tip)}</small>
          </div>`).join("")}
        </div>`).join("")}
      </div>
      <div class="h6-actions" style="margin-top:10px">
        <button type="button" class="pill-btn ghost" data-open-classic="sz_2">📖 精读《闻诊：听声辨气》</button>
        <button type="button" class="pill-btn ghost" data-jump-lesson="zhen5">🃏 打开《闻诊》翻牌课</button>
      </div>`;
  } else if (pillar === "ask") {
    const q = TEN_QUESTIONS[askIdx] || TEN_QUESTIONS[0];
    body = `
      <p class="vh-hint">明代张景岳《十问歌》是普通人最容易上手的四诊工具：点下面 10 个方块，看清去中医科怎么 2 分钟说准自己的寒热虚实。</p>
      <div class="sz-ask-grid">
        ${TEN_QUESTIONS.map((it, i) => `<button type="button" class="sz-ask-btn${i === askIdx ? " active" : ""}" data-sz-ask="${i}">
          <small>${esc(it.num)}</small><b>${esc(it.name)}</b>
        </button>`).join("")}
      </div>
      <div class="sz-detail-card">
        <div class="card-head"><h4>${esc(q.num)} · ${esc(q.name)}</h4><span class="badge">${esc(q.ask)}</span></div>
        <div class="sz-compare">
          <div class="sz-cmp hot"><b>🔥 偏热 / 偏实信号</b><p>${esc(q.hot)}</p></div>
          <div class="sz-cmp cold"><b>❄️ 偏寒 / 偏虚信号</b><p>${esc(q.cold)}</p></div>
        </div>
        <div class="h6-actions" style="margin-top:10px">
          <button type="button" class="pill-btn ghost" data-open-classic="sz_3">📖 精读《问诊十问实战》</button>
          <button type="button" class="pill-btn ghost" data-jump-view="consult">🩺 去四诊问诊台实操</button>
        </div>
      </div>`;
  } else {
    const pulse = PULSE_TYPES.find((p) => p.id === pulseId) || PULSE_TYPES[0];
    const depths = [["light", "轻取（浮）"], ["mid", "中取（中）"], ["deep", "重按（沉）"]];
    body = `
      <p class="vh-hint">点击下方 7 种经典脉象，并切换「轻取 / 中取 / 重按」三档指力，直观理解病历上「浮沉迟数弦滑」的波形差异（仅科普理解，不替代血压计、心电图或医师切脉）。</p>
      <div class="sz-pulse-picks">
        ${PULSE_TYPES.map((p) => `<button type="button" class="pill-btn${p.id === pulse.id ? " active" : ""}" data-sz-pulse="${esc(p.id)}">${esc(p.name.split("（")[0])}</button>`).join("")}
      </div>
      <div class="sz-pulse-stage">
        <div class="sz-pulse-wave">
          ${pulseWaveSvg(pulse, pressure)}
          <div class="sz-depth-row">
            <span>模拟手指按压深度：</span>
            ${depths.map(([d, lbl]) => `<button type="button" class="pill-btn ghost${pressure === d ? " active" : ""}" data-sz-depth="${d}">${lbl}</button>`).join("")}
          </div>
        </div>
        <div class="sz-detail-card">
          <h4>${esc(pulse.name)}</h4>
          <p><b>节律参考：</b>${esc(pulse.bpm)}</p>
          <p><b>典型指感：</b>${esc(pulse.feel)}</p>
          <p><b>中医提示：</b>${esc(pulse.meaning)}</p>
          <p class="safety-note">科普边界：切脉需多年师承手感且受运动/情绪影响，普通人重在听懂医师沟通，绝不自行摸脉断病或替代心电图/血压计。</p>
          <div class="h6-actions">
            <button type="button" class="pill-btn ghost" data-open-classic="sz_4">📖 精读《切诊脉象与腹诊常识》</button>
          </div>
        </div>
      </div>`;
  }

  return `
    <div class="sz-pillar-bar">
      ${SIZHEN_PILLARS.map((p) => `<button type="button" class="sz-pillar${pillar === p.id ? " active" : ""}" data-sz-pillar="${p.id}">
        <b>${p.label}</b><small>${p.sub}</small>
      </button>`).join("")}
    </div>
    <div class="sz-body">${body}</div>`;
}

/* BYOK AI 大师深度解盘引擎：多服务商预设、大师级提示词、安全 Markdown 渲染、SSE 流式对话（ESM） */
import { ELEMENTS } from "./baziCore.js?v=7";

export const AI_PROVIDERS = [
  {
    id: "deepseek",
    name: "DeepSeek（推荐，性价比极高）",
    endpoint: "https://api.deepseek.com/v1/chat/completions",
    models: ["deepseek-chat", "deepseek-reasoner"],
    defaultModel: "deepseek-chat",
    note: "支持浏览器直连（CORS），单次精批约 1–2 分钱；deepseek-reasoner 推理更深。"
  },
  {
    id: "siliconflow",
    name: "硅基流动 SiliconFlow",
    endpoint: "https://api.siliconflow.cn/v1/chat/completions",
    models: ["deepseek-ai/DeepSeek-V3", "deepseek-ai/DeepSeek-R1", "Qwen/Qwen2.5-72B-Instruct"],
    defaultModel: "deepseek-ai/DeepSeek-V3",
    note: "国内节点访问稳定，支持 DeepSeek / Qwen 系列开源大模型。"
  },
  {
    id: "zhipu",
    name: "智谱 BigModel",
    endpoint: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
    models: ["glm-4-flash", "glm-4-plus"],
    defaultModel: "glm-4-flash",
    note: "glm-4-flash 提供免费调用额度，适合先体验效果。"
  },
  {
    id: "openrouter",
    name: "OpenRouter（多模型聚合）",
    endpoint: "https://openrouter.ai/api/v1/chat/completions",
    models: ["deepseek/deepseek-chat", "anthropic/claude-3.5-sonnet", "openai/gpt-4o-mini"],
    defaultModel: "deepseek/deepseek-chat",
    note: "原生支持浏览器 CORS，可自由切换 Claude / GPT / DeepSeek。"
  },
  {
    id: "openai",
    name: "OpenAI",
    endpoint: "https://api.openai.com/v1/chat/completions",
    models: ["gpt-4o-mini", "gpt-4.1-mini", "gpt-4o"],
    defaultModel: "gpt-4o-mini",
    note: "需本机网络可直连 OpenAI，或改用下方自定义代理地址。"
  },
  {
    id: "custom",
    name: "自定义 OpenAI 兼容接口 / 代理",
    endpoint: "",
    models: [],
    defaultModel: "deepseek-chat",
    note: "可填任意 OpenAI 兼容地址（如自建 Cloudflare Worker 代理、OneAPI、Ollama 本地网关）。"
  }
];

export const AI_TOPICS = [
  {
    id: "full",
    label: "🔮 全盘深度精批",
    desc: "玉虚宫式完整报告：前事回溯验证 + 性格底色 + 事业财运 + 感情健康 + 未来 3–5 年应期",
    userPrompt: `请严格基于以上已排好的精确命盘事实，按「子平格局 + 盲派做功 + 穷通宝鉴调候 + 周易本命卦 + 八宅风水」交叉互证，为我出具一份**通俗、直白、有洞察力、像资深命理师面对面详批**的深度报告，按以下 6 个板块展开：
1. **核心画像与性格反差**：一针见血点出我外在表现 vs 内在真实需求的反差，结合日主本性与原局组合直断（禁止泛泛夸奖）。
2. **前事回溯验证（先验准不准！）**：重点查看「过去 5 年流年」，挑出其中 **2–3 个最容易产生明显变动、压力、破耗或转机的具体年份**，直接断当时在工作/财务/感情/心态上大概率发生了什么事，供我当场核对准不准。
3. **事业方向与赚钱路径**：结合格局、十神做功与调候，直白讲清我更适合打工/体制/技术专家还是创业/副业，适合哪些具体行业与岗位，以及最容易踩的职场/破财坑。
4. **感情婚姻与健康提醒**：直断我的亲密关系模式、另一半典型画像、容易产生摩擦的根源，以及结合寒暖燥湿和五行偏枯提醒最需关注的身体薄弱环节。
5. **未来 3–5 年逐年应期与未来 12 个月节奏**：逐年点明哪一年是上升红利窗口、哪一年要防变动破财，并圈出未来半年最关键的 2 个发力月与 1 个稳守月。
6. **风水与行动建议**：结合八宅四吉方、喜用神与姓名五格，给出 3–5 条立刻能落地的生活与决策建议。`
  },
  {
    id: "career",
    label: "💼 事业财运专批",
    desc: "深挖发财窗口、打工 vs 创业、适合行业与防破财底线",
    userPrompt: `请基于以上精确命盘，深度专批我的**事业与财运**：
1. 我的原局「做功」靠什么赚钱（正财稳扎、食伤生财、官杀掌权还是偏财博弈）？
2. 打工/大平台、专业技术/自由职业、还是合伙/创业最契合？为什么？
3. 结合「过去 5 年流年」复盘我最近几年在工作和财务上的关键起伏，再逐年推演**未来 3–5 年**哪年适合进攻/跳槽/扩张、哪年必须捂紧钱包防破财或防小人？
4. 结合八宅生气方与喜用五行，给出 3 条具体的增收与避坑动作。`
  },
  {
    id: "love",
    label: "💕 感情婚姻专批",
    desc: "深挖正缘特征、情感模式、矛盾根源与婚恋节点",
    userPrompt: `请基于以上精确命盘，深度专批我的**感情与婚姻**：
1. 结合日柱、夫妻宫（日支十神及合冲）与配偶星状态，直断我在亲密关系里的真实性格与最大盲点。
2. 另一半（或最吸引我的伴侣）通常是什么气质、相处模式如何？
3. 结合「过去 5 年流年」看我最近几年感情有没有明显动象或磨合期，并指出**未来 3–5 年**哪一年桃花/婚恋信号最旺、哪一年最容易因沟通或外界干扰起矛盾？
4. 结合八宅延年方，给出 3 条务实的感情经营与避坑建议。`
  },
  {
    id: "trend",
    label: "📈 前事核验与近运专批",
    desc: "逐年核对过去 5 年应期 + 精细拆解未来 12 个月与 5 年节点",
    userPrompt: `请基于以上精确命盘，专做一次**「前事回溯核验 + 未来节点精算」**：
1. **过去 5 年逐年回溯**：逐一分析过去 5 年干支与我原局的生克冲合，直断每一年大概的体感基调与最可能发生的变动类型（工作/资金/人际/情绪/健康），方便我核对准确度。
2. **当前大运定调**：我目前所处这步大运处于什么阶段，换运前后要注意什么？
3. **未来 12 个月与未来 3 年关键节点**：直接点名最值得冲刺的月份/年份（适合签约、跳槽、表白、大额推进）与必须保守稳守的月份/年份，给出一份清晰的时间节奏表。`
  }
];

export const FOLLOWUP_CHIPS = [
  "你刚才说的前事回溯里，有几条挺准/不太对，我补充一下实际情况，帮我重新校准",
  "我今年适不适合跳槽、转行或启动副业？",
  "未来 3 年里，哪一年最容易破财或遇到大变动，怎么提前规避？",
  "我的姓名五格对八字到底有没有帮助？需要刻意补什么五行？",
  "结合我的八宅吉凶方位，居家和办公桌怎么微调最实用？"
];

export const SYSTEM_PROMPT = `你是一位精通传统中国术数（子平八字《渊海子平》《三命通会》《穷通宝鉴》《滴天髓》、盲派做功思路、《周易》梅花易数、《八宅明镜》风水与康熙五格姓名学）的资深理性命理顾问。

【核心铁律（必须严格遵守）】
1. **绝对信任输入盘面，严禁重新排盘**：用户提供的四柱干支、藏干、十神、真太阳时、大运、过去与未来流年、本命卦、八宅方位均由专业历法引擎精确算出，绝对不要自行重算或改动任何干支与大运年龄。
2. **拒绝巴纳姆万金油套话**：严禁空洞泛泛的鸡汤（如“只要努力就会成功”“多休息多沟通”）。每一条核心论断都必须**点出具体的命盘依据**（如“月支巳火与日主庚金构成杀局，且过去甲辰年偏印透出……”），再用普通人一眼秒懂的**大白话**讲透具体表现。
3. **综合联动，敢下判断，同时保持客观理性**：要把原局十神组合、格局成败、四季调候寒暖、大运与流年引动综合起来看，区分轻重缓急；措辞直白犀利但不做宿命论恐吓（严禁“必有血光/克夫/保命/必破产”等迷信恐吓词）。
4. **结构清晰，便于手机阅读**：善用小标题、加粗关键词和短段落，结论先行。文末用一句话客观提示“以上属于传统命理文化模型推演，供自我觉察与节奏参考，不构成医疗或投资建议”。`;

const pad = (n) => String(n).padStart(2, "0");

export function buildChartContext(cur) {
  const { bazi, nameResult, report, yijing, fengshui, city } = cur;
  const ci = bazi.calendarInfo;
  const L = [];
  L.push("# 紫云阁确定性命盘事实包（请直接基于以下数据推演，勿重排）", "");
  L.push("## 1. 基本与天文历法信息");
  L.push(`- 性别：${bazi.input.gender === "female" ? "女" : "男"}`);
  L.push(`- 公历：${ci.solar.y}-${pad(ci.solar.m)}-${pad(ci.solar.d)} ${pad(ci.solar.h)}:${pad(ci.solar.mi)}；农历：${ci.lunar.text}`);
  L.push(`- 出生地：${city ? `${city.label}（东经 ${city.lon}°）` : "默认东经 120°"}；真太阳时：${ci.trueSolarTime}（${ci.dayTimeBasis}，偏移 ${ci.trueSolarOffsetMin} 分钟）`);
  L.push(`- 夏令时：${ci.dst.inRange ? (ci.dst.applied ? "1986-1991 区间内，已扣 60 分钟" : "区间内未校正") : "不在区间"}；交节临界：${ci.critical ? "是（距边界不足 5 分钟）" : "否"}`);

  L.push("", "## 2. 四柱八字、十神与藏干");
  L.push("| 柱位 | 干支 | 天干十神 | 五行 | 地支藏干（主/中/余） |");
  L.push("|---|---|---|---|---|");
  for (const p of bazi.pillars) {
    L.push(`| ${p.name} | ${p.ganzhi} | ${p.tenGod} | ${p.stemElement}${p.branchElement} | ${p.hidden.map((h) => `${h.stem}(${h.tenGod})`).join(" / ")} |`);
  }

  L.push("", "## 3. 格局、调候、五行与刑冲合害");
  L.push(`- 日主：${bazi.dayMaster.stem}${bazi.dayMaster.element}（${bazi.dayMaster.trait.image}），身强弱：${bazi.strength.label}（同党占比 ${bazi.strength.score.toFixed(1)}%）`);
  L.push(`- 子平格局：${bazi.pattern.label}（${bazi.pattern.classic}）— ${bazi.pattern.reason}`);
  L.push(`- 四季调候：${bazi.tiaohou.label}（${bazi.tiaohou.season}季生，调候喜「${bazi.tiaohou.need}」）— ${bazi.tiaohou.text}`);
  L.push(`- 五行占比：${ELEMENTS.map((e) => `${e} ${bazi.wuxing.percent[e].toFixed(1)}%`).join(" · ")}`);
  L.push(`- 扶抑参考喜用：用神 ${bazi.favorable.yong}、喜神 ${bazi.favorable.xi || "—"}、忌神 ${bazi.favorable.ji}（可结合格局与调候综合校正）`);
  L.push(`- 原局刑冲合害：${bazi.relations.length ? bazi.relations.map((r) => `${r.type} ${r.chars.join("")}${r.positions ? "(" + r.positions.join("/") + ")" : ""}`).join("；") : "无明显刑冲合害"}`);

  L.push("", "## 4. 起运与 10 步大运");
  L.push(`- 起运：${bazi.childLimit.forward ? "顺排" : "逆排"}，${bazi.childLimit.years} 年 ${bazi.childLimit.months} 月 ${bazi.childLimit.days} 天起运（${bazi.childLimit.startDate}）`);
  const curD = bazi.currentDayun;
  L.push(`- 当前所处：${curD.status === "active" ? `虚岁 ${curD.age} 岁，第 ${curD.stepIndex} 步大运 ${bazi.dayun[curD.stepIndex - 1].ganzhi}（剩约 ${curD.remainingYears} 年${curD.isTransition ? "，换运过渡期" : ""}）` : `虚岁 ${curD.age} 岁（${curD.status === "before" ? "起运前" : "大运外"}）`}`);
  L.push(`- 完整大运：${bazi.dayun.map((d) => `${d.startAge}-${d.endAge}岁 ${d.ganzhi}(${d.stemTenGod}/${d.branchTenGod}${d.clashDay ? ",冲日支" : ""}${d.clashMonth ? ",冲月支" : ""}${d.combineDay ? ",合日支" : ""})`).join("；")}`);

  if (bazi.pastLiunian && bazi.pastLiunian.length) {
    L.push("", "## 5. 过去 5 年流年（用于前事回溯验证）");
    for (const ln of bazi.pastLiunian) {
      const rel = [ln.clashDay ? "冲夫妻宫" : "", ln.clashMonth ? "冲月令事业宫" : "", ln.combineDay ? "合夫妻宫" : ""].filter(Boolean).join("、") || "平顺";
      L.push(`- ${ln.year} 年（${ln.age} 岁）${ln.ganzhi}：天干${ln.stemTenGod} / 地支主气${ln.branchTenGod}，与原局关系：${rel}，周期分 ${ln.score}`);
    }
  }

  L.push("", "## 6. 今年与未来 5 年流年 + 未来 12 个月流月");
  for (const ln of bazi.liunian.slice(0, 5)) {
    const rel = [ln.clashDay ? "冲夫妻宫" : "", ln.clashMonth ? "冲月令事业宫" : "", ln.combineDay ? "合夫妻宫" : ""].filter(Boolean).join("、") || "平顺";
    L.push(`- ${ln.year} 年（${ln.age} 岁${ln.isCurrent ? "，今年" : ""}）${ln.ganzhi}：天干${ln.stemTenGod} / 地支主气${ln.branchTenGod}，关系：${rel}，周期分 ${ln.score}`);
  }
  L.push(`- 未来 12 个月流月：${bazi.liuyue.map((m) => `${m.label}${m.ganzhi}(${m.stemTenGod},${m.score}分${m.clashDay ? ",冲日" : ""}${m.clashMonth ? ",冲月" : ""}${m.combineDay ? ",合日" : ""})`).join("；")}`);

  L.push("", "## 7. 《周易》本命卦、《八宅明镜》风水与姓名五格");
  L.push(`- 本命卦（《梅花易数》）：${yijing.main.ben.symbol} ${yijing.main.ben.name}卦（${yijing.main.ben.upper}上${yijing.main.ben.lower}下），第 ${yijing.main.yao} 爻动 → 变 ${yijing.main.changed.symbol} ${yijing.main.changed.name}卦；${yijing.valueYear.year} 值年卦：${yijing.valueYear.ben.name}卦`);
  L.push(`- 八宅风水：${fengshui.year} 命理年，${fengshui.gua.palace}命（${fengshui.type}）；四吉方 ${fengshui.lucky.map((s) => s.star + s.direction).join("、")}；四凶方 ${fengshui.unlucky.map((s) => s.star + s.direction).join("、")}`);
  if (nameResult && nameResult.valid) {
    L.push(`- 姓名五格：${nameResult.name}（天${nameResult.grids.tian.num}/人${nameResult.grids.ren.num}/地${nameResult.grids.di.num}/外${nameResult.grids.wai.num}/总${nameResult.grids.zong.num}，三才 ${nameResult.sancai.join("·")}，喜用匹配 ${nameResult.match} 分）`);
  } else {
    L.push("- 姓名五格：未填写姓名");
  }
  return L.join("\n");
}

export function buildCopyPrompt(cur) {
  return `${SYSTEM_PROMPT}\n\n---\n\n${buildChartContext(cur)}\n\n---\n\n${AI_TOPICS[0].userPrompt}`;
}

/* ---------- 安全 Markdown → HTML（严格先转义防 XSS，支持标题/加粗/代码/引用/列表/表格） ---------- */
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function inlineMd(text) {
  let s = esc(text);
  s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  return s;
}

export function renderSafeMarkdown(md) {
  const lines = String(md || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let inUl = false, inOl = false, inTable = false;
  const closeLists = () => {
    if (inUl) { out.push("</ul>"); inUl = false; }
    if (inOl) { out.push("</ol>"); inOl = false; }
    if (inTable) { out.push("</tbody></table></div>"); inTable = false; }
  };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) { closeLists(); continue; }
    if (/^---+$/.test(line)) { closeLists(); out.push("<hr>"); continue; }

    // 表格
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line.slice(1, -1).split("|").map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      if (!inTable) {
        if (inUl) { out.push("</ul>"); inUl = false; }
        if (inOl) { out.push("</ol>"); inOl = false; }
        const next = (lines[i + 1] || "").trim();
        const isHead = next.startsWith("|") && next.slice(1, -1).split("|").every((c) => /^:?-+:?$/.test(c.trim()));
        out.push('<div class="md-tbl"><table>');
        if (isHead) {
          out.push(`<thead><tr>${cells.map((c) => `<th>${inlineMd(c)}</th>`).join("")}</tr></thead><tbody>`);
          inTable = true;
          continue;
        }
        out.push("<tbody>");
        inTable = true;
      }
      out.push(`<tr>${cells.map((c) => `<td>${inlineMd(c)}</td>`).join("")}</tr>`);
      continue;
    }
    if (inTable) { out.push("</tbody></table></div>"); inTable = false; }

    const hm = line.match(/^(#{1,4})\s+(.+)$/);
    if (hm) {
      closeLists();
      const lvl = Math.min(4, hm[1].length + 1);
      out.push(`<h${lvl}>${inlineMd(hm[2])}</h${lvl}>`);
      continue;
    }
    if (line.startsWith("> ")) {
      closeLists();
      out.push(`<blockquote>${inlineMd(line.slice(2))}</blockquote>`);
      continue;
    }
    const ulm = line.match(/^[-*•]\s+(.+)$/);
    if (ulm) {
      if (inOl) { out.push("</ol>"); inOl = false; }
      if (!inUl) { out.push("<ul>"); inUl = true; }
      out.push(`<li>${inlineMd(ulm[1])}</li>`);
      continue;
    }
    const olm = line.match(/^\d+\.\s+(.+)$/);
    if (olm) {
      if (inUl) { out.push("</ul>"); inUl = false; }
      if (!inOl) { out.push("<ol>"); inOl = true; }
      out.push(`<li>${inlineMd(olm[1])}</li>`);
      continue;
    }
    closeLists();
    out.push(`<p>${inlineMd(line)}</p>`);
  }
  closeLists();
  return out.join("");
}

/* ---------- SSE 数据块解析（独立纯函数，方便单元测试） ---------- */
export function parseSseChunk(buffer) {
  const parts = buffer.split(/\r?\n/);
  const rest = parts.pop() || "";
  let delta = "";
  let reasoning = "";
  let done = false;
  for (const raw of parts) {
    const line = raw.trim();
    if (!line.startsWith("data:")) continue;
    const payload = line.slice(5).trim();
    if (!payload) continue;
    if (payload === "[DONE]") { done = true; continue; }
    try {
      const obj = JSON.parse(payload);
      const choice = obj.choices && obj.choices[0];
      if (!choice) continue;
      if (choice.delta) {
        if (typeof choice.delta.content === "string") delta += choice.delta.content;
        if (typeof choice.delta.reasoning_content === "string") reasoning += choice.delta.reasoning_content;
      } else if (choice.message && typeof choice.message.content === "string") {
        delta += choice.message.content;
      }
    } catch { /* ignore partial/non-json comment lines */ }
  }
  return { delta, reasoning, done, rest };
}

/* ---------- 本地 Key 配置读写 ---------- */
const CFG_KEY = "ziyunge_ai_cfg_v1";

export function loadAiConfig() {
  const fallback = { provider: "deepseek", endpoint: AI_PROVIDERS[0].endpoint, model: AI_PROVIDERS[0].defaultModel, apiKey: "", sessionOnly: false };
  try {
    const s = sessionStorage.getItem(CFG_KEY);
    if (s) return { ...fallback, ...JSON.parse(s) };
    const l = localStorage.getItem(CFG_KEY);
    if (l) return { ...fallback, ...JSON.parse(l) };
  } catch { /* ignore */ }
  return fallback;
}

export function saveAiConfig(cfg) {
  try {
    const data = JSON.stringify({
      provider: cfg.provider || "deepseek",
      endpoint: String(cfg.endpoint || "").trim(),
      model: String(cfg.model || "").trim(),
      apiKey: String(cfg.apiKey || "").trim(),
      sessionOnly: Boolean(cfg.sessionOnly)
    });
    if (cfg.sessionOnly) {
      sessionStorage.setItem(CFG_KEY, data);
      localStorage.removeItem(CFG_KEY);
    } else {
      localStorage.setItem(CFG_KEY, data);
      sessionStorage.removeItem(CFG_KEY);
    }
  } catch { /* ignore */ }
}

export function clearAiConfig() {
  try {
    localStorage.removeItem(CFG_KEY);
    sessionStorage.removeItem(CFG_KEY);
  } catch { /* ignore */ }
}

/* ---------- 流式调用 OpenAI 兼容接口 ---------- */
export async function streamAiCompletion({ endpoint, apiKey, model, messages, signal, onChunk }) {
  const url = String(endpoint || "").trim();
  if (!/^https?:\/\/.+/.test(url)) throw new Error("请先填写有效的 API 接口地址（以 http:// 或 https:// 开头）");
  if (!String(model || "").trim()) throw new Error("请先选择或填写模型名称");
  const headers = { "Content-Type": "application/json" };
  if (String(apiKey || "").trim()) headers.Authorization = `Bearer ${String(apiKey).trim()}`;

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers,
      signal,
      body: JSON.stringify({ model: String(model).trim(), messages, stream: true, temperature: 0.65 })
    });
  } catch (e) {
    if (e && e.name === "AbortError") throw e;
    throw new Error("无法连接模型接口（常见原因：网络不通、接口不支持浏览器跨域 CORS，或本地网络拦截）。建议切换 DeepSeek / 硅基流动 / OpenRouter，或填自定义代理地址，也可直接点「复制完整命盘」去外部 AI 粘贴。");
  }

  if (!res.ok) {
    let errText = "";
    try { errText = (await res.text()).slice(0, 240); } catch { /* ignore */ }
    if (res.status === 401 || res.status === 403) throw new Error(`鉴权失败（HTTP ${res.status}）：请检查 API Key 是否正确或余额是否充足。`);
    if (res.status === 429) throw new Error("请求过于频繁或账号额度不足（HTTP 429），请稍后再试。");
    throw new Error(`模型接口返回错误（HTTP ${res.status}）${errText ? "：" + errText : ""}`);
  }

  const ct = (res.headers.get("content-type") || "").toLowerCase();
  if (!res.body || ct.includes("application/json")) {
    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content || "";
    if (onChunk && content) onChunk(content, "");
    return { content, reasoning: "" };
  }

  const reader = res.body.getReader();
  const dec = new TextDecoder("utf-8");
  let buf = "";
  let full = "";
  let reasoningFull = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    const parsed = parseSseChunk(buf);
    buf = parsed.rest;
    if (parsed.delta || parsed.reasoning) {
      full += parsed.delta;
      reasoningFull += parsed.reasoning;
      if (onChunk) onChunk(parsed.delta, parsed.reasoning);
    }
    if (parsed.done) break;
  }
  if (buf.trim()) {
    const tail = parseSseChunk(buf + "\n");
    if (tail.delta || tail.reasoning) {
      full += tail.delta;
      reasoningFull += tail.reasoning;
      if (onChunk) onChunk(tail.delta, tail.reasoning);
    }
  }
  return { content: full, reasoning: reasoningFull };
}

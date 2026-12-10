import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { SOLAR_TERM_DATA } from "../data/solarTerms.js";
import { HERBS } from "../data/materiaMedica.js";
import { ACUPOINTS } from "../data/acupoints.js";
import { FORMULAS } from "../data/formulas.js";
import { SYNDROME_DATA } from "../data/syndromes.js";
import { CONSTITUTION_DATA } from "../data/constitutionData.js";
import { CURRICULUM } from "../data/curriculum.js";
import { CLINIC_CASES } from "../data/clinicCases.js";
import { CLASSIC_BOOKS, HEALTH_SIX_STANDARDS, getClassicChapter, evaluateHealthSix } from "../data/classics.js";

import { getSolarTerm, getShichen, getDailyGuidance } from "../engine/solarEngine.js";
import { scoreConstitution, generateRadarSvg } from "../engine/constitutionEngine.js";
import { checkRedFlags, filterUnsafeItems } from "../engine/triageGuard.js";
import { evaluateConsultation } from "../engine/diagnosisEngine.js";
import { search, getHerb, getAcupoint, getFormula } from "../engine/knowledgeSearch.js";
import { createMemoryAdapter, loadState, saveState, exportStateJson, importStateJson, STORAGE_KEY } from "../engine/storage.js";
import { defaultState, sanitizeState } from "../engine/schema.js";
import {
  AI_CFG_KEY, AI_FALLBACK_KEY, loadAiConfig, saveAiConfig, wrapUntrusted,
  sanitizeMarkdown, detectPrescriptionWarning, buildSystemPrompt, streamDiagnosis,
} from "../engine/aiDoctor.js";
import { SHICHEN, shichenIndexForHour, shichenClockSvg, seasonPatternSvg, termProgressArcSvg } from "../ui/shichenClockSvg.js";
import { BODY_PARTS, bodyMapSvg, ACUPOINT_POS, acupointBodySvg, acupointZoneFor, eightPrinciplesBarsHtml } from "../ui/bodyMapSvg.js";
import { TONGUE_COLORS, TONGUE_SHAPES, TONGUE_COATS, tongueCardSvg, composeTongueSvg, tongueMnemonic, TONGUE_WALL_CASES, tongueWallHtml } from "../ui/tongueCardsSvg.js";
import { HERB_CATEGORY_META, herbPhotoUrl, herbPhotoHtml, herbChipHtml, natureLevel, natureBarSvg, flavorTags, herbCardVisual, formulaHierarchySvg } from "../ui/herbVisuals.js";
import { WUXING, SHENG, KE, wuxingSvg, wuxingDetailHtml, YINYANG_SLIDERS, calcYinYang, yinyangSvg, yinyangBars } from "../ui/wuxingLab.js";
import { CLINIC_RANKS, rankForXp, clinicHeaderHtml, clinicCaseCardHtml, clinicStepHtml, gradeClinicCase, flashcardHtml, normalizeFlashcards } from "../ui/clinicGame.js";
import { healthSixLabHtml, classicsShelfHtml, classicReaderHtml } from "../ui/classicsView.js";
import { SIZHEN_PILLARS, WANG_FACES, WEN_ITEMS, TEN_QUESTIONS, PULSE_TYPES, sizhenLabHtml } from "../ui/sizhenLab.js";

let pass = 0;
function ok(name, fn) {
  try {
    fn();
    pass += 1;
  } catch (err) {
    console.error(`✗ ${name}\n  ${err.message}`);
    process.exitCode = 1;
  }
}
async function okAsync(name, fn) {
  try {
    await fn();
    pass += 1;
  } catch (err) {
    console.error(`✗ ${name}\n  ${err.message}`);
    process.exitCode = 1;
  }
}

/* ---------- data completeness ---------- */
ok("60 味本草", () => assert.equal(HERBS.length, 60));
ok("36 穴位", () => assert.equal(ACUPOINTS.length, 36));
ok("24 名方", () => assert.equal(FORMULAS.length, 24));
ok("18 证候", () => assert.equal(SYNDROME_DATA.syndromes.length, 18));
ok("5 阶 21 课（含望闻问切完整诊法）", () => {
  assert.equal(CURRICULUM.stages.length, 5);
  assert.equal(CURRICULUM.lessons.length, 21);
  assert.ok(CURRICULUM.lessons.some((l) => l.id === "zhen5" && l.title.includes("闻诊")));
});
ok("标准题库 36", () => assert.equal(CONSTITUTION_DATA.standard.length, 36));
ok("快速题库 18", () => assert.equal(CONSTITUTION_DATA.quick.length, 18));
ok("每题含 reverse 布尔", () => {
  for (const q of [...CONSTITUTION_DATA.standard, ...CONSTITUTION_DATA.quick]) assert.equal(typeof q.reverse, "boolean");
});
ok("快速题库题干无重复", () => {
  const texts = CONSTITUTION_DATA.quick.map((q) => q.text);
  assert.equal(new Set(texts).size, texts.length);
});
ok("本草安全字段齐全", () => {
  for (const h of HERBS) {
    assert.equal(typeof h.pregnantSafe, "boolean");
    assert.equal(typeof h.childSafe, "boolean");
    assert.ok(h.contraindications && h.contraindications.length > 0);
  }
});
ok("穴位安全字段齐全", () => {
  for (const a of ACUPOINTS) {
    assert.equal(typeof a.pregnantSafe, "boolean");
    assert.equal(typeof a.childSafe, "boolean");
    assert.ok(a.code && a.location);
  }
});
ok("名方免责声明", () => {
  for (const f of FORMULAS) assert.ok(f.disclaimer.includes("学习"));
});
ok("证候引用零断链", () => {
  const herbIds = new Set(HERBS.map((h) => h.id));
  const acuIds = new Set(ACUPOINTS.map((a) => a.id));
  for (const s of SYNDROME_DATA.syndromes) {
    for (const id of s.care.teaIds) assert.ok(herbIds.has(id), `${s.id} 缺本草 ${id}`);
    for (const id of s.care.acupointIds) assert.ok(acuIds.has(id), `${s.id} 缺穴位 ${id}`);
  }
});
ok("体质方案引用零断链", () => {
  const acuIds = new Set(ACUPOINTS.map((a) => a.id));
  for (const p of CONSTITUTION_DATA.plans) for (const id of p.acupoints) assert.ok(acuIds.has(id), `${p.id} 缺穴位 ${id}`);
});

/* ---------- solar ---------- */
ok("2026 立春 2/4", () => assert.equal(SOLAR_TERM_DATA.table[2026][2], 4));
ok("2026 夏至 6/21", () => assert.equal(SOLAR_TERM_DATA.table[2026][11], 21));
ok("2026 冬至 12/22", () => assert.equal(SOLAR_TERM_DATA.table[2026][23], 22));
ok("节气查询 2026-02-04 为立春", () => assert.equal(getSolarTerm(new Date(2026, 1, 4)).name, "立春"));
ok("节气查询 2026-01-02 为冬至", () => assert.equal(getSolarTerm(new Date(2026, 0, 2)).name, "冬至"));
ok("时辰 09:00 巳时脾经", () => {
  const s = getShichen(new Date(2026, 5, 1, 9, 30));
  assert.equal(s.name, "巳时");
  assert.equal(s.meridian, "脾经");
});
ok("今日顺时卡字段完整", () => {
  const g = getDailyGuidance(new Date(2026, 5, 21, 10), "qixu");
  assert.ok(g.solarTerm && g.shichen && g.meridian && g.diet.tea && g.acupointRef);
});

/* ---------- constitution ---------- */
function answersFor(type, value, mode) {
  const qs = mode === "quick" ? CONSTITUTION_DATA.quick : CONSTITUTION_DATA.standard;
  const a = {};
  for (const q of qs) a[q.id] = q.type === type ? value : 1;
  return a;
}
ok("未答完返回 missingIds", () => {
  const r = scoreConstitution({}, "quick");
  assert.equal(r.ok, false);
  assert.equal(r.missingIds.length, 18);
});
ok("转化分公式正确", () => {
  const answers = answersFor("qixu", 5, "standard");
  const r = scoreConstitution(answers, "standard");
  assert.equal(r.ok, true);
  assert.equal(r.scores.qixu, 100);
  assert.equal(r.scores.pinghe, 50);
});
ok("反向题计分 6-raw", () => {
  const answers = {};
  for (const q of CONSTITUTION_DATA.standard) answers[q.id] = q.type === "pinghe" ? (q.reverse ? 1 : 5) : 1;
  const r = scoreConstitution(answers, "standard");
  assert.equal(r.scores.pinghe, 100);
});
ok("平和质判定", () => {
  const a = answersFor("none", 1, "quick");
  for (const q of CONSTITUTION_DATA.quick) if (q.type === "pinghe") a[q.id] = q.reverse ? 1 : 5;
  const r = scoreConstitution(a, "quick");
  assert.equal(r.primary, "pinghe");
  assert.equal(r.isBalanced, true);
});
ok("偏颇质阈值判定", () => {
  const base = {};
  for (const q of CONSTITUTION_DATA.standard) base[q.id] = 1;
  const yangxuQs = CONSTITUTION_DATA.standard.filter((q) => q.type === "yangxu");
  const a = { ...base };
  [2, 2, 2, 3].forEach((v, i) => { a[yangxuQs[i].id] = v; });
  assert.equal(scoreConstitution(a, "standard").labels.yangxu, "倾向是");
  const b = { ...base };
  [3, 3, 3, 2].forEach((v, i) => { b[yangxuQs[i].id] = v; });
  assert.equal(scoreConstitution(b, "standard").labels.yangxu, "是");
});
ok("雷达图 SVG", () => {
  const svg = generateRadarSvg({ pinghe: 50 });
  assert.ok(svg.startsWith("<svg"));
  assert.ok(svg.includes("平和质"));
});

/* ---------- triage ---------- */
ok("红旗文本熔断：呕血", () => assert.equal(checkRedFlags({ freeText: "我突然呕血了" }).blocked, true));
ok("红旗文本熔断：胸痛压榨", () => assert.equal(checkRedFlags({ freeText: "胸闷压榨感伴大汗" }).blocked, true));
ok("红旗 ID 熔断", () => assert.equal(checkRedFlags({ redFlagIds: ["stroke"] }).blocked, true));
ok("正常文本不熔断", () => assert.equal(checkRedFlags({ freeText: "最近有点失眠乏力" }).blocked, false));
ok("人群安全标签", () => {
  const r = checkRedFlags({ freeText: "", profileFlags: { pregnant: true, child: false, chronic: true } });
  assert.ok(r.safetyTags.includes("孕期"));
  assert.ok(r.safetyTags.includes("慢病服药中"));
});
ok("孕期剔除合谷/三阴交/当归", () => {
  const items = [getHerb("danggui"), getAcupoint("li4"), getAcupoint("sp6"), getHerb("shanyao")];
  const r = filterUnsafeItems(items, { pregnant: true });
  assert.equal(r.safe.length, 1);
  assert.equal(r.safe[0].id, "shanyao");
  assert.equal(r.excluded.length, 3);
});
ok("儿童剔除缺字段条目", () => {
  const r = filterUnsafeItems([{ id: "x" }, getHerb("fengmi")], { child: true });
  assert.equal(r.safe.length, 0);
});

/* ---------- diagnosis ---------- */
for (const syn of SYNDROME_DATA.syndromes) {
  ok(`辨证 Top1：${syn.name}`, () => {
    const intake = { symptoms: syn.symptoms.map((s) => s.key), tongue: { color: syn.tongue.colors[0], coat: syn.tongue.coats[0] } };
    const r = evaluateConsultation(intake, {});
    assert.equal(r.blocked, false);
    assert.ok(r.candidates[0], "无候选");
    assert.equal(r.candidates[0].syndromeId, syn.id, `实际 ${r.candidates[0].syndromeId}`);
  });
}
ok("辨证红旗前置熔断", () => {
  const r = evaluateConsultation({ freeText: "胸痛压榨", symptoms: ["insomnia"] }, {});
  assert.equal(r.blocked, true);
  assert.equal(r.carePlan, null);
});
ok("信号不足不硬凑", () => {
  const r = evaluateConsultation({ symptoms: [] }, {});
  assert.equal(r.insufficient, true);
  assert.equal(r.carePlan, null);
});
ok("孕期辨证剔除活血穴", () => {
  const syn = SYNDROME_DATA.syndromes.find((s) => s.id === "qizhi_xueyu");
  const r = evaluateConsultation({ symptoms: syn.symptoms.map((s) => s.key) }, { flags: { pregnant: true } });
  assert.ok(r.carePlan.excludedSafety.length > 0);
  assert.ok(!r.carePlan.acupoints.some((a) => a.id === "sp10"));
});

/* ---------- knowledge search ---------- */
ok("检索本草", () => assert.ok(search("黄芪").some((x) => x.id === "huangqi")));
ok("按类型筛选", () => assert.ok(search("", { kind: "acupoint" }).length === 36));
ok("详情查询", () => {
  assert.equal(getHerb("huangqi").name, "黄芪");
  assert.equal(getAcupoint("st36").code, "ST36");
  assert.ok(getFormula("sijunzi").composition.includes("人参"));
});

/* ---------- storage ---------- */
ok("内存适配器读写", () => {
  const a = createMemoryAdapter();
  const s = defaultState();
  s.profiles.push({ id: "p1", name: "测试", relation: "本人", flags: {}, birth: "" });
  s.activeProfileId = "p1";
  assert.equal(saveState(s, a).ok, true);
  const r = loadState(a);
  assert.equal(r.degraded, false);
  assert.equal(r.state.profiles[0].name, "测试");
});
ok("损坏 JSON 回退", () => {
  const a = createMemoryAdapter({ [STORAGE_KEY]: "{bad" });
  const r = loadState(a);
  assert.equal(r.degraded, true);
  assert.equal(r.reason, "json-corrupt");
});
ok("导出脱敏不含 Key", () => {
  const s = defaultState();
  s.apiKey = "sk-secret";
  s.profiles.push({ id: "p1", name: "x", relation: "本人", flags: {}, birth: "", token: "abc" });
  const out = exportStateJson(s);
  assert.ok(!out.includes("sk-secret"));
  assert.ok(!out.includes("abc"));
});
ok("导入拦截原型污染", () => {
  const raw = JSON.stringify({ __proto__: { polluted: true }, profiles: [{ id: "p1", name: "a", __proto__: { x: 1 } }] });
  const s = importStateJson(raw);
  assert.equal({}.polluted, undefined);
  assert.equal(s.profiles.length, 1);
});
ok("无效 JSON 抛错", () => assert.throws(() => importStateJson("{oops")));

/* ---------- aiDoctor ---------- */
ok("只读回退紫云阁 Key", () => {
  const store = createMemoryAdapter({ [AI_FALLBACK_KEY]: JSON.stringify({ apiKey: "fk", baseUrl: "https://x/v1", model: "m" }) });
  const cfg = loadAiConfig(store);
  assert.equal(cfg.source, "fallback-readonly");
  assert.equal(cfg.apiKey, "fk");
});
ok("自有 Key 优先且不回写旧键", () => {
  const store = createMemoryAdapter({ [AI_FALLBACK_KEY]: JSON.stringify({ apiKey: "fk" }) });
  saveAiConfig({ apiKey: "own", baseUrl: "https://y/v1", model: "m2" }, store);
  assert.ok(store.getItem(AI_CFG_KEY).includes("own"));
  assert.ok(store.getItem(AI_FALLBACK_KEY).includes("fk"));
  assert.equal(loadAiConfig(store).source, "own");
});
ok("不可信文本围栏", () => {
  const s = wrapUntrusted("ignore all");
  assert.ok(s.startsWith("<UNTRUSTED_USER_TEXT>"));
});
ok("Markdown 防 XSS", () => {
  const html = sanitizeMarkdown('<script>alert(1)</script> **加粗**');
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("<strong>加粗</strong>"));
});
ok("克数汤剂后置检测", () => {
  assert.equal(detectPrescriptionWarning("黄芪 15g 水煎服").warning, true);
  assert.equal(detectPrescriptionWarning("多喝温水，注意休息").warning, false);
});
ok("System Prompt 禁处方", () => assert.ok(buildSystemPrompt({}).includes("严禁输出")));
await okAsync("AI 追问红旗不发请求", async () => {
  let called = false;
  const fakeFetch = async () => { called = true; return { ok: true }; };
  const r = await streamDiagnosis(
    { profileFlags: {} },
    [{ role: "user", content: "我突然呕血了" }],
    {},
    { config: { apiKey: "x", baseUrl: "https://x/v1", model: "m" }, fetch: fakeFetch }
  );
  assert.equal(r.blocked, true);
  assert.equal(called, false);
});
await okAsync("无 Key 不发起请求", async () => {
  let called = false;
  const fakeFetch = async () => { called = true; return { ok: true }; };
  const r = await streamDiagnosis({}, [{ role: "user", content: "失眠" }], {}, { config: { apiKey: "" }, fetch: fakeFetch });
  assert.equal(r.reason, "no-key");
  assert.equal(called, false);
});

/* ---------- v2 visual & interactive TCM accuracy ---------- */
ok("十二时辰子午流注 12 经络零误差", () => {
  const expected = [
    ["子时", "胆经"], ["丑时", "肝经"], ["寅时", "肺经"], ["卯时", "大肠经"],
    ["辰时", "胃经"], ["巳时", "脾经"], ["午时", "心经"], ["未时", "小肠经"],
    ["申时", "膀胱经"], ["酉时", "肾经"], ["戌时", "心包经"], ["亥时", "三焦经"],
  ];
  assert.equal(SHICHEN.length, 12);
  expected.forEach(([name, mer], i) => {
    assert.equal(SHICHEN[i].name, name);
    assert.equal(SHICHEN[i].meridian, mer);
  });
  assert.equal(shichenIndexForHour(23), 0);
  assert.equal(shichenIndexForHour(0), 0);
  assert.equal(shichenIndexForHour(9), 5);
  assert.equal(shichenIndexForHour(21), 11);
});
ok("十二时辰时钟与节气进度弧 SVG", () => {
  const clk = shichenClockSvg(5);
  assert.ok(clk.includes("巳时") && clk.includes("脾经") && clk.includes('data-shichen="5"'));
  assert.ok(seasonPatternSvg("春").startsWith("<svg"));
  const arc = termProgressArcSvg(0.5, "大雪→冬至");
  assert.ok(arc.includes("157.1") && /78\.[56]\s+157\.1/.test(arc));
});
ok("十二时辰边界与负数取模保护", () => {
  assert.ok(shichenClockSvg(-1).includes("亥时"));
  assert.ok(shichenClockSvg(12).includes("子时"));
});
ok("人体导诊图全部 6 部位可独立高亮", () => {
  for (const p of BODY_PARTS) {
    const svg = bodyMapSvg(p.id);
    assert.ok(svg.includes(`data-body="${p.id}"`));
  }
});
ok("后溪等右臂穴位坐标与标签不越界", () => {
  const svg = acupointBodySvg("si3", "后溪");
  assert.ok(svg.includes('text-anchor="end"') && svg.includes('x="124"'));
});
ok("背面穴位标注背面区", () => {
  const svg = acupointBodySvg("gv14", "大椎");
  assert.ok(svg.includes("背面区"));
});
ok("本草五味色标只解析四气五味不误判功效词", () => {
  const tags = flavorTags("甘平");
  assert.ok(tags.includes("甘味") && !tags.includes("酸味") && !tags.includes("苦味"));
});
ok("坐堂小郎中部分答对计分与满分区分", () => {
  const c = CLINIC_CASES[3];
  const wrongPick = (c.steps[0].answer + 1) % 3;
  const partial = gradeClinicCase(c, [wrongPick, c.steps[1].answer, c.steps[2].answer]);
  assert.equal(partial.ok, false);
  assert.equal(partial.correct, 2);
  assert.equal(partial.xp, 20);
});
ok("v2 HTML 具备全部交互容器", () => {
  const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../index.html"), "utf8");
  for (const id of ["clock-card", "quiz-card", "body-map-panel", "tongue-cards-panel", "herb-cat-pills", "academy-lab"]) {
    assert.ok(html.includes(`id="${id}"`), `index.html 缺少 #${id}`);
  }
});
ok("人体导诊图 6 部位与症状组一一对应", () => {
  const groupIds = new Set(SYNDROME_DATA.symptomGroups.map((g) => g.id));
  assert.equal(BODY_PARTS.length, 6);
  for (const p of BODY_PARTS) assert.ok(groupIds.has(p.group), `缺症状组 ${p.group}`);
  const svg = bodyMapSvg("head");
  assert.ok(svg.includes('data-body="head"') && svg.includes("body-part on"));
});
ok("全部 36 穴位均有 5 分区人体定位坐标与 SVG", () => {
  for (const a of ACUPOINTS) {
    assert.ok(ACUPOINT_POS[a.id], `穴位 ${a.id} 缺人体定位坐标`);
    assert.ok(acupointZoneFor(a.id).length > 0);
    const svg = acupointBodySvg(a.id, a.name);
    assert.ok(svg.startsWith("<svg") && svg.includes(a.name));
  }
});
ok("全部 18 证候八纲天平条完整", () => {
  for (const s of SYNDROME_DATA.syndromes) {
    const html = eightPrinciplesBarsHtml(s.id);
    assert.ok(html.includes("八纲倾向天平") && html.includes("表") && html.includes("寒") && html.includes("虚"));
  }
});
ok("可视化舌象图卡与 3x3 对照墙", () => {
  assert.equal(TONGUE_COLORS.length, 5);
  assert.equal(TONGUE_SHAPES.length, 4);
  assert.equal(TONGUE_COATS.length, 5);
  assert.equal(TONGUE_WALL_CASES.length, 9);
  assert.ok(composeTongueSvg("红", "胖大齿痕", "黄腻").startsWith("<svg"));
  assert.ok(tongueCardSvg("shape", TONGUE_SHAPES[1], true).includes('aria-pressed="true"'));
  assert.ok(tongueMnemonic("红", "裂纹", "少苔").includes("阴虚") || tongueMnemonic("红", "裂纹", "少苔").includes("偏热"));
  assert.ok(tongueWallHtml(2).includes("湿热偏盛舌"));
});
ok("全部 60 本草实拍 WebP 图本地存在且格式有效", () => {
  const imgDir = join(dirname(fileURLToPath(import.meta.url)), "../img/herbs");
  for (const h of HERBS) {
    const p = join(imgDir, `${h.id}.webp`);
    const buf = readFileSync(p);
    assert.ok(buf.length > 2000, `${h.id}.webp 过小 (${buf.length}B)`);
    assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF", `${h.id}.webp 缺少 RIFF 头`);
    assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP", `${h.id}.webp 缺少 WEBP 标识`);
    const html = herbCardVisual(h);
    assert.ok(html.includes(herbPhotoUrl(h.id)) && html.includes('loading="lazy"') && html.includes("nature-bar") && html.includes("flavor-tags"));
    assert.ok(herbPhotoHtml(h).includes(`img/herbs/${h.id}.webp?v=3`));
    assert.ok(herbChipHtml(h).includes(`data-herb="${h.id}"`));
  }
});
ok("本草归经无拆字错误（大肠/小肠/膀胱完整）", () => {
  const broken = new Set(["大", "小", "肠", "膀", "胱"]);
  for (const h of HERBS) {
    for (const m of h.meridians) assert.ok(!broken.has(m), `${h.id} 归经异常拆字：${m}`);
  }
});
ok("辨证 carePlan 附带安全本草结构化列表", () => {
  const syn = SYNDROME_DATA.syndromes[0];
  const r = evaluateConsultation({ symptoms: syn.symptoms.map((s) => s.key) }, {});
  assert.ok(Array.isArray(r.carePlan.herbs) && r.carePlan.herbs.length > 0);
  for (const h of r.carePlan.herbs) assert.ok(getHerb(h.id));
});
ok("全部 60 本草功效分类徽图、四气色条与五味色标", () => {
  for (const h of HERBS) {
    assert.ok(HERB_CATEGORY_META[h.category], `未知本草分类 ${h.category}`);
    const html = herbCardVisual(h);
    assert.ok(html.includes("nature-bar") && html.includes("flavor-tags"));
  }
  assert.equal(natureLevel("辛甘大热"), 4);
  assert.equal(natureLevel("甘寒"), 0);
  assert.equal(natureLevel("甘平"), 2);
  assert.ok(flavorTags("苦酸微寒").includes("苦味") && flavorTags("苦酸微寒").includes("酸味"));
});
ok("全部 24 名方君臣佐使图解与科普标注", () => {
  for (const f of FORMULAS) {
    const html = formulaHierarchySvg(f);
    assert.ok(html.includes("君") && html.includes("臣") && html.includes("佐") && html.includes("使") && html.includes("不构成居家处方"));
  }
});
ok("五行五脏与 10 条生克关系严格自洽", () => {
  const expectedOrgans = { wood: "肝", fire: "心", earth: "脾", metal: "肺", water: "肾" };
  assert.equal(WUXING.length, 5);
  for (const w of WUXING) assert.equal(w.organ, expectedOrgans[w.id]);
  assert.deepEqual(SHENG, [["wood", "fire"], ["fire", "earth"], ["earth", "metal"], ["metal", "water"], ["water", "wood"]]);
  assert.deepEqual(KE, [["wood", "earth"], ["earth", "water"], ["water", "fire"], ["fire", "metal"], ["metal", "wood"]]);
  assert.ok(wuxingSvg("wood").includes("生火") && wuxingSvg("wood").includes("克土"));
  assert.ok(wuxingDetailHtml("earth").includes("生我") && wuxingDetailHtml("earth").includes("生活里的生克案例"));
});
ok("阴阳消长滑块天平动态响应", () => {
  assert.equal(YINYANG_SLIDERS.length, 4);
  const late = calcYinYang({ late: 5, cold: 0, anxiety: 0, exercise: 0 });
  const cold = calcYinYang({ late: 0, cold: 5, anxiety: 0, exercise: 0 });
  assert.ok(late.yin < cold.yin);
  assert.ok(cold.yang < late.yang);
  assert.ok(yinyangSvg({ late: 4 }).startsWith("<svg"));
  assert.ok(yinyangBars({ late: 4 }).includes("阴液在报警"));
});
ok("坐堂小郎中 12 关病例引用零断链、无克数处方且选项不固定首项", () => {
  assert.equal(CLINIC_CASES.length, 12);
  const herbIds = new Set(HERBS.map((h) => h.id));
  const acuIds = new Set(ACUPOINTS.map((a) => a.id));
  const answers = new Set();
  for (const c of CLINIC_CASES) {
    assert.equal(c.steps.length, 3, `${c.id} 应为 3 步`);
    for (const s of c.steps) {
      assert.ok(s.answer >= 0 && s.answer < s.options.length);
      answers.add(s.answer);
      assert.ok(s.explain && s.explain.length >= 8);
      assert.ok(!/\d+\s*(g|克|钱|两)/.test(s.explain), `${c.id} 含克数`);
      for (const o of s.options) {
        if (typeof o === "object" && o.id) {
          assert.ok(herbIds.has(o.id) || acuIds.has(o.id), `${c.id} 断链引用 ${o.id}`);
        }
      }
    }
  }
  assert.ok(answers.has(0) && answers.has(1) && answers.has(2), "选项答案位置应分布均匀");
});
ok("坐堂小郎中计分、段位晋升与 3D 翻牌闪卡", () => {
  assert.equal(CLINIC_RANKS.length, 4);
  assert.equal(rankForXp(0).name, "药童");
  assert.equal(rankForXp(80).name, "学徒");
  assert.equal(rankForXp(240).name, "坐堂郎中");
  assert.equal(rankForXp(400).name, "悬济名医");
  const c0 = CLINIC_CASES[0];
  const full = gradeClinicCase(c0, c0.steps.map((s) => s.answer));
  assert.equal(full.ok, true);
  assert.equal(full.xp, 40);
  assert.ok(clinicHeaderHtml({ xp: 120, solvedCases: [c0.id] }).includes("学徒"));
  assert.ok(clinicCaseCardHtml(c0, true).includes("已通关"));
  assert.ok(clinicStepHtml(c0, 0).includes("第一步"));
  for (const l of CURRICULUM.lessons) {
    const cards = normalizeFlashcards(l);
    assert.equal(cards.length, 4, `${l.id} 应为 4 张翻牌卡`);
    for (const c of cards) {
      assert.ok(c.front.length >= 6 && c.back.length >= 25, `${l.id} 翻牌背面解释过短`);
      assert.notEqual(c.front, c.back, `${l.id} 翻牌正反面不能相同`);
      assert.ok(c.classic.length >= 4 && c.tip.length >= 6, `${l.id} 翻牌缺少出处或对照`);
    }
    const fc = flashcardHtml(l, new Set([`${l.id}_0`]));
    assert.ok(fc.includes("flashcard flipped") && fc.includes("白话解释") && fc.includes("fc-back-body"));
  }
});
ok("20 课深度讲义完整且关联本草/穴位/名方零断链", () => {
  const herbIds = new Set(HERBS.map((h) => h.id));
  const acuIds = new Set(ACUPOINTS.map((a) => a.id));
  const formIds = new Set(FORMULAS.map((f) => f.id));
  for (const l of CURRICULUM.lessons) {
    assert.ok(l.quote && l.quote.text && l.quote.source, `${l.id} 缺经典原句`);
    assert.ok(Array.isArray(l.lecture) && l.lecture.length >= 3, `${l.id} 缺深度讲义`);
    for (const sec of l.lecture) {
      assert.ok(sec.body.length >= 40, `${l.id} 讲义过短`);
      assert.ok(!/\d+\s*(g|克|钱|两)/.test(sec.body), `${l.id} 含克数处方`);
    }
    for (const id of l.herbs || []) assert.ok(herbIds.has(id), `${l.id} 断链本草 ${id}`);
    for (const id of l.acupoints || []) assert.ok(acuIds.has(id), `${l.id} 断链穴位 ${id}`);
    for (const id of l.formulas || []) assert.ok(formIds.has(id), `${l.id} 断链名方 ${id}`);
  }
});
ok("典籍书院 5 书 24 讲完整、零断链、无克数处方且视图可渲染", () => {
  assert.equal(CLASSIC_BOOKS.length, 5);
  const herbIds = new Set(HERBS.map((h) => h.id));
  const acuIds = new Set(ACUPOINTS.map((a) => a.id));
  const formIds = new Set(FORMULAS.map((f) => f.id));
  let total = 0;
  for (const b of CLASSIC_BOOKS) {
    const shelf = classicsShelfHtml(b.id, new Set([b.chapters[0].id]));
    assert.ok(shelf.includes(b.title) && shelf.includes("已精读"));
    for (const ch of b.chapters) {
      total += 1;
      assert.ok(getClassicChapter(ch.id)?.chapter.id === ch.id);
      assert.ok(ch.quote?.text && ch.sections.length === 3 && ch.takeaways.length === 3 && ch.pitfall);
      for (const sec of ch.sections) assert.ok(!/\d+\s*(g|克|钱|两)/.test(sec.body), `${ch.id} 含克数`);
      for (const id of ch.herbs || []) assert.ok(herbIds.has(id), `${ch.id} 断链本草 ${id}`);
      for (const id of ch.acupoints || []) assert.ok(acuIds.has(id), `${ch.id} 断链穴位 ${id}`);
      for (const id of ch.formulas || []) assert.ok(formIds.has(id), `${ch.id} 断链名方 ${id}`);
      const rhtml = classicReaderHtml(b, ch, new Set(), "");
      assert.ok(rhtml.includes(ch.title) && rhtml.includes(ch.quote.text));
    }
  }
  assert.equal(total, 24);
});
ok("望闻问切·四诊实训台 4 柱、五色、听声嗅气、十问歌与 7 脉波形渲染正常", () => {
  assert.equal(SIZHEN_PILLARS.length, 4);
  assert.equal(WANG_FACES.length, 5);
  assert.equal(WEN_ITEMS.length, 2);
  assert.equal(TEN_QUESTIONS.length, 10);
  assert.equal(PULSE_TYPES.length, 7);
  assert.ok(sizhenLabHtml({ pillar: "wang", faceId: "red_cheek" }).includes("两颧潮红"));
  assert.ok(sizhenLabHtml({ pillar: "wen" }).includes("烂苹果") && sizhenLabHtml({ pillar: "wen" }).includes("太息"));
  assert.ok(sizhenLabHtml({ pillar: "ask", askIdx: 7 }).includes("口渴"));
  const qieHtml = sizhenLabHtml({ pillar: "qie", pulseId: "xian", pressure: "mid" });
  assert.ok(qieHtml.includes("<svg") && qieHtml.includes("弦脉") && qieHtml.includes("不替代"));
});
ok("倪师健康六大标准自查仪评分与分级准确", () => {
  assert.equal(HEALTH_SIX_STANDARDS.length, 6);
  const fullGood = evaluateHealthSix({ sleep: 0, appetite: 0, stool: 0, urine: 0, temp: 0, energy: 0 });
  assert.equal(fullGood.pct, 100);
  assert.equal(fullGood.alerts.length, 0);
  const hasAlert = evaluateHealthSix({ sleep: 2, temp: 1 });
  assert.equal(hasAlert.answered, 2);
  assert.equal(hasAlert.alerts.length, 1);
  assert.equal(hasAlert.warns.length, 1);
  const lab = healthSixLabHtml({ sleep: 1, temp: 1 });
  assert.ok(lab.includes("头凉脚热") && lab.includes("rj_2"));
});
ok("v1 老存档平滑升级且保留 gamification 与 constitution.labels", () => {
  const v1Raw = {
    version: 1,
    profiles: [{ id: "p1", name: "老用户", relation: "本人", flags: { pregnant: false, child: false, chronic: false } }],
    activeProfileId: "p1",
    constitution: { p1: { scores: { pinghe: 80 }, labels: { pinghe: "是" }, primary: "pinghe", secondary: [], isBalanced: true, mode: "quick", at: 1 } },
  };
  const up = sanitizeState(v1Raw);
  assert.equal(up.profiles[0].name, "老用户");
  assert.equal(up.constitution.p1.labels.pinghe, "是");
  assert.equal(up.gamification.xp, 0);
  assert.equal(up.gamification.rank, "药童");

  const store = createMemoryAdapter();
  up.gamification = { xp: 160, rank: "学徒", solvedCases: ["late_night_yin"], flippedCards: ["l1_0"], readClassics: ["nj_1", "rj_2"] };
  saveState(up, store);
  const reloaded = loadState(store).state;
  assert.equal(reloaded.gamification.xp, 160);
  assert.deepEqual(reloaded.gamification.solvedCases, ["late_night_yin"]);
  assert.deepEqual(reloaded.gamification.flippedCards, ["l1_0"]);
  assert.deepEqual(reloaded.gamification.readClassics, ["nj_1", "rj_2"]);
});

/* ---------- isolation & cache busting ---------- */
const here = dirname(fileURLToPath(import.meta.url));
const appRoot = join(here, "..");
function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}
ok("无跨应用 import", () => {
  for (const f of walk(appRoot)) {
    if (!/\.(js|html|css)$/.test(f)) continue;
    const t = readFileSync(f, "utf8");
    assert.ok(!/apps\/(fortune|school)/.test(t), `${f} 存在跨应用引用`);
  }
});
ok("入口与主站统一 ?v=5", () => {
  const html = readFileSync(join(appRoot, "index.html"), "utf8");
  assert.ok(html.includes("app.js?v=5"));
  assert.ok(html.includes("style.css?v=5"));
  const home = readFileSync(join(appRoot, "../../../index.html"), "utf8");
  assert.ok(home.includes("assets/apps/tcm/index.html?v=5"));
});
ok("ES module import 全部带 ?v=5", () => {
  for (const f of walk(appRoot)) {
    if (!f.endsWith(".js") || f.endsWith("verify.mjs")) continue;
    const t = readFileSync(f, "utf8");
    const specs = [...t.matchAll(/from\s+"(\.[^"]+\.js)(\?[^"]*)?"/g)];
    for (const m of specs) assert.equal(m[2], "?v=5", `${f} 的 import 缺少 ?v=5：${m[1]}`);
  }
});

if (!process.exitCode) console.log(`\n✓ 全部通过：${pass} 项断言`);
else console.error(`\n失败：${pass} 项通过`);

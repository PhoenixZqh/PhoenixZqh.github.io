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

import { getSolarTerm, getShichen, getDailyGuidance } from "../engine/solarEngine.js";
import { scoreConstitution, generateRadarSvg } from "../engine/constitutionEngine.js";
import { checkRedFlags, filterUnsafeItems } from "../engine/triageGuard.js";
import { evaluateConsultation } from "../engine/diagnosisEngine.js";
import { search, getHerb, getAcupoint, getFormula } from "../engine/knowledgeSearch.js";
import { createMemoryAdapter, loadState, saveState, exportStateJson, importStateJson, STORAGE_KEY } from "../engine/storage.js";
import { defaultState } from "../engine/schema.js";
import {
  AI_CFG_KEY, AI_FALLBACK_KEY, loadAiConfig, saveAiConfig, wrapUntrusted,
  sanitizeMarkdown, detectPrescriptionWarning, buildSystemPrompt, streamDiagnosis,
} from "../engine/aiDoctor.js";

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
ok("16 课", () => assert.equal(CURRICULUM.lessons.length, 16));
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
ok("入口与模块统一 ?v=1", () => {
  const html = readFileSync(join(appRoot, "index.html"), "utf8");
  assert.ok(html.includes("app.js?v=1"));
  assert.ok(html.includes("style.css?v=1"));
});
ok("ES module import 全部带 ?v=1", () => {
  for (const f of walk(appRoot)) {
    if (!f.endsWith(".js") || f.endsWith("verify.mjs")) continue;
    const t = readFileSync(f, "utf8");
    const specs = [...t.matchAll(/from\s+"(\.[^"]+\.js)(\?[^"]*)?"/g)];
    for (const m of specs) assert.equal(m[2], "?v=1", `${f} 的 import 缺少 ?v=1：${m[1]}`);
  }
});

if (!process.exitCode) console.log(`\n✓ 全部通过：${pass} 项断言`);
else console.error(`\n失败：${pass} 项通过`);

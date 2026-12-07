#!/usr/bin/env node
/*
 * 生成 assets/apps/fortune/data/kangxi.js
 * 数据来源：Unicode Unihan（kTGH 通用规范汉字表 8105 字 + kRSUnicode + kTotalStrokes）
 *          + OpenCC STCharacters（简转繁，按繁体计康熙笔画）
 * 康熙笔画 = 部首原字笔画 + 部首外笔画；部首原字笔画由康熙部首块经 NFKC 归一后取 kTotalStrokes。
 * 准备（开发期临时目录，勿把依赖留在仓库）：
 *   mkdir -p /tmp/zyg-build && cd /tmp/zyg-build
 *   npm install opencc-js@1.0.5
 *   curl -sSLo Unihan.zip https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip
 *   unzip -oq Unihan.zip 'Unihan_IRGSources.txt' 'Unihan_OtherMappings.txt' -d unihan
 * 生成：
 *   node tools/build-kangxi.mjs /tmp/zyg-build
 * 参数：构建目录（含 node_modules/opencc-js 与 unihan/Unihan_*.txt），可选。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const BUILD_DIR = process.argv[2] || "/tmp/zyg-build";
const require = createRequire(path.join(BUILD_DIR, "noop.cjs"));
const OpenCC = require("opencc-js");

const UNIHAN = path.join(BUILD_DIR, "unihan");
const IRG = path.join(UNIHAN, "Unihan_IRGSources.txt");
const OTHER = path.join(UNIHAN, "Unihan_OtherMappings.txt");
const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../assets/apps/fortune/data/kangxi.js"
);

for (const f of [IRG, OTHER]) {
  if (!fs.existsSync(f)) {
    console.error(`缺少 ${f}，请先解压 Unihan.zip 到 ${UNIHAN}`);
    process.exit(1);
  }
}

function readProps(file) {
  const out = new Map();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line || line[0] === "#") continue;
    const [cp, prop, val] = line.split("\t");
    if (!cp || !prop) continue;
    if (!out.has(cp)) out.set(cp, {});
    out.get(cp)[prop] = val;
  }
  return out;
}

const irg = readProps(IRG);
const other = readProps(OTHER);

// 康熙部首块 U+2F00..U+2FD5，NFKC 归一为统一汉字后取总笔画
const radicalStrokes = [];
for (let r = 1; r <= 214; r++) {
  const ch = String.fromCodePoint(0x2F00 + r - 1);
  const uni = ch.normalize("NFKC");
  const info = irg.get(`U+${uni.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  const strokes = info && info.kTotalStrokes ? parseInt(info.kTotalStrokes, 10) : 0;
  if (!strokes) console.error(`部首 ${r} ${ch}->${uni} 无 kTotalStrokes`);
  radicalStrokes[r] = strokes;
}

// 通用规范汉字表：kTGH 2013 序号
const tgh = [];
for (const [cp, props] of other) {
  if (props.kTGH) tgh.push({ cp, order: parseInt(props.kTGH.split(":")[1], 10) });
}
tgh.sort((a, b) => a.order - b.order);

const conv = OpenCC.Converter({ from: "cn", to: "tw" });

function propsOf(cp) {
  return irg.get(cp) || {};
}

function kangxiOf(char) {
  const trad = conv(char) || char;
  const cp = `U+${trad.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
  const p = propsOf(cp);
  let base = p.kTotalStrokes ? parseInt(p.kTotalStrokes, 10) : 0;
  // 部首原字笔画 + 部首外笔画 = 康熙笔画；与原字总笔画取较大值，
  // 可把「氵/扌/艹/阝/王旁」等变体部件还原为部首原字（如 清 11→12、芳 8→10、陳 10→16）。
  if (p.kRSUnicode) {
    // kRSUnicode 可能含多个「部首.部首外笔画」（以空白分隔）并带 ' 标记，逐项解析取最大合法值
    let radicalBased = 0;
    for (const token of p.kRSUnicode.split(/\s+/)) {
      const pair = token.replace(/'/g, "");
      if (!pair) continue;
      const [r, a] = pair.split(".").map(Number);
      if (!Number.isFinite(r) || !Number.isFinite(a)) continue;
      const v = (radicalStrokes[r] || 0) + a;
      if (v > radicalBased) radicalBased = v;
    }
    if (radicalBased > base) base = radicalBased;
  }
  return base;
}

// 部首数 → 五行（显性部首优先）
const RADICAL_ELEMENT = {
  15: "水", 85: "水", 173: "水",
  75: "木", 118: "木", 140: "木",
  72: "火", 86: "火",
  32: "土", 46: "土", 102: "土", 112: "土",
  18: "金", 96: "金", 167: "金"
};
const STROKE_ELEMENT = ["水", "木", "木", "火", "火", "土", "土", "金", "金", "水"];

function elementOf(char) {
  for (const src of [char, conv(char)]) {
    if (!src) continue;
    const cp = `U+${src.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`;
    const p = propsOf(cp);
    if (p.kRSUnicode) {
      const r = parseInt(p.kRSUnicode.split(".")[0], 10);
      if (RADICAL_ELEMENT[r]) return RADICAL_ELEMENT[r];
    }
  }
  return null;
}

// 数字字按数值计
const DIGITS = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };

const groups = { 木: {}, 火: {}, 土: {}, 金: {}, 水: {} };
let missing = 0;
for (const { cp } of tgh) {
  const char = String.fromCodePoint(parseInt(cp.slice(2), 16));
  let strokes = DIGITS[char] != null ? DIGITS[char] : kangxiOf(char);
  if (!strokes) {
    missing++;
    continue;
  }
  const element = elementOf(char) || STROKE_ELEMENT[strokes % 10];
  (groups[element][strokes] ||= []).push(char);
}

const parts = [];
for (const el of ["木", "火", "土", "金", "水"]) {
  const buckets = Object.keys(groups[el]).sort((a, b) => a - b)
    .map((s) => `${s}:${JSON.stringify(groups[el][s].join(""))}`);
  parts.push(`${JSON.stringify(el)}:{${buckets.join(",")}}`);
}
const body = `/* 康熙笔画字库：Unihan kTGH(8105) + kRSUnicode + OpenCC，由 tools/build-kangxi.mjs 生成 */\nexport default {${parts.join(",\n")}};\n`;
fs.writeFileSync(OUT, body);
console.log(`写入 ${OUT}，${tgh.length} 字，缺失 ${missing} 字，${(body.length / 1024).toFixed(1)} KB`);

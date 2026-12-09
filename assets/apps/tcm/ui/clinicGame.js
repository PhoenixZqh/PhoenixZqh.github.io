const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const CLINIC_RANKS = [
  { id: "yaotong", name: "药童", min: 0, emoji: "🌱" },
  { id: "xuetu", name: "学徒", min: 80, emoji: "📜" },
  { id: "zuotang", name: "坐堂郎中", min: 240, emoji: "🩺" },
  { id: "mingyi", name: "悬济名医", min: 400, emoji: "🏮" },
];

export function rankForXp(xp) {
  let rank = CLINIC_RANKS[0];
  for (const r of CLINIC_RANKS) if (xp >= r.min) rank = r;
  return rank;
}

export function nextRankForXp(xp) {
  return CLINIC_RANKS.find((r) => r.min > xp) || null;
}

export function clinicProgress(gamification = {}) {
  const xp = Math.max(0, Number(gamification.xp) || 0);
  const rank = rankForXp(xp);
  const next = nextRankForXp(xp);
  const prevMin = rank.min;
  const pct = next ? Math.round(((xp - prevMin) / (next.min - prevMin)) * 100) : 100;
  return { xp, rank, next, pct, solved: Array.isArray(gamification.solvedCases) ? gamification.solvedCases : [] };
}

export function clinicHeaderHtml(gamification) {
  const p = clinicProgress(gamification);
  return `<div class="clinic-header">
    <div class="clinic-rank" title="当前段位"><span class="rank-emoji">${p.rank.emoji}</span><b>${p.rank.name}</b></div>
    <div class="clinic-xp"><div class="xp-track"><i style="width:${p.pct}%"></i></div><span>${p.xp} XP${p.next ? ` · 距 ${p.next.name} 还差 ${p.next.min - p.xp}` : " · 已满级"}</span></div>
  </div>`;
}

export function clinicCaseCardHtml(c, solved) {
  return `<button type="button" class="clinic-case${solved ? " solved" : ""}" data-case="${esc(c.id)}">
    <span class="cc-tag">${esc(c.tag)}</span><b>${esc(c.title)}</b>
    <small>${esc(c.story.slice(0, 34))}…</small>
    <span class="cc-state">${solved ? "✓ 已通关" : "3 步接诊"}</span>
  </button>`;
}

export function clinicStepHtml(c, stepIndex) {
  const step = c.steps[stepIndex];
  const label = ["第一步 · 判八纲/证型", "第二步 · 选食疗茶饮", "第三步 · 选安全穴位"][stepIndex];
  const opts = step.options.map((o, i) => {
    const text = typeof o === "string" ? o : o.label;
    return `<button type="button" class="clinic-opt" data-pick="${i}">${esc(text)}</button>`;
  }).join("");
  return `<div class="clinic-step" data-step="${stepIndex}">
    <p class="cs-label">${label}</p>
    <p class="cs-q">${esc(step.q)}</p>
    <div class="clinic-opts">${opts}</div>
    <div class="clinic-feedback" hidden></div>
    <div class="quiz-actions"><button type="button" class="primary-btn" id="btn-clinic-next" hidden>下一步</button></div>
  </div>`;
}

export function gradeClinicCase(c, picks) {
  let correct = 0;
  const details = c.steps.map((s, i) => {
    const ok = picks[i] === s.answer;
    if (ok) correct++;
    return { step: i, ok, answer: s.answer, explain: s.explain };
  });
  const xp = correct === c.steps.length ? 40 : correct * 10;
  return { correct, total: c.steps.length, ok: correct === c.steps.length, xp, details };
}

export function normalizeFlashcards(lesson) {
  if (Array.isArray(lesson.cards) && lesson.cards.length) {
    return lesson.cards.map((c) => ({
      front: String(c.front || ""),
      back: String(c.back || ""),
      classic: String(c.classic || ""),
      tip: String(c.tip || ""),
    }));
  }
  return (lesson.points || []).map((p) => {
    const str = String(p || "");
    const split = str.split(/[：:]/);
    const front = split[0].trim();
    const back = split.length > 1 ? split.slice(1).join("：").trim() : str;
    return { front, back, classic: "", tip: "" };
  });
}

export function flashcardHtml(lesson, flipped = new Set()) {
  const cards = normalizeFlashcards(lesson);
  return `<div class="flashcard-grid">${cards.map((c, i) => {
    const id = `${lesson.id}_${i}`;
    const isFlipped = flipped.has(id);
    return `<button type="button" class="flashcard${isFlipped ? " flipped" : ""}" data-card="${esc(id)}" aria-pressed="${isFlipped ? "true" : "false"}">
      <span class="fc-inner">
        <span class="fc-front">
          <span class="fc-top"><small>口诀思考卡 ${i + 1} / ${cards.length}</small><span class="fc-flip-tag">点此翻面 ↻</span></span>
          <b>${esc(c.front)}</b>
          <em>先在心里想 3 秒，再点卡片看白话详解与典籍出处</em>
        </span>
        <span class="fc-back">
          <span class="fc-top"><small>白话解释</small><span class="fc-flip-tag back">翻回正面 ↺</span></span>
          <span class="fc-back-body">${esc(c.back)}</span>
          ${c.tip ? `<span class="fc-tip">${esc(c.tip)}</span>` : ""}
          ${c.classic ? `<span class="fc-classic">📜 ${esc(c.classic)}</span>` : ""}
        </span>
      </span>
    </button>`;
  }).join("")}</div>`;
}

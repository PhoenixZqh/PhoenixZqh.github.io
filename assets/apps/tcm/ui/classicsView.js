import { CLASSIC_BOOKS, HEALTH_SIX_STANDARDS, evaluateHealthSix } from "../data/classics.js?v=5";

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function healthSixLabHtml(picks = {}) {
  const res = evaluateHealthSix(picks);
  const meterColor = res.alerts.length ? "#9f3626" : res.warns.length ? "#b8822a" : "#1f5143";
  return `
    <p class="vh-hint">源自倪海厦《人纪》入门核心：不靠玄学，每天用「眠、食、大便、小便、头凉脚热、精力」6 个肉眼信号自查元气状态（仅供日常观察，不替代体检就医）。</p>
    <div class="h6-banner">
      <div class="h6-score" style="--h6-c:${meterColor}">
        <b>${res.answered ? `${res.pct}%` : "待自查"}</b>
        <small>${res.answered} / 6 项</small>
      </div>
      <div class="h6-summary">
        <p>${esc(res.summary)}</p>
        <div class="h6-actions">
          <button type="button" class="pill-btn ghost" data-open-classic="rj_2">📖 精读《健康六大标准与头凉脚热》讲义</button>
          ${res.answered ? `<button type="button" class="pill-btn ghost" id="btn-h6-reset">重置自查</button>` : ""}
        </div>
      </div>
    </div>
    <div class="h6-grid">
      ${HEALTH_SIX_STANDARDS.map((item) => {
        const picked = picks[item.id];
        const chosenOpt = picked != null ? item.options[picked] : null;
        return `<div class="h6-card${chosenOpt ? ` is-${chosenOpt.level}` : ""}">
          <div class="h6-head"><span>${item.icon} <b>${esc(item.title)}</b></span></div>
          <p class="h6-classic">${esc(item.classic)}</p>
          <div class="h6-opts">
            ${item.options.map((opt, idx) => `<button type="button" class="h6-opt${picked === idx ? ` active lv-${opt.level}` : ""}" data-h6="${esc(item.id)}" data-idx="${idx}">${esc(opt.label)}</button>`).join("")}
          </div>
          ${chosenOpt ? `<div class="h6-note lv-${chosenOpt.level}">${esc(chosenOpt.note)}</div>` : ""}
        </div>`;
      }).join("")}
    </div>`;
}

export function classicsShelfHtml(activeBookId, readSet = new Set()) {
  const book = CLASSIC_BOOKS.find((b) => b.id === activeBookId) || CLASSIC_BOOKS[0];
  const totalChapters = CLASSIC_BOOKS.reduce((sum, b) => sum + b.chapters.length, 0);
  const readCount = CLASSIC_BOOKS.reduce((sum, b) => sum + b.chapters.filter((c) => readSet.has(c.id)).length, 0);
  return `
    <div class="card-head">
      <h3>📜 典籍书院 · 《黄帝内经》× 倪海厦《人纪》导读</h3>
      <span class="badge">已精读 ${readCount} / ${totalChapters} 讲 · 每讲 +10 XP</span>
    </div>
    <p class="vh-hint">精选 ${CLASSIC_BOOKS.length} 大必读经典专题（共 ${totalChapters} 篇白话精读）：原文摘录 + 倪师/经典白话拆解 + 常见避坑 + 一键直跳本草实拍图与穴位定位图。</p>
    <div class="book-shelf">
      ${CLASSIC_BOOKS.map((b) => {
        const done = b.chapters.filter((c) => readSet.has(c.id)).length;
        const active = b.id === book.id;
        return `<button type="button" class="book-card${active ? " active" : ""}" data-book="${esc(b.id)}" style="--book-c:${b.accent}">
          <span class="book-spine" aria-hidden="true"></span>
          <span class="book-body">
            <span class="book-top"><span class="book-badge">${esc(b.badge)}</span><small>${done}/${b.chapters.length} 讲</small></span>
            <b>${esc(b.title)}</b>
            <em>${esc(b.subtitle)}</em>
          </span>
        </button>`;
      }).join("")}
    </div>
    <div class="book-intro">
      <div><b>${esc(book.title)}</b> <span class="vh-hint">· ${esc(book.author)}</span></div>
      <p>${esc(book.desc)}</p>
    </div>
    <div class="chapter-grid">
      ${book.chapters.map((ch) => {
        const isRead = readSet.has(ch.id);
        return `<button type="button" class="chapter-card${isRead ? " is-read" : ""}" data-chapter="${esc(ch.id)}">
          <span class="ch-head"><span class="ch-num">${esc(ch.num)}</span><span class="ch-meta">${ch.readMin} 分钟${isRead ? " · ✓ 已精读" : ""}</span></span>
          <b>${esc(ch.title)}</b>
          <small>${esc(ch.summary)}</small>
          <span class="ch-quote">「${esc(ch.quote.text.slice(0, 26))}${ch.quote.text.length > 26 ? "…" : ""}」</span>
        </button>`;
      }).join("")}
    </div>`;
}

export function classicReaderHtml(book, chapter, readSet = new Set(), linksHtml = "") {
  const isRead = readSet.has(chapter.id);
  const idx = book.chapters.findIndex((c) => c.id === chapter.id);
  const prev = idx > 0 ? book.chapters[idx - 1] : null;
  const next = idx >= 0 && idx < book.chapters.length - 1 ? book.chapters[idx + 1] : null;
  return `
    <div class="classic-reader">
      <div class="card-head">
        <div>
          <span class="badge">${esc(book.title)} · ${esc(chapter.num)} · 约 ${chapter.readMin} 分钟</span>
          <h3 class="cr-title">${esc(chapter.title)}</h3>
          <p class="vh-hint">${esc(chapter.subtitle)}</p>
        </div>
        <button type="button" class="pill-btn ghost" id="btn-close-classic">返回书院书架</button>
      </div>
      <blockquote class="classic-quote">
        <p>「${esc(chapter.quote.text)}」</p>
        <footer>—— ${esc(chapter.quote.source)}</footer>
      </blockquote>
      <div class="cr-summary"><b>💡 一句话看懂：</b>${esc(chapter.summary)}</div>
      <div class="lecture-grid">
        ${chapter.sections.map((sec) => `<section class="lecture-box"><h4>${esc(sec.heading)}</h4><p>${esc(sec.body)}</p></section>`).join("")}
      </div>
      <div class="cr-takeaways">
        <h4>📝 本讲核心要点</h4>
        <ul>${chapter.takeaways.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
      </div>
      <div class="safety-note">${esc(chapter.pitfall)}</div>
      ${linksHtml ? `<div class="cr-links"><h4>🔗 关联本草真容 · 穴位定位 · 经方图解（点击直看）</h4><div class="link-chips">${linksHtml}</div></div>` : ""}
      <div class="cr-footer">
        <button type="button" class="${isRead ? "pill-btn" : "primary-btn"}" id="btn-mark-classic" data-chapter="${esc(chapter.id)}">${isRead ? "✓ 已精读本讲（+10 XP 已入账）" : "✓ 读完了，标记已精读（+10 XP）"}</button>
        <div class="cr-nav">
          ${prev ? `<button type="button" class="pill-btn ghost" data-open-classic="${esc(prev.id)}">← 上一讲：${esc(prev.num)}</button>` : ""}
          ${next ? `<button type="button" class="pill-btn" data-open-classic="${esc(next.id)}">下一讲：${esc(next.num)} →</button>` : ""}
        </div>
      </div>
    </div>`;
}

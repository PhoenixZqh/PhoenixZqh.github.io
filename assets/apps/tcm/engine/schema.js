export const STATE_VERSION = 1;

export function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v);
}

const FORBIDDEN = new Set(["__proto__", "prototype", "constructor"]);

function safeClone(v, depth = 0) {
  if (depth > 20) return null;
  if (Array.isArray(v)) return v.map((x) => safeClone(x, depth + 1));
  if (isPlainObject(v)) {
    const out = {};
    for (const k of Object.keys(v)) {
      if (FORBIDDEN.has(k)) continue;
      out[k] = safeClone(v[k], depth + 1);
    }
    return out;
  }
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null) return v;
  return null;
}

export function defaultState() {
  return {
    version: STATE_VERSION,
    profiles: [],
    activeProfileId: null,
    constitution: {},
    consultHistory: [],
    checkins: {},
    lessonProgress: {},
    wrongBook: [],
    gamification: { xp: 0, rank: "药童", solvedCases: [], flippedCards: [], readClassics: [] },
  };
}

export function sanitizeState(raw) {
  const base = defaultState();
  if (!isPlainObject(raw)) return base;
  const s = safeClone(raw);
  const out = defaultState();
  if (Array.isArray(s.profiles)) {
    out.profiles = s.profiles
      .filter((p) => isPlainObject(p) && typeof p.id === "string" && typeof p.name === "string")
      .slice(0, 20)
      .map((p) => ({
        id: String(p.id).slice(0, 64),
        name: String(p.name).slice(0, 32),
        relation: typeof p.relation === "string" ? p.relation.slice(0, 16) : "本人",
        flags: isPlainObject(p.flags) ? { pregnant: !!p.flags.pregnant, child: !!p.flags.child, chronic: !!p.flags.chronic } : { pregnant: false, child: false, chronic: false },
        birth: typeof p.birth === "string" ? p.birth.slice(0, 16) : "",
      }));
  }
  if (typeof s.activeProfileId === "string" && out.profiles.some((p) => p.id === s.activeProfileId)) out.activeProfileId = s.activeProfileId;
  else out.activeProfileId = out.profiles[0] ? out.profiles[0].id : null;
  if (isPlainObject(s.constitution)) {
    for (const [pid, rec] of Object.entries(s.constitution)) {
      if (!isPlainObject(rec) || !isPlainObject(rec.scores)) continue;
      const scores = {};
      for (const [tid, val] of Object.entries(rec.scores)) {
        if (typeof val === "number" && Number.isFinite(val)) scores[String(tid).slice(0, 32)] = Math.max(0, Math.min(100, val));
      }
      const labels = {};
      if (isPlainObject(rec.labels)) {
        for (const [tid, lbl] of Object.entries(rec.labels)) {
          if (typeof lbl === "string") labels[String(tid).slice(0, 32)] = lbl.slice(0, 16);
        }
      }
      out.constitution[pid] = {
        scores,
        labels,
        primary: typeof rec.primary === "string" ? rec.primary.slice(0, 32) : "",
        secondary: Array.isArray(rec.secondary) ? rec.secondary.filter((x) => typeof x === "string").slice(0, 2) : [],
        isBalanced: !!rec.isBalanced,
        mode: rec.mode === "quick" ? "quick" : "standard",
        at: typeof rec.at === "number" ? rec.at : Date.now(),
      };
    }
  }
  if (Array.isArray(s.consultHistory)) out.consultHistory = s.consultHistory.filter(isPlainObject).slice(-50);
  if (isPlainObject(s.checkins)) {
    for (const [d, rec] of Object.entries(s.checkins)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
      if (isPlainObject(rec)) out.checkins[d] = { sleep: !!rec.sleep, tea: !!rec.tea, acupoint: !!rec.acupoint, exercise: !!rec.exercise };
    }
  }
  if (isPlainObject(s.lessonProgress)) {
    for (const [lid, rec] of Object.entries(s.lessonProgress)) {
      if (isPlainObject(rec)) out.lessonProgress[String(lid).slice(0, 32)] = { best: typeof rec.best === "number" ? Math.max(0, Math.min(100, rec.best)) : 0, done: !!rec.done };
    }
  }
  if (Array.isArray(s.wrongBook)) out.wrongBook = s.wrongBook.filter((x) => isPlainObject(x)).slice(-200);
  if (isPlainObject(s.gamification)) {
    const g = s.gamification;
    out.gamification = {
      xp: typeof g.xp === "number" && Number.isFinite(g.xp) ? Math.max(0, Math.min(100000, Math.round(g.xp))) : 0,
      rank: typeof g.rank === "string" ? g.rank.slice(0, 16) : "药童",
      solvedCases: Array.isArray(g.solvedCases) ? [...new Set(g.solvedCases.filter((x) => typeof x === "string").map((x) => x.slice(0, 40)))].slice(0, 60) : [],
      flippedCards: Array.isArray(g.flippedCards) ? [...new Set(g.flippedCards.filter((x) => typeof x === "string").map((x) => x.slice(0, 40)))].slice(0, 200) : [],
      readClassics: Array.isArray(g.readClassics) ? [...new Set(g.readClassics.filter((x) => typeof x === "string").map((x) => x.slice(0, 40)))].slice(0, 60) : [],
    };
  }
  return out;
}

const SECRET_RE = /(api[-_]?key|apikey|token|secret|password|authorization)/i;

export function stripSecretsForExport(state) {
  const clean = safeClone(sanitizeState(state));
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (isPlainObject(v)) {
      const out = {};
      for (const [k, val] of Object.entries(v)) {
        if (SECRET_RE.test(k)) continue;
        out[k] = walk(val);
      }
      return out;
    }
    return v;
  };
  return walk(clean);
}

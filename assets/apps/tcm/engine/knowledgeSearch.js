import { HERBS } from "../data/materiaMedica.js?v=5";
import { ACUPOINTS } from "../data/acupoints.js?v=5";
import { FORMULAS } from "../data/formulas.js?v=5";
import { SYNDROME_DATA } from "../data/syndromes.js?v=5";
import { CONSTITUTION_DATA } from "../data/constitutionData.js?v=5";

const ITEMS = [
  ...HERBS.map((h) => ({ kind: "herb", id: h.id, name: h.name, category: h.category, text: [h.name, h.alias, h.category, h.nature, h.meridians.join(""), h.effects, h.combos, h.constitutions.join("")].join(" "), raw: h })),
  ...ACUPOINTS.map((a) => ({ kind: "acupoint", id: a.id, name: a.name, category: a.meridian, text: [a.name, a.code, a.meridian, a.location, a.uses, a.region].join(" "), raw: a })),
  ...FORMULAS.map((f) => ({ kind: "formula", id: f.id, name: f.name, category: f.pathogenesis, text: [f.name, f.source, f.pathogenesis, f.composition, f.actions, f.pattern].join(" "), raw: f })),
];

const SYNDROME_INDEX = SYNDROME_DATA.syndromes.map((s) => ({ kind: "syndrome", id: s.id, name: s.name, category: "证候", text: [s.name, s.summary].join(" "), raw: s }));
const INDEX = [...ITEMS, ...SYNDROME_INDEX];

export function search(query, filters = {}) {
  const q = String(query || "").trim().toLowerCase();
  let list = INDEX;
  if (filters.kind) list = list.filter((x) => x.kind === filters.kind);
  if (filters.category) list = list.filter((x) => x.category === filters.category);
  if (filters.constitution) {
    list = list.filter((x) => x.kind !== "herb" || x.raw.constitutions.includes(filters.constitution));
  }
  if (filters.meridian) list = list.filter((x) => x.kind !== "acupoint" || x.raw.meridian.includes(filters.meridian));
  if (q) list = list.filter((x) => x.text.toLowerCase().includes(q));
  return list.map((x) => ({ kind: x.kind, id: x.id, name: x.name, category: x.category }));
}

export function getHerb(id) {
  return HERBS.find((h) => h.id === id) || null;
}
export function getAcupoint(id) {
  return ACUPOINTS.find((a) => a.id === id) || null;
}
export function getFormula(id) {
  return FORMULAS.find((f) => f.id === id) || null;
}
export function getSyndrome(id) {
  return SYNDROME_DATA.syndromes.find((s) => s.id === id) || null;
}
export function getConstitution(id) {
  return CONSTITUTION_DATA.types.find((t) => t.id === id) || null;
}
export function categories() {
  const herbCats = [...new Set(HERBS.map((h) => h.category))];
  return { herbCats };
}

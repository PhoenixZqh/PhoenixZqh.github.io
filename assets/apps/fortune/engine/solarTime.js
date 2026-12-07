/* 时间口径：夏令时、均时差、真太阳时、临界检测（ESM） */
import { SolarTime, SolarDay, SolarTerm, LunarMonth, LunarYear } from "../vendor/tyme4ts-1.5.6.min.mjs?v=4";

export const TZ = 8;

export const DST_RANGES = [
  ["1986-05-04 02:00", "1986-09-14 02:00"],
  ["1987-04-12 02:00", "1987-09-13 02:00"],
  ["1988-04-17 02:00", "1988-09-11 02:00"],
  ["1989-04-16 02:00", "1989-09-17 02:00"],
  ["1990-04-15 02:00", "1990-09-16 02:00"],
  ["1991-04-14 02:00", "1991-09-15 02:00"]
].map(([a, b]) => [parseLocal(a), parseLocal(b)]);

const pad = (n) => String(n).padStart(2, "0");

export function parseLocal(s) {
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) throw new Error("时间格式应为 YYYY-MM-DD HH:mm");
  return {
    y: +m[1], m: +m[2], d: +m[3],
    h: +m[4], mi: +m[5], s: m[6] ? +m[6] : 0
  };
}

export function toMs(t) {
  return Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi, t.s || 0);
}

export function fromMs(ms) {
  const d = new Date(ms);
  return {
    y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(),
    h: d.getUTCHours(), mi: d.getUTCMinutes(), s: d.getUTCSeconds()
  };
}

export function shiftMinutes(t, minutes) {
  return fromMs(toMs(t) + Math.round(minutes * 60000));
}

export function fmt(t, withSec = false) {
  return `${t.y}-${pad(t.m)}-${pad(t.d)} ${pad(t.h)}:${pad(t.mi)}${withSec ? ":" + pad(t.s) : ""}`;
}

export function toSolarTime(t) {
  return SolarTime.fromYmdHms(t.y, t.m, t.d, t.h, t.mi, t.s || 0);
}

export function fromSolarTime(st) {
  return { y: st.getYear(), m: st.getMonth(), d: st.getDay(), h: st.getHour(), mi: st.getMinute(), s: st.getSecond() };
}

export function isInDST(t) {
  const ms = toMs(t);
  for (const [a, b] of DST_RANGES) {
    if (ms >= toMs(a) && ms < toMs(b)) return true;
  }
  return false;
}

export function dstOffsetMinutes(t) {
  return isInDST(t) ? 60 : 0;
}

export function dayOfYear(t) {
  return SolarDay.fromYmd(t.y, t.m, t.d).getIndexInYear() + 1;
}

export function equationOfTimeMinutes(t) {
  const B = (2 * Math.PI * (dayOfYear(t) - 81)) / 364;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

export function longitudeOffsetMinutes(longitude, tz = TZ) {
  return (longitude - 15 * tz) * 4;
}

export function trueSolarOffsetMinutes(t, longitude, tz = TZ) {
  return longitudeOffsetMinutes(longitude, tz) + equationOfTimeMinutes(t);
}

/** 标准北京时间 -> 真太阳时（自动跨日/月/年） */
export function toTrueSolar(stdTime, longitude, tz = TZ) {
  const offset = trueSolarOffsetMinutes(stdTime, longitude, tz);
  return { time: fromSolarTime(toSolarTime(stdTime).next(Math.round(offset * 60))), offset };
}

export function trueSolarTime(t, longitude, tz = TZ) {
  return toTrueSolar(t, longitude, tz).time;
}

/** 距最近一次换时辰（奇数整点）的分钟数 */
export function minutesToZiBoundary(t) {
  const now = t.h * 60 + t.mi + (t.s || 0) / 60;
  const prevH = t.h % 2 === 1 ? t.h : t.h - 1;
  const prev = now - prevH * 60;
  const next = (prevH + 2) * 60 - now;
  const diff = Math.min(prev, next);
  return diff > 0 ? diff : 0;
}

/** 距最近交节时刻的分钟数（绝对值） */
export function minutesToNearestTerm(t) {
  const st = toSolarTime(t);
  let best = Infinity;
  for (let y = t.y - 1; y <= t.y + 1; y++) {
    for (let i = 0; i < 24; i++) {
      const term = SolarTerm.fromIndex(y, i);
      const diff = Math.abs(term.getJulianDay().getSolarTime().subtract(st)) / 60;
      if (diff < best) best = diff;
    }
  }
  return best;
}

export function solarTermTime(y, name) {
  return fromSolarTime(SolarTerm.fromName(y, name).getJulianDay().getSolarTime());
}

export function solarToLunar(t) {
  const ld = SolarDay.fromYmd(t.y, t.m, t.d).getLunarDay();
  const lm = ld.getLunarMonth();
  return {
    y: lm.getYear(), m: lm.getMonth(), d: ld.getDay(),
    isLeap: lm.isLeap(), name: ld.toString(),
    daysInMonth: lm.getDayCount()
  };
}

export function lunarToSolar(y, m, isLeap, d) {
  const lm = LunarMonth.fromYm(y, isLeap ? -m : m);
  const day = lm.getFirstDay().next(d - 1).getSolarDay();
  return { y: day.getYear(), m: day.getMonth(), d: day.getDay() };
}

export function leapMonthOf(y) {
  return LunarYear.fromYear(y).getLeapMonth();
}

export function lunarMonthDays(y, m, isLeap) {
  return LunarMonth.fromYm(y, isLeap ? -m : m).getDayCount();
}

/** 农历输入前置校验，抛中文错误 */
export function validateLunarInput(y, m, isLeap, d) {
  if (!(m >= 1 && m <= 12)) throw new Error("农历月份需在 1–12 之间");
  const leap = leapMonthOf(y);
  if (isLeap && leap !== m) {
    throw new Error(leap ? `农历 ${y} 年只有闰${leap}月，没有闰${m}月` : `农历 ${y} 年没有闰月`);
  }
  const days = lunarMonthDays(y, m, isLeap);
  if (!(d >= 1 && d <= days)) throw new Error(`农历${y}年${isLeap ? "闰" : ""}${m}月只有 ${days} 天`);
  return { days, leapMonth: leap };
}

export const SHICHEN = [
  { id: "zi", name: "子时", range: "23:00–01:00", meridian: "胆经", organ: "胆", action: "关灯入睡，让胆经完成代谢切换", why: "子时是一天里最深的修复档，熬夜最先伤的是第二天的精气神。" },
  { id: "chou", name: "丑时", range: "01:00–03:00", meridian: "肝经", organ: "肝", action: "保持熟睡，别在此时加餐或刷手机", why: "肝主藏血，深睡时肝脏才有余力完成解毒与修复。" },
  { id: "yin", name: "寅时", range: "03:00–05:00", meridian: "肺经", organ: "肺", action: "继续睡；早醒者可做缓慢深呼吸", why: "肺主气，寅时呼吸由深转浅，睡稳比早起更养肺。" },
  { id: "mao", name: "卯时", range: "05:00–07:00", meridian: "大肠经", organ: "大肠", action: "起床喝温水，养成晨起排便习惯", why: "大肠经当令，温水加规律如厕能帮身体清空昨天的垃圾。" },
  { id: "chen", name: "辰时", range: "07:00–09:00", meridian: "胃经", organ: "胃", action: "吃一顿温热早餐，别空腹赶路", why: "胃经最旺时吃早餐，吸收效率高，也能稳住上午的血糖。" },
  { id: "si", name: "巳时", range: "09:00–11:00", meridian: "脾经", organ: "脾", action: "专注做最重要的事，间中起身活动", why: "脾主运化，上午是脑子与消化都最有劲的黄金档。" },
  { id: "wu", name: "午时", range: "11:00–13:00", meridian: "心经", organ: "心", action: "午饭七分饱，饭后小憩 15 分钟", why: "午时心经当令，短休能让心率慢下来，下午不崩。" },
  { id: "wei", name: "未时", range: "13:00–15:00", meridian: "小肠经", organ: "小肠", action: "多喝温水，久坐者起身走两分钟", why: "小肠负责分清泌浊，午饭后轻活动比立刻趴睡更舒服。" },
  { id: "shen", name: "申时", range: "15:00–17:00", meridian: "膀胱经", organ: "膀胱", action: "补一杯水，做肩颈与腰背拉伸", why: "膀胱经循行后背，下午三四点动一动最能解久坐的僵。" },
  { id: "you", name: "酉时", range: "17:00–19:00", meridian: "肾经", organ: "肾", action: "晚餐清淡少盐，别把重口味留到晚上", why: "肾经当令时少盐少撑，能减轻夜间肾脏与血压负担。" },
  { id: "xu", name: "戌时", range: "19:00–21:00", meridian: "心包经", organ: "心包", action: "散步或做舒缓拉伸，调暗屏幕", why: "心包经主情绪与循环，晚饭后慢走比瘫坐更放松。" },
  { id: "hai", name: "亥时", range: "21:00–23:00", meridian: "三焦经", organ: "三焦", action: "洗漱泡脚，23 点前上床", why: "三焦经协调全身水道与气机，亥时收尾，子时才能深睡。" },
];

export function shichenIndexForHour(hour) {
  return Math.floor((Number(hour) + 1) / 2) % 12;
}

const R = 114;
const CX = 160;
const CY = 160;

function point(i, radius) {
  const ang = (Math.PI * 2 * i) / 12 - Math.PI / 2;
  return [CX + Math.cos(ang) * radius, CY + Math.sin(ang) * radius];
}

export function shichenClockSvg(activeIndex = shichenIndexForHour(new Date().getHours())) {
  const idx = ((activeIndex % 12) + 12) % 12;
  const sectors = SHICHEN.map((s, i) => {
    const [x1, y1] = point(i - 0.5, R);
    const [x2, y2] = point(i + 0.5, R);
    const [lx, ly] = point(i, R * 0.72);
    const [tx, ty] = point(i, R + 16);
    const on = i === idx;
    return `<g class="shichen-sector${on ? " on" : ""}" data-shichen="${i}" tabindex="0" role="button" aria-label="${s.name} ${s.range} ${s.meridian}">
      <path d="M${CX} ${CY} L${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${on ? "rgba(197,155,78,.32)" : "rgba(255,253,248,.75)"}" stroke="rgba(30,77,64,.24)" stroke-width="1"/>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="11.5" font-weight="${on ? "700" : "500"}" fill="${on ? "#1E4D40" : "#5c6b62"}">${s.name}</text>
      <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" font-size="9" font-weight="${on ? "700" : "400"}" fill="${on ? "#9c7026" : "#6b7b72"}">${s.meridian}</text>
    </g>`;
  }).join("");
  return `<svg class="shichen-clock" viewBox="0 0 320 320" role="img" aria-label="十二时辰子午流注经络时钟">
    <circle cx="${CX}" cy="${CY}" r="${R + 32}" fill="none" stroke="rgba(197,155,78,.42)" stroke-width="1.5"/>
    <circle cx="${CX}" cy="${CY}" r="${R + 27}" fill="none" stroke="rgba(30,77,64,.14)" stroke-dasharray="2 5"/>
    ${sectors}
    <circle cx="${CX}" cy="${CY}" r="49" fill="#1E4D40"/>
    <circle cx="${CX}" cy="${CY}" r="43" fill="none" stroke="rgba(197,155,78,.7)" stroke-width="1"/>
    <text x="${CX}" y="${CY - 12}" text-anchor="middle" font-size="10.5" fill="#e5d3a8">当令经络</text>
    <text x="${CX}" y="${CY + 10}" text-anchor="middle" font-size="17" fill="#fdf9ef">${SHICHEN[idx].name}</text>
    <text x="${CX}" y="${CY + 28}" text-anchor="middle" font-size="10.5" fill="#e5d3a8">${SHICHEN[idx].meridian}</text>
  </svg>`;
}

export function seasonPatternSvg(season) {
  const map = {
    春: ["#7aa874", "M0 40 Q40 10 80 40 T160 40"],
    夏: ["#d98a5f", "M0 40 Q40 70 80 40 T160 40"],
    秋: ["#C59B4E", "M0 40 Q40 20 80 40 T160 40"],
    冬: ["#7f9aa8", "M0 40 Q40 60 80 40 T160 40"],
  };
  const [color, path] = map[season] || map.春;
  return `<svg class="season-pattern" viewBox="0 0 160 64" aria-hidden="true"><path d="${path}" fill="none" stroke="${color}" stroke-width="2" opacity=".5"/><path d="${path}" fill="none" stroke="${color}" stroke-width="1" opacity=".25" transform="translate(0 10)"/><path d="${path}" fill="none" stroke="${color}" stroke-width="1" opacity=".18" transform="translate(0 20)"/></svg>`;
}

export function termProgressArcSvg(progress = 0, label = "") {
  const p = Math.max(0, Math.min(1, progress));
  const len = 157.1;
  return `<svg class="term-arc" viewBox="0 0 120 76" role="img" aria-label="节气进度 ${label}">
    <path d="M10 66 A50 50 0 0 1 110 66" fill="none" stroke="rgba(30,77,64,.16)" stroke-width="8" stroke-linecap="round"/>
    <path d="M10 66 A50 50 0 0 1 110 66" fill="none" stroke="#C59B4E" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(len * p).toFixed(1)} ${len}"/>
    <text x="60" y="58" text-anchor="middle" font-size="10.5" fill="#1E4D40">${label}</text>
  </svg>`;
}

// 每日讀書提醒: 3 subjects rotate by day, tick when today's reading is done.
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const SUBJECTS = [
  { name: "演算法", en: "Algorithms", icon: "tree-structure" },
  { name: "程式語言", en: "Programming languages", icon: "code" },
  { name: "網路通訊", en: "Networking", icon: "globe" },
];
const WHEN = ["今天", "明天", "後天"];
const P = (light, dark) => ({ light, dark });

// from start.js, as it is
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const weekdayLabels = (locale, firstWeekday = 0, width = "narrow") => daysFrom(3 + firstWeekday, 7).map(day => sayDay(day, locale, { weekday: width }));
const streak = (markOf, today) => { if (markOf(today) === false) return 0; let n = 0; for (let day = markOf(today) ? today : today - 1; markOf(day) && n < 3660; day--) n++; return n; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o }), pill = (label, color, { icon, font = 15, ...o }) => HStack({ spacing: 6, clip: "capsule", ...o }, icon ? Icon(icon, { font: 17, weight: "semibold", color }) : null, t(label, font, "semibold", { color, padding: { trailing: icon ? 4 : 0 } }));
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    main: (label, action, args, o = {}) => Button({ action, args }, pill(label, ground, { height: 40, padding: { horizontal: 16 }, background: ink, ...o })),
    quiet: (label, action, args, o = {}) => Button({ action, args }, pill(label, ink, { height: 32, padding: { horizontal: 12 }, border: { color: { color: ink, opacity: 0.2 }, width: 1 }, ...o })),
    tile: (name, o = {}) => Icon(name, { font: 20, color: accent, width: 36, height: 36, background: well, cornerRadius: 12, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const { t, second, main, quiet, tile, hero, root, ground, well, accent, ink } = system({
  ground: P("#045A7E", "#003A54"), well: P("#014867", "#012A3E"), ink: "#FFFFFF",
  gray: P("#FFFFFFC7", "#FFFFFFB8"), accent: "#FED48C", muted: P("#FFFFFFBF", "#FFFFFF9E") });

const info = ctx => {
  const log = ctx.state.log || {}, day = dayOf(ctx.now, ctx.timeZone), i = ((day % 3) + 3) % 3;
  return { day, i, log, s: SUBJECTS[i], next: SUBJECTS[(i + 1) % 3], done: !!log[day], run: streak(d => (log[d] ? true : undefined), day) };
};
const setDone = (s, day, v) => { const log = { ...s.log }; if (v) log[day] = 1; else delete log[day]; s.log = Object.fromEntries(Object.entries(log).slice(-60)); };

// the bookmark ribbon: hangs with a notch, holds today's subject icon (a check once read)
const ribbon = (I, w, h) => ZStack({ align: "top", width: w, height: h, accentable: true },
  Path({ d: [["M", 0, 0], ["L", 1, 0], ["L", 1, 1], ["L", 0.5, 0.78], ["L", 0, 1], ["Z"]], fill: accent, width: w, height: h }),
  Icon(I.done ? "check" : I.s.icon, { font: 17, weight: "semibold", color: ground, padding: { top: 8 }, label: I.done ? "今天已讀完" : "今天讀 " + I.s.name }));
const subjRow = (I, k, h) => { const s = SUBJECTS[(I.i + k) % 3], now = k === 0;
  return HStack({ spacing: 12, height: h, maxWidth: "infinity", align: "center" },
    tile(s.icon, { background: now ? accent : well, color: now ? ground : accent }),
    VStack({ align: "leading", spacing: 6, maxWidth: "infinity", frameAlign: "leading" }, t(s.name, 15, "semibold"), second(s.en, 13)),
    t(WHEN[k], 13, now ? "bold" : "regular", { color: now ? accent : ink })); };
const week = I => { const labels = weekdayLabels("zh-TW", 1);
  return HStack({ spacing: 0, maxWidth: "infinity" }, weekOf(I.day, 1).map((d, k) => { const ok = !!I.log[d], now = d === I.day;
    return [VStack({ spacing: 4, align: "center" },
      ZStack({ width: 24, height: 24 }, Circle({ fill: ok ? accent : { color: ink, opacity: 0.2 }, width: 20, height: 20 }),
        now ? Circle({ stroke: ink, lineWidth: 2, width: 24, height: 24 }) : null,
        ok ? Icon("check", { font: 13, weight: "bold", color: ground }) : null),
      t(labels[k], 13, now ? "semibold" : "regular", { color: now ? ink : { color: ink, opacity: 0.7 }, label: sayDay(d, "zh-TW", { weekday: "long" }) + (ok ? " 已讀" : "") })), k < 6 ? Spacer({ minLength: 0 }) : null]; })); };
const history = I => { const days = daysFrom(I.day - 27, 28);
  return VStack({ spacing: 8, maxWidth: "infinity" }, Dots({ data: days.map(d => (I.log[d] ? 1 : 0)), columns: 14, gap: 0.35, color: accent, today: 27, maxWidth: "infinity" }),
    HStack({ maxWidth: "infinity" }, second("最近四週", 13), Spacer(), second(days.filter(d => I.log[d]).length + " 天已讀", 13))); };

widget = {
  layout: 2,
  initialState: { log: {} }, refreshMinutes: 720,
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    toggle(ctx) { const d = dayOf(ctx.now, ctx.timeZone); setDone(ctx.state, d, !(ctx.state.log || {})[d]); },
    markDone(ctx) { setDone(ctx.state, dayOf(ctx.now, ctx.timeZone), true); },
  },
  render(ctx) {
    const f = ctx.family, I = info(ctx), s = I.s, card = { ...root, spacing: 0, align: "leading" };
    const row = (...kids) => HStack({ spacing: 12, maxWidth: "infinity", align: "center", margin: { horizontal: -4, bottom: -4 } }, kids);
    const btn = (o = {}) => (I.done ? quiet("已讀完", "toggle", {}, { icon: "check", height: 40, ...o }) : main("標記已讀", "toggle", {}, o));
    const head = (rw, rh) => HStack({ spacing: 0, align: "top" }, hero("今天讀", s.name, 34, { maxWidth: "infinity", frameAlign: "leading" }), ribbon(I, rw, rh));
    const line = second(I.run > 0 ? "連續 " + I.run + " 天" : "從今天開始累積", 15, { maxWidth: "infinity", frameAlign: "leading" });
    const rows = h => VStack({ spacing: 0, maxWidth: "infinity" }, [0, 1, 2].map(k => subjRow(I, k, h)));
    const gap = Spacer({ minLength: 8 });
    if (f === "small") return VStack(card, HStack({ spacing: 0, align: "top" }, second("今天讀"), Spacer(), ribbon(I, 30, 38)),
      t(s.name, 28, "bold", { minScale: 0.7, accentable: true }), gap, row(btn({ maxWidth: "infinity" })));
    if (f === "medium") return VStack(card, head(34, 50), gap,
      row(btn({ width: 132 }), second("明天 " + I.next.name, 15, { maxWidth: "infinity", frameAlign: "leading" })));
    if (f === "large") return VStack(card, head(36, 56), gap, rows(44), gap, week(I), gap, row(btn({ width: 132 }), line));
    if (f === "extraLarge") return VStack(card, head(36, 56), Spacer({ minLength: 12 }), rows(52), Spacer({ minLength: 12 }), week(I),
      Spacer({ minLength: 12 }), history(I), Spacer({ minLength: 12 }), row(btn({ width: 132 }), line));
    const col = { spacing: 0, align: "leading", ...FULL };   // extraWide: 2 columns
    return HStack({ ...card, spacing: 32 },
      VStack(col, head(36, 56), Spacer({ minLength: 12 }), week(I), Spacer({ minLength: 12 }), row(btn({ width: 132 }), line)),
      VStack(col, rows(56), Spacer({ minLength: 12 }), history(I)));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const I = info(ctx); return VStack({ spacing: 2 }, Icon(I.done ? "check" : I.s.icon, { font: 17 }), Text(I.s.name, { font: 13, lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const I = info(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text("今天讀", { font: 15, weight: "semibold", lineLimit: 1 }), Text(I.s.name, { font: 15, lineLimit: 1, minScale: 0.6 }),
      Text(I.done ? "已讀完" : "還沒讀", { font: 15, color: "secondary", lineLimit: 1 })); },
    inline: ctx => Text("今天讀：" + info(ctx).s.name, { lineLimit: 1 }),
  },
  control: ctx => { const I = info(ctx); return { title: I.done ? "已讀完" : "標記已讀", value: I.s.name, icon: I.done ? "check" : "book-open", action: "markDone" }; },
};

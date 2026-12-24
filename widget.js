const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" }, MID = { maxWidth: "infinity", frameAlign: "center" }, RIGHT = { maxWidth: "infinity", frameAlign: "trailing" };
const OWNER = "TRƯƠNG THẾ QUY";
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));

// Colors to choose in Edit Widget: [ground, well, ink, accent], light then dark.
const THEMES = {
  "Cam": [["#FFC79B", "#FFB06E", "#321800", "#6B3900"], ["#3C1E01", "#512A01", "#FEEFE3", "#FFB578"]],
  "Xanh dương": [["#CFE2FF", "#A9C9FF", "#0A1F44", "#143C85"], ["#0A1F3D", "#163561", "#E8F0FF", "#9CC2FF"]],
  "Xanh lá": [["#CDEBD2", "#A6D9AF", "#0C2A14", "#17502A"], ["#0C2414", "#1A3F26", "#E6F5E9", "#8FDBA2"]],
  "Hồng": [["#FFD3E0", "#FFB0C8", "#3D0A1E", "#7D1740"], ["#3A0D1E", "#5A1A32", "#FFE9F0", "#FFA3C0"]],
  "Tím": [["#E2D8FF", "#C9B8FF", "#1F1147", "#43288F"], ["#1E1338", "#35245E", "#F0EAFF", "#C4B0FF"]],
  "Trắng": [["#FFFFFF", "#EDEDF0", "#1A1A1A", "#1D4ED8"], ["#1C1C1E", "#303034", "#EFEFEF", "#8FB4FF"]],
};
const paletteOf = name => {
  const [l, d] = THEMES[name] ?? THEMES["Cam"], [ground, well, ink, accent] = l.map((x, i) => ({ light: x, dark: d[i] }));
  return { ground, well, ink, accent, gray: { light: l[2] + "BF", dark: d[2] + "B8" } };
};
const T = c => (s, font, weight, o = {}) => Text(String(s), { font, weight, color: c.ink, lineLimit: 1, ...o });

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const dayOf = (now, zone) => { const p = {}; for (const { type, value } of new Intl.DateTimeFormat("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(now))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const monthGrid = (year, month, firstWeekday = 0) => { const first = weekOf(dayAt(year, month, 1), firstWeekday)[0], weeks = Math.ceil((dayAt(year, month + 1, 1) - first) / 7); return Array.from({ length: weeks }, (_, w) => daysFrom(first + w * 7, 7).map(day => ({ day, n: partsOf(day).n, inMonth: partsOf(day).month === (month + 11) % 12 + 1 }))); };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const WEEKDAYS = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

// WMO weather codes.
const skyOf = (code, night) => code === 0 ? ["Trời quang", night ? "moon" : "sun"] : code <= 2 ? ["Ít mây", night ? "cloud-moon" : "cloud-sun"] : code === 3 ? ["Nhiều mây", "cloud"]
  : code <= 48 ? ["Sương mù", "cloud-fog"] : code <= 57 ? ["Mưa phùn", "cloud-rain"] : code <= 67 ? ["Có mưa", "cloud-rain"] : code <= 77 ? ["Có tuyết", "cloud-snow"]
  : code <= 82 ? ["Mưa rào", "cloud-rain"] : code <= 86 ? ["Có tuyết", "cloud-snow"] : ["Có dông", "cloud-lightning"];
const get = async (name, url) => { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); };
const HUE = { name: "Huế", latitude: 16.46, longitude: 107.59 };
const findPlace = async text => {
  if (/^(tp\.? ?)?hu[eế]$/i.test(text.normalize("NFC"))) return HUE;
  const find = async q => (await get("place", "https://geocoding-api.open-meteo.com/v1/search?count=1&language=vi&name=" + encodeURIComponent(q))).results?.[0];
  let hit = await find(text);
  const words = text.split(/\s+/);
  if (!hit && !text.includes(",") && words.length > 1) {
    const tries = await Promise.all([1, 2].filter(n => words.length > n).map(n => find(words.slice(0, -n).join(" ") + ", " + words.slice(-n).join(" "))));
    hit = tries.find(Boolean);
  }
  return hit && { name: hit.name + (hit.country ? ", " + (/^(US|CA|AU)$/.test(hit.country_code) && hit.admin1 ? hit.admin1 : hit.country) : ""), latitude: hit.latitude, longitude: hit.longitude };
};

// The 4 jobs, in the person's order. Each opens its own Claude Code session.
const SESSION = "https://claude.ai/code/";
const JOBS = [
  { name: "Tuyển sinh 2027", mini: "Tuyển\nsinh", two: ["Tuyển sinh", "2027"], about: "Chỉ tiêu, đề án, quy định", icon: "student", id: "session_01RocEiAfgwBBRFxZVE94Yxj" },
  { name: "Hệ thống QLSV", mini: "QLSV", two: ["QLSV", "Hệ thống"], about: "Báo cáo, thiết kế, kiểm toán", icon: "users", id: "session_01RocEi9rgT3Uad2u5xeLXqL" },
  { name: "Quy chế", mini: "Quy\nchế", two: ["Quy chế", "Quy định"], about: "Quy định và điểm đối chiếu", icon: "book-open", id: "session_01RocEiACofr2HHqmjEuEHmR" },
  { name: "Phân công nhiệm vụ", mini: "Phân\ncông", two: ["Phân công", "nhiệm vụ"], about: "HEMIS và KPI-CTSV", icon: "list-checks", id: "session_01RocEi8ScpRyntu5xc7kgip" },
];
// Main documents, shown in the largest sizes.
const DOC = "https://claude.ai/artifact/";
const DOCS = [
  { name: "Phương án chỉ tiêu 2027", job: "Tuyển sinh", id: "129P26TmWU81A4SzPfPoK4" },
  { name: "Báo cáo QLSV tháng 12", job: "Hệ thống QLSV", id: "GLcii5v3t5EwB2AGAjbkd8" },
  { name: "Quy định tuyển sinh 2027", job: "Quy chế", id: "QS1GUDRS9ebYyiEv2vFruR" },
  { name: "Phân công cập nhật HEMIS", job: "Phân công", id: "8SMsQSAXCEk24PXzHxnifP" },
];

const icon = (c, job, font) => Icon(job.icon, { font, style: "duotone", color: c.ink, fill: c.ground, accentable: true });
const ownerLine = (c, font, o) => T(c)(OWNER, font, "bold", { textAlign: "center", ...MID, ...o });

// Small: 4 equal signs of 2 short lines.
const mini = (c, job, height) => Link(SESSION + job.id,
  VStack({ height, ...MID, background: c.well, cornerRadius: 16 }, T(c)(job.mini, 13, "semibold", { lineLimit: 2, textAlign: "center" })));
const pairs = make => VStack({ spacing: 8, maxWidth: "infinity" }, [0, 2].map(i => HStack({ spacing: 8 }, make(JOBS[i]), make(JOBS[i + 1]))));

const sign = (c, job, height) => Link(SESSION + job.id,
  HStack({ spacing: 8, height, ...LEFT, padding: { horizontal: 12 }, background: c.well, cornerRadius: 16 },
    icon(c, job, 17), VStack({ align: "leading", spacing: 6, ...LEFT }, T(c)(job.two[0], 15, "bold"), T(c)(job.two[1], 13, "regular", { color: c.gray }))));
// Medium: 1 line, so that the weather has its own row.
const strip = (c, job, height) => Link(SESSION + job.id,
  HStack({ height, ...LEFT, padding: { horizontal: 12 }, background: c.well, cornerRadius: 12 }, T(c)(job.name, 13, "regular", { minScale: 0.9, ...LEFT })));
const signs = (c, height) => pairs(job => sign(c, job, height));

const docs = (c, height) => VStack({ align: "leading", spacing: 0, height, ...LEFT, background: c.well, cornerRadius: 16, padding: { horizontal: 12 } },
  T(c)("Tài liệu chính", 15, "semibold", { height: 32, ...LEFT }),
  DOCS.map(d => Link(DOC + d.id, T(c)(d.name, 15, "regular", { height: Math.floor((height - 44) / 4), ...LEFT }))));

// What the weather says now, also with no data.
const weatherOf = ctx => {
  const w = ctx.state.wx, deg = v => (typeof v === "number" ? Math.round(ctx.units.temperature === "fahrenheit" ? v * 1.8 + 32 : v) : "–"), unit = ctx.units.temperature === "fahrenheit" ? "°F" : "°C";
  if (w?.missing) return { temp: "–" + unit, place: "Không thấy nơi này", sky: "Đổi địa điểm", icon: "map-pin" };
  if (!w) return { temp: "–" + unit, place: settingsOf(ctx).location || "Huế", sky: ctx.loadError ? "Chưa có dữ liệu" : "Đang tải", icon: "cloud" };
  const [sky, name] = skyOf(w.code, w.night);
  return { temp: deg(w.t) + unit, place: w.place, sky, icon: name, old: ctx.now - w.at > 2 * 3600000 ? w.at : 0 };
};

const card = (c, ...kids) => VStack({ align: "leading", spacing: 0, height: 152, ...LEFT, background: c.well, cornerRadius: 16, padding: { horizontal: 8 } }, kids);

const weather = (c, ctx) => { const w = weatherOf(ctx), t = T(c), pad = { padding: { horizontal: 4 }, ...LEFT };
  return card(c,
    t(w.place, 15, "semibold", { minScale: 0.6, height: 20, ...pad }),
    Icon(w.icon, { font: 34, style: "duotone", color: c.ink, fill: c.ground, label: w.sky, height: 48, ...pad }),
    t(w.temp, 28, "bold", { height: 38, contentTransition: "numericText", accentable: true, ...pad }),
    w.old ? Text({ date: w.old, style: "relative" }, { font: 15, color: c.gray, lineLimit: 1, height: 24, ...pad }) : t(w.sky, 15, "regular", { height: 24, minScale: 0.8, ...pad }));
};

const month = (c, ctx) => { const t = T(c), today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today), weeks = monthGrid(p.year, p.month, 1);
  const cell = (s, height, o) => t(s, 13, "regular", { textAlign: "trailing", ...RIGHT, height, ...o }), high = Math.floor(100 / weeks.length), wide = ctx.family === "extraWide";
  return card(c,
    t("Tháng " + p.month + ", " + p.year, 13, "semibold", { height: 18, margin: { bottom: 6 }, ...MID }),
    HStack({ spacing: 0 }, ["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(d => cell(d, 20, { color: c.gray }))),
    weeks.map(week => HStack({ spacing: 0 }, week.map(d => d.day === today && wide ? cell(d.n, high, { weight: "bold", accentable: true }) : d.day === today ? ZStack({ align: "trailing", ...RIGHT, height: high }, RoundedRectangle({ radius: 6, fill: c.ink, width: 19, height: 18, offset: { x: 1.5, y: 0 } }), t(d.n, 13, "bold", { color: c.ground })) : cell(d.n, high, { hidden: !d.inMonth, color: wide ? c.gray : c.ink })))));
};
const today = (c, ctx) => HStack({ spacing: 8, maxWidth: "infinity" }, weather(c, ctx), month(c, ctx));

const header = c => ZStack({ height: 32, maxWidth: "infinity" }, ownerLine(c, 17),
  HStack({ maxWidth: "infinity" }, Spacer(), Button({ action: "refresh" }, Icon("arrow-clockwise", { label: "Tải lại thời tiết", font: 17, color: c.gray, width: 32, height: 32 }))));

widget = {
  layout: 2,
  settings: {
    location: { title: "Địa điểm", type: "text", default: "Huế", reload: true },
    option: { title: "Màu sắc", type: "list", choices: ["Cam", "Xanh dương", "Xanh lá", "Hồng", "Tím", "Trắng"], default: "Cam" },
  },
  perSettings: ["wx"],
  initialState: { wx: null },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"], medium: ["refresh"] },
  async load(ctx) {
    const place = await findPlace((settingsOf(ctx).location || "Huế").trim());
    if (!place) { ctx.state.wx = { missing: true }; return; }
    const r = await get("weather", "https://api.open-meteo.com/v1/forecast?latitude=" + place.latitude.toFixed(2) + "&longitude=" + place.longitude.toFixed(2) + "&current=temperature_2m,weather_code,is_day&timezone=auto");
    if (typeof r.current?.temperature_2m !== "number") throw new Error("weather gave another shape");
    ctx.state.wx = { place: place.name, t: r.current.temperature_2m, code: r.current.weather_code ?? 3, night: r.current.is_day === 0, at: ctx.now };
  },
  timeline(ctx) { return midnights(ctx.now); },
  actions: { async refresh(ctx) { await widget.load(ctx); } },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, c = paletteOf(settingsOf(ctx).option), full = ctx.height - 32;
    const root = { containerBackground: { linear: [c.ground, c.ground] }, tint: c.accent, color: c.ink, ...FULL };
    if (f === "small") return VStack({ ...root, spacing: 8 }, ownerLine(c, 13, { height: 18, minScale: 0.9, margin: { top: 4 } }), pairs(job => mini(c, job, (full - 38) / 2)));
    if (f === "medium") {
      const w = weatherOf(ctx), p = partsOf(dayOf(ctx.now, ctx.timeZone)), t = T(c);
      return VStack({ ...root, spacing: 8 },
        VStack({ spacing: 6, maxWidth: "infinity", padding: { top: 4, horizontal: 4 } }, ownerLine(c, 15, { height: 18 }),
          HStack({ spacing: 8, height: 16, maxWidth: "infinity" },
            t(w.place, 13, "regular", { minScale: 0.7, layoutPriority: 1 }), t(w.temp, 13, "semibold", { fixedSize: true }), Spacer({ minLength: 8 }),
            t(WEEKDAYS[p.weekday] + ", " + p.n + "/" + p.month, 13, "regular", { fixedSize: true }))),
        pairs(job => strip(c, job, (full - 60) / 2)));
    }
    if (f === "extraLarge") return VStack({ ...root, spacing: 8 }, header(c), today(c, ctx), signs(c, 58), docs(c, full - 332));
    if (f === "extraWide") return VStack({ ...root, spacing: 8 }, header(c), HStack({ align: "top", spacing: 32 },
      VStack({ spacing: 8, maxWidth: "infinity" }, today(c, ctx), signs(c, (full - 208) / 2)), docs(c, full - 40)));
    return VStack({ ...root, spacing: 8 }, header(c), today(c, ctx), signs(c, (full - 208) / 2));
  },
};

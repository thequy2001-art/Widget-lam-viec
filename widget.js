const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const GROUND = { light: "#FFC79B", dark: "#3C1E01" }, WELL = { light: "#FFB06E", dark: "#512A01" };
const INK = { light: "#321800", dark: "#FEEFE3" }, GRAY = { light: "#321800BF", dark: "#FEEFE3B8" }, ACCENT = { light: "#6B3900", dark: "#FFB578" };
const t = (s, font, weight, o = {}) => Text(s, { font, weight, color: INK, lineLimit: 1, ...o });

// The 4 jobs, in the person's order. Each opens its own Claude Code session.
const SESSION = "https://claude.ai/code/";
const JOBS = [
  { name: "Tuyển sinh 2027", short: "Tuyển sinh", two: ["Tuyển sinh", "2027"], about: "Chỉ tiêu, đề án, quy định", icon: "student", id: "session_01RocEiAfgwBBRFxZVE94Yxj" },
  { name: "Hệ thống QLSV", short: "QLSV", two: ["QLSV", "Hệ thống"], about: "Báo cáo, thiết kế, kiểm toán", icon: "users", id: "session_01RocEi9rgT3Uad2u5xeLXqL" },
  { name: "Quy chế", short: "Quy chế", two: ["Quy chế", "Quy định"], about: "Quy định và điểm đối chiếu", icon: "book-open", id: "session_01RocEiACofr2HHqmjEuEHmR" },
  { name: "Phân công nhiệm vụ", short: "Phân công", two: ["Phân công", "nhiệm vụ"], about: "HEMIS và KPI-CTSV", icon: "list-checks", id: "session_01RocEi8ScpRyntu5xc7kgip" },
];
// Main documents, shown in the largest sizes.
const DOC = "https://claude.ai/artifact/";
const DOCS = [
  { name: "Phương án chỉ tiêu 2027", job: "Tuyển sinh", id: "129P26TmWU81A4SzPfPoK4" },
  { name: "Báo cáo QLSV tháng 12", job: "Hệ thống QLSV", id: "GLcii5v3t5EwB2AGAjbkd8" },
  { name: "Quy định tuyển sinh 2027", job: "Quy chế", id: "QS1GUDRS9ebYyiEv2vFruR" },
  { name: "Phân công cập nhật HEMIS", job: "Phân công", id: "8SMsQSAXCEk24PXzHxnifP" },
];
const icon = (job, font) => Icon(job.icon, { font, style: "duotone", color: INK, fill: GROUND, accentable: true });

// Small: the first job leads, bold.
const row = (job, i) => Link(SESSION + job.id,
  HStack({ spacing: 8, height: 32, ...LEFT }, Icon(job.icon, { font: 17, style: "bold", color: ACCENT, accentable: true }), t(job.short, 15, i ? "regular" : "bold", LEFT)));

const sign = (job, height) => Link(SESSION + job.id,
  HStack({ spacing: 8, height, ...LEFT, padding: { horizontal: 12 }, background: WELL, cornerRadius: 16 },
    icon(job, 17), VStack({ align: "leading", spacing: 6, ...LEFT }, t(job.two[0], 15, "bold"), t(job.two[1], 13, "regular", { color: GRAY }))));

const band = (job, height) => Link(SESSION + job.id,
  HStack({ spacing: 14, height, ...LEFT, padding: { horizontal: 16 }, background: WELL, cornerRadius: 16 },
    icon(job, 34),
    VStack({ align: "leading", spacing: 8, ...LEFT }, t(job.name, 20, "bold"), t(job.about, 15, "regular", { color: GRAY }))));

const bands = height => VStack({ spacing: 8, maxWidth: "infinity" }, JOBS.map(job => band(job, height)));

const docs = height => VStack({ align: "leading", spacing: 0, padding: { horizontal: 4 }, maxWidth: "infinity" },
  t("Tài liệu chính", 15, "semibold", { height: 32, ...LEFT }),
  DOCS.map(d => Link(DOC + d.id, VStack({ align: "leading", spacing: 4, height, ...LEFT },
    t(d.name, 13, "semibold", LEFT), t(d.job, 13, "regular", { color: GRAY })))));

widget = {
  layout: 2,
  initialState: {},
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const f = ctx.family, root = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, ...FULL };
    const full = ctx.height - 32;
    if (f === "small") return VStack({ ...root, spacing: 0, padding: { horizontal: 4 } }, JOBS.map(row));
    if (f === "medium") {
      const h = (full - 8) / 2;
      return VStack({ ...root, spacing: 8 }, [0, 2].map(i => HStack({ spacing: 8 }, sign(JOBS[i], h), sign(JOBS[i + 1], h))));
    }
    if (f === "extraLarge") return VStack({ ...root, spacing: 16 }, bands(68), docs(44));
    const h = (full - 24) / 4;
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 }, bands(h), docs((full - 32) / 4));
    return VStack({ ...root }, bands(h));
  },
};

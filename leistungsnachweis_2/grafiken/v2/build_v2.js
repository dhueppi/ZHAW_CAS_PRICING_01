// build_v2.js – baut das LN2-Slidedoc v2 und die Geberit-Design-Version aus params.json.
// Aufruf: node build_v2.js [Ausgabepfad]   (Standard: zwei Ordner höher, neben der v1)
const path = require("path");
const { execFileSync } = require("child_process");
const M = require("./model.js");
const OUT = process.argv[2] || path.join(__dirname, "..", "..", "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2.pptx");
const OUT_GEBERIT = path.join(path.dirname(OUT), `${path.basename(OUT, path.extname(OUT))}_Geberit_Design.pptx`);
const v = M.v, J = M.jahre;
// ---------- Formatierung (Schweizer Schreibweise) ----------
const f = (x, d = 0) => { const s = Math.abs(x).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, "'"); return (Math.round(Math.abs(x) * 10 ** d) === 0 ? "" : x < 0 ? "−" : "") + s; };
const k3 = (x) => f(Math.round(x / 1000) * 1000);
const chf = (x) => "CHF " + f(x);
const pct = (x, d = 1) => { let s = (x * 100).toFixed(d); if (s.endsWith(".0")) s = s.slice(0, -2); return s + " %"; };
const tchf = (x) => f(x / 1000);
const mio = (x) => (x / 1e6).toFixed(1) + " Mio.";
const L = J.length - 1;
const nx = (i) => (i >= 0 ? i : L + 1);                       // Gate nicht erreicht → nach dem Horizont
const iG1 = nx(M.phasen.g1), iFleet = nx(M.phasen.g3), iWert = nx(M.phasen.g4);
const yr = (i) => (i <= L ? String(J[i]) : "nach " + J[L]);
const span = (a, b) => (a > L ? "nach " + J[L] : b <= a ? String(J[a]) : `${J[a]}–${String(J[Math.min(b, L)]).slice(2)}`);
const cp = M.preisCostPlus, p1 = M.p1, pG1 = M.pG1;
const beJ = (s) => (s.breakEvenJahr ? String(s.breakEvenJahr) : "kein BE bis " + J[J.length - 1]);
const ga = v("gate_anteile");
const pptxgen = require("pptxgenjs");

const HEX = {
  navy: "13293D", text: "1F2A36", teal: "00797A", gold: "D9A441", lteal: "7FB8B4",
  gray: "5B6B7A", red: "B5473A", tint: "EAF3F2", grid: "E3E8EC", white: "FFFFFF", mute: "AEBBC4",
};
const THEME = {
  name: "AquaClean Pricing",
  headFontFace: "Arial",
  bodyFontFace: "Arial",
  colors: {
    dk1: HEX.text, lt1: HEX.white, dk2: HEX.navy, lt2: HEX.tint,
    accent1: HEX.teal, accent2: HEX.gold, accent3: HEX.lteal, accent4: HEX.gray,
    accent5: HEX.red, accent6: HEX.mute, hlink: HEX.teal, folHlink: HEX.gray,
  },
};

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.author = "Dominic Hüppi";
pres.title = "Preiskonzept AquaClean Alba Hotel B2B v2";
const C = { text1: HEX.text, text2: HEX.navy, background1: HEX.white, background2: HEX.tint, accent1: HEX.teal, accent2: HEX.gold, accent3: HEX.lteal, accent4: HEX.gray, accent5: HEX.red, accent6: HEX.mute };

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "DARK",
  background: { color: HEX.navy },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.8, y: 0.7, w: 11, h: 0.4, fontSize: 12, bold: true, color: C.accent3 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.2, w: 11.7, h: 1.5, fontSize: 36, bold: true, color: C.background1, valign: "top", align: "left" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.white },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.6, y: 0.32, w: 10.8, h: 0.3, fontSize: 11, bold: true, color: C.accent1, margin: 0 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.62, w: 12.1, h: 0.85, fontSize: 24, bold: true, color: C.text2, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "source", type: "body", x: 0.6, y: 6.68, w: 11.4, h: 0.36, fontSize: 10, color: C.accent4, margin: 0, valign: "top" }, text: "" } },
    { text: { text: "AquaClean Alba · Preiskonzept Hotel B2B · v2", options: { x: 0.6, y: 7.1, w: 6, h: 0.25, fontSize: 9, color: HEX.mute, margin: 0 } } },
  ],
  slideNumber: { x: 12.3, y: 7.08, w: 0.45, h: 0.25, fontSize: 10, color: HEX.gray, align: "right" },
});

// ---------- Helpers ----------
let n = 0;
const id = (p) => `${p}_${++n}`;
function txt(s, text, o) {
  s.addText(text, Object.assign({ isTextBox: true, fontSize: 14, color: C.text1, valign: "top", margin: 0.05, objectName: id("txt") }, o));
}
function card(s, x, y, w, h, fill) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: fill || C.background2 }, line: { type: "none" }, objectName: id("card") });
}
function circ(s, label, x, y, d, fill, fs) {
  s.addText(String(label), { isTextBox: true, shape: pres.shapes.OVAL, x, y, w: d, h: d, fill: { color: fill || C.accent1 }, color: C.background1, fontSize: fs || 12, bold: true, align: "center", valign: "middle", margin: 0, objectName: id("circ") });
}
function bullets(s, items, o) {
  const arr = items.map((it, i) => {
    const runs = [];
    if (typeof it === "string") runs.push({ text: it, options: { bullet: { indent: 14 }, breakLine: i < items.length - 1 } });
    else {
      runs.push({ text: it.b + " ", options: { bold: true, bullet: { indent: 14 } } });
      runs.push({ text: it.t, options: { breakLine: i < items.length - 1 } });
    }
    return runs;
  }).flat();
  txt(s, arr, Object.assign({ paraSpaceAfter: 6 }, o));
}
function head(s, text, x, y, w, color) {
  txt(s, text, { x, y, w, h: 0.32, fontSize: 14, bold: true, color: color || C.text2, margin: 0 });
}
function pitch(s) { return; return;
  s.addText("PITCH", { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.06, x: 11.9, y: 0.3, w: 0.82, h: 0.28, fill: { color: C.accent1 }, color: C.background1, fontSize: 10, bold: true, align: "center", valign: "middle", margin: 0, objectName: id("pitch") });
}
function content(section, kicker, title, source, isPitch) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  if (source) s.addText(source, { placeholder: "source" });
  if (isPitch) pitch(s);
  return s;
}
function chartOpts(extra) {
  return Object.assign({
    catAxisLabelColor: HEX.gray, valAxisLabelColor: HEX.gray,
    catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
    catAxisLabelFontSize: 11, valAxisLabelFontSize: 10,
    dataLabelFontFace: "+mn-lt", dataLabelFontSize: 11, dataLabelColor: HEX.text,
    valGridLine: { color: HEX.grid, size: 0.5 }, catGridLine: { style: "none" },
    legendFontFace: "+mn-lt", legendFontSize: 11, legendColor: HEX.text,
    titleFontFace: "+mn-lt", titleFontSize: 13, titleColor: HEX.navy,
    catAxisLineShow: false, valAxisLineShow: false,
  }, extra);
}
function table(s, rows, o, colW, opts) {
  opts = opts || {};
  const data = rows.map((r, ri) => r.map((c, ci) => {
    const isHead = ri === 0;
    const hl = opts.hlRows && opts.hlRows.includes(ri);
    return {
      text: String(c),
      options: {
        bold: isHead || (opts.boldFirstCol && ci === 0) || hl,
        color: isHead ? C.background1 : C.text1,
        fill: { color: isHead ? C.text2 : (hl ? C.background2 : (ri % 2 === 0 ? "F6F9FA" : C.background1)) },
        fontSize: opts.fs || 12, valign: "middle",
        align: opts.align && ci > 0 ? opts.align : "left",
        margin: [3, 5, 3, 5],
      },
    };
  }));
  if (o.h) o.rowH = o.h / rows.length;
  s.addTable(data, Object.assign({ colW, border: { type: "solid", pt: 0.5, color: HEX.grid }, objectName: id("table") }, o));
}

// =====================================================================

// =====================================================================
// 1 HOOK-TITEL
pres.addSection({ title: "Einstieg" });
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Einstieg" });
  s.addText("CAS PRICING · LEISTUNGSNACHWEIS 2", { placeholder: "kicker" });
  txt(s, "Dusch-WC im Hotel:\nWarum noch kein Standard?", {
    x: 0.8, y: 1.55, w: 8.2, h: 1.8, fontSize: 36, bold: true,
    color: C.background1, margin: 0,
  });
  txt(s, "Geberit AquaClean Alba · Hotel B2B · Schweiz", {
    x: 0.82, y: 3.65, w: 7.8, h: 0.45, fontSize: 19,
    color: C.accent3, margin: 0,
  });
  card(s, 9.35, 2.05, 2.95, 2.0, "1E3A52");
  txt(s, "CHF 700", {
    x: 9.55, y: 2.45, w: 2.55, h: 0.7, fontSize: 34, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  txt(s, "EINFÜHRUNGSPREIS\nNETTO PRO GERÄT", {
    x: 9.55, y: 3.25, w: 2.55, h: 0.5, fontSize: 11, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  txt(s, "Kann der richtige Einstiegspreis aus einer Nische einen Hotelstandard machen?", {
    x: 0.82, y: 4.85, w: 10.8, h: 0.75, fontSize: 20,
    color: C.background1, margin: 0,
  });
  txt(s, "Dominic Hüppi  |  Einzelarbeit  |  04.12.2026  |  Pitch: 10 Min. + Q&A", {
    x: 0.8, y: 6.75, w: 11.7, h: 0.35, fontSize: 11, color: HEX.mute,
  });
}

// 2 EXECUTIVE SUMMARY (bisherige Titelfolie bewusst unverändert)
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Einstieg" });
  s.addText("CAS PRICING · LEISTUNGSNACHWEIS 2 · VERSION 2", { placeholder: "kicker" });
  s.addText("Preiskonzept für B2B-Kunden im Hotelbereich", { placeholder: "title" });
  txt(s, "Geberit AquaClean Alba: tief einsteigen, mit der Marktdurchdringung den Preis steigern", { x: 0.8, y: 2.55, w: 11.5, h: 0.6, fontSize: 22, color: C.accent3 });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.8, y: 3.6, w: 11.7, h: 1.5, rectRadius: 0.08, fill: { color: "1E3A52" }, line: { type: "none" }, objectName: "rec_box" });
  txt(s, [
    { text: "Empfehlung an die Geschäftsleitung: ", options: { bold: true, color: C.accent2 } },
    { text: `Penetrationsstrategie in vier Preisphasen freigeben – Start ${J[0]} mit ${chf(p1)} netto pro Gerät, zwei Jahre Einführungsangebot, danach Cost-Plus; Feature-Stufen erst nach erreichtem Durchdringungs-Gate, Pilotbudget ${chf(M.pilotBudget)}, Break-even ${beJ(M.plan)}.`, options: { color: C.background1 } },
  ], { x: 1.1, y: 3.8, w: 11.1, h: 1.1, fontSize: 18 });
  const steps = [["PHASE 1", "Basis-Pricing", chf(p1)], ["PHASE 2", "Cost-Plus", chf(cp)], ["PHASE 3", "Mitbewerber", chf(M.fleetPaket)], ["PHASE 4", "Wertorientiert", chf(M.predictPaket)]];
  steps.forEach((st, i) => {
    const x = 0.8 + i * 2.95;
    txt(s, [{ text: st[0] + " · " + st[1], options: { fontSize: 11, bold: true, color: C.accent3, breakLine: true } }, { text: st[2], options: { fontSize: 20, bold: true, color: C.background1 } }], { x, y: 5.4, w: 2.8, h: 0.8 });
    if (i < 3) txt(s, "→", { x: x + 2.45, y: 5.62, w: 0.4, h: 0.4, fontSize: 20, color: C.accent2, bold: true });
  });
  txt(s, "Dominic Hüppi  |  Einzelarbeit · Abgabe 04.12.2026 · Pitch 10 Min + Q&A 10 Min  |  Preise netto pro Gerät, exkl. MwSt. und Montage", { x: 0.8, y: 6.75, w: 11.7, h: 0.35, fontSize: 11, color: HEX.mute });
}

// 3 BIG PICTURE
pres.addSection({ title: "Big Picture" });
{
  const s = content("Big Picture", "BIG PICTURE · PENETRATIONSSTRATEGIE", "Vom Standard-WC-Preisanker zum Hotelnutzen – Stufe für Stufe",
    "Preise in CHF netto pro Gerät. Freigabekriterien und Entscheidungsverantwortung im Gate-Plan; Details in Anhang A1.");
  txt(s, "Wir senken zuerst die Eintrittshürde gegen das Standard-WC. Mit Referenzen wechseln wir den Anker zu unseren Vollkosten, dann zu Dusch-WC-Peers und messbarem Hotelnutzen.", {
    x: 0.6, y: 1.55, w: 12.1, h: 0.7, fontSize: 16, color: C.text1, margin: 0,
  });
  const phases = [
    { year: span(0, iG1 - 1), name: "Basis-Pricing", price: chf(p1), why: "Einstieg gegen Standard-WC", fill: C.accent2, color: C.background1 },
    { year: span(iG1, iFleet - 1), name: "Cost-Plus", price: chf(cp), why: "Vollkosten und Zuschlag", fill: C.accent3, color: C.text2 },
    { year: span(iFleet, iWert - 1), name: "Mitbewerber-Pricing", price: chf(M.fleetPaket), why: "Fleet-Paket gegen CH-Peers", fill: C.accent1, color: C.background1 },
    { year: `ab ${yr(iWert)}`, name: "Wertorientiert", price: chf(M.predictPaket), why: "Predict-Paket nach Hotelnutzen", fill: C.text2, color: C.background1 },
  ];
  phases.forEach((p, i) => {
    const x = 0.6 + i * 3.06, w = 2.84, y = 2.55;
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x, y, w, h: 1.85, rectRadius: 0.06, fill: { color: p.fill },
      line: { type: "none" }, objectName: id("phase"),
    });
    txt(s, [
      { text: `PHASE ${i + 1} · ${p.year}`, options: { fontSize: 10, bold: true, breakLine: true } },
      { text: p.name, options: { fontSize: 13, bold: true, breakLine: true } },
      { text: p.price, options: { fontSize: 24, bold: true, breakLine: true } },
      { text: p.why, options: { fontSize: 11 } },
    ], { x: x + 0.16, y: y + 0.14, w: w - 0.32, h: 1.55, color: p.color, margin: 0 });
    if (i < phases.length - 1) {
      txt(s, "→", { x: x + w + 0.02, y: 3.2, w: 0.22, h: 0.35, fontSize: 18, bold: true, color: C.text2, align: "center", margin: 0 });
    }
  });
  const gates = [
    ["G1 · 2029", "Einführungsrabatt endet; Referenzen und positiver Geräte-DB müssen stimmen."],
    [`G2 · ${yr(iFleet)}`, "Fleet wird bepreist, sobald der Hotel-Feldtest den Betriebsnutzen bestätigt."],
    [`G3 · ${yr(iWert)}`, "Predict folgt erst nach belegtem Hotelnutzen und bestätigter Zahlungsbereitschaft."],
  ];
  gates.forEach((g, i) => {
    const x = 0.6 + i * 4.08;
    card(s, x, 4.65, 3.84, 0.95, "E9F0FB");
    txt(s, [
      { text: g[0] + "  ", options: { bold: true, color: C.accent1 } },
      { text: g[1] },
    ], { x: x + 0.16, y: 4.78, w: 3.52, h: 0.68, fontSize: 11, color: C.text2, valign: "middle", margin: 0 });
  });
  txt(s, "Prinzip: kein Feature-Aufpreis ohne belegten Zusatznutzen – und kein Dauerrabatt.", {
    x: 0.6, y: 5.9, w: 12.1, h: 0.48, fontSize: 17, bold: true, color: C.text2, margin: 0,
  });
}

// 4 AUSGANGSLAGE & ZIELKUNDE
pres.addSection({ title: "Angebot & Wert" });
{
  const s = content("Angebot & Wert", "LEITFRAGE 1 · ANGEBOT, ZIELKUNDE UND WETTBEWERB", "Der Hotelier sieht den Aufpreis – wir müssen den Hotelnutzen beweisen",
    "Quellen: Projekt-Marktanalyse Abschn. 1–5, 8, 11–12 (CH-Händlerpreise inkl. MwSt., SBZ 2021); Geberit Geschäftsbericht 2025; Hotelstars Union Kriterien 2025; TOPHOTELPROJECTS 11/2026; CoStar 2023.");
  card(s, 0.6, 1.55, 12.15, 0.88, "E9F0FB");
  txt(s, [
    { text: "Kunden-Pain (Hypothese): ", options: { bold: true, color: C.accent1 } },
    { text: "«Warum soll ich in ein teures Dusch-WC investieren, wenn ein Standard-WC genügt?»", options: { breakLine: true } },
    { text: "How might we? ", options: { bold: true, color: C.accent1 } },
    { text: "Wie machen wir den Einstieg für Hotels tragbar und belegen den Mehrwert für Gast und Betrieb? " },
  ], { x: 0.82, y: 1.66, w: 11.7, h: 0.65, fontSize: 13, color: C.text2, margin: 0 });
  const stats = [["~1 %", "der Haushalte in DE haben ein Dusch-WC (CH ~10 %)"], [`${f(M.zimmerDACH / 1e6, 2)} Mio.`, `Hotelzimmer in DACH, rund ${pct(v("anteil_zielsegment"), 0)} davon 4/5★`], [`~${k3(M.zielsegment)}`, "Zielsegment-Bäder pro Jahr in DACH (Renovation + Neubau)"], [`+${v("hotelstars_punkte")} Punkte`, `Hotelstars Union (Kriterium 147) ab ${pct(v("hotelstars_schwelle"))} der Zimmer mit Dusch-WC`]];
  stats.forEach((st, i) => {
    const x = 0.6 + i * 3.08;
    txt(s, st[0], { x, y: 2.55, w: 2.9, h: 0.4, fontSize: 21, bold: true, color: C.accent1, margin: 0 });
    txt(s, st[1], { x, y: 2.96, w: 2.9, h: 0.43, fontSize: 10, color: C.accent4, margin: 0 });
  });
  const peerTxt = M.peers.map((p) => `${p.kurz} ${f(p.brutto)}`).join(", ");
  const cols = [
    ["Das Angebot", [
      "Komplettanlage mit Warmwasser-Dusche, Entkalkung und App; Anschlüsse für Gäste verdeckt",
      `Seit 2024 Geberits günstigstes Dusch-WC (Listenpreis ${chf(M.liste)} netto)`,
      "Passt auf Geberit-Unterputztechnik ab 2013 – Renovation ohne Wandeingriff",
    ]],
    ["Zielkunde und Vertrieb", [
      { b: "B2B-Objektgeschäft:", t: "Geberit verhandelt direkt mit Hotel oder Kettenzentrale; Lieferung über Grosshandel, Montage durch Installateure." },
      { b: "Zielsegment:", t: `4-Sterne-Ketten bei Renovation oder Neubau in DACH; Pipeline: ${f(M.pipeline.projekte)} Projekte, ${pct(M.pipeline.anteil45, 0)} davon 4/5★.` },
      { b: `Pilot ${J[0]}:`, t: `${v("pilot_hotels")} Hotels; Zahlungsbereitschaft und Betriebsnutzen validieren.` },
    ]],
    ["Wettbewerb", [
      { b: "Indirekt (Phase 1–2):", t: `das normale Hotel-WC – z. B. Geberit iCon Wand-WC-Set ${chf(v("anker_hotel_wc"))}.` },
      { b: "Direkt (ab Phase 3):", t: `${peerTxt} (CHF); TOTO im Luxussegment.` },
      { b: "Intern:", t: "Sela/Mera 2.7- bis 5.2-mal teurer – kaum Kannibalisierung." },
    ]],
  ];
  cols.forEach((c, i) => {
    const x = 0.6 + i * 4.1;
    card(s, x, 3.55, 3.95, 2.95);
    head(s, c[0], x + 0.22, 3.72, 3.5);
    bullets(s, c[1], { x: x + 0.22, y: 4.12, w: 3.55, h: 2.2, fontSize: 11 });
  });
}

// 5 POSITIONIERUNG & VALUE
{
  const rp = M.rappenGerundet;
  const s = content("Angebot & Wert", "LEITFRAGE 2 · PREISPOSITIONIERUNG UND VALUE MESSAGE", "CHF 700 liegt nahe am Hotel-WC-Anker – der Funktionswert deutlich darüber",
    `Schweizer Händlerpreise netto. Preis-Leistungs-Grafik ist eine qualitative Einordnung (keine gemessene Leistungsskala). Mehrinvestition inkl. Elektroanschluss: ${chf(M.mehrinvestition)} ÷ ${f(M.naechte)} belegte Nächte = rund ${rp} Rp. pro Nacht. Quelle der Annahmen: Anhang A3.`);
  const X0 = 0.82, Y0 = 5.92, WW = 5.95, HH = 3.72;
  s.addShape(pres.shapes.LINE, { x: X0, y: Y0, w: WW, h: 0, line: { color: HEX.gray, width: 1 }, objectName: "ax_x" });
  s.addShape(pres.shapes.LINE, { x: X0, y: Y0 - HH, w: 0, h: HH, line: { color: HEX.gray, width: 1 }, objectName: "ax_y" });
  s.addShape(pres.shapes.LINE, { x: X0, y: Y0 - HH, w: WW, h: HH, flipV: true, line: { color: HEX.mute, width: 1.25, dashType: "dash" }, objectName: "fairline" });
  txt(s, "Preis-Leistungs-Parität", { x: X0 + 0.08, y: Y0 - 0.53 * HH, w: 1.75, h: 0.25, fontSize: 10, color: C.accent4, margin: 0 });
  txt(s, "Leistung / Funktionsumfang →", { x: X0 + WW - 2.25, y: Y0 + 0.06, w: 2.25, h: 0.25, fontSize: 10, color: C.accent4, align: "right", margin: 0 });
  txt(s, "Preis ↑", { x: X0 - 0.02, y: Y0 - HH - 0.28, w: 1.0, h: 0.25, fontSize: 10, color: C.accent4, margin: 0 });
  const pts = [
    [0.1, 0.08, "Hotel-WC (iCon)", HEX.mute, 0.24],
    [0.4, 0.2, "Alba CHF 700", HEX.gold, 0.32],
    [0.67, 0.42, "Alba Predict", HEX.teal, 0.32],
    [0.52, 0.55, "VitrA / Duravit", HEX.gray, 0.24],
    [0.7, 0.76, "Grohe / Laufen", HEX.gray, 0.24],
    [0.95, 0.96, "Mera", HEX.navy, 0.24],
  ];
  pts.forEach(([px, py, l, col, d]) => {
    const cx = X0 + px * WW, cy = Y0 - py * HH;
    s.addShape(pres.shapes.OVAL, { x: cx - d / 2, y: cy - d / 2, w: d, h: d, fill: { color: col }, line: { type: "none" }, objectName: id("pt") });
    const right = px < 0.8;
    const labelX = right ? cx + d / 2 + 0.05 : cx - 1.5 - d / 2;
    txt(s, l, { x: labelX, y: cy - 0.15, w: 1.5, h: 0.3, fontSize: 10, bold: col === HEX.gold || col === HEX.teal, color: C.text1, margin: 0, align: right ? "left" : "right" });
  });
  txt(s, "Unter der Linie: mehr Leistung pro investiertem Franken", { x: 1.1, y: 2.18, w: 3.3, h: 0.28, fontSize: 10, bold: true, color: C.accent1, margin: 0 });
  s.addShape(pres.shapes.LINE, { x: X0 + 0.4 * WW + 0.18, y: Y0 - 0.2 * HH + 0.1, w: 0.27 * WW - 0.34, h: 0.22 * HH - 0.2, flipV: true, line: { color: HEX.teal, width: 2, endArrowType: "triangle", dashType: "sysDot" }, objectName: "pathArrow" });

  head(s, "Warum kann Alba den Einstieg öffnen?", 7.15, 1.58, 5.55);
  txt(s, [
    { text: chf(p1), options: { bold: true, fontSize: 27, color: C.accent1 } },
    { text: ` netto – rund ${chf(p1 - Math.round(M.anker.hotelWC))} über dem Schweizer Hotel-WC-Anker (${chf(Math.round(M.anker.hotelWC))}).`, options: { fontSize: 14 } },
  ], { x: 7.15, y: 2.05, w: 5.55, h: 0.75, color: C.text1, margin: 0 });
  bullets(s, [
    { b: "Gäste:", t: "Dusch-WC bereits im Standardzimmer statt nur in ausgewählten Suiten." },
    { b: "Klassifizierung:", t: `+${v("hotelstars_punkte")} Hotelstars-Punkte ab ${pct(v("hotelstars_schwelle"))} der Zimmer.` },
    { b: "Betrieb:", t: "Geberit-Unterputztechnik ab 2013; vorhandene Infrastruktur kann die Renovation vereinfachen." },
  ], { x: 7.15, y: 2.95, w: 5.45, h: 1.55, fontSize: 12 });
  card(s, 7.15, 4.82, 5.55, 1.35, C.text2);
  txt(s, [
    { text: "Hotelier-Argument  ", options: { bold: true, color: C.accent3, fontSize: 13, breakLine: true } },
    { text: `«Dusch-WC im Standardzimmer – für rund ${rp} Rappen pro belegter Nacht. Der Mehrwert für Ihren Betrieb wird im Pilot geprüft.»`, options: { color: C.background1, fontSize: 15 } },
  ], { x: 7.4, y: 4.97, w: 5.05, h: 1.05, valign: "middle" });
}

// 6 PHASE 1 + 2
pres.addSection({ title: "Preisfestsetzung" });
function phaseHead(s, x, label, fill, fc) {
  s.addText(label, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.06, x, y: 1.55, w: 5.95, h: 0.38, fill: { color: fill }, color: fc, fontSize: 13, bold: true, valign: "middle", margin: [0, 8, 0, 8], objectName: id("ph") });
}
{
  const s = content("Preisfestsetzung", "LEITFRAGE 4 · PREISFESTSETZUNG · PHASEN 1 UND 2", `Einstieg mit ${chf(p1)} (Basis-Pricing), dann Cost-Plus auf ${chf(cp)}`,
    `Schweizer Preisanker ohne MwSt.; Vollkosten- und Kostenannahmen transparent ausgewiesen. Quellen und offene Validierung: Anhang A3.`);
  phaseHead(s, 0.6, `PHASE 1 · BASIS-PRICING · ${span(0, iG1 - 1)}`, C.accent2, C.background1);
  const labels = ["Hotel-WC Geberit iCon", "Alba Hotel-Einführung", "Alba Privatkunden-Liste", `${M.peerMin.kurz} (günstigster Peer)`];
  s.addChart(pres.charts.BAR, [
    { name: "Vergleich", labels, values: [M.anker.hotelWC, 0, v("alba_listenpreis_privat_netto"), M.peerMin.netto].map(Math.round) },
    { name: "Alba Hotel", labels, values: [0, p1, 0, 0] },
  ], chartOpts({
    x: 0.5, y: 2.0, w: 6.1, h: 2.35, barDir: "bar", barGrouping: "stacked", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10,
    chartColors: [HEX.mute, HEX.gold], showValue: true, dataLabelPosition: "inEnd", dataLabelFormatCode: "#,##0;;", dataLabelColor: HEX.navy, dataLabelFontSize: 10,
    showLegend: false, showTitle: true, title: "Schweizer Preisanker · CHF netto pro Gerät", titleFontSize: 11, valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
  }));
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 0.6, y: 4.42, w: 5.95, h: 0.48, rectRadius: 0.05,
    fill: { color: C.accent1 }, line: { type: "none" }, objectName: "launch_discount",
  });
  txt(s, `Listenpreis ${chf(M.liste)}  −  ${pct(M.einfuehrungRabatt, 0)} / ${chf(M.liste - p1)}  =  Einführung ${chf(p1)}`, {
    x: 0.78, y: 4.51, w: 5.6, h: 0.28, fontSize: 13, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  bullets(s, [
    { b: "Preisanker:", t: `${chf(p1 - Math.round(M.anker.hotelWC))} Aufpreis zum Hotel-WC-Anker (${chf(Math.round(M.anker.hotelWC))} netto) für die Duschfunktion.` },
    { b: "Geräte-DB:", t: `${chf(M.dbGeraet(p1))} nach variablen Kosten; Vollkosten sind im Einführungspreis noch nicht gedeckt.` },
  ], { x: 0.6, y: 5.02, w: 5.95, h: 1.5, fontSize: 12 });

  phaseHead(s, 6.8, `PHASE 2 · COST-PLUS · ${span(iG1, iFleet - 1)}`, C.accent3, C.text2);
  txt(s, `CHF ${f(cp)} Hotelpreis  =  ${chf(Math.round(cp * (1 - M.kanal)))} Handel/Installateur  +  ${chf(Math.round(M.netto_(cp)))} Geberit-Nettoerlös`, {
    x: 6.82, y: 2.02, w: 5.95, h: 0.32, fontSize: 11, bold: true, color: C.text2, margin: 0,
  });
  const scale = 1.72 / cp, baseY = 4.48, startX = 6.88, barW = 0.56, gap = 0.27;
  const waterfall = [
    { label: "Hotel-\npreis", value: chf(cp), from: 0, to: cp, total: true, fill: C.accent1 },
    { label: "Handel /\nInstallateur", value: "−" + chf(cp * (1 - M.kanal)), from: M.netto_(cp), to: cp, fill: HEX.gray },
    { label: "Geberit-\nNettoerlös", value: chf(M.netto_(cp)), from: 0, to: M.netto_(cp), total: true, fill: C.text2 },
    { label: "Herstell-\nkosten", value: "−" + chf(M.hk), from: M.netto_(cp) - M.hk, to: M.netto_(cp), fill: HEX.gray },
    { label: "Weitere\nvariable", value: "−" + chf(M.weitereVar), from: M.netto_(cp) - M.hk - M.weitereVar, to: M.netto_(cp) - M.hk, fill: HEX.gray },
    { label: "Gemein-\nkosten", value: "−" + chf(M.gemeinkostenProGeraet), from: M.netto_(cp) - M.varKosten - M.gemeinkostenProGeraet, to: M.netto_(cp) - M.varKosten, fill: HEX.gray },
    { label: "Gewinn-\nzuschlag", value: "+" + chf(M.netto_(cp) - M.vollkosten), from: 0, to: M.netto_(cp) - M.vollkosten, total: true, fill: C.accent2 },
  ];
  waterfall.forEach((bar, i) => {
    const x = startX + i * (barW + gap);
    const y = baseY - bar.to * scale;
    const h = Math.max(0.06, (bar.to - bar.from) * scale);
    s.addShape(pres.shapes.RECTANGLE, {
      x, y, w: barW, h, fill: { color: bar.fill },
      line: { type: "none" }, objectName: id("waterfall"),
    });
    txt(s, bar.value, {
      x: x - 0.12, y: Math.max(2.35, y - 0.23), w: barW + 0.24, h: 0.2,
      fontSize: 8, bold: true, color: C.text1, align: "center", margin: 0,
    });
    txt(s, bar.label, {
      x: x - 0.09, y: baseY + 0.06, w: barW + 0.18, h: 0.42,
      fontSize: 8, color: C.text1, align: "center", margin: 0,
    });
    if (i < waterfall.length - 1) {
      const end = bar.total ? bar.to : bar.from;
      s.addShape(pres.shapes.LINE, {
        x: x + barW, y: baseY - end * scale, w: gap, h: 0,
        line: { color: HEX.gray, width: 0.75 }, objectName: id("connector"),
      });
    }
  });
  txt(s, `Cost-Plus: Vollkosten ${chf(M.vollkosten)} × (1 + ${pct(M.zuschlag, 0)}) ÷ ${pct(M.kanal, 0)} Nettoanteil = ${chf(cp)}.`, {
    x: 6.82, y: 5.05, w: 5.95, h: 0.42, fontSize: 11, bold: true, color: C.text2, margin: 0,
  });
  txt(s, `${chf(M.dbGeraet(cp))} Geräte-DB nach variablen Kosten; nach Vollkosten verbleiben ${chf(M.netto_(cp) - M.vollkosten)} pro Gerät.`, {
    x: 6.82, y: 5.55, w: 5.95, h: 0.5, fontSize: 11, color: C.text1, margin: 0,
  });
}

// 7 PHASE 3 + 4
{
  const s = content("Preisfestsetzung", "LEITFRAGE 4 · PREISFESTSETZUNG · PHASEN 3 UND 4", `Fleet und Predict: Der Feature-Aufpreis folgt dem modellierten Hotelnutzen`,
    `Schweizer Dusch-WC-Preisanker exkl. MwSt. Feature-Nutzen ist ein Modellwert aus Betriebs- und Kostenannahmen, keine gemessene Zahlungsbereitschaft; Annahmen und Prüfschritte in Anhang A3.`);
  phaseHead(s, 0.6, `PHASE 3 · MITBEWERBER-PRICING · ${span(iFleet, iWert - 1)}`, C.accent1, C.background1);
  const labels = ["Alba Grundgerät", "Alba Fleet-Paket"].concat(M.peers.map((p) => p.kurz));
  s.addChart(pres.charts.BAR, [
    { name: "Peers", labels, values: [0, 0].concat(M.peers.map((p) => Math.round(p.netto))) },
    { name: "Alba", labels, values: [cp, M.fleetPaket].concat(M.peers.map(() => 0)) },
  ], chartOpts({
    x: 0.5, y: 2.0, w: 6.1, h: 2.7, barDir: "bar", barGrouping: "stacked", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10,
    chartColors: [HEX.mute, HEX.teal], showValue: true, dataLabelPosition: "inEnd", dataLabelFormatCode: "#,##0;;", dataLabelColor: HEX.white, dataLabelFontSize: 10,
    showLegend: false, showTitle: true, title: "CHF netto pro Gerät", titleFontSize: 11, valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
  }));
  bullets(s, [
    { b: `CHF ${f(M.fleetPaket)}:`, t: `Cost-Plus ${chf(cp)} + Fleet-Aufpreis ${chf(M.preisFleet)}; ${pct(1 - M.fleetPaket / M.peerMin.netto, 0)} unter dem günstigsten Schweizer Peer (${chf(M.peerMin.netto)}).` },
    { b: "Preisanker:", t: "Ab nachgewiesener Kategorie vergleichen Hotels mit Dusch-WC-Peers – nicht mehr nur mit Standard-WCs." },
  ], { x: 0.6, y: 4.8, w: 5.95, h: 1.7, fontSize: 12 });

  phaseHead(s, 6.8, `PHASE 4 · WERTORIENTIERT · AB ${yr(iWert)}`, C.text2, C.background1);
  table(s, [
    ["CHF netto, einmalig", "Fleet", "Predict"],
    ["Hotelnutzen (Barwert)", chf(Math.round(M.nutzen.fleet)), chf(Math.round(M.nutzen.predict))],
    [`Wertanteil Geberit (${pct(M.wertanteil, 0)})`, chf(Math.round(M.nutzen.fleet * M.wertanteil)), chf(Math.round(M.nutzen.predict * M.wertanteil))],
    ["Feature-Aufpreis", chf(M.preisFleet), chf(M.preisPredict)],
    ["Kostenuntergrenze", chf(Math.round(M.mindest.fleet)), chf(Math.round(M.mindest.predict))],
  ], { x: 6.8, y: 2.0, w: 5.95, h: 2.75 }, [2.75, 1.6, 1.6], { fs: 11, align: "center", boldFirstCol: true });
  card(s, 6.8, 4.95, 5.95, 1.55, "E9F0FB");
  txt(s, [
    { text: `Preistreppe: ${chf(cp)} Basis + ${chf(M.preisFleet)} Fleet = ${chf(M.fleetPaket)}; danach +${chf(M.preisPredict)} Predict = ${chf(M.predictPaket)}.`, options: { bold: true, color: C.text2, breakLine: true } },
    { text: `Nutzenmodell: ${v("nutzen_jahre")} Jahre, ${pct(v("kalkulationszins"), 0)} Diskontsatz; Kostenvermeidung bei Entkalkung, Service und Ausfällen. Annahmen in A3; WTP im Hotelpilot validieren.`, options: { color: C.text2 } },
  ], { x: 7.02, y: 5.08, w: 5.5, h: 1.27, fontSize: 11, margin: 0 });
}

// 8 DIFFERENZIERUNG & BEHAVIORAL
pres.addSection({ title: "Markt & Umsetzung" });
{
  const s = content("Markt & Umsetzung", "LEITFRAGEN 5 UND 6 · PREISDIFFERENZIERUNG UND BEHAVIORAL PRICING", `Ab ${v("staffel_fleet_ab")} Geräten wird aus dem Einzelprodukt ein Hotelprojekt`,
    `Alle Preise in CHF netto. Projektkonditionen ab ${v("staffel_fleet_ab")} Geräten je Standort; Einzel-Feature-Aufschlag ${pct(v("einzelkauf_aufschlag"), 0)}. Kunden- und Serviceannahmen im Pilot prüfen.`);
  const fa = v("staffel_fleet_ab");
  table(s, [
    ["CHF netto pro Gerät", `1–${fa - 1} Geräte (Einzel)`, `ab ${fa} Geräte (Projekt)`],
    ["Alba-Grundgerät", f(M.liste) + " (Liste)", f(cp)],
    [`Fleet-Monitoring (ab ${yr(iFleet)})`, "+" + f(M.einzel.fleet), "+" + f(M.preisFleet)],
    [`Predict (ab ${yr(iWert)})`, "+" + f(M.einzel.predict), "+" + f(M.preisPredict)],
    ["Vollausstattung", f(M.vollEinzel), f(M.vollFleet)],
  ], { x: 0.6, y: 1.55, w: 6.3, h: 2.7 }, [2.3, 2.0, 2.0], { fs: 13, align: "center", boldFirstCol: true, hlRows: [4] });
  card(s, 0.6, 4.45, 6.3, 2.05, "E9F0FB");
  txt(s, [
    { text: "Warum die Mindestmenge? ", options: { bold: true, color: C.accent1 } },
    { text: `Ein Servicebesuch kann mehrere Geräte abdecken – das macht einen Projektpreis ab ${fa} Geräten plausibel. Diese Serviceökonomie wird im Pilot geprüft.`, options: { breakLine: true } },
    { text: "Ab fünf Geräten: ", options: { bold: true, color: C.accent1 } },
    { text: `CHF ${f(cp)} ist der Anker; Fleet und Predict kommen nur als klar bepreiste Zusatzleistungen dazu.` },
  ], { x: 0.82, y: 4.72, w: 5.85, h: 1.55, fontSize: 13, paraSpaceAfter: 6, valign: "middle" });
  head(s, "So wirken die Preisanker", 7.3, 1.55, 5.4);
  const items = [
    ["Ankerwechsel:", "Zuerst Standard-WC; nach Referenzen CH-Dusch-WC-Peers und Geberit-Topmodelle."],
    ["Referenzpreis:", `${chf(M.liste)} Liste → befristet ${chf(p1)} → Cost-Plus ${chf(cp)}; kein Dauerrabatt.`],
    ["Framing:", `«${M.rappenGerundet} Rappen pro belegter Nacht» statt «${chf(p1)} pro Gerät».`],
    ["Good / Better / Best:", `${chf(cp)} Basis → ${chf(M.fleetPaket)} Fleet → ${chf(M.predictPaket)} Predict; Aufpreis nur mit Mehrleistung.`],
  ];
  items.forEach((it, i) => {
    const y = 2.0 + i * 1.02;
    circ(s, i + 1, 7.3, y + 0.03, 0.32, C.accent1, 10);
    txt(s, [{ text: it[0] + " ", options: { bold: true } }, { text: it[1] }], { x: 7.75, y, w: 5.0, h: 0.88, fontSize: 13, margin: 0 });
  });
}

// 9 GATE-GOVERNANCE
pres.addSection({ title: "Entscheid" });
{
  const s = content("Entscheid", "LEITFRAGE 7 · GATE-GOVERNANCE", "Jeder Preisschritt hat klare Go/No-Go-Kriterien – die GL behält die Kontrolle",
    "Gate-Schwellen basieren auf den Modellannahmen in Anhang A1. Internationale Preise werden lokal hergeleitet (Anhang A3); diese Freigabelogik gilt für alle Märkte.");
  const gates = [
    {
      code: "G1 · 2029", name: "Cost-Plus", price: `${chf(p1)} → ${chf(cp)}`,
      go: `≥${pct(ga[0])} Zielsegmentdurchdringung, mindestens 6 Referenzhotels und positiver Geräte-DB.`,
      no: "Ohne Nachweis keine Ausweitung; Einführungspreis wird nicht verlängert.",
    },
    {
      code: `G2 · ${yr(iFleet)}`, name: "Fleet-Paket", price: `${chf(cp)} → ${chf(M.fleetPaket)}`,
      go: `≥${pct(ga[1])} Durchdringung; Feldtest bestätigt Service-Nutzen; Kosten ≤ ${chf(M.featureKosten.fleet)} pro Gerät.`,
      no: "Ohne Feldtest und Kostennachweis kein Fleet-Launch.",
    },
    {
      code: `G3 · ${yr(iWert)}`, name: "Predict-Paket", price: `${chf(M.fleetPaket)} → ${chf(M.predictPaket)}`,
      go: `≥${pct(ga[2])} Durchdringung; Hotelersparnis und Zahlungsbereitschaft bestätigt; Kosten ≤ ${chf(M.featureKosten.predict)}.`,
      no: "Ohne validierten Hotelnutzen kein Predict-Aufpreis.",
    },
  ];
  gates.forEach((g, i) => {
    const x = 0.6 + i * 4.08;
    card(s, x, 1.72, 3.84, 3.9, "E9F0FB");
    txt(s, g.code, { x: x + 0.2, y: 1.92, w: 3.4, h: 0.28, fontSize: 12, bold: true, color: C.accent1, margin: 0 });
    txt(s, g.name, { x: x + 0.2, y: 2.28, w: 3.4, h: 0.38, fontSize: 17, bold: true, color: C.text2, margin: 0 });
    txt(s, g.price, { x: x + 0.2, y: 2.76, w: 3.4, h: 0.38, fontSize: 20, bold: true, color: C.text2, margin: 0 });
    txt(s, "GO, wenn:", { x: x + 0.2, y: 3.3, w: 3.4, h: 0.24, fontSize: 11, bold: true, color: C.accent1, margin: 0 });
    txt(s, g.go, { x: x + 0.2, y: 3.62, w: 3.4, h: 0.85, fontSize: 12, color: C.text2, margin: 0 });
    txt(s, "NO-GO:", { x: x + 0.2, y: 4.62, w: 3.4, h: 0.24, fontSize: 11, bold: true, color: C.accent1, margin: 0 });
    txt(s, g.no, { x: x + 0.2, y: 4.92, w: 3.4, h: 0.48, fontSize: 11, color: C.text2, margin: 0 });
  });
  card(s, 0.6, 5.85, 12.15, 0.58, C.text2);
  txt(s, "Pricing Lead dokumentiert die Evidenz · Controlling bestätigt Kosten und Geräte-DB · nur die Geschäftsleitung gibt den nächsten Preisschritt frei.", {
    x: 0.85, y: 5.99, w: 11.65, h: 0.28, fontSize: 12, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
}

// 10 BUSINESS CASE · PREISSZENARIEN IM BASS-DIFFUSIONSMODELL
{
  const S = M.szenarien, P = M.plan, B = M.bass;
  const COL = { penetration: HEX.teal, skimming: HEX.red, konstant: HEX.gray };
  const best = S.reduce((a, b) => (b.barwert > a.barwert ? b : a));
  const titel = best.key === "penetration" && best.barwert < 0
    ? `Penetration schlägt die Alternativen – doch keine Strategie erreicht bis ${J[L]} den Break-even`
    : `Business Case: ${best.kurz} bringt bis ${J[L]} den höchsten Barwert`;
  const s = content("Entscheid", "BUSINESS CASE · PREISSZENARIEN", titel,
    `Korrektur: einmalige Geräte- und Featurepreise werden nur auf Neuverkäufe gerechnet; bestehende Installationen werden nicht jedes Jahr erneut als Absatz gezählt. Jährliche Programmkosten und Kannibalisierung sind enthalten; Modellannahmen in A3.`);
  const labels = J.map(String);
  const base = (extra) => chartOpts(Object.assign({
    lineSize: 2.5, lineDataSymbol: "circle", lineDataSymbolSize: 5,
    showLegend: true, legendPos: "b", legendFontSize: 11,
    catAxisLabelFontSize: 10, valAxisLabelFontSize: 10,
    showTitle: true, titleFontSize: 13, valAxisLabelFormatCode: "#,##0",
  }, extra));
  s.addChart(pres.charts.LINE, S.map((z) => ({ name: z.kurz, labels, values: z.paket.map(Math.round) })),
    base({ x: 0.55, y: 1.65, w: 6.05, h: 3.55, chartColors: S.map((z) => COL[z.key]), title: "Preis je Gerät inkl. Pakete · CHF netto", valAxisMinVal: 600, valAxisMaxVal: 1400, valAxisMajorUnit: 200 }));
  s.addChart(pres.charts.LINE, S.map((z) => ({ name: z.kurz, labels, values: z.vol.map(Math.round) })),
    base({ x: 6.75, y: 1.65, w: 6.05, h: 3.55, chartColors: S.map((z) => COL[z.key]), title: "Neuverkäufe pro Jahr · Geräte", valAxisMinVal: 0 }));
  S.forEach((z, i) => {
    const x = 0.6 + i * 4.08;
    const fill = z.key === "penetration" ? C.text2 : "E9F0FB";
    const color = z.key === "penetration" ? C.background1 : C.text2;
    card(s, x, 5.38, 3.84, 0.82, fill);
    txt(s, `${z.kurz} · Barwert @ ${pct(v("kalkulationszins_bc"), 0)}`, {
      x: x + 0.15, y: 5.48, w: 3.54, h: 0.22, fontSize: 10, bold: true,
      color, align: "center", margin: 0,
    });
    txt(s, `CHF ${tchf(z.barwert)}k · ${beJ(z)}`, {
      x: x + 0.15, y: 5.77, w: 3.54, h: 0.28, fontSize: 16, bold: true,
      color, align: "center", margin: 0,
    });
  });
  txt(s, `Penetrationspfad: ${chf(p1)} (2027–28) → ${chf(cp)} ab ${yr(iG1)} → Fleet ${chf(M.fleetPaket)} ab ${yr(iFleet)} → Predict ${chf(M.predictPaket)} ab ${yr(iWert)} – Feature-Schritte nur nach Gate.`, {
    x: 0.6, y: 6.3, w: 12.1, h: 0.28, fontSize: 11, bold: true,
    color: HEX.text, margin: 0,
  });
}

// 11 ENTSCHEID
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Entscheid" });
  s.addText("BESCHLUSS DER GESCHÄFTSLEITUNG", { placeholder: "kicker" });
  s.addText("Pilot freigeben. Skalierung erst nach Beweis.", { placeholder: "title" });
  txt(s, chf(M.pilotBudget), {
    x: 0.8, y: 2.25, w: 4.35, h: 0.8, fontSize: 38, bold: true,
    color: C.background1, margin: 0,
  });
  txt(s, `Ressourcenfreigabe ${J[0]} · ${v("pilot_hotels")} Referenzhotels`, {
    x: 0.82, y: 3.15, w: 4.4, h: 0.38, fontSize: 15, bold: true,
    color: C.accent3, margin: 0,
  });
  txt(s, `${chf(M.pilotBudget - M.pmKosten)} direkte Pilotkosten  +  ${chf(M.pmKosten)} interne B2B-PM-Kapazität`, {
    x: 0.82, y: 3.7, w: 4.55, h: 0.65, fontSize: 13,
    color: C.background1, margin: 0,
  });
  card(s, 5.7, 2.0, 6.6, 2.8, "1E3A52");
  txt(s, "Wofür die Mittel eingesetzt werden", {
    x: 5.98, y: 2.2, w: 6.05, h: 0.35, fontSize: 16, bold: true,
    color: C.background1, margin: 0,
  });
  const budget = [
    ["Referenzprogramm", M.progPos.referenz[0]],
    ["Marktforschung / Zahlungsbereitschaft", M.progPos.marktforschung[0]],
    ["Fleet- und Plattform-Feldtest", M.progPos.fleetCare[0]],
    [`B2B-PM-Aufwand (${v("b2b_pm_anzahl")} × ${pct(v("b2b_pm_zeitanteil"), 0)})`, M.pmKosten],
  ];
  budget.forEach((item, i) => {
    const y = 2.72 + i * 0.43;
    txt(s, item[0], { x: 5.98, y, w: 4.75, h: 0.28, fontSize: 12, color: C.background1, margin: 0 });
    txt(s, chf(item[1]), { x: 10.77, y, w: 1.25, h: 0.28, fontSize: 12, bold: true, color: C.background1, align: "right", margin: 0 });
  });
  txt(s, `Der Pilot beantwortet drei Fragen: Zahlen Hotels für Gerät und Features? Stimmen die realen Service- und Vollkosten? Kann die Penetrationsstrategie einen tragfähigen Business Case erreichen?`, {
    x: 0.82, y: 4.9, w: 11.6, h: 0.68, fontSize: 15, color: C.background1, margin: 0,
  });
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 0.8, y: 5.78, w: 11.7, h: 0.72, rectRadius: 0.06,
    fill: { color: C.accent1 }, line: { type: "none" }, objectName: "decision_ask",
  });
  txt(s, `Entscheid heute: ${chf(M.pilotBudget)} Pilotressourcen freigeben – kein Roll-out ohne bestätigte Zahlungsbereitschaft und tragfähige aktualisierte Rechnung.`, {
    x: 1.05, y: 5.94, w: 11.2, h: 0.4, fontSize: 15, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  txt(s, `Aktueller Modellstand: Barwert Penetration ${chf(M.plan.barwert)} · kein Break-even bis ${J[L]}. Der Pilot ist eine begrenzte Validierungsinvestition, keine Rentabilitätszusage.`, {
    x: 0.82, y: 6.62, w: 11.6, h: 0.3, fontSize: 10, color: C.accent3, margin: 0,
  });
}

// ===================== ANHANG =====================
pres.addSection({ title: "Anhang" });
// A1 GATES
{
  const s = content("Anhang", "ANHANG A1 · GATES UND KPI-COCKPIT", "Drei Preisschritte: einer nach Kalender, zwei nur mit Gate und neuer Leistung",
    `Einführungsangebot gilt für Projekte, die bis Ende ${J[iG1 - 1]} registriert und bestellt sind; Lieferung nach Bauprogramm, spätestens Ende ${J[iG1]}; Menge ≤ Zimmerzahl des Projekts (keine Vorratskäufe). Gate verfehlt → kein Feature-Schritt, keine Senkung; Ankündigung 6 Monate vorher.`);
  const g = M.gateGeraete;
  table(s, [
    ["Schritt", "Preisschritt", "Auslöser / Durchdringung", "Markt und Kunde", "Ökonomie"],
    ["1", `Ende Einführung: ${f(p1)} → ${f(cp)} (${yr(iG1)})`, `Review: ≥${pct(ga[0])} vom Jahrespotenzial (≈${f(g[0])} Geräte), ≥6 Referenzhotels`, "≥3 Referenzfreigaben; Pipeline für Cost-Plus-Preis gesichert", "DB pro Gerät > 0; Nettopreis-Realisierung ≥95 %"],
    ["G2", `Fleet-Paket ${chf(M.fleetPaket)} (${yr(iFleet)})`, `Launch nach Plan; ≥${pct(ga[1])} vom Jahrespotenzial (≈${f(g[1])} Geräte)`, `Fleet-Feldtest: Alarm < 15 Min., Ausfallquote ≤ ${pct(v("ausfallrate_mit_entkalkung"))} (Q)`, `Fleet-Kosten ≤ ${chf(M.featureKosten.fleet)} pro Gerät`],
    ["G3", `Predict-Paket ${chf(M.predictPaket)} (${yr(iWert)})`, `≥${pct(ga[2])} vom Jahrespotenzial (≈${f(g[2])} Geräte)`, "Hotelnutzen bestätigt (Interviews, Fleet-Daten)", `Predict-Kosten ≤ ${chf(M.featureKosten.predict)} pro Gerät`],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 2.8 }, [0.8, 2.6, 2.75, 3.2, 2.8], { fs: 13, boldFirstCol: true });
  head(s, "KPI-Cockpit für den Quartals-Review", 0.6, 4.6, 12);
  const k = [["Durchdringung", "Geräte, Hotels, Anteil Zielsegment"], ["Preis", "Nettopreis nach Rabatten, Price Waterfall"], ["Ökonomie", "DB pro Gerät und Projekt, Payback"], ["Vertrieb", "Win-Rate, Pipeline, Folgeaufträge, Take-Rate Features"]];
  k.forEach((x, i) => {
    const xx = 0.6 + i * 3.08;
    card(s, xx, 5.0, 2.94, 1.5);
    txt(s, [{ text: x[0], options: { bold: true, color: C.accent1, breakLine: true } }, { text: x[1] }], { x: xx + 0.15, y: 5.1, w: 2.65, h: 1.3, fontSize: 13 });
  });
}

// A2 INFORMATIONSGRUNDLAGEN
{
  const s = content("Anhang", "ANHANG A2 · LEITFRAGE 3: ANALYSE UND INFORMATIONSGRUNDLAGEN", "Kosten, Wettbewerb und Kunde: was wir wissen und was der Pilot liefern muss",
    "Methodik nach Seyfang (Value-Based Pricing): Floor Price aus Kosten, Positionierung aus Wettbewerb, Zielpreis aus Kundenwert, abgesichert durch Strategic Business Check.");
  table(s, [
    ["Bereich", "Vorhanden", "Lücke", "Beschaffung (bis)"],
    ["Kosten", `Herstellkosten ${chf(M.hk)} (intern); Vollkosten-Annahme ${chf(M.vollkosten)}`, "Ist-Vollkosten, Garantie- und Servicekosten", `Kalkulation mit Controlling (Q2 ${J[0]}, vor Review Einführung)`],
    ["Wettbewerb", `CH-Händlerpreise von ${M.peers.length} direkten Peers; Geberit-Preisleiter; Hotelreferenzen TOTO/Geberit`, "Projektpreise der Wettbewerber im Hotel", "Win/Loss-Erfassung im CRM; Interviews mit Installateuren"],
    ["Kunde (Hotelier)", "Feldtest Arlberg: 10 Geräte, 6 Monate (Betrieb); LN1-Gästedaten", "Zahlungsbereitschaft des Hoteliers für Gerät und Features", `8–10 Interviews Einkauf/Technik + Gabor-Granger im Pilot (Q1–Q3 ${J[0]})`],
    ["Markt", `Dusch-WC: CH ~10 %, DE ~1 % der Haushalte; Hotelbestand DACH ${f(M.zimmerDACH / 1e6, 2)} Mio. Zimmer (CoStar); Pipeline ${f(M.pipeline.projekte)} Projekte, ${f(M.pipeline.eroeffnungen)} Eröffnungen ${J[0]}`, "Verbreitung in Hotels; 4/5★-Anteil DE", "Hotelstars-Auswertung; Projektliste TOPHOTELPROJECTS (Zimmer, Phase)"],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 3.55 }, [1.7, 3.8, 3.1, 3.55], { fs: 13, boldFirstCol: true });
  card(s, 0.6, 5.35, 12.15, 1.15);
  txt(s, [
    { text: "Wichtigste Erkenntnis: ", options: { bold: true, color: C.accent1 } },
    { text: "Kosten und Wettbewerb sind gut genug bekannt, um Phase 1–3 zu bepreisen. Für Phase 4 fehlt die Zahlungsbereitschaft des Hoteliers – genau diese Daten sammelt der Pilot, bevor Gate G3 den wertorientierten Preis freigibt." },
  ], { x: 0.85, y: 5.45, w: 11.7, h: 0.95, fontSize: 13, valign: "middle" });
}

// A3 ANNAHMENREGISTER – direkt aus params.json
{
  const s = content("Anhang", "ANHANG A3 · ANNAHMENREGISTER", "Jede Zahl mit Herkunft und Prüfschritt",
    "Typ: Fakt = Quelle vorhanden · Interne Angabe = Geberit-intern oder eigene Vorgabe · Annahme = begründete Modellannahme, im Pilot zu validieren. Alle Werte stammen aus params.json (grafiken/v2).");
  const T = (k) => v(k) !== undefined && (M.P[k].typ === "Interne Angabe" ? "Intern" : M.P[k].typ);
  const prog = M.programmkosten, vol = M.volumen;
  const peersB = M.peers.map((p) => p.brutto);
  table(s, [
    ["Grösse", "Wert", "Typ", "Herleitung / Prüfung", "Folie"],
    ["Herstellkosten", `${chf(M.hk)} pro Gerät`, T("herstellkosten"), M.P.herstellkosten.herleitung, "6"],
    ["Weitere variable Kosten", `${chf(M.weitereVar)} pro Gerät`, "Intern", "Logistik, Garantie, Projektsupport; Vorgabe total max. CHF 300", "6, 10"],
    ["Programm- und Gemeinkosten", `${chf(M.gemeinkostenProGeraet)} pro Gerät`, "Annahme", M.P.gemeinkosten_pro_geraet.herleitung, "6"],
    ["Vergleichspreise Schweiz", `CHF ${f(v("anker_hotel_wc"))}–${f(Math.max(...peersB))} inkl. MwSt.`, "Fakt", `Händlerpreise (Momentaufnahme); ÷ ${(1 + v("mwst_ch")).toFixed(3)} auf netto umgerechnet`, "4, 6, 7"],
    ["Zielsegment-Bäder DACH", `~${k3(M.zielsegment)} pro Jahr`, "Quelle/ Annahme", `Renov. ${f(M.zimmerDACH / 1e6, 2)} Mio. × ${pct(v("anteil_zielsegment"), 0)} ÷ ${v("renovationszyklus")} J. = ${k3(M.renovationen)}; Neubau ${f(M.pipeline.eroeffnungen)} × ${pct(M.pipeline.anteil45, 0)} × ${f(M.zimmerProProjekt)} = ${k3(M.neubau)}`, "3, 10"],
    ["Bass-Diffusion", `p ${M.bass.p}, q ${M.bass.q}, s_max ${pct(M.bass.smax, 0)}, ε ${M.bass.eps}, δ ${M.bass.delta}`, "Annahme", `s_max = Hotelstars-Kriterium 147; q knapp über Literatur (0.38)`, "3, 10"],
    ["Wettbewerb", `p_W = ${M.bass.pW}, Spillover θ = ${M.bass.theta}`, "Annahme", "Konkurrenz teilt das Potenzial; θ = gegenseitiger Spillover", "10"],
    ["Programmkosten, Zins", `TCHF ${tchf(prog[0])} → ${tchf(prog[prog.length - 1])}; Barwert @ ${pct(v("kalkulationszins_bc"), 0)}`, "Intern/ Annahme", `Zusatzkosten: ${v("b2b_pm_anzahl")} PM × ${pct(v("b2b_pm_zeitanteil"), 0)} × ${tchf(v("b2b_pm_kosten_fte"))}k + Referenz, Schulung, Fleet`, "10, 11"],
    ["Features", `Take ${pct(v("takerate_fleet"), 0)}/${pct(v("takerate_predict"), 0)}; Kosten ${M.featureKosten.fleet}/${M.featureKosten.predict}`, "Annahme", `Preis = ${pct(M.wertanteil, 0)} des Hotelnutzens (${M.preisFleet}/${M.preisPredict}); Fleet ${yr(iFleet)}, Predict ${yr(iWert)}`, "7, 8, 10"],
    ["Hotelnutzen", `Ausfall ${pct(v("ausfallrate_mit_entkalkung"))}/J. (Q, mit Entkalkung) bzw. ${pct(v("ausfallrate_ohne_entkalkung"), 0)}`, "Fakt/ Intern", `${pct(v("entkalkung_vergessen_anteil"), 0)} vergessen; Entkalkung ${chf(v("entkalkung_kosten"))}; Defekt ${chf(M.kostenDefekt)}`, "7"],
    ["Kanal, Kannibalisierung", `${pct(M.kanal, 0)} Nettoanteil; ${chf(M.kannibalisierungJeGeraet)}/Gerät`, "Annahme", "Features direkt; Kannib. = 20 % × CHF 120 Keramik-DB", "6, 10"],
    ["Value Message", `${chf(M.mehrinvestition)} ÷ ${f(M.naechte)} Nächte`, "Annahme", `Alba ${f(p1)} + Elektro ~${v("kosten_elektroanschluss")} − Geberit iCon ${f(M.anker.hotelWC)}; ${v("nutzungsdauer_jahre")} J. × 365 × ${pct(v("auslastung"), 0)}`, "5"],
    ["Ländermix DE / AT / CH", `€ ${f(M.preisDE)} / € ${f(M.preisAT)} / CHF ${f(M.p1)}`, "Annahme", `Gewicht ${pct(M.laenderAnteil.de, 0)} / ${pct(M.laenderAnteil.at, 0)} / ${pct(M.laenderAnteil.ch, 0)} (Zimmer); DE/AT lokal → Ø ${pct(M.preisfaktorDACH, 0)} des CH-Preises`, "10, A3"],
    ["Preisszenarien", `Skim ${f(M.szenario("skimming").preise[0])} → ${f(M.szenario("skimming").preise[L])}; konstant ${f(M.szenario("konstant").preise[0])}`, "Annahme", "Features nur bei Penetration; gleiche Programmkosten", "10"],
  ], { x: 0.6, y: 1.4, w: 12.15, h: 5.05 }, [2.45, 2.75, 1.0, 5.3, 0.65], { fs: 10, boldFirstCol: true });
}

// A4 WAS MUSS STIMMEN? (Sensitivität)
{
  const sens = M.sensitivitaet(M.P, 0.2), basis = M.plan.barwert;
  const s = content("Anhang", "ANHANG A4 · SENSITIVITÄT: WAS MUSS STIMMEN?", `Der grösste Hebel ist die heutige Zahlungsbereitschaft der Hotels – genau die misst der Pilot`,
    `Barwert Penetration (Basis ${mio(basis)}) bei −20 % / +20 % je Annahme, alle übrigen Werte unverändert. Sortiert nach Wirkung. Fakten (Zimmerbestand, Peers, Preise, Wechselkurs) sind belegt und nicht variiert.`);
  const KURZ = { bass_referenzpreis: "Zahlungsbereitschaft heute", kanal_nettoanteil: "Kanalanteil", herstellkosten: "Herstellkosten", bass_smax: "Obergrenze s_max", renovationszyklus: "Renovationszyklus", bass_q: "Referenzeffekt q", anteil_zielsegment: "4/5★-Anteil Bestand", entkalkung_vergessen_anteil: "Vergessene Entkalkung" };
  const wtxt = (x) => (typeof x.wert === "number" && x.wert < 1 ? pct(x.wert, 0) : f(x.wert));
  const labels = sens.map((x) => `${KURZ[x.key] || x.key} (${wtxt(x)})`);
  s.addChart(pres.charts.BAR, [
    { name: "Annahme −20 %", labels, values: sens.map((x) => Math.round((x.minus - basis) / 1000)) },
    { name: "Annahme +20 %", labels, values: sens.map((x) => Math.round((x.plus - basis) / 1000)) },
  ], chartOpts({
    x: 0.5, y: 1.55, w: 7.6, h: 5.0, barDir: "bar", barGrouping: "clustered", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10, catAxisLabelPos: "low",
    chartColors: [HEX.red, HEX.teal], showValue: true, dataLabelPosition: "outEnd", dataLabelFontSize: 9, dataLabelFormatCode: "#,##0",
    showLegend: true, legendPos: "b", legendFontSize: 10, showTitle: true, title: "Veränderung Barwert, TCHF", titleFontSize: 11, valAxisLabelFontSize: 9, barGapWidthPct: 40,
  }));
  head(s, "Was das für den Pilot heisst", 8.4, 1.6, 4.4);
  const top = sens[0], neg = sens.filter((x) => Math.min(x.minus, x.plus) < 0);
  bullets(s, [
    { b: "Zahlungsbereitschaft:", t: `heute angenommen ${chf(M.bass.ref)} – Gabor-Granger mit 8–10 Hoteliers im Pilot.` },
    { b: "Kanal und Kosten:", t: "Kanalanteil und Herstellkosten mit Vertrieb und Controlling vor Gate-Review bestätigen." },
    { b: "Markt:", t: "Obergrenze, Renovationszyklus und 4/5★-Anteil über die Projektliste (Pipeline) prüfen." },
    { b: "Robustheit:", t: basis > 0 ? "Der Basisfall und die geprüften ±20%-Varianten bleiben positiv." : `Keine einzelne +20%-Sensitivität dreht den Barwert ins Positive (Bestwert ${chf(Math.round(Math.max(...sens.map((x) => x.plus))))}). Mehrere Annahmen müssen validiert werden.` },
  ], { x: 8.4, y: 2.0, w: 4.4, h: 4.5, fontSize: 12 });
}

// A5 NAVIGATOR
{
  const s = content("Anhang", "ANHANG A5 · LEITFRAGEN-NAVIGATOR UND QUELLEN", "Wo jede Leitfrage des Auftrags beantwortet wird",
    "Quellen: Aufgabenstellung CAS Pricing LN2 (Heim); Zatta, Vom Value Pricing zum Value Selling (14.11.2026); Seyfang, Value-Based Pricing (14.11.2026); Geberit Geschäftsbericht 2025; Projekt-Marktanalyse AquaClean Alba; LN1-Daten; Hotelstars Union 2025.");
  table(s, [
    ["Leitfrage", "Folien", "Kernaussage"],
    ["1 · Angebot und Geschäftsmodell", "4", "B2B-Objektgeschäft; Zielkunde Hotelier mit Flotte; Hauptgegner Standard-WC"],
    ["2 · Positionierung und Value Message", "5", `Mehr Leistung für wenig Aufpreis; ${M.rappenGerundet} Rappen pro belegter Nacht`],
    ["3 · Analyse und Informationen", "A2, A3, A4", "Kosten und Wettbewerb ausreichend; Hotelier-WTP kommt aus dem Pilot"],
    ["4 · Preisfestsetzung", "6, 7", "Ein Preismodell pro Phase: Basis, Cost-Plus, Mitbewerber, wertorientiert"],
    ["5 · Behavioral Pricing", "8", "Ankerwechsel, Referenzpreis, Framing und Good/Better/Best"],
    ["6 · Preisdifferenzierung und Online", "8", "Projektpreis ab 5 Geräten; Features separat bepreist, Einzelkauf mit Aufschlag"],
    ["7 · Umsetzung", "9, A1", "Preishoheit, Konditionen, Vertriebsanreize, Controlling"],
    ["8 · Internationale Preispolitik", "A3", "Länderpreise lokal hergeleitet; CHF dient als Schweizer Referenz"],
    ["9 · Preisveränderungen", "3, 6, 10, A1", `Einführungsangebot ${M.einfuehrungJahre} J., dann Cost-Plus; Features über Gates`],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 4.8 }, [3.6, 1.3, 7.25], { fs: 13, boldFirstCol: true });
}

// ---------- Prüfungen ausgeben und schreiben ----------
const warn = M.checks.filter((c) => !c.ok);
if (warn.length) {
  console.warn("ACHTUNG – Konsistenzprüfungen nicht erfüllt:");
  warn.forEach((c) => console.warn("  WARN  " + c.msg));
}
// Datei schreiben (ohne Ordner-Einträge im ZIP, damit OneDrive/SharePoint die Datei sauber öffnen)
const fs = require("fs");
const JSZip = require(require.resolve("jszip", { paths: [__dirname, path.dirname(require.resolve("pptxgenjs"))] })); // jszip kommt mit pptxgenjs
pres.write({ outputType: "nodebuffer" }).then(async (buf) => {
  const src = await JSZip.loadAsync(buf);
  const dst = new JSZip();
  for (const [name, entry] of Object.entries(src.files)) {
    if (!entry.dir) dst.file(name, await entry.async("nodebuffer"), { createFolders: false });
  }
  fs.writeFileSync(OUT, await dst.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("Deck geschrieben:", OUT);
  try {
    const brandingOutput = execFileSync(
      process.env.PYTHON || "python3",
      [path.join(__dirname, "apply_geberit_design.py"), OUT, OUT_GEBERIT],
      { encoding: "utf8" },
    );
    process.stdout.write(brandingOutput);
  } catch (err) {
    console.error("Geberit-Design-Export fehlgeschlagen.");
    if (err.stderr) process.stderr.write(err.stderr);
    throw err;
  }
});

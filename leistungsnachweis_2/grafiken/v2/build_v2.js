// build_v2.js – baut das LN2-Slidedoc v2 und die Geberit-Design-Version aus params.json.
// Aufruf: node build_v2.js [Ausgabepfad]   (Standard: zwei Ordner höher, neben der v1)
const path = require("path");
const fs = require("fs");
const { execFileSync } = require("child_process");
const M = require("./model.js");
const ALBA_IMAGE = path.resolve(__dirname, "..", "..", "2024-geberit-aquaclean-alba-hotel-760-760.png");
const OUT = process.argv[2] || path.join(__dirname, "..", "..", "LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2.pptx");
const OUT_GEBERIT = path.join(path.dirname(OUT), `${path.basename(OUT, path.extname(OUT))}_Geberit_Design.pptx`);
const OUT_GEBERIT_PDF = path.join(path.dirname(OUT), `${path.basename(OUT, path.extname(OUT))}_Geberit_Design.pdf`);
const v = M.v, J = M.jahre;
// ---------- Formatierung (Schweizer Schreibweise) ----------
const f = (x, d = 0) => { const s = Math.abs(x).toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, "'"); return (Math.round(Math.abs(x) * 10 ** d) === 0 ? "" : x < 0 ? "−" : "") + s; };
const k3 = (x) => f(Math.round(x / 1000) * 1000);
const eur = (x) => "€ " + f(x);
const pct = (x, d = 1) => { let s = (x * 100).toFixed(d); if (s.endsWith(".0")) s = s.slice(0, -2); return s + " %"; };
const consumerMnspDisclosure = "interne, vertrauliche Schätzung, nicht bestätigt";
const allInCostDisclosure = "interne, vertrauliche Schätzung, nicht bestätigt";
const tEuro = (x) => f(x / 1000);
const mio = (x) => (x / 1e6).toFixed(1) + " Mio.";
const L = J.length - 1;
const nx = (i) => (i >= 0 ? i : L + 1);                       // Gate nicht erreicht → nach dem Horizont
const iG1 = nx(M.phasen.g1), iFleet = nx(M.phasen.g3), iWert = nx(M.phasen.g4);
const yr = (i) => (i <= L ? String(J[i]) : "nach " + J[L]);
const span = (a, b) => (a > L ? "nach " + J[L] : b <= a ? String(J[a]) : `${J[a]}–${String(J[Math.min(b, L)]).slice(2)}`);
const cp = M.preisCostPlus, p1 = M.p1, pG1 = M.pG1;
const gewinnzuschlagVollkosten = (cp - M.vollkosten) / M.vollkosten;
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
const pdfSlides = [];
const addSlide = pres.addSlide.bind(pres);
pres.addSlide = (options = {}) => {
  const slide = addSlide(options);
  const pdfSlide = { masterName: options.masterName || "CONTENT", operations: [] };
  pdfSlides.push(pdfSlide);
  for (const method of ["addText", "addShape", "addTable", "addChart", "addImage"]) {
    const original = slide[method].bind(slide);
    slide[method] = (...args) => {
      pdfSlide.operations.push(JSON.parse(JSON.stringify({ method, args })));
      return original(...args);
    };
  }
  return slide;
};
const C = { text1: HEX.text, text2: HEX.navy, background1: HEX.white, background2: HEX.tint, accent1: HEX.teal, accent2: HEX.gold, accent3: HEX.lteal, accent4: HEX.gray, accent5: HEX.red, accent6: HEX.mute };

// ---------- Layouts ----------
pres.defineSlideMaster({
  title: "DARK",
  background: { color: HEX.navy },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: 0.8, y: 0.7, w: 11, h: 0.4, fontSize: 12, bold: true, color: C.accent3 }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.2, w: 11.7, h: 0.8, fontSize: 36, bold: true, color: C.background1, valign: "top", align: "left" }, text: "" } },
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
  s.addImage({ path: ALBA_IMAGE, x: 7.05, y: 1.15, w: 5.55, h: 5.55 });
  txt(s, "Dusch-WC im Hotel:\nWarum noch kein Standard?", {
    x: 0.8, y: 1.55, w: 6.0, h: 1.8, fontSize: 36, bold: true,
    color: C.background1, margin: 0,
  });
  txt(s, "Geberit AquaClean Alba · Hotel B2B · DACH-Region", {
    x: 0.82, y: 3.65, w: 6.0, h: 0.45, fontSize: 19,
    color: C.accent3, margin: 0,
  });
  card(s, 0.82, 4.35, 2.95, 1.25, "1E3A52");
  txt(s, eur(M.p1), {
    x: 1.02, y: 4.46, w: 2.55, h: 0.57, fontSize: 32, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  txt(s, "HOTEL-MNSP\nNETTO PRO GERÄT", {
    x: 1.02, y: 5.05, w: 2.55, h: 0.4, fontSize: 10, bold: true,
    color: C.background1, align: "center", margin: 0,
  });
  txt(s, "Kann der richtige Einstiegspreis aus einer Nische einen Hotelstandard machen?", {
    x: 0.82, y: 5.82, w: 5.9, h: 0.65, fontSize: 16,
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
  txt(s, "Empfehlung an die Geschäftsleitung", {
    x: 1.1, y: 3.76, w: 11.1, h: 0.26, fontSize: 15, bold: true, color: C.background1, margin: 0,
  });
  bullets(s, [
    `DACH-Vertrieb ab ${J[0]} zum Hotel-MNSP ${eur(p1)}. Ab 2029 gilt der kostenbasierte MNSP von ${eur(cp)}.`,
    `10 Referenzhotels mit Pilotressourcen von ${eur(M.pilotBudget)}, davon ${eur(M.pilotCashKosten)} Cash.`,
    "Feature-Aufpreise folgen erst nach Nutzennachweis. Die Szenarien zeigen kumulierte Modellbeiträge, keinen vollständigen EBIT.",
  ], { x: 1.1, y: 4.04, w: 11.1, h: 0.98, fontSize: 13.5, color: C.background1, paraSpaceAfter: 2 });
  const steps = [["PHASE 1", "Basis-MNSP", eur(p1)], ["PHASE 2", "Cost-Plus-MNSP", eur(cp)], ["PHASE 3", "Mitbewerber-Pricing", eur(M.fleetPaket)], ["PHASE 4", "Predict-MNSP", eur(M.predictPaket)]];
  steps.forEach((st, i) => {
    const x = 0.8 + i * 2.95;
    txt(s, [{ text: st[0] + " · " + st[1], options: { fontSize: 11, bold: true, color: C.accent3, breakLine: true } }, { text: st[2], options: { fontSize: 20, bold: true, color: C.background1 } }], { x, y: 5.4, w: 2.4, h: 0.8 });
    if (i < 3) txt(s, "→", { x: x + 2.45, y: 5.62, w: 0.4, h: 0.4, fontSize: 20, color: C.accent2, bold: true });
  });
  txt(s, "Dominic Hüppi  |  Einzelarbeit · Abgabe 04.12.2026 · Pitch 10 Min + Q&A 10 Min  |  Geberit-MNSP in EUR, exkl. MwSt.; keine Endkundenpreise", { x: 0.8, y: 6.75, w: 11.7, h: 0.35, fontSize: 11, color: HEX.mute });
}

// 3 BIG PICTURE
pres.addSection({ title: "Big Picture" });
{
  const yearLabel = (a, b) => a > L ? `nach ${J[L]}` : b <= a ? String(J[a]) : `${J[a]} bis ${J[Math.min(b, L)]}`;
  const s = content("Big Picture", "BIG PICTURE · PENETRATIONSSTRATEGIE", "Vom Preis eines normalen WCs zum belegten Hotelnutzen",
    `DACH-Modell: Geberit setzt den MNSP in EUR. Lokale Vertriebsgesellschaften verhandeln Konditionen mit Grosshandel und Installateuren eigenständig; sie variieren je Land und sind nicht modelliert. All-in-Kosten* und Consumer-MNSP* sind interne, vertrauliche, nicht bestätigte Schätzungen (A1/A3).`);
  txt(s, "Wir machen den Einstieg mit einem zeitlich begrenzten Hotelpreis leichter. Danach setzen wir den Preis auf Basis der gesamten Kosten fest. Höhere Preise für Zusatzfunktionen folgen erst, wenn der Nutzen im Hotel belegt ist.", {
    x: 0.6, y: 1.55, w: 12.1, h: 0.7, fontSize: 16, color: C.text1, margin: 0,
  });
  const phases = [
    { year: yearLabel(0, iG1 - 1), name: "Einführungspreis", price: eur(p1), why: "30 % unter dem Consumerpreis", fill: C.accent2, color: C.background1 },
    { year: yearLabel(iG1, iFleet - 1), name: "Kostenbasierter Preis", price: eur(cp), why: `${pct(gewinnzuschlagVollkosten, 1)} Gewinnzuschlag auf Vollkosten bei ${eur(M.vollkosten)}* Kostenschätzung`, fill: C.accent3, color: C.text2 },
    { year: yearLabel(iFleet, iWert - 1), name: "Mitbewerber-Pricing", price: eur(M.fleetPaket), why: "Fleet-Paket am Peer-MNSP ausgerichtet", fill: C.accent1, color: C.background1 },
    { year: `ab ${yr(iWert)}`, name: "Preis für Predict", price: eur(M.predictPaket), why: "Erst nach bestätigtem Hotelnutzen", fill: C.text2, color: C.background1 },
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
    ["G1 · 2029", "€ 450 gilt planmässig; G1 steuert die DACH-Ausweitung."],
    [`G2 · ${yr(iFleet)}`, "Fleet wird bepreist, sobald der Feldtest den betrieblichen Nutzen bestätigt."],
    [`G3 · ${yr(iWert)}`, "Predict folgt bei belegtem Hotelnutzen und bestätigter Zahlungsbereitschaft."],
  ];
  gates.forEach((g, i) => {
    const x = 0.6 + i * 4.08;
    card(s, x, 4.65, 3.84, 0.95, "E9F0FB");
    txt(s, [
      { text: g[0] + "  ", options: { bold: true, color: C.accent1 } },
      { text: g[1] },
    ], { x: x + 0.16, y: 4.78, w: 3.52, h: 0.68, fontSize: 11, color: C.text2, valign: "middle", margin: 0 });
  });
  txt(s, "Wir verlangen keinen Aufpreis für Zusatzfunktionen, bevor der Nutzen belegt ist. Der Einführungspreis gilt nur für die vereinbarte Dauer.", {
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
  const peerTxt = M.peers.map((p) => `${p.kurz} ≈${eur(p.mnspEstimateEur)} MNSP`).join(", ");
  const cols = [
    ["Das Angebot", [
      "Komplettanlage mit Warmwasser-Dusche, Entkalkung und App; Anschlüsse für Gäste verdeckt",
      `Seit 2024 Geberits günstigstes Dusch-WC (Consumer-MNSP ${eur(M.liste)}, ${consumerMnspDisclosure})`,
      "Passt auf Geberit-Unterputztechnik ab 2013 – Renovation ohne Wandeingriff",
    ]],
    ["Zielkunde und Vertrieb", [
      { b: "Preishoheit:", t: "DACH: Geberit setzt den MNSP. Vertriebsgesellschaften verhandeln eigenständig; Konditionen variieren je Land und werden nicht modelliert." },
      { b: "Zielsegment:", t: `4-Sterne-Ketten bei Renovation oder Neubau in DACH; Pipeline: ${f(M.pipeline.projekte)} Projekte, ${pct(M.pipeline.anteil45, 0)} davon 4/5★.` },
      { b: `Pilot ${J[0]}:`, t: `${v("pilot_hotels")} Hotels; Zahlungsbereitschaft und Betriebsnutzen validieren.` },
    ]],
    ["Wettbewerb", [
      { b: "Indirekt:", t: `Geberit iCon WC als Anker: geschätzter MNSP ca. ${eur(M.anker.hotelWCMnsp)}.` },
      { b: "Direkt:", t: `${peerTxt}; aus Online-Beobachtungen mit Faktor ${f(v("onlinepreis_mnsp_faktor"), 0)} abgeleitet.` },
      { b: "Intern:", t: "AquaClean Mera bleibt der Premiumanker im eigenen Portfolio." },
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
  const s = content(
    "Angebot & Wert",
    "LEITFRAGE 2 · WARUM EIN EIGENES HOTEL-PRICING?",
    "Das Consumer-Pricing gilt nicht automatisch für Hotels",
    "Alle Geberit-Preise sind MNSP in EUR, exkl. MwSt.",
  );
  txt(s, "Ja, aber nur für den Consumer-Bereich. Hotelbetreiber entscheiden über viele Zimmer und haben andere Bedürfnisse. Dafür braucht es ein eigenes B2B-Pricing.", {
    x: 0.8, y: 1.55, w: 11.8, h: 0.55, fontSize: 16, color: C.text1, margin: 0,
  });

  const buyerCards = [
    {
      x: 0.8,
      label: "BESTEHENDE PREISSTRATEGIE",
      title: "Consumer",
      price: eur(M.liste),
      priceLabel: "Consumer-MNSP-Schätzung\nINTERN · VERTRAULICH · NICHT BESTÄTIGT",
      points: [
        { b: "Kaufkontext:", t: "Einzelkauf durch private Endkunden." },
        { b: "Bedarf:", t: "Persönlicher Komfort und Hygiene im eigenen Zuhause." },
      ],
    },
    {
      x: 6.78,
      label: "ZUSÄTZLICHE PREISSTRATEGIE",
      title: "Hotel B2B",
      statement: "Mehr Hygiene & Komfort\nfür Hotelgäste",
      points: [
        { b: "Kaufkontext:", t: "Ausstattung vieler Zimmer, Projekte und Renovationen." },
        { b: "Bedarf:", t: "Gästeerlebnis, Hotelklassifizierung und betriebliche Anforderungen." },
      ],
    },
  ];
  buyerCards.forEach((c, i) => {
    card(s, c.x, 2.28, 5.75, 3.26, C.background2);
    txt(s, c.label, { x: c.x + 0.24, y: 2.52, w: 5.2, h: 0.25, fontSize: 11, bold: true, color: i ? C.accent1 : C.accent4, margin: 0 });
    head(s, c.title, c.x + 0.24, 2.87, 2.5);
    if (c.price) {
      txt(s, c.price, { x: c.x + 0.24, y: 3.25, w: 1.8, h: 0.63, fontSize: 31, bold: true, color: C.text2, margin: 0 });
      txt(s, c.priceLabel, { x: c.x + 2.0, y: 3.28, w: 3.45, h: 0.58, fontSize: 10.5, bold: true, color: C.text1, margin: 0 });
    } else {
      txt(s, c.statement, { x: c.x + 0.24, y: 3.22, w: 5.25, h: 0.72, fontSize: 21, bold: true, color: C.accent1, margin: 0 });
    }
    s.addShape(pres.shapes.LINE, { x: c.x + 0.24, y: 4.02, w: 5.25, h: 0, line: { color: C.grid, width: 1 } });
    bullets(s, c.points, { x: c.x + 0.24, y: 4.22, w: 5.15, h: 1.08, fontSize: 13, paraSpaceAfter: 8 });
  });

  card(s, 0.8, 5.82, 11.73, 0.66, C.text2);
  txt(s, "Value Message: „Ein spürbares Hygiene- und Komfortplus für Gäste – als planbares Upgrade fürs Hotelportfolio.“", {
    x: 1.08, y: 5.97, w: 11.2, h: 0.32, fontSize: 15, bold: true, color: C.background1, margin: 0,
  });
}

// 6 PHASE 1 + 2
pres.addSection({ title: "Preisfestsetzung" });
function phaseHead(s, x, label, fill, fc) {
  s.addText(label, { isTextBox: true, shape: pres.shapes.ROUNDED_RECTANGLE, rectRadius: 0.06, x, y: 1.55, w: 5.95, h: 0.38, fill: { color: fill }, color: fc, fontSize: 13, bold: true, valign: "middle", margin: [0, 8, 0, 8], objectName: id("ph") });
}
{
  const s = content("Preisfestsetzung", "LEITFRAGE 4 · PREISFESTSETZUNG · PHASEN 1 UND 2", `Hotel-MNSP ${eur(p1)} zum Einstieg, Cost-Plus auf ${eur(cp)}`,
    `Geberit-MNSP in EUR, exkl. MwSt. Consumer-MNSP ${eur(M.liste)}*: ${consumerMnspDisclosure}. Online-Preisanker aus beobachteten Preisen ÷ ${f(v("onlinepreis_mnsp_faktor"), 0)}.`);
  phaseHead(s, 0.6, `PHASE 1 · BASIS-PRICING · ${span(0, iG1 - 1)}`, C.accent2, C.background1);
  const labels = ["Geberit iCon WC\nMNSP-Schätzung", "Hotel-Alba\nEinführungs-MNSP", "Consumer-Alba\nMNSP-Schätzung*", `${M.peerMnspMin.kurz}\nMNSP-Schätzung`];
  s.addChart(pres.charts.BAR, [
    { name: "Vergleichs-MNSP", labels, values: [M.anker.hotelWCMnsp, 0, M.liste, M.peerMnspMin.mnspEstimateEur].map(Math.round) },
    { name: "Hotel-Alba", labels, values: [0, p1, 0, 0].map(Math.round) },
  ], chartOpts({
    x: 0.5, y: 2.0, w: 6.1, h: 2.35, barDir: "bar", barGrouping: "stacked", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10,
    chartColors: [HEX.gray, HEX.gold], showValue: true, dataLabelPosition: "inEnd", dataLabelFormatCode: "#,##0;;", dataLabelColor: HEX.white, dataLabelFontSize: 10,
    showLegend: false, showTitle: true, title: "Geschätzter MNSP in EUR je Gerät", titleFontSize: 11, valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
  }));
  const axisStartX = 2.37, axisEndX = 6.25;
  const axisMax = Math.max(M.anker.hotelWCMnsp, M.liste, M.peerMnspMin.mnspEstimateEur);
  const priceX = (value) => axisStartX + (value / axisMax) * (axisEndX - axisStartX);
  const discountStartX = priceX(p1), discountEndX = priceX(M.liste), discountY = 2.88;
  const arrowHeadLength = 0.11, arrowHeadHalfHeight = 0.07;
  const discountLine = { color: HEX.red, width: 1.8 };
  s.addShape(pres.shapes.LINE, {
    x: discountStartX, y: discountY, w: discountEndX - discountStartX, h: 0,
    line: discountLine, objectName: "discountArrowLine",
  });
  s.addShape(pres.shapes.LINE, {
    x: discountStartX, y: discountY - arrowHeadHalfHeight, w: arrowHeadLength, h: arrowHeadHalfHeight, flipV: true,
    line: discountLine, objectName: "discountArrowHeadUpper",
  });
  s.addShape(pres.shapes.LINE, {
    x: discountStartX, y: discountY, w: arrowHeadLength, h: arrowHeadHalfHeight,
    line: discountLine, objectName: "discountArrowHeadLower",
  });
  txt(s, `${pct(M.einfuehrungRabatt, 0)} Rabatt`, {
    x: discountStartX, y: discountY - 0.24, w: discountEndX - discountStartX, h: 0.18,
    fontSize: 9, bold: true, color: HEX.red, align: "center", margin: 0,
  });
  bullets(s, [
    { b: "iCon-Anker:", t: `Onlinepreis ÷ ${f(v("onlinepreis_mnsp_faktor"), 0)} ≈ ${eur(M.anker.hotelWCMnsp)} MNSP; Alba-Einstieg liegt ${eur(p1 - M.anker.hotelWCMnsp)} darüber.` },
    { b: "Marge:", t: `${eur(M.dbGeraet(p1))} je Gerät bzw. ${pct(M.dbGeraet(p1) / p1, 1)} beim Einführungs-MNSP.` },
  ], { x: 0.6, y: 4.58, w: 5.95, h: 1.84, fontSize: 12 });

  phaseHead(s, 6.8, `PHASE 2 · COST-PLUS · ${span(iG1, iFleet - 1)}`, C.accent3, C.text2);
  txt(s, `All-in-Kosten ${eur(M.vollkosten)}* grob aufgeteilt nach Material, Fertigung, Verwaltung und Vertrieb`, {
    x: 6.82, y: 2.02, w: 5.95, h: 0.32, fontSize: 11, bold: true, color: C.text2, margin: 0,
  });
  const material = M.vollkosten * 0.7;
  const manufacturing = M.vollkosten * 0.2;
  const adminAndSales = M.vollkosten * 0.1;
  const scale = 1.8 / cp, baseY = 4.48, startX = 7.1, barW = 0.78, gap = 0.3;
  const waterfall = [
    { label: "Material\nca. 70 %", value: `ca. ${eur(material)}`, from: 0, to: material, fill: HEX.gray },
    { label: "Fertigung\nca. 20 %", value: `+ ca. ${eur(manufacturing)}`, from: material, to: material + manufacturing, fill: HEX.mute },
    { label: "Verwaltung\n& Vertrieb\nca. 10 %", value: `+ ca. ${eur(adminAndSales)}`, from: material + manufacturing, to: M.vollkosten, fill: C.accent3 },
    { label: "Gewinnzuschlag\nauf Vollkosten", value: "+" + eur(cp - M.vollkosten), from: M.vollkosten, to: cp, fill: C.accent2 },
    { label: "Cost-Plus\nMNSP", value: eur(cp), from: 0, to: cp, total: true, fill: C.accent1 },
  ];
  waterfall.forEach((bar, i) => {
    const x = startX + i * (barW + gap);
    const y = baseY - bar.to * scale;
    const h = Math.max(0.06, (bar.to - bar.from) * scale);
    s.addShape(pres.shapes.RECTANGLE, { x, y, w: barW, h, fill: { color: bar.fill }, line: { type: "none" }, objectName: id("waterfall") });
    txt(s, bar.value, { x: x - 0.12, y: Math.max(2.42, y - 0.23), w: barW + 0.24, h: 0.2, fontSize: 9, bold: true, color: C.text1, align: "center", margin: 0 });
    txt(s, bar.label, { x: x - 0.14, y: baseY + 0.08, w: barW + 0.28, h: 0.42, fontSize: 8.5, color: C.text1, align: "center", margin: 0 });
    if (i < waterfall.length - 1) {
      const end = bar.total ? bar.to : bar.to;
      s.addShape(pres.shapes.LINE, { x: x + barW, y: baseY - end * scale, w: gap, h: 0, line: { color: HEX.gray, width: 0.75 }, objectName: id("connector") });
    }
  });
  txt(s, `Hotel-Cost-Plus-MNSP ${eur(cp)}: ${eur(M.vollkosten)}* All-in-Kostenschätzung + ${eur(cp - M.vollkosten)} Gewinnzuschlag auf Vollkosten (${pct(gewinnzuschlagVollkosten, 1)}). Consumer-MNSP ${eur(M.liste)}* bleibt fix.`, {
    x: 6.82, y: 5.12, w: 5.95, h: 0.68, fontSize: 11, bold: true, color: C.text2, margin: 0,
  });
  txt(s, `* All-in-Kosten ${eur(M.vollkosten)}: ${allInCostDisclosure}; die 70/20/10-Aufteilung ist eine grobe Modellannahme.`, {
    x: 6.82, y: 6.02, w: 5.95, h: 0.38, fontSize: 9, color: C.accent4, margin: 0,
  });
}

// 7 PHASE 3 + 4
{
  const s = content("Preisfestsetzung", "LEITFRAGE 4 · PREISFESTSETZUNG · PHASEN 3 UND 4", `Fleet und Predict: Der Feature-Aufpreis folgt dem modellierten Hotelnutzen`,
    `Geberit- und Peer-MNSP in EUR. Peer-MNSP sind Schätzungen aus beobachteten Onlinepreisen ÷ ${f(v("onlinepreis_mnsp_faktor"), 0)}; keine veröffentlichten Wettbewerber-MNSP. Feature-Nutzen bleibt ein Modellwert.`);
  phaseHead(s, 0.6, `PHASE 3 · MITBEWERBER-PRICING · ${span(iFleet, iWert - 1)}`, C.accent1, C.background1);
  const labels = ["Alba Grundgerät", "Alba Fleet-Paket"].concat(M.peers.map((p) => p.kurz));
  s.addChart(pres.charts.BAR, [
    { name: "Peer-MNSP-Schätzung", labels, values: [0, 0].concat(M.peers.map((p) => Math.round(p.mnspEstimateEur))) },
    { name: "Alba", labels, values: [cp, M.fleetPaket].concat(M.peers.map(() => 0)) },
  ], chartOpts({
    x: 0.5, y: 2.0, w: 6.1, h: 2.7, barDir: "bar", barGrouping: "stacked", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10,
    chartColors: [HEX.mute, HEX.teal], showValue: true, dataLabelPosition: "inEnd", dataLabelFormatCode: "#,##0;;", dataLabelColor: HEX.white, dataLabelFontSize: 10,
    showLegend: false, showTitle: true, title: "EUR je Gerät · Geberit- vs. geschätzter Peer-MNSP", titleFontSize: 10, valAxisHidden: true, valGridLine: { style: "none" }, barGapWidthPct: 40,
  }));
  bullets(s, [
    { b: "Fleet:", t: "Jederzeitiger Überblick über den Zustand der Geräteflotte; Meldungen bei Ausfall oder Wartungsbedarf." },
    { b: "Predict:", t: "Prädiktive Ausfallanalyse – handeln, bevor ein Ausfall eintritt." },
  ], { x: 0.6, y: 4.8, w: 5.95, h: 1.7, fontSize: 12 });

  phaseHead(s, 6.8, `PHASE 4 · WERTORIENTIERT · AB ${yr(iWert)}`, C.text2, C.background1);
  table(s, [
    ["EUR MNSP, einmalig", "Fleet", "Predict"],
    ["Hotelnutzen (Barwert)", eur(Math.round(M.nutzen.fleet)), eur(Math.round(M.nutzen.predict))],
    [`Wertanteil (${pct(M.wertanteil, 0)})`, eur(Math.round(M.nutzen.fleet * M.wertanteil)), eur(Math.round(M.nutzen.predict * M.wertanteil))],
    ["Feature-MNSP-Aufpreis", eur(M.preisFleet), eur(M.preisPredict)],
    ["Kostenuntergrenze", eur(Math.round(M.mindest.fleet)), eur(Math.round(M.mindest.predict))],
  ], { x: 6.8, y: 2.0, w: 5.95, h: 2.75 }, [2.75, 1.6, 1.6], { fs: 11, align: "center", boldFirstCol: true });
  card(s, 6.8, 4.95, 5.95, 1.55, "E9F0FB");
  txt(s, [
    { text: `MNSP-Treppe: ${eur(cp)} Basis + ${eur(M.preisFleet)} Fleet = ${eur(M.fleetPaket)}; danach +${eur(M.preisPredict)} Predict = ${eur(M.predictPaket)}.`, options: { bold: true, color: C.text2, breakLine: true } },
    { text: `Erwartete Einsparungen über ${v("nutzen_jahre")} Jahre, mit ${pct(v("kalkulationszins"), 0)} Kalkulationszins auf heute bezogen. Kostenvermeidung bei Entkalkung, Service und Ausfällen; Annahmen in A3, Zahlungsbereitschaft im Hotelpilot validieren.`, options: { color: C.text2 } },
  ], { x: 7.02, y: 5.08, w: 5.5, h: 1.27, fontSize: 11, margin: 0 });
}

// 8 DIFFERENZIERUNG & BEHAVIORAL
pres.addSection({ title: "Markt & Umsetzung" });
{
  const s = content("Markt & Umsetzung", "LEITFRAGEN 5 UND 6 · PREISDIFFERENZIERUNG UND BEHAVIORAL PRICING", `Ab ${v("staffel_fleet_ab")} Geräten wird aus dem Einzelprodukt ein Hotelprojekt`,
    `Alle Geberit-Preise sind MNSP in EUR. * Consumer-MNSP: ${consumerMnspDisclosure}. Handelspartnerpreise liegen ausserhalb des Modells.`);
  const fa = v("staffel_fleet_ab");
  table(s, [
    ["EUR MNSP pro Gerät", `1–${fa - 1} Geräte`, `ab ${fa} Geräte`],
    ["Alba-Grundgerät", f(M.liste) + " (Liste)*", f(cp)],
    [`Fleet-Monitoring (ab ${yr(iFleet)})`, "+" + f(M.einzel.fleet), "+" + f(M.preisFleet)],
    [`Predict (ab ${yr(iWert)})`, "+" + f(M.einzel.predict), "+" + f(M.preisPredict)],
    ["Vollausstattung", f(M.vollEinzel) + "*", f(M.vollFleet)],
  ], { x: 0.6, y: 1.55, w: 6.3, h: 2.7 }, [2.3, 2.0, 2.0], { fs: 13, align: "center", boldFirstCol: true, hlRows: [4] });
  card(s, 0.6, 4.45, 6.3, 2.05, "E9F0FB");
  txt(s, [
    { text: "Warum die Mindestmenge? ", options: { bold: true, color: C.accent1 } },
    { text: `Ein Servicebesuch kann mehrere Geräte abdecken – das macht einen Projektpreis ab ${fa} Geräten plausibel. Diese Serviceökonomie wird im Pilot geprüft.`, options: { breakLine: true } },
    { text: "Ab fünf Geräten: ", options: { bold: true, color: C.accent1 } },
    { text: `${eur(cp)} Hotel-MNSP ist der Anker; Fleet und Predict kommen nur als klar bepreiste Zusatz-MNSP dazu.` },
  ], { x: 0.82, y: 4.72, w: 5.85, h: 1.55, fontSize: 13, paraSpaceAfter: 6, valign: "middle" });
  head(s, "So wirken die Preisanker", 7.3, 1.55, 5.4);
  const items = [
    ["Ankerwechsel:", "Zuerst Standard-WC; nach Referenzen CH-Dusch-WC-Peers und Geberit-Topmodelle."],
    ["Referenzpreis:", `${eur(M.liste)} Consumer-MNSP-Schätzung* → befristet ${eur(p1)} Hotel-MNSP → Cost-Plus ${eur(cp)}; kein Dauerrabatt.`],
    ["Framing:", "MNSP exkl. MwSt. nennen; keinen Endkundenpreis versprechen."],
    ["Good / Better / Best:", `${eur(cp)} Basis → ${eur(M.fleetPaket)} Fleet → ${eur(M.predictPaket)} Predict; Aufpreis nur mit Mehrleistung.`],
  ];
  items.forEach((it, i) => {
    const y = 2.0 + i * 0.82;
    circ(s, i + 1, 7.3, y + 0.03, 0.32, C.accent1, 10);
    txt(s, [{ text: it[0] + " ", options: { bold: true } }, { text: it[1] }], { x: 7.75, y, w: 5.0, h: 0.72, fontSize: 12, margin: 0 });
  });
  card(s, 7.3, 5.35, 5.45, 1.12, "F7F9FC");
  txt(s, [
    { text: "Online: ", options: { bold: true, color: C.accent1 } },
    { text: "Keine Hotelpreise öffentlich, Projektpreise nur auf Anfrage.", options: { breakLine: true } },
    { text: "International: ", options: { bold: true, color: C.accent1 } },
    { text: "Ein EUR-MNSP für DACH, ein Länderkorridor für die Konditionen." },
  ], { x: 7.52, y: 5.48, w: 5.0, h: 0.88, fontSize: 11, color: C.text2, valign: "middle", margin: 0 });
}

// 9 GATE-GOVERNANCE
pres.addSection({ title: "Entscheid" });
{
  const s = content("Entscheid", "LEITFRAGE 7 · GATE-GOVERNANCE", "Preiswechsel nach Plan – Ausweitung und Features nur mit Nachweis",
    "G1 steuert die DACH-Ausweitung, nicht den Wechsel auf € 450. G2/G3 steuern die Feature-Aufpreise. Lokale Vertriebsgesellschaften verhandeln Handels- und Installateurkonditionen eigenständig; diese variieren je Land und sind nicht modelliert.");
  const gates = [
    {
      code: "G1 · 2029 · MNSP-WECHSEL FIX", name: "DACH-Ausweitung", price: `${eur(p1)} → ${eur(cp)}`,
      go: `≥${pct(ga[0])} Kategoriepotenzial inkl. Vorziehen; ≥6 Hotels, davon ≥3 Referenzfreigaben; Geräte-DB > 0.`,
      no: `${eur(cp)} gilt wie geplant; ohne Nachweis keine DACH-Ausweitung.`,
    },
    {
      code: `G2 · ${yr(iFleet)}`, name: "Fleet-MNSP", price: `${eur(cp)} → ${eur(M.fleetPaket)}`,
      go: `≥${pct(ga[1])} Durchdringung; Feldtest bestätigt Service-Nutzen; Zusatzkosten ≤ ${eur(M.featureKosten.fleet)} pro Gerät.`,
      no: "Ohne Feldtest und Kostennachweis kein Fleet-Launch.",
    },
    {
      code: `G3 · ${yr(iWert)}`, name: "Predict-MNSP", price: `${eur(M.fleetPaket)} → ${eur(M.predictPaket)}`,
      go: `≥${pct(ga[2])} Durchdringung; Hotelersparnis und Zahlungsbereitschaft bestätigt; Zusatzkosten ≤ ${eur(M.featureKosten.predict)}.`,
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
  const S = M.szenarien;
  const COL = { penetration: HEX.teal, skimming: HEX.red, konstant: HEX.gray };
  const best = S.reduce((a, b) => (b.endwert > a.endwert ? b : a));
  const titel = `${best.kurz} erzielt das höchste kumulierte Ergebnis bis ${J[J.length - 1]}`;
  const s = content("Entscheid", "BUSINESS CASE · PREISSZENARIEN", titel,
    `Pilotkalkulation: ${eur(M.pilotCashKosten)} direkte Pilotkosten 2027 sind abgezogen; ${eur(M.pmKosten)} bestehende PM-Kapazität und ${eur(M.geplanteFolgekosten)} geplante Folgeausgaben sind nicht enthalten. DACH-Vertrieb ab ${J[0]} parallel zum 10-Hotel-Referenzpilot; einheitlicher EUR-MNSP, keine Weiterverkaufspreise. Jährlich kommen ~${f(M.zielsegment)} Marktgelegenheiten hinzu; im Basiszeitraum bis ${J[J.length - 1]} insgesamt ~${f(M.marktPotenzialHorizont)}. Vorziehfenster: ${M.marktVorziehJahre} Jahre × ${pct(M.marktVorziehAnteil, 0)} je Folgejahr.`);
  const labels = J.map(String);
  const base = (extra) => chartOpts(Object.assign({
    lineSize: 2.5, lineDataSymbol: "circle", lineDataSymbolSize: 5,
    showLegend: true, legendPos: "b", legendFontSize: 11,
    catAxisLabelFontSize: 10, valAxisLabelFontSize: 10,
    showTitle: true, titleFontSize: 13, valAxisLabelFormatCode: "#,##0",
  }, extra));
  s.addChart(pres.charts.LINE, S.map((z) => ({ name: z.kurz, labels, values: z.paket.map(Math.round) })),
    base({ x: 0.55, y: 1.65, w: 6.05, h: 3.55, chartColors: S.map((z) => COL[z.key]), title: "Geberit-MNSP je Gerät · EUR", valAxisMinVal: 200, valAxisMaxVal: 800, valAxisMajorUnit: 100 }));
  s.addChart(pres.charts.LINE, S.map((z) => ({ name: z.kurz, labels, values: z.vol.map(Math.round) })),
    base({ x: 6.75, y: 1.65, w: 6.05, h: 3.55, chartColors: S.map((z) => COL[z.key]), title: "Neuverkäufe pro Jahr · Geräte", valAxisMinVal: 0 }));
  S.forEach((z, i) => {
    const x = 0.6 + i * 4.08;
    const fill = z.key === "penetration" ? C.text2 : "E9F0FB";
    const color = z.key === "penetration" ? C.background1 : C.text2;
    card(s, x, 5.34, 3.84, 0.76, fill);
    txt(s, `${z.kurz} · kumuliertes Ergebnis bis ${J[J.length - 1]}`, {
      x: x + 0.15, y: 5.42, w: 3.54, h: 0.22, fontSize: 10, bold: true,
      color, align: "center", margin: 0,
    });
    txt(s, `€ ${(z.endwert / 1e6).toFixed(1).replace(".", ",")} Mio. · Break-even ${beJ(z)}`, {
      x: x + 0.15, y: 5.70, w: 3.54, h: 0.28, fontSize: 13, bold: true,
      color, align: "center", margin: 0,
    });
  });
  txt(s, `MNSP-Pfad: ${eur(p1)} (2027–28) → ${eur(cp)} ab ${yr(iG1)} → Fleet ${eur(M.fleetPaket)} ab ${yr(iFleet)} → Predict ${eur(M.predictPaket)} ab ${yr(iWert)} – Feature-Schritte nur nach Gate.`, {
    x: 0.6, y: 6.13, w: 12.1, h: 0.22, fontSize: 10, bold: true,
    color: HEX.text, margin: 0,
  });
  txt(s, "Skimming über Consumer-MNSP → Kanalarbitrage, daher nicht umsetzbar", {
    x: 0.6, y: 6.39, w: 12.1, h: 0.2, fontSize: 10, bold: true,
    color: HEX.red, margin: 0,
  });
}

// 11 ENTSCHEID
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Entscheid" });
  s.addText("BESCHLUSS DER GESCHÄFTSLEITUNG", { placeholder: "kicker" });
  s.addText("Pilot freigeben. Skalierung erst nach Beweis.", { placeholder: "title" });
  txt(s, eur(M.pilotBudget), {
    x: 0.8, y: 2.25, w: 4.35, h: 0.8, fontSize: 38, bold: true,
    color: C.background1, margin: 0,
  });
  txt(s, `Ressourcenfreigabe ${J[0]} · ${v("pilot_hotels")} Referenzhotels; DACH-Vertrieb offen`, {
    x: 0.82, y: 3.15, w: 4.4, h: 0.38, fontSize: 15, bold: true,
    color: C.accent3, margin: 0,
  });
  txt(s, `${eur(M.pilotBudget - M.pmKosten)} direkte Pilotkosten  +  ${eur(M.pmKosten)} interne B2B-PM-Kapazität`, {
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
    txt(s, eur(item[1]), { x: 10.77, y, w: 1.25, h: 0.28, fontSize: 12, bold: true, color: C.background1, align: "right", margin: 0 });
  });
  txt(s, "Der Pilot validiert Zahlungsbereitschaft, Vollkosten und Skalierbarkeit der Penetrationsstrategie.", {
    x: 0.82, y: 4.82, w: 11.6, h: 0.2, fontSize: 12, color: C.background1, margin: 0,
  });
  const mioEUR = (value) => `€ ${(value / 1e6).toFixed(1).replace(".", ",")} Mio.`;
  const konstantesErgebnis = M.szenario("konstant").endwert;
  txt(s, `Kumuliertes Ergebnis bis ${J[J.length - 1]} (Modell)`, {
    x: 0.82, y: 5.04, w: 11.6, h: 0.22, fontSize: 12, bold: true, color: C.accent3, margin: 0,
  });
  txt(s, `+ ${mioEUR(M.plan.endwert - konstantesErgebnis)}`, {
    x: 0.82, y: 5.3, w: 3.8, h: 0.62, fontSize: 30, bold: true, color: C.background1, margin: 0,
  });
  txt(s, "mehr kumuliertes Ergebnis mit Penetration als mit konstanter Preisstrategie", {
    x: 4.45, y: 5.42, w: 7.7, h: 0.38, fontSize: 15, bold: true, color: C.background1, margin: 0,
  });
  txt(s, `Penetration ${mioEUR(M.plan.endwert)}  ·  konstant ${mioEUR(konstantesErgebnis)}`, {
    x: 0.82, y: 5.98, w: 11.6, h: 0.26, fontSize: 14, bold: true, color: C.accent3, margin: 0,
  });
  txt(s, "Modellwert nach All-in-Gerätekosten und direkten Pilotkosten; PM-Kapazität und geplante Roll-out-Ausgaben sind nicht enthalten.", {
    x: 0.82, y: 6.32, w: 11.6, h: 0.2, fontSize: 9, color: C.accent3, margin: 0,
  });
}

// 12 ABSCHLUSS
pres.addSection({ title: "Abschluss" });
{
  const s = pres.addSlide({ masterName: "DARK", sectionTitle: "Abschluss" });
  s.addText("CAS PRICING · ABSCHLUSS", { placeholder: "kicker" });
  s.addImage({ path: ALBA_IMAGE, x: 6.65, y: 0.85, w: 6.1, h: 6.1 });
  txt(s, "Ganz viel Pricing\nfür eine „fast“\nnormale Toilette.", {
    x: 0.82, y: 2.05, w: 5.35, h: 2.5, fontSize: 32, bold: true,
    color: C.background1, margin: 0,
  });
  txt(s, "Geberit AquaClean Alba · Hotel B2B", {
    x: 0.85, y: 5.05, w: 5.3, h: 0.42, fontSize: 17,
    color: C.accent3, margin: 0,
  });
}

// ===================== ANHANG =====================
pres.addSection({ title: "Anhang" });
// STRATEGIEVERGLEICH · PILOT-CASH-SZENARIO
{
  const s = content("Anhang", "ANHANG · STRATEGIEVERGLEICH", "Strategievergleich: Pilot-Cash-Szenario",
    `Direkte Pilotkosten ${eur(M.pilotCashKosten)} in ${J[0]} sind abgezogen; bestehende PM-Kapazität und geplante Folgeausgaben sind ausgeschlossen. Diagramm: kumuliertes Ergebnis, nicht abgezinst. Tabelle: Absatz und Jahresergebnis; Break-even = erstes Jahr mit kumuliertem Ergebnis ≥ 0.`);
  const million = (x) => (x / 1e6).toFixed(2).replace(".", ",");
  const cumulativeResults = M.szenarien.flatMap((z) => z.kum.map((x) => x / 1e6));
  const axisMin = Math.min(0, Math.floor(Math.min(...cumulativeResults) * 2) / 2);
  const axisMax = Math.max(0.5, Math.ceil(Math.max(0, ...cumulativeResults) * 1.1 * 2) / 2);
  const axisStep = Math.max(0.5, Math.ceil((axisMax - axisMin) / 5 * 2) / 2);
  s.addChart(pres.charts.LINE, M.szenarien.map((z) => ({
    name: z.kurz, labels: J.map(String), values: z.kum.map((x) => x / 1e6),
  })), chartOpts({
    x: 0.6, y: 1.55, w: 12.15, h: 2.45,
    chartColors: M.szenarien.map((z) => z.key === "penetration" ? HEX.teal : z.key === "skimming" ? HEX.red : HEX.gray),
    lineSize: 2.5, lineDataSymbol: "circle", lineDataSymbolSize: 5,
    showLegend: true, legendPos: "b", legendFontSize: 10,
    catAxisLabelFontSize: 9, valAxisLabelFontSize: 9,
    showTitle: true, title: "Kumuliertes Ergebnis nach Pilotkosten · Mio. €", titleFontSize: 12,
    valAxisMinVal: axisMin, valAxisMaxVal: axisMax, valAxisMajorUnit: axisStep,
    valAxisLabelFormatCode: "0.0",
  }));
  const rows = [["Strategie / Kennzahl", ...J.map(String), "BE"]];
  const hlRows = [];
  M.szenarien.forEach((z) => {
    rows.push([`${z.kurz} · Absatz (Geräte)`, ...z.vol.map((x) => f(x)), ""]);
    rows.push([`${z.kurz} · Jahresergebnis (Mio. €)`, ...z.ergebnis.map(million), z.breakEvenJahr || "–"]);
    hlRows.push(rows.length - 1);
  });
  table(s, rows, { x: 0.6, y: 4.15, w: 12.15, h: 2.3 }, [3.75, ...Array(8).fill(0.925), 1.0], {
    fs: 9.5, boldFirstCol: true, align: "center", hlRows,
  });
}
// A1 GATES
{
  const s = content("Anhang", "ANHANG A1 · GATES UND KPI-COCKPIT", "G1 steuert die Ausweitung; G2/G3 steuern die Feature-Aufpreise",
    `Einführungspreis für Projekte, die bis Ende ${J[iG1 - 1]} registriert und bestellt sind (Lieferung spätestens Ende ${J[iG1]}, Menge ≤ Zimmerzahl). G1 verfehlt: ${eur(cp)} gilt planmässig, keine DACH-Ausweitung. G2/G3 verfehlt: keine Feature-Aufpreise. Keine Preissenkung; Ankündigung 6 Monate vorher.`);
  const g = M.gateGeraete;
  table(s, [
    ["Schritt", "Preisschritt", "Auslöser / Durchdringung", "Markt und Kunde", "Ökonomie"],
    ["G1", `MNSP ${eur(p1)} → ${eur(cp)} (${yr(iG1)}, fix)`, `DACH-Ausweitung: ≥${pct(ga[0])} Kategoriepotenzial inkl. Vorziehen`, "≥6 Hotels, davon ≥3 Referenzfreigaben; Pipeline gesichert", "Überschuss je Gerät > 0; MNSP-Einhaltung 100 %"],
    ["G2", `Fleet-MNSP ${eur(M.fleetPaket)} (${yr(iFleet)})`, `Launch nach Plan; ≥${pct(ga[1])} des bis Vorjahr inkl. Vorziehfenster verfügbaren Kategoriepotenzials (≈${f(g[1])} Geräte)`, `Fleet-Feldtest: Alarm < 15 Min., Ausfallquote ≤ ${pct(v("ausfallrate_mit_entkalkung"))} (Q)`, `Fleet-Zusatzkosten ≤ ${eur(M.featureKosten.fleet)} pro Gerät`],
    ["G3", `Predict-MNSP ${eur(M.predictPaket)} (${yr(iWert)})`, `≥${pct(ga[2])} des bis Vorjahr inkl. Vorziehfenster verfügbaren Kategoriepotenzials (≈${f(g[2])} Geräte)`, "Hotelnutzen bestätigt (Interviews, Fleet-Daten)", `Predict-Zusatzkosten ≤ ${eur(M.featureKosten.predict)} pro Gerät`],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 2.8 }, [0.8, 2.6, 2.75, 3.2, 2.8], { fs: 13, boldFirstCol: true });
  head(s, "KPI-Cockpit für den Quartals-Review", 0.6, 4.6, 12);
  const k = [["Durchdringung", "Geräte, Hotels, Anteil Zielsegment"], ["Preis", "MNSP, Rabattfreigabe, Preiserosion"], ["Ökonomie", "MNSP minus All-in-Kosten"], ["Vertrieb", "Win-Rate, Pipeline, Folgeaufträge, Take-Rate Features"]];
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
    ["Kosten", `Interne, vertrauliche Schätzung: EUR ${f(M.vollkosten)} all-in je Hotel-Alba; fixe und variable Kosten`, "Nicht bestätigt; Vollständigkeit und Ist-Kosten durch Controlling validieren", `Validierung vor Review Einführung (Q2 ${J[0]})`],
    ["Wettbewerb", `Geschätzte MNSP von ${M.peers.length} direkten Peers; Online-Beobachtungen ÷ Faktor ${f(v("onlinepreis_mnsp_faktor"), 0)}`, "Hotel-Projektpreise / Hersteller-Nettoverkaufspreise", "Win/Loss-Erfassung; Interviews mit Installateuren und Einkauf"],
    ["Kunde (Hotelier)", "Feldtest Arlberg: 10 Geräte, 6 Monate (Betrieb); LN1-Gästedaten", "Zahlungsbereitschaft des Hoteliers für Gerät und Features", `8–10 Interviews Einkauf/Technik + Gabor-Granger im Pilot (Q1–Q3 ${J[0]})`],
    ["Markt", `Dusch-WC: CH ~10 %, DE ~1 % der Haushalte; Hotelbestand DACH ${f(M.zimmerDACH / 1e6, 2)} Mio. Zimmer (CoStar); Pipeline ${f(M.pipeline.projekte)} Projekte, ${f(M.pipeline.eroeffnungen)} Eröffnungen ${J[0]}`, "Verbreitung in Hotels; 4/5★-Anteil DE", "Hotelstars-Auswertung; Projektliste TOPHOTELPROJECTS (Zimmer, Phase)"],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 3.55 }, [1.7, 3.8, 3.1, 3.55], { fs: 13, boldFirstCol: true });
  card(s, 0.6, 5.35, 12.15, 1.15);
  txt(s, [
    { text: "Wichtigste Erkenntnis: ", options: { bold: true, color: C.accent1 } },
    { text: "Kosten- und Wettbewerbsinformationen sind für Phase 1–2 ausreichend. Für Phase 3 sind Hotel-Projektpreise noch zu validieren; für Phase 4 fehlt die Zahlungsbereitschaft des Hoteliers – der Pilot soll diese Lücken schliessen." },
  ], { x: 0.85, y: 5.45, w: 11.7, h: 0.95, fontSize: 13, valign: "middle" });
}

// A3 ANNAHMENREGISTER – Fakten, Annahmen und relevante Modellparameter
{
  const s = content("Anhang", "ANHANG A3 · ANNAHMENREGISTER", "Fakten, Annahmen und relevante Modellparameter",
    "Zahlreiche Modellwerte sind Annahmen, weil interne bzw. wettbewerbsrelevante Informationen nicht kommuniziert werden dürfen. Fakt = Quelle vorhanden · Intern = vertrauliche Angabe/eigene Vorgabe · Annahme = begründet und im Pilot zu validieren.");
  const T = (k) => v(k) !== undefined && (M.P[k].typ === "Interne Angabe" ? "Intern" : M.P[k].typ);
  const prog = M.programmkosten, vol = M.volumen;
  table(s, [
    ["Grösse", "Wert", "Typ", "Herleitung / Prüfung", "Folie"],
    ["All-in-Kosten Hotel-Alba*", eur(M.vollkosten), "Intern, vertraulich", M.P.hotel_total_cost_eur.herleitung, "6, 10"],
    ["Consumer-MNSP*", eur(M.liste), "Intern, vertraulich", `Feste Preisreferenz; ${consumerMnspDisclosure}.`, "3, 6"],
    ["Hotel-MNSP", `${eur(p1)} Einführung / ${eur(cp)} Cost-Plus`, "Modell*", `Einführungspreis basiert auf Consumer-MNSP*, ${consumerMnspDisclosure}; Cost-Plus-MNSP ist separat einstellbar. Bei All-in-Kostenschätzung* ${eur(M.vollkosten)} ergibt sich ein Gewinnzuschlag auf Vollkosten von ${pct(gewinnzuschlagVollkosten, 1)}.`, "3, 6"],
    ["Marktvergleich", `iCon-WC ≈${eur(M.anker.hotelWCMnsp)}; Peer-MNSP ≈${eur(M.peerMnspMin.mnspEstimateEur)}–${eur(Math.max(...M.peers.map((p) => p.mnspEstimateEur)))}`, "Fakt / Annahme", `Onlinepreise in EUR durch den Faktor ${f(v("onlinepreis_mnsp_faktor"), 0)} geteilt; MNSP-Vergleichswerte sind Schätzungen, keine veröffentlichten Wettbewerber-MNSP.`, "4, 6, 7"],
    ["DACH-Marktfluss", `~${k3(M.zielsegment)} neue Chancen/Jahr; ~${k3(M.marktPotenzialHorizont)} Basis-Chancen ${J[0]}–${J[J.length - 1]}`, "Quelle / Annahme", `Renovationen ${k3(M.renovationen)} + Neubau ${k3(M.neubau)} pro Jahr. Vorziehen: ${M.marktVorziehJahre} Jahre × ${pct(M.marktVorziehAnteil, 0)} je Folgejahr; ausserhalb des Horizonts wird derselbe Zufluss angenommen.`, "3, 10"],
    ["Bass-Diffusion", `p ${M.bass.p}, q ${M.bass.q}, s_max ${pct(M.bass.smax, 0)}, ε ${M.bass.eps}, δ ${M.bass.delta}`, "Annahme", `s_max ist eine gemeinsame Obergrenze für Alba und Wettbewerb; 30 % ist nicht durch Hotelstars als Marktmaximum belegt. q knapp über Literatur (0.38).`, "3, 10"],
    ["Wettbewerb", `p_W = ${M.bass.pW}, Spillover θ = ${M.bass.theta}`, "Annahme", "Konkurrenz teilt das Potenzial; θ = gegenseitiger Spillover", "10"],
    ["Pilot-Cashkosten, Diskontsatz", `T€ ${tEuro(prog[0])} in 2027; BC-Zins ${pct(v("kalkulationszins_bc"), 0)}`, "Annahme", `Pilot-Cashkosten ${eur(M.pilotCashKosten)}; PM-Kapazität ${eur(M.pmKosten)} bleibt Ressource; geplante Folgeausgaben ${eur(M.geplanteFolgekosten)} bis zum Gate ausgeschlossen.`, "10, 11"],
    ["Features", `Zusatzkosten ${eur(M.featureKosten.fleet)}/${eur(M.featureKosten.predict)}; Basis-Take ${pct(v("takerate_fleet"), 0)}/${pct(v("takerate_predict"), 0)}`, "Annahme", `Take-Rates skalieren mit dem beim Hotel verbleibenden Nutzen, Referenz ${pct(v("takerate_anker_abschoepfung"), 0)}. Paketpreis und -nutzen beeinflussen die Diffusion. Fleet ${yr(iFleet)}, Predict ${yr(iWert)}`, "7, 8, 10"],
    ["Hotelnutzen", `Ausfall ${pct(v("ausfallrate_mit_entkalkung"))}/J. bzw. ${pct(v("ausfallrate_ohne_entkalkung"), 0)}`, "Fakt/ Intern", `${pct(v("entkalkung_vergessen_anteil"), 0)} vergessen; Entkalkung ${eur(v("entkalkung_kosten"))}; Defekt ${eur(M.kostenDefekt)}; 6 Jahre mit ${pct(v("kalkulationszins"), 0)} kalkuliert.`, "7"],
    ["Preisverantwortung", "DACH-MNSP in EUR; kein Kanalabschlag", "Entscheid", "Lokale Vertriebsgesellschaften verhandeln eigenständig mit Grosshandel und Installateuren; Konditionen variieren je Land und sind nicht modelliert.", "alle"],
    ["Preisszenarien", `Skim ${eur(M.szenario("skimming").preise[0])} → ${eur(M.szenario("skimming").preise[L])}; konstant ${eur(M.szenario("konstant").preise[0])}`, "Annahme", "Szenario-Absätze reagieren auf den jeweiligen MNSP; gleiche Pilot-Cashkosten, Roll-out-Kosten ausgeschlossen.", "10"],
  ], { x: 0.6, y: 1.4, w: 12.15, h: 5.05 }, [2.45, 2.75, 1.0, 5.3, 0.65], { fs: 10, boldFirstCol: true });
}

// A4 NAVIGATOR
{
  const s = content("Anhang", "ANHANG A4 · LEITFRAGEN-NAVIGATOR UND QUELLEN", "Wo jede Leitfrage des Auftrags beantwortet wird",
    "Quellen: Aufgabenstellung CAS Pricing LN2 (Heim); Zatta, Vom Value Pricing zum Value Selling (14.11.2026); Seyfang, Value-Based Pricing (14.11.2026); Geberit Geschäftsbericht 2025; Projekt-Marktanalyse AquaClean Alba; LN1-Daten; Hotelstars Union 2025.");
  table(s, [
    ["Leitfrage", "Folien", "Kernaussage"],
    ["1 · Angebot und Geschäftsmodell", "4", "B2B-Objektgeschäft; Zielkunde Hotelier mit Flotte; Hauptgegner Standard-WC"],
    ["2 · Positionierung und Value Message", "5", `Einführung ${eur(p1)}; Cost-Plus ${eur(cp)}; Weiterverkaufspreis nicht modelliert`],
    ["3 · Analyse und Informationen", "A2, A3", "Kosten und Wettbewerb ausreichend; Hotelier-WTP kommt aus dem Pilot"],
    ["4 · Preisfestsetzung", "6, 7", "Ein Preismodell pro Phase: Basis, Cost-Plus, Mitbewerber, wertorientiert"],
    ["5 · Behavioral Pricing", "8", "Ankerwechsel, Referenzpreis, Framing und Good/Better/Best"],
    ["6 · Preisdifferenzierung und Online", "8", "Projektpreis ab 5 Geräten; Features separat bepreist, Einzelkauf mit Aufschlag"],
    ["7 · Umsetzung", "9, A1", "Preishoheit, Konditionen, Vertriebsanreize, Controlling"],
    ["8 · Internationale Preispolitik", "A3", "DACH-MNSP in EUR; lokale Vertriebsgesellschaften verhandeln Konditionen je Land eigenständig"],
    ["9 · Preisveränderungen", "3, 6, 10, A1", `Einführungsangebot ${M.einfuehrungJahre} J., dann Cost-Plus; Features über Gates`],
  ], { x: 0.6, y: 1.6, w: 12.15, h: 4.8 }, [3.6, 1.3, 7.25], { fs: 13, boldFirstCol: true });
}

// A5 MATHEMATISCHE GRUNDMODELLE AUS DER LITERATUR
{
  const s = content("Anhang", "ANHANG A5 · MATHEMATISCHE MODELLE", "Zwei etablierte Modelle und die Preislogik",
    "Projektspezifische Erweiterungen für Wettbewerb, Marktzufluss, Vorziehen und Feature-Take sind Modellannahmen (A3), keine Literaturformeln.");
  const topCard = (x, title, formula, description, source, fontSize = 19) => {
    const y = 1.62, w = 5.95, h = 2.2;
    card(s, x, y, w, h, "F7F9FC");
    txt(s, title, { x: x + 0.22, y: y + 0.16, w: w - 0.44, h: 0.28, fontSize: 13, bold: true, color: C.accent1, margin: 0 });
    txt(s, formula, { x: x + 0.22, y: y + 0.52, w: w - 0.44, h: 0.42, fontSize, bold: true, color: C.text2, margin: 0 });
    txt(s, description, { x: x + 0.22, y: y + 1.02, w: w - 0.44, h: 0.77, fontSize: 10.5, color: C.text2, margin: 0 });
    txt(s, source, { x: x + 0.22, y: y + 1.91, w: w - 0.44, h: 0.18, fontSize: 8.5, color: C.accent4, margin: 0 });
  };
  topCard(
    0.6, "BASS-DIFFUSION · JÄHRLICHE NEUKÄUFE",
    "Neukäufe = (p + q · bisheriger Anteil) · freies Potenzial",
    "p = 1 % (Käufe ohne Vorbild), q = 0,5 (Referenzeffekt). Bei 10 % bisherigem Anteil ergibt p + q × 10 % = 6 % des freien Potenzials – vor Preis- und Wettbewerbseffekten.",
    "Bass (1969), Management Science 15(5), 215–227.",
    17,
  );
  topCard(
    6.78, "KONSTANTE PREISELASTIZITÄT",
    "Preisfaktor = (Referenzpreis / Preis)^ε",
    "ε = 1,2 bedeutet: Bei 10 % höherem Preis beträgt der isolierte Preisfaktor etwa 0,89 (rund 11 % weniger). Das ist nur der Preiseffekt; Bass-Diffusion und Wettbewerb beeinflussen den Absatz zusätzlich.",
    "Nagle, Hogan & Zale (2016), The Strategy and Tactics of Pricing.",
    18,
  );
  card(s, 0.6, 4.0, 12.15, 2.15, "F7F9FC");
  txt(s, "WIE DER HOTELNUTZEN DIE FEATUREPREISE STÜTZT", {
    x: 0.82, y: 4.17, w: 11.7, h: 0.28, fontSize: 13, bold: true, color: C.accent1, margin: 0,
  });
  txt(s, `Die einmaligen Featurepreise beruhen auf erwarteten Einsparungen über ${v("nutzen_jahre")} Jahre. Künftige Einsparungen werden mit einem ${pct(v("kalkulationszins"), 0)} Kalkulationszins auf einen heutigen Vergleichswert umgerechnet. Das sind Modellannahmen, die der Hotelpilot validieren muss. Für den Pilot-Cashvergleich verwendet das Tool ${pct(v("kalkulationszins_bc"), 0)}.`, {
    x: 0.82, y: 4.62, w: 11.7, h: 0.95, fontSize: 14, color: C.text2, margin: 0,
  });
  txt(s, "Vergleich zukünftiger Zahlungen: Brealey, Myers & Allen, Principles of Corporate Finance.", {
    x: 0.82, y: 5.85, w: 11.7, h: 0.18, fontSize: 8.5, color: C.accent4, margin: 0,
  });
  card(s, 0.6, 6.22, 12.15, 0.38, "E9F0FB");
  txt(s, [
    { text: "Begleit-Tool: ", options: { bold: true, color: C.accent1 } },
    { text: "Es erzeugt die Simulationen dieser Arbeit, wird mit der Abgabe eingereicht und ermöglicht, Parameter anzupassen sowie Szenarien und Prognosen neu zu berechnen." },
  ], { x: 0.82, y: 6.25, w: 11.7, h: 0.3, fontSize: 10.5, color: C.text2, valign: "middle", margin: 0 });
}

// ---------- Prüfungen ausgeben und schreiben ----------
const warn = M.checks.filter((c) => !c.ok);
if (warn.length) {
  console.warn("ACHTUNG – Konsistenzprüfungen nicht erfüllt:");
  warn.forEach((c) => console.warn("  WARN  " + c.msg));
}
// Datei schreiben (ohne Ordner-Einträge im ZIP, damit OneDrive/SharePoint die Datei sauber öffnen)
const JSZip = require(require.resolve("jszip", { paths: [__dirname, path.dirname(require.resolve("pptxgenjs"))] })); // jszip kommt mit pptxgenjs
if (!fs.existsSync(ALBA_IMAGE)) throw new Error(`Bilddatei fehlt: ${ALBA_IMAGE}`);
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
    const pdfOutput = execFileSync(
      process.env.PYTHON || "python3",
      [path.join(__dirname, "render_pdf.py"), OUT_GEBERIT_PDF],
      { input: JSON.stringify({ slides: pdfSlides }), encoding: "utf8", maxBuffer: 16 * 1024 * 1024 },
    );
    process.stdout.write(pdfOutput);
  } catch (err) {
    console.error("Geberit-Design- oder PDF-Export fehlgeschlagen.");
    if (err.stderr) process.stderr.write(err.stderr);
    throw err;
  }
});

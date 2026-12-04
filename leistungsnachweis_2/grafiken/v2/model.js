// model.js – rechnet alle abgeleiteten Werte aus params.json.
// Wird von build_v2.js (Node) UND von tool.html (Browser) verwendet: eine Rechenlogik für beide.
// Aufruf: `node model.js` zeigt die Kennzahlen und prüft die Konsistenz.
(function (root) {
function berechne(P) {

  function v(key) {
    if (!(key in P)) throw new Error("Parameter fehlt in params.json: " + key);
    return P[key].wert;
  }
  const round10 = (x) => Math.round(x / 10) * 10;
  const schwelle = (x) => Math.floor(x / 10) * 10 - 1; // Schwellenpreis: 1'201.67 -> 1'199, 653 -> 649
  const sum = (a) => a.reduce((x, y) => x + y, 0);

  const M = { P, v };
  const jahre = v("jahre");
  M.jahre = jahre;
  const jIdx = (jahr) => jahre.indexOf(jahr);

  // ---------- MNSP, All-in-Kosten und Cost-Plus ----------
  M.vollkosten = v("hotel_total_cost_eur");
  M.liste = v("consumer_mnsp_eur");
  M.preisCostPlus = v("hotel_cost_plus_mnsp_eur");
  if (!(M.preisCostPlus > 0)) throw new Error("hotel_cost_plus_mnsp_eur muss grösser als 0 sein");
  M.marge = 1 - M.vollkosten / M.preisCostPlus;
  M.zuschlag = M.marge / (1 - M.marge);
  M.costPlusExakt = M.preisCostPlus;
  M.einfuehrungRabatt = v("einfuehrung_rabatt");
  M.p1 = round10(M.liste * (1 - M.einfuehrungRabatt));
  M.einfuehrungJahre = v("einfuehrung_jahre");
  M.stufenPreise = [M.p1, M.preisCostPlus];
  M.schritte = [M.preisCostPlus / M.p1 - 1];
  M.pG1 = M.preisCostPlus;
  M.ebitda = (p) => p - M.vollkosten;
  M.dbGeraet = (p) => p - M.vollkosten;
  M.schritt1 = M.schritte[0] || 0;
  M.schritt2 = M.schritte.length > 1 ? Math.max(...M.schritte.slice(1)) : 0;
  M.penetrationsInvest = M.preisCostPlus - M.p1;
  M.penetrationsInvestNetto = M.penetrationsInvest;

  // ---------- Onlinepreis-Anker als MNSP-Schätzung (Onlinepreis ≈ 2 × MNSP) ----------
  const onlinepreisMnspFaktor = v("onlinepreis_mnsp_faktor");
  if (!(onlinepreisMnspFaktor > 0)) throw new Error("onlinepreis_mnsp_faktor muss grösser als 0 sein");
  M.anker = {
    hotelWCOnline: v("anker_hotel_wc"),
    hotelWCMnsp: v("anker_hotel_wc") / onlinepreisMnspFaktor,
  };
  M.peers = v("peers").map((p) => Object.assign({}, p, {
    retailEur: p.beobachtet_eur,
    mnspEstimateEur: p.beobachtet_eur / onlinepreisMnspFaktor,
  })).sort((a, b) => a.mnspEstimateEur - b.mnspEstimateEur);
  M.peerMnspMin = M.peers[0];
  const pn = M.peers.map((p) => p.mnspEstimateEur);
  M.peerMedianMnspEstimate = pn.length % 2 ? pn[(pn.length - 1) / 2] : (pn[pn.length / 2 - 1] + pn[pn.length / 2]) / 2;

  // ---------- Pakete ----------
  M.preisFleet = 0;
  M.preisPredict = 0;

  // ---------- Mindestpreise (Kosten ÷ (1 − Marge)) ----------
  const fk = { fleet: v("featurekosten_fleet"), predict: v("featurekosten_predict") };
  M.featureKosten = fk;
  M.mindest = {
    fleet: fk.fleet / (1 - M.marge),
    predict: fk.predict / (1 - M.marge),
  };

  // ---------- Hotelnutzen (Barwert) ----------
  const i = v("kalkulationszins"), n = v("nutzen_jahre");
  M.rbf = (1 - Math.pow(1 + i, -n)) / i;
  // Defekt kostet Service/Gästewiedergutmachung + gesperrte Nächte; Q-Ausfallrate gilt nur bei jährlicher Entkalkung
  const aMit = v("ausfallrate_mit_entkalkung"), aOhne = v("ausfallrate_ohne_entkalkung"), kEnt = v("entkalkung_kosten");
  M.kostenDefekt = v("kosten_pro_vorfall") + v("naechte_ausfall_vorfall") * v("zimmer_db_nacht");
  M.nutzenJahr = {
    // Fleet: Status und Fehlercodes aller Geräte zentral
    fleetAdmin: v("admin_ersparnis_jahr"),                                                  // keine Kontrollgänge im Zimmer
    fleetReaktion: v("vermeidbar_fleet") * aMit * M.kostenDefekt,                          // schnelle Reaktion bei Defekt
    // Predict: vorausschauende Entkalkung und Früherkennung
    predictEntkalkung: v("entkalkung_vergessen_anteil") * (aOhne - aMit) * M.kostenDefekt, // keine vergessene Entkalkung mehr
    predictBedarf: v("predict_entkalkung_einsparung") * kEnt,                              // Entkalkung nach Bedarf statt Kalender
    predictFrueh: v("vermeidbar_predict") * aMit * M.kostenDefekt,                         // Defekt vor Ausfall erkannt
  };
  const nj = M.nutzenJahr;
  M.nutzen = {
    fleet: (nj.fleetAdmin + nj.fleetReaktion) * M.rbf,
    predict: (nj.predictEntkalkung + nj.predictBedarf + nj.predictFrueh) * M.rbf,
  };
  // Fleet-Aufpreis höchstens gleich dem Hotelnutzen: Paket = min(knapp unter Peer, Schwelle(Cost-Plus + Nutzen))
  // Feature-Preise = Wertabschöpfung × Hotelnutzen; Geberit setzt den MNSP, nicht den Endkundenpreis.
  M.wertanteil = v("wertabschoepfung_features");
  M.fleetPaket = schwelle(M.preisCostPlus + M.wertanteil * M.nutzen.fleet);
  M.preisFleet = M.fleetPaket - M.preisCostPlus;
  // Predict-Paket = Fleet-Paket + Predict (Wertabschöpfung, Schwellenpreis)
  M.predictPaket = schwelle(M.fleetPaket + M.wertanteil * M.nutzen.predict);
  M.preisPredict = M.predictPaket - M.fleetPaket;
  M.carePaket = M.predictPaket;   // Alias (frühere Bezeichnung der Phase 4)
  M.vollFleet = M.predictPaket;   // Vollausstattung im Projekt (ab 5 Geräten)
  const ea = v("einzelkauf_aufschlag");
  M.einzel = { fleet: schwelle(M.preisFleet * (1 + ea)), predict: schwelle(M.preisPredict * (1 + ea)) };
  M.vollEinzel = M.liste + M.einzel.fleet + M.einzel.predict;   // Einzelkauf (1–4 Geräte) zum Listenpreis
  M.vorteilFleet = M.vollFleet / M.vollEinzel - 1;
  M.projektRabatt = 1 - M.preisCostPlus / M.liste;
  // Payback für das Hotel: Preis ÷ jährlicher Nutzen
  M.paybackFleet = M.preisFleet / (M.nutzenJahr.fleetAdmin + M.nutzenJahr.fleetReaktion);
  M.paybackPredict = M.preisPredict / (M.nutzenJahr.predictEntkalkung + M.nutzenJahr.predictBedarf + M.nutzenJahr.predictFrueh);

  // ---------- Markt und Gates ----------
  // Evidenz DACH-Hotelpipeline (TOPHOTELPROJECTS): Anteil 4/5-Sterne an den Projekten
  M.pipeline = { projekte: v("thp_projekte_dach"), anteil45: v("thp_projekte_4_5_sterne") / v("thp_projekte_dach"), planung: v("thp_projekte_planung"), eroeffnungen: v("thp_eroeffnungen_2027") };
  // Zielsegment-Bäder pro Jahr = Renovation (Bestand) + Neubau (Pipeline)
  M.zimmerDACH = v("hotel_zimmer_de") + v("hotel_zimmer_at") + v("hotel_zimmer_ch");
  M.renovationen = M.zimmerDACH * v("anteil_zielsegment") / v("renovationszyklus");
  M.zimmerProProjekt = v("costar_pipeline_zimmer") / v("costar_pipeline_projekte");
  M.neubau = M.pipeline.eroeffnungen * M.pipeline.anteil45 * M.zimmerProProjekt;
  M.zielsegment = M.renovationen + M.neubau;
  M.marktPotenzialHorizont = M.zielsegment * jahre.length;
  M.marktVorziehJahre = v("markt_vorzieh_jahre");
  M.marktVorziehAnteil = v("markt_vorzieh_anteil");
  if (!Number.isInteger(M.marktVorziehJahre) || M.marktVorziehJahre < 0 || M.marktVorziehJahre > 3) throw new Error("markt_vorzieh_jahre muss eine ganze Zahl zwischen 0 und 3 sein");
  if (!Number.isFinite(M.marktVorziehAnteil) || M.marktVorziehAnteil < 0 || M.marktVorziehAnteil > 1) throw new Error("markt_vorzieh_anteil muss zwischen 0 und 1 liegen");
  M.marktVorziehFaktor = M.marktVorziehJahre * M.marktVorziehAnteil;
  const marktGelegenheitenBisIndex = (index, aktuellesJahr) =>
    M.zielsegment * (index + (aktuellesJahr ? 1 : 0) + M.marktVorziehFaktor);
  const ga = v("gate_anteile");
  // Existing PM capacity is a resource request, not incremental cash spend in the pilot-only case.
  M.pmKosten = v("b2b_pm_anzahl") * v("b2b_pm_kosten_fte") * v("b2b_pm_zeitanteil");
  M.progPos = { referenz: v("prog_referenzprogramm"), schulungen: v("prog_schulungen"), marktforschung: v("prog_marktforschung"), fleetCare: v("prog_fleet_care") };
  Object.entries(M.progPos).forEach(([k, a]) => { if (a.length !== jahre.length) throw new Error("prog_" + k + " braucht " + jahre.length + " Werte"); });
  const geplanteProgrammkosten = jahre.map((_, t) => M.progPos.referenz[t] + M.progPos.schulungen[t] + M.progPos.marktforschung[t] + M.progPos.fleetCare[t]);
  const prog = jahre.map((_, t) => t === 0 ? geplanteProgrammkosten[t] : 0);
  M.geplanteProgrammkosten = geplanteProgrammkosten;
  M.geplanteFolgekosten = sum(geplanteProgrammkosten.slice(1));
  M.pilotCashKosten = prog[0];
  M.programmkosten = prog;

  // ---------- Diffusion nach Bass mit Wettbewerb und jährlichem Marktzufluss ----------
  // Jedes Preisszenario wird eigenständig gerechnet (Entweder-oder: Geberit fährt genau eine Strategie).
  // Neue Renovations- und Neubaugelegenheiten kommen jedes Jahr hinzu; Installationen bleiben kumuliert.
  // a/w bezeichnen die kumulierten Installationen relativ zum einschliesslich Vorziehfenster verfügbaren Kategoriepotenzial.
  //   Ø-Paketpreis = Grundgerät-MNSP + Σ(Take-Rate × Feature-Aufpreis)
  //   Ø-Paketnutzen = ZB + Σ(Take-Rate × Hotelnutzen)
  //   z_base = min(z_max, (Grundgerät-MNSP/ZB)^(−ε)); der Featureeffekt wirkt separat.
  //   frei_t = s_max · (t + 1 + H·α) · jährliche Marktgelegenheiten − Installationen
  //   ΔAlbaUnits = (p + q·a) · frei_AlbaUnits · Preisfaktor
  //   ΔKonkurrenzUnits = (p_W + q·(w + θ·a)) · frei_t
  // Wer schneller Referenzen aufbaut, besetzt das Potenzial, bevor die Konkurrenz es holt (First-Mover).
  const B = { p: v("bass_p"), q: v("bass_q"), smax: v("bass_smax"), eps: v("bass_eps"), delta: v("bass_delta"), ref: v("bass_referenzpreis"), pW: v("wettbewerb_p"), theta: v("wettbewerb_spillover"), zMax: v("bass_preiseffekt_max") };
  M.bass = B;
  const gateYears = [
    Math.min(M.einfuehrungJahre, jahre.length),
    Math.max(0, jahre.indexOf(v("fleet_start_jahr"))),
    Math.max(0, jahre.indexOf(v("predict_start_jahr"))),
  ];
  // Gate thresholds use the category ceiling available before each planned review/launch.
  M.gateGeraete = ga.map((share, i) => share * B.smax * marktGelegenheitenBisIndex(gateYears[i], false));
  M.dbOptimalKurzfristig = B.eps > 1 ? (M.vollkosten * B.eps) / (B.eps - 1) : Infinity; // Amoroso-Robinson, MNSP bei all-in Stückkosten
  const captureAnchor = v("takerate_anker_abschoepfung");
  if (!(captureAnchor >= 0 && captureAnchor < 1)) throw new Error("takerate_anker_abschoepfung muss zwischen 0 und 1 liegen");
  const featureTakeRate = (key, available) => available
    ? Math.max(0, Math.min(1, v(key) * (1 - M.wertanteil) / (1 - captureAnchor)))
    : 0;
  // preisRegel(t, sVorjahr, stufe) → { preis, stufe }
  // mitFeatures: Feature-Pakete (Fleet/Predict) gibt es nur in der Penetrationsstrategie
  function diffusion(preisRegel, qFaktor, mitFeatures) {
    const q = B.q * (qFaktor || 1);
    let albaUnits = 0, competitorUnits = 0, stufe = 0, fleet = false, wert = false;
    const r = { preise: [], vol: [], bestand: [], anteil: [], wettbewerb: [], stufe: [], fleet: [], wert: [], zb: [], preisAbsatz: [], takeRateFleet: [], takeRatePredict: [], db: [], erloes: [], paket: [], absatzFleet: [], absatzPredict: [] };
    jahre.forEach((jahr, t) => {
      const marktBisJahr = marktGelegenheitenBisIndex(t, true);
      const marktBisVorjahr = marktGelegenheitenBisIndex(t, false);
      const kategoriePotenzial = B.smax * marktBisJahr;
      const kategoriePotenzialVorjahr = B.smax * marktBisVorjahr;
      const anteilHorizont = albaUnits / M.marktPotenzialHorizont;
      const anteilAlbaKategorie = kategoriePotenzial ? albaUnits / kategoriePotenzial : 0;
      const anteilKonkurrenzKategorie = kategoriePotenzial ? competitorUnits / kategoriePotenzial : 0;
      const anteilAlbaGate = kategoriePotenzialVorjahr ? albaUnits / kategoriePotenzialVorjahr : 0;
      const x = preisRegel(t, anteilHorizont, stufe); stufe = x.stufe;
      // Features nur bei Penetration: Gate-Anteil am bis zum Vorjahr verfügbaren Kategoriepotenzial.
      if (mitFeatures && !fleet && jahr >= v("fleet_start_jahr") && anteilAlbaGate >= ga[1]) fleet = true;
      else if (mitFeatures && fleet && !wert && jahr >= v("predict_start_jahr") && anteilAlbaGate >= ga[2]) wert = true;
      // Zahlungsbereitschaft wächst mit Referenzen relativ zum bis dahin verfügbaren Kategoriepotenzial.
      const zb = B.ref * (1 + B.delta * (anteilAlbaKategorie + B.theta * anteilKonkurrenzKategorie));
      const takeFleet = featureTakeRate("takerate_fleet", mitFeatures && fleet);
      const takePredict = featureTakeRate("takerate_predict", mitFeatures && wert);
      const preisAbsatz = x.preis + takeFleet * M.preisFleet + takePredict * M.preisPredict;
      const nutzenAbsatz = zb + takeFleet * M.nutzen.fleet + takePredict * M.nutzen.predict;
      // (A) Der Preisdeckel fürs Grundgerät darf den Zusatznutzen optionaler Features nicht verdecken.
      const zBase = Math.min(B.zMax, Math.pow(x.preis / zb, -B.eps));
      const featureEffect = Math.pow((nutzenAbsatz / preisAbsatz) / (zb / x.preis), B.eps);
      const z = zBase * featureEffect;
      // Ein Anteil der nächsten H Jahreskohorten ist vorziehbar; Installationen werden später nicht erneut verfügbar.
      const frei = Math.max(0, kategoriePotenzial - albaUnits - competitorUnits);
      const preisqualifiziertesPotenzial = kategoriePotenzial * Math.min(1, Math.pow(nutzenAbsatz / preisAbsatz, B.eps));
      const freiAlba = Math.max(0, preisqualifiziertesPotenzial - albaUnits - competitorUnits);
      const dA = (B.p + q * anteilAlbaKategorie) * freiAlba * z;
      const dW = (B.pW + q * (anteilKonkurrenzKategorie + B.theta * anteilAlbaKategorie)) * frei;
      const k = dA + dW > frei ? frei / (dA + dW) : 1;
      const vorher = albaUnits;
      albaUnits += dA * k; competitorUnits += dW * k;
      const neuverkaufteGeraete = albaUnits - vorher;
      r.preise.push(x.preis); r.anteil.push(albaUnits / M.marktPotenzialHorizont); r.wettbewerb.push(competitorUnits / M.marktPotenzialHorizont); r.vol.push(neuverkaufteGeraete); r.bestand.push(albaUnits); r.stufe.push(stufe);
      r.fleet.push(fleet); r.wert.push(wert); r.zb.push(nutzenAbsatz); r.preisAbsatz.push(preisAbsatz);
      r.takeRateFleet.push(takeFleet); r.takeRatePredict.push(takePredict);
      // All-in unit cost is deducted once; channel resale prices are outside the model.
      r.db.push(x.preis - M.vollkosten + takeFleet * (M.preisFleet - fk.fleet) + takePredict * (M.preisPredict - fk.predict));
      r.erloes.push(preisAbsatz);
      // Listenpreis des höchsten verfügbaren Pakets (Grundgerät → Fleet-Paket → Predict-Paket)
      r.paket.push(wert ? M.predictPaket : fleet ? M.fleetPaket : x.preis);
      // Einmalige Featurepreise fallen nur bei neu verkauften Geräten an.
      r.absatzFleet.push(neuverkaufteGeraete * takeFleet);
      r.absatzPredict.push(neuverkaufteGeraete * takePredict);
    });
    return r;
  }
  function ergebnis(r) {
    const dbTotal = r.vol.map((x, k) => x * r.db[k]);
    const erg = dbTotal.map((x, k) => x - prog[k]);
    const kum = []; erg.reduce((a, x, k) => (kum[k] = a + x), 0);
    const be = kum.findIndex((x) => x >= 0);
    const zins = v("kalkulationszins_bc");
    const barwert = erg.reduce((a, x, t) => a + x / Math.pow(1 + zins, t + 1), 0);
    const nettoUmsatz = r.vol.map((x, t) => x * r.erloes[t]);
    const ebitdaMarge = erg.map((x, t) => (nettoUmsatz[t] > 0 ? x / nettoUmsatz[t] : 0));
    const zielJ = ebitdaMarge.findIndex((x) => x >= M.marge);
    return Object.assign(r, { dbTotal, programm: prog, ergebnis: erg, kum, barwert, nettoUmsatz, ebitdaMarge, zielMargeJahr: zielJ >= 0 ? jahre[zielJ] : null, breakEvenJahr: be >= 0 ? jahre[be] : null, maxInvest: -Math.min(0, ...kum), endwert: kum[kum.length - 1] });
  }
  // Penetration: Preisstufe steigt, sobald der Anteil des Vorjahres das nächste Gate erreicht (max. ein Schritt pro Jahr)
  // Einführungsangebot läuft einfuehrung_jahre (Kalender), danach Cost-Plus; Features über Gates G2/G3
  const SP = M.stufenPreise;
  const penetrationsRegel = (t, s, stufe) => {
    stufe = t < M.einfuehrungJahre ? 0 : 1;
    return { preis: SP[stufe], stufe };
  };
  const fix = (preise) => (t) => ({ preis: preise[t], stufe: 0 });

  M.plan = ergebnis(diffusion(penetrationsRegel, 1, true));
  M.halb = ergebnis(diffusion(penetrationsRegel, v("risiko_faktor_imitation"), true));
  // `vol` is new sales in each year; `bestand` is the cumulative installed base.
  M.preisPfad = M.plan.preise;
  M.volumen = M.plan.vol;
  M.installierterBestand = M.plan.bestand;
  M.anteil = M.plan.anteil;
  // Jahr-Index, ab dem eine Stufe gilt (−1 = im Horizont nicht erreicht)
  M.phasen = {
    g1: M.plan.stufe.indexOf(1), g2: M.plan.stufe.indexOf(1),
    g3: M.plan.fleet.indexOf(true), g4: M.plan.wert.indexOf(true),
  };

  // ---------- Preisszenarien ----------
  const konstant = v("szenario_konstant_preis") > 0 ? v("szenario_konstant_preis") : v("consumer_mnsp_eur");
  const skim = v("szenario_skimming_preise");
  if (skim.length !== jahre.length) throw new Error("szenario_skimming_preise braucht " + jahre.length + " Werte");
  M.szenarien = [
    Object.assign({ key: "penetration", name: "Penetration (unsere Strategie)", kurz: "Penetration" }, M.plan),
    Object.assign({ key: "skimming", name: "Skimming: hoch einsteigen, dann senken", kurz: "Skimming" }, ergebnis(diffusion(fix(skim)))),
    Object.assign({ key: "konstant", name: `Konstant: Consumer-MNSP ${Math.round(konstant)} halten`, kurz: "Konstant" }, ergebnis(diffusion(fix(jahre.map(() => konstant))))),
  ];
  M.szenario = (key) => M.szenarien.find((s) => s.key === key);
  M.pilotBudget = M.pilotCashKosten + M.pmKosten;


  // ---------- Konsistenzprüfungen ----------
  M.checks = [];
  const chk = (ok, msg) => M.checks.push({ ok, msg });
  chk(v("anteil_zielsegment") >= 0.3 && v("anteil_zielsegment") <= M.pipeline.anteil45, `4/5★-Anteil Bestand ${Math.round(v("anteil_zielsegment") * 100)} % zwischen 30 % und Neubau-Pipeline ${Math.round(M.pipeline.anteil45 * 100)} %`);
  chk(M.dbGeraet(M.p1) > 0, `Hotel-Einführungs-MNSP ergibt EUR ${Math.round(M.dbGeraet(M.p1))} je Gerät nach All-in-Kosten`);
  chk(M.preisCostPlus > M.vollkosten, `Hotel-Cost-Plus-MNSP EUR ${M.preisCostPlus} liegt über den All-in-Kosten EUR ${M.vollkosten}; Bruttomarge ${Math.round(M.marge * 1000) / 10} %`);
  chk(M.preisCostPlus < M.liste, `Hotel-Cost-Plus-MNSP EUR ${M.preisCostPlus} bleibt unter dem fixen Consumer-MNSP EUR ${M.liste}`);
  chk(M.einfuehrungJahre >= 1 && M.einfuehrungJahre <= 2, `Einführungsangebot ${M.einfuehrungJahre} Jahre (max. 2, sonst Dauerrabatt)`);
  chk(M.preisFleet >= M.mindest.fleet, `Fleet ${M.preisFleet} ≥ Mindestpreis ${M.mindest.fleet.toFixed(0)}`);
  chk(M.preisPredict >= M.mindest.predict, `Predict ${M.preisPredict} ≥ Mindestpreis ${M.mindest.predict.toFixed(0)}`);
  chk(M.preisFleet <= M.nutzen.fleet && M.preisPredict <= M.nutzen.predict, "Featurepreise unter dem Hotelnutzen");
  chk(M.paybackFleet <= 3.1 && M.paybackPredict <= 3.1, `Payback Hotel rund 3 Jahre (Fleet ${M.paybackFleet.toFixed(1)}, Predict ${M.paybackPredict.toFixed(1)})`);
  chk(M.vollEinzel > M.vollFleet, `Einzelkauf teurer als Projekt-Vollausstattung: ${M.vollEinzel} > ${M.vollFleet}`);
  chk(B.eps > 1, `Preisreaktion elastisch (ε = ${B.eps} > 1) – Voraussetzung für Penetration Pricing`);
  chk(Number.isInteger(M.marktVorziehJahre) && M.marktVorziehJahre >= 0 && M.marktVorziehJahre <= 3 && M.marktVorziehAnteil >= 0 && M.marktVorziehAnteil <= 1, `Vorziehbarkeit gültig: ${M.marktVorziehJahre} Jahre × ${Math.round(M.marktVorziehAnteil * 100)} % je Folgejahr`);
  chk(Math.abs(M.marktPotenzialHorizont - M.zielsegment * jahre.length) < 1e-6, `Basis-Markt über ${jahre.length} Jahre: ${Math.round(M.marktPotenzialHorizont)} Marktgelegenheiten`);
  chk(Math.abs(M.plan.vol.reduce((total, units) => total + units, 0) - M.plan.bestand[jahre.length - 1]) < 1e-6, "Jahresabsatz summiert sich zum installierten Bestand");
  M.szenarien.forEach((s) => chk(s.bestand.every((units, t) => units + s.wettbewerb[t] * M.marktPotenzialHorizont <= B.smax * marktGelegenheitenBisIndex(t, true) + 1e-6), `${s.kurz}: kumulierte Installationen bleiben unter dem anwachsenden Kategoriepotenzial inkl. Vorziehfenster`));
  chk(prog.slice(1).every((cost) => cost === 0), "Pilot-only-Cashfall: keine nicht freigegebenen Folgeausgaben im Barwert");
  chk(Math.abs(M.pilotBudget - M.pilotCashKosten - M.pmKosten) < 1e-6, "Pilot-Ressourcen trennen Cashkosten und bestehende PM-Kapazität");
  chk(M.phasen.g1 >= 0, `Cost-Plus ab ${M.phasen.g1 >= 0 ? jahre[M.phasen.g1] : "–"} (Ende Einführungsangebot)`);
  chk(M.phasen.g3 >= 0 && M.phasen.g4 >= 0, `Features starten im Horizont (Fleet ${M.phasen.g3 >= 0 ? jahre[M.phasen.g3] : "–"}, Predict ${M.phasen.g4 >= 0 ? jahre[M.phasen.g4] : "–"})`);
  chk(M.preisCostPlus < M.dbOptimalKurzfristig, `Endpreis ${M.preisCostPlus} unter dem kurzfristig DB-optimalen Preis ${Math.round(M.dbOptimalKurzfristig)} (bewusster Verzicht zugunsten der Diffusion)`);
  M.szenarien.slice(1).forEach((s) => chk(M.plan.barwert > s.barwert, `Penetration schlägt ${s.kurz} im Barwert (${Math.round(M.plan.barwert / 1000)} vs. ${Math.round(s.barwert / 1000)} T€)`));
  chk(M.einzel.fleet > M.preisFleet && M.einzel.predict > M.preisPredict, "Einzelpreise über Projektpreisen");

  return M;
}

// Sensitivität: Barwert der Penetration bei ±delta je Parameter («Was muss stimmen?»)
const SENS_KEYS = ["bass_referenzpreis", "hotel_total_cost_eur", "bass_smax", "renovationszyklus", "bass_q", "anteil_zielsegment", "entkalkung_vergessen_anteil"];
function sensitivitaet(P, delta) {
  const d = delta || 0.2, basis = berechne(P).plan.barwert;
  return SENS_KEYS.filter((k) => k in P).map((k) => {
    const r = [1 - d, 1 + d].map((fk) => { const Q = JSON.parse(JSON.stringify(P)); Q[k].wert = Q[k].wert * fk; try { return berechne(Q).plan.barwert; } catch (e) { return NaN; } });
    return { key: k, label: P[k].label, wert: P[k].wert, minus: r[0], plus: r[1], spanne: Math.max(Math.abs(r[0] - basis), Math.abs(r[1] - basis)) };
  }).sort((a, b) => b.spanne - a.spanne).concat([]).map((x) => Object.assign(x, { basis }));
}

if (typeof module !== "undefined" && module.exports) {
  const M = berechne(require("./params.json"));
  M.berechne = berechne;
  M.sensitivitaet = sensitivitaet;
  module.exports = M;
  if (require.main === module) {
    const f = (x) => Math.round(x).toLocaleString("de-CH");
    console.log("MNSP EUR: Hotel Intro", f(M.p1), "| Hotel Cost-Plus", f(M.preisCostPlus), "| Consumer", f(M.liste), "| all-in Kosten", f(M.vollkosten), "| Bruttomarge", (M.marge * 100).toFixed(1) + "%");
    console.log("Feature-MNSP Fleet/Predict", f(M.preisFleet), f(M.preisPredict), "| Hotelnutzen", f(M.nutzen.fleet), f(M.nutzen.predict));
    console.log("Zielsegment", f(M.zielsegment), "Bäder/Jahr = Renovation", f(M.renovationen), "+ Neubau", f(M.neubau));
    console.log("DACH-Basismarkt", f(M.marktPotenzialHorizont), "Gelegenheiten über", M.jahre.length, "Jahre | Pilotressourcen", f(M.pilotBudget), "(Cash", f(M.pilotCashKosten), "+ PM", f(M.pmKosten), ") | geplante Folgeausgaben", f(M.geplanteFolgekosten), "EUR");
    console.log("Vorziehbarkeit", M.marktVorziehJahre, "Jahre ×", Math.round(M.marktVorziehAnteil * 100) + "% =", M.marktVorziehFaktor.toFixed(2), "äquivalente Jahreszuflüsse");
    console.log("Anteil Plan:", M.anteil.map((x) => (x * 100).toFixed(1) + "%").join(" / "));
    M.szenarien.forEach((z) => console.log("  Endanteil", z.kurz.padEnd(12), "Alba", (z.anteil[M.jahre.length - 1] * 100).toFixed(1) + "%", "Konkurrenz", (z.wettbewerb[M.jahre.length - 1] * 100).toFixed(1) + "%"));
    console.log("Bass: p", M.bass.p, "q", M.bass.q, "s_max", M.bass.smax, "ε", M.bass.eps, "δ", M.bass.delta, "| Cost-Plus / Fleet / Predict:", ["g1", "g3", "g4"].map((g) => (M.phasen[g] >= 0 ? M.jahre[M.phasen[g]] : "–")).join(" / "), "| kurzfr. DB-opt.", Math.round(M.dbOptimalKurzfristig), "EUR");
    M.szenarien.forEach((s) => console.log(s.kurz.padEnd(12), "Pilot-Cash-Barwert", f(s.barwert / 1000), "T€ | All-in-Marge-Ziel", s.zielMargeJahr || `bis ${M.jahre[M.jahre.length - 1]} nicht erreicht`, "|"));
    M.szenarien.forEach((s) => console.log(s.kurz.padEnd(12), "MNSP", s.preise.map((x) => f(x)).join(" / "), "EUR | Absatz", s.vol.map((x) => f(x)).join(" / "), "| kum. T€", s.kum.map((x) => f(x / 1000)).join(" / "), "| BE", s.breakEvenJahr || `kein BE bis ${M.jahre[M.jahre.length - 1]}`));
    console.log("\nPrüfungen:");
    M.checks.forEach((c) => console.log((c.ok ? "  OK    " : "  WARN  ") + c.msg));
  }
} else {
  root.AlbaModell = { berechne, sensitivitaet };
}
})(this);

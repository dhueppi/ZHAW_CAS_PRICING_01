# LN2 v2 – Slidedoc aus zentralen Parametern

Alle Zahlen im Deck `LN2_AquaClean_Alba_Hotel_Preiskonzept_2026_v2.pptx` kommen aus **einer** Datei: `params.json`.

| Datei | Aufgabe |
|---|---|
| `params.json` | **Einzige Stelle für Eingabewerte** (Kosten, Preise, Volumen, Annahmen). Jeder Wert hat `wert`, `label` und `typ` (Fakt / Interne Angabe / Annahme). |
| `model.js` | Rechnet All-in-Kosten, Euro-MNSP, Basis- und Cost-Plus-Preise, MNSP-Schätzungen aus Onlinepreisankern, Featurepreise, Hotelnutzen, Pilot-Cashfall und Sensitivität. Enthält Konsistenzprüfungen. |
| `tool.html` | **Parameter-Tool im Browser**: alle Parameter mit Schiebereglern, alle Grafiken des Decks live, Konsistenzprüfungen, Änderungsliste, Export als SVG/PNG. Rechnet mit demselben `model.js`. |
| `gui_server.js` | Kleiner lokaler Server für das Tool (ohne Zusatzpakete). Ermöglicht «Speichern» (mit Backup `params.backup.json`) und «Speichern + Deck bauen». |
| `build_v2.js` | Baut das Deck und startet anschliessend den Geberit-PPTX- und PDF-Export. Alle Diagramme im PPTX sind native PowerPoint-Diagramme. Das Annahmenregister (Anhang A3) wird direkt aus `params.json` erzeugt. |
| `render_pdf.py` | Rendert dieselben Folien-Elemente direkt als PDF-Vektorseiten; das PPTX wird dabei weder eingelesen noch konvertiert. |

## Ablauf

```bash
cd grafiken/v2
npm install          # einmalig, installiert pptxgenjs
node model.js        # Kennzahlen anzeigen und Prüfungen laufen lassen
node build_v2.js     # schreibt PPTX, Geberit-PPTX und direkt gerenderte Geberit-PDF
```

Optional mit eigenem Ausgabepfad: `node build_v2.js /pfad/zum/deck.pptx`
Die gebrandeten Ausgaben liegen neben dem angegebenen PPTX: `*_Geberit_Design.pptx` und `*_Geberit_Design.pdf`.

## Parameter-Tool (GUI)

Das Tool zeigt die Parameter in Ebenen: **1 · Unsere Entscheide**, **2 · Kritische Annahmen** (nach Barwert-Wirkung sortiert), eingeklappte **Details** und separat die **Fakten** (`typ: Fakt`, mit Quelle, nicht anpassbar). Anhang A4 «Was muss stimmen?» zeigt die Sensitivität (±20 %) der kritischen Annahmen.

```bash
cd grafiken/v2
node gui_server.js        # oder: npm run gui
```

Dann **http://localhost:8080** im Browser öffnen.

- Optional: **★ Favoriten** – mit ☆/★ neben jedem Parameter eigene Abkürzungen setzen; «Speichern» schreibt die Auswahl als `_favoriten` in `params.json`.
- Darunter: alle übrigen Parameter nach Gruppen, mit Suche. Geänderte Werte sind gelb markiert; die Badges zeigen Fakt / Interne Angabe / Annahme.
- Rechts: Kennzahlen mit Veränderung zum gespeicherten Stand, Konsistenzprüfungen, alle Grafiken der Folien 2, 4–9 und Anhang A4.
- **Speichern** schreibt `params.json` (das alte File landet in `params.backup.json`). **Speichern + Deck bauen** erzeugt danach sofort das PowerPoint neu.
- Ohne Server (tool.html per Doppelklick): params.json über «params.json laden» wählen; Änderungen dann mit «params.json herunterladen» sichern und die Datei in `grafiken/v2` ersetzen.

**Erweitern:** Ein neuer Parameter in `params.json` (Format `{ "wert": …, "label": …, "typ": … }`) erscheint automatisch im Tool unter «Weitere Parameter». In `model.js` verwenden, dann ist er im Deck und im Tool wirksam. Für einen Schieberegler mit passendem Bereich den Eintrag in `GROUPS` oben in `tool.html` ergänzen; neue Grafiken analog zu den bestehenden Karten in `render()`.

## Aktuelle Preislogik

- `hotel_total_cost_eur` ist der All-in-Kostenwert für ein Hotel-Alba: EUR 250, fixe und variable Kosten sind bereits enthalten.
- `consumer_mnsp_eur` beträgt EUR 500. Daraus folgen 50 % Bruttomarge; der Cost-Plus-MNSP bleibt bei EUR 500.
- Der Hotel-Einführungs-MNSP beträgt EUR 350 (30 % unter dem Consumer-MNSP) und lässt EUR 100 je Gerät nach All-in-Kosten.
- Geberit-Preise im Modell sind Hersteller-MNSP in EUR. Nachgelagerte Handelsspannen und Endkundenpreise werden nicht berechnet.
- Für Preisanker wird ein beobachteter Onlinepreis durch `onlinepreis_mnsp_faktor` geteilt. Der Faktor 2 ist eine Annahme: Grosshandel und Installateur schlagen zusammen ungefähr nochmals einen MNSP auf.

## Generator-Fehlerdiagnose

Der aktuelle Generator erwartet `hotel_total_cost_eur`; `herstellkosten` ist ein veralteter Parametername und wird im aktuellen Modell nicht verwendet. Bei «Parameter fehlt in params.json: herstellkosten» läuft wahrscheinlich noch ein alter Generator oder eine alte Modellkopie. Server aus `grafiken/v2` starten und dort `npm run build` ausführen; nicht `params.backup.json` oder die v1-Skripte aus `grafiken/` verwenden.

## Absatzmodell: Bass-Diffusion («Create the Category», Folie 9)

Der Absatz ist kein Eingabewert mehr, sondern wird aus einem **Bass-Diffusionsmodell mit Wettbewerb** berechnet (Bass 1969; Generalized Bass Model; zwei Anbieter teilen ein Potenzial):

```
frei_t        = s_max − Alba_t−1 − Konkurrenz_t−1
ZB_t          = Referenzpreis · (1 + δ · (Alba + θ·Konkurrenz)/s_max)     (v. a. Albas eigene Referenzen)
frei_Alba     = s_max · min(1, (ZB_t / Preis_t)^ε) − Alba − Konkurrenz     (preisabhängiges Potenzial, Kalish 1985)
ΔAlba         = (p   + q · Alba/s_max)                 · frei_Alba · min(z_max, (Preis_t / ZB_t)^(−ε))
ΔKonkurrenz   = (p_W + q · (Konkurrenz + θ·Alba)/s_max) · frei
Absatz_t      = Alba_t × Zielsegment-Bäder pro Jahr (~30'000)
```

Jedes Preisszenario wird **eigenständig** gerechnet (Entweder-oder: Geberit fährt genau eine Strategie). Ein Preis über der Zahlungsbereitschaft bremst das Tempo **und** verkleinert das erreichbare Potenzial; ein Preis unter der Zahlungsbereitschaft beschleunigt, begrenzt auf `bass_preiseffekt_max` (×1.5).

Wer schneller Referenzen aufbaut, besetzt das Potenzial, bevor die Konkurrenz es holt (First-Mover). Ein hoher Einstiegspreis bremst Alba und überlässt der Konkurrenz den Markt – dauerhaft.

| Parameter | Bedeutung |
|---|---|
| `bass_p` | Innovatoren: Hotels, die ohne Vorbild kaufen (kalibriert auf ~100 Geräte im Pilotjahr) |
| `bass_q` | Imitatoren: Kauf wegen Referenzen – der eigentliche «Create the Category»-Effekt |
| `bass_smax` | Sättigung: maximaler Alba-Anteil (30 % = Hotelstars-Schwelle) |
| `bass_eps` | Preisreaktion der Diffusion (ε > 1 = elastisch) |
| `bass_delta` | Zahlungsbereitschaft wächst mit der Durchdringung, nicht mit dem Kalender |
| `bass_referenzpreis` | Preis, bei dem p und q unverändert wirken |
| `wettbewerb_p` | Konkurrenz gewinnt Hotels auch ohne Alba (TOTO, VitrA, Duravit …) |
| `wettbewerb_spillover` | θ: Anteil von Albas Kategorieaufbau, der der Konkurrenz zugutekommt |
| `risiko_faktor_imitation` | Risiko-Szenario: Referenzeffekt q × Faktor |

## Preisstrategie und Szenarien

- **Basis-Pricing / Penetration:** Hotel-Einführungs-MNSP EUR 350 für 2027–2028 (30 % unter Consumer-MNSP EUR 500).
- **Cost-Plus:** ab 2029 EUR 500. Rechnung: EUR 250 All-in-Kosten ÷ (1 − 50 % Bruttomarge).
- **Feature-Schritte:** Fleet ab 2031 und Predict ab 2033, jeweils nur nach bestandenem Gate; Feature-MNSP basieren auf dem modellierten Hotelnutzen.
- **Vergleichsszenarien:** Skimming folgt `szenario_skimming_preise`; der konstante Grundgerät-MNSP ist über `szenario_konstant_preis` unabhängig einstellbar (0 = Consumer-MNSP). Beide Preisverläufe werden gegen Penetration verglichen; Fixkostenlogik und Penetrationskosten bleiben unverändert.

Der Business Case ist ein **Pilot-Cashfall**. Die geplanten Folgeausgaben und bestehende PM-Kapazität sind nicht im Barwert enthalten. Sie werden im Ressourcenbudget separat ausgewiesen. Ergebniswerte sind daher kein vollständiger Roll-out-Barwert.

## Marktanker und MNSP-Schätzungen

Für Geberit iCon und die Wettbewerber liegen Online-/Händlerpreisbeobachtungen vor, aber keine verifizierten Wettbewerber-MNSP. `onlinepreis_mnsp_faktor` (aktuell 2) teilt den beobachteten Onlinepreis, um einen ungefähren MNSP zu schätzen. Annahme: Grosshandel und Installateur schlagen zusammen etwa nochmals einen MNSP auf. Die geschätzten Vergleichswerte sind als Annahmen gekennzeichnet und keine bestätigten Herstellerpreise.

## Was Eingabe und was Ergebnis ist

- **Eingaben:** All-in-Kosten, Consumer-MNSP, Einführungsrabatt, Onlinepreis-Faktor, Featurekosten und -nutzen, Marktannahmen, Gates und Programmkosten.
- **Abgeleitet:** Bruttomarge, Cost-Plus-MNSP, Einführungs-MNSP, iCon-/Peer-MNSP-Schätzungen, Absatz je Szenario, Gate-Zeitpunkte, Pilot-Cash-Barwerte und Sensitivitäten.
- Texte und Layout stehen in `build_v2.js`; Zahlen dort nicht direkt ändern. `params.json` ist die Quelle der Eingaben, `model.js` rechnet dieselbe Logik für Generator und Browser-Tool.
- Die eigenständigen v1-Skripte im Ordner `grafiken/` sind nicht Teil des v2-Generators.

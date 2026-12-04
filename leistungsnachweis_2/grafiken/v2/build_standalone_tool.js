const fs = require("fs");
const path = require("path");

const dir = __dirname;
const template = fs.readFileSync(path.join(dir, "tool.html"), "utf8");
const model = fs.readFileSync(path.join(dir, "model.js"), "utf8");
const params = JSON.parse(fs.readFileSync(path.join(dir, "params.json"), "utf8"));
const output = path.join(dir, "AquaClean_Alba_Parameter_Simulator.html");

function replaceOnce(text, pattern, replacement, label) {
  const matches = text.match(pattern);
  if (!matches || matches.length !== 1) throw new Error(`Could not uniquely replace ${label}`);
  return text.replace(pattern, replacement);
}

function replaceBetween(text, start, end, replacement, label) {
  const a = text.indexOf(start);
  const b = text.indexOf(end, a + start.length);
  if (a < 0 || b < 0) throw new Error(`Could not locate ${label}`);
  return text.slice(0, a) + replacement + text.slice(b);
}

let html = template;
html = replaceOnce(html, /<script src="model\.js"><\/script>/, `<script>\n${model}\n</script>`, "model script");
html = replaceOnce(html, /"use strict";/, `"use strict";\nconst DEFAULT_PARAMS = ${JSON.stringify(params).replace(/</g, "\\u003c")};`, "embedded parameters");
html = replaceOnce(
  html,
  /  <button id="btnLoad"[\s\S]*?  <input type="file" id="file" accept="\.json,application\/json" hidden>\n/,
  "",
  "import/export controls",
);
html = html.replace(/<span class="dl"><\/span>/g, "");
html = replaceOnce(html, /  const fav = \(Array\.isArray\(P\._favoriten\)[^\n]*\n/, "  const fav = [];\n", "favorite state");
html = replaceOnce(html, /      const isF = fav\.includes\(key\);\n/, "", "favorite control state");
html = replaceOnce(
  html,
  /      div\.innerHTML = `[\s\S]*?<\/label>`;\n      div\.querySelector\("\.star"\)\.onclick = \(e\) => \{[\s\S]*?\n      \};/,
  '      div.innerHTML = `<label title="${esc(P[key].herleitung || "")}"><span>${esc(P[key].label || key)}</span><span class="typ ${esc(typ)}">${esc(typ)}</span></label>`;',
  "favorite controls",
);
html = replaceBetween(html, '<div id="overlay">', '<div id="toast"></div>', "", "server/import overlay");
html = replaceBetween(
  html,
  "async function init() {",
  "function start(json, msg) {",
  `function init() {\n  start(DEFAULT_PARAMS, "Offline-Simulation · alle Werte lokal im Browser");\n}\n`,
  "server-backed initialization",
);
html = replaceBetween(html, "function loadFile(file) {", "// ======================= Eingabefelder", "// ======================= Eingabefelder", "file import function");
html = html.replace('  $("overlay").style.display = "none";\n', "");
html = html.replace('  $("btnSave").disabled = !SERVER; $("btnBuild").disabled = !SERVER;\n', "");
html = html.replace('let SERVER = false;\n', "");
html = html.replace("«Speichern» übernimmt die Auswahl in params.json.", "Favorit gilt nur bis zum Schliessen dieser Datei.");
html = replaceBetween(
  html,
  "// ======================= Export, Speichern, Bauen =======================",
  "</script>",
  `// Keine Import-, Export-, Speicher- oder Build-Funktionen in der Abgabeversion.
function toast(msg, ms = 5000) {
  const el = $("toast");
  el.textContent = msg;
  el.style.display = "block";
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.style.display = "none"), ms);
}
init();
`,
  "server and export actions",
);
html = html.replace("<span class=\"status\" id=\"status\">lädt …</span>", '<span class="status" id="status">lädt …</span>');

for (const forbidden of [
  /<script src=/i,
  /\bfetch\s*\(/,
  /type="file"/i,
  /FileReader/,
  /btnBuild|btnSave|btnDownload|btnLoad|btnReset/,
  /class="star"/,
  /<span class="dl">/,
]) {
  if (forbidden.test(html)) throw new Error(`Standalone output still contains unsupported feature: ${forbidden}`);
}

const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)];
if (scripts.length !== 2) throw new Error(`Expected two inline scripts, found ${scripts.length}`);
for (const [, code] of scripts) new Function(code);

fs.writeFileSync(output, html);
console.log(`Standalone simulator written: ${output}`);

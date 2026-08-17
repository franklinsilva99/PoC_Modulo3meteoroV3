const fs = require("fs");
const path = require("path");

const raw = fs.readFileSync(path.join(__dirname, "Estaciones.json"), "utf-8");
const data = JSON.parse(raw);

// Tipo labels
const TIPO_LABELS = {
  "A": "Automática",
  "C": "Convencional",
  "CO": "Convencional",
  "CP": "Convencional Principal",
  "CO - EMA": "Convencional / EMA",
  "CO-EMA": "Convencional / EMA",
  "C-CO": "Convencional",
  "C-MAP": "Convencional / MAP",
  "EMA": "Automática (EMA)",
  "EAMA": "Agrometeorológica Automática",
  "MAP": "Agrícola Principal (MAP)",
  "PE": "Pluviométrica Especial",
  "PLU": "Pluviométrica",
  "CO ": "Convencional"
};

function titleCase(s) {
  if (!s) return s;
  const lower = ["de", "del", "la", "las", "los", "y", "el"];
  return String(s).trim().split(/\s+/).map(function (w, i) {
    const lw = w.toLowerCase();
    if (i > 0 && lower.indexOf(lw) >= 0) return lw;
    return lw.charAt(0).toUpperCase() + lw.slice(1);
  }).join(" ");
}

// Normalizes names: underscores → spaces and collapses whitespace.
function normalizeText(s) {
  if (!s) return s;
  return String(s).replace(/_/g, " ").replace(/\s+/g, " ").trim();
}

// Fixes common missing accents (applied after titleCase).
function fixAccents(s) {
  if (!s) return s;
  return String(s)
    .replace(/\bMartin\b/g, "Martín")
    .replace(/\bRamon\b/g, "Ramón")
    .replace(/\bHuanuco\b/g, "Huánuco")
    .replace(/\bJunin\b/g, "Junín")
    .replace(/\bApurimac\b/g, "Apurímac")
    .replace(/\bMaranon\b/g, "Marañón")
    .replace(/\bAncash\b/g, "Áncash");
}

// Parses a coordinate that may be decimal or DMS.
// Peru is entirely in the S/W hemisphere, so when no direction letter
// is present the value is assumed negative (lat: S, lon: O).
function parseDMS(dms) {
  if (typeof dms !== "string") {
    const n = parseFloat(dms);
    return isNaN(n) ? 0 : n;
  }
  const t = dms.trim();
  // Decimal strings like "-12.07053"
  if (/^-?\d+(\.\d+)?$/.test(t)) {
    return parseFloat(t);
  }
  // DMS with optional direction and seconds marker ('' or ")
  const m = t.match(/^\s*(\d{1,2})\s*°\s*(\d{1,2})\s*'?\s*([\d.]*)\s*(?:''|")?\s*([NSOE])?\s*$/i);
  if (m) {
    const deg = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    const sec = parseFloat(m[3]) || 0;
    const dir = (m[4] || "").toUpperCase();
    let decimal = deg + min / 60 + sec / 3600;
    if (dir === "N" || dir === "E") decimal = decimal;
    else decimal = -decimal; // S, O, or no direction -> negative (Peru)
    return Math.round(decimal * 1e6) / 1e6;
  }
  // Fallback: leading number only
  const num = parseFloat(t);
  return isNaN(num) ? 0 : num;
}

// Swaps lat/lon when lat is out of range but lon is plausible.
function fixCoords(lat, lon, name) {
  if (Math.abs(lat) > 90 && Math.abs(lon) <= 90) {
    console.warn(`[warn] ${name}: lat/lon invertidas, intercambiando (${lat}, ${lon})`);
    return { lat: lon, lon: lat };
  }
  return { lat, lon };
}

// Group by DZ (header rows carry the first station of the group)
const dzData = {};
const dzOrder = [];
let currentDZ = null;

// Id helpers: guarantee unique, non-empty ids
const usedIds = {};
let syntheticCounter = 0;

function makeId(row) {
  let id = String(
    (row["CÓDIGO"] !== undefined && row["CÓDIGO"] !== null && row["CÓDIGO"] !== "")
      ? row["CÓDIGO"]
      : (row["CÓDIGO ANTERIOR"] !== undefined && row["CÓDIGO ANTERIOR"] !== null && row["CÓDIGO ANTERIOR"] !== "")
        ? row["CÓDIGO ANTERIOR"]
        : ""
  ).replace(/^#/, "").trim();
  if (!id) id = "SIN-" + (++syntheticCounter);
  if (usedIds[id]) {
    let n = 2;
    while (usedIds[id + "-" + n]) n++;
    id = id + "-" + n;
  }
  usedIds[id] = true;
  return id;
}

for (const row of data) {
  if (row.__EMPTY) {
    currentDZ = row.__EMPTY;
    if (!dzData[currentDZ]) {
      dzData[currentDZ] = [];
      dzOrder.push(currentDZ);
    }
  }
  if (!currentDZ) continue;
  if (!row["ESTACIÓN"]) continue; // skip rows without station (pure separators)

  let lat = parseDMS(row.LATITUD);
  let lon = parseDMS(row.LONGITUD);
  const fixed = fixCoords(lat, lon, row["ESTACIÓN"]);
  lat = fixed.lat;
  lon = fixed.lon;

  const tipo = (row.TIPO || "").trim();
  const tipoLabel = TIPO_LABELS[row.TIPO] || tipo;

  dzData[currentDZ].push({
    id: makeId(row),
    name: fixAccents(titleCase(normalizeText(row["ESTACIÓN"]))),
    depto: fixAccents(titleCase(normalizeText(row.DEPARTAMENTO))),
    provincia: fixAccents(titleCase(normalizeText(row.PROVINCIA))),
    tipo: tipo,
    tipoLabel: tipoLabel,
    alt: (Number(row["ALTITUD (m)"]) || 0),
    lat: lat,
    lon: lon
  });
}

// Generate JS output
let js = "var CATALOGO_ESTACIONES = {\n";

for (let i = 0; i < dzOrder.length; i++) {
  const dz = dzOrder[i];
  const stations = dzData[dz];
  js += `  "${dz}": [\n`;
  for (let j = 0; j < stations.length; j++) {
    const s = stations[j];
    js += `    {id:"${s.id}",name:"${s.name}",depto:"${s.depto}",provincia:"${s.provincia}",tipo:"${s.tipo}",tipoLabel:"${s.tipoLabel}",alt:${s.alt},lat:${s.lat},lon:${s.lon}}`;
    if (j < stations.length - 1) js += ",";
    js += "\n";
  }
  js += "  ]";
  if (i < dzOrder.length - 1) js += ",";
  js += "\n";
}
js += "};\n\n";

// TIPO_LABELS export
js += "var TIPO_LABELS = {\n";
const tlKeys = Object.keys(TIPO_LABELS).filter(k => k !== "CO ");
for (let i = 0; i < tlKeys.length; i++) {
  js += `  "${tlKeys[i]}":"${TIPO_LABELS[tlKeys[i]]}"`;
  if (i < tlKeys.length - 1) js += ",";
  js += "\n";
}
js += "};\n\n";

// DZ to sector mapping and summary (dedup deptos case-insensitively)
js += "// DZ order and counts\n";
js += "var DZ_MAP = [\n";
for (const dz of dzOrder) {
  const seen = new Set();
  const deptos = [];
  for (const s of dzData[dz]) {
    if (!s.depto) continue;
    const key = s.depto.trim().toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      deptos.push(s.depto.trim());
    }
  }
  js += `  {dz:"${dz}",count:${dzData[dz].length},deptos:[${deptos.map(d => `"${d}"`).join(",")}]},\n`;
}
js += "];\n";

const outPath = path.join(__dirname, "catalogo_data.js");
fs.writeFileSync(outPath, js, "utf-8");
console.log(`Generated ${outPath}`);
console.log(`Total DZ groups: ${dzOrder.length}`);
const total = dzOrder.reduce((a, dz) => a + dzData[dz].length, 0);
console.log(`Total stations: ${total}`);

// Also print DZ 08 summary
console.log("\n=== DZ 08 detail ===");
for (const s of dzData["DZ 08"]) {
  console.log(`${s.name} | ${s.provincia} | ${s.tipo} | ${s.alt}msnm | ${s.lat}, ${s.lon}`);
}

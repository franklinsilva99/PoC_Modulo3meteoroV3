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

function parseDMS(dms) {
  if (typeof dms !== "string") {
    const n = parseFloat(dms);
    return isNaN(n) ? 0 : n;
  }
  // Handle decimal strings like "-12.07053"
  if (/^-?\d+\.?\d*$/.test(dms.trim())) {
    return parseFloat(dms);
  }
  // Handle DMS format: "3°47'11.62''S" or "73°17'35.70''O"
  const match = dms.match(/(\d+)°(\d+)'([\d.]+)''\s*([NSOE])/);
  if (!match) {
    // Try without direction (just degrees)
    const num = parseFloat(dms);
    return isNaN(num) ? 0 : num;
  }
  const deg = parseInt(match[1]);
  const min = parseInt(match[2]);
  const sec = parseFloat(match[3]);
  const dir = match[4].trim();
  let decimal = deg + min / 60 + sec / 3600;
  if (dir === "S" || dir === "O") decimal = -decimal;
  return Math.round(decimal * 1e6) / 1e6;
}

// Group by DZ
const dzData = {};
const dzOrder = [];
let currentDZ = null;

for (const row of data) {
  if (row.__EMPTY) {
    currentDZ = row.__EMPTY;
    if (!dzData[currentDZ]) {
      dzData[currentDZ] = [];
      dzOrder.push(currentDZ);
    }
  }
  if (!currentDZ) continue;
  if (row.__EMPTY) continue; // skip header-only rows

  const lat = parseDMS(row.LATITUD);
  const lon = parseDMS(row.LONGITUD);
  const tipo = (row.TIPO || "").trim();
  const tipoLabel = TIPO_LABELS[row.TIPO] || tipo;

  dzData[currentDZ].push({
    id: String(row["CÓDIGO"] || row["CÓDIGO ANTERIOR"] || "").replace(/^#/, ""),
    name: row["ESTACIÓN"],
    depto: row.DEPARTAMENTO,
    provincia: row.PROVINCIA,
    tipo: tipo,
    tipoLabel: tipoLabel,
    alt: row["ALTITUD (m)"],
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

// DZ to sector mapping and summary
js += "// DZ order and counts\n";
js += "var DZ_MAP = [\n";
for (const dz of dzOrder) {
  const deptos = [...new Set(dzData[dz].map(s => s.depto).filter(Boolean))];
  js += `  {dz:"${dz}",count:${dzData[dz].length},deptos:[${deptos.map(d => `"${d}"`).join(",")}]},\n`;
}
js += "];\n";

const outPath = path.join(__dirname, "catalogo_data.js");
fs.writeFileSync(outPath, js, "utf-8");
console.log(`Generated ${outPath}`);
console.log(`Total DZ groups: ${dzOrder.length}`);
console.log(`Total stations: ${data.filter(r => !r.__EMPTY && r["ESTACIÓN"]).length}`);

// Also print DZ 08 summary
console.log("\n=== DZ 08 detail ===");
for (const s of dzData["DZ 08"]) {
  console.log(`${s.name} | ${s.provincia} | ${s.tipo} | ${s.alt}msnm | ${s.lat}, ${s.lon}`);
}

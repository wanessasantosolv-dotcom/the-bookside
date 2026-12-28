// Auditoria de design: conta o que foge da especificação (docs: "the bookside: especificação de design").
//   npm run design:auditar            mostra as contagens e falha se alguma PIORAR em relação à linha de base
//   npm run design:auditar -- --gravar  grava a linha de base atual (use depois de melhorar algo)
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const RAIZ = new URL("../src", import.meta.url).pathname;
const BASE = new URL("./design-baseline.json", import.meta.url).pathname;

function arquivos(dir) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) saida.push(...arquivos(p));
    else if ([".tsx", ".ts", ".css"].includes(extname(p))) saida.push(p);
  }
  return saida;
}

const ESCALA_ESPACO = new Set(["0", "1", "2", "3", "4", "5", "6", "8", "10", "12", "16", "20", "px", "auto", "full"]);
const TAMANHOS_TEXTO = new Set([11, 12, 13, 15, 16, 17, 20, 22, 28, 34, 48]);
const RE_ESPACO = /(?<![\w-])-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y)-(\d+(?:\.\d+)?)(?![\w.[-])/g;
const RE_ESPACO_SOLTO = /(?<![\w-])-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[(\d+(?:\.\d+)?)px\]/g;
const RE_TEXTO_PX = /text-\[(\d+(?:\.\d+)?)px\]/g;
const RE_RAIO_SOLTO = /rounded(?:-[a-z]{1,2})?-\[[^\]]+\]/g;
const RE_BREAKPOINT = /(?<![\w-])(md|xl|2xl):/g;
const RE_ALTURA_CURTA = /(?<![\w-])(?:min-h|h|size)-(8|9|10)(?![\w.[-])/g;

const metricas = {
  "espaçamento fora da escala (classes numéricas)": 0,
  "espaçamento solto entre colchetes fora de múltiplos de 4": 0,
  "texto abaixo de 11px": 0,
  "tamanho de texto fora da escala": 0,
  "raio solto entre colchetes": 0,
  "breakpoint md:/xl:/2xl:": 0,
  "controle com altura de 32 a 40 (h/min-h/size 8, 9, 10)": 0,
};

for (const arq of arquivos(RAIZ)) {
  const txt = readFileSync(arq, "utf8");
  if (arq.endsWith(".css")) continue;
  for (const m of txt.matchAll(RE_ESPACO)) if (!ESCALA_ESPACO.has(m[1])) metricas["espaçamento fora da escala (classes numéricas)"]++;
  for (const m of txt.matchAll(RE_ESPACO_SOLTO)) if (Number(m[1]) % 4 !== 0) metricas["espaçamento solto entre colchetes fora de múltiplos de 4"]++;
  for (const m of txt.matchAll(RE_TEXTO_PX)) {
    const n = Number(m[1]);
    if (n < 11) metricas["texto abaixo de 11px"]++;
    else if (!TAMANHOS_TEXTO.has(n)) metricas["tamanho de texto fora da escala"]++;
  }
  metricas["raio solto entre colchetes"] += (txt.match(RE_RAIO_SOLTO) ?? []).length;
  metricas["breakpoint md:/xl:/2xl:"] += (txt.match(RE_BREAKPOINT) ?? []).length;
  metricas["controle com altura de 32 a 40 (h/min-h/size 8, 9, 10)"] += (txt.match(RE_ALTURA_CURTA) ?? []).length;
}

if (process.argv.includes("--gravar")) {
  writeFileSync(BASE, JSON.stringify(metricas, null, 2) + "\n");
  console.log("Linha de base gravada em scripts/design-baseline.json");
  process.exit(0);
}

const base = existsSync(BASE) ? JSON.parse(readFileSync(BASE, "utf8")) : null;
let piorou = false;
for (const [nome, valor] of Object.entries(metricas)) {
  const antes = base?.[nome];
  const marca = antes == null ? "" : valor > antes ? `  ▲ piorou (era ${antes})` : valor < antes ? `  ▼ melhorou (era ${antes})` : "";
  if (antes != null && valor > antes) piorou = true;
  console.log(`${String(valor).padStart(6)}  ${nome}${marca}`);
}
if (piorou) {
  console.error("\nA especificação de design piorou em algum item. Use a escala do documento ou, se foi proposital, rode com --gravar.");
  process.exit(1);
}

const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ler = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
test("a abertura pertence ao layout raiz, não às páginas internas",()=>{
 const layout=ler("src/app/layout.tsx");
 assert.equal((layout.match(/<AberturaApp\s*\/>/g)||[]).length,1);
 assert.ok(!require("node:fs").existsSync("src/app/loading.tsx"),"sem tela vazia entre uma tela e outra");
});
test("a saída depende da disponibilidade inicial e tem limite de espera",()=>{
 const s=ler("src/components/AberturaApp.tsx");
 assert.match(s,/const MAXIMO = 4200/);
 assert.match(s,/limite \|\| \(esperaMinima && hidratado && estado !== "carregando"\)/);
 assert.match(s,/if \(terminou\) return null/);
 assert.match(s,/prefers-reduced-motion/);
});
test("a animação usa a marca do app e respeita a acessibilidade",()=>{
 const css=ler("src/components/AberturaApp.module.css");
 assert.match(css,/wordmark-creme-base\.png/);
 assert.match(css,/wordmark-creme-estrela\.png/);
 assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
 assert.match(css,/@keyframes brilhar/);
 assert.match(css,/visibility: hidden; pointer-events: none/);
 assert.match(ler("src/components/AberturaApp.tsx"),/role="status" aria-live="polite"/);
});

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const fonte = readFileSync(new URL('../src/lib/catalogo-identificadores.ts', import.meta.url), 'utf8');
const mod = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(fonte)).toString('base64'));
const { identificadorDeBusca, mesmaEdicao, reunirEdicoes } = mod;
assert.deepEqual(identificadorDeBusca('B085YD4VVT'), { tipo: 'asin', valor: 'B085YD4VVT' });
assert.deepEqual(identificadorDeBusca('https://www.amazon.com.br/A-Mangueira/dp/B085YD4VVT/ref=abc'), { tipo: 'asin', valor: 'B085YD4VVT' });
assert.deepEqual(identificadorDeBusca('isbn:978-0-306-40615-7'), { tipo: 'isbn', valor: '9780306406157' });
assert.equal(identificadorDeBusca('A Mangueira do Bombeiro'), undefined);
assert.equal(identificadorDeBusca('1984'), undefined);
const a = { id: 'a', titulo: 'A Mangueira do Bombeiro', autor: 'Julian Clearwater', asin: 'B085YD4VVT', ano: 2020, paginas: 73, capa: 'capa' };
const b = { id: 'b', titulo: 'A Mangueira do Bombeiro: Romance', autor: 'Julian Clarwater', asin: 'B085YD4VVT', ano: 2020, paginas: 96, sinopse: 'sinopse' };
assert.equal(mesmaEdicao(a,b), true);
assert.equal(mesmaEdicao({...a, asin: undefined},{...b, asin: undefined}), false);
assert.equal(mesmaEdicao({...a, asin: undefined},{...b, asin: undefined, paginas: 73}), true);
assert.equal(mesmaEdicao(a,{...b, asin: 'B000000001'}), false);
assert.equal(mesmaEdicao({...a, isbn:'0306406152'},{...b, isbn:'9780306406157'}), true);
assert.equal(mesmaEdicao({...a, isbn:'9780306406157'},{...b, isbn:'9780306406158'}), false);
assert.equal(mesmaEdicao(a, {...b, asin:undefined, paginas:73, autor:'Maria Clarwater'}), false);
assert.deepEqual(reunirEdicoes([a,b], l=>l.capa?10:1), [{...a,sinopse:'sinopse', capaGrande:undefined, isbn:undefined, idioma:undefined, editora:undefined, genero:undefined, categorias:undefined}]);
// Mocks: valida os contratos e a degradação sem credenciais, sem chamar serviços externos.
const route = readFileSync(new URL('../src/app/api/catalogo-extra/route.ts', import.meta.url), 'utf8');
const stub = route.replace(/import \{ NextResponse, type NextRequest \} from "next\/server";/, 'const NextResponse = { json: (data, opts) => ({data,...opts}) };').replace(/import \{ identificadorDeBusca \} from "@\/lib\/catalogo-identificadores";/, 'const { identificadorDeBusca } = globalThis.__ident;');
globalThis.__ident = mod;
const { GET } = await import('data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(stub)).toString('base64'));
const original = globalThis.fetch;
const token = process.env.HARDCOVER_API_TOKEN;
const req = q => ({ nextUrl: new URL('https://bookside.invalid/api/catalogo-extra?q='+encodeURIComponent(q)) });
try {
  delete process.env.HARDCOVER_API_TOKEN;
  globalThis.fetch = async (url) => {
    if (String(url).includes('archive.org')) return new Response(JSON.stringify({response:{docs:[{identifier:'livro-1',title:'Livro',creator:['Autora'],description:'<b>Descrição</b>',year:2020,language:'por'}]}}));
    assert.match(String(url), /brasilapi/);
    return new Response(JSON.stringify({title:'Livro',authors:['Autora'],page_count:120,synopsis:'Descrição'}));
  };
  const r = await GET(req('9780306406157'));
  assert.equal(r.status,200); assert.equal(r.data.livros.length,2); assert.equal(r.data.livros[0].idioma,'pt'); assert.equal(r.data.livros[1].isbn,'9780306406157');
  globalThis.fetch = async () => { throw new Error('timeout'); };
  const offline = await GET(req('Livro')); assert.equal(offline.status,502); assert.equal(offline.headers['Cache-Control'],'no-store');
  process.env.HARDCOVER_API_TOKEN = 'mock-token';
  globalThis.fetch = async (url,opts) => {
    if (String(url).includes('archive.org')) throw new Error('timeout');
    assert.equal(opts.headers.Authorization,'Bearer mock-token');
    return new Response(JSON.stringify({data:{search:{results:{hits:[{document:{id:1,title:'Livro indie',author_names:['Autora'],image:{url:'https://example.org/capa.jpg'}}}]}}}}));
  };
  const hc = await GET(req('Livro indie')); assert.equal(hc.status,200); assert.equal(hc.data.livros[0].id,'hc-1'); assert.equal(hc.data.incompleta,true);
} finally {
  globalThis.fetch = original; delete globalThis.__ident;
  if (token === undefined) delete process.env.HARDCOVER_API_TOKEN; else process.env.HARDCOVER_API_TOKEN = token;
}
console.log('Catálogo extra: testes passaram (mocks, identificadores e duplicidades).');

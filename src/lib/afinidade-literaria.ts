/** Motor puro de afinidade: sinais explícitos valem mais que frequência de leitura. */
export type Grupo = "parecidos" | "temas" | "autores" | "leitores" | "lancamentos" | "descobertas";
export const PESOS: Record<Grupo, number> = { parecidos: 35, temas: 25, autores: 15, leitores: 10, lancamentos: 10, descobertas: 5 };

export type Sinais = { id: string; titulo: string; autor: string; genero?: string; categorias?: string[]; classificacao?: { genero: string; secundarios?: string[]; tags?: string[] }; sensacoes?: string[]; nota?: number; amei?: boolean; reacao?: string; status?: string; recomendaria?: string; releria?: string };
export type CandidatoAfinidade = Sinais & { grupo?: Grupo; motivo: string; notaApp?: number; avaliacoesApp?: number; avaliacao?: { media: number; total: number }; sinopse?: string; capa?: string; afinidadeSocial?: number };
export const normal = (s: string) => (typeof s === "string" ? s : "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const genericos = new Set(["fiction", "fiction general", "ficcao", "ficcao geral", "general", "literatura", "literature", "livros", "books"]);
const aliases: Record<string,string> = { fantasy:"fantasia", "science fiction":"ficcao cientifica", "thrillers":"suspense", thriller:"suspense", mystery:"misterio", "mystery detective":"misterio", horror:"terror", poetry:"poesia", biography:"biografia", classics:"classicos", "family life":"historias de familia", "literary fiction":"ficcao literaria", "romance contemporary":"romance contemporaneo", "brazilian literature":"literatura brasileira", "historical fiction":"ficcao historica", "historical":"ficcao historica" };
export function chaveTema(s: string) { const n=normal(s); return aliases[n] ?? n; }
export function temas(l: Pick<Sinais,"genero"|"categorias"|"classificacao">): string[] {
  const valores = l.classificacao?.genero ? [l.classificacao.genero, ...(l.classificacao.secundarios ?? []), ...(l.classificacao.tags ?? [])] : [l.genero ?? "", ...(Array.isArray(l.categorias) ? l.categorias : []).filter(c=>typeof c==="string").flatMap(c => [c, ...c.split(/[\/>]/)])];
  return [...new Set(valores.map(chaveTema).filter(v => v && !genericos.has(v) && v.length < 65 && !/\d|https|isbn/.test(v)))];
}
export const generico = (s: string) => !normal(s) || genericos.has(normal(s));
export function gosto(l: Sinais, favoritos: readonly string[]): number {
  if (l.status === "abandonado" || l.reacao === "nao" || l.reacao === "abandonei" || (l.nota != null && l.nota <= 2)) return -4;
  if (favoritos.includes(l.id) || l.amei || l.reacao === "favoritado") return 7;
  if (l.reacao === "adorei" || (l.nota ?? 0) >= 4.5 || l.releria === "sim") return 5;
  if ((l.nota ?? 0) >= 4 || l.recomendaria === "sim") return 4;
  if (l.reacao === "gostei" || (l.nota ?? 0) >= 3.5) return 2;
  return l.status === "lido" ? 0.6 : 0.15;
}
export function perfilAfinidade(livros: Sinais[], favoritos: string[], gostos: string[], pulados: Sinais[] = []) {
  const pontos = new Map<string,number>(), autores = new Map<string,number>();
  const adicionar = (mapa: Map<string,number>, k: string, p: number) => { if(k) mapa.set(k,(mapa.get(k) ?? 0)+p); };
  for (const g of gostos) if (!generico(g)) adicionar(pontos,chaveTema(g),3);
  for (const l of livros) {
    const p = gosto(l,favoritos);
    for(const t of temas(l)) adicionar(pontos,t,p);
    adicionar(autores,normal(l.autor),p);
  }
  // Passar é um sinal fraco, não uma rejeição de todo um gênero.
  for (const l of pulados) for(const t of temas(l)) adicionar(pontos,t,-0.6);
  const queridos = livros.filter(l=>gosto(l,favoritos)>=4).sort((a,b)=>gosto(b,favoritos)-gosto(a,favoritos));
  const prioritarios=[...pontos].filter(([,p])=>p>0).sort((a,b)=>b[1]-a[1]).map(([g])=>g);
  return { pontos, autores, queridos, prioritarios };
}
export function ordenarAfinidade<T extends CandidatoAfinidade>(lista: T[], perfil: ReturnType<typeof perfilAfinidade>, max=30): T[] {
  const maior=Math.max(4,...perfil.pontos.values()), maiorAutor=Math.max(5,...perfil.autores.values());
  const base: Record<Grupo,number> = { parecidos:27, temas:18, autores:22, leitores:18, lancamentos:10, descobertas:0 };
  const pontuar=(l:T)=>{
    const afin=temas(l).map(t=>(perfil.pontos.get(t)??0)/maior);
    const positivas=afin.filter(x=>x>0).sort((a,b)=>b-a);
    const negativas=afin.filter(x=>x<0);
    const autor=(perfil.autores.get(normal(l.autor))??0)/maiorAutor;
    const qualidade=l.avaliacao?.total ? (l.avaliacao.media-3.5)*Math.min(3,Math.log2(l.avaliacao.total+1)) : l.avaliacoesApp ? ((l.notaApp??3.5)-3.5)*2 : 0;
    return base[l.grupo??"descobertas"] + 28*(positivas[0]??0)+10*(positivas[1]??0)+18*autor+12*(l.afinidadeSocial??0)-18*Math.abs(Math.min(0,...negativas))+qualidade+(l.sinopse?1:0);
  };
  const grupos=Object.keys(PESOS) as Grupo[];
  const filas=new Map(grupos.map(g=>[g,[] as T[]]));
  const vistos=new Set<string>();
  for(const l of [...lista].sort((a,b)=>pontuar(b)-pontuar(a))) {
    const k=normal(l.titulo); if(vistos.has(k)) continue; vistos.add(k);
    filas.get(l.grupo??"descobertas")!.push(l);
  }
  const usados=new Map<Grupo,number>(), porAutor=new Map<string,number>(), saida:T[]=[];
  while(saida.length<max) {
    const disponiveis=grupos.filter(g=>filas.get(g)!.length);
    if(!disponiveis.length) break;
    // Distribuição alvo, com redistribuição quando uma fonte não responde.
    const pesoTotal=disponiveis.reduce((n,g)=>n+PESOS[g],0);
    const grupo=disponiveis.sort((a,b)=> ((PESOS[b]/pesoTotal)*(saida.length+1)-(usados.get(b)??0))-((PESOS[a]/pesoTotal)*(saida.length+1)-(usados.get(a)??0)))[0];
    const fila=filas.get(grupo)!;
    const i=fila.findIndex(l=>(porAutor.get(normal(l.autor))??0)<2);
    const [l]=fila.splice(i<0?0:i,1);
    saida.push(l); usados.set(grupo,(usados.get(grupo)??0)+1);
    const a=normal(l.autor);porAutor.set(a,(porAutor.get(a)??0)+1);
  }
  return saida;
}
/** Confere que a edição retornada pela busca é a obra pedida, não só o primeiro resultado. */
export function mesmaObra(a: {titulo:string;autor:string}, b: {titulo:string;autor:string}) {
  const titulo=(s:string)=>normal(s.split(":")[0]).replace(/^(o|a|os|as|um|uma) /,"");
  const autor=(s:string)=>normal(s).split(" ").filter(Boolean);
  const aa=autor(a.autor), bb=autor(b.autor);
  return titulo(a.titulo)===titulo(b.titulo) && aa.length>0 && bb.length>0 && aa.at(-1)===bb.at(-1) && (aa.length===1 || bb.length===1 || aa[0]===bb[0]);
}

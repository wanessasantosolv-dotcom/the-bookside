import { diaDaData } from "@/lib/datas";
import { concluidasNoAno, fimDaLeitura, leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { diasDeLeitura, generoDoLivro, paginasDoLivro } from "@/lib/numeros";
import type { LivroSalvo, Perfil } from "@/lib/perfil-store";

/*
 * As conquistas: chegam sozinhas, conforme a pessoa lê. Cada selo tem um
 * critério (calculado com o que já está na estante) e os selos de um mesmo
 * assunto formam uma série, com níveis. O que foi ganho fica registrado no
 * perfil (`selosLiterarios`).
 */

/** o desenho do selo (ver SeloConquista) */
export type TrilhaId = "livros" | "paginas" | "seguidos" | "paises" | "tijolo" | "maratona" | "resenhas" | "generos" | "foco" | "meta" | "amigos";

type Entrada = {
  livros: LivroSalvo[];
  meta: number | null;
  /** país de cada autoria (chave: autor em minúsculas) */
  paises?: Record<string, { nome: string } | null>;
  /** leituras juntas terminadas (só no próprio perfil) */
  juntas?: number;
  /** Uma entrada por leitura conjunta concluída, inclusive quando o livro se repete. */
  livrosJuntos?: LivroSalvo[];
  social?: { clubes: number; criados: number; coreads: number };
  perfil?: Pick<Perfil, "favoritos" | "estantesProprias" | "bookside" | "gostos" | "caderno"> & Partial<Pick<Perfil, "cartaLiteraria" | "metaAno" | "metasPorAno">>;
};

const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
const chaveAutor = (l: LivroSalvo) => l.autor?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
const genero = (l: LivroSalvo) => normalizar(generoDoLivro(l) ?? "");
const generoEspecifico = (l: LivroSalvo) => !["","ficcao geral","literatura"].includes(genero(l));
const gruposGenero: Record<string,string[]> = {
  fantasia: ["fantasia","fantasia epica","fantasia urbana","fantasia sombria"],
  romance: ["romance","comedia romantica","romance historico","romance paranormal","romance sombrio","romance contemporaneo","chick lit","romance bissexual","romance gay","romance safico"],
  "ficcao cientifica": ["ficcao cientifica","space opera","cyberpunk","ficcao distopica"],
  poesia: ["poesia","poesia brasileira"],
  biografia: ["biografia","autobiografia"],
  suspense: ["suspense","suspense psicologico","misterio","policial","crime"],
};
const PAISES_POR_GRUPO = {
  americaLatina: "AR BO BR CL CO CR CU DO EC SV GT HT HN MX NI PA PY PE UY VE",
  africa: "DZ AO BJ BW BF BI CV CM CF TD KM CG CD DJ EG GQ ER SZ ET GA GM GH GN GW CI KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW",
  asia: "AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP KR OM PK PS PH QA SA SG LK SY TJ TH TL TR TM AE UZ VN YE",
  europa: "AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA",
  americaNorte: "AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US",
  americaSul: "AR BO BR CL CO EC GY PY PE SR UY VE",
  oceania: "AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU",
  lusofonos: "AO BR CV GW MZ PT ST TL GQ",
};
/** em quantos continentes esses países ficam (as Américas contam duas vezes, como na conquista) */
export function quantosContinentes(codigos: (string | undefined)[]) {
  const g = PAISES_POR_GRUPO, tem = new Set(codigos.map((c) => c?.toUpperCase()));
  return [g.africa, g.asia, g.europa, g.americaNorte, g.americaSul, g.oceania].filter((x) => x.split(" ").some((c) => tem.has(c))).length;
}
const pertenceGenero = (l: LivroSalvo, g: string) => (gruposGenero[g] ?? [g]).includes(genero(l));
let nomesPaises: Map<string,string> | undefined;
function codigoPaisPorNome(nome: string) {
  if (!nomesPaises) {
    nomesPaises = new Map();
    const nomes = [new Intl.DisplayNames(["pt-BR"], {type:"region",fallback:"none"}), new Intl.DisplayNames(["en"], {type:"region",fallback:"none"})];
    for (const a of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") for (const b of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
      const codigo = a+b;
      if (codigo === "ZZ") continue;
      for (const idioma of nomes) { const nome = idioma.of(codigo); if (nome) nomesPaises.set(normalizar(nome),codigo); }
    }
  }
  return nomesPaises.get(nome);
}
const paginasValidas = (l: LivroSalvo) => {
  const p = paginasDoLivro(l);
  return typeof p === "number" && Number.isSafeInteger(p) && p > 0 ? p : 0;
};
const minutosValidos = (n?: number) => typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;
const minutosFoco = (l: LivroSalvo) => (l.sessoes ?? []).reduce((t, s) => t + minutosValidos(s.minutos), 0);
function trechosValidos(l: LivroSalvo) {
  const trechos = (l.trechos ?? []).filter(t => t.texto?.trim());
  const citacao = l.citacao?.trim();
  return trechos.length + Number(!!citacao && !trechos.some(t => normalizar(t.texto) === normalizar(citacao)));
}
function diaValido(d?: string): d is string {
  if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
  const t = Date.parse(d);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === d;
}
function diasDeRegistro(l: LivroSalvo): string[] {
  const fim = l.status === "lido" ? fimDaLeitura(l) : undefined;
  return [...(l.diasLeitura ?? []), ...(l.sessoes ?? []).map(s => diaDaData(s.em))]
    .filter((d): d is string => diaValido(d) && (!fim || d <= fim));
}
function diasDeIntervalo(inicio?: string, fim?: string) {
  const a = diaDaData(inicio), b = diaDaData(fim);
  return diaValido(a) && diaValido(b) ? (Date.parse(b) - Date.parse(a)) / 864e5 : -1;
}
function esperouNaEstante(l: LivroSalvo) {
  const hs = l.historicoStatus ?? [];
  return hs.some((h,i) => h.para === "lendo" && h.de === "quero" && hs[i-1]?.para === "quero" &&
    diasDeIntervalo(hs[i-1].em, h.em) >= 365 && hs.slice(i+1).some(t => t.para === "lido"));
}
function reencontrou(l: LivroSalvo) {
  const ls = [...(l.releituras ?? []), ...(l.status === "lido" ? [l] : [])];
  return ls.some((r,i) => i > 0 && !ls[i-1].lidoSoAno && !ls[i-1].lidoSoMes &&
    diasDeIntervalo(ls[i-1].lidoEm, r.iniciadoEm) >= 365);
}

/** Dias da(s) maior(es) sequência(s); empates incluem os registros de todos os períodos. */
function recordeDeSequencia(livros: LivroSalvo[]) {
  const lista = [...new Set(registrosUnicos(livros).flatMap(diasDeRegistro))].sort();
  let maior = 0, antes = 0, inicio = 0;
  let recordes: [number, number][] = [];
  for (let i = 0; i < lista.length; i++) {
    const [a, m, dd] = lista[i].split("-").map(Number);
    const t = Date.UTC(a, m - 1, dd);
    if (t - antes !== 864e5) inicio = i;
    antes = t;
    const tamanho = i - inicio + 1;
    if (tamanho > maior) { maior = tamanho; recordes = [[inicio, i]]; }
    else if (tamanho === maior) recordes.push([inicio, i]);
  }
  return { maior, dias: new Set(recordes.flatMap(([i, f]) => lista.slice(i, f + 1))) };
}

/** o maior número de dias seguidos com leitura registrada */
export function maiorSequencia(livros: LivroSalvo[]) {
  return recordeDeSequencia(livros).maior;
}

export type LivroDoSelo = {
  id: string; titulo: string; autor: string; capa?: string;
  /** Mesmo número usado no cálculo, com a origem explícita para auditar edições. */
  paginas?: number; origemPaginas?: "estante" | "catalogo";
  detalhe?: string;
};
export type SeloLiterario = { id: string; nome: string; categoria: string; alvo: number; valor: number; livros: LivroDoSelo[]; referencias?: LivroDoSelo[]; formatos?: Record<"fisico" | "ebook" | "audio", number> };

function livrosConsiderados(fontes: LivroSalvo[], seloId: string): LivroDoSelo[] {
  const grupos = new Map<string, LivroSalvo[]>();
  for (const l of fontes) grupos.set(l.id, [...(grupos.get(l.id) ?? []), l]);
  const serie = serieDe(seloId);
  return [...grupos.values()].map(registros => {
    const l = registros[0];
    const paginas = paginasValidas(l);
    const n = registros.length;
    const repeticoes = Math.max(0, (l.releituras?.length ?? 0) + Number(l.status === "lido") - 1);
    let detalhe: string | undefined;
    if (serie === "paginas") detalhe = `${registros.reduce((t, x) => t + paginasValidas(x), 0).toLocaleString("pt-BR")} páginas contabilizadas`;
    else if (serie === "releituras") detalhe = `${repeticoes} ${repeticoes === 1 ? "releitura" : "releituras"}`;
    else if (serie === "trechos") detalhe = `${trechosValidos(l)} trechos guardados`;
    else if (serie === "foco") detalhe = `${minutosFoco(l).toLocaleString("pt-BR")} min em foco`;
    else if (serie === "horas-audio") detalhe = `${minutosValidos(l.minutosOuvidos).toLocaleString("pt-BR")} min ouvidos`;
    else if (serie === "maratona") { const dias = diasDeLeitura(l); if (dias != null) detalhe = `${dias} ${dias === 1 ? "dia" : "dias"} de leitura`; }
    else if (serie === "generos") detalhe = generoDoLivro(l) ?? undefined;
    else if (["paises", "brasileiros", "latinoamericanos", "africa", "asia", "continentes", "lusofonos", "mulheres-mundo"].includes(serie)) detalhe = l.autoriaPais?.nome;
    else if (serie === "todos-formatos") detalhe = (["fisico","ebook","audio"] as const).filter(f => registros.some(x=>x.formato===f)).map(f=>`${registros.filter(x=>x.formato===f).length} ${f==="fisico"?"em papel":f==="ebook"?"e-book":"audiolivro"}`).join(" · ");
    else if (n > 1 && serie !== "tijolo") detalhe = `${n} leituras contabilizadas`;
    return { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa,
      ...(typeof paginas === "number" && Number.isFinite(paginas) && paginas > 0 ? { paginas, origemPaginas: l.paginas != null ? "estante" as const : "catalogo" as const } : {}),
      ...(detalhe ? { detalhe } : {}) };
  });
}
export function calcularSelosLiterarios({ livros, meta, perfil, juntas, livrosJuntos, social }: Entrada): SeloLiterario[] {
  const unicos = registrosUnicos(livros);
  const lidos = leiturasConcluidas(livros);
  const obrasLidas = unicos.filter(l => l.status === "lido" || !!l.releituras?.length);
  const selos: SeloLiterario[] = [];
  const adicionar = (id: string, nome: string, categoria: string, alvo: number, fontes: LivroSalvo[], valor = fontes.length) => {
    selos.push({ id, nome, categoria, alvo, valor, livros: livrosConsiderados(fontes, id) });
  };
  const serie = (categoria: string, prefixo: string, nomes: string[], alvos: number[], fontes: LivroSalvo[], valor = fontes.length) => nomes.forEach((nome, i) => adicionar(prefixo + "-" + alvos[i], nome, categoria, alvos[i], fontes, valor));
  serie("Uma vida entre livros", "lidos", ["Era uma vez", "Só mais um capítulo", "Dez vidas", "Entre mundos", "Alma de biblioteca", "Cem histórias", "Uma vida de histórias"], [1,5,10,25,50,100,500], lidos);
  const releituras = unicos.filter(l => (l.releituras?.length ?? 0) + Number(l.status === "lido") >= 2);
  serie("Uma vida entre livros", "releituras", ["De volta para casa", "Velhos amigos"], [1,5], releituras, releituras.reduce((n,l) => n + Math.max(0,(l.releituras?.length ?? 0) + Number(l.status === "lido") - 1),0));
  // livros grandes: o valor é o maior número de páginas terminado
  const maior = Math.max(0, ...lidos.map(l => paginasValidas(l)));
  const recordistas = maior > 0 ? livrosConsiderados(lidos.filter(l => paginasValidas(l) === maior), "tijolo") : [];
  for (const [id, nome, alvo] of [["tijolo-500","Tijolão",500],["calhamaco","O calhamaço",600],["tijolo-800","Tijolão de 800",800],["tijolo-1000","Tijolão de mil",1000]] as const) {
    adicionar(id, nome, "Uma vida entre livros", alvo, lidos.filter(l => paginasValidas(l) >= alvo).sort((a,b) => paginasValidas(b) - paginasValidas(a)), maior);
    // Os recordistas explicam o progresso, mas não contam para um limiar que ainda não atingiram.
    selos[selos.length - 1].referencias = recordistas;
  }
  const curtos = lidos.filter(l => paginasValidas(l) >= 100 && diaValido(diaDaData(l.iniciadoEm)) && diaValido(diaDaData(l.lidoEm)) && (diasDeLeitura(l) ?? 99) <= 3);
  const numDia = curtos.filter(l => (diasDeLeitura(l) ?? 99) <= 1);
  adicionar("maratona-3", "Maratona", "Pequenos rituais", 1, curtos);
  adicionar("maratona-1", "Num dia só", "Pequenos rituais", 1, numDia);
  const comFoco = unicos.filter(l => minutosFoco(l) > 0);
  const horas = comFoco.reduce((n,l) => n + minutosFoco(l), 0) / 60;
  serie("Pequenos rituais", "foco", ["Hora do café", "50 horas de foco", "100 horas de foco"], [10,50,100], comFoco, horas);
  const dias = unicos.filter(l => diasDeRegistro(l).length > 0);
  adicionar("primeiro-progresso", "Um dia de cada vez", "Pequenos rituais", 1, dias);
  const sequencia = recordeDeSequencia(livros);
  serie("Pequenos rituais", "sequencia", ["Ritual de leitura", "Semana entre páginas", "Meu pequeno ritual", "Um mês de histórias", "Cem dias de histórias"], [3,7,15,30,100], dias.filter(l => diasDeRegistro(l).some(d => sequencia.dias.has(d))), sequencia.maior);
  const pag = lidos.filter(l => paginasValidas(l) > 0);
  serie("Pequenos rituais", "paginas", ["Mil páginas depois", "Mar de palavras", "25 mil páginas", "Oceano de histórias"], [1000,10000,25000,50000], pag, pag.reduce((n,l) => n + paginasValidas(l),0));
  const ano = new Date().getFullYear();
  const metas = { ...perfil?.metasPorAno };
  metas[String(perfil?.metaAno ?? ano)] = meta;
  for (const [chave, alvo] of Object.entries(metas)) {
    const anoMeta = Number(chave);
    if (!Number.isInteger(anoMeta) || anoMeta > ano || anoMeta < 1900 || typeof alvo !== "number" || !Number.isSafeInteger(alvo) || alvo <= 0) continue;
    const noAno = concluidasNoAno(livros, anoMeta);
    adicionar("meta-"+anoMeta, "Promessa cumprida", "Pequenos rituais", alvo, noAno);
    adicionar("meta-extra-"+anoMeta, "Além do esperado", "Pequenos rituais", Math.ceil(alvo*1.5), noAno);
  }
  adicionar("retomada-30", "No meu próprio ritmo", "Pequenos rituais", 1, unicos.filter(l => (l.historicoStatus ?? []).some((h,i,a) => h.para === "lendo" && h.de === "pausado" && i > 0 && a[i-1].para === "pausado" && Date.parse(h.em)-Date.parse(a[i-1].em)>=30*864e5)));
  serie("Nas margens", "resenhas", ["Primeiras palavras", "Tinta nas mãos", "Crítico literário"], [1,10,50], unicos.filter(l => l.resenha?.trim()));
  const trechos = unicos.filter(l => trechosValidos(l) > 0);
  serie("Nas margens", "trechos", ["Palavras que ficam", "Colecionador de palavras", "Museu de sentimentos"], [1,25,100], trechos, trechos.reduce((n,l)=>n+trechosValidos(l),0));
  serie("Histórias de todas as formas", "fisico", ["Amor em papel", "Cheirinho de livro", "Entre folhas"], [1,10,50], lidos.filter(l=>l.formato==="fisico"));
  serie("Histórias de todas as formas", "ebook", ["Páginas sem papel", "Biblioteca de bolso", "Infinitas páginas"], [1,10,50], lidos.filter(l=>l.formato==="ebook"));
  serie("Histórias de todas as formas", "audio", ["Histórias ao ouvido", "Vozes que encantam", "Ouvidos literários"], [1,10,50], lidos.filter(l=>l.formato==="audio"));
  adicionar("nova-chance", "Uma nova chance", "Entre segredos", 1, obrasLidas.filter(l=>(l.historicoStatus ?? []).some((h,i,a)=>h.para==="abandonado" && (a.slice(i+1).some(t=>t.para==="lido") || (l.status==="lido" && a.at(-1)?.para==="abandonado")))));
  adicionar("pequenos-gigantes", "Pequenos gigantes", "Entre segredos", 5, obrasLidas.filter(l=>paginasValidas(l)>0 && paginasValidas(l)<=150));
  adicionar("nota-maxima", "Amor à primeira página", "Entre segredos", 1, lidos.filter(l=>l.nota===5));

  const porGenero = (g: string) => lidos.filter(l => pertenceGenero(l,g));
  const generos = lidos.filter(generoEspecifico);
  serie("Além das páginas", "generos", ["Explorador de mundos", "Além do conhecido", "De tudo um mundo"], [5,10,15], generos, new Set(generos.map(genero)).size);
  const autores = new Map<string, LivroSalvo[]>();
  for (const l of obrasLidas.filter(l=>chaveAutor(l))) {
    const k = chaveAutor(l);
    autores.set(k,[...(autores.get(k) ?? []),l]);
  }
  const maxAutor = Math.max(0, ...[...autores.values()].map(ls=>ls.length));
  const maioresAutores = [...autores.values()].filter(ls=>ls.length===maxAutor).flat();
  adicionar("autor-coracao","Autor do coração","Além das páginas",3,maioresAutores,maxAutor);
  for (const [id,nome,g] of [
    ["fantasia","Entre dragões","fantasia"],["romance","Coração de papel","romance"],["ficcao-cientifica","Além das estrelas","ficcao cientifica"],["classicos","Viagem no tempo","classicos"],["nao-ficcao","Além da ficção","nao ficcao"],["poesia","Versos soltos","poesia"],["terror","Luzes apagadas","terror"],["biografia","Vidas emprestadas","biografia"]
  ]) adicionar(id,nome,"Além das páginas",5,porGenero(g));
  adicionar("suspense","Elementar","Além das páginas",5,porGenero("suspense"));
  const fichas = unicos.filter(l=>!!l.fichaEm && !!l.resenha?.trim() && typeof l.nota==="number" && l.nota>0 && l.nota<=5);
  serie("Nas margens","fichas",["Marginalia","Memórias de papel"],[1,10],fichas);
  const audios = unicos.filter(l => l.formato === "audio" && minutosValidos(l.minutosOuvidos) > 0);
  serie("Histórias de todas as formas","horas-audio",["Sintonizado","Imersão sonora"],[10,100],audios,audios.reduce((n,l)=>n+minutosValidos(l.minutosOuvidos),0)/60);
  const formatos = ["fisico","ebook","audio"] as const;
  const comFormato = lidos.filter(l=>formatos.some(f=>f===l.formato));
  const contagemFormatos = { fisico: comFormato.filter(l=>l.formato==="fisico").length, ebook: comFormato.filter(l=>l.formato==="ebook").length, audio: comFormato.filter(l=>l.formato==="audio").length };
  const minimo = Math.min(...Object.values(contagemFormatos));
  serie("Histórias de todas as formas","todos-formatos",["Leitor camaleão","Leitura sem fronteiras"],[1,10],comFormato,minimo);
  for (const selo of selos.filter(s=>serieDe(s.id)==="todos-formatos")) selo.formatos = contagemFormatos;
  const mulheres = [...autores.values()].filter(ls=>ls.some(l=>l.autoriaGenero==="feminina"));
  serie("Vozes que merecem ser ouvidas","mulheres",["Escritas por elas","Mulheres de palavras"],[5,25],mulheres.flat(),mulheres.length);
  const comPais = obrasLidas.filter(l=>l.autoriaPais?.nome?.trim() || l.autoriaPais?.codigo?.trim());
  const pais = (l: LivroSalvo) => {
    const codigo=l.autoriaPais?.codigo?.trim().toUpperCase();
    const nome=normalizar(l.autoriaPais?.nome ?? "");
    return codigo && /^[A-Z]{2}$/.test(codigo) && codigo !== "ZZ" ? codigo : codigoPaisPorNome(nome) ?? nome;
  };
  serie("O mundo em páginas","paises",["Passaporte literário","Cidadão do mundo","25 países","50 países"],[5,15,25,50],comPais.filter(l=>!!pais(l)),new Set(comPais.map(pais).filter(Boolean)).size);
  const brasileiras = comPais.filter(l=>["BR","brasil","brazil"].includes(pais(l) ?? ""));
  adicionar("brasileiros","Raízes brasileiras","O mundo em páginas",5,brasileiras,new Set(brasileiras.map(l=>chaveAutor(l)).filter(Boolean)).size);
  const grupos = PAISES_POR_GRUPO;
  const pertence = (l: LivroSalvo, grupo: string) => grupo.split(" ").includes(pais(l));
  const autoresDistintos = (ls: LivroSalvo[]) => new Set(ls.map(l=>chaveAutor(l)).filter(Boolean)).size;
  for (const [id,nome,grupo] of [
    ["latinoamericanos","Do lado de cá",grupos.americaLatina],
    ["africa","Vozes da África",grupos.africa],
    ["asia","Do outro lado do mundo",grupos.asia],
  ]) {
    const fontes = comPais.filter(l=>pertence(l,grupo));
    adicionar(id,nome,"O mundo em páginas",5,fontes,autoresDistintos(fontes));
  }
  const continentes = [grupos.africa,grupos.asia,grupos.europa,grupos.americaNorte,grupos.americaSul,grupos.oceania];
  const fontesContinentes = comPais.filter(l=>continentes.some(g=>pertence(l,g)));
  adicionar("continentes","Sem fronteiras","O mundo em páginas",6,fontesContinentes,continentes.filter(g=>fontesContinentes.some(l=>pertence(l,g))).length);
  const lusofonos = comPais.filter(l=>pertence(l,grupos.lusofonos));
  adicionar("lusofonos","Nossa língua, muitas histórias","O mundo em páginas",3,lusofonos,new Set(lusofonos.map(pais)).size);
  const mulheresPais = mulheres.flat().filter(l=>l.autoriaGenero==="feminina" && !!pais(l));
  adicionar("mulheres-mundo","Mulheres do mundo","Vozes que merecem ser ouvidas",5,mulheresPais,new Set(mulheresPais.map(pais)).size);

  if (perfil) {
    const favoritos = unicos.filter(l=>perfil.favoritos.includes(l.id));
    adicionar("canon","Meu cânone pessoal","Nas margens",4,favoritos);
    serie("Nas margens","estantes",["Curador de histórias","Minha própria biblioteca"],[1,5],[],perfil.estantesProprias.length);
    adicionar("estante-publica","Estante aberta","Histórias compartilhadas",1,[],perfil.estantesProprias.filter(e=>e.publica).length);
    adicionar("meu-bookside","Meu Bookside","Entre segredos",1,[],perfil.bookside || perfil.cartaLiteraria ? 1 : 0);
    adicionar("foi-amor","Foi amor mesmo","Entre segredos",1,releituras.filter(l=>perfil.favoritos.includes(l.id) || l.amei));
    const gostos = new Set(perfil.gostos.map(normalizar));
    const fora = gostos.size ? lidos.filter(l=>generoEspecifico(l) && ![...gostos].some(g=>pertenceGenero(l,g))) : [];
    adicionar("fora-bolha","Fora da bolha","Além das páginas",1,fora);
    adicionar("favorito-inesperado","Inesperadamente meu favorito","Entre segredos",1,fora.filter(l=>perfil.favoritos.includes(l.id) || l.amei));
  }
  adicionar("primeiro-clube","Encontrei minha gente","Histórias compartilhadas",1,[],social?.clubes ?? 0);
  adicionar("criar-clube","A mesa está posta","Histórias compartilhadas",1,[],social?.criados ?? 0);
  adicionar("iniciar-coread","Lendo lado a lado","Histórias compartilhadas",1,[],social?.coreads ?? 0);
  if (juntas !== undefined) serie("Histórias compartilhadas","juntas",["Até a última página","Companhia literária","10 leituras junto"],[1,5,10],livrosJuntos ?? [],juntas);
  adicionar("saiu-estante","Finalmente saiu da estante","Entre segredos",1,obrasLidas.filter(esperouNaEstante));
  adicionar("reencontro","Reencontro marcado","Entre segredos",1,obrasLidas.filter(reencontrou));
  return selos;
}

/* ───────── as séries: um cartão por assunto, com níveis ───────── */

export type SeloGuardado = SeloLiterario & { registradoEm: string; retiradoEm?: string };
type Guardados = Record<string, SeloGuardado> | undefined;

/** nome da série, desenho e unidade da contagem */
const SERIES: Record<string, [string, TrilhaId, string?]> = {
  lidos: ["livros lidos", "livros", "livros"], releituras: ["releituras", "livros", "releituras"],
  tijolo: ["livros grandes", "tijolo", "páginas no maior livro"], maratona: ["maratona", "maratona"],
  "primeiro-progresso": ["primeiro registro", "seguidos"], sequencia: ["dias seguidos", "seguidos", "dias"],
  paginas: ["páginas lidas", "paginas", "páginas"], retomada: ["retomada", "seguidos"], foco: ["horas em foco", "foco", "horas"],
  resenhas: ["resenhas", "resenhas", "resenhas"], trechos: ["trechos guardados", "resenhas", "trechos"],
  fichas: ["fichas completas", "resenhas", "fichas"], canon: ["favoritos", "resenhas", "favoritos"],
  estantes: ["suas listas", "livros", "listas"], "estante-publica": ["lista pública", "livros"],
  fisico: ["livros físicos", "livros", "livros"], ebook: ["e-books", "livros", "livros"], audio: ["audiolivros", "foco", "livros"],
  "horas-audio": ["horas ouvindo", "foco", "horas"], "todos-formatos": ["todos os formatos", "livros", "de cada formato"],
  "nova-chance": ["segunda chance", "livros"], "pequenos-gigantes": ["livros curtos", "livros", "livros"],
  "nota-maxima": ["nota máxima", "meta"], "meu-bookside": ["nas entrelinhas", "generos"], "foi-amor": ["releu um favorito", "livros"],
  "fora-bolha": ["fora da bolha", "generos"], "favorito-inesperado": ["favorito inesperado", "generos"],
  generos: ["gêneros diferentes", "generos", "gêneros"], "autor-coracao": ["mesmo autor", "livros", "livros"],
  fantasia: ["fantasia", "generos", "livros"], romance: ["romance", "generos", "livros"], "ficcao-cientifica": ["ficção científica", "generos", "livros"],
  classicos: ["clássicos", "generos", "livros"], "nao-ficcao": ["não ficção", "generos", "livros"], poesia: ["poesia", "generos", "livros"],
  terror: ["terror", "generos", "livros"], biografia: ["biografia", "generos", "livros"], suspense: ["suspense e mistério", "generos", "livros"],
  mulheres: ["autoras", "paises", "autoras"], "mulheres-mundo": ["autoras do mundo", "paises", "países"],
  paises: ["países", "paises", "países"], brasileiros: ["autores brasileiros", "paises", "autores"],
  latinoamericanos: ["autores latino-americanos", "paises", "autores"], africa: ["autores africanos", "paises", "autores"],
  asia: ["autores asiáticos", "paises", "autores"], continentes: ["continentes", "paises", "continentes"], lusofonos: ["lusofonia", "paises", "países"],
  "primeiro-clube": ["entrar num clube", "amigos"], "criar-clube": ["criar um clube", "amigos"], "iniciar-coread": ["começar um co-read", "amigos"],
  juntas: ["leituras junto", "amigos", "leituras"], "saiu-estante": ["saiu da estante", "livros"], reencontro: ["reencontro", "livros"],
};

/** as séries que aparecem no perfil visto por outra pessoa (as mesmas de antes) */
export const SERIES_NO_PERFIL_ALHEIO = ["lidos", "paginas", "sequencia", "paises", "tijolo", "maratona", "resenhas", "generos", "foco", "meta-"];

export function serieDe(id: string) {
  const meta = /^meta(?:-extra)?-(\d{4})$/.exec(id);
  if (meta) return "meta-" + meta[1];
  if (id === "calhamaco") return "tijolo";
  return /^(.*)-\d+$/.exec(id)?.[1] ?? id;
}

const vezes = (n: number, um: string, varios: string) => (n === 1 ? um : `${varios.replace("#", n.toLocaleString("pt-BR"))}`);

/** como se ganha cada selo, em uma frase */
export function comoGanhar(id: string, alvo: number): string {
  if (/^meta-extra-/.test(id)) return `passar da meta do ano em 50% (${vezes(alvo, "1 livro", "# livros")})`;
  if (/^meta-/.test(id)) return `bater a sua meta do ano (${vezes(alvo, "1 livro", "# livros")})`;
  if (id === "maratona-3") return "terminar um livro de 100 páginas ou mais em até 3 dias";
  if (id === "maratona-1") return "terminar um livro de 100 páginas ou mais num único dia";
  if (id === "calhamaco") return `terminar um livro com ${alvo} páginas ou mais`;
  const genero: Record<string, string> = { fantasia: "fantasia", romance: "romance", "ficcao-cientifica": "ficção científica", classicos: "clássicos", "nao-ficcao": "não ficção", poesia: "poesia", terror: "terror", biografia: "biografia ou autobiografia", suspense: "suspense, mistério ou policial" };
  const s = serieDe(id);
  if (genero[s]) return `terminar ${alvo} livros de ${genero[s]}`;
  const frases: Record<string, string> = {
    lidos: `terminar ${vezes(alvo, "o seu primeiro livro", "# livros")}`,
    releituras: vezes(alvo, "reler um livro", "reler # vezes"),
    tijolo: `terminar um livro com ${alvo.toLocaleString("pt-BR")} páginas ou mais`,
    "primeiro-progresso": "registrar a leitura pela primeira vez",
    sequencia: `ler ${alvo} dias seguidos`,
    paginas: `somar ${alvo.toLocaleString("pt-BR")} páginas em livros terminados`,
    retomada: "retomar um livro que ficou pausado por 30 dias ou mais",
    foco: `somar ${alvo} horas no modo foco`,
    resenhas: vezes(alvo, "escrever a primeira resenha", "escrever # resenhas"),
    trechos: vezes(alvo, "guardar o primeiro trecho", "guardar # trechos"),
    fichas: vezes(alvo, "preencher uma ficha com nota e resenha", "preencher # fichas com nota e resenha"),
    canon: "escolher 4 livros favoritos",
    estantes: vezes(alvo, "criar a primeira lista", "criar # listas"),
    "estante-publica": "deixar uma lista pública",
    fisico: vezes(alvo, "terminar um livro no papel", "terminar # livros no papel"),
    ebook: vezes(alvo, "terminar um e-book", "terminar # e-books"),
    audio: vezes(alvo, "terminar um audiolivro", "terminar # audiolivros"),
    "horas-audio": `ouvir ${alvo} horas de audiolivro`,
    "todos-formatos": vezes(alvo, "terminar um livro no papel, um e-book e um audiolivro", "terminar # livros em cada formato: papel, e-book e áudio"),
    "nova-chance": "terminar um livro que você tinha abandonado",
    "pequenos-gigantes": "terminar 5 livros diferentes de até 150 páginas",
    "nota-maxima": "dar 5 estrelas a um livro terminado",
    "meu-bookside": "guardar o resultado do teste das entrelinhas",
    "foi-amor": "reler um livro favorito",
    "fora-bolha": "terminar um livro de um gênero fora dos seus gostos",
    "favorito-inesperado": "amar um livro de um gênero fora dos seus gostos",
    generos: `ler ${alvo} gêneros principais diferentes (sem categorias genéricas)`,
    "autor-coracao": "ler 3 livros diferentes da mesma autoria",
    mulheres: `ler ${alvo} autoras diferentes`,
    "mulheres-mundo": "ler autoras de 5 países diferentes",
    paises: `ler autorias de ${alvo} países diferentes`,
    brasileiros: "ler 5 autorias brasileiras diferentes",
    latinoamericanos: "ler 5 autorias latino-americanas diferentes",
    africa: "ler 5 autorias africanas diferentes",
    asia: "ler 5 autorias asiáticas diferentes",
    continentes: "ler autorias dos 6 continentes (as Américas contam duas vezes: norte e sul)",
    lusofonos: "ler autorias de 3 países de língua portuguesa",
    "primeiro-clube": "entrar num clube do livro",
    "criar-clube": "criar um clube do livro",
    "iniciar-coread": "participar de uma leitura junto",
    juntas: vezes(alvo, "terminar uma leitura junto", "terminar # leituras junto"),
    "saiu-estante": "terminar um livro que esperou 1 ano ou mais no quero ler",
    reencontro: "reler um livro um ano ou mais depois",
  };
  return frases[s] ?? "continue lendo para descobrir";
}

/** "faltam 3 livros", e não só "faltam 3" */
function quantoFalta(n: number, unidade?: string) {
  if (unidade === "de cada formato") return `${n === 1 ? "falta" : "faltam"} ${n.toLocaleString("pt-BR")} ${n === 1 ? "livro" : "livros"} no formato com menos leituras`;
  const u = unidade ?? "";
  const um: Record<string, string> = { livros: "livro", releituras: "releitura", páginas: "página", "páginas no maior livro": "página no maior livro", dias: "dia", horas: "hora", resenhas: "resenha", trechos: "trecho", fichas: "ficha", favoritos: "favorito", listas: "lista", gêneros: "gênero", autoras: "autora", países: "país", autores: "autor", continentes: "continente", leituras: "leitura" };
  const palavra = n === 1 ? um[u] ?? u : u;
  return `${n === 1 ? "falta" : "faltam"} ${n.toLocaleString("pt-BR")}${palavra ? " " + palavra : ""}`;
}

export type Nivel = { id: string; nome: string; alvo: number; valor: number; ganho: boolean; como: string; contagem: string; falta: string; registradoEm?: string; livros: LivroDoSelo[]; historico?: boolean };
export type Serie = {
  id: string;
  /** o assunto ("livros lidos") */
  titulo: string;
  categoria: string;
  desenho: TrilhaId;
  /** o nome do selo mais alto já ganho, ou do primeiro a ganhar */
  nome: string;
  niveis: Nivel[];
  ganhos: number;
  /** 0 a 1 até o próximo nível */
  progresso?: number;
  texto: string;
  proxima?: { id: string; indice: number; nome: string; falta: string; como: string; contagem: string; valor: number; alvo: number };
  livros: SeloLiterario["livros"];
  /** Livro(s) que explicam o maior número de páginas, mesmo antes de um selo. */
  recordistas?: LivroDoSelo[];
  segredo: boolean;
};

const numero = (n: number) => n.toLocaleString("pt-BR");

/** junta o que foi calculado agora com o que já está registrado */
export function montarSeries(calculados: SeloLiterario[], guardados?: Guardados): Serie[] {
  const selos = new Map<string, SeloLiterario>();
  for (const g of Object.values(guardados ?? {})) if (!g.retiradoEm) selos.set(g.id, g);
  for (const c of calculados) selos.set(c.id, c);
  const idsCalculados = new Set(calculados.map(c => c.id));
  const porSerie = new Map<string, SeloLiterario[]>();
  for (const x of selos.values()) {
    const k = serieDe(x.id);
    porSerie.set(k, [...(porSerie.get(k) ?? []), x]);
  }
  return [...porSerie].map(([id, itens]) => {
    const ordem = [...itens].sort((a, b) => a.alvo - b.alvo);
    const ano = id.startsWith("meta-") ? id.slice(5) : null;
    const [titulo, desenho, unidade] = ano ? ([`meta de ${ano}`, "meta", "livros"] as const) : (SERIES[id] ?? [ordem[0].nome, "livros" as TrilhaId]);
    const niveis: Nivel[] = ordem.map((x) => {
      const g = guardados?.[x.id];
      const registrado = g && !g.retiradoEm ? g.registradoEm : undefined;
      const ganho = !!registrado || x.valor >= x.alvo;
      const valor = ganho ? x.alvo : Math.max(0, Math.min(x.valor, x.alvo));
      const historico = !!registrado && (!idsCalculados.has(x.id) || x.valor < x.alvo || (!!ano && g?.alvo !== x.alvo));
      const fontes = historico ? g?.livros ?? [] : x.livros;
      const alvo = historico && ano && g ? g.alvo : x.alvo;
      const efetivo = ganho ? alvo : valor;
      let contagem = id === "tijolo" ? (ganho ? `Livro de ${numero(alvo)} páginas ou mais` : `Maior livro concluído: ${numero(valor)} páginas`) : alvo > 1 ? `${numero(efetivo)} de ${numero(alvo)}${unidade ? " " + unidade : ""}` : "";
      let falta = !ganho && id === "tijolo" ? `Termine um livro de ${numero(alvo)} páginas ou mais` : !ganho && alvo > 1 ? quantoFalta(alvo - efetivo, unidade) : "";
      if (id === "sequencia") {
        contagem = `Recorde: ${numero(historico ? g?.valor ?? 0 : x.valor)} dias seguidos`;
        if (!ganho) falta = `Alcance uma sequência de ${alvo} dias`;
      }
      if (id === "autor-coracao" && !ganho) falta = "Leia 3 obras da mesma autoria";
      if (id === "todos-formatos" && !historico && x.formatos) {
        const f = x.formatos;
        contagem = `Papel ${f.fisico}/${alvo} · e-book ${f.ebook}/${alvo} · áudio ${f.audio}/${alvo}`;
        if (!ganho) falta = "Faltam: " + ([["papel",f.fisico],["e-book",f.ebook],["áudio",f.audio]] as const).filter(([,n])=>n<alvo).map(([nome,n])=>`${alvo-n} em ${nome}`).join(" · ");
      }
      if (id === "foco" || id === "horas-audio") {
        const minutos = Math.floor((historico ? g?.valor ?? 0 : x.valor)*60 + 1e-6);
        const tempo = (m:number) => [Math.floor(m/60) ? `${Math.floor(m/60)} h` : "", m%60 ? `${m%60} min` : ""].filter(Boolean).join(" ") || "0 min";
        contagem = `${tempo(minutos)} de ${alvo} h`;
        if (!ganho) falta = `Falta ${tempo(Math.ceil(alvo*60-minutos))}`;
      }
      // Registros antigos podem não ter metadados: não inventar páginas ou fontes.
      return { id: x.id, nome: x.nome, alvo, valor: efetivo, ganho, livros: fontes ?? [], historico, como: comoGanhar(x.id, alvo), contagem, falta, registradoEm: registrado };
    });
    const ganhos = niveis.filter((n) => n.ganho).length;
    const topo = [...niveis].reverse().find((n) => n.ganho);
    const prox = niveis.find((n) => !n.ganho);
    const contagem = prox?.contagem ?? "";
    return {
      id, titulo, categoria: ordem[0].categoria, desenho, niveis, ganhos,
      nome: (topo ?? niveis[0]).nome,
      progresso: prox && prox.alvo > 1 && prox.valor > 0 ? prox.valor / prox.alvo : undefined,
      texto: [topo?.nome ?? "", prox ? contagem || (topo ? `próximo: ${prox.nome}` : "ainda não") : ""].filter(Boolean).join(" · "),
      proxima: prox ? { id: prox.id, indice: niveis.indexOf(prox) + 1, nome: prox.nome, como: prox.como, falta: prox.falta, contagem: prox.contagem, valor: prox.valor, alvo: prox.alvo } : undefined,
      livros: [...new Map(niveis.flatMap(n => n.livros).map(l => [l.id, l])).values()],
      ...(id === "tijolo" ? { recordistas: [...new Map(ordem.filter(x => idsCalculados.has(x.id)).flatMap(x => x.referencias ?? []).map(l => [l.id, l])).values()] } : {}),
      segredo: ordem.some((x) => x.categoria === "Entre segredos"),
    };
  });
}

/** Categorias de exibição, sem alterar as categorias gravadas no histórico. */
export const CATEGORIAS_SELOS: Record<string, string> = {
  "Uma vida entre livros": "livros e releituras",
  "Pequenos rituais": "hábitos e metas",
  "Nas margens": "resenhas e registros",
  "Histórias de todas as formas": "formatos de leitura",
  "Além das páginas": "gêneros e descobertas",
  "Vozes que merecem ser ouvidas": "autoras",
  "O mundo em páginas": "literatura pelo mundo",
  "Histórias compartilhadas": "leitura em comunidade",
  "Entre segredos": "surpresas literárias",
};

export function agruparSeries(lista: Serie[]) {
  const categorias = [...new Set(lista.map(c => c.categoria))];
  return [...Object.keys(CATEGORIAS_SELOS).filter(c => categorias.includes(c)), ...categorias.filter(c => !(c in CATEGORIAS_SELOS))]
    .map(categoria => ({ categoria, titulo: CATEGORIAS_SELOS[categoria] ?? categoria, itens: lista.filter(c => c.categoria === categoria) }));
}

/** Partições exclusivas: mesmo um selo já desbloqueado pode ter níveis pendentes. */
export function classificarSeries(lista: Serie[]) {
  const visiveis = lista.filter(c => !c.segredo || c.ganhos > 0);
  const pendentes = visiveis.filter(c => c.proxima);
  const porProgresso = (a: Serie, b: Serie) => (b.progresso ?? 0) - (a.progresso ?? 0) || a.titulo.localeCompare(b.titulo, "pt-BR");
  const proximas = pendentes.filter(c => (c.progresso ?? 0) > 0).sort(porProgresso).slice(0, 3);
  const outras = pendentes.filter(c => !proximas.includes(c));
  return {
    proximas,
    emAndamento: outras.filter(c => c.ganhos > 0 || (c.progresso ?? 0) > 0).sort(porProgresso),
    aConquistar: outras.filter(c => !c.ganhos && !(c.progresso ?? 0)),
    completas: visiveis.filter(c => !c.proxima),
  };
}

/* ───────── o que entra e o que sai do registro ───────── */

/** critérios que não dependem da estante: nunca são retirados */
const DE_OUTRAS_PESSOAS = /^(juntas-|primeiro-clube|criar-clube|iniciar-coread)/;
/** dependem do país e da autoria, que chegam depois (Wikidata) */
const DE_AUTORIA = /^(paises-|mulheres|brasileiros|latinoamericanos|africa|asia|continentes|lusofonos)/;
const UM_DIA = 864e5;

/**
 * Registra os selos recém-alcançados. Se a própria pessoa acabou de mexer na
 * estante, um selo ganho há menos de um dia que deixou de valer é retirado
 * (marcou sem querer e desfez). `novos` são os que merecem comemoração.
 */
export function atualizarRegistro(antes: Record<string, SeloGuardado>, calculados: SeloLiterario[], porAcao: boolean, autoriaPronta: boolean, agora = new Date()) {
  const selos = { ...antes };
  const novos: SeloGuardado[] = [];
  let mudou = false;
  for (const c of calculados) {
    const g = selos[c.id];
    const ativo = !!g && !g.retiradoEm;
    if (c.valor >= c.alvo && !ativo) {
      selos[c.id] = { ...c, registradoEm: agora.toISOString() };
      if (porAcao) novos.push(selos[c.id]);
      mudou = true;
    } else if (c.valor < c.alvo && ativo && !(c.id.startsWith("meta-") && g.alvo !== c.alvo) && porAcao && agora.getTime() - Date.parse(g.registradoEm) < UM_DIA && !DE_OUTRAS_PESSOAS.test(c.id) && (autoriaPronta || !DE_AUTORIA.test(c.id))) {
      selos[c.id] = { ...g, retiradoEm: agora.toISOString() };
      mudou = true;
    }
  }
  return { selos, novos, mudou };
}


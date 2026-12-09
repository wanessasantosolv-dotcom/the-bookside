import { diaDaData } from "@/lib/datas";
import { concluidasNoAno, leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { diasDeLeitura, generoDoLivro, paginasDoLivro } from "@/lib/numeros";
import type { LivroSalvo, Perfil } from "@/lib/perfil-store";

/*
 * As conquistas (selos): chegam sozinhas, conforme a pessoa lê. Tudo é
 * calculado com os livros que já estão na estante — nada novo no banco.
 * Cada trilha tem níveis; o selo mostra o nível alcançado com estrelinhas.
 */

export type TrilhaId = "livros" | "paginas" | "seguidos" | "paises" | "tijolo" | "maratona" | "resenhas" | "generos" | "foco" | "meta" | "amigos";

export type Conquista = {
  id: TrilhaId;
  /** níveis alcançados (0 = ainda não tem) */
  nivel: number;
  niveis: number[];
  /** rótulos curtos de cada nível (os chips do detalhe) */
  rotulos: string[];
  /** o nome do selo no nível alcançado (ou do primeiro, se ainda não tem) */
  nome: string;
  valor: number;
  /** quanto já andou até o próximo nível (0 a 1); undefined quando não dá para medir */
  progresso?: number;
  /** a frase de baixo: onde está e o que vem */
  texto: string;
  /** a frase da tela de conquista */
  frase: string;
  /** o próximo nível: nome e quanto falta (ex. "10 mil páginas", "faltam 1.485 páginas") */
  proxima?: { nome: string; falta: string };
};

type Entrada = {
  livros: LivroSalvo[];
  meta: number | null;
  /** país de cada autoria (chave: autor em minúsculas) */
  paises?: Record<string, { nome: string } | null>;
  /** leituras juntas terminadas (só no próprio perfil) */
  juntas?: number;
  social?: { clubes: number; criados: number; coreads: number };
  perfil?: Pick<Perfil, "favoritos" | "estantesProprias" | "bookside" | "gostos" | "caderno">;
};

const mil = (n: number) => n.toLocaleString("pt-BR");
const plural = (n: number, um: string, varios: string) => `${mil(n)} ${n === 1 ? um : varios}`;

/** o maior número de dias seguidos com leitura registrada */
export function maiorSequencia(livros: LivroSalvo[]) {
  const dias = new Set<string>();
  for (const l of registrosUnicos(livros)) {
    for (const d of l.diasLeitura ?? []) dias.add(d);
    for (const s of l.sessoes ?? []) {
      const d = diaDaData(s.em);
      if (d) dias.add(d);
    }
  }
  const lista = [...dias].sort();
  let maior = 0, atual = 0, antes = 0;
  for (const d of lista) {
    const [a, m, dd] = d.split("-").map(Number);
    const t = Date.UTC(a, m - 1, dd);
    atual = t - antes === 864e5 ? atual + 1 : 1;
    antes = t;
    if (atual > maior) maior = atual;
  }
  return maior;
}

function trilha(id: TrilhaId, valor: number, niveis: number[], rotulos: string[], nomes: string[], texto: (nivel: number, proximo?: number) => string, frase: (nivel: number) => string, opc: { menor?: boolean; unidade?: [string, string] } = {}): Conquista {
  // "menor": quanto menor o valor, melhor (maratona em dias); 0 = sem dado
  const nivel = niveis.filter((n) => (opc.menor ? valor > 0 && valor <= n : valor >= n)).length;
  const proximo = niveis[nivel];
  const anterior = opc.menor ? 0 : nivel ? niveis[nivel - 1] : 0;
  const progresso = proximo === undefined ? 1 : opc.menor ? undefined : Math.max(0, Math.min(1, (valor - anterior) / (proximo - anterior)));
  const falta = proximo === undefined ? 0 : proximo - valor;
  const proxima = proximo === undefined ? undefined : { nome: nomes[nivel], falta: opc.unidade && falta > 0 ? `${falta === 1 ? "falta" : "faltam"} ${plural(falta, ...opc.unidade)}` : texto(nivel, proximo).split(" · ")[0] };
  return { id, nivel, niveis, rotulos, nome: nomes[Math.max(0, nivel - 1)], valor, progresso: progresso || undefined, texto: texto(nivel, proximo), frase: frase(Math.max(1, nivel)), proxima };
}

export function calcularConquistas({ livros, meta, paises, juntas }: Entrada): Conquista[] {
  const lidos = leiturasConcluidas(livros);
  const unicos = registrosUnicos(livros);
  const lidosUnicos = unicos.filter((l) => l.status === "lido");
  const paginas = lidos.reduce((t, l) => t + (paginasDoLivro(l) ?? 0), 0);
  const seguidos = maiorSequencia(livros);
  const maiorLivro = Math.max(0, ...lidosUnicos.map((l) => paginasDoLivro(l) ?? 0));
  const rapidos = lidos.filter((l) => (paginasDoLivro(l) ?? 0) >= 100).map(diasDeLeitura).filter((d): d is number => !!d);
  const maisRapido = rapidos.length ? Math.min(...rapidos) : 0;
  const resenhas = unicos.filter((l) => l.resenha?.trim()).length;
  const generos = new Set(lidosUnicos.map((l) => generoDoLivro(l)).filter((g): g is string => !!g)).size;
  const minutos = unicos.reduce((t, l) => t + (l.sessoes ?? []).reduce((m, s) => m + (s.minutos || 0), 0), 0);
  const horas = Math.floor(minutos / 60);
  const ano = new Date().getFullYear();
  const noAno = concluidasNoAno(livros, ano).length;
  const listaPaises = new Set<string>();
  for (const l of lidosUnicos) {
    const p = l.autoriaPais ?? paises?.[l.autor?.toLowerCase() ?? ""];
    if (p?.nome) listaPaises.add(p.nome);
  }
  const nPaises = listaPaises.size;

  const lista: Conquista[] = [
    trilha("livros", lidos.length, [1, 10, 50, 100], ["1 livro", "10", "50", "100"], ["primeiro livro", "primeiros 10", "50 livros", "100 livros"],
      (n, p) => `${plural(lidos.length, "livro lido", "livros lidos")}${p ? ` · próximo: ${p}` : ""}`,
      (n) => n === 1 && lidos.length === 1 ? "Seu primeiro livro terminado no the bookside." : `Você já terminou ${mil(lidos.length)} livros.`, { unidade: ["livro", "livros"] }),
    trilha("paginas", paginas, [1000, 10000, 25000, 50000], ["1 mil", "10 mil", "25 mil", "50 mil"], ["mil páginas", "10 mil páginas", "25 mil páginas", "50 mil páginas"],
      (n, p) => `${plural(paginas, "página", "páginas")}${p ? ` · próximo: ${mil(p / 1000)} mil` : ""}`,
      () => `Somando todos os livros, já são ${mil(paginas)} páginas.`, { unidade: ["página", "páginas"] }),
    trilha("seguidos", seguidos, [7, 30, 100], ["7 dias", "30", "100"], ["7 dias seguidos", "30 dias seguidos", "100 dias seguidos"],
      (n, p) => `${seguidos ? `recorde: ${plural(seguidos, "dia", "dias")}` : "registre a leitura em dias seguidos"}${p ? ` · próximo: ${p}` : ""}`,
      (n) => `Você leu ${[7, 30, 100][n - 1]} dias seguidos, sem pular nenhum.`, { unidade: ["dia", "dias"] }),
    trilha("paises", nPaises, [5, 13, 25, 50], ["5 países", "13", "25", "50"], ["passaporte", "volta ao mundo", "25 países", "50 países"],
      (n, p) => `${plural(nPaises, "país", "países")}${p ? ` · próximo: ${p}` : ""}`,
      () => `Você já leu autores de ${plural(nPaises, "país", "países")}.`, { unidade: ["país", "países"] }),
    trilha("tijolo", maiorLivro, [500, 800, 1000], ["500 págs", "800", "1.000"], ["tijolão", "tijolão", "tijolão"],
      (n, p) => p ? `terminar um livro com mais de ${mil(p)} páginas` : `o maior: ${mil(maiorLivro)} páginas`,
      () => `Você terminou um livro de ${mil(maiorLivro)} páginas.`),
    trilha("maratona", maisRapido, [3, 1], ["3 dias", "1 dia"], ["maratona", "num dia só"],
      (n) => n === 2 ? "um livro inteiro num dia só" : n === 1 ? "próximo: um livro num dia só" : "terminar um livro em até 3 dias",
      (n) => n === 2 ? "Você leu um livro inteiro num dia só." : "Você terminou um livro em até 3 dias.", { menor: true }),
    trilha("resenhas", resenhas, [1, 10, 50], ["1", "10", "50"], ["primeira resenha", "10 resenhas", "50 resenhas"],
      (n, p) => `${resenhas ? plural(resenhas, "resenha", "resenhas") : "escrever uma resenha"}${p && resenhas ? ` · próximo: ${p}` : ""}`,
      () => `Você já escreveu ${plural(resenhas, "resenha", "resenhas")}.`, { unidade: ["resenha", "resenhas"] }),
    trilha("generos", generos, [5, 10, 15], ["5", "10", "15"], ["de tudo um pouco", "10 gêneros", "15 gêneros"],
      (n, p) => p ? `${generos} de ${p} gêneros diferentes` : `${generos} gêneros diferentes`,
      () => `Você já leu ${generos} gêneros diferentes.`, { unidade: ["gênero", "gêneros"] }),
    trilha("foco", horas, [10, 50, 100], ["10 h", "50 h", "100 h"], ["hora do café", "50 horas de foco", "100 horas de foco"],
      (n, p) => p ? `${horas} de ${p} horas em foco` : `${horas} horas em foco`,
      () => `Você já passou ${horas} horas lendo no modo foco.`, { unidade: ["hora", "horas"] }),
    trilha("meta", meta && noAno >= meta ? 1 : 0, [1], [String(ano)], [`meta de ${ano}`],
      (n) => !meta ? "definir uma meta para o ano" : n ? `${noAno} de ${meta} livros em ${ano}` : `faltam ${meta - noAno} para a meta de ${meta}`,
      () => `Você bateu a meta de ${meta} livros em ${ano}.`),
  ];
  const metaC = lista.find((c) => c.id === "meta")!;
  metaC.progresso = meta && !metaC.nivel ? Math.min(1, noAno / meta) || undefined : undefined;
  if (juntas !== undefined)
    lista.push(trilha("amigos", juntas, [1, 5, 10], ["1", "5", "10"], ["leitura junto", "5 leituras junto", "10 leituras junto"],
      (n, p) => juntas ? `${plural(juntas, "leitura junto", "leituras junto")}${p ? ` · próximo: ${p}` : ""}` : "terminar um livro lendo junto com alguém",
      () => `Você terminou ${plural(juntas, "livro lendo junto", "livros lendo junto")} com alguém.`, { unidade: ["leitura junto", "leituras junto"] }));
  return lista;
}

// ───────── o que já foi comemorado neste aparelho ─────────

const CHAVE = "bookside-conquistas-vistas";
export function niveisVistos(): Partial<Record<TrilhaId, number>> | null {
  try {
    const t = localStorage.getItem(CHAVE);
    return t ? JSON.parse(t) : null;
  } catch {
    return null;
  }
}
export function guardarVistos(v: Partial<Record<TrilhaId, number>>) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(v));
  } catch {
    /* sem armazenamento */
  }
}


// Catálogo novo: critérios independentes, sem substituir as trilhas legadas.
export type SeloLiterario = { id: string; nome: string; categoria: string; alvo: number; valor: number; livros: { id: string; titulo: string; autor: string; capa?: string }[] };
export function calcularSelosLiterarios({ livros, meta, perfil, juntas, social }: Entrada): SeloLiterario[] {
  const unicos = registrosUnicos(livros);
  const lidos = leiturasConcluidas(livros);
  const selos: SeloLiterario[] = [];
  const adicionar = (id: string, nome: string, categoria: string, alvo: number, fontes: LivroSalvo[], valor = fontes.length) => {
    selos.push({ id, nome, categoria, alvo, valor, livros: [...new Map(fontes.map(l => [l.id, { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa }])).values()] });
  };
  const serie = (categoria: string, prefixo: string, nomes: string[], alvos: number[], fontes: LivroSalvo[], valor = fontes.length) => nomes.forEach((nome, i) => adicionar(prefixo + "-" + alvos[i], nome, categoria, alvos[i], fontes, valor));
  serie("Uma vida entre livros", "lidos", ["Era uma vez", "Só mais um capítulo", "Dez vidas", "Entre mundos", "Alma de biblioteca", "Cem histórias", "Uma vida de histórias"], [1,5,10,25,50,100,500], lidos);
  const releituras = unicos.filter(l => (l.releituras?.length ?? 0) + Number(l.status === "lido") >= 2);
  serie("Uma vida entre livros", "releituras", ["De volta para casa", "Velhos amigos"], [1,5], releituras, releituras.reduce((n,l) => n + Math.max(0,(l.releituras?.length ?? 0) + Number(l.status === "lido") - 1),0));
  adicionar("calhamaco", "O calhamaço", "Uma vida entre livros", 1, lidos.filter(l => (paginasDoLivro(l) ?? 0) >= 600));
  const dias = unicos.filter(l => l.diasLeitura?.length || l.sessoes?.length);
  adicionar("primeiro-progresso", "Um dia de cada vez", "Pequenos rituais", 1, dias);
  serie("Pequenos rituais", "sequencia", ["Ritual de leitura", "Semana entre páginas", "Meu pequeno ritual", "Um mês de histórias"], [3,7,15,30], dias, maiorSequencia(livros));
  const pag = lidos.filter(l => (paginasDoLivro(l) ?? 0) > 0 && l.formato !== "audio");
  serie("Pequenos rituais", "paginas", ["Mil páginas depois", "Mar de palavras", "Oceano de histórias"], [1000,10000,50000], pag, pag.reduce((n,l) => n + (paginasDoLivro(l) ?? 0),0));
  const ano = new Date().getFullYear();
  const noAno = concluidasNoAno(livros, ano);
  if (meta && meta > 0) {
    adicionar("meta-"+ano, "Promessa cumprida", "Pequenos rituais", meta, noAno);
    adicionar("meta-extra-"+ano, "Além do esperado", "Pequenos rituais", Math.ceil(meta*1.5), noAno);
  }
  adicionar("retomada-30", "No meu próprio ritmo", "Pequenos rituais", 1, unicos.filter(l => (l.historicoStatus ?? []).some((h,i,a) => h.para === "lendo" && h.de === "pausado" && i > 0 && a[i-1].para === "pausado" && Date.parse(h.em)-Date.parse(a[i-1].em)>=30*864e5)));
  serie("Nas margens", "resenhas", ["Primeiras palavras", "Tinta nas mãos", "Crítico literário"], [1,10,50], unicos.filter(l => l.resenha?.trim()));
  const trechos = unicos.filter(l => l.trechos?.length);
  serie("Nas margens", "trechos", ["Palavras que ficam", "Colecionador de palavras", "Museu de sentimentos"], [1,25,100], trechos, trechos.reduce((n,l)=>n+(l.trechos?.length ?? 0),0));
  serie("Histórias de todas as formas", "fisico", ["Amor em papel", "Cheirinho de livro", "Entre folhas"], [1,10,50], lidos.filter(l=>l.formato==="fisico"));
  serie("Histórias de todas as formas", "ebook", ["Páginas sem papel", "Biblioteca de bolso", "Infinitas páginas"], [1,10,50], lidos.filter(l=>l.formato==="ebook"));
  serie("Histórias de todas as formas", "audio", ["Histórias ao ouvido", "Vozes que encantam", "Ouvidos literários"], [1,10,50], lidos.filter(l=>l.formato==="audio"));
  adicionar("nova-chance", "Uma nova chance", "Entre segredos", 1, unicos.filter(l=>l.status==="lido" && (l.historicoStatus ?? []).some(h=>h.para==="abandonado")));
  adicionar("pequenos-gigantes", "Pequenos gigantes", "Entre segredos", 5, unicos.filter(l=>l.status==="lido" && (paginasDoLivro(l) ?? 0)>0 && (paginasDoLivro(l) ?? 0)<=150));
  adicionar("nota-maxima", "Amor à primeira página", "Entre segredos", 1, lidos.filter(l=>l.nota===5));

  const porGenero = (g: string) => lidos.filter(l => generoDoLivro(l)?.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase() === g);
  const generos = lidos.filter(l => !!generoDoLivro(l));
  serie("Além das páginas", "generos", ["Explorador de mundos", "Além do conhecido"], [5,10], generos, new Set(generos.map(l=>generoDoLivro(l)?.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim())).size);
  const autores = new Map<string, LivroSalvo[]>();
  for (const l of unicos.filter(l=>l.status==="lido" && l.autor?.trim())) {
    const k = l.autor.trim().toLowerCase();
    autores.set(k,[...(autores.get(k) ?? []),l]);
  }
  const maiorAutor = [...autores.values()].sort((a,b)=>b.length-a.length)[0] ?? [];
  adicionar("autor-coracao","Autor do coração","Além das páginas",3,maiorAutor);
  for (const [id,nome,g] of [
    ["fantasia","Entre dragões","fantasia"],["romance","Coração de papel","romance"],["ficcao-cientifica","Além das estrelas","ficcao cientifica"],["classicos","Viagem no tempo","classicos"],["nao-ficcao","Além da ficção","nao ficcao"],["poesia","Versos soltos","poesia"],["terror","Luzes apagadas","terror"],["biografia","Vidas emprestadas","biografia"]
  ]) adicionar(id,nome,"Além das páginas",5,porGenero(g));
  adicionar("suspense","Elementar","Além das páginas",5,[...porGenero("suspense"),...porGenero("misterio")]);
  const fichas = unicos.filter(l=>!!l.fichaEm && !!l.resenha?.trim() && typeof l.nota==="number" && l.nota>0);
  serie("Nas margens","fichas",["Marginalia","Memórias de papel"],[1,10],fichas);
  const audios = unicos.filter(l => l.formato === "audio" && (l.minutosOuvidos ?? 0) > 0);
  serie("Histórias de todas as formas","horas-audio",["Sintonizado","Imersão sonora"],[10,100],audios,Math.floor(audios.reduce((n,l)=>n+Math.max(0,l.minutosOuvidos ?? 0),0)/60));
  const formatos = ["fisico","ebook","audio"] as const;
  const comFormato = lidos.filter(l=>formatos.some(f=>f===l.formato));
  const minimo = Math.min(...formatos.map(f=>comFormato.filter(l=>l.formato===f).length));
  serie("Histórias de todas as formas","todos-formatos",["Leitor camaleão","Leitura sem fronteiras"],[1,10],comFormato,minimo);
  const mulheres = [...autores.values()].filter(ls=>ls.some(l=>l.autoriaGenero==="feminina"));
  serie("Vozes que merecem ser ouvidas","mulheres",["Escritas por elas","Mulheres de palavras"],[5,25],mulheres.flat(),mulheres.length);
  const comPais = unicos.filter(l=>(l.status==="lido" || !!l.releituras?.length) && l.autoriaPais?.nome?.trim());
  const pais = (l: LivroSalvo) => l.autoriaPais?.codigo?.toUpperCase() || l.autoriaPais?.nome.trim().toLowerCase();
  serie("O mundo em páginas","paises",["Passaporte literário","Cidadão do mundo"],[5,15],comPais,new Set(comPais.map(pais)).size);
  const brasileiras = comPais.filter(l=>["BR","brasil","brazil"].includes(pais(l) ?? ""));
  adicionar("brasileiros","Raízes brasileiras","O mundo em páginas",5,brasileiras,new Set(brasileiras.map(l=>l.autor.trim().toLowerCase()).filter(Boolean)).size);
  const grupos = {
    americaLatina: "AR BO BR CL CO CR CU DO EC SV GT HT HN MX NI PA PY PE UY VE",
    africa: "DZ AO BJ BW BF BI CV CM CF TD KM CG CD DJ EG GQ ER SZ ET GA GM GH GN GW CI KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW",
    asia: "AF AM AZ BH BD BT BN KH CN CY GE IN ID IR IQ IL JP JO KZ KW KG LA LB MY MV MN MM NP KP KR OM PK PS PH QA SA SG LK SY TJ TH TL TR TM AE UZ VN YE",
    europa: "AL AD AT BY BE BA BG HR CZ DK EE FI FR DE GR HU IS IE IT XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SE CH UA GB VA",
    americaNorte: "AG BS BB BZ CA CR CU DM DO SV GD GT HT HN JM MX NI PA KN LC VC TT US",
    americaSul: "AR BO BR CL CO EC GY PY PE SR UY VE",
    oceania: "AU FJ KI MH FM NR NZ PW PG WS SB TO TV VU",
    lusofonos: "AO BR CV GW MZ PT ST TL GQ",
  };
  const pertence = (l: LivroSalvo, grupo: string) => !!l.autoriaPais?.codigo && grupo.split(" ").includes(l.autoriaPais.codigo.toUpperCase());
  const autoresDistintos = (ls: LivroSalvo[]) => new Set(ls.map(l=>l.autor.trim().toLowerCase()).filter(Boolean)).size;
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
  const mulheresPais = mulheres.flat().filter(l=>l.autoriaGenero==="feminina" && !!l.autoriaPais?.nome);
  adicionar("mulheres-mundo","Mulheres do mundo","Vozes que merecem ser ouvidas",5,mulheresPais,new Set(mulheresPais.map(pais)).size);

  if (perfil) {
    const favoritos = unicos.filter(l=>perfil.favoritos.includes(l.id));
    adicionar("canon","Meu cânone pessoal","Nas margens",4,favoritos);
    serie("Nas margens","estantes",["Curador de histórias","Minha própria biblioteca"],[1,5],[],perfil.estantesProprias.length);
    adicionar("estante-publica","Estante aberta","Histórias compartilhadas",1,[],perfil.estantesProprias.filter(e=>e.publica).length);
    adicionar("meu-bookside","Meu Bookside","Entre segredos",1,[],perfil.bookside ? 1 : 0);
    adicionar("foi-amor","Foi amor mesmo","Entre segredos",1,releituras.filter(l=>perfil.favoritos.includes(l.id) || l.amei));
    const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
    const gostos = new Set(perfil.gostos.map(normalizar));
    const fora = gostos.size ? lidos.filter(l=>{const g=generoDoLivro(l);return !!g && !gostos.has(normalizar(g));}) : [];
    adicionar("fora-bolha","Fora da bolha","Além das páginas",1,fora);
    adicionar("favorito-inesperado","Inesperadamente meu favorito","Entre segredos",1,fora.filter(l=>perfil.favoritos.includes(l.id) || l.amei));
  }
  adicionar("primeiro-clube","Encontrei minha gente","Histórias compartilhadas",1,[],social?.clubes ?? 0);
  adicionar("criar-clube","A mesa está posta","Histórias compartilhadas",1,[],social?.criados ?? 0);
  adicionar("iniciar-coread","Lendo lado a lado","Histórias compartilhadas",1,[],social?.coreads ?? 0);
  if (juntas !== undefined) serie("Histórias compartilhadas","juntas",["Até a última página","Companhia literária"],[1,5],[],juntas);
  adicionar("saiu-estante","Finalmente saiu da estante","Entre segredos",1,unicos.filter(l=>l.status==="lido" && (l.historicoStatus ?? []).some((h,i,a)=>h.para==="quero" && a.slice(i+1).some(t=>t.para==="lendo" && Date.parse(t.em)-Date.parse(h.em)>=365*864e5))));
  adicionar("reencontro","Reencontro marcado","Entre segredos",1,unicos.filter(l=>l.status==="lido" && !!l.iniciadoEm && !!l.lidoEm && (l.releituras ?? []).some(r=>!!r.lidoEm && Date.parse(l.iniciadoEm!) - Date.parse(r.lidoEm!)>=365*864e5)));
  return selos;
}

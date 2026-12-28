"use client";

/** Curadoria pessoal: afinidade literária, autores, leitores parecidos e descobertas, com catálogo de reserva. */
import { pareceSpoiler } from "@/lib/spoilers";
import { perfilAfinidade, ordenarAfinidade, gosto, temas, chaveTema, generico, normal, mesmaObra, type Grupo } from "@/lib/afinidade-literaria";
import { naoLiterario } from "@/lib/descoberta-qualidade";
import { useEffect, useMemo, useState } from "react";
import {
  naEstante,
  assuntoDoGosto,
  chaveTitulo,
  lembrarLivros,
  livrosDoGoogle,
  type LivroBusca,
} from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { pareceIngles } from "@/lib/fontes";
import { normalizar } from "@/lib/importar";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import { RESERVA } from "@/lib/reserva";
import { arquetipos, type ArquetipoId } from "@/lib/teste";
import { CATALOGO as CARTAS_ENTRELINHAS, ehCarta, nomeDaCarta } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";

export type Indicacao = LivroBusca & {
  motivo: string;
  grupo?: Grupo;
  afinidadeSocial?: number;
  /** em alta no the bookside: a média das notas de quem leu e quantas notas */
  notaApp?: number;
  avaliacoesApp?: number;
  /** um trecho de resenha de quem leu, e o nome dela */
  resenhaApp?: { texto: string; de: string };
};

const SESSAO = "bookside-indicacoes-v3";
const PASSADOS = "bookside-passados";
/** Histórico local por conta, usado também para aprender com títulos pulados. */
const poolDaPessoa = () => `bookside-indicacoes-pool-v3:${usePerfil.getState().usuario || "visitante"}`;
/** capas/edições achadas para os livros da reserva */
const RESERVA_ACHADOS = "bookside-reserva-achados";

function lerJson<T>(chave: string, padrao: T): T {
  try {
    return (JSON.parse(localStorage.getItem(chave) ?? "null") as T) ?? padrao;
  } catch {
    return padrao;
  }
}
function gravarJson(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* sem armazenamento */
  }
}

function guardarNoPool(lista: Indicacao[]) {
  const vistos = new Set<string>();
  const junto = [...lista, ...lerJson<Indicacao[]>(poolDaPessoa(), [])].filter((x) => {
    const k = chaveTitulo(x.titulo);
    if (vistos.has(k)) return false;
    vistos.add(k);
    return true;
  });
  gravarJson(poolDaPessoa(), junto.slice(0, 250));
}

const slug = (t: string) =>
  normalizar(t)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** a reserva, com os gêneros da pessoa primeiro (e a edição achada, quando já achou) */
function daReserva(generos: string[]): Indicacao[] {
  const achados = lerJson<Record<string, Indicacao>>(RESERVA_ACHADOS, {});
  const lista = montarReserva(generos, achados);
  // a página do livro abre direto com esses dados
  lembrarLivros(lista);
  return lista;
}
function montarReserva(
  generos: string[],
  achados: Record<string, Indicacao>,
): Indicacao[] {
  const gs = generos.map((g) => g.toLowerCase());
  const comGosto = (r: (typeof RESERVA)[number]) =>
    r.generos.some((g) => gs.includes(g));
  return [
    ...sortear(RESERVA.filter(comGosto)),
    ...sortear(RESERVA.filter((r) => !comGosto(r))),
  ].map((r) => {
    const g = r.generos.find((x) => gs.includes(x)) ?? r.generos[0];
    const motivo = comGosto(r)
      ? `Pelo seu interesse em ${g}`
      : `Uma descoberta da seleção Bookside`;
    const achado = achados[chaveTitulo(r.titulo)];
    if (achado) return { ...achado, motivo, grupo: comGosto(r) ? "temas" : "descobertas" };
    const id = `reserva-${slug(r.titulo)}`;
    return {
      id,
      titulo: r.titulo,
      autor: r.autor,
      cor: corDoLivro(id),
      genero: g,
      grupo: comGosto(r) ? "temas" : "descobertas",
      motivo,
    };
  });
}

/** acha a edição em português (capa, sinopse) de um livro da reserva; guarda para as próximas vezes */
async function acharEdicao(l: Indicacao): Promise<Indicacao | null> {
  const sobrenome = l.autor.split(" ").pop() ?? l.autor;
  const achados = await livrosDoGoogle(
    `intitle:"${l.titulo.split(":")[0]}" inauthor:"${sobrenome}"`,
    "pt",
  ).catch(() => [] as LivroBusca[]);
  const x = achados.find((a) => a.capa && emPortugues(a) && mesmaObra(a, l));
  if (!x) return null;
  const pronto: Indicacao = { ...x, motivo: l.motivo, grupo: l.grupo };
  const todos = lerJson<Record<string, Indicacao>>(RESERVA_ACHADOS, {});
  todos[chaveTitulo(l.titulo)] = pronto;
  gravarJson(RESERVA_ACHADOS, todos);
  lembrarLivros([pronto]);
  return pronto;
}

/** livros que a pessoa tocou em "passar": não voltam a aparecer (fica no perfil, vale em todo aparelho) */
export function lembrarPassado(titulo: string) {
  const { passados = [], atualizar } = usePerfil.getState();
  atualizar({
    passados: [...new Set([...passados, chaveTitulo(titulo)])].slice(-500),
  });
}
function passados(): Set<string> {
  const doPerfil = usePerfil.getState().passados ?? [];
  // os que ficaram só neste navegador (versão antiga) entram também
  let antigos: string[] = [];
  try {
    antigos = JSON.parse(localStorage.getItem(PASSADOS) ?? "[]") as string[];
  } catch {
    /* sem localStorage */
  }
  return new Set([...doPerfil, ...antigos]);
}

/** leva os "passar" antigos (só deste navegador) para o perfil, uma vez */
export function migrarPassados() {
  try {
    const antigos = JSON.parse(
      localStorage.getItem(PASSADOS) ?? "[]",
    ) as string[];
    if (!antigos.length) return;
    const { passados: atuais = [], atualizar } = usePerfil.getState();
    atualizar({
      passados: [...new Set([...atuais, ...antigos])].slice(-500),
    });
    localStorage.removeItem(PASSADOS);
  } catch {
    /* sem localStorage */
  }
}

/** "Anxious People | Gente ansiosa" → "Gente ansiosa" */
function parteEmPortugues(t: string) {
  const partes = t.split(/\s*[|/]\s*/).filter(Boolean);
  return partes.length > 1 ? (partes.find((p) => !pareceIngles(p)) ?? t) : t;
}

/** é edição em português? (o Google diz o idioma; a sinopse confirma) */
/** edição em português (idioma da edição + o título/sinopse não parecem inglês) */
export const emPortugues = (l: LivroBusca) =>
  l.idioma === "pt" && !pareceIngles(`${l.titulo} ${l.sinopse ?? ""}`) && !naoLiterario(l);

/** gênero da estante (em português ou como o Google manda) → assunto de busca */
function assuntoDe(genero: string) {
  const g = genero.toLowerCase();
  return (
    assuntoDoGosto[g] ??
    (/^[a-z ]+$/.test(normalizar(g)) && !assuntoDoGosto[g] ? g : undefined)
  );
}

/** Gêneros preferidos, ponderados por notas e classificações manuais. */
function generosQueLe(livros: LivroSalvo[], gostos: string[], favoritos: string[] = []) {
  const perfil = perfilAfinidade(livros, favoritos, gostos);
  const nomes = [...gostos, ...livros.flatMap(l => [l.classificacao?.genero, ...(l.classificacao?.secundarios ?? []), l.genero])].filter((g): g is string => !!g && !generico(g));
  const porChave = new Map(nomes.map(g => [chaveTema(g), g.toLowerCase()]));
  const canonicos: Record<string,string> = { "ficcao cientifica":"ficção científica", "ficcao historica":"ficção histórica", "ficcao literaria":"ficção literária", "misterio":"mistério", "classicos":"clássicos", "historias de familia":"histórias de família", "nao ficcao":"não ficção" };
  return perfil.prioritarios.filter(g => porChave.has(g)).map(g => canonicos[g] ?? (g !== normal(porChave.get(g)!) ? g : porChave.get(g)!));
}

const sortear = <T>(l: T[]) =>
  l
    .map((x) => ({ x, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ x }) => x);

async function emAltaNoApp(): Promise<Indicacao[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("livros_em_alta", { p_dias: 60 });
  if (error || !data) return [];
  return (
    (
      data as {
        id: string;
        titulo: string;
        autor: string;
        capa: string | null;
        pessoas: number;
        sinopse?: string | null;
        media?: number | string | null;
        avaliacoes?: number | null;
        resenha?: string | null;
        resenha_de?: string | null;
      }[]
    )
      // só os que estão em português (ou a parte em português do título)
      .map((x) => ({ ...x, titulo: parteEmPortugues(x.titulo) }))
      .filter((x) => !pareceIngles(x.titulo))
      .map((x) => ({
        id: x.id,
        titulo: x.titulo,
        autor: x.autor || "autoria desconhecida",
        capa: x.capa ?? undefined,
        cor: corDoLivro(x.id),
        motivo: `em alta no the bookside · ${x.pessoas} ${x.pessoas === 1 ? "leitor" : "leitores"}`,
        sinopse: x.sinopse || undefined,
        notaApp: x.media ? Number(x.media) || undefined : undefined,
        avaliacoesApp: x.avaliacoes ? Number(x.avaliacoes) : undefined,
        resenhaApp:
          x.resenha && x.resenha_de && !pareceSpoiler(x.resenha)
            ? { texto: x.resenha, de: x.resenha_de }
            : undefined,
      }))
  );
}

/** termos em português para cada gênero: trazem bem mais edições brasileiras que o "subject" do Google */
const TERMO_PT: Record<string, string> = {
  romance: "romance contemporâneo",
  suspense: "suspense psicológico",
  "ficção científica": "ficção científica",
  "não ficção": "não ficção",
  poesia: "poesia",
  fantasia: "fantasia",
  drama: "drama",
  clássicos: "clássicos da literatura",
  humor: "comédia romântica",
  "histórias de família": "saga familiar",
  biografia: "biografia",
  terror: "terror",
  thrillers: "thriller",
  mystery: "romance policial",
  "ficção histórica": "ficção histórica",
  "ficção literária": "romance literário",
};
const termoPt = (g: string) => TERMO_PT[g.toLowerCase()] ?? g.toLowerCase();

const buscarPt = (q: string, motivo: string, grupo: Grupo, novos = false) =>
  livrosDoGoogle(q, "pt", undefined, {
    novos,
    inicio: novos ? 0 : Math.floor(Math.random() * 3) * 10,
  })
    .then((l) =>
      l.filter((x) => x.capa && emPortugues(x)).map((x) => ({ ...x, motivo, grupo })),
    )
    .catch(() => [] as Indicacao[]);

/** Só resultados cuja classificação confirme o gênero solicitado. */
const porGenero = (g: string, motivo: string, grupo: Grupo, novos = false) =>
  Promise.all([
    assuntoDe(g) ? buscarPt(`subject:"${assuntoDe(g)}"`, motivo, grupo, novos) : [],
    buscarPt(termoPt(g), motivo, grupo, novos),
  ]).then(([a, b]) => intercalar([b, a]).filter(l =>
    temas(l).includes(chaveTema(g)) &&
    (!novos || (!!l.ano && l.ano >= new Date().getFullYear() - 1 && (!l.avaliacao?.total || l.avaliacao.media >= 3.5)))
  ));

/** os mais lidos/em alta no mundo (Open Library), na edição em português */
async function tendencias(periodo: "ano" | "mes", motivo: string) {
  try {
    const r = await fetch(`/api/tendencias?periodo=${periodo}`);
    if (!r.ok) return [] as Indicacao[];
    const { livros = [] } = (await r.json()) as { livros?: LivroBusca[] };
    return livros.map(
      (l): Indicacao => ({ ...l, cor: corDoLivro(l.id), motivo, grupo: "descobertas" }),
    );
  } catch {
    return [] as Indicacao[];
  }
}

/** junta listas alternando entre elas, sem títulos repetidos */
function intercalar(fontes: Indicacao[][], max = 40) {
  const vistos = new Set<string>();
  const lista: Indicacao[] = [];
  for (let i = 0; lista.length < max && fontes.some((f) => f[i]); i++)
    for (const f of fontes) {
      const x = f[i];
      if (x && !vistos.has(chaveTitulo(x.titulo))) {
        vistos.add(chaveTitulo(x.titulo));
        lista.push(x);
      }
    }
  return lista;
}

/**
 * Indicações da IA (Gemini, pela rota do app): ela escolhe títulos pelo gosto da
 * pessoa; o app acha cada um no catálogo (capa, edição em português).
 */
async function sugestoesDaIA(
  livros: LivroSalvo[],
  gostos: string[],
  tipo: { id: string; nome: string } | null,
  favoritos: string[],
): Promise<Indicacao[]> {
  if (!supabase) return [];
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return [];
  const perfil = perfilAfinidade(livros, favoritos, gostos);
  const amados = perfil.queridos.slice(0, 15).map(l => `${l.titulo} (${l.autor})${l.nota ? ` · ${l.nota} estrelas` : ""}${l.sensacoes?.length ? ` · sensações: ${l.sensacoes.slice(0,5).join(", ")}` : ""}${temas(l).length ? ` · temas: ${temas(l).slice(0,4).join(", ")}` : ""}`);
  const naoCurtiu = livros.filter(l => gosto(l,favoritos)<0).slice(0,8).map(l => `${l.titulo} (${l.autor})`);
  const r = await fetch("/api/ia/sugestoes", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      amados,
      naoCurtiu,
      tenho: livros.slice(0, 60).map((l) => l.titulo),
      generos: generosQueLe(livros, gostos, favoritos).slice(0, 6),
      tipo: tipo?.nome,
    }),
  });
  if (!r.ok) return [];
  const { livros: sugeridos = [] } = (await r.json()) as {
    livros?: { titulo: string; autor: string; motivo: string; base?: string; categoria?: string }[];
  };
  const achados = await Promise.all(
    sugeridos.slice(0, 12).map((s) =>
      livrosDoGoogle(
        `intitle:"${s.titulo}" inauthor:"${s.autor.split(" ").pop()}"`,
        "pt",
      )
        .then((ls) => ls.find((x) => x.capa && emPortugues(x) && mesmaObra(x, s)))
        .then((x): Indicacao | null =>
          x ? { ...x, grupo: s.categoria === "descoberta" ? "descobertas" : perfil.queridos.some(l => normal(l.titulo) === normal(s.base ?? "")) ? "parecidos" : "temas", motivo: perfil.queridos.some(l => normal(l.titulo) === normal(s.base ?? "")) ? `Porque você gostou de ${s.base}: ${s.motivo || "afinidade literária sugerida pela IA"}` : s.motivo || "Sugestão da curadoria por IA" } : null,
        )
        .catch(() => null),
    ),
  );
  return achados.filter((x): x is Indicacao => !!x);
}

/** Afinidade social: pessoas seguidas com pelo menos uma obra querida em comum. */
async function leitoresParecidos(livros: LivroSalvo[], favoritos: string[]): Promise<Indicacao[]> {
  const queridos = livros.filter(l => gosto(l, favoritos) >= 4);
  if (!queridos.length) return [];
  const { estantesDasAmigas } = await import("@/lib/social");
  const estantes = await estantesDasAmigas();
  const lista: Indicacao[] = [];
  for (const { livros: outros } of estantes) {
    const bem = outros.filter(l => (l.nota ?? 0) >= 4);
    const comuns = queridos.filter(l => bem.some(o => mesmaObra(l,o)));
    if (!comuns.length) continue;
    for (const l of bem) {
      if (!l.capa || pareceIngles(l.titulo) || naoLiterario(l)) continue;
      lista.push({ id:l.id, titulo:l.titulo, autor:l.autor, capa:l.capa, cor:corDoLivro(l.id), grupo:"leitores", afinidadeSocial: Math.min(1,comuns.length/3), motivo:`Bem avaliado por quem também gostou de ${comuns[0].titulo}` });
    }
  }
  return lista;
}

async function montar(
  livros: LivroSalvo[],
  favoritos: string[],
  gostos: string[],
  tipo: { id: string; nome: string } | null,
): Promise<Indicacao[]> {
  const fora = passados();
  const pulados = lerJson<Indicacao[]>(poolDaPessoa(), []).filter(l => fora.has(chaveTitulo(l.titulo)));
  const perfil = perfilAfinidade(livros, favoritos, gostos, pulados);
  const autoras = [...perfil.autores].filter(([,p])=>p>=4).sort((a,b)=>b[1]-a[1]).map(([k])=>livros.find(l=>normal(l.autor)===k)?.autor).filter((a): a is string=>!!a && !a.startsWith("autoria")).slice(0,3);
  const assuntos = generosQueLe(livros, gostos, favoritos).slice(0,3).filter(g=>(perfil.pontos.get(chaveTema(g))??0)>0);
  const fontes = await Promise.all([
    sugestoesDaIA(livros, gostos, tipo, favoritos).catch(() => [] as Indicacao[]),
    ...autoras.map(a => buscarPt(`inauthor:"${a}"`, `Mais de ${a}, um autor do seu gosto`, "autores").then(ls=>ls.filter(l=>normal(l.autor)===normal(a)))),
    leitoresParecidos(livros,favoritos).catch(()=>[] as Indicacao[]),
    emAltaNoApp().then(ls=>ls.map(l=>({...l,grupo:"descobertas" as const}))).catch(() => [] as Indicacao[]),
    tendencias("mes", "Em alta no mundo").then(sortear),
    ...(tipo ? (ASSUNTOS_DO_TIPO[tipo.id] ?? []) : []).slice(0,1).map(g => porGenero(g, `Pelo seu arquétipo · ${g}`, "temas")),
    ...cartaDaPessoa().flatMap(c => CARTAS_ENTRELINHAS[c].curadoria.slice(0,3).map(x =>
      livrosDoGoogle(`intitle:"${x.titulo}" inauthor:"${x.autor}"`, "pt", undefined, { inicio:0 })
        .then(ls=>ls.filter(y=>y.capa && emPortugues(y) && mesmaObra(y,x)).slice(0,1).map(y=>({...y,grupo:"temas" as const,motivo:`Pela carta ${nomeDaCarta(c,usePerfil.getState().tratamento)}`})))
        .catch(()=>[] as Indicacao[]))),
    ...assuntos.map(g=>porGenero(g,`Pelo seu interesse em ${g}`,"temas")),
    ...assuntos.slice(0,2).map(g=>porGenero(g,`Edição recente · ${g}`,"lancamentos",true)),
  ]);
  const tenho=naEstante(livros);
  const lista=ordenarAfinidade(fontes.flat().filter(l=>l.capa && !tenho(l) && !fora.has(chaveTitulo(l.titulo)) && !naoLiterario(l)), perfil, 30);
  lembrarLivros(lista);
  return lista;
}

let emAndamento: { assinatura: string; promessa: Promise<Indicacao[]> } | null =
  null;

/** As indicações da visita (guardadas na sessão para não buscar a cada tela). */
/** a "chave" das indicações: muda quando mudam os gostos, os favoritos ou o tipo de leitora */
function assinaturaDasIndicacoes(e: Pick<ReturnType<typeof usePerfil.getState>, "favoritos" | "gostos" | "bookside" | "livros" | "usuario">, carta: string, rodada = 0) {
  return [
    e.usuario,
    JSON.stringify(e.livros.filter(l=>l.status==="lido" || l.status==="abandonado" || l.nota!=null || l.amei || l.reacao || e.favoritos.includes(l.id)).map(l=>[l.id,l.titulo,l.autor,l.nota,l.amei,l.reacao,l.status,l.genero,l.categorias,l.classificacao,l.sensacoes,l.recomendaria,l.releria]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))),
    (e.favoritos ?? []).join(","),
    (e.gostos ?? []).join(","),
    e.bookside?.principal ?? "",
    carta,
    rodada,
  ].join("|");
}
const VALIDADE = 12 * 3600e3;

/** a carta de nas entrelinhas (a do perfil ou o último resultado) */
function cartaDaPessoa(): ("D" | "X" | "R" | "S" | "W" | "N" | "C" | "E")[] {
  const c = usePerfil.getState().cartaLiteraria?.carta ?? useEntrelinhas.getState().resultado?.carta;
  return ehCarta(c) ? [c] : [];
}

function guardadas(assinatura: string): Indicacao[] | null {
  try {
    const salvo = JSON.parse(localStorage.getItem(SESSAO) ?? "null") as {
      assinatura: string;
      em: number;
      lista: Indicacao[];
    } | null;
    if (
      salvo?.assinatura === assinatura &&
      salvo.lista.length &&
      Date.now() - salvo.em < VALIDADE
    ) {
      // a página do livro abre direto com os dados (capa, sinopse) que vieram daqui
      lembrarLivros(salvo.lista);
      return salvo.lista;
    }
  } catch {
    /* sem armazenamento */
  }
  return null;
}

/** busca (ou reaproveita) as indicações; a mesma busca em andamento é compartilhada */
function obterIndicacoes(assinatura: string): Promise<Indicacao[]> {
  const pronta = guardadas(assinatura);
  if (pronta) return Promise.resolve(pronta);
  if (emAndamento?.assinatura === assinatura) return emAndamento.promessa;
  const e = usePerfil.getState();
  const dono = e.usuario;
  const promessa = montar(
    e.livros,
    e.favoritos,
    e.gostos,
    e.bookside
      ? (arquetipos[e.bookside.principal as ArquetipoId] ?? null)
      : null,
  ).then((lista) => {
    if (usePerfil.getState().usuario !== dono) return [];
    if (lista.length) guardarNoPool(lista);
    try {
      if (lista.length)
        localStorage.setItem(
          SESSAO,
          JSON.stringify({ assinatura, em: Date.now(), lista }),
        );
    } catch {
      /* sem armazenamento */
    }
    return lista;
  });
  const pedido = { assinatura, promessa };
  emAndamento = pedido;
  const liberar = () => { if (emAndamento === pedido) emAndamento = null; };
  void promessa.then(liberar, liberar);
  return promessa;
}

/** prepara as indicações em segundo plano, para o "descobrir" abrir já com o livro na tela */
export function preaquecerIndicacoes() {
  void obterIndicacoes(assinaturaDasIndicacoes(usePerfil.getState(), cartaDaPessoa().join(""))).catch(() => {});
}

/** As indicações (guardadas por 12 horas neste aparelho para abrir na hora). */
export function useIndicacoes({ mostrarReserva = false } = {}) {
  const livros = usePerfil((s) => s.livros);
  const favoritos = usePerfil((s) => s.favoritos);
  const gostos = usePerfil((s) => s.gostos);
  const bookside = usePerfil((s) => s.bookside);
  const cartaDoPerfil = usePerfil((s) => s.cartaLiteraria?.carta);
  const cartaDoTeste = useEntrelinhas((s) => s.resultado?.carta);
  const carta = cartaDoPerfil ?? cartaDoTeste;
  const [rodada, setRodada] = useState(0);
  const usuario = usePerfil(s=>s.usuario);
  const assinatura = assinaturaDasIndicacoes({ favoritos, gostos, bookside, livros, usuario }, ehCarta(carta) ? carta : "", rodada);
  const pulados = usePerfil(s=>s.passados);
  const [lista, setLista] = useState<Indicacao[] | null>(() =>
    typeof window === "undefined" ? null : guardadas(assinatura),
  );

  useEffect(() => {
    let vivo = true;
    setLista(guardadas(assinatura));
    obterIndicacoes(assinatura)
      .then((l) => vivo && setLista(l))
      .catch(() => vivo && setLista([]));
    return () => {
      vivo = false;
    };
  }, [assinatura]);

  const tenho = useMemo(() => naEstante(livros), [livros]);
  const [trocas, setTrocas] = useState<Record<string, Indicacao>>({});
  const final = useMemo(() => {
    if (lista === null && !mostrarReserva) return [];
    const fora = passados();
    const vistos = new Set<string>();
    const serve = (l: Indicacao) => {
      const k = chaveTitulo(l.titulo);
      if (vistos.has(k) || tenho(l) || fora.has(k)) return false;
      vistos.add(k);
      return true;
    };
    const perfil = perfilAfinidade(livros, favoritos, gostos, lerJson<Indicacao[]>(poolDaPessoa(), []).filter(l=>fora.has(chaveTitulo(l.titulo))));
    const daVez = ordenarAfinidade(lista ?? [], perfil, 30).filter(serve);
    if (daVez.length >= 8) return daVez;
    // a busca veio fraca (sem internet, limite do Google…): completa com o que
    // já veio antes e com a reserva — o descobrir nunca fica vazio
    const antigas = ordenarAfinidade(lerJson<Indicacao[]>(poolDaPessoa(), []), perfil, 30).filter(serve);
    const reserva = daReserva(generosQueLe(livros, gostos, favoritos))
      .map((r) => trocas[r.id] ?? r)
      .filter(serve);
    return [...daVez, ...antigas.slice(0, 15), ...reserva].slice(0, 30);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lista, tenho, trocas, rodada, mostrarReserva, pulados, favoritos, gostos, livros, usuario]);

  // os livros da reserva ganham capa e sinopse quando o catálogo responde
  useEffect(() => {
    if (lista === null) return;
    const sem = final
      .filter((l) => l.id.startsWith("reserva-") && !trocas[l.id])
      .slice(0, 6);
    if (!sem.length) return;
    let vivo = true;
    void Promise.all(
      sem.map((l) => acharEdicao(l).then((x) => [l.id, x] as const)),
    ).then((pares) => {
      if (!vivo) return;
      const novas = Object.fromEntries(
        pares.filter((p): p is readonly [string, Indicacao] => !!p[1]),
      );
      if (Object.keys(novas).length) setTrocas((t) => ({ ...t, ...novas }));
    });
    return () => {
      vivo = false;
    };
  }, [final, trocas, lista]);

  return {
    carregando: lista === null,
    lista: final,
    /** busca outra leva (a anterior acabou) */
    maisUmaRodada: () => {
      setLista(null);
      setRodada((r) => r + 1);
    },
  };
}

/** o tipo de leitora (teste) → o que procurar, em português */
const ASSUNTOS_DO_TIPO: Record<string, string[]> = {
  coruja: ["thriller", "aventura"],
  detetive: ["romance policial", "mistério"],
  coracao: ["romance", "drama"],
  viajante: ["fantasia", "ficção científica"],
  guardia: ["clássicos da literatura", "romance histórico"],
  curiosa: ["literatura contemporânea", "biografia"],
  aconchego: ["comédia romântica", "romance"],
  entrelinhas: ["poesia", "literatura brasileira"],
};

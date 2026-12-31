"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CapaAuto } from "@/components/CapaAuto";
import { CartaoDoTipo } from "@/components/desafios/CartaoDoTipo";
import { Cartela, idDoTipo, useIdentidade, type IdTipo } from "@/components/desafios/Identidade";
import { TelaCheia } from "@/components/ui/TelaCheia";
import { generosValidosDoLivro } from "@/lib/genero-seguro";
import { meusClubes } from "@/lib/clubes";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta } from "@/lib/social";
import {
  casasDoBingo,
  casasPara,
  criarDesafio,
  editarDesafio,
  diaHoje,
  somarDias,
  modelos,
  unidade,
  visibilidadeDe,
  type Desafio,
  type DadosDesafio,
  type TipoDesafio,
  type FiltroDesafio,
  type VisibilidadeDesafio,
  type EntradaDesafio,
  type CasaPersonalizada,
} from "@/lib/desafios";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { PainelContextual } from "@/components/PainelContextual";
import { CLASSE_VOLTAR, SetaVoltar, Voltar } from "@/components/Voltar";
import { tirarDoCaminho } from "@/lib/navegacao";

const TIPOS: {
  id: IdTipo;
  nome: string;
  descricao: string;
  /** como funciona, contado para quem está escolhendo a meta */
  regra: string;
  tipo: TipoDesafio;
  filtro?: FiltroDesafio;
  meta: number;
}[] = [
  { id: "livros", nome: "ler livros", descricao: "termine a quantidade que você escolher", regra: "cada livro que você termina entra na conta sozinho. reler também vale.", tipo: "livros", meta: 4 },
  { id: "paginas", nome: "somar páginas", descricao: "cada página registrada conta", regra: "conta tudo o que você registra, mesmo dos livros que ainda não terminou.", tipo: "paginas", meta: 800 },
  { id: "dias", nome: "criar o hábito", descricao: "um pouco por dia, no seu ritmo", regra: "cada dia com leitura acende uma casa. pode faltar um dia, o que já acendeu fica.", tipo: "dias", meta: 7 },
  { id: "pilha", nome: "desencalhar", descricao: "só vale o que já estava na estante", regra: "valem os livros que já estavam na sua estante antes de o desafio começar.", tipo: "pilha", meta: 3 },
  { id: "bingo", nome: "bingo", descricao: "nove missões para completar a cartela", regra: "cada livro terminado pode marcar as casas em que ele se encaixa.", tipo: "bingo", meta: 9 },
  { id: "minutos", nome: "tempo de leitura", descricao: "some minutos no modo foco", regra: "cada sessão no modo foco soma os minutos que você leu.", tipo: "minutos", meta: 600 },
  { id: "autor-novo", nome: "autores novos", descricao: "gente que você nunca leu", regra: "conta cada autor que você ainda não tinha lido antes de começar.", tipo: "livros", filtro: "autor-novo", meta: 5 },
  { id: "classico", nome: "clássicos", descricao: "os que atravessaram o tempo", regra: "contam os livros marcados com o gênero clássicos.", tipo: "livros", filtro: "classico", meta: 3 },
  { id: "genero", nome: "um gênero", descricao: "mergulhe em um só", regra: "contam os livros terminados que têm esse gênero na sua estante.", tipo: "livros", meta: 3 },
  { id: "lista", nome: "minha lista", descricao: "os livros que você escolher", regra: "cada livro da lista vale uma vez, quando você termina.", tipo: "livros", meta: 3 },
];
const campos =
  "mt-1.5 min-h-12 w-full rounded-2xl bg-(--bloco) px-4 py-3 text-[16px] font-normal outline-none placeholder:text-current/55 focus:outline-2 focus:outline-current disabled:opacity-65";
function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block text-[13px]">
      {rotulo}
      {children}
    </label>
  );
}
/** uma escolha de sim ou não, com a chavinha do app */
function Chave({ ligada, onMudar, children, disabled = false }: { ligada: boolean; onMudar: (b: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} disabled={disabled} onClick={() => onMudar(!ligada)} className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-[15px] leading-snug disabled:opacity-60">
      <span>{children}</span>
      <span aria-hidden className={`relative h-6 w-10 flex-none rounded-full transition-colors ${ligada ? "bg-(--marca)" : "bg-(--vazio)"}`}><span className={`absolute top-[3px] size-[18px] rounded-full ${ligada ? "bg-(--estrela)" : "bg-creme-quente"} transition-all ${ligada ? "left-[19px]" : "left-[3px]"}`} /></span>
    </button>
  );
}
const pilula = (on: boolean) => `min-h-11 rounded-full px-[18px] text-[14px] font-semibold transition-colors ${on ? "bg-(--marca) text-(--estrela)" : "bg-(--bloco)"}`;
const bloco = "rounded-[26px] bg-(--bloco) p-5";
/** de quanto em quanto o + e o − andam */
const PULO: Partial<Record<TipoDesafio, number>> = { paginas: 50, minutos: 30 };
const PRAZOS = [["1 semana", 7], ["1 mês", 30], ["3 meses", 90]] as const;
const diaCurto = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
/** o nome de quem não escreveu nenhum: "5 autores novos", "desencalhar 3 livros" */
function nomePadrao(t: (typeof TIPOS)[number], n: number, genero: string) {
  const livros = `${n} ${n === 1 ? "livro" : "livros"}`;
  if (t.id === "pilha") return `desencalhar ${livros}`;
  if (t.id === "autor-novo") return `${n} ${n === 1 ? "autor novo" : "autores novos"}`;
  if (t.id === "classico") return `${n} ${n === 1 ? "clássico" : "clássicos"}`;
  if (t.id === "genero") return genero ? `${livros} de ${genero}` : livros;
  if (t.id === "dias") return `ler por ${n} ${n === 1 ? "dia" : "dias"}`;
  return `${n} ${unidade[t.tipo][n === 1 ? 0 : 1]}`;
}
const defaultCasas = () => casasDoBingo.map((c) => ({ id: c.id, regra: c.id }));
function tipoInicial(d?: Desafio, modelo?: string): IdTipo {
  if (d)
    return idDoTipo(d);
  const m = modelos.find((x) => x.id === modelo);
  return m?.filtro ?? m?.tipo ?? "livros";
}
export function FormularioDesafio({
  original,
  modeloId,
  clubePedido,
  travado = false,
}: {
  original?: Desafio;
  modeloId?: string;
  clubePedido?: string;
  travado?: boolean;
}) {
  const router = useRouter();
  const modelo = modelos.find((m) => m.id === modeloId);
  const clubes = useConsulta(() => meusClubes(), []);
  const estante = usePerfil((s) => s.livros);
  const primeiro = travado ? 2 : 0;
  const [passo, setPasso] = useState(travado ? 2 : original || modelo ? 1 : 0),
    [tipoId, setTipoId] = useState(tipoInicial(original, modeloId));
  const [meta, setMeta] = useState(String(original?.meta ?? modelo?.meta ?? 4));
  const [inicio, setInicio] = useState(original?.inicio ?? diaHoje());
  const [fim, setFim] = useState(
    original?.fim ?? somarDias(diaHoje(), (modelo?.dias ?? 30) - 1),
  );
  const [nome, setNome] = useState(original?.titulo ?? modelo?.titulo ?? "");
  const [descricao, setDescricao] = useState(original?.descricao ?? "");
  const [genero, setGenero] = useState(original?.config?.genero ?? "");
  const [lista, setLista] = useState(original?.config?.lista?.join("\n") ?? "");
  const [novoTitulo, setNovoTitulo] = useState("");
  const [casaAberta, setCasaAberta] = useState<number | null>(null);
  const [outraData, setOutraData] = useState(!!original);
  const [casas, setCasas] = useState<CasaPersonalizada[]>(
    original?.config?.casas ?? defaultCasas(),
  );
  const [registro, setRegistro] = useState<"automatico" | "misto">(
    original?.config?.registro ?? "automatico",
  );
  const [repetir, setRepetir] = useState(
    original?.config?.permitirRepetir !== false,
  );
  const [vis, setVis] = useState<VisibilidadeDesafio>(
    original ? visibilidadeDe(original) : clubePedido ? "clube" : "privado",
  );
  const [clubeId, setClubeId] = useState(
    original?.clube_id ?? clubePedido ?? "",
  );
  const [entrada, setEntrada] = useState<EntradaDesafio>(
    original?.entrada ?? "livre",
  );
  const [limite, setLimite] = useState(
    original?.limite_participantes ? String(original.limite_participantes) : "",
  );
  const [atrasados, setAtrasados] = useState(
    original?.aceitar_apos_inicio !== false,
  );
  const [antes, setAntes] = useState(
    original ? original.contar_antes_entrada !== false : false,
  );
  const [ranking, setRanking] = useState(original?.mostrar_ranking ?? false);
  const [juntos, setJuntos] = useState(original?.config?.juntos ?? false);
  const [salvando, setSalvando] = useState(false),
    [erro, setErro] = useState("");
  const tipo = TIPOS.find((x) => x.id === tipoId) ?? TIPOS[0],
    bingo = tipo.tipo === "bingo";
  const titulos = [
    ...new Set(
      lista
        .split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ].slice(0, 100);
  const quantidade = bingo
    ? 9
    : tipoId === "lista"
      ? titulos.length
      : Number(meta);
  const duracao =
    Math.round((Date.parse(fim) - Date.parse(inicio)) / 864e5) + 1;
  const podeSomar =
    vis !== "privado" && !bingo && tipo.tipo !== "dias" && tipoId !== "lista";
  // cada tipo de desafio já tem a sua cara; os antigos guardam a que foi escolhida quando dava para personalizar
  const visualAntigo = original?.config ? { ...(original.config.tema ? { tema: original.config.tema } : {}), ...(original.config.selo ? { selo: original.config.selo } : {}), ...(original.config.capa ? { capa: original.config.capa } : {}) } : {};
  const config =
    travado && original
      ? original.config
      : {
          ...(tipo.filtro ? { filtro: tipo.filtro } : {}),
          ...(podeSomar && juntos ? { juntos: true } : {}),
          ...visualAntigo,
          ...(tipoId === "genero" ? { genero: genero.trim() } : {}),
          ...(tipoId === "lista" ? { lista: titulos } : {}),
          ...(bingo ? { casas, registro, permitirRepetir: repetir } : {}),
        };
  const titulo =
    nome.trim() ||
    (bingo
      ? "meu bingo literário"
      : tipoId === "lista"
        ? "minha lista de leitura"
        : nomePadrao(tipo, Number.isFinite(quantidade) ? quantidade : 0, genero.trim()));
  const dados: DadosDesafio = {
    titulo,
    descricao,
    tipo: tipo.tipo,
    meta: quantidade,
    inicio,
    fim,
    modelo:
      original && tipoId === tipoInicial(original)
        ? original.modelo
        : modelo && (modelo.filtro ?? modelo.tipo) === tipoId
          ? modelo.id
          : null,
    config,
    visibilidade: vis,
    clubeId: vis === "clube" ? clubeId : null,
    entrada: vis === "privado" ? "livre" : entrada,
    limite_participantes: vis === "privado" || !limite ? null : Number(limite),
    aceitar_apos_inicio: atrasados,
    contar_antes_entrada: antes,
    mostrar_ranking: vis !== "privado" && ranking,
  };
  const regrasOk =
    Number.isInteger(quantidade) &&
    quantidade >= 1 &&
    quantidade <= 100000 &&
    duracao >= 1 &&
    (tipo.tipo !== "dias" || quantidade <= duracao) &&
    (tipoId !== "genero" || !!genero.trim()) &&
    (!bingo || casas.every((c) => c.regra || !!c.texto?.trim()));
  const acessoOk =
    (vis !== "clube" ||
      (!!clubeId && (clubes.dados ?? []).some((c) => c.id === clubeId))) &&
    (!limite ||
      (Number.isInteger(Number(limite)) &&
        Number(limite) >= 1 &&
        Number(limite) <= 10000));
  const ultimo = 2;
  const podeAvancar = passo === 1 ? regrasOk : passo === 2 ? acessoOk : true;
  const irPara = setPasso;
  const falta = passo === 1 && !regrasOk
    ? tipoId === "genero" && !genero.trim() ? "escreva o gênero para continuar"
      : tipoId === "lista" && !titulos.length ? "escolha pelo menos um livro"
        : tipo.tipo === "dias" && quantidade > duracao ? "a meta tem mais dias do que o prazo"
          : duracao < 1 ? "o fim precisa ser depois do começo"
            : bingo ? "escreva o critério das casas em branco" : "confira a meta"
    : passo === 2 && !acessoOk ? (vis === "clube" && !clubeId ? "escolha o clube" : "confira o limite de pessoas") : "";
  const casasProntas = casasPara({ casas } as DadosDesafio["config"]);
  const mudarTitulo = (t: string) => setLista((titulos.includes(t) ? titulos.filter((x) => x !== t) : [...titulos, t]).join("\n"));
  const capinhas = estante.filter((l) => (l.status === "quero" || l.status === "lendo" || l.status === "pausado") && l.capa).slice(0, 40);
  const trocarTipo = (id: IdTipo) => {
    if (travado) return;
    const t = TIPOS.find((x) => x.id === id)!;
    setTipoId(id);
    setMeta(String(t.meta));
    if (!original) setNome("");
    irPara(1);
  };
  async function salvar() {
    if (!regrasOk || !acessoOk || salvando) return;
    setSalvando(true);
    setErro("");
    try {
      const id = original ? original.id : await criarDesafio(dados);
      if (original) await editarDesafio(id, dados, original.codigo);
      // o formulário já salvo sai do caminho: o voltar do desafio não cai nele
      tirarDoCaminho(location.pathname + location.search);
      router.replace(`/desafios/${id}`);
      router.refresh();
    } catch {
      setErro(
        "não foi possível salvar. confira as regras e as vagas; tente novamente.",
      );
      setSalvando(false);
    }
  }
  const { classe, estilo } = useIdentidade(tipoId);
  const vazio = passo === 0;
  // a cartela mostra como fica, já com um pedaço cheio
  const exemplo = Math.max(1, Math.round((quantidade || 1) * 0.3));
  const generosDela = useMemo(() => {
    const conta = new Map<string, number>();
    for (const l of estante) for (const g of generosValidosDoLivro(l)) conta.set(g, (conta.get(g) ?? 0) + 1);
    return [...conta].sort((x, y) => y[1] - x[1]).slice(0, 8).map(([g]) => g.toLocaleLowerCase("pt-BR"));
  }, [estante]);
  const topo = (
    <header className="flex min-h-12 items-center justify-between">
      {passo > primeiro ? <button type="button" aria-label="voltar" onClick={() => irPara(passo - 1)} className={`${CLASSE_VOLTAR} text-inherit`}><SetaVoltar /></button> : <Voltar padrao={original ? `/desafios/${original.id}` : clubePedido ? `/clubes/${clubePedido}` : "/juntos?ver=desafios"} />}
      <span role="img" aria-label={`passo ${passo + 1} de 3`} className="flex items-center gap-1.5">{[0, 1, 2].map((i) => <i key={i} className={`h-1.5 rounded-full bg-current transition-all ${i === passo ? "w-5" : "w-1.5 opacity-25"}`} />)}</span>
      <span aria-hidden className="w-9" />
    </header>
  );
  const rodape = vazio ? undefined : (
    <>
      {falta || erro ? <p role="alert" className="mb-3 text-center text-[13px]">{erro || falta}</p> : null}
      <button type="button" disabled={salvando || !podeAvancar || (passo === ultimo && (!regrasOk || !acessoOk))} onClick={() => (passo < ultimo ? irPara(passo + 1) : void salvar())} className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-(--marca) px-5 text-[16px] font-semibold text-(--estrela) disabled:opacity-45">
        {passo < ultimo ? "continuar" : salvando ? "salvando…" : original ? "salvar" : "criar desafio"}
      </button>
    </>
  );
  return (
    <>
    <TelaCheia chave={passo} classeDoFundo={vazio ? "" : classe} veu={false} estilo={vazio ? undefined : estilo} topo={topo} rodape={rodape}>
      {passo === 0 ? (
        <>
          <h1 className="text-[29px] leading-tight font-semibold tracking-[-.03em]">qual é o <em className="font-accent font-normal">desafio?</em></h1>
          <ul className="mt-5 grid grid-cols-2 gap-3 pb-4 sm:grid-cols-3">
            {TIPOS.map((t) => <li key={t.id} className="min-w-0"><CartaoDoTipo id={t.id} nome={t.nome} texto={t.descricao} aoTocar={() => trocarTipo(t.id)} /></li>)}
          </ul>
        </>
      ) : null}

      {passo === 1 ? (
        <section aria-label="a meta">
          <div className="text-center">
            <p className="text-[14px]">{tipo.nome}</p>
            <h1 className="mt-1 font-accent text-[36px] leading-[1.1] text-balance italic [overflow-wrap:anywhere]">{titulo}</h1>
            {!bingo && tipoId !== "lista" ? (
              <div className="mt-5 flex items-center justify-center gap-4">
                <button type="button" aria-label="diminuir a meta" onClick={() => setMeta(String(Math.max(1, (Number(meta) || 0) - (PULO[tipo.tipo] ?? 1))))} className="grid size-[52px] flex-none place-items-center rounded-full bg-(--bloco) text-[24px]">−</button>
                <input aria-label="meta" type="number" inputMode="numeric" min={1} max={100000} value={meta} onChange={(e) => setMeta(e.target.value)} className={`w-[170px] min-w-0 bg-transparent text-center leading-none font-semibold tracking-[-.05em] !outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none ${meta.length > 3 ? "!text-[60px]" : "!text-[80px]"}`} />
                <button type="button" aria-label="aumentar a meta" onClick={() => setMeta(String(Math.min(100000, (Number(meta) || 0) + (PULO[tipo.tipo] ?? 1))))} className="grid size-[52px] flex-none place-items-center rounded-full bg-(--bloco) text-[24px]">+</button>
              </div>
            ) : null}
          </div>

          {tipoId === "genero" ? (
            <div className={`${bloco} mt-4`}>
              <input aria-label="qual gênero?" className="h-11 w-full bg-transparent text-[17px] font-semibold !outline-none placeholder:font-medium placeholder:text-current/55" maxLength={60} value={genero} onChange={(e) => setGenero(e.target.value)} placeholder="qual gênero?" />
              {generosDela.length ? <div className="mt-2 flex flex-wrap gap-2">{generosDela.map((g) => <button key={g} type="button" aria-pressed={genero.toLocaleLowerCase("pt-BR") === g} onClick={() => setGenero(g)} className={pilula(genero.toLocaleLowerCase("pt-BR") === g)}>{g}</button>)}</div> : null}
            </div>
          ) : null}

          {tipoId === "lista" ? (
            <div className={`${bloco} mt-5`} role="group" aria-label="livros da lista">
              {capinhas.length ? (
                <ul className="grid max-h-[300px] grid-cols-4 gap-3 overflow-y-auto p-1 [scrollbar-width:none]">
                  {capinhas.map((l) => {
                    const on = titulos.includes(l.titulo);
                    return (
                      <li key={l.id} className="min-w-0">
                        <button type="button" aria-pressed={on} aria-label={l.titulo} onClick={() => mudarTitulo(l.titulo)} className="relative block w-full">
                          <CapaAuto livro={l} className={`w-full !rounded-lg transition-opacity ${on ? "" : "opacity-60"}`} />
                          {on ? <span aria-hidden className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full bg-(--marca) text-(--estrela)"><Estrela className="size-4" /></span> : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
              <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = novoTitulo.trim(); if (t && !titulos.includes(t)) mudarTitulo(t); setNovoTitulo(""); }}>
                <input aria-label="outro título" value={novoTitulo} onChange={(e) => setNovoTitulo(e.target.value)} placeholder="ou escreva um título" className={`${campos} !mt-0 min-w-0 flex-1`} />
                <button type="submit" disabled={!novoTitulo.trim()} className={`${pilula(true)} flex-none disabled:opacity-40`}>incluir</button>
              </form>
              {titulos.length ? <ul className="mt-2">{titulos.map((t) => <li key={t} className="flex min-h-11 items-center justify-between gap-3 text-[15px]"><span className="min-w-0 break-words">{t}</span><button type="button" aria-label={`tirar ${t}`} onClick={() => mudarTitulo(t)} className="grid size-11 flex-none place-items-center text-[20px]">×</button></li>)}</ul> : null}
            </div>
          ) : null}

          {bingo ? (
            <div className="mt-5" role="group" aria-label="a cartela">
              <div className="grid grid-cols-3 gap-2">
                {casasProntas.map((c, i) => (
                  <button key={casas[i]?.id ?? c.id} type="button" onClick={() => setCasaAberta(i)} className="grid min-h-[104px] place-items-center rounded-[22px] bg-(--bloco) p-2 text-center text-[12.5px] leading-snug font-semibold [overflow-wrap:anywhere] transition-transform active:scale-[.97] motion-reduce:transition-none">{casas[i]?.regra ? c.texto : casas[i]?.texto || "escreva o seu"}</button>
                ))}
              </div>
              <p className="mt-3 text-center text-[13px]">toque numa casa para trocar a missão</p>
              <div className={`${bloco} mt-4 !py-2`}>
                <Chave ligada={registro === "misto"} onMudar={(b) => setRegistro(b ? "misto" : "automatico")}>confirmar cada casa à mão</Chave>
                <Chave ligada={repetir} onMudar={setRepetir}>o mesmo livro vale em mais de uma casa</Chave>
              </div>
            </div>
          ) : (
            <div className={`${bloco} mt-5`}>
              {quantidade > 0 ? <Cartela id={tipoId} meta={quantidade} valor={exemplo} className={quantidade < 7 || ["livros", "pilha", "autor-novo", "classico", "genero", "lista"].includes(tipoId) ? "mx-auto justify-center" : ""} /> : null}
              <p className={`text-[14px] leading-snug ${quantidade > 0 ? "mt-4" : ""}`}>{tipo.regra}</p>
            </div>
          )}

          <div className={`${bloco} mt-3`} role="group" aria-label="prazo">
            <div className="flex flex-wrap gap-2">
              {PRAZOS.map(([n, dias]) => <button key={n} type="button" aria-pressed={!outraData && duracao === dias} onClick={() => { setOutraData(false); setFim(somarDias(inicio, dias - 1)); }} className={pilula(!outraData && duracao === dias)}>{n}</button>)}
              <button type="button" aria-pressed={outraData} onClick={() => setOutraData(true)} className={pilula(outraData)}>escolher datas</button>
            </div>
            {outraData ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <Campo rotulo="começa"><input type="date" className={`${campos} min-w-0 !px-3`} value={inicio} onChange={(e) => setInicio(e.target.value)} /></Campo>
                <Campo rotulo="termina"><input type="date" className={`${campos} min-w-0 !px-3`} min={inicio} value={fim} onChange={(e) => setFim(e.target.value)} /></Campo>
              </div>
            ) : <p className="mt-3 text-[14px]">de {diaCurto(inicio)} a {diaCurto(fim)}</p>}
          </div>
        </section>
      ) : null}

      {passo === 2 ? (
        <section aria-label="quem participa">
          <h1 className="text-[29px] leading-tight font-semibold tracking-[-.03em]">quem entra <em className="font-accent font-normal">nessa?</em></h1>
          {travado ? <p className="mt-3 text-[14px] leading-snug">o desafio já começou para alguém, então a meta e as regras ficam como estão.</p> : null}
          <div role="radiogroup" aria-label="quem participa" className="mt-4 space-y-2">
            {([["privado", "só eu", "uma meta particular"], ["convite", "quem eu chamar", "entra pelo link ou pelo código"], ["clube", "um clube", "aparece para todo mundo do clube"], ["publico", "todo mundo", "aberto na comunidade"]] as const).map(([v, n, texto]) => (
              <button key={v} type="button" role="radio" aria-checked={vis === v} disabled={travado && v !== vis && (v === "privado" || v === "clube" || vis === "clube")} onClick={() => setVis(v)} className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[24px] px-5 py-3 text-left transition-colors disabled:opacity-45 ${vis === v ? "bg-(--marca) text-(--estrela)" : "bg-(--bloco)"}`}>
                <span><b className="block text-[16px] font-semibold">{n}</b><span className="block text-[13px]">{texto}</span></span>
                {vis === v ? <Estrela className="size-5 flex-none" /> : null}
              </button>
            ))}
          </div>
          {vis === "clube" ? (
            <div role="radiogroup" aria-label="qual clube" className="mt-3 flex flex-wrap gap-2">
              {(clubes.dados ?? []).map((c) => <button key={c.id} type="button" role="radio" aria-checked={clubeId === c.id} disabled={travado} onClick={() => setClubeId(c.id)} className={pilula(clubeId === c.id)}>{c.nome}</button>)}
              {clubes.dados && !clubes.dados.length ? <p className="text-[14px]">você ainda não está em nenhum clube.</p> : null}
            </div>
          ) : null}
          <div className={`${bloco} mt-3`}>
            <label className="block text-[13px]">nome do desafio<input className="mt-0.5 h-10 w-full bg-transparent text-[18px] font-semibold !outline-none placeholder:text-current/75" maxLength={80} value={nome} placeholder={titulo} onChange={(e) => setNome(e.target.value)} /></label>
            <textarea aria-label="descrição, se quiser" className="mt-1 block w-full resize-none bg-transparent text-[15px] leading-snug !outline-none [field-sizing:content] placeholder:text-current/60" rows={1} maxLength={1000} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="conte a ideia, se quiser" />
          </div>
          {vis !== "privado" || inicio < diaHoje() ? (
            <details className={`${bloco} group mt-3 !py-2`} open={!!original}>
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[15px] font-semibold [&::-webkit-details-marker]:hidden">os combinados<svg aria-hidden viewBox="0 0 24 24" className="size-5 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></summary>
              {vis !== "privado" ? <>
                <Chave ligada={entrada === "aprovacao"} onMudar={(b) => setEntrada(b ? "aprovacao" : "livre")}>eu aprovo quem entra</Chave>
                <Chave ligada={atrasados} onMudar={setAtrasados}>dá para entrar depois que começou</Chave>
                <Chave ligada={ranking} onMudar={setRanking}>todo mundo vê o progresso dos outros</Chave>
                {podeSomar ? <Chave ligada={juntos} onMudar={setJuntos} disabled={travado}>todos somam para a mesma meta</Chave> : null}
              </> : null}
              <Chave ligada={antes} onMudar={setAntes} disabled={travado}>vale o que foi lido antes de entrar</Chave>
              {vis !== "privado" ? (
                <label className="flex min-h-12 items-center justify-between gap-4 py-2 text-[15px]">
                  limite de pessoas
                  <input type="number" inputMode="numeric" min={1} max={10000} value={limite} onChange={(e) => setLimite(e.target.value)} placeholder="sem" className="h-11 w-24 rounded-full bg-(--vazio) px-4 text-center text-[16px] !outline-none placeholder:text-current/60" />
                </label>
              ) : null}
            </details>
          ) : null}
          {vis === "convite" && !original ? <p className="mt-4 text-center text-[13px]">o link e o código aparecem assim que você criar.</p> : null}
        </section>
      ) : null}
    </TelaCheia>
      {casaAberta !== null ? (
        <PainelContextual titulo={`casa ${casaAberta + 1}`} aoFechar={() => setCasaAberta(null)} fecharFora>
          <form className="flex gap-2 pt-2" onSubmit={(e) => { e.preventDefault(); setCasaAberta(null); }}>
            <input aria-label="escreva o seu critério" maxLength={100} value={casas[casaAberta]?.regra ? "" : casas[casaAberta]?.texto ?? ""} onChange={(e) => setCasas((xs) => xs.map((x, j) => (j === casaAberta ? { ...x, regra: undefined, texto: e.target.value } : x)))} placeholder="escreva o seu: capa rosa" className={"min-h-12 min-w-0 flex-1 rounded-2xl bg-papel px-4 text-[16px] text-texto-post outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo"} />
            <button type="submit" className="min-h-12 flex-none rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">pronto</button>
          </form>
          <ul className="mt-3 divide-y divide-linha">
            {casasDoBingo.map((c) => (
              <li key={c.id}>
                <button type="button" aria-pressed={casas[casaAberta]?.regra === c.id} onClick={() => { setCasas((xs) => xs.map((x, j) => (j === casaAberta ? { ...x, regra: c.id } : x))); setCasaAberta(null); }} className={`flex min-h-12 w-full items-center justify-between text-left text-[15px] ${casas[casaAberta]?.regra === c.id ? "font-semibold text-bordo" : "text-texto-post"}`}>{c.texto}{casas[casaAberta]?.regra === c.id ? <Estrela className="size-4" /> : null}</button>
              </li>
            ))}
          </ul>
        </PainelContextual>
      ) : null}
    </>
  );
}

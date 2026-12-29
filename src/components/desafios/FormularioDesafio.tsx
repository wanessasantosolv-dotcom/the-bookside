"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useModoEscuro } from "@/components/Aparencia";
import { CapaDesafio, CAPAS_DESAFIO } from "@/components/desafios/CapaDesafio";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { TEMAS_APP, temaApp } from "@/lib/temas";
import { meusClubes } from "@/lib/clubes";
import { usePerfil } from "@/lib/perfil-store";
import { lerIdentidade } from "@/lib/identidade";
import { useConsulta } from "@/lib/social";
import {
  casasDoBingo,
  casasPara,
  criarDesafio,
  editarDesafio,
  diaHoje,
  somarDias,
  modelos,
  nomesDeVisibilidade,
  porQueConta,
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
import { CapaLivro } from "@/components/CapaLivro";
import { FUNDOS } from "@/components/desafios/Lista";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { PainelContextual } from "@/components/PainelContextual";
import { Titulo } from "@/components/ui/Titulo";
import { CLASSE_VOLTAR, SetaVoltar, Voltar } from "@/components/Voltar";
import { corDoLivro } from "@/lib/cores";
import { tirarDoCaminho } from "@/lib/navegacao";

const TIPOS: {
  id: string;
  nome: string;
  descricao: string;
  tipo: TipoDesafio;
  filtro?: FiltroDesafio;
  meta: number;
}[] = [
  {
    id: "livros",
    nome: "livros",
    descricao: "termine uma quantidade de livros",
    tipo: "livros",
    meta: 4,
  },
  {
    id: "paginas",
    nome: "páginas",
    descricao: "acompanhe o volume da sua leitura",
    tipo: "paginas",
    meta: 800,
  },
  {
    id: "dias",
    nome: "hábito",
    descricao: "leia em dias diferentes",
    tipo: "dias",
    meta: 7,
  },
  {
    id: "minutos",
    nome: "tempo de leitura",
    descricao: "some minutos do modo foco",
    tipo: "minutos",
    meta: 600,
  },
  {
    id: "pilha",
    nome: "desencalhar a estante",
    descricao: "leia os livros que já estavam esperando",
    tipo: "pilha",
    meta: 3,
  },
  {
    id: "autor-novo",
    nome: "novos autores",
    descricao: "descubra novas vozes",
    tipo: "livros",
    filtro: "autor-novo",
    meta: 5,
  },
  {
    id: "classico",
    nome: "clássicos",
    descricao: "leituras classificadas como clássicas",
    tipo: "livros",
    filtro: "classico",
    meta: 3,
  },
  {
    id: "genero",
    nome: "gênero",
    descricao: "explore um gênero literário",
    tipo: "livros",
    meta: 3,
  },
  {
    id: "lista",
    nome: "lista de livros",
    descricao: "escolha os títulos que precisam ser lidos",
    tipo: "livros",
    meta: 3,
  },
  {
    id: "bingo",
    nome: "bingo literário",
    descricao: "monte nove experiências de leitura",
    tipo: "bingo",
    meta: 9,
  },
];
const campos =
  "mt-2 min-h-12 w-full rounded-2xl bg-papel px-4 py-3 text-[16px] font-normal text-ameixa outline-none focus:outline-2 focus:outline-bordo disabled:opacity-65";
function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block text-[15px] font-semibold text-ameixa">
      {rotulo}
      {children}
    </label>
  );
}
/** uma escolha de sim ou não, com a chavinha do app */
function Chave({ ligada, onMudar, children, disabled = false }: { ligada: boolean; onMudar: (b: boolean) => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={ligada} disabled={disabled} onClick={() => onMudar(!ligada)} className="flex min-h-12 w-full items-center justify-between gap-4 py-2 text-left text-[15px] leading-snug text-ameixa disabled:opacity-60">
      <span>{children}</span>
      <span aria-hidden className={`relative h-6 w-10 flex-none rounded-full transition-colors ${ligada ? "bg-bordo" : "bg-linha"}`}><span className={`absolute top-[3px] size-[18px] rounded-full bg-creme transition-all ${ligada ? "left-[19px]" : "left-[3px]"}`} /></span>
    </button>
  );
}
const pilula = (on: boolean) => `min-h-11 rounded-full px-4 text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "bg-papel text-ameixa"}`;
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
function tipoInicial(d?: Desafio, modelo?: string) {
  if (d)
    return d.config?.lista?.length
      ? "lista"
      : d.config?.genero
        ? "genero"
        : (d.config?.filtro ?? d.tipo);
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
  const router = useRouter(),
    escuro = useModoEscuro();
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
  const [capa, setCapa] = useState(original?.config?.capa ?? "tema");
  const [selo, setSelo] = useState(original?.config?.selo ?? "postal");
  const [tema, setTema] = useState(original?.config?.tema ?? "");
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
  const identidadeClube =
    vis === "clube"
      ? lerIdentidade(clubes.dados?.find((c) => c.id === clubeId)?.identidade)
      : null;
  const temaHerdado =
    temaApp(identidadeClube?.cor)?.id ?? temaApp(identidadeClube?.tema)?.id;
  const temaEfetivo = tema || temaHerdado;
  const config =
    travado && original
      ? { ...original.config, tema: temaEfetivo || undefined, selo: selo === "postal" ? undefined : selo, capa: capa === "tema" ? undefined : capa }
      : {
          ...(tipo.filtro ? { filtro: tipo.filtro } : {}),
          ...(podeSomar && juntos ? { juntos: true } : {}),
          ...(temaEfetivo ? { tema: temaEfetivo } : {}),
          ...(selo !== "postal" ? { selo } : {}),
          ...(capa !== "tema" ? { capa } : {}),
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
  const preview = {
    ...dados,
    id: "",
    codigo: null,
    clube_id: dados.clubeId ?? null,
    criado_por: "",
    criado_em: "",
    modelo: dados.modelo ?? null,
  } as Desafio;
  const variante = temaApp(temaEfetivo)?.[escuro ? "escuro" : "claro"];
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
  const etapas = ["o que vai contar?", "qual é a meta?", "quem participa?", "que cara ele tem?"];
  const ultimo = etapas.length - 1;
  const podeAvancar = passo === 1 ? regrasOk : passo === 2 ? acessoOk : true;
  const irPara = (p: number) => { setPasso(p); window.scrollTo(0, 0); };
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
  const trocarTipo = (id: string) => {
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
  const previa = (
    <div className="overflow-hidden rounded-3xl p-4" style={variante ? { background: variante.superficie, color: variante.texto } : { background: "var(--color-papel)" }}>
      <CapaDesafio config={config} className="grid min-h-[120px] place-items-center rounded-2xl p-4 lg:min-h-[170px]"><SeloIlustrado d={preview} progresso={0} className="w-20 rotate-3 lg:w-28" /></CapaDesafio>
      <p className="mt-4 text-[17px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere] lg:text-[20px]">{titulo}</p>
      <p className="mt-1 text-[13px]">{quantidade || 0} {bingo ? "casas" : unidade[tipo.tipo][quantidade === 1 ? 0 : 1]} · {Math.max(0, duracao)} {duracao === 1 ? "dia" : "dias"} · {nomesDeVisibilidade[vis]}</p>
      {descricao ? <p className="mt-3 text-[13px] leading-relaxed break-words">{descricao}</p> : null}
    </div>
  );
  return (
    <main data-sem-mais className="mx-auto w-full max-w-[1040px] px-5 pt-[calc(12px+env(safe-area-inset-top))] pb-32 lg:px-8 lg:pt-8">
      <header className="flex min-h-12 items-center gap-1">
        {passo > primeiro ? (
          <button type="button" aria-label="passo anterior" onClick={() => irPara(passo - 1)} className={`${CLASSE_VOLTAR} text-ameixa`}><SetaVoltar /></button>
        ) : <Voltar padrao={original ? `/desafios/${original.id}` : clubePedido ? `/clubes/${clubePedido}` : "/juntos?ver=desafios"} />}
        <Titulo nivel="tela" className="min-w-0 flex-1">{original ? "editar desafio" : "novo desafio"}</Titulo>
        <span role="progressbar" aria-label="passos" aria-valuenow={passo + 1} aria-valuemin={1} aria-valuemax={etapas.length} className="flex flex-none items-center gap-1">
          {etapas.map((e, i) => <span key={e} className={`h-1.5 rounded-full transition-all ${i === passo ? "w-5 bg-bordo" : "w-1.5"} ${i < passo ? "bg-bordo" : i > passo ? "bg-linha" : ""}`} />)}
        </span>
      </header>
      <Titulo className="mt-6">{etapas[passo]}</Titulo>
      {travado && passo === primeiro ? (
        <p className="mt-2 max-w-[560px] text-[13px] leading-relaxed text-cinza">a meta e as regras não mudam mais, porque o desafio já começou para alguém. quem participa e o visual você ainda pode mudar.</p>
      ) : null}

      {passo === 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4">
          {TIPOS.map((t, i) => (
            <button key={t.id} type="button" aria-pressed={tipoId === t.id} onClick={() => trocarTipo(t.id)} className={`${FUNDOS[i % FUNDOS.length]} flex min-w-0 flex-col items-center rounded-3xl p-4 text-center transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none`}>
              <SeloIlustrado d={{ tipo: t.tipo, meta: t.meta, filtro: t.filtro }} className="w-16 flex-none" />
              <span className="mt-3 block text-[15px] leading-tight font-semibold">{t.nome}</span>
              <span className="mt-1 block text-[12px] leading-snug">{t.descricao}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-4 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
          <div className="min-w-0 space-y-8">
            {passo === 1 ? (
              <>
                {!bingo && tipoId !== "lista" ? (
                  <div className={`${FUNDOS[TIPOS.indexOf(tipo) % FUNDOS.length]} flex items-center justify-between gap-2 rounded-3xl p-4`}>
                    <button type="button" aria-label="diminuir a meta" onClick={() => setMeta(String(Math.max(1, (Number(meta) || 0) - (PULO[tipo.tipo] ?? 1))))} className="grid size-12 flex-none place-items-center rounded-full bg-creme-quente/70 text-[22px]">−</button>
                    <label className="min-w-0 flex-1 text-center">
                      <input aria-label="meta" type="number" inputMode="numeric" min={1} max={100000} value={meta} onChange={(e) => setMeta(e.target.value)} className="w-full bg-transparent text-center !text-[40px] leading-none font-semibold tracking-tight outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                      <span className="mt-1 block text-[13px]">{tipo.filtro === "autor-novo" ? "autores novos" : tipo.filtro === "classico" ? "clássicos" : unidade[tipo.tipo][Number(meta) === 1 ? 0 : 1]}</span>
                    </label>
                    <button type="button" aria-label="aumentar a meta" onClick={() => setMeta(String(Math.min(100000, (Number(meta) || 0) + (PULO[tipo.tipo] ?? 1))))} className="grid size-12 flex-none place-items-center rounded-full bg-creme-quente/70 text-[22px]">+</button>
                  </div>
                ) : null}
                {tipoId === "genero" ? (
                  <Campo rotulo="qual gênero?">
                    <input className={campos} maxLength={60} value={genero} onChange={(e) => setGenero(e.target.value)} placeholder="ex.: fantasia" />
                    <span className="mt-2 block text-[12px] font-normal text-cinza">do jeito que ele aparece nos seus livros</span>
                  </Campo>
                ) : null}
                {tipoId === "lista" ? (
                  <section aria-label="livros da lista">
                    {capinhas.length ? (
                      <>
                        <p className="text-[15px] font-semibold text-ameixa">toque nos livros da sua estante</p>
                        <ul className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pt-1 pb-2 [scrollbar-width:none] lg:mx-0 lg:px-1">
                          {capinhas.map((l) => {
                            const on = titulos.includes(l.titulo);
                            return (
                              <li key={l.id} className="w-20 flex-none">
                                <button type="button" aria-pressed={on} aria-label={l.titulo} onClick={() => mudarTitulo(l.titulo)} className={`relative block w-full transition-transform ${on ? "-translate-y-1" : ""}`}>
                                  <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className={`w-full ${on ? "" : "opacity-60"}`} />
                                  {on ? <span aria-hidden className="absolute -top-1 -right-1 grid size-6 place-items-center rounded-full bg-bordo text-[13px] text-creme">✓</span> : null}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </>
                    ) : null}
                    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); const t = novoTitulo.trim(); if (t && !titulos.includes(t)) mudarTitulo(t); setNovoTitulo(""); }}>
                      <input aria-label="outro título" value={novoTitulo} onChange={(e) => setNovoTitulo(e.target.value)} placeholder="ou escreva um título" className={`${campos} !mt-0`} />
                      <button type="submit" disabled={!novoTitulo.trim()} className="min-h-12 flex-none rounded-full bg-papel px-5 text-[13px] font-semibold text-ameixa disabled:opacity-50">incluir</button>
                    </form>
                    {titulos.length ? (
                      <ul className="mt-3 divide-y divide-linha">
                        {titulos.map((t) => <li key={t} className="flex min-h-12 items-center justify-between gap-3 text-[15px]"><span className="min-w-0 break-words">{t}</span><button type="button" aria-label={`tirar ${t}`} onClick={() => mudarTitulo(t)} className="grid size-11 flex-none place-items-center text-cinza">✕</button></li>)}
                      </ul>
                    ) : null}
                  </section>
                ) : null}
                {bingo ? (
                  <section aria-label="a cartela">
                    <p className="text-[13px] text-cinza">toque numa casa para trocar o critério</p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {casasProntas.map((c, i) => (
                        <button key={casas[i]?.id ?? c.id} type="button" onClick={() => setCasaAberta(i)} className={`${FUNDOS[i % FUNDOS.length]} grid min-h-24 place-items-center rounded-2xl p-2 text-center text-[12px] leading-snug font-semibold [overflow-wrap:anywhere]`}>{casas[i]?.regra ? c.texto : casas[i]?.texto || "escreva o seu"}</button>
                      ))}
                    </div>
                    <div className="mt-4">
                      <Chave ligada={registro === "misto"} onMudar={(b) => setRegistro(b ? "misto" : "automatico")}>confirmar cada casa à mão</Chave>
                      <Chave ligada={repetir} onMudar={setRepetir}>o mesmo livro vale em mais de uma casa</Chave>
                    </div>
                  </section>
                ) : null}
                <section aria-label="prazo">
                  <Titulo>em quanto tempo?</Titulo>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PRAZOS.map(([n, dias]) => <button key={n} type="button" aria-pressed={!outraData && duracao === dias} onClick={() => { setOutraData(false); setFim(somarDias(inicio, dias - 1)); }} className={pilula(!outraData && duracao === dias)}>{n}</button>)}
                    <button type="button" aria-pressed={outraData} onClick={() => setOutraData(true)} className={pilula(outraData)}>escolher datas</button>
                  </div>
                  {outraData ? (
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <Campo rotulo="começa"><input type="date" className={`${campos} min-w-0 !px-3`} value={inicio} onChange={(e) => setInicio(e.target.value)} /></Campo>
                      <Campo rotulo="termina"><input type="date" className={`${campos} min-w-0 !px-3`} min={inicio} value={fim} onChange={(e) => setFim(e.target.value)} /></Campo>
                    </div>
                  ) : <p className="mt-3 text-[13px] text-cinza">de {diaCurto(inicio)} a {diaCurto(fim)}</p>}
                </section>
                <Chave ligada={antes} onMudar={setAntes}>contar também o que cada pessoa leu antes de entrar no desafio</Chave>
              </>
            ) : null}

            {passo === 2 ? (
              <>
                <div role="radiogroup" aria-label="quem participa" className="grid gap-2 sm:grid-cols-2">
                  {(["privado", "convite", "clube", "publico"] as const).map((v, i) => (
                    <button key={v} type="button" role="radio" aria-checked={vis === v} disabled={travado && v !== vis && (v === "privado" || v === "clube" || vis === "clube")} onClick={() => setVis(v)} className={`flex min-h-20 items-center justify-between gap-3 rounded-3xl p-5 text-left disabled:opacity-50 ${vis === v ? FUNDOS[i] : "bg-papel text-ameixa"}`}>
                      <span>
                        <span className="block text-[17px] leading-tight font-semibold">{nomesDeVisibilidade[v]}</span>
                        <span className="mt-1 block text-[13px]">{{ privado: "ninguém mais vê", convite: "entra quem tem o link ou o código", clube: "só quem é do clube", publico: "aparece para todo mundo" }[v]}</span>
                      </span>
                      {vis === v ? <Estrela className="size-5 flex-none" /> : null}
                    </button>
                  ))}
                </div>
                {vis === "clube" ? (
                  <div role="radiogroup" aria-label="qual clube">
                    <p className="text-[15px] font-semibold text-ameixa">qual clube?</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(clubes.dados ?? []).map((c) => <button key={c.id} type="button" role="radio" aria-checked={clubeId === c.id} disabled={travado} onClick={() => setClubeId(c.id)} className={pilula(clubeId === c.id)}>{c.nome}</button>)}
                      {clubes.dados && !clubes.dados.length ? <p className="text-[13px] text-cinza">você ainda não está em nenhum clube</p> : null}
                    </div>
                  </div>
                ) : null}
                {vis !== "privado" ? (
                  <section>
                    <Titulo className="mb-1">os combinados</Titulo>
                    <Chave ligada={entrada === "aprovacao"} onMudar={(b) => setEntrada(b ? "aprovacao" : "livre")}>eu aprovo quem entra</Chave>
                    <Chave ligada={atrasados} onMudar={setAtrasados}>dá para entrar depois que começou</Chave>
                    <Chave ligada={ranking} onMudar={setRanking}>todo mundo vê o progresso dos outros</Chave>
                    {podeSomar ? <Chave ligada={juntos} onMudar={setJuntos} disabled={travado}>todos somam para a mesma meta</Chave> : null}
                    <label className="flex min-h-12 items-center justify-between gap-4 py-2 text-[15px] text-ameixa">
                      limite de pessoas
                      <input type="number" inputMode="numeric" min={1} max={10000} value={limite} onChange={(e) => setLimite(e.target.value)} placeholder="sem" className="h-11 w-24 rounded-full bg-papel px-4 text-center text-[16px] outline-none focus:outline-2 focus:outline-bordo" />
                    </label>
                  </section>
                ) : null}
              </>
            ) : null}

            {passo === 3 ? (
              <>
                <div className="lg:hidden">{previa}</div>
                <Campo rotulo="nome"><input className={campos} maxLength={80} value={nome} placeholder={titulo} onChange={(e) => setNome(e.target.value)} /></Campo>
                <Campo rotulo="descrição, se quiser"><textarea className={`${campos} resize-none`} rows={3} maxLength={1000} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="conte a ideia do desafio" /></Campo>
                <section>
                  <p className="text-[15px] font-semibold text-ameixa">cores</p>
                  <div role="radiogroup" aria-label="cores" className="mt-3 grid grid-cols-4 gap-3 sm:grid-cols-6">
                    {[{ id: "", nome: vis === "clube" ? "do clube" : "padrão", cores: null as string[] | null }, ...TEMAS_APP.map((t) => { const v = t[escuro ? "escuro" : "claro"]; return { id: t.id, nome: t.nome, cores: [v.fundo, v.acento, v.primaria] as string[] | null }; })].map((t) => (
                      <button key={t.id || "padrao"} type="button" role="radio" aria-checked={tema === t.id} onClick={() => setTema(t.id)} className="min-w-0 text-center text-[11px] leading-tight text-cinza">
                        <span className={`mx-auto flex h-11 overflow-hidden rounded-2xl ${tema === t.id ? "outline-2 outline-offset-2 outline-bordo" : ""}`}>
                          {t.cores ? t.cores.map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />) : <span className="flex-1 bg-linha" />}
                        </span>
                        <span className="mt-2 block [overflow-wrap:anywhere]">{t.nome}</span>
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <p className="text-[15px] font-semibold text-ameixa">fundo</p>
                  <div role="radiogroup" aria-label="fundo do desafio" className="mt-3 grid grid-cols-3 gap-3">
                    {CAPAS_DESAFIO.map((c) => (
                      <button key={c.id} type="button" role="radio" aria-checked={capa === c.id} onClick={() => setCapa(c.id)} className="min-w-0 text-center text-[12px] text-cinza">
                        <CapaDesafio config={{ ...config, capa: c.id }} className={`mb-2 grid aspect-[3/2] place-items-center rounded-2xl ${capa === c.id ? "outline-2 outline-offset-2 outline-bordo" : ""}`}><SeloIlustrado d={preview} progresso={0} className="w-8" /></CapaDesafio>
                        {c.nome}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <p className="text-[15px] font-semibold text-ameixa">selo</p>
                  <div role="radiogroup" aria-label="formato do selo" className="mt-3 grid grid-cols-3 gap-3">
                    {([["postal", "postal"], ["etiqueta", "etiqueta"], ["arco", "arco"]] as const).map(([valor, rotulo]) => (
                      <button key={valor} type="button" role="radio" aria-checked={selo === valor} onClick={() => setSelo(valor)} className={`rounded-2xl p-3 text-[12px] font-semibold ${selo === valor ? "bg-rosa-fundo text-bordo" : "bg-papel text-cinza"}`}>
                        <SeloIlustrado d={{ ...preview, config: { ...config, selo: valor } }} progresso={Math.max(1, Math.floor(quantidade / 2) || 1)} className="mx-auto mb-2 w-14 sm:w-16" />
                        {rotulo}
                      </button>
                    ))}
                  </div>
                </section>
                <section>
                  <Titulo>como vai funcionar</Titulo>
                  <p className="mt-2 text-[13px] leading-relaxed text-cinza">{porQueConta(preview)}</p>
                  {travado ? null : <p className="mt-2 text-[13px] leading-relaxed text-cinza">quando alguém entrar ou começar a ler, a meta e as regras não mudam mais.</p>}
                </section>
              </>
            ) : null}
          </div>
          <aside className="hidden lg:sticky lg:top-8 lg:block">{previa}</aside>
        </div>
      )}

      {passo > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 bg-[linear-gradient(transparent,var(--color-creme)_36%)] px-5 pt-8 pb-[calc(16px+env(safe-area-inset-bottom))] lg:static lg:mt-10 lg:bg-none lg:p-0">
          <div className="mx-auto max-w-[420px] text-center lg:mx-0">
            {falta || erro ? <p role="alert" className="mb-2 text-[13px] text-bordo">{erro || falta}</p> : null}
            <button type="button" disabled={salvando || !podeAvancar || (passo === ultimo && (!regrasOk || !acessoOk))} onClick={() => (passo < ultimo ? irPara(passo + 1) : void salvar())} className="min-h-12 w-full rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-50">
              {passo < ultimo ? "continuar" : salvando ? "salvando…" : original ? "salvar" : "criar desafio"}
            </button>
          </div>
        </div>
      ) : null}

      {casaAberta !== null ? (
        <PainelContextual titulo={`casa ${casaAberta + 1}`} aoFechar={() => setCasaAberta(null)} fecharFora>
          <form className="flex gap-2 pt-2" onSubmit={(e) => { e.preventDefault(); setCasaAberta(null); }}>
            <input aria-label="escreva o seu critério" maxLength={100} value={casas[casaAberta]?.regra ? "" : casas[casaAberta]?.texto ?? ""} onChange={(e) => setCasas((xs) => xs.map((x, j) => (j === casaAberta ? { ...x, regra: undefined, texto: e.target.value } : x)))} placeholder="escreva o seu: capa rosa" className={`${campos} !mt-0`} />
            <button type="submit" className="min-h-12 flex-none rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">pronto</button>
          </form>
          <ul className="mt-3 divide-y divide-linha">
            {casasDoBingo.map((c) => (
              <li key={c.id}>
                <button type="button" aria-pressed={casas[casaAberta]?.regra === c.id} onClick={() => { setCasas((xs) => xs.map((x, j) => (j === casaAberta ? { ...x, regra: c.id } : x))); setCasaAberta(null); }} className={`flex min-h-12 w-full items-center justify-between text-left text-[15px] ${casas[casaAberta]?.regra === c.id ? "font-semibold text-bordo" : "text-ameixa"}`}>{c.texto}{casas[casaAberta]?.regra === c.id ? <Estrela className="size-4" /> : null}</button>
              </li>
            ))}
          </ul>
        </PainelContextual>
      ) : null}
    </main>
  );
}

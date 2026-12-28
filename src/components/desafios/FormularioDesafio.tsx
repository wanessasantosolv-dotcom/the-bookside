"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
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
  visibilidadeDe,
  type Desafio,
  type DadosDesafio,
  type TipoDesafio,
  type FiltroDesafio,
  type VisibilidadeDesafio,
  type EntradaDesafio,
  type CasaPersonalizada,
} from "@/lib/desafios";
import { CLASSE_VOLTAR, SetaVoltar } from "@/components/Voltar";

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
  "mt-2 min-h-11 w-full rounded-xl border border-linha bg-creme-quente px-3 py-2 text-[15px] text-ameixa outline-none focus:border-bordo disabled:opacity-65";
function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block text-[13px] font-semibold text-ameixa">
      {rotulo}
      {children}
    </label>
  );
}
function Check({
  checked,
  onChange,
  children,
  disabled = false,
}: {
  checked: boolean;
  onChange: (b: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-[15px]">
      <input
        type="checkbox"
        className="size-5 flex-none accent-bordo"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span>{children}</span>
    </label>
  );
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
  const [passo, setPasso] = useState(0),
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
  const [livroEscolhido, setLivroEscolhido] = useState("");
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
        : `${Number.isFinite(quantidade) ? quantidade : 0} ${tipo.nome}`);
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
  const etapas = [
    "o que ler",
    "as regras",
    "a sua identidade",
    "quem participa",
    "revisar",
  ];
  const podeAvancar = passo === 1 ? regrasOk : passo === 3 ? acessoOk : true;
  const trocarTipo = (id: string) => {
    if (travado) return;
    const t = TIPOS.find((x) => x.id === id)!;
    setTipoId(id);
    setMeta(String(t.meta));
    if (!original) setNome("");
  };
  async function salvar() {
    if (!regrasOk || !acessoOk || salvando) return;
    setSalvando(true);
    setErro("");
    try {
      const id = original ? original.id : await criarDesafio(dados);
      if (original) await editarDesafio(id, dados, original.codigo);
      router.replace(`/desafios/${id}`);
      router.refresh();
    } catch {
      setErro(
        "não foi possível salvar. confira as regras e as vagas; tente novamente.",
      );
      setSalvando(false);
    }
  }
  return (
    <main data-sem-mais className="mx-auto w-full max-w-[1050px] px-5 pb-20 pt-5 lg:px-10 lg:pt-8">
      <header className="mb-5 flex items-center justify-between">
        <Link
          href={
            original
              ? `/desafios/${original.id}`
              : clubePedido
                ? `/clubes/${clubePedido}`
                : "/desafios"
          }
          aria-label="voltar" className={`${CLASSE_VOLTAR} text-ameixa`}
        >
          <SetaVoltar />
        </Link>
        <span className="text-xs text-cinza">
          {passo + 1} de {etapas.length}
        </span>
      </header>
      <div
        role="progressbar"
        aria-label="Etapas"
        aria-valuenow={passo + 1}
        aria-valuemin={1}
        aria-valuemax={etapas.length}
        className="mb-5 flex gap-2"
      >
        {etapas.map((e, i) => (
          <span
            key={e}
            className={`h-1.5 flex-1 rounded-full ${i <= passo ? "bg-bordo" : "bg-linha"}`}
          />
        ))}
      </div>
      <h1 className="font-revista text-[34px] leading-tight text-ameixa">
        {original ? "editar desafio" : "novo desafio"}
      </h1>
      <h2 className="mt-1 font-revista text-xl text-bordo">{etapas[passo]}</h2>
      {travado ? (
        <p className="mt-3 rounded-xl bg-rosa-fundo p-3 text-sm text-ameixa">
          O desafio já tem progresso ou outras pessoas. As regras ficam
          protegidas; você pode ajustar a apresentação e as permissões.
        </p>
      ) : null}
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="min-w-0 space-y-4 rounded-2xl border border-linha bg-creme-quente p-4 lg:p-6">
          {passo === 0 ? (
            <>
              <p className="text-sm text-cinza">
                Escolha o que vai contar. Você pode ajustar as regras na próxima
                etapa.
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TIPOS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={travado}
                    aria-pressed={tipoId === t.id}
                    onClick={() => trocarTipo(t.id)}
                    className={`min-w-0 rounded-xl border p-3 text-left ${tipoId === t.id ? "border-bordo bg-rosa-fundo" : "border-linha bg-creme"}`}
                  >
                    <SeloIlustrado
                      d={{ tipo: t.tipo, meta: t.meta, filtro: t.filtro }}
                      className="mb-2 w-12"
                    />
                    <span className="block font-semibold text-ameixa">
                      {t.nome}
                    </span>
                    <span className="mt-1 block text-xs leading-snug text-cinza">
                      {t.descricao}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
          {passo === 1 ? (
            <>
              <fieldset disabled={travado} className="space-y-4">
                {!bingo && tipoId !== "lista" ? (
                  <Campo rotulo="Meta">
                    <input
                      className={campos}
                      type="number"
                      min={1}
                      max={100000}
                      value={meta}
                      onChange={(e) => setMeta(e.target.value)}
                    />
                  </Campo>
                ) : null}
                {tipoId === "genero" ? (
                  <Campo rotulo="Gênero (igual ao gênero cadastrado nos livros)">
                    <input
                      className={campos}
                      maxLength={60}
                      value={genero}
                      onChange={(e) => setGenero(e.target.value)}
                      placeholder="ex.: fantasia"
                    />
                  </Campo>
                ) : null}
                {tipoId === "lista" ? (
                  <>
                    <Campo rotulo="Livros da lista · um título por linha">
                      <textarea
                        className={campos}
                        rows={6}
                        value={lista}
                        onChange={(e) => setLista(e.target.value)}
                        placeholder={
                          "O título do primeiro livro\nO título do segundo livro"
                        }
                      />
                      <span className="mt-1 block text-xs font-normal text-cinza">
                        {titulos.length} títulos únicos; o nome deve
                        corresponder ao da estante.
                      </span>
                    </Campo>
                    <div className="flex gap-2">
                      <select
                        aria-label="Escolher da estante"
                        value={livroEscolhido}
                        onChange={(e) => setLivroEscolhido(e.target.value)}
                        className={campos}
                      >
                        <option value="">adicionar da minha estante</option>
                        {estante.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.titulo}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={!livroEscolhido}
                        onClick={() => {
                          const l = estante.find(
                            (x) => x.id === livroEscolhido,
                          );
                          if (l)
                            setLista((t) =>
                              [t.trim(), l.titulo].filter(Boolean).join("\n"),
                            );
                          setLivroEscolhido("");
                        }}
                        className="self-end min-h-11 rounded-full bg-bordo px-3 text-sm font-semibold text-creme disabled:opacity-50"
                      >
                        adicionar
                      </button>
                    </div>
                  </>
                ) : null}
                <div className="grid grid-cols-2 gap-3">
                  <Campo rotulo="Começa">
                    <input
                      type="date"
                      className={campos}
                      value={inicio}
                      onChange={(e) => setInicio(e.target.value)}
                    />
                  </Campo>
                  <Campo rotulo="Termina">
                    <input
                      type="date"
                      className={campos}
                      min={inicio}
                      value={fim}
                      onChange={(e) => setFim(e.target.value)}
                    />
                  </Campo>
                </div>
                {bingo ? (
                  <>
                    <h3 className="font-revista text-xl">a sua cartela</h3>
                    <p className="text-sm text-cinza">
                      Escolha critérios prontos ou escreva os seus. As casas
                      livres são confirmadas por quem participa.
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {casas.map((c, i) => (
                        <div
                          key={c.id}
                          className="rounded-lg border border-linha bg-creme p-2"
                        >
                          <Campo rotulo={`Casa ${i + 1}`}>
                            <select
                              className={campos}
                              value={c.regra ?? "livre-personalizada"}
                              onChange={(e) =>
                                setCasas((xs) =>
                                  xs.map((x, j) =>
                                    j === i
                                      ? {
                                          ...x,
                                          regra:
                                            e.target.value ===
                                            "livre-personalizada"
                                              ? undefined
                                              : e.target.value,
                                        }
                                      : x,
                                  ),
                                )
                              }
                            >
                              {casasDoBingo.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.texto}
                                </option>
                              ))}
                              <option value="livre-personalizada">
                                critério personalizado
                              </option>
                            </select>
                          </Campo>
                          {!c.regra ? (
                            <input
                              aria-label={`Critério da casa ${i + 1}`}
                              className={campos}
                              value={c.texto ?? ""}
                              onChange={(e) =>
                                setCasas((xs) =>
                                  xs.map((x, j) =>
                                    j === i
                                      ? { ...x, texto: e.target.value }
                                      : x,
                                  ),
                                )
                              }
                              maxLength={100}
                              placeholder="ex.: capa rosa"
                            />
                          ) : null}
                        </div>
                      ))}
                    </div>
                    <Check
                      checked={registro === "misto"}
                      onChange={(b) => setRegistro(b ? "misto" : "automatico")}
                    >
                      Confirmar manualmente cada casa, mesmo as automáticas
                    </Check>
                    <Check checked={repetir} onChange={setRepetir}>
                      O mesmo livro pode preencher mais de uma casa
                    </Check>
                  </>
                ) : null}
                <Check checked={antes} onChange={setAntes}>
                  Contar leituras feitas desde o início do desafio, mesmo antes
                  da entrada do participante
                </Check>
              </fieldset>
              {!regrasOk ? (
                <p role="alert" className="text-sm text-bordo">
                  Confira a meta, as datas e os critérios obrigatórios.
                </p>
              ) : null}
            </>
          ) : null}
          {passo === 2 ? (
            <>
              <Campo rotulo="Nome">
                <input
                  className={campos}
                  maxLength={80}
                  value={nome}
                  placeholder={titulo}
                  onChange={(e) => setNome(e.target.value)}
                />
              </Campo>
              <Campo rotulo="Descrição (opcional)">
                <textarea
                  className={campos}
                  rows={4}
                  maxLength={1000}
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Conte a história ou a proposta do desafio."
                />
              </Campo>
              <h3 className="font-revista text-xl">paleta</h3>
              <div
                role="radiogroup"
                aria-label="Paleta"
                className="grid grid-cols-3 gap-3 sm:grid-cols-4"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={!tema}
                  onClick={() => setTema("")}
                  className="rounded-xl border border-linha p-2 text-xs"
                >
                  <span className="mb-1 block h-8 rounded-lg bg-linha" />
                  {vis === "clube" ? "do clube" : "do tipo"}
                </button>
                {TEMAS_APP.map((t) => {
                  const v = t[escuro ? "escuro" : "claro"];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={tema === t.id}
                      onClick={() => setTema(t.id)}
                      className="min-w-0 text-center text-xs"
                    >
                      <span
                        className={`grid h-9 grid-cols-3 overflow-hidden rounded-lg ${tema === t.id ? "outline outline-2 outline-offset-2 outline-bordo" : "border border-linha"}`}
                      >
                        {[v.fundo, v.acento, v.primaria].map((c, i) => (
                          <span key={i} style={{ background: c }} />
                        ))}
                      </span>
                      <span className="mt-1 block">{t.nome}</span>
                    </button>
                  );
                })}
              </div>
              <h3 className="font-revista text-xl">capa do desafio</h3>
              <div role="radiogroup" aria-label="Capa do desafio" className="grid grid-cols-3 gap-3">
                {CAPAS_DESAFIO.map(c => <button key={c.id} type="button" role="radio" aria-checked={capa === c.id} onClick={() => setCapa(c.id)} className="min-w-0 text-center text-xs">
                  <CapaDesafio config={{ ...config, capa: c.id }} className={`mb-1 aspect-[3/2] grid place-items-center ${capa === c.id ? "outline outline-2 outline-offset-2 outline-bordo" : "border border-linha"}`}><SeloIlustrado d={preview} progresso={0} className="w-8" /></CapaDesafio>
                  {c.nome}
                </button>)}
              </div>
              <h3 className="font-revista text-xl">formato do selo</h3>
              <div role="radiogroup" aria-label="Formato do selo" className="grid grid-cols-3 gap-2">
                {([["postal", "Postal"], ["etiqueta", "Etiqueta"], ["arco", "Arco"]] as const).map(([valor, rotulo]) => (
                  <button key={valor} type="button" role="radio" aria-checked={selo === valor}
                    onClick={() => setSelo(valor)}
                    className={`rounded-2xl border p-3 text-xs font-semibold ${selo === valor ? "border-bordo bg-bordo/5 text-bordo" : "border-linha text-cinza"}`}>
                    <SeloIlustrado d={{ ...preview, config: { ...config, selo: valor } }} progresso={Math.max(1, Math.floor(quantidade / 2) || 1)} className="mx-auto mb-2 w-14 sm:w-20" />
                    {rotulo}
                  </button>
                ))}
              </div>
              <p className="text-xs text-cinza">A ilustração se completa conforme a leitura. O formato pode ser alterado depois.</p>
            </>
          ) : null}
          {passo === 3 ? (
            <>
              <h3 className="font-revista text-xl">quem pode ver e entrar?</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["privado", "convite", "clube", "publico"] as const).map(
                  (v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={vis === v}
                      disabled={
                        travado &&
                        v !== vis &&
                        (v === "privado" || v === "clube" || vis === "clube")
                      }
                      onClick={() => setVis(v)}
                      className={`rounded-xl border p-3 text-left disabled:opacity-50 ${vis === v ? "border-bordo bg-rosa-fundo" : "border-linha"}`}
                    >
                      <b className="block text-ameixa">
                        {nomesDeVisibilidade[v]}
                      </b>
                      <span className="text-xs text-cinza">
                        {
                          {
                            privado: "só você tem acesso",
                            convite: "link ou código compartilhado",
                            clube: "somente membros do clube",
                            publico: "aparece na comunidade",
                          }[v]
                        }
                      </span>
                    </button>
                  ),
                )}
              </div>
              {vis === "clube" ? (
                <Campo rotulo="Escolher clube">
                  <select
                    disabled={travado}
                    className={campos}
                    value={clubeId}
                    onChange={(e) => setClubeId(e.target.value)}
                  >
                    <option value="">selecione</option>
                    {(clubes.dados ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                  </select>
                </Campo>
              ) : null}
              {vis !== "privado" ? (
                <>
                  <Campo rotulo="Entrada">
                    <select
                      className={campos}
                      value={entrada}
                      onChange={(e) =>
                        setEntrada(e.target.value as EntradaDesafio)
                      }
                    >
                      <option value="livre">livre</option>
                      <option value="aprovacao">aprovação do criador</option>
                    </select>
                  </Campo>
                  <Campo rotulo="Limite de participantes (vazio = sem limite)">
                    <input
                      className={campos}
                      type="number"
                      min={1}
                      max={10000}
                      value={limite}
                      onChange={(e) => setLimite(e.target.value)}
                    />
                  </Campo>
                  <Check checked={atrasados} onChange={setAtrasados}>
                    Permitir entrada após o início
                  </Check>
                  <Check checked={ranking} onChange={setRanking}>
                    Participantes podem ver o progresso uns dos outros
                  </Check>
                  {podeSomar ? (
                    <Check
                      checked={juntos}
                      onChange={setJuntos}
                      disabled={travado}
                    >
                      Todos somam em uma única meta
                    </Check>
                  ) : null}
                </>
              ) : null}
            </>
          ) : null}
          {passo === 4 ? (
            <>
              <h3 className="font-revista text-2xl">regulamento</h3>
              <p className="text-sm leading-relaxed text-cinza">
                {porQueConta(preview)}
              </p>
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between border-b border-linha pb-2">
                  <dt>Período</dt>
                  <dd>
                    {inicio.split("-").reverse().join("/")} —{" "}
                    {fim.split("-").reverse().join("/")}
                  </dd>
                </div>
                <div className="flex justify-between border-b border-linha pb-2">
                  <dt>Visibilidade</dt>
                  <dd>{nomesDeVisibilidade[vis]}</dd>
                </div>
                {vis !== "privado" ? (
                  <div className="flex justify-between border-b border-linha pb-2">
                    <dt>Participação</dt>
                    <dd>{entrada === "livre" ? "livre" : "por aprovação"}</dd>
                  </div>
                ) : null}
              </dl>
              {bingo ? (
                <div className="grid grid-cols-3 gap-2">
                  {casasPara(config).map((c) => (
                    <span
                      key={c.id}
                      className="grid min-h-20 place-items-center rounded border border-linha p-2 text-center text-xs"
                    >
                      {c.texto}
                    </span>
                  ))}
                </div>
              ) : null}
              <p className="text-xs text-cinza">
                Depois do primeiro progresso ou da entrada de outras pessoas,
                metas e critérios não podem ser alterados.
              </p>
            </>
          ) : null}
          {erro ? (
            <p role="alert" className="text-sm text-bordo">
              {erro}
            </p>
          ) : null}
          <div className="flex gap-2 pt-2">
            {passo > 0 ? (
              <button
                type="button"
                onClick={() => setPasso((x) => x - 1)}
                className="min-h-12 flex-1 rounded-full border border-linha px-4 text-sm font-semibold"
              >
                voltar
              </button>
            ) : null}
            <button
              type="button"
              disabled={
                salvando ||
                !podeAvancar ||
                (passo === 4 && (!regrasOk || !acessoOk))
              }
              onClick={() =>
                passo < 4 ? setPasso((x) => x + 1) : void salvar()
              }
              className="min-h-12 flex-1 rounded-full bg-bordo px-4 text-sm font-semibold text-creme disabled:opacity-50"
            >
              {passo < 4
                ? "continuar"
                : salvando
                  ? "salvando…"
                  : original
                    ? "salvar alterações"
                    : "criar desafio"}
            </button>
          </div>
        </section>
        <aside className="rounded-2xl border border-linha bg-creme-quente p-4 lg:sticky lg:top-5">
          <p className="mb-3 text-xs font-semibold text-cinza">
            prévia do desafio
          </p>
          <div
            className="rounded-xl p-4"
            style={
              variante
                ? { background: variante.superficie, color: variante.texto }
                : undefined
            }
          >
            <CapaDesafio config={config} className="grid min-h-[140px] place-items-center p-4"><SeloIlustrado d={preview} progresso={0} className="w-24" /></CapaDesafio>
            <p className="mt-3 text-center font-revista text-2xl leading-tight">
              {titulo}
            </p>
            <p className="mt-2 text-center text-xs">
              {nomesDeVisibilidade[vis]} · {quantidade || 0}{" "}
              {bingo ? "casas" : tipo.nome}
            </p>
            {descricao ? (
              <p className="mt-3 text-sm leading-relaxed">{descricao}</p>
            ) : null}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-cinza">
            {porQueConta(preview)}
          </p>
        </aside>
      </div>
    </main>
  );
}

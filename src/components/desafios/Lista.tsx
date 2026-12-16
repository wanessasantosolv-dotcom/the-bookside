"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Titulo } from "@/components/ui/Titulo";
import { CartaoDesafio } from "@/components/desafios/CartaoDesafio";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { ErroOuFalta } from "@/components/social/Estados";
import { celebrar } from "@/lib/celebrar";
import {
  concluidosVistos,
  desafiosPublicos,
  participarDesafio,
  marcarConcluidos,
  meusDesafios,
  modelos,
  prazoDoDesafio,
  sincronizarMeuProgresso,
  unidade,
  verConvite,
  mensagemEntrada,
  regraDoDesafio,
  type Desafio,
} from "@/lib/desafios";
import { lidosNoAno } from "@/lib/estantes";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

const num = (n: number) => n.toLocaleString("pt-BR");
const data = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    month: "short",
    year: "numeric",
  });
const mes = (iso: string) =>
  new Date(iso)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");
type Aba = "meus" | "explorar" | "historico";
const ABAS: { id: Aba; nome: string }[] = [
  { id: "meus", nome: "meus desafios" },
  { id: "explorar", nome: "explorar" },
  { id: "historico", nome: "concluídos" },
];
export function ListaDeDesafios() {
  const eu = useMeuId(),
    router = useRouter(),
    livros = usePerfil((s) => s.livros),
    meta = usePerfil((s) => s.meta);
  const [aba, setAba] = useState<Aba>("meus"),
    [codigo, setCodigo] = useState(""),
    [abrirCodigo, setAbrirCodigo] = useState(false),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [busca, setBusca] = useState("");
  const [convite, setConvite] =
    useState<Awaited<ReturnType<typeof verConvite>>>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const c = q.get("codigo");
    if (c) {
      setCodigo(c.toUpperCase().slice(0, 6));
      setAbrirCodigo(true);
    }
    if (q.has("concluidos") || q.get("aba") === "concluidos")
      setAba("historico");
  }, []);
  const consulta = useConsulta(async () => {
    const r = await meusDesafios();
    const novos = await sincronizarMeuProgresso(
      r.desafios,
      r.participo,
      usePerfil.getState().livros,
      concluidosVistos(),
    );
    return { ...(await meusDesafios()), novos };
  }, [eu, livros]);
  const publicos = useConsulta(
    () => (aba === "explorar" ? desafiosPublicos() : Promise.resolve(null)),
    [eu, aba],
  );
  useEffect(() => {
    const ns = consulta.dados?.novos ?? [];
    if (!ns.length) return;
    marcarConcluidos(ns.map((d) => d.id));
    for (const d of ns)
      celebrar({
        tipo: "desafio",
        titulo: d.titulo,
        desafioId: d.id,
        desafioMeta: d.meta,
        desafioUnidade:
          d.tipo === "minutos"
            ? "minutos"
            : d.tipo === "dias"
              ? "dias"
              : d.tipo === "paginas"
                ? "páginas"
                : d.tipo === "bingo"
                  ? "casas"
                  : "livros",
      });
  }, [consulta.dados]);
  async function consultarCodigo() {
    if (ocupado || codigo.length !== 6) return;
    setOcupado(true);
    setErro("");
    setConvite(null);
    try {
      const c = await verConvite(codigo);
      if (c) setConvite(c);
      else
        setErro(
          "Esse convite não está disponível. Confira o código ou peça outro ao criador.",
        );
    } catch {
      setErro("Não foi possível consultar o convite.");
    } finally {
      setOcupado(false);
    }
  }
  async function entrar() {
    setOcupado(true);
    setErro("");
    try {
      const r = await participarDesafio(undefined, codigo);
      if (r.id && (r.estado === "entrou" || r.estado === "pendente"))
        router.push(`/desafios/${r.id}`);
      else setErro(mensagemEntrada(r));
    } catch {
      setErro("Não deu para entrar agora. Tente novamente.");
    } finally {
      setOcupado(false);
    }
  }
  const dados = consulta.dados,
    todos = dados?.desafios ?? [],
    participo = dados?.participo ?? new Set<string>();
  const meu = (d: Desafio) => participo.has(d.id),
    ps = (d: Desafio) =>
      (dados?.participantes ?? []).filter((p) => p.desafio_id === d.id);
  const concluidos = todos.filter(
      (d) => meu(d) && d.meuParticipante?.concluido_em,
    ),
    ativos = todos.filter(
      (d) =>
        meu(d) &&
        !d.meuParticipante?.concluido_em &&
        prazoDoDesafio(d) === "ativo",
    );
  const agendados = todos.filter(
    (d) => meu(d) && prazoDoDesafio(d) === "agendado",
  );
  const encerrados = todos.filter(
    (d) =>
      meu(d) &&
      !d.meuParticipante?.concluido_em &&
      ["encerrado", "cancelado"].includes(prazoDoDesafio(d)),
  );
  const disponiveis = todos.filter(
    (d) =>
      !meu(d) &&
      !d.solicitacaoPendente &&
      d.clube_id &&
      ["ativo", "agendado"].includes(prazoDoDesafio(d)),
  );
  const pendentes = todos.filter((d) => d.solicitacaoPendente && !meu(d));
  const gerencio = todos.filter((d) => d.criado_por === eu && !meu(d));
  const cards = (lista: Desafio[], titulo: string) =>
    lista.length ? (
      <section>
        <Titulo className="mb-3">{titulo}</Titulo>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lista.map((d) => (
            <li key={d.id}>
              <CartaoDesafio
                d={d}
                pessoas={ps(d)}
                livros={livros}
                eu={eu}
                participo={meu(d)}
              />
            </li>
          ))}
        </ul>
      </section>
    ) : null;
  const ano = new Date().getFullYear(),
    lidos = lidosNoAno(livros, ano);
  return (
    <div className="space-y-6 lg:space-y-8">
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/desafios/novo"
          className="flex min-h-12 items-center justify-center rounded-full bg-bordo px-3 text-sm font-semibold text-creme"
        >
          + criar desafio
        </Link>
        <button
          type="button"
          aria-expanded={abrirCodigo}
          onClick={() => setAbrirCodigo((b) => !b)}
          className="min-h-12 rounded-full border border-bordo px-3 text-sm font-semibold text-bordo"
        >
          usar convite
        </button>
      </div>
      {abrirCodigo ? (
        <section className="rounded-2xl border border-linha bg-creme-quente p-4">
          <h2 className="font-revista text-xl">um convite para ler junto</h2>
          <p className="mt-1 text-sm text-cinza">
            Digite o código de seis caracteres que recebeu. Você vê as regras
            antes de entrar.
          </p>
          <form
            className="mt-3 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void consultarCodigo();
            }}
          >
            <input
              aria-label="Código do convite"
              value={codigo}
              onChange={(e) => {
                setCodigo(
                  e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9]/g, "")
                    .slice(0, 6),
                );
                setConvite(null);
                setErro("");
              }}
              placeholder="ABC123"
              className="h-12 min-w-0 flex-1 rounded-xl border border-linha bg-creme px-3 tracking-widest outline-none focus:border-bordo"
            />
            <button
              disabled={ocupado || codigo.length !== 6}
              className="rounded-full bg-bordo px-4 text-sm font-semibold text-creme disabled:opacity-50"
            >
              ver convite
            </button>
          </form>
          {convite ? (
            <div className="mt-4 rounded-xl border border-linha p-3">
              <div className="flex gap-3">
                <SeloIlustrado
                  d={convite}
                  progresso={0}
                  className="w-16 flex-none"
                />
                <div>
                  <p className="font-revista text-xl">{convite.titulo}</p>
                  <p className="text-sm text-cinza">
                    {convite.meta}{" "}
                    {unidade[convite.tipo][convite.meta === 1 ? 0 : 1]} ·{" "}
                    {convite.inicio.split("-").reverse().join("/")} a{" "}
                    {convite.fim.split("-").reverse().join("/")}
                  </p>
                </div>
              </div>
              {convite.descricao ? (
                <p className="mt-2 text-sm">{convite.descricao}</p>
              ) : null}
              <p className="mt-2 text-sm text-cinza">
                {regraDoDesafio(convite)}
              </p>
              <button
                onClick={entrar}
                disabled={ocupado}
                type="button"
                className="mt-3 min-h-11 w-full rounded-full bg-bordo text-sm font-semibold text-creme disabled:opacity-50"
              >
                {convite.entrada === "aprovacao"
                  ? "solicitar entrada"
                  : "participar"}
              </button>
            </div>
          ) : null}
          {erro ? (
            <p role="alert" className="mt-2 text-sm text-bordo">
              {erro}
            </p>
          ) : null}
        </section>
      ) : null}
      <nav
        aria-label="Seções de desafios"
        className="grid grid-cols-3 rounded-full bg-linha/50 p-1"
      >
        {ABAS.map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={aba === a.id}
            onClick={() => setAba(a.id)}
            className={`min-h-11 rounded-full px-1 text-[13px] font-semibold ${aba === a.id ? "bg-creme-quente text-bordo shadow-sm" : "text-cinza"}`}
          >
            {a.nome}
          </button>
        ))}
      </nav>
      {consulta.erro ? (
        <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />
      ) : null}
      {aba === "meus" ? (
        <>
          <Link
            href={meta ? "/numeros" : "/perfil/editar"}
            className="flex items-center gap-4 rounded-2xl border border-linha bg-creme-quente p-4"
          >
            <SeloIlustrado
              d={{ tipo: "ano", meta: meta ?? 0 }}
              progresso={lidos}
              className="w-16 flex-none"
            />
            <div className="min-w-0 flex-1">
              <p className="font-revista text-xl">meta de {ano}</p>
              <p className="mt-1 text-sm text-cinza">
                {meta
                  ? `${num(lidos)} de ${num(meta)} livros`
                  : "definir minha meta anual"}
              </p>
              {meta ? (
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha">
                  <div
                    className="h-full rounded-full bg-bordo"
                    style={{ width: `${Math.min(100, (100 * lidos) / meta)}%` }}
                  />
                </div>
              ) : null}
            </div>
            <span className="text-bordo">›</span>
          </Link>
          {cards(ativos, "em andamento")}
          {cards(agendados, "agendados")}
          {cards(pendentes, "aguardando aprovação")}
          {cards(disponiveis, "dos seus clubes")}
          {cards(
            gerencio.filter(
              (d) => !pendentes.includes(d) && !disponiveis.includes(d),
            ),
            "criados por você",
          )}
          {!consulta.carregando && !ativos.length && !agendados.length ? (
            <div className="rounded-2xl border border-dashed border-bege p-5 text-center">
              <p className="font-revista text-xl">
                uma nova história começa aqui.
              </p>
              <p className="mx-auto mt-2 max-w-sm text-sm text-cinza">
                Escolha um desafio oficial, crie o seu ou participe com outras
                pessoas.
              </p>
              <button
                type="button"
                onClick={() => setAba("explorar")}
                className="mt-3 min-h-10 font-semibold text-bordo"
              >
                explorar desafios →
              </button>
            </div>
          ) : null}
        </>
      ) : aba === "explorar" ? (
        <>
          <section>
            <Titulo className="mb-3">da bookside</Titulo>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
              {modelos.map((m) => (
                <Link
                  key={m.id}
                  href={`/desafios/novo?modelo=${m.id}`}
                  className="flex min-w-0 gap-3 rounded-xl border border-linha bg-creme-quente p-3 sm:flex-col sm:items-center sm:text-center"
                >
                  <SeloIlustrado
                    d={m}
                    progresso={0}
                    className="w-12 flex-none sm:w-16"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold leading-tight text-ameixa">
                      {m.titulo}
                    </p>
                    <p className="mt-1 text-xs text-cinza">
                      {m.meta} {unidade[m.tipo][1]} · {m.dias} dias
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
          <section>
            <Titulo className="mb-3">da comunidade</Titulo>
            <input
              aria-label="Buscar desafios públicos"
              placeholder="buscar na comunidade…"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="mb-3 h-12 w-full rounded-xl border border-linha bg-creme-quente px-4 outline-none focus:border-bordo"
            />
            {publicos.erro ? (
              <ErroOuFalta
                erro={publicos.erro}
                onTentar={publicos.recarregar}
              />
            ) : null}
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(publicos.dados?.desafios ?? [])
                .filter(
                  (d) =>
                    !participo.has(d.id) &&
                    `${d.titulo} ${d.descricao ?? ""}`
                      .toLowerCase()
                      .includes(busca.trim().toLowerCase()),
                )
                .map((d) => (
                  <li key={d.id}>
                    <CartaoDesafio
                      d={d}
                      pessoas={[]}
                      livros={livros}
                      eu={eu}
                      participo={false}
                    />
                  </li>
                ))}
            </ul>
            {!publicos.carregando &&
            !publicos.dados?.desafios.some(
              (d) =>
                !participo.has(d.id) &&
                `${d.titulo} ${d.descricao ?? ""}`
                  .toLowerCase()
                  .includes(busca.trim().toLowerCase()),
            ) ? (
              <p className="rounded-xl border border-dashed border-linha p-4 text-sm text-cinza">
                Nenhum desafio público encontrado.
              </p>
            ) : null}
          </section>
        </>
      ) : (
        <>
          <section>
            <Titulo className="mb-3">sua coleção · {concluidos.length}</Titulo>
            {concluidos.length ? (
              <ul className="grid grid-cols-3 gap-4 sm:grid-cols-5 lg:grid-cols-7">
                {[...concluidos]
                  .sort((a, b) =>
                    (b.meuParticipante?.concluido_em ?? "").localeCompare(
                      a.meuParticipante?.concluido_em ?? "",
                    ),
                  )
                  .map((d) => (
                    <li key={d.id}>
                      <Link href={`/desafios/${d.id}`} className="block">
                        <SeloIlustrado
                          d={d}
                          carimbo={mes(d.meuParticipante!.concluido_em!)}
                        />
                        <p className="mt-2 text-sm font-semibold leading-tight">
                          {d.titulo}
                        </p>
                        <p className="mt-1 text-xs text-cinza">
                          {data(d.meuParticipante!.concluido_em!)}
                        </p>
                      </Link>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-cinza">
                Seus selos conquistados vão aparecer aqui.
              </p>
            )}
          </section>
          {cards(encerrados, "encerrados sem conclusão")}
        </>
      )}
      <Link
        href="/desafios/ajuda"
        className="flex min-h-12 items-center justify-between rounded-xl border border-linha bg-creme-quente px-4 text-sm font-semibold text-bordo"
      >
        <span>Como funcionam os desafios?</span>
        <span aria-hidden>›</span>
      </Link>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { CapaDesafio } from "@/components/desafios/CapaDesafio";
import { CompartilharSelo } from "@/components/desafios/CompartilharSelo";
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
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

const data = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    month: "short",
    year: "numeric",
  });
const mes = (iso: string) =>
  new Date(iso)
    .toLocaleDateString("pt-BR", { month: "short" })
    .replace(".", "");
export const FUNDOS = [lavado.laranja, lavado.amarelo, lavado.verde, lavado.rosa, lavado.azul];
/** os desafios prontos: o selo no meio, num cartão colorido */
function Modelos() {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {modelos.map((m) => (
        <li key={m.id}>
          <Link href={`/desafios/novo?modelo=${m.id}`} className={`${FUNDOS[modelos.indexOf(m) % FUNDOS.length]} flex h-full flex-col items-center rounded-3xl p-4 text-center`}>
            <SeloIlustrado d={m} progresso={0} className="w-16 flex-none" />
            <span className="mt-3 text-[15px] leading-tight font-semibold">{m.titulo}</span>
            <span className="mt-1 text-[12px]">{m.meta} {unidade[m.tipo][1]} · {m.dias} dias</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** a aba "desafios" de juntos: os meus, os prontos, os da comunidade e os selos que já ganhei */
export function ListaDeDesafios() {
  const eu = useMeuId(),
    router = useRouter(),
    livros = usePerfil((s) => s.livros);
  const [abrirCodigo, setAbrirCodigo] = useState(false),
    [codigo, setCodigo] = useState(""),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false),
    [busca, setBusca] = useState("");
  const [seloPartilhar, setSeloPartilhar] = useState<Desafio | null>(null);
  const [convite, setConvite] =
    useState<Awaited<ReturnType<typeof verConvite>>>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const c = q.get("codigo");
    if (c) {
      setCodigo(c.toUpperCase().slice(0, 6));
      setAbrirCodigo(true);
    }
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
    desafiosPublicos,
    [eu],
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
  // o link "concluídos" da jornada desce até a coleção
  const pronto = !!dados;
  useEffect(() => {
    if (pronto && new URLSearchParams(location.search).has("concluidos")) document.getElementById("selos-dos-desafios")?.scrollIntoView();
  }, [pronto]);
  const daComunidade = (publicos.dados?.desafios ?? []).filter((d) => !participo.has(d.id));
  const achados = daComunidade.filter((d) => `${d.titulo} ${d.descricao ?? ""}`.toLowerCase().includes(busca.trim().toLowerCase()));
  if (!dados && !consulta.erro) return <div role="status" aria-label="carregando desafios" className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0, 1].map((i) => <div key={i} className="h-44 rounded-3xl bg-papel motion-safe:animate-pulse" />)}</div>;
  const criar = <p className="text-center"><Link href="/desafios/novo" className="inline-flex min-h-12 items-center rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme">+ criar o meu</Link></p>;
  return (
    <div className="mt-4 space-y-8">
      {abrirCodigo ? (
        <section className="rounded-3xl bg-creme-quente p-4">
          <h2 className="!text-[17px] !font-semibold">um convite para ler junto</h2>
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
              className="h-12 min-w-0 flex-1 rounded-xl border border-campo bg-creme px-3 tracking-widest outline-none focus:border-bordo"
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
              <CapaDesafio config={convite.config} className="mb-3 grid h-[112px] place-items-center"><SeloIlustrado d={convite} progresso={0} className="w-16" /></CapaDesafio>
              <div className="flex gap-3">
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
      {consulta.erro ? (
        <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />
      ) : null}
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
          {criar}
          <section>
            <Titulo className="mb-3">desafios prontos</Titulo>
            <Modelos />
          </section>
          {publicos.erro ? <ErroOuFalta erro={publicos.erro} onTentar={publicos.recarregar} /> : null}
          {daComunidade.length ? (
            <section>
              <Titulo className="mb-3">da comunidade</Titulo>
              {daComunidade.length > 6 ? (
                <input aria-label="Buscar desafios públicos" placeholder="buscar na comunidade…" value={busca} onChange={(e) => setBusca(e.target.value)} className="mb-3 h-12 w-full rounded-full bg-papel px-5 text-[16px] outline-none focus:outline-2 focus:outline-bordo" />
              ) : null}
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {achados.map((d) => <li key={d.id}><CartaoDesafio d={d} pessoas={[]} livros={livros} eu={eu} participo={false} /></li>)}
              </ul>
              {achados.length ? null : <p className="text-[13px] text-cinza">nenhum desafio com esse nome.</p>}
            </section>
          ) : null}
          <section id="selos-dos-desafios" className="scroll-mt-6">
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
                      <button type="button" onClick={() => setSeloPartilhar(d)} className="mt-1 min-h-10 text-xs font-semibold text-bordo" aria-label={`Compartilhar conquista: ${d.titulo}`}>compartilhar</button>
                    </li>
                  ))}
              </ul>
            ) : (
              <p className="text-sm text-cinza">
                o primeiro selo que você ganhar fica guardado aqui.
              </p>
            )}
          </section>
          {cards(encerrados, "encerrados sem conclusão")}
          <p className="text-center"><Link href="/desafios/ajuda" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-cinza">como funcionam os desafios?</Link></p>
      {seloPartilhar && concluidos.some(d => d.id === seloPartilhar.id) ? <CompartilharSelo d={seloPartilhar} fechar={() => setSeloPartilhar(null)} /> : null}
    </div>
  );
}

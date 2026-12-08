"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { paletaDe, type IdCor } from "@/components/compartilhar/paletas";
import { COR_DO_DESAFIO, DesenhoDesafio, Estrelas } from "@/components/desafios/Desenho";
import { Selo } from "@/components/desafios/Selo";
import { contar } from "@/components/numeros/jornada/Pecas";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Voltar } from "@/components/Voltar";
import { celebrar } from "@/lib/celebrar";
import {
  calcularProgresso,
  concluidosVistos,
  diasRestantes,
  entrarComCodigo,
  marcarConcluidos,
  meusDesafios,
  modelos,
  progressoTotal,
  sincronizarMeuProgresso,
  unidade,
  type Desafio,
} from "@/lib/desafios";
import { lidosNoAno } from "@/lib/estantes";
import { usePerfil } from "@/lib/perfil-store";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

/*
 * Desafios numa página só: a meta do ano e cada desafio numa faixa, com o
 * próprio desenho de progresso; embaixo, começar outro e os concluídos.
 */

const num = (n: number) => n.toLocaleString("pt-BR");
const mesAno = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "");
const prazo = (n: number) => (n <= 0 ? "último dia" : n === 1 ? "falta 1 dia" : `faltam ${n} dias`);

function Faixa({ href, cor, nome, valor, texto, children }: { href: string; cor: IdCor; nome: string; valor: string; texto: string; children?: ReactNode }) {
  const pal = paletaDe(cor, useModoEscuro() ? "escuro" : "claro");
  return (
    <li>
      <Link href={href} className="flex h-full min-h-[148px] items-center justify-between gap-4 px-5 py-4 lg:rounded-lg lg:px-6" style={{ background: pal.fundo, color: pal.texto }}>
        <span className="min-w-0">
          <span className="line-clamp-2 text-[16px] leading-tight font-bold">{nome}</span>
          <span className="mt-1 mb-1.5 block text-[31px] whitespace-nowrap leading-[1.1] font-medium tracking-[-.03em]" style={{ color: pal.acento }}>{valor}</span>
          <span className="block text-[14px] leading-snug">{texto}</span>
        </span>
        {children}
      </Link>
    </li>
  );
}

function Lista() {
  const eu = useMeuId();
  const router = useRouter();
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const modo = useModoEscuro() ? "escuro" : "claro";
  const [codigo, setCodigo] = useState("");
  const [pedindoCodigo, setPedindoCodigo] = useState(false);
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);
  const [todosOsSelos, setTodosOsSelos] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = q.get("codigo");
    // veio pelo link de convite: o código já chega preenchido
    if (c) {
      setCodigo(c.toUpperCase().slice(0, 6));
      setPedindoCodigo(true);
    }
    if (q.get("aba") === "concluidos") setTodosOsSelos(true);
  }, []);

  const consulta = useConsulta(async () => {
    const r = await meusDesafios();
    // o meu progresso é calculado aqui (regras do app) e guardado no banco
    const novos = await sincronizarMeuProgresso(r.desafios, r.participo, usePerfil.getState().livros, concluidosVistos()).catch(() => [] as Desafio[]);
    return { ...(await meusDesafios()), novos };
  }, [livros.length]);

  // desafio recém-concluído: comemora uma vez só
  useEffect(() => {
    const d = consulta.dados?.novos?.[0];
    if (!d) return;
    marcarConcluidos(consulta.dados!.novos.map((x) => x.id));
    celebrar({ tipo: "desafio", titulo: d.titulo, texto: "você completou o desafio ✦" });
  }, [consulta.dados]);

  async function entrar() {
    setErroCodigo(null);
    try {
      const id = await entrarComCodigo(codigo);
      if (!id) return setErroCodigo("esse código não existe ou o desafio já acabou.");
      router.push(`/desafios/${id}`);
    } catch {
      setErroCodigo("não deu para entrar agora. tente de novo em instantes.");
    }
  }

  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const dados = consulta.dados;
  const todos = dados?.desafios ?? [];
  const participo = dados?.participo ?? new Set<string>();
  const psDe = (d: Desafio) => (dados?.participantes ?? []).filter((p) => p.desafio_id === d.id);
  const meuDe = (d: Desafio) => psDe(d).find((p) => p.usuario_id === eu);
  const ativos = todos.filter((d) => participo.has(d.id) && !meuDe(d)?.concluido_em && diasRestantes(d.fim) >= 0);
  const doClube = todos.filter((d) => !participo.has(d.id) && d.clube_id && diasRestantes(d.fim) >= 0);
  const concluidos = todos.filter((d) => meuDe(d)?.concluido_em).sort((a, b) => meuDe(b)!.concluido_em!.localeCompare(meuDe(a)!.concluido_em!));
  const encerrados = todos.filter((d) => participo.has(d.id) && !meuDe(d)?.concluido_em && diasRestantes(d.fim) < 0);
  const ano = new Date().getFullYear();
  const lidosAno = lidosNoAno(livros, ano);

  /** com mais gente: quem está na frente */
  const placar = (d: Desafio, meu: number) => {
    const outros = psDe(d).filter((p) => p.usuario_id !== eu);
    if (!outros.length) return "";
    if (d.config?.juntos) return `${outros.length + 1} pessoas somando`;
    const frente = [...outros].sort((a, b) => b.progresso - a.progresso)[0];
    if (frente.progresso > meu) return `${nomeDe(frente.pessoa).split(" ")[0]} está na frente`;
    return frente.progresso === meu ? "empate na frente" : "você está na frente";
  };
  const selo = (d: Desafio, tamanho: number, estado: "concluido" | "encerrado") => {
    const m = modelos.find((x) => x.id === d.modelo);
    const fim = meuDe(d)?.concluido_em;
    return <Selo tipo={d.tipo} numero={d.meta} rotulo={m?.titulo ?? (d.clube_id ? "clube" : "desafio")} cor={m?.cor} estado={estado} tamanho={tamanho} data={fim ? mesAno(fim) : undefined} />;
  };
  const livres = modelos.filter((m) => !ativos.some((d) => d.modelo === m.id));
  const tituloSecao = "mb-3 text-[15px] font-semibold text-ameixa lg:text-[17px]";

  return (
    <div className="space-y-7 lg:space-y-10">
      <ul className="-mx-5 lg:mx-0 lg:grid lg:grid-cols-2 lg:gap-3 2xl:grid-cols-3">
        <Faixa href={meta ? "/numeros" : "/perfil/editar"} cor="amarelo" nome={`meta de ${ano}`} valor={meta ? `${num(lidosAno)} de ${num(meta)}` : contar(lidosAno)} texto={!meta ? "definir a meta do ano" : lidosAno >= meta ? "meta alcançada" : `${meta - lidosAno === 1 ? "falta" : "faltam"} ${contar(meta - lidosAno)}`}>
          {meta && meta <= 16 ? <Estrelas feitas={lidosAno} meta={meta} pal={paletaDe("amarelo", modo)} /> : null}
        </Faixa>
        {ativos.map((d) => {
          const meu = calcularProgresso(d, livros);
          const total = progressoTotal(d, meu.progresso);
          const cor = COR_DO_DESAFIO[d.tipo];
          const texto = [placar(d, meu.progresso), prazo(diasRestantes(d.fim))].filter(Boolean).join(", ");
          return (
            <Faixa key={d.id} href={`/desafios/${d.id}`} cor={cor} nome={d.titulo} valor={`${num(total)} de ${num(d.meta)}`} texto={texto}>
              <DesenhoDesafio d={d} progresso={total} casas={meu.casas} contaram={meu.contaram} pal={paletaDe(cor, modo)} />
            </Faixa>
          );
        })}
        {!dados && consulta.carregando ? <li aria-busy className="h-[148px] animate-pulse bg-linha/40 lg:rounded-lg" /> : null}
      </ul>

      {doClube.length ? (
        <section aria-labelledby="t-clube">
          <h2 id="t-clube" className={tituloSecao}>dos seus clubes</h2>
          <ul className="divide-y divide-linha border-y border-linha">
            {doClube.map((d) => (
              <li key={d.id}>
                <Link href={`/desafios/${d.id}`} className="flex min-h-14 items-center justify-between gap-4 py-2">
                  <span className="min-w-0"><span className="block truncate text-[16px] font-semibold text-ameixa">{d.titulo}</span><span className="text-[13px] text-cinza">{num(d.meta)} {unidade[d.tipo][d.meta === 1 ? 0 : 1]}, {prazo(diasRestantes(d.fim))}</span></span>
                  <span className="flex-none text-[14px] font-semibold text-bordo">entrar</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="t-outro">
        <h2 id="t-outro" className={tituloSecao}>{ativos.length ? "começar outro" : "começar um desafio"}</h2>
        <ul className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {livres.map((m) => (
            <li key={m.id} className="flex-none">
              <Link href={`/desafios/novo?modelo=${m.id}`} title={m.descricao} className="flex min-h-14 flex-col justify-center rounded-[14px] border border-bege px-4 py-2 hover:border-bordo">
                <span className="text-[14px] leading-tight font-semibold text-ameixa">{m.titulo}</span>
                <span className="text-[12px] text-cinza">{num(m.meta)} {unidade[m.tipo][1]}, {m.dias} dias</span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-2">
          {pedindoCodigo ? (
            <form onSubmit={(e) => { e.preventDefault(); if (codigo.length === 6) void entrar(); }} className="flex max-w-[420px] items-center gap-3 pt-1">
              <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase().slice(0, 6))} placeholder="código" aria-label="Código do desafio" className="h-12 min-w-0 flex-1 rounded-lg border border-bege bg-creme-quente px-4 text-lg tracking-[.2em] text-ameixa uppercase outline-none focus:border-bordo" />
              <button type="submit" disabled={codigo.length < 6} className="h-12 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">entrar</button>
            </form>
          ) : <button type="button" onClick={() => setPedindoCodigo(true)} className="min-h-11 text-[14px] font-semibold text-bordo">tenho um código</button>}
          {erroCodigo ? <p role="alert" className="mt-2 text-[13px] text-bordo">{erroCodigo}</p> : null}
        </div>
      </section>

      {concluidos.length || encerrados.length ? (
        <section aria-labelledby="t-concluidos">
          <div className="flex items-baseline justify-between">
            <h2 id="t-concluidos" className={tituloSecao}>{concluidos.length ? `concluídos, ${concluidos.length}` : "encerrados"}</h2>
            {concluidos.length > 4 || (concluidos.length && encerrados.length) ? <button type="button" aria-expanded={todosOsSelos} onClick={() => setTodosOsSelos(!todosOsSelos)} className="min-h-9 text-[13px] font-semibold text-bordo">{todosOsSelos ? "mostrar menos" : "ver todos"}</button> : null}
          </div>
          <ul className="grid grid-cols-4 gap-x-3 gap-y-5 lg:grid-cols-8">
            {[...(todosOsSelos ? concluidos : concluidos.slice(0, 4)), ...(todosOsSelos || !concluidos.length ? encerrados : [])].map((d) => (
              <li key={d.id}>
                <Link href={`/desafios/${d.id}`} className="block">
                  {selo(d, 72, meuDe(d)?.concluido_em ? "concluido" : "encerrado")}
                  <span className="mt-1.5 line-clamp-2 text-[12px] leading-tight text-ameixa">{d.titulo}</span>
                  {meuDe(d)?.concluido_em ? null : <span className="text-[11px] text-cinza">{num(progressoTotal(d, meuDe(d)?.progresso ?? 0))} de {num(d.meta)}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

export default function DesafiosPage() {
  return (
    <AppShell aba="jornada">
      <div className="flex flex-1 flex-col px-5 pt-1 pb-24 font-sans lg:bg-jornal lg:px-12 lg:pt-6 lg:pb-16">
        <div className="mx-auto w-full max-w-[1180px]">
          <Voltar padrao="/numeros" rotulo="jornada" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
          <header className="mb-3 flex h-12 items-center justify-between">
            <h1 className="text-[26px] leading-tight font-medium tracking-[-.02em] text-ameixa">desafios</h1>
            <Link href="/desafios/novo" className="flex min-h-11 items-center text-[15px] font-semibold text-bordo">criar</Link>
          </header>
          <ComConta><Lista /></ComConta>
        </div>
      </div>
    </AppShell>
  );
}

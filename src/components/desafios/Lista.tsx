"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { contar } from "@/components/numeros/jornada/Pecas";
import { ErroOuFalta } from "@/components/social/Estados";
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
 * Os desafios, numa aba da comunidade: uma coleção de selos. Os em andamento
 * se completam conforme a pessoa lê; os cumpridos ganham o carimbo do mês.
 */

const num = (n: number) => n.toLocaleString("pt-BR");
const mesCurto = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
const mesAno = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { month: "short", year: "numeric" }).replace(".", "").replace(" de ", " ");
const prazo = (n: number) => (n <= 0 ? "último dia" : n === 1 ? "falta 1 dia" : `faltam ${n} dias`);

/** um selo da coleção, com o nome e uma linha embaixo */
function Item({ href, nome, texto, dica, children }: { href: string; nome: string; texto?: string; dica?: string; children: ReactNode }) {
  return (
    <Link href={href} title={dica} className="group block">
      <span className="block transition-transform duration-200 group-hover:-translate-y-1 group-hover:-rotate-1">{children}</span>
      <span className="mt-2 line-clamp-2 text-[14px] leading-tight font-semibold text-ameixa">{nome}</span>
      {texto ? <span className="mt-0.5 block text-[12px] leading-snug text-cinza">{texto}</span> : null}
    </Link>
  );
}

export function ListaDeDesafios() {
  const eu = useMeuId();
  const router = useRouter();
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const [codigo, setCodigo] = useState("");
  const [pedindoCodigo, setPedindoCodigo] = useState(false);
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);
  const irAosConcluidos = useRef(false);
  const [todosOsSelos, setTodosOsSelos] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const c = q.get("codigo");
    // veio pelo link de convite: o código já chega preenchido
    if (c) {
      setCodigo(c.toUpperCase().slice(0, 6));
      setPedindoCodigo(true);
    }
    if (q.has("concluidos")) {
      setTodosOsSelos(true);
      irAosConcluidos.current = true;
    }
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
    celebrar({ tipo: "desafio", chamada: "Desafio concluído", titulo: d.titulo, texto: "você completou o desafio ✦" });
  }, [consulta.dados]);

  // veio da jornada: desce até os concluídos
  useEffect(() => {
    if (!consulta.dados || !irAosConcluidos.current) return;
    irAosConcluidos.current = false;
    document.getElementById("t-concluidos")?.scrollIntoView({ block: "center" });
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
  const livres = modelos.filter((m) => !ativos.some((d) => d.modelo === m.id));
  const fileira = "-mx-5 flex gap-3.5 overflow-x-auto px-5 pt-1 pb-2 [scrollbar-width:none] lg:mx-0 lg:grid lg:grid-cols-8 lg:gap-5 lg:overflow-visible lg:px-0";
  const naFileira = "w-[104px] flex-none lg:w-auto";
  const tituloSecao = "mb-3 text-[15px] font-semibold text-ameixa lg:text-[17px]";

  return (
    <div className="space-y-7 lg:space-y-10">
      <ul className="grid grid-cols-2 gap-x-6 gap-y-6 pt-1 sm:grid-cols-3 lg:grid-cols-5 lg:gap-x-8">
        {ativos.map((d) => {
          const meu = calcularProgresso(d, livros);
          const total = progressoTotal(d, meu.progresso);
          return (
            <li key={d.id}>
              <Item href={`/desafios/${d.id}`} nome={d.titulo} texto={`${num(total)} de ${num(d.meta)}, ${placar(d, meu.progresso) || prazo(diasRestantes(d.fim))}`}>
                <SeloIlustrado d={d} progresso={total} marcadas={meu.bingo} />
              </Item>
            </li>
          );
        })}
        {!dados && consulta.carregando ? <li aria-busy className="aspect-[100/124] animate-pulse bg-linha/40" /> : null}
        <li>
          <Item href={meta ? "/numeros" : "/perfil/editar"} nome={`meta de ${ano}`} texto={!meta ? "definir a meta do ano" : lidosAno >= meta ? "meta alcançada" : `${meta - lidosAno === 1 ? "falta" : "faltam"} ${contar(meta - lidosAno)}`}>
            <SeloIlustrado d={{ tipo: "ano", meta: meta ?? 0 }} progresso={lidosAno} />
          </Item>
        </li>
        {/* o lugar vazio da coleção */}
        <li>
          <Link href="/desafios/novo" className="grid aspect-[100/124] place-items-center border-[1.5px] border-dashed border-bege text-center text-bordo hover:border-bordo">
            <span className="px-3 text-[14px] leading-tight font-semibold"><span aria-hidden className="mb-1 block text-[28px] leading-none font-light">+</span>criar o seu</span>
          </Link>
        </li>
      </ul>

      {doClube.length ? (
        <section aria-labelledby="t-clube">
          <h2 id="t-clube" className={tituloSecao}>dos seus clubes</h2>
          <ul className={fileira}>
            {doClube.map((d) => (
              <li key={d.id} className={naFileira}>
                <Item href={`/desafios/${d.id}`} nome={d.titulo} texto={prazo(diasRestantes(d.fim))}><SeloIlustrado d={d} /></Item>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="t-outro">
        <h2 id="t-outro" className={tituloSecao}>para começar</h2>
        <ul className={fileira}>
          {livres.map((m) => (
            <li key={m.id} className={naFileira}>
              <Item href={`/desafios/novo?modelo=${m.id}`} dica={m.descricao} nome={m.titulo} texto={`${num(m.meta)} ${unidade[m.tipo][1]}, ${m.dias} dias`}><SeloIlustrado d={m} /></Item>
            </li>
          ))}
        </ul>
        <div className="mt-2">
          {pedindoCodigo ? (
            <form onSubmit={(e) => { e.preventDefault(); if (codigo.length === 6) void entrar(); }} className="flex max-w-[420px] items-center gap-3 pt-1">
              <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase().slice(0, 6))} placeholder="código do convite" aria-label="Código do convite do desafio" className="h-12 min-w-0 flex-1 rounded-lg border border-bege bg-creme-quente px-4 text-lg tracking-[.2em] text-ameixa uppercase outline-none focus:border-bordo" />
              <button type="submit" disabled={codigo.length < 6} className="h-12 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">entrar</button>
            </form>
          ) : <button type="button" onClick={() => setPedindoCodigo(true)} className="min-h-11 text-[14px] font-semibold text-bordo">entrar no desafio de alguém</button>}
          {pedindoCodigo ? <p className="mt-2 max-w-[420px] text-[12px] leading-snug text-cinza">É o código de 6 letras que um amigo mandou no convite. Ao entrar, o desafio dele aparece aqui.</p> : null}
          {erroCodigo ? <p role="alert" className="mt-2 text-[13px] text-bordo">{erroCodigo}</p> : null}
        </div>
      </section>

      {concluidos.length || encerrados.length ? (
        <section aria-labelledby="t-concluidos">
          <div className="flex items-baseline justify-between">
            <h2 id="t-concluidos" className={tituloSecao}>{concluidos.length ? `já carimbados, ${concluidos.length}` : "encerrados"}</h2>
            {concluidos.length > 4 || (concluidos.length && encerrados.length) ? <button type="button" aria-expanded={todosOsSelos} onClick={() => setTodosOsSelos(!todosOsSelos)} className="min-h-9 text-[13px] font-semibold text-bordo">{todosOsSelos ? "mostrar menos" : "ver todos"}</button> : null}
          </div>
          <ul className="grid grid-cols-4 gap-x-3 gap-y-5 lg:grid-cols-8 lg:gap-x-5">
            {[...(todosOsSelos ? concluidos : concluidos.slice(0, 4)), ...(todosOsSelos || !concluidos.length ? encerrados : [])].map((d) => {
              const fim = meuDe(d)?.concluido_em;
              return (
                <li key={d.id}>
                  <Item href={`/desafios/${d.id}`} nome={d.titulo} texto={fim ? mesAno(fim) : `${num(progressoTotal(d, meuDe(d)?.progresso ?? 0))} de ${num(d.meta)}`}>
                    <SeloIlustrado d={d} progresso={fim ? undefined : progressoTotal(d, meuDe(d)?.progresso ?? 0)} carimbo={fim ? mesCurto(fim) : undefined} apagado={!fim} />
                  </Item>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { PainelContextual } from "@/components/PainelContextual";
import { MenuConta } from "@/components/MenuConta";
import { CapaAuto } from "@/components/CapaAuto";
import { QuadroMeta, LombadasDaMeta } from "./QuadroMeta";
import { CapaLivro } from "@/components/CapaLivro";
import { Selo } from "@/components/desafios/Selo";
import { VersoCarta } from "@/components/entrelinhas/Carta";
import { SeloNovidades } from "@/components/social/AvisoNovidades";
import { ComConta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { FeedCompleto } from "@/components/feed/FeedCompleto";
import { Publicar } from "@/components/feed/Publicar";
import { lembrarLivros } from "@/lib/catalogo";
import { andamento, membrosDe, progressoDe as progressoClube, fichasDe, andamentoDasMembros } from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import { diasRestantes, meusDesafios, modelos, unidade } from "@/lib/desafios";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { minhasLeiturasJuntas } from "@/lib/lerjunto";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { feedDeAmigas, lendoEntreAmigas, nomeDe, pessoasPorId, quandoFoi, useConsulta, useMeuId, verbo } from "@/lib/social";
import estilos from "./EditorialContemporaneo.module.css";
import type { DirecaoInicio } from "./DirecaoInicio";
import { progressoDe, EntrePalavras } from "./Edicao";
import { CalendarioDeLeitura } from "@/components/perfil/CalendarioDeLeitura";
import { ConteudoDescobrir } from "@/components/descobrir/ConteudoDescobrir";
import { Suspense } from "react";
import { JournalTemporario, clubesComEncontro, dataDoEncontro, registrarProgresso } from "./Secoes";

/*
 * Início em blocos: cada tipo de informação tem um tom suave e um lugar fixos.
 * azul = leitura atual · manteiga = desafios (selos) · rosa = nas entrelinhas
 * superfícies neutras = meta (lombadas), clubes e amigos.
 * Bordô fica para as ações principais. Tudo em tokens (claro e escuro).
 */

const pct = (l: LivroSalvo) => (l.paginas && l.paginaAtual ? Math.min(100, Math.round((l.paginaAtual / l.paginas) * 100)) : null);

function Icone({ d, tamanho = 18 }: { d: string; tamanho?: number }) {
  return (
    <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const ICONES = {
  busca: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5",
  sino: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0",
  bussola: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  trofeu: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4",
  juntos: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21v-1a6 6 0 0 1 12 0v1M16 3.1a4 4 0 0 1 0 7.8M21 21v-1a6 6 0 0 0-4-5.6",
  mais: "M12 5v14M5 12h14",
};

function TituloSecao({ children, acao }: { children: ReactNode; acao?: { href: string; rotulo: string } }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-3">
      <h2 className="text-[15px] font-semibold text-ameixa">{children}</h2>
      {acao ? (
        <Link href={acao.href} className="flex min-h-9 items-center text-[13px] text-cinza hover:text-bordo">
          {acao.rotulo}
        </Link>
      ) : null}
    </div>
  );
}

// ───────── topo ─────────

function Topo({ novo = false }: { novo?: boolean }) {
  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");
  return (
    <header className={novo ? estilos.topo : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto_auto] lg:gap-x-4"}>
      <div className="min-w-0">
        <p className="text-[13px] text-cinza first-letter:uppercase">{data}</p>
        <h1 className={novo ? "font-revista leading-tight text-ameixa" : "sr-only"}>Início</h1>
      </div>
      <nav aria-label="Conta e novidades" className="-mr-2 flex items-center lg:order-3">
        <Link href="/buscar" aria-label="Buscar livro, autor ou ISBN" className="grid size-10 place-items-center rounded-full text-ameixa hover:bg-papel lg:hidden"><Icone d={ICONES.busca} /></Link>
        <Link href="/novidades" aria-label="Novidades" data-tour="novidades" className="relative grid size-11 place-items-center rounded-full text-ameixa hover:bg-papel">
          <SeloNovidades className="top-2 right-2" />
          <Icone d={ICONES.sino} />
        </Link>
        <MenuConta />
      </nav>
      <Link href="/buscar" data-tour="buscar" className="col-span-2 hidden lg:flex h-12 items-center gap-2.5 rounded-md bg-creme-quente px-4 text-[14px] text-cinza shadow-[0_0_0_1px_var(--color-linha)] hover:text-ameixa lg:order-2 lg:col-span-1 lg:w-[340px]">
        <Icone d={ICONES.busca} />
        Buscar livro, autor ou ISBN
      </Link>
    </header>
  );
}

// ───────── leitura atual (bloco azul, capa como objeto) ─────────

function Progresso({ l, contextual }: { l: LivroSalvo; contextual: boolean }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const [aberto, setAberto] = useState(false);
  const [pagina, setPagina] = useState(l.paginaAtual ?? 0);
  const [total, setTotal] = useState(l.paginas ?? 0);
  const [aviso, setAviso] = useState("");
  const [concluir, setConcluir] = useState(false);
  const gatilho = useRef<HTMLButtonElement>(null);
  const opcoes = useRef<HTMLButtonElement>(null);
  const fechar = () => {
    setAberto(false);
    setConcluir(false);
    requestAnimationFrame(() => (concluir ? opcoes : gatilho).current?.focus());
  };
  const salvar = (termino?: Termino) => {
    registrarProgresso(editarLivro, l, pagina, total, termino);
    setConcluir(false);
    if (contextual) fechar();
    else setAberto(false);
    setAviso(termino ? "" : "Progresso salvo");
    setTimeout(() => setAviso(""), 2200);
  };
  const fichaTermino = concluir ? (
    <PerguntaTermino titulo={l.titulo} autor={l.autor} capa={l.capa} anterior={l}
      onCancelar={fechar} onConfirmar={salvar} />
  ) : null;
  if (contextual) return (
    <div className={estilos.acoes}>
      <Link href={`/foco?livro=${encodeURIComponent(l.id)}`} className={estilos.iniciarFoco}>▷ Iniciar sessão</Link>
      <button ref={gatilho} type="button" onClick={() => {
        setPagina(l.paginaAtual ?? 0);
        setTotal(l.paginas ?? 0);
        setAberto(true);
      }}>Registrar progresso ↗</button>
      <button ref={opcoes} type="button" aria-label={`Concluir leitura de ${l.titulo}`} onClick={() => {
        setPagina(l.paginaAtual ?? 0);
        setTotal(l.paginas ?? 0);
        setConcluir(true);
      }}>Concluir livro</button>
      <span role="status" className={estilos.aviso}>{aviso}</span>
      {fichaTermino}
      {aberto ? (
        <PainelContextual titulo="Registrar progresso" aoFechar={fechar}>
          <p className={estilos.livroPainel}>{l.titulo}</p>
          {(
            <div className={estilos.campos}>
              <label>Página atual<input autoFocus type="number" inputMode="numeric" min={0} max={total || 99999} value={pagina} onChange={(e) => setPagina(Math.max(0, Math.min(total || 99999, Number(e.target.value) || 0)))} /></label>
              {l.paginas ? <p>{l.paginas} páginas no total</p> : (
                <label>Total de páginas<input type="number" inputMode="numeric" min={1} max={99999} value={total || ""} onChange={(e) => setTotal(Math.min(99999, Math.max(0, Number(e.target.value) || 0)))} /></label>
              )}
            </div>
          )}
          <footer>
            <button type="button" onClick={fechar}>Cancelar</button>
            <button type="button" disabled={total > 0 && pagina > total} onClick={() => salvar()}>Salvar progresso</button>
          </footer>
        </PainelContextual>
      ) : null}
    </div>
  );
  if (!aberto)
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setAberto(true)} className="inline-flex h-10 items-center gap-1.5 rounded-md bg-bordo px-4 text-[13px] font-semibold text-creme hover:bg-bordo-suave">
          <Icone d={ICONES.mais} tamanho={14} />
          <span className="sm:hidden">Progresso</span>
          <span className="hidden sm:inline">Registrar progresso</span>
        </button>
        <button type="button" onClick={() => setConcluir(true)} className="inline-flex h-10 items-center rounded-md border border-bege px-4 text-[13px] font-semibold text-ameixa hover:border-bordo">
          Concluir livro
        </button>
        {fichaTermino}
        {aviso ? (
          <span role="status" className="text-[12px] font-semibold text-progresso-tinta">
            {aviso}
          </span>
        ) : null}
      </div>
    );
  const campo = "h-10 w-20 rounded-[8px] border border-bege bg-creme px-2 text-[15px] text-ameixa outline-none focus:border-bordo";
  return (
    <div className="rounded-[12px] bg-creme-quente p-3 text-ameixa">
      <label className="flex flex-wrap items-center gap-2 text-[13px]">
        Página
        <input type="number" inputMode="numeric" min={0} max={total || undefined} value={pagina || ""} onChange={(e) => setPagina(Math.max(0, Math.min(total || 99999, Number(e.target.value) || 0)))} className={campo} autoFocus />
        de
        {l.paginas ? <b className="font-semibold">{l.paginas}</b> : <input type="number" inputMode="numeric" min={1} placeholder="total" value={total || ""} onChange={(e) => setTotal(Math.max(0, Number(e.target.value) || 0))} className={campo} />}
      </label>
      {total ? <input type="range" min={0} max={total} value={pagina} onChange={(e) => setPagina(Number(e.target.value))} aria-label="Página atual" className="mt-2 w-full accent-[var(--color-bordo)]" /> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => salvar()} className="h-10 rounded-md bg-bordo px-4 text-[13px] font-semibold text-creme">
          Salvar
        </button>
        <button type="button" onClick={() => setAberto(false)} className="h-10 px-3 text-[13px] text-cinza">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function CartaoLeitura({ l, junto, novo }: { l: LivroSalvo; junto: { id: string; nomes: string } | null; novo: boolean }) {
  const p = pct(l);
  const faltam = l.paginas && l.paginaAtual ? Math.max(0, l.paginas - l.paginaAtual) : null;
  return (
    <div className={novo ? estilos.cartaoLeitura : "flex h-full gap-4 rounded-md bg-creme-quente border border-linha p-4 text-ameixa sm:gap-5 sm:p-5"}>
      {/* a capa como objeto: sombra curta e marcador de página */}
      <Link href={`/livro/${l.id}`} aria-label={`Abrir ${l.titulo}`} className="relative w-[84px] flex-none self-start sm:w-[100px]">
        <span className="block overflow-hidden rounded-sm shadow-sm">
          <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" />
        </span>
        {!novo ? <span aria-hidden className="absolute -top-1 right-3 h-8 w-[10px] bg-bordo" style={{ clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} /> : null}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-[12px] text-descoberta-tinta">Lendo agora{!novo && p !== null ? ` · ${p}%` : ""}</p>
        <Link href={`/livro/${l.id}`} className="mt-0.5 line-clamp-2 font-revista text-[20px] leading-[1.15] hover:text-bordo sm:text-[22px]">
          {l.titulo}
        </Link>
        <p className="truncate text-[13px] text-cinza">{l.autor}</p>
        {junto ? (
          <Link href={`/co-read/${junto.id}`} className="mt-1 truncate text-[12px] font-semibold text-descoberta-tinta hover:underline">
            Co-read com {junto.nomes}
          </Link>
        ) : null}
        <div className="mt-auto pt-3">
          {p !== null ? (
            <>
              <p className="flex justify-between text-[12px] text-tinta-suave tabular-nums">
                <span>{l.paginaAtual} de {l.paginas} páginas</span>
                {novo ? <span>{p}%</span> : faltam ? <span>Faltam {faltam}</span> : null}
              </p>
              <span className="mt-1.5 mb-3 block h-[5px] rounded-sm bg-linha" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da leitura">
                <span className="block h-full rounded-full bg-descoberta" style={{ width: `${Math.max(3, p)}%` }} />
              </span>
            </>
          ) : (
            <p className="mb-3 text-[12px] text-cinza">Sem progresso registrado</p>
          )}
          <Progresso l={l} contextual={novo} />
        </div>
      </div>
    </div>
  );
}

function LeituraAtual({ novo = false }: { novo?: boolean }) {
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const juntas = useConsulta(() => minhasLeiturasJuntas().catch(() => []), []);
  const trilho = useRef<HTMLUListElement>(null);
  const [atual, setAtual] = useState(0);
  const lendo = useMemo(
    () => livros.filter((l) => l.status === "lendo").sort((a, b) => (b.iniciadoEm ?? b.adicionadoEm ?? "").localeCompare(a.iniciadoEm ?? a.adicionadoEm ?? "")),
    [livros],
  );
  const junto = useMemo(() => {
    const m = new Map<string, { id: string; nomes: string }>();
    for (const j of juntas.dados ?? []) {
      if (j.encerrada_em || j.pessoas.find((p) => p.usuario_id === eu)?.estado === "convidada") continue;
      const outras = j.pessoas.filter((p) => p.usuario_id !== eu && p.estado !== "convidada");
      if (outras.length) m.set(j.livro.id, { id: j.id, nomes: outras.map((p) => nomeDe(p.pessoa)).join(", ") });
    }
    return m;
  }, [juntas.dados, eu]);

  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const medir = () => setAtual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", medir, { passive: true });
    return () => el.removeEventListener("scroll", medir);
  }, [lendo.length]);
  const ir = (i: number) => {
    const el = trilho.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  if (!lendo.length)
    return (
      <section aria-label="Lendo agora" data-tour="lendo" className={novo ? estilos.leituraVazia : "rounded-md bg-creme-quente border border-linha p-5 text-ameixa"}>
        <p className="text-[12px] text-descoberta-tinta">Lendo agora</p>
        <p className="mt-1 font-revista text-[20px] leading-tight">Nenhuma leitura em andamento</p>
        <Link href="/buscar" className="mt-4 inline-flex h-10 items-center rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">
          Escolher um livro
        </Link>
      </section>
    );

  return (
    <section aria-label="Lendo agora" aria-roledescription="carrossel" data-tour="lendo">
      <ul ref={trilho} className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {lendo.map((l, i) => (
          <li key={l.id} className="w-full flex-none snap-start" aria-label={`${i + 1} de ${lendo.length}`}>
            <CartaoLeitura l={l} junto={junto.get(l.id) ?? null} novo={novo} />
          </li>
        ))}
      </ul>
      {lendo.length > 1 ? (
        <div className="mt-2 flex items-center justify-center gap-1">
          {lendo.map((l, i) => (
            <button key={l.id} type="button" onClick={() => ir(i)} aria-label={`Mostrar ${l.titulo}`} aria-current={i === atual ? "true" : undefined} className="grid h-6 min-w-6 place-items-center">
              <span className={`block h-1.5 rounded-full transition-all ${i === atual ? "w-5 bg-bordo" : "w-1.5 bg-bege"}`} />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

// ───────── meta anual (bordô, uma lombada por livro lido) ─────────

function MetaLombadas({ editorial = false, vitrine = false }: { editorial?: boolean; vitrine?: boolean }) {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const ano = new Date().getFullYear();
  const lidos = useMemo(() => concluidasNoAno(livros, ano).sort((a, b) => (a.lidoEm ?? "").localeCompare(b.lidoEm ?? "")), [livros, ano]);
  return <QuadroMeta editorial={editorial} vitrine={vitrine} ano={ano} lidos={lidos} meta={meta} href={meta ? "/perfil?aba=jornada" : "/perfil/editar"} rotulo={meta ? `Meta de ${ano}: ${lidos.length} de ${meta} livros. Abrir jornada` : `Definir meta de leitura de ${ano}`} />;
}

// ───────── desafios (manteiga, selos oficiais) ─────────

function DesafiosSelos({ novo = false, vitrine = false }: { novo?: boolean; vitrine?: boolean }) {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(meusDesafios, [eu]);
  const dados = consulta.dados;
  const hoje = new Date().toISOString().slice(0, 10);
  const ativos = (dados?.desafios ?? []).filter(
    (d) => dados?.participo.has(d.id) && d.fim >= hoje && !dados.participantes.find((p) => p.desafio_id === d.id && p.usuario_id === eu)?.concluido_em,
  );
  const fundo = "border border-linha border-t-2 border-t-citacao bg-creme-quente text-ameixa";
  if (consulta.carregando && !dados) return novo ? <p className={estilos.estado} role="status">Carregando desafios</p> : <div aria-busy className="h-[132px] animate-pulse rounded-md bg-creme-quente" />;
  if (novo && consulta.erro && !dados) return <p className={estilos.estado}>Não foi possível carregar os desafios. <button type="button" onClick={consulta.recarregar}>Tentar novamente</button></p>;

  if (vitrine) {
    const d = ativos[0];
    const salvo = d ? dados?.participantes.find((p) => p.desafio_id === d.id && p.usuario_id === eu)?.progresso ?? 0 : 0;
    const progresso = d ? progressoDe(d, livros, salvo) : 0;
    return (
      <Link href={d ? (ativos.length > 1 ? "/perfil?aba=jornada&secao=leituras#desafios" : `/desafios/${d.id}`) : "/desafios"} className={estilos.desafioVitrine}>
        <span className={estilos.desafioCabecalho}><span>Desafios{ativos.length > 1 ? ` · ${ativos.length} ativos` : ""}</span><span aria-hidden>↗</span></span>
        <span className={estilos.desafioComposicao}>
          <span className={estilos.desafioTexto}>
            <span>{d ? d.titulo : "Encontrar um desafio"}</span>
            <small>{d ? `${progresso.toLocaleString("pt-BR")} de ${d.meta.toLocaleString("pt-BR")} ${unidade[d.tipo][d.meta === 1 ? 0 : 1]}` : "Explore os desafios de leitura"}</small>
          </span>
          <span aria-hidden className={estilos.desafioCartas}>
            {d ? ativos.slice(0, 3).map((x, i) => <Selo key={x.id} tipo={x.tipo} numero={x.tipo === "livros" ? x.meta : undefined} cor={modelos.find((m) => m.id === x.modelo)?.cor} tamanho={86} girar={i ? 9 : -8} />) : modelos.slice(0, 3).map((m, i) => <Selo key={m.id} tipo={m.tipo} numero={m.tipo === "livros" ? m.meta : undefined} cor={m.cor} tamanho={64} girar={i ? 9 : -8} />)}
          </span>
        </span>
      </Link>
    );
  }

  if (!ativos.length)
    return (
      <Link href="/desafios" className={`flex h-full flex-col rounded-md p-4 ${fundo}`}>
        <span className="text-[13px] text-bordo">Desafios</span>
        <span className="mt-2 flex gap-1.5">
          {modelos.slice(0, 2).map((m, i) => (
            <Selo key={m.id} tipo={m.tipo} numero={m.tipo === "livros" ? m.meta : undefined} cor={m.cor} tamanho={44} girar={i ? 6 : -6} />
          ))}
        </span>
        <span className="mt-auto pt-2 text-[13px] font-semibold">Encontrar um desafio</span>
      </Link>
    );

  const d = ativos[0];
  const salvo = dados!.participantes.find((p) => p.desafio_id === d.id && p.usuario_id === eu)?.progresso ?? 0;
  const prog = progressoDe(d, livros, salvo);
  const restam = diasRestantes(d.fim);
  const cor = (id: string | null) => modelos.find((m) => m.id === id)?.cor;
  return (
    <Link href={ativos.length > 1 ? "/perfil?aba=jornada&secao=leituras#desafios" : `/desafios/${d.id}`} className={`grid h-full grid-rows-[auto_auto_1fr] rounded-md p-4 lg:grid-cols-[auto_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-5 ${fundo}`}>
      <span className="flex items-baseline justify-between gap-2 text-[13px] text-bordo lg:col-start-2">
        <span>{ativos.length > 1 ? `${ativos.length} desafios ativos` : "Desafio ativo"}</span>
        <span className="hidden sm:inline">{restam > 0 ? `${restam} ${restam === 1 ? "dia" : "dias"}` : "Último dia"}</span>
      </span>
      <span className="mt-2 flex items-center gap-1 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0">
        {ativos.slice(0, 3).map((x, i) => (
          <span key={x.id} className={i === 2 ? "hidden sm:block" : "block"}><Selo tipo={x.tipo} numero={x.tipo === "livros" ? x.meta : undefined} cor={cor(x.modelo)} tamanho={44} girar={i % 2 ? 6 : -6} /></span>
        ))}
      </span>
      <span className="self-end pt-2 lg:col-start-2 lg:self-center lg:pt-1">
        <span className="line-clamp-1 block text-[14px] font-semibold lg:text-[16px]">{d.titulo}</span>
        <span className="block text-[12px] text-bordo tabular-nums">
          {prog.toLocaleString("pt-BR")} de {d.meta.toLocaleString("pt-BR")} {unidade[d.tipo][d.meta === 1 ? 0 : 1]}
        </span>
      </span>
    </Link>
  );
}

// ───────── nas entrelinhas (só enquanto o teste não foi feito; a carta fica no perfil) ─────────

function Entrelinhas() {
  const execucao = useEntrelinhas((s) => s.execucao);
  return (
    <Link href="/nas-entrelinhas" className="flex h-full flex-col items-center rounded-md border border-linha px-3 pt-4 pb-3 text-center lg:flex-row lg:gap-4 lg:py-3 lg:pr-4 lg:pl-5 lg:text-left bg-creme-quente text-bordo">
      <VersoCarta largura={36} className="flex-none rotate-[-5deg]" />
      <span className="min-w-0">
        <span className="mt-2 block text-[13px] font-semibold lg:mt-0 lg:text-[14px]">Nas entrelinhas</span>
        <span className="block text-[12px]">{execucao ? "Continuar teste" : "Descobrir minha carta"}</span>
      </span>
    </Link>
  );
}

// ───────── clubes ─────────

function ListaDesejos() {
  const livros = usePerfil(s => s.livros);
  const lista = livros.filter(l => l.status === "quero").slice().sort((a,b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? "")).slice(0,16);
  if (!lista.length) return null;
  return <section className={estilos.listaDesejos}><TituloSecao acao={{href:"/estantes/quero-ler",rotulo:"Ver estante ↗"}}>Na sua lista</TituloSecao><ul>{lista.map(l => <li key={l.id}><Link href={`/livro/${l.id}`}><CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden"/><strong>{l.titulo}</strong><small>{l.autor}</small></Link></li>)}</ul></section>;
}

function ClubeVitrine({c}: {c: Awaited<ReturnType<typeof clubesComEncontro>>[number]}) {
  const eu = useMeuId();
  const l = c.lendo!;
  const [selecionado,setSelecionado] = useState<string | null>(null);
  const consulta = useConsulta(async () => {
    const [membros, marcas, fichas] = await Promise.all([membrosDe(c.id),progressoClube(l.id),fichasDe(l.id)]);
    const estados = await andamentoDasMembros(l,membros,fichas);
    return membros.map(m => {
      const marca = marcas.find(x => x.usuario_id === m.usuario_id);
      const estado = estados.get(m.usuario_id);
      const terminou = marca?.status === "terminei" || estado?.estado === "terminou";
      const pagina = marca?.unidade === "pagina" ? marca.numero : null;
      const p = terminou ? 100 : pagina != null && l.livro.paginas ? Math.max(0,Math.min(100,Math.round(pagina/l.livro.paginas*100))) : estado?.pct ?? (marca?.status === "lendo" || estado?.estado === "lendo" ? null : 0);
      return {m,p,pagina,terminou};
    });
  },[c.id,l.id,eu]);
  const dados = consulta.dados;
  const meu = dados?.find(x => x.m.usuario_id === eu);
  const pessoa = dados?.find(x => x.m.usuario_id === selecionado);
  const dias = c.proximo ? Math.max(0,Math.ceil((new Date(c.proximo.quando).getTime()-Date.now())/86400000)) : null;
  return <article className={estilos.clubeVitrine}>
    <Link href={`/clubes/${c.id}`} className={estilos.clubeCapa} aria-label={`Abrir ${c.nome}`}><CapaAuto livro={l.livro} className="w-full [&>span:last-child]:hidden"/></Link>
    <div className={estilos.clubeDados}>
      <Link href={`/clubes/${c.id}`} className={estilos.clubeNome}>{c.nome}<span aria-hidden>↗</span></Link>
      <Link href={`/clubes/${c.id}`} className={estilos.clubeTitulo}>{l.livro.titulo}</Link><small>{l.livro.autor}</small>
      <div className={estilos.aneis}>{dados?.map(({m,p,terminou}) => <button key={m.usuario_id} type="button" aria-pressed={selecionado===m.usuario_id} aria-label={`${nomeDe(m.pessoa)}: ${terminou?"concluiu":p===null?"sem percentual":p+"%"}`} onClick={()=>setSelecionado(selecionado===m.usuario_id?null:m.usuario_id)} style={{background:`conic-gradient(#dce59d ${p??0}%, #687b9e 0)`}}><Avatar pessoa={m.pessoa} tamanho={25}/></button>)}</div>
      {pessoa ? <small role="status">{nomeDe(pessoa.m.pessoa)} · {pessoa.terminou?"Concluiu":pessoa.p===null?"Sem percentual":pessoa.p+"%"}{pessoa.pagina!=null?` · pág. ${pessoa.pagina}`:""}</small> : null}
      <div className={estilos.clubeProgresso}><span>Seu progresso</span><span>{meu?.p!=null?`${meu.p}%`:"—"}</span></div>
      <div className={estilos.clubeBarra}><span style={{width:`${meu?.p??0}%`}}/></div>
    </div>
    <Link href={`/clubes/${c.id}`} className={estilos.clubeRodape}><span>{dados?`${dados.filter(x=>x.terminou).length} de ${dados.length} concluíram`:consulta.erro?"Progresso indisponível":`${c.membros.length} leitores`}</span><span>{dias===null?"Sem encontro marcado":dias===0?"Encontro hoje":`Encontro em ${dias} ${dias===1?"dia":"dias"}`}</span></Link>
  </article>;
}

function Clubes({ novo = false, somenteLeitura = false }: { novo?: boolean; somenteLeitura?: boolean }) {
  const consulta = useConsulta(clubesComEncontro, []);
  const clubes = (consulta.dados ?? []).filter((c) => !somenteLeitura || !!c.lendo);
  if (consulta.carregando && !consulta.dados) return novo ? <p className={estilos.estado} role="status">Carregando seus clubes</p> : null;
  if (novo && consulta.erro && !clubes.length) return <p className={estilos.estado}>Não foi possível carregar os clubes. <button type="button" onClick={consulta.recarregar}>Tentar novamente</button></p>;
  if (somenteLeitura && !clubes.length) return null;
  if (consulta.erro || !clubes.length)
    return (
      <Link href="/clubes" className="flex min-h-12 items-center justify-between gap-3 rounded-md bg-creme-quente px-4 text-[13px] shadow-[0_0_0_1px_var(--color-linha)]">
        <span className="text-tinta-suave">Clubes de leitura</span>
        <span className="font-semibold text-bordo">Criar ou entrar</span>
      </Link>
    );
  if (somenteLeitura) return <section><TituloSecao acao={{href:"/clubes",rotulo:"Ver clubes ↗"}}>Leituras dos clubes</TituloSecao><div className={estilos.clubeTrilho}>{clubes.map(c=><ClubeVitrine key={c.id} c={c}/>)}</div></section>;
  const info = (c: (typeof clubes)[number]) => {
    const prazo = c.lendo ? andamento(c.lendo) : null;
    if (c.proximo) return `Encontro ${dataDoEncontro(c.proximo.quando)}`;
    if (c.sugestoes) return `Votação aberta · ${c.sugestoes} sugestões`;
    if (prazo) return prazo.faltam ? `Prazo em ${prazo.faltam} dias` : "Prazo hoje";
    return c.lendo ? c.lendo.livro.titulo : "Sem leitura da vez";
  };
  const item = (c: (typeof clubes)[number]) => (
    <Link href={`/clubes/${c.id}`} className="group flex h-full gap-3 rounded-md bg-creme-quente p-3 shadow-[0_0_0_1px_var(--color-linha)]">
      <span className="w-[34px] flex-none">
        {c.lendo ? (
          <CapaAuto livro={c.lendo.livro} className="w-full [&>span:last-child]:hidden" />
        ) : (
          <span className="flex aspect-[2/3] items-center justify-center rounded-[2px] bg-diario-suave font-revista text-[16px] text-diario-tinta">{c.nome.charAt(0)}</span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-semibold text-ameixa group-hover:text-bordo">{c.nome}</span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] text-cinza">{somenteLeitura && c.lendo ? c.lendo.livro.titulo : info(c)}</span>
      </span>
    </Link>
  );
  return (
    <section aria-labelledby="t-clubes">
      <TituloSecao acao={{ href: "/clubes", rotulo: clubes.length > 2 ? `Todos (${clubes.length})` : "Clubes" }}>
        <span id="t-clubes">{somenteLeitura ? "Leituras dos clubes" : "Seus clubes"}</span>
      </TituloSecao>
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:block lg:space-y-2 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {clubes.map((c, i) => (
          <li key={c.id} className={`w-[78%] max-w-[260px] flex-none snap-start lg:w-auto lg:max-w-none ${i >= 3 ? "lg:hidden" : ""}`}>
            {item(c)}
          </li>
        ))}
      </ul>
    </section>
  );
}

// ───────── amigos ─────────

function Amigos({ vitrine = false }: { vitrine?: boolean }) {
  const eu = useMeuId();
  const feed = useConsulta(async () => {
    const atividades = (await feedDeAmigas()).slice(0, vitrine ? 15 : 5);
    const pessoas = await pessoasPorId(atividades.map((a) => a.autor));
    lembrarLivros(atividades.map((a) => a.livro));
    return { atividades, pessoas };
  }, [vitrine]);
  const lista = feed.dados?.atividades ?? [];
  return (
    <section aria-labelledby="t-amigos">
      <TituloSecao acao={{ href: "/atividade", rotulo: "Ver atividades" }}>
        <span id="t-amigos">{vitrine ? "Atividades dos amigos" : "Amigos"}</span>
      </TituloSecao>
      <div className="rounded-md bg-creme-quente px-4 shadow-[0_0_0_1px_var(--color-linha)]">
        {feed.carregando && !feed.dados ? (
          <div aria-busy className="space-y-2 py-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-10 animate-pulse rounded-[8px] bg-linha/50" />
            ))}
          </div>
        ) : feed.erro ? (
          <p className="py-3 text-[13px] text-cinza">
            Não foi possível carregar as atividades.{" "}
            <button type="button" onClick={feed.recarregar} className="font-semibold text-bordo hover:underline">
              Tentar de novo
            </button>
          </p>
        ) : !lista.length ? (
          <p className="py-3 text-[13px] text-tinta-suave">
            Siga outras pessoas para ver o que elas estão lendo.{" "}
            <Link href="/pessoas" className="font-semibold text-bordo hover:underline">
              Encontrar pessoas
            </Link>
          </p>
        ) : (
          <ul className={vitrine ? estilos.feedLista : "divide-y divide-linha"}>
            {lista.map((a, i) => {
              const pessoa = feed.dados!.pessoas.get(a.autor) ?? null;
              const encontro = a.livro.id.startsWith("encontro-");
              const href = a.tipo === "clube" && a.clube ? `/clubes/${a.clube.id}` : `/livro/${a.livro.id}`;
              if (vitrine) return (
                <li key={a.id} className={estilos.feedPublicacao}>
                  <div className={estilos.feedAutor}>
                    <Link href={pessoa?.usuario ? `/u/${pessoa.usuario}` : "/pessoas"} aria-label={`Perfil de ${nomeDe(pessoa)}`}><Avatar pessoa={pessoa} tamanho={36} /></Link>
                    <div><p className="font-semibold text-ameixa">{a.autor === eu ? "Você" : nomeDe(pessoa)}</p><p className="text-xs text-cinza">{a.tipo === "clube" && a.clube ? a.clube.nome : verbo[a.tipo]} · {quandoFoi(a.criado_em)}</p></div>
                  </div>
                  {!encontro ? <Link href={href} className={estilos.feedLivro}><span className="w-[64px] flex-none sm:w-[82px]"><CapaAuto livro={a.livro} className="w-full [&>span:last-child]:hidden" /></span><span className="min-w-0 flex-1 font-display text-xl leading-tight">{a.livro.titulo}</span><span aria-hidden>↗</span></Link> : <Link href={href} className="text-sm text-bordo">Ver atividade ↗</Link>}
                </li>
              );
              return (
                <li key={a.id} className={`items-center gap-3 py-2.5 ${i >= 3 ? "hidden lg:flex" : "flex"}`}>
                  <Link href={pessoa?.usuario ? `/u/${pessoa.usuario}` : "#"} aria-label={`Perfil de ${nomeDe(pessoa)}`} className="flex-none">
                    <Avatar pessoa={pessoa} tamanho={32} />
                  </Link>
                  <p className="min-w-0 flex-1 text-[13px] leading-snug text-tinta-suave">
                    <span className="font-semibold text-ameixa">{a.autor === eu ? "Você" : nomeDe(pessoa)}</span>{" "}
                    {a.tipo === "clube" && a.clube ? <>no {a.clube.nome}: </> : <>{verbo[a.tipo]} </>}
                    {!encontro ? (
                      <Link href={href} className="font-revista text-ameixa italic hover:text-bordo">
                        {a.livro.titulo}
                      </Link>
                    ) : null}
                    <span className="block text-[12px] text-cinza">{quandoFoi(a.criado_em)}</span>
                  </p>
                  {!encontro ? (
                    <Link href={href} tabIndex={-1} aria-hidden className="w-[30px] flex-none">
                      <CapaAuto livro={a.livro} className="w-full [&>span:last-child]:hidden" />
                    </Link>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Link href="/atividade#publicar" data-tour="publicar" className="mt-1 inline-flex min-h-10 items-center text-[13px] font-semibold text-cinza hover:text-bordo">
        + Publicar uma atualização
      </Link>
    </section>
  );
}

function FeedInicial() {
  const [versao, setVersao] = useState(0);
  return <section aria-label="Atividades da comunidade" className={estilos.feedRede}>
    <div className="flex items-center justify-between gap-2"><h2 className="text-[15px] font-semibold">Atividades</h2></div>
    <Publicar onPublicado={() => setVersao((v) => v + 1)} />
    <FeedCompleto versao={versao} compacto />
  </section>;
}

// ───────── composição ─────────

function useInicioDesktop() {
  const [desktop,setDesktop] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const atualizar = () => setDesktop(media.matches);
    atualizar();
    media.addEventListener("change",atualizar);
    return () => media.removeEventListener("change",atualizar);
  },[]);
  return desktop;
}

function AmigosLendoInicio({ abrirFeed }: { abrirFeed: () => void }) {
  const eu = useMeuId();
  const trilho = useRef<HTMLUListElement>(null);
  const consulta = useConsulta(async () => {
    const dados = await lendoEntreAmigas();
    lembrarLivros(dados.map(x => x.livro));
    return dados;
  },[eu]);
  const [limites, setLimites] = useState({ anterior: false, proxima: false });
  useEffect(() => {
    const el = trilho.current;
    if (!el) return;
    const medir = () => setLimites({
      anterior: el.scrollLeft > 2,
      proxima: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
    });
    medir();
    el.addEventListener("scroll", medir, { passive: true });
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    return () => { el.removeEventListener("scroll", medir); observer.disconnect(); };
  }, [consulta.dados, consulta.carregando, consulta.erro]);
  const mover = (direcao: number) => {
    const el = trilho.current;
    if (!el) return;
    const passo = (el.firstElementChild?.getBoundingClientRect().width ?? 94) + 12;
    const quantidade = Math.max(1, Math.floor(el.clientWidth / passo));
    el.scrollBy({ left: direcao * passo * quantidade, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  return <section className={estilos.amigosCarrossel} aria-label="Amigos lendo">
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="font-texto text-[15px] font-semibold text-ameixa">Amigos lendo</h2>
      <div className="flex items-center gap-2">
        <button type="button" className="text-xs font-semibold text-bordo" onClick={abrirFeed}>Ver atualizações ↗</button>
        {!!consulta.dados?.length && <><button type="button" aria-label="Leituras anteriores" disabled={!limites.anterior} onClick={()=>mover(-1)} className="grid size-8 place-items-center rounded-full border border-linha text-cinza hover:text-bordo disabled:opacity-30">‹</button><button type="button" aria-label="Próximas leituras" disabled={!limites.proxima} onClick={()=>mover(1)} className="grid size-8 place-items-center rounded-full border border-linha text-cinza hover:text-bordo disabled:opacity-30">›</button></>}
      </div>
    </div>
    {consulta.carregando ? <p role="status" className="text-xs text-cinza">Carregando leituras</p> : consulta.erro ? <button type="button" className="text-xs text-bordo" onClick={consulta.recarregar}>Tentar novamente</button> : !consulta.dados?.length ? <p className="text-xs text-cinza">Nenhuma leitura pública em andamento. <Link href="/pessoas" className="text-bordo">Encontrar pessoas</Link></p> : <ul ref={trilho} className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{consulta.dados.map(({pessoa,livro},i) => {
      const p = livro.paginas && livro.paginaAtual != null ? Math.max(0,Math.min(100,Math.round(livro.paginaAtual/livro.paginas*100))) : null;
      return <li key={pessoa.id+"-"+livro.id} className="w-[84px] flex-none snap-start sm:w-[94px]">
        <Link href={`/livro/${livro.id}`} aria-label={`${nomeDe(pessoa)} está lendo ${livro.titulo}`} title={livro.titulo} className="relative block rounded-[12px] border p-[3px]" style={{borderColor:["#52664e","#75132c","#8196ce"][i%3]}}>
          <span className="block overflow-hidden rounded-[8px]"><CapaAuto livro={livro} className="w-full [&>span:last-child]:hidden"/></span>
        </Link>
        <Link href={pessoa.usuario?`/u/${pessoa.usuario}`:"/pessoas"} className="mt-1.5 flex items-center gap-1.5"><Avatar pessoa={pessoa} tamanho={20}/><span className="min-w-0 truncate text-[11px] font-medium text-ameixa">{nomeDe(pessoa)}</span></Link>
        <span className="mt-1 block pl-[26px] text-[10px] tabular-nums text-cinza">{p!==null?`${p}% lido`:"Lendo"}</span>
      </li>;
    })}</ul>}
  </section>;
}

function MetaInicioDesktop() {
  const livros = usePerfil(s=>s.livros);
  const meta = usePerfil(s=>s.meta);
  const ano = new Date().getFullYear();
  const lidos = concluidasNoAno(livros,ano);
  const faltam = meta ? Math.max(0,meta-lidos.length) : 0;
  return <section className={estilos.metaEditorialDesktop}>
    <h2>Minha jornada</h2>
    <Link href={meta?"/perfil?aba=jornada":"/perfil/editar"} className={estilos.metaEditorialLink}>
      <strong>{lidos.length}{meta? <span>/{meta}</span>:null}</strong>
      <p>{meta?"Livros da meta anual":"Livros lidos no ano"}</p>
      <LombadasDaMeta lidos={lidos} meta={meta} vitrine />
      <p>{meta?(faltam? `Faltam ${faltam} ${faltam===1?"livro":"livros"}`:"Meta alcançada"):"Definir meta de leitura"} <span aria-hidden>↗</span></p>
    </Link>
  </section>;
}

function RevistaInicioDesktop() {
  const hoje = new Date();
  const fim = new Date(hoje.getFullYear(),hoje.getMonth()+1,0).getDate();
  if(hoje.getDate()>5 && hoje.getDate()<fim-1) return null;
  return <Link href="/perfil?aba=jornada" className={estilos.revistaEditorialDesktop}><Icone d="M12 7Q7 3 3 5v14q4-2 9 2 5-4 9-2V5q-4-2-9 2v14"/><span>Seu mês em revista</span><span aria-hidden>↗</span></Link>;
}

export function InicioColecao({ direcao = "atual" }: { direcao?: DirecaoInicio }) {
  const resultadoTeste = useEntrelinhas((s) => !!s.resultado);
  const cartaSalva = usePerfil((s) => s.cartaLiteraria);
  const fezTeste = resultadoTeste || !!cartaSalva;
  const livros = usePerfil((s) => s.livros);
  const [abaInicio, setAbaInicio] = useState<"inicio" | "feed" | "descobrir">("inicio");
  useEffect(() => {
    function lerAba() {
      const aba = new URL(window.location.href).searchParams.get("aba");
      setAbaInicio(aba === "feed" || aba === "descobrir" ? aba : "inicio");
    }
    lerAba();
    window.addEventListener("popstate", lerAba);
    return () => window.removeEventListener("popstate", lerAba);
  }, []);
  function abrirAba(aba: typeof abaInicio) {
    if (aba === abaInicio) return;
    const url = new URL(window.location.href);
    if (aba === "inicio") url.searchParams.delete("aba");
    else url.searchParams.set("aba", aba);
    window.history.pushState(null, "", url);
    setAbaInicio(aba);
  }
  const desktop = useInicioDesktop();
  const [grupo, setGrupo] = useState<"leituras" | "comunidade">("leituras");
  if (direcao === "vivo") {
    return (
      <div className={estilos.experimento} data-visual="vivo">
        <Topo novo />
        <nav className={estilos.abasInicioNovas} aria-label="Seções do Início">
          {(["inicio","feed","descobrir"] as const).map((aba) => <button key={aba} type="button" aria-pressed={abaInicio === aba} onClick={() => abrirAba(aba)}><Icone tamanho={16} d={aba === "inicio" ? "M3 10l9-7 9 7v10h-6v-6H9v6H3z" : aba === "feed" ? ICONES.juntos : ICONES.bussola} /><span>{aba === "inicio" ? "Início" : aba === "feed" ? "Feed" : "Descobrir"}</span></button>)}
        </nav>
        {abaInicio === "inicio" ? <div className={estilos.inicioDiario}>
          <div className={estilos.citacaoInicio}><EntrePalavras proposta /></div>
          <div className={estilos.colunaInicioLeitura}>
          <div className={estilos.vivoHero}>
            <div className={estilos.vivoRotulo}><span>Minha leitura atual</span><Link href="/estantes">Ver estantes ↗</Link></div>
            <LeituraAtual novo />
          </div>
          <ListaDesejos />
          <div className={estilos.clubesDiarios}><ComConta><Clubes novo somenteLeitura /></ComConta></div>
          {desktop ? <div className={estilos.amigosEditorialDesktop}><ComConta><AmigosLendoInicio abrirFeed={()=>abrirAba("feed")} /></ComConta></div> : null}
          </div>
          <div className={estilos.colunaInicioAcompanha}>
          <div className={estilos.metaInicio}>{desktop ? <MetaInicioDesktop /> : <MetaLombadas vitrine />}</div>
          <div className={estilos.calendarioInicio}><CalendarioDeLeitura livros={livros} compacto /></div>
          <nav className={estilos.atalhosDiarios} aria-label="Atalhos de leitura">
            <Link href="/desafios" className={estilos.atalhoDesafios}>
              <span className={estilos.arteAtalho} aria-hidden>
                <svg viewBox="0 0 120 72" fill="none">
                  <g transform="translate(19 9) rotate(-13 28 28)"><circle cx="28" cy="28" r="26" fill="#35466c"/><circle cx="28" cy="28" r="21" stroke="#bfc9e2"/><path d="M16 23Q22 19 28 24Q34 19 40 23V37Q34 33 28 39Q22 33 16 37Z M28 24V39" stroke="#f5f3e9" strokeWidth="1.5"/></g>
                  <g transform="translate(54 4) rotate(12 30 30)"><path d="M30 1L38 7L48 6L52 16L59 23L56 33L58 43L48 48L42 57L31 55L21 59L14 51L4 47L6 36L1 27L8 19L11 9L22 9Z" fill="#52664e"/><circle cx="30" cy="30" r="21" stroke="#d9df8b"/><path d="M30 13L34 25L47 30L34 34L30 47L26 34L13 30L26 25Z" fill="#d9df8b"/></g>
                </svg>
              </span><strong>Desafios</strong><span>Explorar <span aria-hidden>↗</span></span>
            </Link>
            <Link href="/perfil?aba=jornada" className={estilos.atalhoJornada}>
              <span className={estilos.arteAtalho} aria-hidden>
                <svg viewBox="0 0 120 72" fill="none">
                  <rect x="13" y="26" width="15" height="34" rx="1.5" fill="#52664e"/><rect x="31" y="13" width="17" height="47" rx="1.5" fill="#35466c"/><rect x="51" y="22" width="12" height="38" rx="1.5" fill="#8196ce"/><rect x="66" y="7" width="19" height="53" rx="1.5" fill="#75132c"/><rect x="88" y="17" width="15" height="43" rx="1.5" stroke="#35466c" strokeDasharray="2 2"/>
                  <path d="M16 32H25M34 19H45M54 28H60M70 14H81" stroke="#fff" strokeOpacity=".7"/><rect x="8" y="43" width="104" height="23" rx="5" fill="#f6f5ee" fillOpacity=".9" stroke="#fff"/><path d="M20 55H39L48 50L57 55L69 47L79 50L97 47" stroke="#35466c" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span><strong>Jornada</strong><span>Meu progresso <span aria-hidden>↗</span></span>
            </Link>
            {!fezTeste ? <Link href="/nas-entrelinhas" className={estilos.atalhoTeste}>
              <span className={estilos.arteAtalho} aria-hidden><span className={estilos.cartasAtalho}><VersoCarta largura={39}/><VersoCarta largura={42}/></span></span>
              <strong>Nas entrelinhas</strong><span>Fazer teste <span aria-hidden>↗</span></span>
            </Link> : null}
          </nav>
          {desktop ? <RevistaInicioDesktop /> : null}
          </div>
        </div> : abaInicio === "feed" ? <div className={estilos.painelFeed}><ComConta><FeedInicial /></ComConta></div> : <Suspense fallback={<p role="status">Carregando recomendações</p>}><ConteudoDescobrir integrado /></Suspense>}
      </div>
    );
  }
  if (direcao !== "atual") {
    const comNavegacaoContextual = direcao === "premium" || direcao === "mescla";
    const mostrarLeituras = !comNavegacaoContextual || grupo === "leituras";
    const mostrarComunidade = !comNavegacaoContextual || grupo === "comunidade";
    const meta = <div className={estilos.meta} hidden={!mostrarLeituras}><MetaLombadas editorial /></div>;
    return (
      <div className={estilos.experimento} data-visual={direcao}>
        <Topo novo />
        <div className={estilos.grade}>
          <section aria-labelledby="continuar-leitura" className={estilos.leitura}>
            <h2 id="continuar-leitura">Continuar leitura</h2>
            <LeituraAtual novo />
          </section>
          {comNavegacaoContextual ? (
            <div className={estilos.contexto} role="group" aria-label="Seções do Início">
              <button type="button" aria-pressed={grupo === "leituras"} onClick={() => setGrupo("leituras")}>Minha leitura</button>
              <button type="button" aria-pressed={grupo === "comunidade"} onClick={() => setGrupo("comunidade")}>Comunidade</button>
            </div>
          ) : null}
          {direcao === "cromatico" ? meta : null}
          <div className={estilos.amigos} hidden={!mostrarComunidade}><ComConta><Amigos /></ComConta></div>
          <div className={estilos.clubes} hidden={!mostrarComunidade}><ComConta><Clubes novo /></ComConta></div>
          {direcao !== "cromatico" ? meta : null}
          <div className={estilos.desafios} hidden={!mostrarLeituras}><ComConta><DesafiosSelos novo /></ComConta></div>
          <div className={estilos.revista} hidden={!mostrarLeituras}><JournalTemporario /></div>
          {!fezTeste ? <div className={estilos.especial} hidden={!mostrarLeituras}><Entrelinhas /></div> : null}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-1 flex-col bg-creme pb-10 lg:px-10 lg:py-8">
      <div className="mx-auto w-full max-w-[1180px] px-5 pt-3 lg:px-0 lg:pt-0">
        <Topo />

        {/*
          Cada bloco aparece uma vez só. No celular, as duas colunas do computador
          viram "contents" e os blocos seguem a ordem de prioridade (order-*).
        */}
        <div className="mt-5 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-x-2 gap-y-5 lg:mt-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-x-6 xl:gap-x-8">
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
            <div className="order-1 col-span-2 lg:order-none">
              <LeituraAtual />
            </div>
            <div className={`order-3 lg:order-none ${fezTeste ? "col-span-2" : ""}`}>
              <ComConta>
                <DesafiosSelos />
              </ComConta>
            </div>
            <div className="order-7 col-span-2 lg:order-none">
              <ComConta>
                <Amigos />
              </ComConta>
            </div>
          </div>
          <aside className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
            <div className="order-2 col-span-2 lg:order-none">
              <MetaLombadas editorial />
            </div>
            <div className="order-5 col-span-2 lg:order-none">
              <ComConta>
                <Clubes />
              </ComConta>
            </div>
            {!fezTeste ? (
              <div className="order-4 lg:order-none">
                <Entrelinhas />
              </div>
            ) : null}
            <div className="order-8 col-span-2 empty:hidden lg:order-none">
              <JournalTemporario />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

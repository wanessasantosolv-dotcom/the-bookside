"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { AlternarAparencia } from "@/components/Aparencia";
import { CapaAuto } from "@/components/CapaAuto";
import { CapaLivro } from "@/components/CapaLivro";
import { Selo } from "@/components/desafios/Selo";
import { ArteCarta, VersoCarta } from "@/components/entrelinhas/Carta";
import { SeloNovidades } from "@/components/social/AvisoNovidades";
import { ComConta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { lembrarLivros } from "@/lib/catalogo";
import { andamento } from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import { diasRestantes, meusDesafios, modelos, unidade } from "@/lib/desafios";
import { CATALOGO } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { minhasLeiturasJuntas } from "@/lib/lerjunto";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { feedDeAmigas, nomeDe, pessoasPorId, quandoFoi, useConsulta, useMeuId, verbo } from "@/lib/social";
import { EntrePalavras, progressoDe } from "./Edicao";
import { JournalTemporario, clubesComEncontro, dataDoEncontro, registrarProgresso, saudacao } from "./Secoes";

/*
 * Início em blocos: cada tipo de informação tem uma cor fixa e um lugar fixo.
 * azul = leitura atual · bordô = meta (lombadas) · manteiga = desafios (selos)
 * rosa = nas entrelinhas · superfícies neutras = clubes, amigos e listas.
 * Os blocos de marca usam as cores da identidade nos dois modos (como capas);
 * superfícies neutras e atalhos seguem os tokens do tema claro/escuro.
 */

// cores da identidade usadas como objetos (iguais no modo claro e no escuro)
const MARCA = { bordo: "#692536", creme: "#F6F0E5", rosa: "#ECAABB", azul: "#8297D1", azulTinta: "#1F2340", azulSuave: "#C9D3EC", manteiga: "#F1DFA0", citrico: "#D5DD76", oliva: "#59634F", ameixa: "#38252C" };
const LOMBADAS = [MARCA.rosa, MARCA.citrico, MARCA.azul, MARCA.manteiga, MARCA.creme];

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
  pessoas: "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 3.8-6 7-6s6 2 7 6M19 8v6M16 11h6",
  bussola: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z",
  trofeu: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4",
  juntos: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM3 21v-1a6 6 0 0 1 12 0v1M16 3.1a4 4 0 0 1 0 7.8M21 21v-1a6 6 0 0 0-4-5.6",
  caderno: "M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM9 3v18M12 8h4M12 12h4",
  mais: "M12 5v14M5 12h14",
  seta: "M5 12h14M13 6l6 6-6 6",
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

function Topo() {
  const nome = usePerfil((s) => s.nome);
  const foto = usePerfil((s) => s.foto);
  const usuario = usePerfil((s) => s.usuario);
  const primeiro = nome?.trim().split(/\s+/)[0];
  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "short" }).replace(".", "");
  const botao = "relative grid size-11 place-items-center rounded-full text-ameixa hover:bg-papel";
  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-6">
      <div className="flex items-center justify-between gap-3 lg:flex-1">
        <div className="min-w-0">
          <p className="text-[13px] text-cinza first-letter:uppercase">{data}</p>
          <h1 className="truncate font-revista text-[24px] leading-tight text-ameixa lg:text-[28px]">
            {saudacao().replace(/^./, (c) => c.toUpperCase())}
            {primeiro ? `, ${primeiro}` : ""}
          </h1>
        </div>
        <nav aria-label="Conta e novidades" className="-mr-2 flex flex-none items-center lg:hidden">
          <Link href="/novidades" aria-label="Novidades" data-tour="novidades" className={botao}>
            <SeloNovidades className="top-2 right-2" />
            <Icone d={ICONES.sino} />
          </Link>
          <Link href="/perfil" aria-label="Seu perfil" className="grid size-11 place-items-center">
            <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={34} className="border border-linha" />
          </Link>
        </nav>
      </div>
      <div className="flex items-center gap-2">
        <Link href="/buscar" data-tour="buscar" className="flex h-12 flex-1 items-center gap-2.5 rounded-[14px] bg-creme-quente px-4 text-[14px] text-cinza shadow-[0_0_0_1px_var(--color-linha)] hover:text-ameixa lg:w-[340px] lg:flex-none">
          <Icone d={ICONES.busca} />
          Buscar livro, autor ou ISBN
        </Link>
        <nav aria-label="Atalhos da conta" className="hidden items-center lg:flex">
          <Link href="/pessoas" aria-label="Encontrar pessoas" data-tour="pessoas" className={botao}>
            <Icone d={ICONES.pessoas} />
          </Link>
          <Link href="/novidades" aria-label="Novidades" data-tour="novidades" className={botao}>
            <SeloNovidades className="top-2 right-2" />
            <Icone d={ICONES.sino} />
          </Link>
          <AlternarAparencia />
          <Link href="/perfil" aria-label="Seu perfil" className="ml-1 grid size-11 place-items-center">
            <Avatar pessoa={{ id: "eu", usuario, nome, foto }} tamanho={36} className="border border-linha" />
          </Link>
        </nav>
      </div>
    </header>
  );
}

// ───────── leitura atual (bloco azul, capa como objeto) ─────────

function Progresso({ l }: { l: LivroSalvo }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const [aberto, setAberto] = useState(false);
  const [pagina, setPagina] = useState(l.paginaAtual ?? 0);
  const [total, setTotal] = useState(l.paginas ?? 0);
  const [aviso, setAviso] = useState("");
  const salvar = (terminou: boolean) => {
    registrarProgresso(editarLivro, l, pagina, total, terminou);
    setAberto(false);
    setAviso(terminou ? "" : "Progresso salvo");
    setTimeout(() => setAviso(""), 2200);
  };
  const escuro = "inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold";
  if (!aberto)
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setAberto(true)} className={escuro} style={{ background: MARCA.ameixa, color: MARCA.creme }}>
          <Icone d={ICONES.mais} tamanho={14} />
          <span className="sm:hidden">Progresso</span>
          <span className="hidden sm:inline">Atualizar progresso</span>
        </button>
        <button type="button" onClick={() => salvar(true)} className={escuro} style={{ background: MARCA.azulSuave, color: MARCA.azulTinta }}>
          Terminei
        </button>
        {aviso ? (
          <span role="status" className="text-[12px] font-semibold" style={{ color: MARCA.azulTinta }}>
            {aviso}
          </span>
        ) : null}
      </div>
    );
  return (
    <div className="rounded-[12px] p-3" style={{ background: MARCA.creme, color: MARCA.ameixa }}>
      <label className="flex flex-wrap items-center gap-2 text-[13px]">
        Página
        <input
          type="number"
          inputMode="numeric"
          min={0}
          max={total || undefined}
          value={pagina || ""}
          onChange={(e) => setPagina(Math.max(0, Math.min(total || 99999, Number(e.target.value) || 0)))}
          className="h-10 w-20 rounded-[8px] border border-[#cdbab3] bg-white px-2 text-[15px] outline-none focus:border-[#692536]"
          autoFocus
        />
        de
        {l.paginas ? (
          <b className="font-semibold">{l.paginas}</b>
        ) : (
          <input type="number" inputMode="numeric" min={1} placeholder="total" value={total || ""} onChange={(e) => setTotal(Math.max(0, Number(e.target.value) || 0))} className="h-10 w-20 rounded-[8px] border border-[#cdbab3] bg-white px-2 text-[15px] outline-none focus:border-[#692536]" />
        )}
      </label>
      {total ? <input type="range" min={0} max={total} value={pagina} onChange={(e) => setPagina(Number(e.target.value))} aria-label="Página atual" className="mt-2 w-full accent-[#692536]" /> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => salvar(false)} className="h-10 rounded-full px-4 text-[13px] font-semibold" style={{ background: MARCA.bordo, color: MARCA.creme }}>
          Salvar
        </button>
        <button type="button" onClick={() => setAberto(false)} className="h-10 px-3 text-[13px]">
          Cancelar
        </button>
      </div>
    </div>
  );
}

function LeituraAtual() {
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const juntas = useConsulta(() => minhasLeiturasJuntas().catch(() => []), []);
  const lendo = useMemo(
    () => livros.filter((l) => l.status === "lendo").sort((a, b) => (b.iniciadoEm ?? b.adicionadoEm ?? "").localeCompare(a.iniciadoEm ?? a.adicionadoEm ?? "")),
    [livros],
  );
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const l = lendo.find((x) => x.id === escolhido) ?? lendo[0];
  const outros = lendo.filter((x) => x.id !== l?.id);

  const junto = useMemo(() => {
    if (!l) return null;
    for (const j of juntas.dados ?? []) {
      if (j.encerrada_em || j.livro.id !== l.id || j.pessoas.find((p) => p.usuario_id === eu)?.estado === "convidada") continue;
      const outras = j.pessoas.filter((p) => p.usuario_id !== eu && p.estado !== "convidada");
      if (outras.length) return { id: j.id, nomes: outras.map((p) => nomeDe(p.pessoa)).join(", ") };
    }
    return null;
  }, [juntas.dados, l, eu]);

  if (!l)
    return (
      <section aria-label="Lendo agora" data-tour="lendo" className="rounded-[20px_56px_20px_20px] p-5" style={{ background: MARCA.azul, color: MARCA.azulTinta }}>
        <p className="text-[13px]">Lendo agora</p>
        <p className="mt-1 font-revista text-[20px] leading-tight">Nenhuma leitura em andamento</p>
        <Link href="/buscar" className="mt-4 inline-flex h-10 items-center rounded-full px-4 text-[13px] font-semibold" style={{ background: MARCA.ameixa, color: MARCA.creme }}>
          Escolher um livro
        </Link>
      </section>
    );

  const p = pct(l);
  const faltam = l.paginas && l.paginaAtual ? Math.max(0, l.paginas - l.paginaAtual) : null;
  return (
    <section aria-label="Lendo agora" data-tour="lendo">
      <div className="flex gap-4 rounded-[20px_56px_20px_20px] p-4 sm:gap-5 sm:p-5" style={{ background: MARCA.azul, color: MARCA.azulTinta }}>
        {/* a capa como objeto: lombada, sombra curta e marcador de página */}
        <Link href={`/livro/${l.id}`} aria-label={`Abrir ${l.titulo}`} className="relative w-[84px] flex-none self-start sm:w-[104px]">
          <span className="block overflow-hidden rounded-[2px_6px_6px_2px] shadow-[6px_8px_0_-2px_rgba(31,35,64,.22)]">
            <CapaLivro titulo={l.titulo} capa={l.capa} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" />
          </span>
          <span aria-hidden className="absolute -top-1 right-3 h-9 w-[11px]" style={{ background: MARCA.manteiga, clipPath: "polygon(0 0,100% 0,100% 100%,50% 80%,0 100%)" }} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-[13px]">Lendo agora{p !== null ? ` · ${p}%` : ""}</p>
          <Link href={`/livro/${l.id}`} className="mt-0.5 line-clamp-2 font-revista text-[20px] leading-[1.15] hover:underline sm:text-[22px]">
            {l.titulo}
          </Link>
          <p className="truncate text-[13px] opacity-80">{l.autor}</p>
          {junto ? (
            <Link href={`/co-read/${junto.id}`} className="mt-1 truncate text-[12px] font-semibold underline-offset-2 hover:underline">
              Co-read com {junto.nomes}
            </Link>
          ) : null}
          <div className="mt-auto pt-3">
            {p !== null ? (
              <>
                <p className="flex justify-between text-[12px] tabular-nums">
                  <span>
                    Página {l.paginaAtual} de {l.paginas}
                  </span>
                  {faltam ? <span>Faltam {faltam}</span> : null}
                </p>
                <span className="mt-1.5 mb-3 block h-[6px] rounded-full" style={{ background: MARCA.azulSuave }} role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da leitura">
                  <span className="block h-full rounded-full" style={{ width: `${Math.max(3, p)}%`, background: MARCA.ameixa }} />
                </span>
              </>
            ) : (
              <p className="mb-3 text-[12px]">Sem progresso registrado</p>
            )}
            <Progresso key={l.id} l={l} />
          </div>
        </div>
      </div>
      {outros.length ? (
        <div className="mt-2 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <span className="flex-none text-[13px] text-cinza">Também lendo</span>
          {outros.slice(0, 4).map((o) => (
            <button key={o.id} type="button" onClick={() => setEscolhido(o.id)} className="flex h-10 flex-none items-center gap-2 rounded-full bg-creme-quente pr-3 pl-1 text-[13px] text-ameixa shadow-[0_0_0_1px_var(--color-linha)] hover:text-bordo">
              <span className="w-[22px]">
                <CapaLivro titulo={o.titulo} capa={o.capa} cor={corDoLivro(o.id)} className="w-full [&>span:last-child]:hidden" />
              </span>
              <span className="max-w-[140px] truncate">{o.titulo}</span>
            </button>
          ))}
          {outros.length > 4 ? (
            <Link href="/estantes/lendo" className="flex h-10 flex-none items-center px-2 text-[13px] text-cinza hover:text-bordo">
              Ver todos
            </Link>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

// ───────── atalhos (só no celular: no computador a lateral já navega) ─────────

function Atalhos() {
  const itens = [
    { href: "/descobrir", rotulo: "Descobrir", icone: ICONES.bussola, cls: "bg-descoberta-suave text-descoberta-tinta" },
    { href: "/desafios", rotulo: "Desafios", icone: ICONES.trofeu, cls: "bg-citacao-suave text-citacao-tinta", tour: "desafios" },
    { href: "/co-read", rotulo: "Co-read", icone: ICONES.juntos, cls: "bg-diario-suave text-diario-tinta" },
    { href: "/caderno", rotulo: "Caderno", icone: ICONES.caderno, cls: "bg-meta-suave text-meta-tinta" },
  ];
  return (
    <nav aria-label="Atalhos" className="grid grid-cols-4 gap-2 lg:hidden">
      {itens.map((a) => (
        <Link key={a.href} href={a.href} data-tour={a.tour} className="group flex flex-col items-center gap-1.5 text-[12px] text-tinta-suave">
          <span className={`grid h-[52px] w-full place-items-center rounded-[14px] transition-transform group-active:scale-95 ${a.cls}`}>
            <Icone d={a.icone} tamanho={22} />
          </span>
          {a.rotulo}
        </Link>
      ))}
    </nav>
  );
}

// ───────── meta anual (bordô, uma lombada por livro lido) ─────────

function MetaLombadas() {
  const livros = usePerfil((s) => s.livros);
  const meta = usePerfil((s) => s.meta);
  const ano = new Date().getFullYear();
  const lidos = useMemo(() => concluidasNoAno(livros, ano).sort((a, b) => (a.lidoEm ?? "").localeCompare(b.lidoEm ?? "")), [livros, ano]);
  const n = lidos.length;
  // cabe até ~36 lombadas; acima disso cada lombada representa mais de um livro
  const alvo = Math.max(meta ?? 0, n);
  const vagas = Math.min(36, meta ? Math.max(alvo, 1) : Math.max(n, 12));
  const cheias = !meta ? Math.min(n, vagas) : alvo ? Math.round((n / alvo) * vagas) : 0;
  const altura = (l?: LivroSalvo) => (l?.paginas ? Math.round(26 + Math.min(1, l.paginas / 600) * 16) : 34);
  const faltam = meta ? Math.max(0, meta - n) : 0;

  return (
    <Link
      href={meta ? "/perfil?aba=jornada" : "/perfil/editar"}
      className="block rounded-[18px] p-4 transition-transform hover:-translate-y-px"
      style={{ background: MARCA.bordo, color: MARCA.creme }}
      aria-label={meta ? `Meta de ${ano}: ${n} de ${meta} livros. Abrir jornada` : `Definir meta de leitura de ${ano}`}
    >
      <p className="flex items-baseline justify-between gap-3 text-[13px]">
        <span>Meta de {ano}</span>
        <span style={{ color: MARCA.rosa }}>{meta ? (faltam ? `${n} de ${meta} · faltam ${faltam}` : `${n} de ${meta} · meta alcançada`) : "Definir meta"}</span>
      </p>
      <p className="mt-1 font-revista text-[30px] leading-none tabular-nums">
        {n}
        {meta ? <span className="text-[16px]" style={{ color: MARCA.rosa }}> / {meta}</span> : null}
      </p>
      <span aria-hidden className="mt-3 flex h-[44px] items-end gap-[3px] overflow-hidden">
        {Array.from({ length: vagas }, (_, i) => {
          const livro = n <= vagas ? lidos[i] : lidos[Math.floor((i / vagas) * n)];
          if (i < cheias)
            return <span key={i} className="flex-1 rounded-[2px]" style={{ maxWidth: 10, minWidth: 4, height: altura(livro), background: LOMBADAS[(livro ? livro.id.length + i : i) % LOMBADAS.length] }} />;
          return <span key={i} className="flex-1 rounded-[2px] border border-dashed" style={{ maxWidth: 10, minWidth: 4, height: 34, borderColor: MARCA.rosa }} />;
        })}
      </span>
    </Link>
  );
}

// ───────── desafios (manteiga, selos oficiais) ─────────

function DesafiosSelos() {
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(() => meusDesafios().catch(() => null), [eu]);
  const dados = consulta.dados;
  const hoje = new Date().toISOString().slice(0, 10);
  const ativos = (dados?.desafios ?? []).filter(
    (d) => dados?.participo.has(d.id) && d.fim >= hoje && !dados.participantes.find((p) => p.desafio_id === d.id && p.usuario_id === eu)?.concluido_em,
  );
  const fundo = { background: MARCA.manteiga, color: MARCA.ameixa };
  if (consulta.carregando && !dados) return <div aria-busy className="h-[132px] animate-pulse rounded-[18px]" style={{ background: MARCA.manteiga, opacity: 0.5 }} />;

  if (!ativos.length)
    return (
      <Link href="/desafios" className="flex h-full flex-col rounded-[18px] p-4" style={fundo}>
        <span className="text-[13px] text-[#73601a]">Desafios</span>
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
    <Link href={ativos.length > 1 ? "/perfil?aba=jornada#desafios" : `/desafios/${d.id}`} className="grid h-full grid-rows-[auto_auto_1fr] rounded-[18px] p-4 lg:grid-cols-[auto_1fr] lg:grid-rows-[auto_1fr] lg:gap-x-5" style={fundo}>
      <span className="flex items-baseline justify-between gap-2 text-[13px] text-[#73601a] lg:col-start-2">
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
        <span className="block text-[12px] text-[#73601a] tabular-nums">
          {prog.toLocaleString("pt-BR")} de {d.meta.toLocaleString("pt-BR")} {unidade[d.tipo][d.meta === 1 ? 0 : 1]}
        </span>
      </span>
    </Link>
  );
}

// ───────── nas entrelinhas (rosa em arco enquanto não fez; depois, pequeno) ─────────

function Entrelinhas() {
  const resultado = useEntrelinhas((s) => s.resultado);
  const execucao = useEntrelinhas((s) => s.execucao);
  if (resultado)
    return (
      <Link href="/nas-entrelinhas?ver=carta" className="flex h-full items-center gap-3 rounded-[18px] p-3" style={{ background: MARCA.rosa, color: MARCA.bordo }}>
        <ArteCarta carta={resultado.carta} largura={40} />
        <span className="min-w-0">
          <span className="block text-[12px]">Sua carta</span>
          <span className="block font-revista text-[16px] leading-tight">{CATALOGO[resultado.carta].nome}</span>
        </span>
      </Link>
    );
  return (
    <Link href="/nas-entrelinhas" className="flex h-full flex-col items-center rounded-[50%_50%_18px_18px/34%_34%_18px_18px] px-3 pt-4 pb-3 text-center lg:flex-row lg:gap-4 lg:rounded-[64px_18px_18px_64px] lg:py-3 lg:pr-4 lg:pl-5 lg:text-left" style={{ background: MARCA.rosa, color: MARCA.bordo }}>
      <VersoCarta largura={36} className="flex-none rotate-[-5deg]" />
      <span className="min-w-0">
        <span className="mt-2 block text-[13px] font-semibold lg:mt-0 lg:text-[14px]">Nas entrelinhas</span>
        <span className="block text-[12px]">{execucao ? "Continuar teste" : "Descobrir minha carta"}</span>
      </span>
    </Link>
  );
}

// ───────── clubes ─────────

function Clubes() {
  const consulta = useConsulta(clubesComEncontro, []);
  const clubes = consulta.dados ?? [];
  if (consulta.carregando && !consulta.dados) return null;
  if (consulta.erro || !clubes.length)
    return (
      <Link href="/clubes" className="flex min-h-12 items-center justify-between gap-3 rounded-[16px] bg-creme-quente px-4 text-[13px] shadow-[0_0_0_1px_var(--color-linha)]">
        <span className="text-tinta-suave">Clubes de leitura</span>
        <span className="font-semibold text-bordo">Criar ou entrar</span>
      </Link>
    );
  const info = (c: (typeof clubes)[number]) => {
    const prazo = c.lendo ? andamento(c.lendo) : null;
    if (c.proximo) return `Encontro ${dataDoEncontro(c.proximo.quando)}`;
    if (c.sugestoes) return `Votação aberta · ${c.sugestoes} sugestões`;
    if (prazo) return prazo.faltam ? `Prazo em ${prazo.faltam} dias` : "Prazo hoje";
    return c.lendo ? c.lendo.livro.titulo : "Sem leitura da vez";
  };
  const item = (c: (typeof clubes)[number]) => (
    <Link href={`/clubes/${c.id}`} className="group flex h-full gap-3 rounded-[16px] bg-creme-quente p-3 shadow-[0_0_0_1px_var(--color-linha)]">
      <span className="w-[34px] flex-none">
        {c.lendo ? (
          <CapaAuto livro={c.lendo.livro} className="w-full [&>span:last-child]:hidden" />
        ) : (
          <span className="flex aspect-[2/3] items-center justify-center rounded-[2px] bg-diario-suave font-revista text-[16px] text-diario-tinta">{c.nome.charAt(0)}</span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-semibold text-ameixa group-hover:text-bordo">{c.nome}</span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] text-cinza">{info(c)}</span>
      </span>
    </Link>
  );
  return (
    <section aria-labelledby="t-clubes">
      <TituloSecao acao={{ href: "/clubes", rotulo: clubes.length > 2 ? `Todos (${clubes.length})` : "Clubes" }}>
        <span id="t-clubes">Seus clubes</span>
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

function Amigos() {
  const eu = useMeuId();
  const feed = useConsulta(async () => {
    const atividades = (await feedDeAmigas()).slice(0, 5);
    const pessoas = await pessoasPorId(atividades.map((a) => a.autor));
    lembrarLivros(atividades.map((a) => a.livro));
    return { atividades, pessoas };
  }, []);
  const lista = feed.dados?.atividades ?? [];
  return (
    <section aria-labelledby="t-amigos">
      <TituloSecao acao={{ href: "/atividade", rotulo: "Ver atividades" }}>
        <span id="t-amigos">Amigos</span>
      </TituloSecao>
      <div className="rounded-[16px] bg-creme-quente px-4 shadow-[0_0_0_1px_var(--color-linha)]">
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
          <ul className="divide-y divide-linha">
            {lista.map((a, i) => {
              const pessoa = feed.dados!.pessoas.get(a.autor) ?? null;
              const encontro = a.livro.id.startsWith("encontro-");
              const href = a.tipo === "clube" && a.clube ? `/clubes/${a.clube.id}` : `/livro/${a.livro.id}`;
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

// ───────── caderno (só no computador; no celular está nos atalhos) ─────────

function CadernoCartao() {
  return (
    <Link href="/caderno" className="group flex items-center gap-3 overflow-hidden rounded-[18px] bg-meta-suave p-3 pr-4 text-meta-tinta">
      <Image src="/nas-entrelinhas/perguntas/objeto-caderno.png" alt="" width={56} height={57} className="flex-none transition-transform group-hover:-rotate-3" />
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold">Caderno de leitura</span>
        <span className="block text-[12px]">Registro, resenhas e favoritos do ano</span>
      </span>
      <Icone d={ICONES.seta} tamanho={16} />
    </Link>
  );
}

// ───────── composição ─────────

export function InicioColecao() {
  return (
    <div className="flex flex-1 flex-col bg-creme pb-10 lg:px-10 lg:py-8">
      <div className="mx-auto w-full max-w-[1180px] px-5 pt-3 lg:px-0 lg:pt-0">
        <Topo />

        {/*
          Cada bloco aparece uma vez só. No celular, as duas colunas do computador
          viram "contents" e os blocos seguem a ordem de prioridade (order-*).
        */}
        <div className="mt-4 grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] gap-x-2 gap-y-5 lg:mt-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start lg:gap-x-6 xl:gap-x-8">
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-6">
            <div className="order-1 col-span-2 lg:order-none">
              <LeituraAtual />
            </div>
            <div className="order-4 lg:order-none">
              <ComConta>
                <DesafiosSelos />
              </ComConta>
            </div>
            <div className="order-8 col-span-2 lg:order-none">
              <ComConta>
                <Amigos />
              </ComConta>
            </div>
          </div>
          <aside className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
            <div className="order-3 col-span-2 lg:order-none">
              <MetaLombadas />
            </div>
            <div className="order-6 col-span-2 lg:order-none">
              <ComConta>
                <Clubes />
              </ComConta>
            </div>
            <div className="order-5 lg:order-none">
              <Entrelinhas />
            </div>
            <div className="hidden lg:block">
              <CadernoCartao />
            </div>
            <div className="order-7 col-span-2 empty:hidden lg:order-none">
              <JournalTemporario />
            </div>
            <div className="order-9 col-span-2 lg:order-none">
              <EntrePalavras />
            </div>
          </aside>
          <div className="order-2 col-span-2 lg:hidden">
            <Atalhos />
          </div>
        </div>
      </div>
    </div>
  );
}

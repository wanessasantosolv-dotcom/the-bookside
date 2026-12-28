"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { usePerfil } from "@/lib/perfil-store";
import { zerarNovidades } from "@/components/social/AvisoNovidades";
import { nomeDe, novidades, quandoFoi, useConsulta, type Novidade } from "@/lib/social";
import { categoriaDaNovidade, grupoDaNovidade, tipoDaNovidade, type CategoriaNovidade, type TipoNovidade } from "@/lib/filtros-novidades";
import { GatoParado } from "@/components/ui/Vazio";
import { Topo } from "@/components/ui/Topo";

const filtros: { id: CategoriaNovidade; nome: string }[] = [
  { id: "todas", nome: "todas" },
  { id: "interacoes", nome: "interações" },
  { id: "juntos", nome: "juntos" },
  { id: "pessoas", nome: "pessoas" },
];

const rotulos: Record<TipoNovidade, string> = { convite: "convite", curtida: "reação", comentario: "comentário", resposta: "resposta", mencao: "menção", seguidor: "novo seguidor", encontro: "encontro", spoiler: "aviso" };

function Icone({ tipo, className = "size-4" }: { tipo: TipoNovidade | "sino" | "atualizar" | "seta"; className?: string }) {
  const caminhos = {
    convite: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    curtida: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>,
    comentario: <path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-3.4-.7L4 21l1.3-4.6a8.5 8.5 0 1 1 15.2-4.9Z"/>,
    resposta: <path d="m9 10-5-5 5-5M4 5h9a7 7 0 0 1 7 7v6" transform="translate(0 2)"/>,
    mencao: <><circle cx="11.5" cy="12" r="4"/><path d="M15.5 8v6a2.5 2.5 0 0 0 5 0v-2a8.5 8.5 0 1 0-3.5 6.9"/></>,
    seguidor: <><circle cx="9" cy="7" r="3"/><path d="M2 20v-2a7 7 0 0 1 14 0v2M19 7v6M16 10h6"/></>,
    encontro: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 15h2M14 15h2"/></>,
    spoiler: <><rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></>,
    sino: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M10 21h4"/></>,
    atualizar: <path d="M20 11a8 8 0 1 0-2 6M20 4v7h-7"/>,
    seta: <path d="m9 5 7 7-7 7"/>,
  };
  return <svg aria-hidden className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{caminhos[tipo]}</svg>;
}

function Esqueleto() {
  return <div role="status" className="mt-5 space-y-3"><span className="sr-only">carregando novidades</span>{[1,2,3,4].map(i => <div key={i} aria-hidden className="flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-4 motion-safe:animate-pulse"><span className="size-12 flex-none rounded-full bg-linha"/><div className="flex-1 space-y-2"><div className="h-3 w-4/5 rounded-full bg-linha"/><div className="h-2.5 w-1/3 rounded-full bg-linha"/></div></div>)}</div>;
}

function Convite({ n }: { n: Novidade }) {
  return <li>
    <Link href={n.href || "/juntos"} className="flex items-center gap-3 rounded-2xl bg-manteiga p-4 text-[#3b0716] transition-colors hover:bg-manteiga/80">
      <span className="relative flex-none"><Avatar pessoa={n.pessoa} tamanho={46}/><span className="absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full bg-bordo text-creme"><Icone tipo="convite" className="size-3.5"/></span></span>
      <span className="min-w-0 flex-1"><span className="block text-[15px] leading-snug"><b>{nomeDe(n.pessoa)}</b> {n.texto}</span><span className="mt-1 block text-[12px] font-semibold">ver convite</span></span>
      <Icone tipo="seta" className="size-4 flex-none"/>
    </Link>
  </li>;
}

function Item({ n, nova }: { n: Novidade; nova: boolean }) {
  const tipo = tipoDaNovidade(n);
  const iconeCor = tipo === "curtida" ? "bg-rosa-fundo text-bordo" : tipo === "encontro" ? "bg-manteiga text-[#3b0716]" : "bg-linha text-bordo";
  const conteudo = <>
    <span className="relative mt-1 flex-none"><Avatar pessoa={n.pessoa} tamanho={46}/><span className={`absolute -bottom-1 -right-1 grid size-6 place-items-center rounded-full ring-2 ring-creme-quente ${iconeCor}`}><Icone tipo={tipo} className="size-3.5"/></span></span>
    <span className="min-w-0 flex-1">
      <span className="block break-words text-[15px] leading-snug text-tinta sm:text-[15px]"><b className="font-semibold">{nomeDe(n.pessoa)}</b> {n.texto}</span>
      {n.citacao ? <span className="mt-2 block line-clamp-2 border-l-2 border-linha pl-2 text-[13px] leading-relaxed text-cinza">{n.citacao}</span> : null}
      <span className="mt-2 flex flex-wrap items-center gap-x-2 text-[12px] text-cinza"><span>{quandoFoi(n.quando)}</span><span aria-hidden>·</span><span>{rotulos[tipo]}{categoriaDaNovidade(n) === "juntos" && tipo !== "convite" && tipo !== "encontro" ? " em juntos" : ""}</span></span>
    </span>
    <span className="flex flex-none flex-col items-end gap-2 pt-1">{nova ? <span className="size-2 rounded-full bg-bordo" aria-label="nova"/> : null}{n.href ? <Icone tipo="seta" className="size-4 text-cinza"/> : null}</span>
  </>;
  const classe = `flex min-w-0 items-start gap-3 px-4 py-4 sm:px-5 ${nova ? "bg-rosa-fundo/40" : ""}`;
  return <li className="border-b border-linha last:border-b-0">
    {n.href ? <Link href={n.href} className={classe + " transition-colors hover:bg-rosa-fundo/60"}>{conteudo}</Link> : <div className={classe}>{conteudo}</div>}
  </li>;
}

/** alguém avisou de spoiler na minha resenha: marca aqui mesmo, sem abrir a ficha */
function AvisoDeSpoiler({ n, nova }: { n: Novidade; nova: boolean }) {
  const livro = usePerfil((s) => s.livros.find((l) => l.id === n.spoilerEm));
  const editarLivro = usePerfil((s) => s.editarLivro);
  if (!livro) return null;
  return <li className={`flex min-w-0 items-start gap-3 border-b border-linha px-4 py-4 last:border-b-0 sm:px-5 ${nova ? "bg-rosa-fundo/40" : ""}`}>
    <span className="mt-1 grid size-[46px] flex-none place-items-center rounded-full bg-rosa-fundo text-bordo"><Icone tipo="spoiler" className="size-5"/></span>
    <div className="min-w-0 flex-1">
      <Link href={n.href} className="block text-[15px] leading-snug break-words text-tinta">{n.texto}</Link>
      <p className="mt-1 text-[13px] text-cinza">{quandoFoi(n.quando)} · ela já aparece coberta para quem não leu</p>
      <div role="status">{livro.resenhaSpoiler ? <p className="mt-3 text-[13px] font-semibold text-bordo">marcada como spoiler ✓</p> : null}</div>
      {livro.resenhaSpoiler ? null : <button type="button" onClick={() => editarLivro(livro, { resenhaSpoiler: true })} className="mt-3 min-h-11 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">marcar como spoiler</button>}
    </div>
    {nova ? <span className="mt-2 size-2 flex-none rounded-full bg-bordo" aria-label="nova"/> : null}
  </li>;
}

function Lista() {
  const vistasEm = usePerfil(s => s.novidadesVistasEm);
  const atualizar = usePerfil(s => s.atualizar);
  // conserva o destaque das novas durante toda esta visita, mesmo depois de marcar vistas.
  const desde = useRef(vistasEm);
  const [filtro, setFiltro] = useState<CategoriaNovidade>("todas");
  const [limite, setLimite] = useState(30);
  const lista = useConsulta(async () => {
    // Marca apenas até o início da busca, para não perder avisos que chegam durante a consulta.
    const consultadoEm = new Date().toISOString();
    return { itens: await novidades(), consultadoEm };
  }, []);
  const marcou = useRef<unknown>(null);

  useEffect(() => {
    if (!lista.dados || lista.carregando || lista.erro || marcou.current === lista.dados) return;
    marcou.current = lista.dados;
    const anterior = usePerfil.getState().novidadesVistasEm;
    if (!anterior || lista.dados.consultadoEm > anterior) {
      atualizar({ novidadesVistasEm: lista.dados.consultadoEm });
      zerarNovidades();
    }
  }, [lista.dados, lista.carregando, lista.erro, atualizar]);

  if (lista.carregando && !lista.dados) return <Esqueleto/>;
  if (lista.erro && !lista.dados) return <ErroOuFalta erro={lista.erro} onTentar={lista.recarregar}/>;
  const itens = lista.dados?.itens ?? [];
  const ehNova = (n: Novidade) => !desde.current || n.quando > desde.current;
  const novas = itens.filter(ehNova).length;
  const visiveis = itens.filter(n => filtro === "todas" || categoriaDaNovidade(n) === filtro);
  const convites = visiveis.filter(n => tipoDaNovidade(n) === "convite");
  const demais = visiveis.filter(n => tipoDaNovidade(n) !== "convite");
  const pagina = demais.slice(0, limite);
  const grupos = ["hoje", "ontem", "nos últimos 7 dias", "anteriores"]
    .map(g => ({ g, itens: pagina.filter(n => grupoDaNovidade(n.quando) === g) }))
    .filter(x => x.itens.length);

  return <>
    <div className="mt-2 flex items-center justify-between gap-3">
      <p className="text-[15px] text-cinza" aria-live="polite">{novas ? <><b className="font-semibold text-bordo">{novas} {novas === 1 ? "nova" : "novas"}</b> desde a última visita</> : "você está em dia"}</p>
      <button type="button" aria-label="Atualizar novidades" title="Atualizar novidades" onClick={lista.recarregar} disabled={lista.carregando} className="grid size-10 flex-none place-items-center rounded-full border border-linha bg-creme-quente text-bordo disabled:opacity-50"><Icone tipo="atualizar" className={`size-[18px] ${lista.carregando ? "motion-safe:animate-spin" : ""}`}/></button>
    </div>
    <div role="group" aria-label="Filtrar novidades" className="mt-4 flex flex-wrap gap-2">
      {filtros.map(f => <button key={f.id} type="button" aria-pressed={filtro === f.id} onClick={() => {setFiltro(f.id); setLimite(30);}} className={`min-h-10 rounded-full border px-4 text-[13px] font-semibold transition-colors sm:px-5 ${filtro === f.id ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-cinza hover:text-bordo"}`}>{f.nome}</button>)}
    </div>
    {lista.erro ? <p role="alert" className="mt-3 text-sm text-bordo">Não deu para atualizar. Os últimos avisos continuam aqui.</p> : null}
    {convites.length ? <section className="mt-6"><Titulo>convites pendentes</Titulo><ul className="mt-2 space-y-2">{convites.map(n => <Convite key={n.id} n={n}/>)}</ul></section> : null}
    {grupos.map(({g,itens}) => <section key={g} className="mt-6"><h2 className="mb-2 font-revista text-[17px] font-semibold text-bordo">{g}</h2><ul className="overflow-hidden rounded-2xl border border-linha bg-creme-quente">{itens.map(n => n.spoilerEm ? <AvisoDeSpoiler key={n.id} n={n} nova={ehNova(n)}/> : <Item key={n.id} n={n} nova={ehNova(n)}/>)}</ul></section>)}
    {!visiveis.length ? <div className="mt-6 flex flex-col items-center rounded-3xl border border-linha bg-creme-quente px-5 py-10 text-center">
      <GatoParado gato="dormindo" largura={160} />
      <h2 className="mt-4 font-revista text-xl italic text-bordo">{itens.length ? "nenhuma novidade aqui" : "tudo quietinho por aqui"}</h2>
      <p className="mt-2 max-w-[280px] text-[15px] leading-relaxed text-cinza">{itens.length ? "Você pode ver os demais avisos em todas as novidades." : "Quando alguém interagir com você ou te convidar para uma leitura, aparece aqui."}</p>
      {itens.length ? <button type="button" onClick={() => setFiltro("todas")} className="mt-4 min-h-10 rounded-full bg-bordo px-5 text-sm font-semibold text-creme">ver todas</button> : <Link href="/comunidade" className="mt-4 flex min-h-10 items-center rounded-full bg-bordo px-5 text-sm font-semibold text-creme">ir para a comunidade</Link>}
    </div> : null}
    {demais.length > limite ? <button type="button" onClick={() => setLimite(v => v+30)} className="mt-5 min-h-11 w-full rounded-full border border-linha bg-creme-quente text-sm font-semibold text-bordo">ver mais novidades</button> : null}
  </>;
}

export default function NovidadesPage() {
  return <AppShell aba="inicio">
    <div className="largura-app mx-auto w-full max-w-[680px] flex-1 px-5 pb-8 pt-2 lg:px-8 lg:pt-6">
      <Topo padrao="/inicio" rotulo="início">novidades</Topo>
      <ComConta carregando={<Esqueleto/>}><Lista/></ComConta>
    </div>
  </AppShell>;
}

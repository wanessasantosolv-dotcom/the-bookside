"use client";

import Link from "next/link";
import { CapasEsperando } from "@/components/configuracoes/CapasEsperando";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { tempoCurto } from "@/components/comunidade/Publicacao";
import type { Coread } from "@/components/coread/calculos";
import { FolhaComentarios } from "@/components/feed/FolhaComentarios";
import { ConvitesDeClube } from "@/components/juntos/ConvitesDeClube";
import { recontarNovidades, zerarNovidades } from "@/components/social/AvisoNovidades";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { Titulo } from "@/components/ui/Titulo";
import { Topo } from "@/components/ui/Topo";
import { Vazio } from "@/components/ui/Vazio";
import { categoriaDaNovidade, grupoDaNovidade, juntarCurtidas, tipoDaNovidade, type CategoriaNovidade } from "@/lib/filtros-novidades";
import { aceitarConvite, minhasLeiturasJuntas, recusarConvite } from "@/lib/lerjunto";
import { usePerfil } from "@/lib/perfil-store";
import { atividade, idsQueSigo, nomeDe, novidades, pessoasPorId, seguir, useConsulta, type Atividade, type Novidade, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

const FILTROS: { id: CategoriaNovidade; nome: string }[] = [
  { id: "todas", nome: "tudo" },
  { id: "interacoes", nome: "conversas" },
  { id: "juntos", nome: "clube" },
  { id: "pessoas", nome: "pessoas" },
];

const pilula = "min-h-10 flex-none rounded-full px-4 text-[13px] font-semibold disabled:opacity-50";
const primeiro = (p: PessoaResumo | null) => nomeDe(p).split(" ")[0];

function Esqueleto() {
  return <div role="status" className="mt-6 max-w-[560px] space-y-6"><span className="sr-only">carregando novidades</span>{[1, 2, 3, 4].map((i) => <div key={i} aria-hidden className="flex items-center gap-3"><span className="size-11 flex-none rounded-full bg-linha motion-safe:animate-pulse" /><span className="flex-1 space-y-2"><span className="block h-3 w-4/5 rounded-full bg-linha motion-safe:animate-pulse" /><span className="block h-3 w-1/3 rounded-full bg-linha motion-safe:animate-pulse" /></span></div>)}</div>;
}

/** alguém me chamou para ler junto: aceito ou recuso aqui mesmo */
function Convite({ n, leitura, depois }: { n: Novidade; leitura?: Coread; depois: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function responder(sim: boolean) {
    setOcupado(true);
    setErro(false);
    try {
      await (sim ? aceitarConvite(n.convite!) : recusarConvite(n.convite!));
      void recontarNovidades();
      depois();
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }
  return (
    <li className={`${lavado.azul} rounded-3xl p-5`}>
      <Link href={n.href} className="flex items-center gap-3">
        <Avatar pessoa={n.pessoa} tamanho={44} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] leading-snug font-semibold">{primeiro(n.pessoa)} {n.texto}</span>
          {leitura ? <span className="mt-1 block truncate text-[13px]">{tituloLimpo(leitura.livro.titulo)}</span> : null}
        </span>
        {leitura ? <CapaAuto livro={leitura.livro} className="w-11 flex-none" /> : null}
      </Link>
      <div className="mt-4 flex gap-2">
        <button type="button" disabled={ocupado} onClick={() => void responder(true)} className={`${pilula} bg-bordo text-creme`}>aceitar</button>
        <button type="button" disabled={ocupado} onClick={() => void responder(false)} className={`${pilula} bg-creme-quente/60`}>agora não</button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px]">não deu agora. tente de novo.</p> : null}
    </li>
  );
}

function Seguir({ id, sigo }: { id: string; sigo: boolean }) {
  const [sim, setSim] = useState(sigo);
  const [ocupado, setOcupado] = useState(false);
  async function alternar() {
    setSim(!sim);
    setOcupado(true);
    try { await seguir(id, !sim); } catch { setSim(sim); } finally { setOcupado(false); }
  }
  return <button type="button" aria-pressed={sim} disabled={ocupado} onClick={() => void alternar()} className={`${pilula} ${sim ? "bg-papel text-ameixa" : "bg-bordo text-creme"}`}>{sim ? "seguindo" : "seguir de volta"}</button>;
}

/** o nome do livro em destaque no meio da frase */
function Frase({ texto, titulo }: { texto: string; titulo?: string }) {
  const t = titulo ? tituloLimpo(titulo) : "";
  const i = t ? texto.lastIndexOf(t) : -1;
  return i < 0 ? <>{texto}</> : <>{texto.slice(0, i)}<b className="font-semibold">{t}</b>{texto.slice(i + t.length)}</>;
}

function Item({ n, pessoas, nova, sigo, responder }: { n: Novidade; pessoas: (PessoaResumo | null)[]; nova: boolean; sigo: Set<string> | null; responder: (r: NonNullable<Novidade["responder"]>) => void }) {
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meuLivro = usePerfil((s) => (n.spoilerEm ? s.livros.find((l) => l.id === n.spoilerEm) : undefined));
  const [a, b] = pessoas;
  const forte = (p: PessoaResumo | null) => <b className="font-semibold">{primeiro(p)}</b>;
  const quem: ReactNode = n.spoilerEm ? null
    : pessoas.length === 1 ? <>{forte(a)} </>
      : pessoas.length === 2 ? <>{forte(a)} e {forte(b)} </>
        : <>{forte(a)}, {forte(b)} e mais {pessoas.length - 2} </>;
  const texto = pessoas.length > 1 ? `curtiram ${n.curtido}` : n.texto;
  const seguidor = tipoDaNovidade(n) === "seguidor" && n.pessoa;
  const frase = <><span className="text-[15px] leading-snug text-ameixa [overflow-wrap:anywhere]">{quem}<Frase texto={texto} titulo={n.livro?.titulo} /> <span className="text-[13px] whitespace-nowrap text-cinza">{tempoCurto(n.quando)}</span></span>
    {n.citacao ? <span className="mt-1 line-clamp-2 text-[13px] leading-normal text-cinza">{n.citacao === "comentário com spoiler" ? n.citacao : `“${n.citacao}”`}</span> : null}</>;
  const rosto = n.spoilerEm ? (
    <span className="grid size-11 flex-none place-items-center rounded-full bg-rosa-fundo text-bordo"><svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="10" width="14" height="11" rx="2.5" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></svg></span>
  ) : pessoas.length > 1 ? (
    <span className="relative size-11 flex-none"><span className="absolute top-0 left-0"><Avatar pessoa={a} tamanho={30} /></span><span className="absolute right-0 bottom-0 rounded-full ring-2 ring-creme"><Avatar pessoa={b} tamanho={30} /></span></span>
  ) : <span className="flex-none"><Avatar pessoa={n.pessoa} tamanho={44} /></span>;
  return (
    <li className="relative flex min-w-0 items-center gap-3 py-3">
      {nova ? <span role="img" aria-label="nova" className="absolute top-1/2 -left-3.5 size-2 -translate-y-1/2 rounded-full bg-bordo" /> : null}
      {rosto}
      <div className="min-w-0 flex-1">
        {n.href ? <Link href={n.href} className="block">{frase}</Link> : <div>{frase}</div>}
        {n.responder ? <button type="button" onClick={() => responder(n.responder!)} className="-mb-2 min-h-10 text-[13px] font-semibold text-bordo">responder</button> : null}
        {meuLivro ? (meuLivro.resenhaSpoiler
          ? <p role="status" className="mt-1 text-[13px] font-semibold text-bordo">marcada como spoiler</p>
          : <button type="button" onClick={() => editarLivro(meuLivro, { resenhaSpoiler: true })} className="-mb-2 min-h-10 text-[13px] font-semibold text-bordo">marcar como spoiler</button>) : null}
      </div>
      {seguidor && sigo ? <Seguir id={seguidor.id} sigo={sigo.has(seguidor.id)} /> : n.livro ? <Link href={n.href || `/livro/${encodeURIComponent(n.livro.id)}`} aria-hidden tabIndex={-1} className="flex-none"><CapaAuto livro={n.livro} className="w-10" /></Link> : null}
    </li>
  );
}

function Lista() {
  const vistasEm = usePerfil((s) => s.novidadesVistasEm);
  const atualizar = usePerfil((s) => s.atualizar);
  // conserva o destaque das novas durante toda esta visita, mesmo depois de marcar vistas.
  const desde = useRef(vistasEm);
  const [filtro, setFiltro] = useState<CategoriaNovidade>("todas");
  const [limite, setLimite] = useState(30);
  const [conversa, setConversa] = useState<{ a: Atividade; pessoa: PessoaResumo | null; comentario: string } | null>(null);
  const [aviso, setAviso] = useState("");
  const lista = useConsulta(async () => {
    // Marca apenas até o início da busca, para não perder avisos que chegam durante a consulta.
    const consultadoEm = new Date().toISOString();
    // se quem eu sigo não vier, a lista abre do mesmo jeito: só falta o botão de seguir
    const [itens, sigo] = await Promise.all([novidades(), idsQueSigo().catch(() => null)]);
    const leituras = itens.some((n) => n.convite) ? await minhasLeiturasJuntas().catch(() => []) : [];
    return { itens, sigo, leituras: leituras as Coread[], consultadoEm };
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

  if (lista.carregando && !lista.dados) return <Esqueleto />;
  if (lista.erro && !lista.dados) return <ErroOuFalta erro={lista.erro} onTentar={lista.recarregar} />;
  const itens = lista.dados?.itens ?? [];
  const ehNova = (n: Novidade) => !desde.current || n.quando > desde.current;
  const visiveis = itens.filter((n) => filtro === "todas" || categoriaDaNovidade(n) === filtro);
  const convites = visiveis.filter((n) => n.convite);
  const demais = visiveis.filter((n) => !n.convite);
  const pagina = demais.slice(0, limite);
  const recente = (n: Novidade) => grupoDaNovidade(n.quando) !== "anteriores";
  const grupos = [
    { nome: "novas", itens: pagina.filter(ehNova) },
    { nome: "esta semana", itens: pagina.filter((n) => !ehNova(n) && recente(n)) },
    { nome: "antes", itens: pagina.filter((n) => !ehNova(n) && !recente(n)) },
  ].filter((g) => g.itens.length);

  async function responder(r: NonNullable<Novidade["responder"]>) {
    setAviso("");
    try {
      const a = await atividade(r.atividade);
      if (!a) return setAviso("essa publicação não existe mais.");
      const pessoas = await pessoasPorId([a.autor]).catch(() => new Map<string, PessoaResumo>());
      setConversa({ a, pessoa: pessoas.get(a.autor) ?? null, comentario: r.comentario });
    } catch {
      setAviso("não deu para abrir a conversa. tente de novo.");
    }
  }
  const secao = (g: (typeof grupos)[number]) => (
    <section key={g.nome}>
      <Titulo className="mb-1">{g.nome}</Titulo>
      <ul>{juntarCurtidas(g.itens).map(({ n, pessoas }) => <Item key={n.id} n={n} pessoas={pessoas as (PessoaResumo | null)[]} nova={g.nome === "novas"} sigo={lista.dados?.sigo ?? null} responder={(r) => void responder(r)} />)}</ul>
    </section>
  );
  // no computador, duas colunas: o convite e as novas de um lado, o resto do outro
  const corte = grupos.length > 1 ? 1 : convites.length ? 0 : 1;
  const naEsquerda = grupos.slice(0, corte), naDireita = grupos.slice(corte);
  const mais = demais.length > limite ? <button type="button" onClick={() => setLimite((v) => v + 30)} className={`${pilula} mt-4 min-h-12 w-full bg-papel text-ameixa`}>ver mais</button> : null;

  return (
    <>
      <MenuSecoes rotulo="filtrar novidades" ativa={filtro} itens={FILTROS.map((f) => ({ ...f, onClick: () => { setFiltro(f.id); setLimite(30); } }))} className="-mx-5 mt-2 lg:mx-0" />
      {lista.erro ? <p role="alert" className="mt-3 text-[13px] text-bordo">não deu para atualizar. os últimos avisos continuam aqui.</p> : null}
      {aviso ? <p role="alert" className="mt-3 text-[13px] text-bordo">{aviso}</p> : null}
      <div className={`mt-4 grid items-start gap-8 ${naDireita.length ? "lg:grid-cols-2 lg:gap-16" : "max-w-[560px]"}`}>
        <div className="min-w-0 space-y-6 empty:hidden">
          {filtro === "todas" ? <CapasEsperando /> : null}
          {filtro === "todas" || filtro === "juntos" ? <ConvitesDeClube /> : null}
          {convites.length ? <ul aria-label="convites" className="space-y-3">{convites.map((n) => <Convite key={n.id} n={n} leitura={lista.dados?.leituras.find((l) => l.id === n.convite)} depois={lista.recarregar} />)}</ul> : null}
          {naEsquerda.map(secao)}
          {naDireita.length ? null : mais}
        </div>
        {naDireita.length ? <div className="min-w-0 space-y-6">{naDireita.map(secao)}{mais}</div> : null}
      </div>
      {!visiveis.length ? (
        <Vazio gato="dormindo" titulo={itens.length ? <>nada por <em className="font-accent">aqui</em></> : <>tudo <em className="font-accent">quietinho</em></>} texto={itens.length ? "as outras novidades estão em tudo." : "quando alguém curtir, comentar ou te chamar para ler, aparece aqui."}>
          {itens.length ? <button type="button" onClick={() => setFiltro("todas")} className={`${pilula} min-h-12 bg-bordo px-6 text-creme`}>ver tudo</button> : <Link href="/comunidade" className="inline-flex min-h-12 items-center rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme">ir para a comunidade</Link>}
        </Vazio>
      ) : null}
      {conversa ? <FolhaComentarios a={conversa.a} pessoa={conversa.pessoa} respostaInicial={conversa.comentario} aoFechar={() => setConversa(null)} /> : null}
    </>
  );
}

export default function NovidadesPage() {
  return (
    <AppShell aba="inicio">
      <div data-sem-mais className="largura-app mx-auto w-full max-w-[680px] flex-1 px-5 pt-2 pb-8 lg:max-w-[1120px] lg:px-10 lg:pt-6">
        <Topo padrao="/inicio" rotulo="início">novidades</Topo>
        <ComConta carregando={<Esqueleto />}><Lista /></ComConta>
      </div>
    </AppShell>
  );
}

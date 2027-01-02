"use client";

import { Alternar } from "@/components/ui/Alternar";
import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { useCortado } from "@/components/ui/useCortado";
import { Titulo } from "@/components/ui/Titulo";
import css from "./Livro.module.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import {
  linksDeResenhas,
  notasDosLeitores,
  opinioesDasEdicoes,
  type NotaMedia,
  type OpiniaoNoApp,
} from "@/lib/opinioes";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { edicoesDaObra, type Edicao } from "@/lib/edicoes-da-obra";
import { amigasComLivro, conversasDasResenhas, curtir, edicoesNoApp, nomeDe, useMeuId, type ConversaDaResenha, type PessoaResumo } from "@/lib/social";

export type Amiga = { pessoa: PessoaResumo; livro: LivroSalvo };

export type Comunidade = {
  /** quem você segue e tem o livro (com status, nota, datas e resenha) */
  amigas: Amiga[] | null;
  /** notas e resenhas de quem usa o the bookside (perfis públicos) */
  opinioes: OpiniaoNoApp[] | null;
  /** notas médias de fora (Google Books, Open Library) */
  externas: NotaMedia[] | null;
  /** a minha nota e a minha resenha deste livro (para aparecerem junto com as das outras pessoas) */
  minha: Amiga | null;
  /** a publicação de cada avaliação no feed, por pessoa: curtidas e comentários */
  conversas: Map<string, ConversaDaResenha> | null;
  /** curte na hora, no slide e na lista; se a internet falhar, volta atrás */
  curtirResenha: (publicacao: string, sim: boolean) => Promise<void>;
};

/** carrega uma vez tudo o que a página do livro mostra sobre outras pessoas */
export function useComunidade(livro: { id: string; titulo: string; autor: string }): Comunidade {
  const eu = useMeuId();
  const meusLivros = usePerfil((s) => s.livros);
  // a minha avaliação também vale se eu li em outra edição
  const meuLivro = useMemo(() => {
    const meus = edicoesDaObra<{ id: string; titulo: string; autor?: string }>(livro, meusLivros) as Partial<LivroSalvo>[];
    const daqui = meusLivros.find((x) => x.id === livro.id);
    return (daqui?.nota || daqui?.resenha?.trim() ? daqui : (meus.find((x) => x.nota || x.resenha?.trim()) as LivroSalvo | undefined)) ?? daqui;
  }, [livro, meusLivros]);
  const meuNome = usePerfil((s) => s.nome);
  const meuUsuario = usePerfil((s) => s.usuario);
  const minhaFoto = usePerfil((s) => s.foto);
  const minha: Amiga | null =
    eu && meuLivro && (meuLivro.nota || meuLivro.resenha?.trim())
      ? { pessoa: { id: eu, usuario: meuUsuario || null, nome: meuNome || null, foto: minhaFoto ?? null }, livro: meuLivro }
      : null;
  const [amigas, setAmigas] = useState<Amiga[] | null>(null);
  const [opinioes, setOpinioes] = useState<OpiniaoNoApp[] | null>(null);
  const [externas, setExternas] = useState<NotaMedia[] | null>(null);
  const [conversas, setConversas] = useState<Map<string, ConversaDaResenha> | null>(null);
  useEffect(() => {
    let vivo = true;
    if (!eu) {
      setAmigas([]);
      setOpinioes([]);
    } else {
      const este = { id: livro.id, titulo: livro.titulo, autor: livro.autor };
      const reunir = (edicoes: Edicao[]) => {
        amigasComLivro(este, edicoes)
          .then((a) => vivo && setAmigas(a))
          .catch(() => vivo && setAmigas((x) => x ?? []));
        opinioesDasEdicoes(edicoes)
          .then((o) => vivo && setOpinioes(o))
          .catch(() => vivo && setOpinioes((x) => x ?? []));
        // sem as curtidas, a lista abre do mesmo jeito
        conversasDasResenhas(edicoes)
          .then((m) => vivo && setConversas(m))
          .catch(() => undefined);
      };
      // as edições são descobertas antes, guardadas por um dia; se demorar ou falhar, vale só esta
      edicoesNoApp(este).catch(() => [este]).then((edicoes) => { if (vivo) reunir(edicoes); });
    }
    notasDosLeitores(livro.titulo, livro.autor)
      .then((n) => vivo && setExternas(n))
      .catch(() => vivo && setExternas([]));
    return () => {
      vivo = false;
    };
  }, [eu, livro.id, livro.titulo, livro.autor]);
  async function curtirResenha(publicacao: string, sim: boolean) {
    const marcar = (v: boolean) => setConversas((m) => m && new Map([...m].map(([k, x]) => [k, x.id === publicacao && x.curti !== v ? { ...x, curti: v, curtidas: x.curtidas + (v ? 1 : -1) } : x])));
    marcar(sim);
    try { await curtir(publicacao, sim); } catch { marcar(!sim); }
  }
  return { amigas, opinioes, externas, minha, conversas, curtirResenha };
}

const nota1 = (n: number) =>
  n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const numero = (n: number) => n.toLocaleString("pt-BR");
const estrelas = (n: number) => {
  const cheias = Math.floor(n);
  const meia = n - cheias >= 0.5;
  return "★".repeat(cheias) + (meia ? "⯪" : "") + "☆".repeat(5 - cheias - (meia ? 1 : 0));
};

/** as notas do the bookside (sem repetir quem você segue) */
export function pessoasQueAvaliaram(c: Comunidade) {
  const porPessoa = new Map<string, { pessoa: PessoaResumo; nota: number }>();
  const guardar = (pessoa: PessoaResumo, valor: unknown) => {
    const nota = Number(valor);
    if (nota >= 0.5 && nota <= 5) porPessoa.set(pessoa.id, { pessoa, nota });
  };
  for (const o of c.opinioes ?? []) guardar({ id: o.id, usuario: o.usuario, nome: o.nome, foto: o.foto }, o.nota);
  for (const a of c.amigas ?? []) guardar(a.pessoa, a.livro.nota);
  if (c.minha) guardar(c.minha.pessoa, c.minha.livro.nota);
  return [...porPessoa.values()];
}
export function notasDoApp(c: Comunidade) {
  return pessoasQueAvaliaram(c).map(x => x.nota);
}


// ───────── o que acharam ─────────

type Avaliacao = {
  pessoa: PessoaResumo;
  nota: number | null;
  texto: string;
  quando?: string;
  segue: boolean;
  eu: boolean;
  spoiler?: boolean;
  livroId: string;
  /** a publicação no feed, quando existe: é nela que ficam as curtidas e os comentários */
  conversa?: ConversaDaResenha;
};
const valida = (n: unknown) => (Number(n) >= 0.5 && Number(n) <= 5 ? Number(n) : null);

/** quem deu nota ou escreveu, uma vez só: eu, quem eu sigo e os outros leitores */
function avaliacoesDoLivro(c: Comunidade, livro: { id: string }): Avaliacao[] {
  const mapa = new Map<string, Avaliacao>();
  const por = (x: Omit<Avaliacao, "conversa">) => { if (x.nota || x.texto) mapa.set(x.pessoa.id, { ...x, conversa: c.conversas?.get(x.pessoa.id) }); };
  for (const o of c.opinioes ?? []) por({ pessoa: { id: o.id, usuario: o.usuario, nome: o.nome, foto: o.foto }, nota: valida(o.nota), texto: o.resenha?.trim() ?? "", segue: false, eu: false, spoiler: o.spoiler, livroId: o.livro_id ?? livro.id });
  const daEstante = (a: Amiga, eu: boolean) => por({ pessoa: a.pessoa, nota: valida(a.livro.nota), texto: a.livro.resenha?.trim() ?? "", quando: a.livro.lidoEm, segue: !eu, eu, spoiler: a.livro.resenhaSpoiler, livroId: a.livro.id });
  for (const a of c.amigas ?? []) daEstante(a, false);
  if (c.minha) daEstante(c.minha, true);
  return [...mapa.values()];
}
const quandoFoi = (a: Avaliacao) => a.conversa?.quando ?? a.quando ?? "";
/** a sua própria curtida não conta para a ordem: a lista não pula embaixo do dedo */
const peso = (a: Avaliacao) => (a.conversa ? a.conversa.curtidas - Number(a.conversa.curti) : 0);
/** mais curtidas primeiro; no empate, quem você segue e depois as mais novas. Só com nota, vai para o fim */
const porCurtidas = (a: Avaliacao, b: Avaliacao) =>
  Number(!!b.texto) - Number(!!a.texto) || peso(b) - peso(a) || Number(b.segue) - Number(a.segue) || quandoFoi(b).localeCompare(quandoFoi(a));
const porData = (a: Avaliacao, b: Avaliacao) => quandoFoi(b).localeCompare(quandoFoi(a));
/** cada faixa junta a nota inteira e a meia acima dela (4 e 4,5 → 4) */
const faixaDe = (n: number) => Math.max(1, Math.floor(n));

function Coracao({ cheio }: { cheio?: boolean }) {
  return <svg aria-hidden className="size-[18px] flex-none" viewBox="0 0 24 24" fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z" /></svg>;
}

/** o começo da resenha no cartão; "ver mais" abre o resto ali mesmo */
function TextoDoSlide({ texto }: { texto: string }) {
  const [aberto, setAberto] = useState(false);
  const { medir, cortado } = useCortado(aberto, texto);
  return <>
    <p ref={medir} className={`text-[15px] leading-[1.45] font-medium break-words whitespace-pre-line ${aberto ? "" : "line-clamp-6"}`}>{texto}</p>
    {cortado || aberto ? <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-10 text-[13px] font-semibold">{aberto ? "ver menos" : "ver mais"}</button> : null}
  </>;
}

/** o coração da avaliação: curte a publicação dela no feed */
function Curtir({ conversa, de, aoCurtir }: { conversa: ConversaDaResenha; de: string; aoCurtir: Comunidade["curtirResenha"] }) {
  const [ocupado, setOcupado] = useState(false);
  const { curti, curtidas: total } = conversa;
  async function alternar() {
    if (ocupado) return;
    setOcupado(true);
    try { await aoCurtir(conversa.id, !curti); } finally { setOcupado(false); }
  }
  return <button type="button" aria-pressed={curti} aria-label={`${curti ? "descurtir" : "curtir"} a avaliação de ${de}`} onClick={() => void alternar()} className={`flex min-h-11 min-w-11 items-center gap-1.5 text-[13px] font-semibold tabular-nums ${curti ? "text-bordo" : ""}`}><Coracao cheio={curti} />{total || ""}</button>;
}

const FUNDOS_DO_SLIDE = [css.slideRosa, css.slideAmarelo, css.slideAzul];

/** na aba do livro: a média e as três resenhas mais curtidas, uma por vez; sem resenha, quem deu nota */
export function OQueAcharam({ c, livro, aoVerTodas }: { c: Comunidade; livro: { id: string; titulo: string }; aoVerTodas: () => void }) {
  const [atual, setAtual] = useState(0);
  const notas = notasDoApp(c);
  const todas = avaliacoesDoLivro(c, livro);
  const slides = todas.filter((a) => a.texto).sort(porCurtidas).slice(0, 3);
  const soNotas = slides.length ? [] : [...todas].sort(porCurtidas).slice(0, 3);
  const naTela = slides.length || soNotas.length;
  if (!todas.length) return null;
  const media = notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null;
  const varios = slides.length > 1;
  return (
    <section aria-label="o que acharam">
      <Titulo>o que acharam</Titulo>
      {media !== null ? (
        <p className="mt-2 flex items-center gap-2">
          <b className="text-[26px] leading-none font-semibold tracking-tight text-ameixa tabular-nums">{nota1(media)}</b>
          <span aria-hidden className="text-[16px] leading-none tracking-[1px] text-ouro">{estrelas(media)}</span>
          <span className="text-[13px] text-cinza">{notas.length} {notas.length === 1 ? "avaliação" : "avaliações"}</span>
        </p>
      ) : null}
      {slides.length ? (
        <ul
          aria-label="as mais curtidas"
          onScroll={(e) => { const el = e.currentTarget; const passo = (el.firstElementChild as HTMLElement | null)?.offsetWidth ?? 1; setAtual(Math.min(slides.length - 1, el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 ? slides.length - 1 : Math.round(el.scrollLeft / (passo + 12)))); }}
          className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {slides.map((a, i) => (
            <li key={a.pessoa.id} className={`${FUNDOS_DO_SLIDE[i]} flex min-h-[230px] flex-none snap-start flex-col rounded-[26px] p-[18px] ${varios ? "w-[82%] max-w-[330px]" : "w-full"}`}>
              {a.nota ? <span role="img" aria-label={`${nota1(a.nota)} de 5`} className="text-[17px] leading-none tracking-[1.500px]">{estrelas(a.nota)}</span> : null}
              <div className="mt-3 flex-1">
                <ResenhaProtegida autor={a.pessoa.id} livro={{ id: a.livroId, titulo: livro.titulo }} marcada={a.spoiler} texto={a.texto}>
                  <TextoDoSlide texto={a.texto} />
                </ResenhaProtegida>
              </div>
              <div className="mt-3 -mb-1 flex items-center gap-2">
                <Pessoa a={a} />
                {a.conversa ? <Curtir conversa={a.conversa} de={nomeDe(a.pessoa)} aoCurtir={c.curtirResenha} /> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {varios ? <p aria-hidden className="mt-3 flex justify-center gap-1.5">{slides.map((a, i) => <i key={a.pessoa.id} className={`h-1.5 rounded-full transition-[width] ${i === atual ? "w-5 bg-bordo" : "w-1.5 bg-linha"}`} />)}</p> : null}
      {soNotas.length ? (
        <ul className="mt-4 divide-y divide-linha rounded-3xl bg-creme-quente px-4">
          {soNotas.map((a) => (
            <li key={a.pessoa.id} className="flex items-center gap-3 py-2">
              <Pessoa a={a} />
              {a.nota ? <span role="img" aria-label={`${nota1(a.nota)} de 5`} className="flex-none text-[15px] tracking-[1px] text-ouro">{estrelas(a.nota)}</span> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {todas.length > naTela ? <button type="button" onClick={aoVerTodas} className="mt-4 min-h-12 w-full rounded-full bg-papel text-[14px] font-semibold text-ameixa">ver todas as {numero(todas.length)}</button> : null}
    </section>
  );
}

function Pessoa({ a }: { a: Avaliacao }) {
  const dentro = <><Avatar pessoa={a.pessoa} tamanho={30} /><span className="min-w-0"><b className="block truncate text-[13px] font-semibold">{a.eu ? "você" : nomeDe(a.pessoa)}</b>{a.segue || quandoFoi(a) ? <span className="block text-[12px] opacity-75">{a.segue ? "você segue" : haQuanto(quandoFoi(a))}</span> : null}</span></>;
  const classe = "flex min-h-11 min-w-0 flex-1 items-center gap-2";
  return a.pessoa.usuario ? <Link href={`/u/${a.pessoa.usuario}`} className={classe}>{dentro}</Link> : <span className={classe}>{dentro}</span>;
}

function haQuanto(iso: string) {
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (!Number.isFinite(dias)) return "";
  if (dias < 1) return "hoje";
  if (dias < 2) return "ontem";
  const [n, um, varios] = dias < 7 ? [dias, "dia", "dias"] : dias < 30 ? [Math.floor(dias / 7), "semana", "semanas"] : dias < 365 ? [Math.floor(dias / 30), "mês", "meses"] : [Math.floor(dias / 365), "ano", "anos"];
  return `há ${n} ${n === 1 ? um : varios}`;
}

type Ordem = "curtidas" | "recentes" | "amigos";
const LEVA = 15;

/** a aba avaliações: a média com o gráfico que filtra, e todo mundo que deu nota ou escreveu */
export function TodasAsAvaliacoes({ c, livro, aoEscrever }: { c: Comunidade; livro: { id: string; titulo: string; autor: string }; aoEscrever?: string }) {
  const [ordem, setOrdem] = useState<Ordem>("curtidas");
  const [faixa, setFaixa] = useState<number | null>(null);
  const [limite, setLimite] = useState(LEVA);
  const todas = avaliacoesDoLivro(c, livro);
  const notas = notasDoApp(c);
  const media = notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null;
  const qtd = (f: number) => notas.filter((n) => faixaDe(n) === f).length;
  const maior = Math.max(1, ...[1, 2, 3, 4, 5].map(qtd));
  const externa = (c.externas ?? []).filter((x) => x.total > 0).sort((a, b) => b.total - a.total)[0];
  const lista = todas
    .filter((a) => (faixa === null || (a.nota !== null && faixaDe(a.nota) === faixa)) && (ordem !== "amigos" || a.segue))
    .sort(ordem === "recentes" ? porData : porCurtidas);
  const naEstante = (c.amigas ?? []).filter((a) => !a.livro.nota && !a.livro.resenha?.trim());
  const trocarFaixa = (f: number | null) => { setFaixa(f); setLimite(LEVA); };
  return (
    <section aria-label="avaliações">
      <Titulo>o que acharam</Titulo>
      {c.amigas === null || c.opinioes === null ? <div aria-hidden className="mt-4 h-32 animate-pulse rounded-3xl bg-linha/50" /> : <>
        {media !== null ? (
          <div className="mt-4 flex items-center gap-6 lg:gap-12">
            <div className="flex-none">
              <p className="text-[50px] leading-none font-semibold tracking-[-.05em] text-ameixa tabular-nums">{nota1(media)}</p>
              <p className="mt-2 text-[15px] leading-none tracking-[1px] text-ouro" role="img" aria-label={`média ${nota1(media)} de 5`}>{estrelas(media)}</p>
              <p className="mt-2 text-[12px] text-cinza">{numero(notas.length)} {notas.length === 1 ? "avaliação" : "avaliações"}</p>
            </div>
            {/* com uma ou duas notas, o gráfico não diz nada */}
            {notas.length > 2 ? (
              <div role="group" aria-label="filtrar pela nota" className="min-w-0 flex-1">
                {[5, 4, 3, 2, 1].map((f) => {
                  const n = qtd(f);
                  return (
                    <button key={f} type="button" disabled={!n} aria-pressed={faixa === f} aria-label={`${n} ${n === 1 ? "nota" : "notas"} de ${f} ${f === 1 ? "estrela" : "estrelas"}`} onClick={() => trocarFaixa(faixa === f ? null : f)} className={`flex min-h-6 w-full items-center gap-2 text-[12px] leading-none font-semibold text-cinza tabular-nums transition-opacity ${faixa !== null && faixa !== f ? "opacity-40" : ""}`}>
                      <span className="w-2 flex-none">{f}</span>
                      <span aria-hidden className="h-[7px] min-w-0 flex-1 overflow-hidden rounded-full bg-linha/60"><span className="block h-full rounded-full bg-ouro" style={{ width: `${(100 * n) / maior}%` }} /></span>
                      <span className="w-5 flex-none text-right">{n}</span>
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        ) : null}
        {todas.length > 1 ? <Alternar rotulo="ordem das avaliações" className="mt-5" valor={ordem} aoMudar={(o) => { setOrdem(o); setLimite(LEVA); }} opcoes={[{ id: "curtidas", nome: "mais curtidas" }, { id: "recentes", nome: "recentes" }, { id: "amigos", nome: "amigos" }]} /> : null}
        {faixa !== null ? <p role="status" className="mt-3 flex items-center justify-between gap-3 text-[14px] font-semibold text-ameixa"><span>{lista.length} {lista.length === 1 ? "pessoa deu" : "pessoas deram"} <span role="img" aria-label={`${faixa} estrelas`} className="tracking-[1px] text-ouro">{"★".repeat(faixa)}</span></span><button type="button" onClick={() => trocarFaixa(null)} className="min-h-11 text-[13px] text-bordo">ver todas</button></p> : null}
        {lista.length ? (
          <ul className="mt-2 divide-y divide-linha">
            {lista.slice(0, limite).map((a) => <LinhaDaAvaliacao key={a.pessoa.id} a={a} titulo={livro.titulo} aoCurtir={c.curtirResenha} />)}
          </ul>
        ) : <p className="py-6 text-[15px] text-cinza">{ordem === "amigos" ? "ninguém que você segue avaliou este livro ainda." : faixa !== null ? "ninguém deu essa nota." : "ninguém avaliou este livro ainda."}</p>}
        {lista.length > limite ? <button type="button" onClick={() => setLimite((n) => n + LEVA)} className="mt-2 min-h-12 w-full rounded-full bg-papel text-[14px] font-semibold text-ameixa">mostrar mais</button> : null}
        {aoEscrever ? <Link href={aoEscrever} className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full bg-bordo text-[15px] font-semibold text-creme"><svg aria-hidden className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round"><path d="m4 20 1-4L16 5l3 3L8 19l-4 1Z" /></svg>{c.minha ? "editar a sua" : "escrever a sua"}</Link> : null}
        {naEstante.length ? (
          <div className="mt-8">
            <Titulo>quem você segue e tem o livro</Titulo>
            <ul className="mt-3 flex gap-4 overflow-x-auto [scrollbar-width:none]">
              {naEstante.slice(0, 20).map((a) => <li key={a.pessoa.id} className="w-16 flex-none"><Link href={a.pessoa.usuario ? `/u/${a.pessoa.usuario}` : "/pessoas"} className="flex flex-col items-center gap-1 text-center"><Avatar pessoa={a.pessoa} tamanho={44} /><b className="w-full truncate text-[12px] font-semibold text-ameixa">{nomeDe(a.pessoa)}</b><span className="text-[11px] leading-tight text-cinza">{verbo[a.livro.status ?? ""] ?? "tem na estante"}</span></Link></li>)}
            </ul>
          </div>
        ) : null}
      </>}
      <p className="mt-6 flex flex-wrap gap-x-3 text-[12px] text-cinza">
        {externa ? <span className="w-full">fora daqui: {nota1(externa.media)} ★ no {externa.fonte} ({numero(externa.total)} {externa.total === 1 ? "avaliação" : "avaliações"})</span> : null}
        resenhas em outros sites:
        {linksDeResenhas(livro.titulo, livro.autor).map((l) => <a key={l.nome} href={l.url} target="_blank" rel="noreferrer" className="font-semibold text-ameixa underline underline-offset-2 hover:text-bordo">{l.nome} ↗</a>)}
      </p>
    </section>
  );
}

const verbo: Record<string, string> = { lido: "leu", lendo: "está lendo", quero: "quer ler", pausado: "pausou", abandonado: "abandonou", tenho: "tem em casa" };

function LinhaDaAvaliacao({ a, titulo, aoCurtir }: { a: Avaliacao; titulo: string; aoCurtir: Comunidade["curtirResenha"] }) {
  const [aberta, setAberta] = useState(false);
  const { medir, cortado } = useCortado(aberta, a.texto);
  const perfil = a.pessoa.usuario && !a.eu ? `/u/${a.pessoa.usuario}` : null;
  const nome = a.eu ? "você" : nomeDe(a.pessoa);
  const quando = quandoFoi(a) ? haQuanto(quandoFoi(a)) : "";
  const foto = <Avatar pessoa={a.pessoa} tamanho={36} />;
  return (
    <li className="flex gap-3 py-4">
      {perfil ? <Link href={perfil} aria-hidden tabIndex={-1} className="flex-none">{foto}</Link> : <span className="flex-none">{foto}</span>}
      <div className="min-w-0 flex-1">
        <div className={`flex items-center gap-2 ${a.texto ? "" : "min-h-9"}`}>
          {perfil ? <Link href={perfil} className="min-w-0 truncate text-[14px] font-semibold text-ameixa">{nome}</Link> : <b className="min-w-0 truncate text-[14px] font-semibold text-ameixa">{nome}</b>}
          <span className="flex-none text-[12px] text-cinza">{a.segue ? "você segue" : a.texto ? quando : "só deu a nota"}</span>
          {a.nota ? <span role="img" aria-label={`${nota1(a.nota)} de 5`} className="ml-auto flex-none text-[13px] tracking-[1px] text-ouro">{estrelas(a.nota)}</span> : null}
        </div>
        {a.texto ? (
          <ResenhaProtegida avisar autor={a.pessoa.id} livro={{ id: a.livroId, titulo }} marcada={a.spoiler} texto={a.texto} rodape={a.conversa ? <>
            <Curtir conversa={a.conversa} de={nome} aoCurtir={aoCurtir} />
            <Link href={`/atividade/${a.conversa.id}`} aria-label={`comentários da avaliação de ${nome}`} className="flex min-h-11 min-w-11 items-center gap-1.5 text-[13px] font-semibold tabular-nums"><svg aria-hidden className="size-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round"><path d="M20.500 11.500a8 8 0 0 1-11.700 7L4 20l1.500-4.700A8 8 0 1 1 20.500 11.500z" /></svg>{a.conversa.comentarios || ""}</Link>
          </> : undefined}>
            <p ref={medir} className={`mt-1 text-[14.500px] leading-normal break-words whitespace-pre-line text-texto-post ${aberta ? "" : "line-clamp-4"}`}>{a.texto}</p>
            {cortado || aberta ? <button type="button" aria-expanded={aberta} onClick={() => setAberta((v) => !v)} className="min-h-9 text-[13px] font-semibold text-cinza">{aberta ? "ver menos" : "ver mais"}</button> : null}
          </ResenhaProtegida>
        ) : null}
      </div>
    </li>
  );
}

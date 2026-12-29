"use client";

import { ResenhaProtegida } from "@/components/marginalia/ResenhaProtegida";
import { Titulo } from "@/components/ui/Titulo";
import { usePintura } from "@/components/comunidade/cores";
import { pareceSpoiler } from "@/lib/spoilers";
import css from "./Livro.module.css";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import {
  linksDeResenhas,
  notasDosLeitores,
  opinioesNoApp,
  type NotaMedia,
  type OpiniaoNoApp,
} from "@/lib/opinioes";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { amigasComLivro, nomeDe, useMeuId, type PessoaResumo } from "@/lib/social";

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
};

/** carrega uma vez tudo o que a página do livro mostra sobre outras pessoas */
export function useComunidade(livro: { id: string; titulo: string; autor: string }): Comunidade {
  const eu = useMeuId();
  const meuLivro = usePerfil((s) => s.livros.find((x) => x.id === livro.id));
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
  useEffect(() => {
    let vivo = true;
    if (!eu) {
      setAmigas([]);
      setOpinioes([]);
    } else {
      amigasComLivro({ id: livro.id, titulo: livro.titulo })
        .then((a) => vivo && setAmigas(a))
        .catch(() => vivo && setAmigas([]));
      opinioesNoApp(livro.id, livro.titulo)
        .then((o) => vivo && setOpinioes(o))
        .catch(() => vivo && setOpinioes([]));
    }
    notasDosLeitores(livro.titulo, livro.autor)
      .then((n) => vivo && setExternas(n))
      .catch(() => vivo && setExternas([]));
    return () => {
      vivo = false;
    };
  }, [eu, livro.id, livro.titulo, livro.autor]);
  return { amigas, opinioes, externas, minha };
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


// ───────── entre leitores ─────────

const verbo: Record<string, string> = {
  lido: "leu",
  lendo: "está lendo",
  quero: "quer ler",
  pausado: "pausou",
  abandonado: "abandonou",
  tenho: "tem em casa",
};

type Leitor = { pessoa: PessoaResumo; nota: number | null; status: string; segue: boolean; eu: boolean };

/** todo mundo que tem a ver com este livro, uma vez só: eu, quem eu sigo e quem avaliou */
function leitoresDoLivro(c: Comunidade): Leitor[] {
  const valida = (n: unknown) => (Number(n) >= 0.5 && Number(n) <= 5 ? Number(n) : null);
  const mapa = new Map<string, Leitor>();
  for (const o of c.opinioes ?? []) mapa.set(o.id, { pessoa: { id: o.id, usuario: o.usuario, nome: o.nome, foto: o.foto }, nota: valida(o.nota), status: o.status ?? "lido", segue: false, eu: false });
  for (const a of c.amigas ?? []) mapa.set(a.pessoa.id, { pessoa: a.pessoa, nota: valida(a.livro.nota), status: a.livro.status ?? "lendo", segue: true, eu: false });
  if (c.minha) mapa.set(c.minha.pessoa.id, { pessoa: c.minha.pessoa, nota: valida(c.minha.livro.nota), status: c.minha.livro.status ?? "lendo", segue: false, eu: true });
  // eu, depois quem leu, e dentro disso quem eu sigo primeiro
  const ordem = (l: Leitor) => (l.eu ? 0 : 4) + (leu(l) ? 0 : 2) + (l.segue ? 0 : 1);
  return [...mapa.values()].sort((a, b) => ordem(a) - ordem(b));
}
const leu = (l: Leitor) => l.status === "lido" || l.nota !== null;
const VISIVEIS = 6;

export function EntreLeitores({ c, livro }: { c: Comunidade; livro: { id: string; titulo: string; autor: string; capa?: string } }) {
  const [filtro, setFiltro] = useState<"todos" | "leram" | "estante">("todos");
  const [todas, setTodas] = useState(false);
  const pintura = usePintura(livro);
  const carregando = c.opinioes === null || c.amigas === null;
  const notas = notasDoApp(c);
  const media = notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null;
  // cada faixa junta a nota inteira e a meia acima dela (4 e 4,5 → "4")
  const faixas = [5, 4, 3, 2, 1].map((f) => {
    const qtd = notas.filter((n) => Math.floor(n) === f || (f === 1 && n < 1)).length;
    return { f, qtd, parte: notas.length ? qtd / notas.length : 0 };
  });
  const externa = (c.externas ?? []).filter((x) => x.total > 0).sort((a, b) => b.total - a.total)[0];
  const leitores = leitoresDoLivro(c);
  const leram = leitores.filter(leu);
  const estante = leitores.filter((l) => !leu(l));
  const lista = filtro === "leram" ? leram : filtro === "estante" ? estante : leitores;
  const mostradas = todas ? lista : lista.slice(0, VISIVEIS);
  return (
    <div>
      <Titulo>entre leitores</Titulo>
      {carregando ? (
        <div aria-hidden className="mt-4 h-32 animate-pulse rounded-3xl bg-linha/50" />
      ) : <>
        {media !== null ? (
          <div style={{ background: "var(--fundo)", color: "var(--tinta)", ...pintura }} className="mt-4 flex items-center gap-6 rounded-3xl p-5 lg:gap-12 lg:p-6">
            <div className="flex-none">
              <p className="text-[48px] leading-none font-semibold tracking-[-.04em] tabular-nums">{nota1(media)}</p>
              <p className="mt-2 text-[15px] leading-none tracking-[1px]" aria-label={`média ${nota1(media)} de 5`}>{estrelas(media)}</p>
              <p className="mt-2 text-[12px]">{notas.length} {notas.length === 1 ? "avaliação" : "avaliações"}</p>
            </div>
            {/* com uma ou duas notas, a distribuição não diz nada */}
            {notas.length > 2 ? <ul className="min-w-0 flex-1 space-y-2" aria-label="distribuição das notas">
              {faixas.map((x) => (
                <li key={x.f} className="flex items-center gap-2 text-[11px] leading-none tabular-nums">
                  <span className="w-2 flex-none">{x.f}</span>
                  <span aria-hidden className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-current/15"><span className="block h-full rounded-full bg-current" style={{ width: `${x.parte * 100}%` }} /></span>
                  <span className="w-8 flex-none text-right">{Math.round(x.parte * 100)}%</span>
                </li>
              ))}
            </ul> : null}
          </div>
        ) : null}

        {leram.length && estante.length ? (
          <div role="group" aria-label="quem mostrar" className="mt-4 flex flex-wrap gap-2">
            {([["todos", "todos", leitores.length], ["leram", "leram", leram.length], ["estante", "na estante", estante.length]] as const).map(([id, nome, qtd]) => (
              <button key={id} type="button" aria-pressed={filtro === id} onClick={() => { setFiltro(id); setTodas(false); }} className="min-h-10 rounded-full bg-papel px-4 text-[13px] font-semibold text-ameixa aria-pressed:bg-bordo aria-pressed:text-creme">{nome} {numero(qtd)}</button>
            ))}
          </div>
        ) : null}

        {lista.length ? (
          <ul className="mt-2 divide-y divide-linha">
            {mostradas.map((l) => {
              const conteudo = <>
                <Avatar pessoa={l.pessoa} tamanho={36} />
                <span className="min-w-0 flex-1">
                  <span className="flex min-w-0 items-center gap-2"><b className="truncate text-[15px] font-semibold text-ameixa">{l.eu ? "você" : nomeDe(l.pessoa)}</b>{l.segue ? <span className="flex-none rounded-full bg-rosa-fundo px-2 py-1 text-[11px] leading-none font-semibold text-bordo">você segue</span> : null}</span>
                  <span className="mt-1 block text-[12px] leading-none text-cinza">{verbo[l.status] ?? "tem na estante"}</span>
                </span>
                {l.nota ? <span className="flex-none text-[13px] tracking-[1px] text-ouro" role="img" aria-label={`${nota1(l.nota)} de 5`}>{estrelas(l.nota)}</span> : null}
              </>;
              return <li key={l.pessoa.id}>{l.pessoa.usuario && !l.eu ? <Link href={`/u/${l.pessoa.usuario}`} className="flex min-h-16 items-center gap-3 py-3">{conteudo}</Link> : <div className="flex min-h-16 items-center gap-3 py-3">{conteudo}</div>}</li>;
            })}
          </ul>
        ) : <p className="mt-3 font-accent text-sm italic text-cinza">ninguém avaliou este livro ainda.</p>}
        {lista.length > VISIVEIS ? <button type="button" onClick={() => setTodas((v) => !v)} className="min-h-11 text-[13px] font-semibold text-bordo">{todas ? "mostrar menos" : `ver as ${numero(lista.length)} pessoas`}</button> : null}
      </>}
      {externa ? (
        <p className="mt-3 text-[12px] text-cinza">
          fora daqui: {nota1(externa.media)} ★ no {externa.fonte} ({numero(externa.total)}{" "}
          {externa.total === 1 ? "avaliação" : "avaliações"})
        </p>
      ) : null}
    </div>
  );
}

// ───────── o que disseram ─────────

type Resenha = {
  id: string;
  pessoa: PessoaResumo;
  nota: number | null;
  texto: string;
  quando?: string;
  segue: boolean;
  eu?: boolean;
  spoiler?: boolean;
  livroId: string;
};

/** todas as resenhas que dá para ver: a minha, as de quem sigo e as dos outros leitores */
function resenhasDoLivro(c: Comunidade, livro: { id: string }): Resenha[] {
  const daRede: Resenha[] = (c.amigas ?? [])
    .filter((a) => a.livro.resenha?.trim())
    .map((a) => ({
      id: a.pessoa.id,
      pessoa: a.pessoa,
      nota: a.livro.nota ?? null,
      texto: a.livro.resenha!.trim(),
      quando: a.livro.lidoEm,
      segue: true,
      spoiler: a.livro.resenhaSpoiler,
      livroId: a.livro.id,
    }));
  const minhaResenha: Resenha[] = c.minha?.livro.resenha?.trim()
    ? [{ id: c.minha.pessoa.id, pessoa: c.minha.pessoa, nota: c.minha.livro.nota ?? null, texto: c.minha.livro.resenha.trim(), quando: c.minha.livro.lidoEm, segue: false, eu: true, spoiler: c.minha.livro.resenhaSpoiler, livroId: c.minha.livro.id }]
    : [];
  const ids = new Set([...daRede.map((r) => r.id), ...minhaResenha.map((r) => r.id)]);
  const outras: Resenha[] = (c.opinioes ?? [])
    .filter((o) => o.resenha && !ids.has(o.id))
    .map((o) => ({
      id: o.id,
      pessoa: { id: o.id, usuario: o.usuario, nome: o.nome, foto: o.foto },
      nota: o.nota ? Number(o.nota) : null,
      texto: o.resenha!,
      segue: false,
      spoiler: o.spoiler,
      livroId: o.livro_id ?? livro.id,
    }));
  // primeiro quem você segue
  return [...minhaResenha, ...daRede.filter((r) => !minhaResenha.some((m) => m.id === r.id)), ...outras];
}

/** a nota média e uma resenha de amostra, na aba do livro; "ver todas" abre as avaliações */
export function OQueAcharam({ c, livro, aoVerTodas }: { c: Comunidade; livro: { id: string; titulo: string }; aoVerTodas: () => void }) {
  const notas = notasDoApp(c);
  const outras = resenhasDoLivro(c, livro).filter((r) => !r.eu);
  // de preferência uma que não precise ser coberta
  const amostra = outras.find((r) => !r.spoiler && !pareceSpoiler(r.texto)) ?? outras[0];
  if (!notas.length && !amostra) return null;
  const media = notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null;
  return (
    <section aria-label="o que acharam">
      <Titulo>o que acharam</Titulo>
      <div className={`${css.acharam} mt-3 rounded-3xl p-4`}>
        <div className="flex items-center gap-3">
          {media !== null ? <>
            <b className="text-[34px] leading-none font-semibold tracking-tight tabular-nums">{nota1(media)}</b>
            <span className="min-w-0"><span aria-hidden className="block text-[15px] leading-none tracking-[1px]" style={{ color: "var(--estrela)" }}>{estrelas(media)}</span><span className="mt-1 block text-[13px]">{notas.length} {notas.length === 1 ? "avaliação" : "avaliações"}</span></span>
          </> : null}
          <button type="button" onClick={aoVerTodas} className="-my-2 ml-auto min-h-11 flex-none text-[13px] font-semibold">ver todas ›</button>
        </div>
        {amostra ? (
          <div className={media !== null ? "mt-3 border-t border-current/15 pt-3" : ""}>
            <ResenhaProtegida autor={amostra.id} livro={{ id: amostra.livroId, titulo: livro.titulo }} marcada={amostra.spoiler} texto={amostra.texto}>
              <p className="line-clamp-3 text-[15px] leading-normal break-words">“{amostra.texto}”</p>
            </ResenhaProtegida>
            <p className="mt-2 text-[13px] opacity-75">{nomeDe(amostra.pessoa)}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function OQueDisseram({
  c,
  livro,
}: {
  c: Comunidade;
  livro: { id: string; titulo: string; autor: string };
}) {
  const [todas, setTodas] = useState(false);
  const [abertas, setAbertas] = useState<Set<string>>(new Set());
  const lista = resenhasDoLivro(c, livro);
  const visiveis = todas ? lista : lista.slice(0, 2);
  const carregando = c.amigas === null || c.opinioes === null;
  return (
    <div>
      {carregando || lista.length ? <Titulo>o que disseram sobre ele</Titulo> : null}
      {carregando ? (
        <div aria-hidden className="mt-4 h-[130px] animate-pulse rounded-[12px] bg-linha/50" />
      ) : lista.length ? (
        <>
          <ul className="mt-4 divide-y divide-linha lg:divide-fio">
            {visiveis.map((r) => {
              const aberta = abertas.has(r.id);
              return (
                <li key={r.id} className="py-4 first:pt-0">
                  <div className="flex items-start gap-3">
                    <Link href={r.pessoa.usuario ? `/u/${r.pessoa.usuario}` : "#"}>
                      <Avatar pessoa={r.pessoa} tamanho={40} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <Link
                          href={r.pessoa.usuario ? `/u/${r.pessoa.usuario}` : "#"}
                          className="text-[15px] font-semibold text-ameixa hover:text-bordo"
                        >
                          {r.eu ? "você" : nomeDe(r.pessoa)}
                        </Link>
                        {r.nota ? (
                          <span className="text-[15px] tracking-[1px] text-ouro" aria-label={`nota ${r.nota} de 5`}>
                            {estrelas(r.nota)}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-[12px] text-cinza">
                        {[
                          r.segue ? "você segue" : null,
                          r.quando
                            ? `terminou em ${new Date(r.quando).toLocaleDateString("pt-BR", { month: "short", year: "numeric" })}`
                            : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                      <ResenhaProtegida avisar autor={r.id} livro={{ id: r.livroId, titulo: livro.titulo }} marcada={r.spoiler} texto={r.texto}>
                      <p
                        className={`mt-2 text-[15px] leading-[1.6] break-words whitespace-pre-line text-tinta-suave ${aberta ? "" : "line-clamp-4"}`}
                      >
                        {r.texto}
                      </p>
                      {r.texto.length > 110 || r.texto.includes("\n") ? (
                        <button
                          type="button"
                          onClick={() =>
                            setAbertas((s) => {
                              const n = new Set(s);
                              if (n.has(r.id)) n.delete(r.id);
                              else n.add(r.id);
                              return n;
                            })
                          }
                          className="mt-1 min-h-9 text-[13px] font-semibold text-bordo hover:underline"
                        >
                          {aberta ? "mostrar menos" : "ler tudo"}
                        </button>
                      ) : null}
                      </ResenhaProtegida>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {lista.length > 2 ? (
            <button
              type="button"
              onClick={() => setTodas((v) => !v)}
              className="mt-1 text-[13px] font-semibold text-bordo hover:underline"
            >
              {todas ? "mostrar menos" : `ver as ${lista.length} resenhas da comunidade →`}
            </button>
          ) : null}
        </>
      ) : null}
      <p className="mt-4 flex flex-wrap gap-x-3 text-[12px] text-cinza">
        {carregando || lista.length ? "mais resenhas:" : "resenhas em outros sites:"}
        {linksDeResenhas(livro.titulo, livro.autor).map((l) => (
          <a
            key={l.nome}
            href={l.url}
            target="_blank"
            rel="noreferrer"
            className="font-semibold text-ameixa underline underline-offset-2 hover:text-bordo"
          >
            {l.nome} ↗
          </a>
        ))}
      </p>
    </div>
  );
}

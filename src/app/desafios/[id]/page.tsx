"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { CapaLivro } from "@/components/CapaLivro";
import { paletaDe } from "@/components/compartilhar/paletas";
import { COR_DO_DESAFIO } from "@/components/desafios/Desenho";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { Capas, tituloLimpo } from "@/components/numeros/jornada/Pecas";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { celebrar } from "@/lib/celebrar";
import { corDoLivro } from "@/lib/cores";
import {
  apagarDesafio,
  calcularProgresso,
  casasDoBingo,
  concluidosVistos,
  diasRestantes,
  entrarNoDesafio,
  livrosQueServem,
  marcarConcluidos,
  meusDesafios,
  progressoTotal,
  ritmoPara,
  sairDoDesafio,
  sincronizarMeuProgresso,
  sugestoesPara,
  unidade,
  type Desafio,
} from "@/lib/desafios";
import { usePerfil } from "@/lib/perfil-store";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

const dia = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" });
const num = (n: number) => n.toLocaleString("pt-BR");

/** a regra de verdade do cálculo, em uma frase */
const regra = (d: Desafio) =>
  d.config?.filtro === "autor-novo" ? "conta cada autor que você ainda não tinha lido."
  : d.config?.filtro === "classico" ? "conta cada livro terminado que esteja classificado como clássico."
  : {
      livros: "conta cada livro terminado no período.",
      paginas: "conta os livros terminados no período, o que você já leu dos que começou nele e as páginas lidas no foco.",
      pilha: "conta cada livro terminado que já estava na sua estante antes do começo.",
      minutos: "conta o tempo lido no foco.",
      dias: "conta cada dia com leitura registrada, com ou sem o foco.",
      bingo: "cada casa se marca sozinha quando um livro terminado no período serve para ela.",
    }[d.tipo];

function Detalhe() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const eu = useMeuId();
  const livros = usePerfil((s) => s.livros);
  const escuro = useModoEscuro();
  const [copiado, setCopiado] = useState("");
  const [casa, setCasa] = useState<string | null>(null);
  const consulta = useConsulta(async () => {
    const r = await meusDesafios();
    const novos = await sincronizarMeuProgresso(r.desafios.filter((d) => d.id === id), r.participo, usePerfil.getState().livros, concluidosVistos()).catch(() => []);
    return { ...(await meusDesafios()), novos };
  }, [id, livros]);

  useEffect(() => {
    const d = consulta.dados?.novos?.[0];
    if (!d) return;
    marcarConcluidos([d.id]);
    celebrar({ tipo: "desafio", titulo: d.titulo, desafioId: d.id, desafioMeta: d.meta, desafioUnidade: d.tipo === "minutos" ? "minutos" : d.tipo === "dias" ? "dias" : d.tipo === "paginas" ? "páginas" : d.tipo === "bingo" ? "casas" : "livros" });
  }, [consulta.dados]);

  if (consulta.erro) return <div className="p-5"><ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} /></div>;
  if (!consulta.dados) return <Carregamento painel texto="abrindo o desafio…"/>;
  const d = consulta.dados.desafios.find((x) => x.id === id);
  if (!d) return <p className="p-5 text-[16px] text-ameixa">esse desafio não existe mais ou você não tem acesso a ele. <Link href="/desafios" className="font-semibold text-bordo">ver desafios</Link></p>;

  const participo = consulta.dados.participo.has(d.id);
  const meu = calcularProgresso(d, livros);
  const total = progressoTotal(d, meu.progresso);
  const ps = consulta.dados.participantes
    .filter((p) => p.desafio_id === d.id)
    .map((p) => (p.usuario_id === eu ? { ...p, progresso: meu.progresso } : p))
    .sort((a, b) => b.progresso - a.progresso);
  const resta = diasRestantes(d.fim);
  const completo = total >= d.meta;
  const ritmo = participo && !completo ? ritmoPara(d, total, livros) : null;
  const pal = paletaDe(COR_DO_DESAFIO[d.tipo], escuro ? "escuro" : "claro");
  const casaAberta = casa && !meu.casas?.[casa] ? casasDoBingo.find((c) => c.id === casa) : null;
  const sugestoes = casaAberta ? sugestoesPara(casaAberta.id, livros).slice(0, 4) : [];
  // desafio de poucos livros: as capas que já contaram e o lugar das que faltam
  const emLugares = (d.tipo === "livros" || d.tipo === "pilha") && d.meta <= 12 && !d.config?.juntos;
  const naConta = d.config?.filtro === "autor-novo" ? meu.contaram.filter((l, i, xs) => xs.findIndex((x) => x.autor.trim().toLowerCase() === l.autor.trim().toLowerCase()) === i) : meu.contaram;
  const vagos = emLugares ? Math.max(0, d.meta - naConta.length) : 0;
  const serve = vagos && participo && resta >= 0 ? livrosQueServem(d, livros)[0] : undefined;
  const fimMeu = ps.find((p) => p.usuario_id === eu)?.concluido_em;
  const botaoTexto = "min-h-11 text-[15px] font-semibold";

  async function mandar(chave: string, texto: string, link: string) {
    try {
      if (navigator.share) await navigator.share({ text: texto, url: link });
      else {
        await navigator.clipboard.writeText(`${texto}\n${link}`);
        setCopiado(chave);
        setTimeout(() => setCopiado(""), 2000);
      }
    } catch {
      /* cancelou */
    }
  }
  const convidar = () => mandar("convite", `bora fazer o desafio "${d.titulo}" comigo no bookside? o código é ${d.codigo}`, `${location.origin}/desafios?codigo=${d.codigo}`);
  // quem ficou mais para trás, sem contar quem já terminou
  const atras = !completo && resta >= 0 ? [...ps].reverse().find((p) => p.usuario_id !== eu && !p.concluido_em) : undefined;

  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:overflow-hidden lg:rounded-2xl" style={{ background: pal.fundo, color: pal.texto }}>
      <div className="px-5 pb-6 lg:p-8">
        <header className="flex min-h-[60px] items-center justify-between gap-3">
          <h1 className="text-[18px] leading-tight font-semibold">{d.titulo}</h1>
          <Link href="/desafios" aria-label="Voltar para desafios" className="-mr-2.5 grid size-11 flex-none place-items-center">
            <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </Link>
        </header>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
        <p className="text-[52px] leading-none font-medium tracking-[-.045em]" style={{ color: pal.acento }}>{num(total)} de {num(d.meta)}</p>
        <p className="mt-2 text-[15px]">
          {d.tipo === "bingo" ? "casas" : d.config?.filtro === "autor-novo" ? "autores novos" : unidade[d.tipo][d.meta === 1 ? 0 : 1]}, {completo ? "desafio completo" : resta < 0 ? `terminou em ${dia(d.fim)}` : resta === 0 ? "último dia" : `até ${dia(d.fim)}`}
        </p>
          </div>
          <SeloIlustrado d={d} progresso={fimMeu ? undefined : total} marcadas={fimMeu ? undefined : meu.bingo} carimbo={fimMeu ? new Date(fimMeu).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "") : undefined} apagado={!fimMeu && resta < 0} className="-mt-1 w-[92px] flex-none rotate-3 lg:w-[132px]" />
        </div>

        {emLugares ? (
          <>
            <ul className={`mt-5 grid gap-2.5 ${d.meta <= 3 ? "max-w-[330px] grid-cols-3" : d.meta === 5 ? "max-w-[440px] grid-cols-5" : "max-w-[440px] grid-cols-4"}`}>
              {naConta.map((l, i) => (
                <li key={`${l.id}-${i}`}><Link href={`/livro/${l.id}`} aria-label={tituloLimpo(l.titulo)} className="block"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></Link></li>
              ))}
              {Array.from({ length: vagos }, (_, i) => (
                <li key={i} aria-hidden className="grid aspect-[2/3] place-items-center rounded-[3px] border-[1.5px] border-dashed" style={{ borderColor: `color-mix(in srgb, ${pal.acento} 60%, transparent)` }}>
                  {i === 0 && serve ? <CapaLivro titulo="" capa={serve.capa} cor={corDoLivro(serve.id)} className="w-[62%] opacity-50 !shadow-none" /> : null}
                </li>
              ))}
            </ul>
            {serve ? (
              <Link href={`/livro/${serve.id}`} className="mt-3 flex min-h-11 items-center justify-between gap-4 text-[15px] leading-snug">
                <span className="min-w-0"><b className="font-semibold">{tituloLimpo(serve.titulo)}</b> {serve.status === "lendo" ? "conta, e você já está lendo" : "conta, e já está na sua estante"}</span>
                <span className="flex-none font-semibold" style={{ color: pal.acento }}>abrir</span>
              </Link>
            ) : null}
          </>
        ) : null}

        {d.tipo === "bingo" ? (
          <ul className="mt-5 grid max-w-[460px] grid-cols-3 gap-1.5">
            {casasDoBingo.map((c) => {
              const l = meu.casas?.[c.id];
              return (
                <li key={c.id}>
                  {l ? (
                    <Link href={`/livro/${l.id}`} aria-label={`${c.texto}: ${tituloLimpo(l.titulo)}`} className="relative block h-[116px] overflow-hidden rounded-[4px]">
                      <CapaLivro titulo="" capa={l.capa} cor={corDoLivro(l.id)} className="!aspect-auto size-full !rounded-none !shadow-none" />
                      <span className="absolute inset-x-0 bottom-0 bg-[#272725]/85 px-2 py-1.5 text-[11px] leading-tight text-[#f6f0e5]">{l.capa ? c.texto : `${tituloLimpo(l.titulo)}, ${c.texto}`}</span>
                    </Link>
                  ) : (
                    <button type="button" aria-pressed={casa === c.id} disabled={!participo || resta < 0} onClick={() => setCasa(casa === c.id ? null : c.id)} className={`flex h-[116px] w-full items-end rounded-[4px] p-2 text-left text-[13px] leading-tight font-semibold ${casa === c.id ? "border-[3px]" : "border-[1.5px]"}`} style={{ borderColor: pal.acento }}>{c.texto}</button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : null}

        {ps.length ? (
          <section className="mt-5" aria-label="Participantes"><h2 className="mb-1 font-revista text-[20px]">quem está no desafio <span className="text-[14px] font-sans opacity-70">· {ps.length}</span></h2><ol>
            {ps.map((p) => {
              const valor = p.progresso;
              return (
                <li key={p.usuario_id} className="border-b py-3.5" style={{ borderColor: `color-mix(in srgb, ${pal.texto} 18%, transparent)` }}>
                  <span className="mb-2.5 flex items-center gap-2.5">
                    <Avatar pessoa={p.pessoa ?? { id: p.usuario_id, usuario: null, nome: "?", foto: null }} tamanho={34} />
                    <b className="min-w-0 flex-1 truncate text-[16px] font-semibold">{p.usuario_id === eu ? "você" : nomeDe(p.pessoa)}</b>
                    <span className="flex-none text-[14px]">{num(valor)} {d.tipo === "bingo" ? "casas" : unidade[d.tipo][valor === 1 ? 0 : 1]}</span>
                  </span>
                  <span aria-hidden className="block h-2 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${pal.acento} 18%, transparent)` }}>
                    <span className="block h-full" style={{ width: `${Math.min(100, (valor / d.meta) * 100)}%`, background: pal.acento }} />
                  </span>
                </li>
              );
            })}
          </ol></section>
        ) : null}

        <div className="mt-3 flex flex-wrap gap-x-5" style={{ color: pal.acento }}>
          {participo && atras ? <button type="button" className={botaoTexto} onClick={() => mandar("toque", `como vai o desafio "${d.titulo}"? ${d.config?.juntos ? `faltam ${num(Math.max(0, d.meta - total))} para o grupo` : `${resta <= 0 ? "é o último dia" : resta === 1 ? "falta 1 dia" : `faltam ${resta} dias`}`}. bora ler um pouco hoje?`, `${location.origin}/desafios/${d.id}`)}>{copiado === "toque" ? "mensagem copiada" : `dar um toque em ${nomeDe(atras.pessoa).split(" ")[0]}`}</button> : null}
          {participo && d.codigo && resta >= 0 ? <button type="button" className={botaoTexto} onClick={convidar}>{copiado === "convite" ? "convite copiado" : `convidar, código ${d.codigo}`}</button> : null}
        </div>
        {!participo && resta >= 0 ? <button type="button" onClick={async () => { await entrarNoDesafio(d.id); consulta.recarregar(); }} className="mt-3 h-12 rounded-full px-6 text-[15px] font-semibold" style={{ background: pal.acento, color: pal.fundo }}>entrar no desafio</button> : null}
      </div>

      <div className="flex-1 space-y-7 rounded-t-3xl bg-creme px-5 pt-6 pb-28 text-ameixa lg:rounded-none lg:p-8">
        {casaAberta ? (
          <section aria-live="polite">
            <h2 className="mb-3 text-[17px] font-semibold">{sugestoes.length ? `da sua estante, para "${casaAberta.texto}"` : `nenhum livro da sua estante serve para "${casaAberta.texto}"`}</h2>
            {sugestoes.length ? (
              <ul className="space-y-3">
                {sugestoes.map((l) => (
                  <li key={l.id}>
                    <Link href={`/livro/${l.id}`} className="flex items-center gap-3">
                      <CapaLivro titulo="" capa={l.capa} cor={corDoLivro(l.id)} className="w-10" />
                      <span className="min-w-0 flex-1"><span className="line-clamp-2 font-revista text-[17px] leading-tight">{tituloLimpo(l.titulo)}</span><span className="block truncate text-[13px] text-cinza">{l.autor}{l.paginas ? `, ${l.paginas} páginas` : ""}</span></span>
                      <span className="flex-none text-[14px] font-semibold text-bordo">{l.status === "lendo" ? "lendo" : "abrir"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Link href="/buscar" className="flex min-h-11 w-fit items-center text-[15px] font-semibold text-bordo">procurar um livro</Link>}
          </section>
        ) : d.tipo === "bingo" && participo && !completo && resta >= 0 ? <p className="text-[15px]">toque numa casa vazia para ver o que da sua estante serve.</p> : null}

        {ritmo ? (
          <section>
            <Titulo>para terminar a tempo</Titulo>
            <p className="mt-1.5 text-[26px] leading-tight font-medium tracking-[-.02em] text-bordo">{ritmo.ritmo}</p>
            <p className="mt-1.5 text-[14px] leading-relaxed text-cinza">{ritmo.como}</p>
          </section>
        ) : null}

        {meu.contaram.length && d.tipo !== "bingo" && !emLugares ? (
          <section>
            <Titulo className="mb-2">{ps.length > 1 ? "seus livros que contaram" : "livros que contaram"}</Titulo>
            <Capas livros={meu.contaram} largura="w-16" />
          </section>
        ) : null}

        <div>
          <p className="text-[14px] leading-relaxed text-cinza">{regra(d)}{d.config?.juntos ? " o que cada pessoa lê soma numa meta só." : ps.length > 1 ? " cada pessoa tem a própria meta." : ""} de {dia(d.inicio)} a {dia(d.fim)}.</p>
          {participo ? (
            <p className="mt-2 flex gap-5 text-[13px] font-semibold text-bordo">
              <button type="button" className="min-h-11" onClick={async () => { if (!confirm("sair deste desafio?")) return; await sairDoDesafio(d.id); router.push("/desafios"); }}>sair</button>
              {d.criado_por === eu ? <button type="button" className="min-h-11" onClick={async () => { if (!confirm("apagar o desafio para todo mundo?")) return; await apagarDesafio(d.id); router.push("/desafios"); }}>apagar desafio</button> : null}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default function DesafioPage() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col font-sans lg:bg-jornal lg:px-12 lg:py-8">
        <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col lg:flex-none"><ComConta><Detalhe /></ComConta></div>
      </div>
    </AppShell>
  );
}

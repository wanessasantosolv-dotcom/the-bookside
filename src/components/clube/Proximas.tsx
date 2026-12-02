"use client";

import Link from "next/link";
import {VazioEditorialClube} from "@/components/clube/VazioEditorialClube";
import { useEffect, useMemo, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/ClubeContexto";
import { Avatar } from "@/components/social/Pessoas";
import { livrosDoClube, minhasSugestoesNoMes, modoDe, modosDeEscolha, organiza, vezDe, votar, type LivroDoClube, type Membro, type ModoEscolha } from "@/lib/clubes";
import { nomeDe, useConsulta, useMeuId } from "@/lib/social";

/*
 * As próximas leituras do clube, no jeito de escolher de cada clube:
 * fila (ordem), votação (barras e voto), rodízio (de quem é a vez),
 * quem modera escolhe (ideias) e sorteio (a roleta).
 */

const LOMBADAS = ["#ECAABB", "#D5DD76", "#8297D1", "#F1DFA0", "#692536", "#59634F"];

const botao = "inline-flex min-h-11 items-center justify-center rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme hover:bg-bordo-suave";
const botaoLinha = "inline-flex min-h-11 items-center justify-center rounded-full border border-dashed border-bege px-5 text-[14px] text-tinta-suave hover:border-bordo hover:text-bordo";

export function useLivrosDoClube() {
  const { clube } = useClube();
  return useConsulta(() => livrosDoClube(clube.id), [clube.id]);
}

const primeiro = (m: Membro | null | undefined) => (m ? nomeDe(m.pessoa).split(" ")[0] : "");

/** o que o card do "Agora" diz, conforme o modo */
export function chamadaDoModo(modo: ModoEscolha, sugeridos: LivroDoClube[], membros: Membro[], livros: LivroDoClube[], eu: string | null) {
  if (modo === "votacao") {
    const votei = sugeridos.some((l) => l.votos.some((v) => v.usuario_id === eu));
    return sugeridos.length ? { titulo: "Votação da próxima leitura", texto: `${sugeridos.length} ${sugeridos.length === 1 ? "livro" : "livros"} · ${votei ? "você já votou" : "você ainda não votou"}`, cls: "bg-diario-suave text-diario-tinta" } : null;
  }
  if (modo === "rodizio") {
    const vez = vezDe(livros, membros);
    return vez ? { titulo: vez.usuario_id === eu ? "Sua vez de escolher" : `Vez de ${primeiro(vez)} escolher`, texto: "a próxima leitura do clube", cls: "bg-citacao-suave text-citacao-tinta" } : null;
  }
  if (!sugeridos.length) return null;
  if (modo === "fila") return { titulo: `Depois: ${sugeridos[0].livro.titulo}`, texto: `${sugeridos.length} ${sugeridos.length === 1 ? "livro" : "livros"} na fila`, cls: "bg-descoberta-suave text-descoberta-tinta" };
  if (modo === "sorteio") return { titulo: "Sorteio da próxima leitura", texto: `${sugeridos.length} ${sugeridos.length === 1 ? "livro entra" : "livros entram"} na roleta`, cls: "bg-descoberta-suave text-descoberta-tinta" };
  return { titulo: "A moderação escolhe a próxima leitura", texto: `${sugeridos.length} ${sugeridos.length === 1 ? "ideia" : "ideias"} do clube`, cls: "bg-meta-suave text-meta-tinta" };
}

/** card compacto do "Agora" (só aparece quando há algo para fazer ou saber) */
export function CartaoProximas() {
  const { clube, membros } = useClube();
  const eu = useMeuId();
  const livros = useLivrosDoClube();
  const todos = livros.dados ?? [];
  const sugeridos = todos.filter((l) => l.estado === "sugerido");
  const c = chamadaDoModo(modoDe(clube), sugeridos, membros, todos, eu);
  if (!c) return null;
  return (
    <Link href={`/clubes/${clube.id}/livros`} className={`flex items-center gap-3 rounded-[16px] p-4 ${c.cls}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold">{c.titulo}</span>
        <span className="block text-[13px] opacity-80">{c.texto}</span>
      </span>
      <span className="flex -space-x-3">
        {sugeridos.slice(0, 3).map((l, i) => (
          <span key={l.id} className="w-[30px]" style={{ transform: `rotate(${(i - 1) * 6}deg)` }}>
            <CapaAuto livro={l.livro} className="w-full shadow-[0_2px_6px_-2px_rgba(56,37,44,.4)] [&>span:last-child]:hidden" />
          </span>
        ))}
      </span>
    </Link>
  );
}

function Sugerir({ limite }: { limite: number | null }) {
  const { clube } = useClube();
  const usadas = useConsulta(() => minhasSugestoesNoMes(clube.id).catch(() => 0), [clube.id]);
  const restam = limite == null ? null : Math.max(0, limite - (usadas.dados ?? 0));
  if (restam === 0) return <p className="mt-3 text-[13px] text-cinza">Você já usou suas {limite} sugestões deste mês.</p>;
  return (
    <Link href={`/clubes/${clube.id}/sugerir`} className={`mt-3 w-full ${botaoLinha}`}>
      + Sugerir livro{restam != null && limite ? ` · ${restam === 1 ? "resta 1" : `restam ${restam}`} este mês` : ""}
    </Link>
  );
}

function LinhaLivro({ l, antes, depois, membros, eu, clubeId }: { l: LivroDoClube; antes?: React.ReactNode; depois?: React.ReactNode; membros: Membro[]; eu: string | null; clubeId: string }) {
  const quem = membros.find((m) => m.usuario_id === l.sugerido_por);
  return (
    <li className="flex items-center gap-3 rounded-[14px] bg-creme-quente p-3 shadow-[0_0_0_1px_var(--color-linha)]">
      {antes}
      <Link href={`/clubes/${clubeId}/livro/${l.id}`} className="w-[38px] flex-none">
        <CapaAuto livro={l.livro} className="w-full [&>span:last-child]:hidden" />
      </Link>
      <span className="min-w-0 flex-1">
        <Link href={`/clubes/${clubeId}/livro/${l.id}`} className="line-clamp-2 block text-[14px] font-semibold text-ameixa hover:text-bordo">
          {l.livro.titulo}
        </Link>
        <span className="block truncate text-[12px] text-cinza">{quem ? (quem.usuario_id === eu ? "Sugerido por você" : `Sugerido por ${primeiro(quem)}`) : l.livro.autor}</span>
      </span>
      {depois}
    </li>
  );
}

function Votacao({ sugeridos, recarregar }: { sugeridos: LivroDoClube[]; recarregar: () => void }) {
  const { clube, membros } = useClube();
  const eu = useMeuId();
  const [salvando, setSalvando] = useState<string | null>(null);
  const [erro, setErro] = useState(false);
  const votantes = new Set(sugeridos.flatMap((l) => l.votos.map((v) => v.usuario_id))).size;
  const maior = Math.max(1, ...sugeridos.map((l) => l.votos.length));
  const ordenados = [...sugeridos].sort((a, b) => b.votos.length - a.votos.length);
  async function alternar(l: LivroDoClube, sim: boolean) {
    setSalvando(l.id);
    setErro(false);
    try {
      await votar(l.id, sim);
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setSalvando(null);
    }
  }
  return (
    <>
      <p className="text-[13px] text-cinza">
        {votantes} de {membros.length} {membros.length === 1 ? "pessoa votou" : "pessoas votaram"} · pode votar em mais de um
      </p>
      <ul className="mt-2 space-y-2">
        {ordenados.map((l) => {
          const meu = l.votos.some((v) => v.usuario_id === eu);
          return (
            <LinhaLivro
              key={l.id}
              l={l}
              membros={membros}
              eu={eu}
              clubeId={clube.id}
              depois={
                <span className="flex flex-none flex-col items-end gap-1.5">
                  <button
                    type="button"
                    disabled={salvando === l.id}
                    onClick={() => alternar(l, !meu)}
                    aria-pressed={meu}
                    aria-label={meu ? `Tirar voto de ${l.livro.titulo}` : `Votar em ${l.livro.titulo}`}
                    className={`grid size-11 place-items-center rounded-full text-[15px] ${meu ? "bg-bordo text-creme" : "border border-bege text-cinza hover:border-bordo hover:text-bordo"}`}
                  >
                    ✓
                  </button>
                  <span className="text-[11px] text-cinza tabular-nums">
                    {l.votos.length} {l.votos.length === 1 ? "voto" : "votos"}
                  </span>
                </span>
              }
            />
          );
        })}
      </ul>
      {/* barras de resultado */}
      <div aria-hidden className="mt-3 space-y-1">
        {ordenados.slice(0, 3).map((l) => (
          <span key={l.id} className="flex items-center gap-2 text-[11px] text-cinza">
            <span className="w-24 truncate">{l.livro.titulo}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-papel">
              <span className="block h-full rounded-full bg-bordo" style={{ width: `${(l.votos.length / maior) * 100}%` }} />
            </span>
          </span>
        ))}
      </div>
      {erro ? (
        <p role="alert" className="mt-2 text-[13px] font-semibold text-erro">
          Não foi possível salvar o voto. Tente de novo.
        </p>
      ) : null}
    </>
  );
}

function Rodizio({ livros }: { livros: LivroDoClube[] }) {
  const { membros } = useClube();
  const eu = useMeuId();
  const vez = vezDe(livros, membros);
  if (!vez) return null;
  const i = membros.findIndex((m) => m.usuario_id === vez.usuario_id);
  const ordem = [...membros.slice(i), ...membros.slice(0, i)];
  return (
    <div>
      <ol aria-label="Ordem do rodízio" className="flex items-center gap-2 overflow-x-auto pb-1">
        {ordem.map((m, k) => (
          <li key={m.usuario_id} className="flex flex-none items-center gap-2">
            <span className={k === 0 ? "rounded-full outline-2 outline-offset-2 outline-bordo" : "opacity-70"}>
              <Avatar pessoa={m.pessoa} tamanho={k === 0 ? 44 : 32} />
            </span>
            {k < ordem.length - 1 ? <span aria-hidden className="text-cinza">›</span> : null}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-[16px] font-semibold text-ameixa">{vez.usuario_id === eu ? "Sua vez de escolher" : `Vez de ${primeiro(vez)} escolher`}</p>
      {ordem.length > 1 ? (
        <p className="text-[13px] text-cinza">
          Depois:{" "}
          {ordem
            .slice(1, 4)
            .map((m) => (m.usuario_id === eu ? "você" : primeiro(m)))
            .join(", ")}
        </p>
      ) : null}
    </div>
  );
}

/** as capas em leque, como cartas (prévia do sorteio) */
function Leque({ livros }: { livros: LivroDoClube[] }) {
  const n = Math.min(livros.length, 6);
  return (
    <div aria-hidden className="flex h-[96px] items-end justify-center">
      {livros.slice(0, 6).map((l, i) => (
        <span key={l.id} className="-mx-2 w-[52px]" style={{ transform: `rotate(${(i - (n - 1) / 2) * 9}deg) translateY(${Math.abs(i - (n - 1) / 2) * 5}px)` }}>
          <CapaAuto livro={l.livro} className="w-full shadow-[0_4px_10px_-4px_rgba(56,37,44,.5)] [&>span:last-child]:hidden" />
        </span>
      ))}
    </div>
  );
}

/** Livros → Próximas: o jeito de escolher do clube decide a forma */
export function ProximasDoClube() {
  const { clube, membros, papel } = useClube();
  const eu = useMeuId();
  const consulta = useLivrosDoClube();
  const livros = consulta.dados ?? [];
  const modo = modoDe(clube);
  const sugeridos = useMemo(() => livros.filter((l) => l.estado === "sugerido").sort((a, b) => a.criado_em.localeCompare(b.criado_em)), [livros]);
  const nomeModo = modosDeEscolha.find((m) => m.id === modo)?.nome ?? "";
  const pode = organiza(papel);
  const vez = modo === "rodizio" ? vezDe(livros, membros) : null;

  if (consulta.carregando && !consulta.dados) return <div aria-busy className="h-40 animate-pulse rounded-[16px] bg-papel" />;
  if (consulta.erro)
    return (
      <p className="text-[14px] text-cinza">
        Não foi possível carregar os livros.{" "}
        <button type="button" onClick={consulta.recarregar} className="font-semibold text-bordo hover:underline">
          Tentar de novo
        </button>
      </p>
    );

  const acaoEscolher =
    modo === "votacao" ? "Encerrar votação e começar" : modo === "sorteio" ? "Abrir a roleta" : modo === "fila" ? "Começar a próxima da fila" : modo === "rodizio" ? "Escolher o livro da vez" : "Definir próxima leitura";
  const podeEscolher = pode || (modo === "rodizio" && vez?.usuario_id === eu);

  return (
    <section aria-labelledby="t-proximas">
      <p id="t-proximas" className="text-[13px] text-cinza">
        Como o clube escolhe: <span className="font-semibold text-ameixa first-letter:uppercase">{nomeModo}</span>
      </p>

      <div className="mt-3">
        {modo === "rodizio" ? <Rodizio livros={livros} /> : null}
        {modo === "sorteio" && sugeridos.length ? <Leque livros={sugeridos} /> : null}

        {modo === "votacao" && sugeridos.length ? (
          <Votacao sugeridos={sugeridos} recarregar={consulta.recarregar} />
        ) : modo !== "rodizio" && sugeridos.length ? (
          <ul className="mt-2 space-y-2">
            {sugeridos.map((l, i) => (
              <LinhaLivro key={l.id} l={l} membros={membros} eu={eu} clubeId={clube.id} antes={modo === "fila" ? <span className="w-5 flex-none text-center text-[13px] font-semibold text-cinza tabular-nums">{i + 1}</span> : undefined} />
            ))}
          </ul>
        ) : modo !== "rodizio" ? (
          <VazioEditorialClube arte={modo==="sorteio"?"cartas":"estante"} titulo={modo==="sorteio"?"Preparem o sorteio":"O que vamos ler?"} descricao={modo==="sorteio"?"Adicionem sugestões para que os livros entrem na roleta.":"As sugestões do grupo ficam nesta estante até a escolha da próxima leitura."}/>
        ) : null}
      </div>

      {modo !== "rodizio" ? <Sugerir limite={clube.limite_sugestoes} /> : null}
      {podeEscolher && (modo === "rodizio" || sugeridos.length || modo === "moderadora") ? (
        <Link href={`/clubes/${clube.id}/escolher`} className={`mt-2 w-full ${botao}`}>
          {acaoEscolher}
        </Link>
      ) : null}
      {modo === "moderadora" && !pode ? <p className="mt-2 text-[12px] text-cinza">A moderação define a próxima leitura a partir das ideias.</p> : null}
    </section>
  );
}

/**
 * A roleta do sorteio: fatias nas cores da marca, capas dos livros sugeridos,
 * marcador de página como ponteiro. O sorteio acontece uma vez; o livro
 * sorteado segue para a confirmação (prazo e início) da tela de escolha.
 */
export function Roleta({
  livros,
  aoSortear,
  resultado,
  autoGirar = false,
  rotulo = "Girar a roleta",
}: {
  livros: LivroDoClube[];
  aoSortear?: (l: LivroDoClube) => void;
  /** replay: o livro que já foi sorteado (a roleta para nele) */
  resultado?: string;
  autoGirar?: boolean;
  rotulo?: string;
}) {
  const n = livros.length;
  const passo = 360 / Math.max(1, n);
  const [rot, setRot] = useState(0);
  const [girando, setGirando] = useState(false);
  const [parou, setParou] = useState<number | null>(null);
  const fim = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (fim.current && clearTimeout(fim.current)), []);
  useEffect(() => {
    if (autoGirar) girar();
    // só na montagem: o replay gira uma vez sozinho
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const reduzido = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const fatias = livros.map((_, i) => `${LOMBADAS[i % LOMBADAS.length]} ${i * passo}deg ${(i + 1) * passo}deg`).join(", ");
  const comCapa = n <= 12;

  function girar() {
    if (girando || !n) return;
    const fixo = resultado ? livros.findIndex((l) => l.id === resultado) : -1;
    const alvo = fixo >= 0 ? fixo : Math.floor(Math.random() * n);
    const ang = 360 - (alvo * passo + passo / 2);
    setRot((r) => r + 360 * 5 + (((ang - (r % 360)) % 360) + 360) % 360);
    setGirando(true);
    fim.current = setTimeout(() => {
      setGirando(false);
      setParou(alvo);
      aoSortear?.(livros[alvo]);
    }, reduzido ? 50 : 4500);
  }

  return (
    <div className="rounded-[24px] bg-creme-quente p-4 text-center shadow-[0_0_0_1px_var(--color-linha)]">
      <p className="text-[13px] text-cinza">
        {n} {n === 1 ? "livro entra" : "livros entram"} na roleta
      </p>
      <div className="relative mx-auto mt-4 aspect-square w-full max-w-[300px]">
        {/* marcador de página como ponteiro */}
        <svg aria-hidden viewBox="0 0 24 44" className="absolute top-[-10px] left-1/2 z-20 h-11 w-6 -translate-x-1/2">
          <path d="M2 0h20v40l-10-8-10 8z" fill="var(--color-bordo)" />
        </svg>
        <div className="absolute inset-0 rounded-full shadow-[0_0_0_1px_var(--color-linha),0_0_0_8px_var(--color-creme-quente),0_0_0_9px_var(--color-linha)]" />
        <div
          role="img"
          aria-label={`Roleta com ${livros.map((l) => l.livro.titulo).join(", ")}`}
          className="absolute inset-0 overflow-hidden rounded-full motion-safe:transition-transform motion-safe:duration-[4400ms] motion-safe:ease-[cubic-bezier(.15,.7,.18,1)]"
          style={{ transform: `rotate(${rot}deg)`, background: `conic-gradient(${fatias})` }}
        >
          {livros.map((l, i) => (
            <span key={l.id} className="absolute top-1/2 left-1/2 block" style={{ transform: `rotate(${i * passo + passo / 2}deg)`, width: 0, height: 0 }}>
              <span className="absolute block" style={{ width: comCapa ? 44 : 70, left: comCapa ? -22 : -35, top: comCapa ? -110 : -112 }}>
                {comCapa ? (
                  <CapaAuto livro={l.livro} className="w-full shadow-[0_3px_8px_-3px_rgba(56,37,44,.55)] [&>span:last-child]:hidden" />
                ) : (
                  <span className="block truncate text-center font-revista text-[10px] text-ameixa">{l.livro.titulo}</span>
                )}
              </span>
            </span>
          ))}
        </div>
        {/* selo no centro */}
        <span aria-hidden className="absolute top-1/2 left-1/2 z-10 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-4 border-creme-quente bg-bordo font-revista text-[24px] text-creme italic">
          b
        </span>
      </div>
      {resultado && parou !== null ? (
        <p aria-live="polite" className="mt-5 text-[13px] text-cinza">
          A roleta escolheu <span className="font-revista text-[17px] text-ameixa">{livros[parou]?.livro.titulo}</span>
        </p>
      ) : null}
      <button type="button" onClick={girar} disabled={girando || !n} className={`mt-6 ${botao} disabled:opacity-60`}>
        {girando ? "Girando…" : rotulo}
      </button>
    </div>
  );
}

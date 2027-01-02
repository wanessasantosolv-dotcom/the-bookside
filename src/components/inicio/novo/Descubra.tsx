"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { COR_DA_RESPOSTA } from "@/components/comunidade/EstrelaDaResposta";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { useHidratado } from "@/components/PerfilHidratacao";
import lavado from "@/components/ui/Lavado.module.css";
import { destacar } from "@/components/ui/Titulo";
import { unirDescubraFechados } from "@/lib/descubra-fechados";
import { meusDesafios, prazoDoDesafio } from "@/lib/desafios";
import { CATALOGO, cartaEmExibicao, imagemDaCarta, nomeDaCarta } from "@/lib/entrelinhas";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { useNuvem } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

type Cor = "amarelo" | "rosa" | "azul" | "verde" | "laranja";
type Item = { id: string; href: string; titulo: string; texto: string; arte: ReactNode };
type Capa = { id: string; titulo: string; autor: string; capa?: string | null };

/** as cores seguem a ordem da fila: duas vizinhas nunca são iguais */
const CORES: Cor[] = ["rosa", "azul", "amarelo", "verde", "laranja"];
const daSemana = (arquivo: string, titulo: string, autor: string): Capa => ({ id: `descubra-${arquivo}`, titulo, autor, capa: `/capas-semana/${arquivo}.webp` });
/** para quem ainda tem poucos livros com capa */
const EXEMPLOS = [daSemana("hamnet--maggie-o-farrell", "Hamnet", "Maggie O’Farrell"), daSemana("kitchen--banana-yoshimoto", "Kitchen", "Banana Yoshimoto"), daSemana("a-sombra-do-vento--carlos-ruiz-zafon", "A sombra do vento", "Carlos Ruiz Zafón")];

const folha = "bg-white/60 [[data-modo=escuro]_&]:bg-white/15";
const Capinha = ({ livro, className }: { livro: Capa; className: string }) => <CapaAuto livro={{ ...livro, capa: livro.capa ?? undefined }} className={`flex-none [&>span:last-child]:hidden ${className}`} />;
const Rostos = ({ letras }: { letras: string }) => <span className="flex -space-x-3">{[...letras].map((l, i) => <span key={l} className="grid size-10 place-items-center rounded-full font-accent text-[18px] italic" style={{ background: ["#f3cdbb", "#fbe3a6", "#c9d6f2"][i], color: "#4a0d1c" }}>{l}</span>)}</span>;

/** Atalhos para o que o app faz e a pessoa talvez ainda não conheça: cartões baixos, de arrastar, que ela dispensa. */
export function Descubra({ className = "" }: { className?: string }) {
  const resultadoCarta = useEntrelinhas((s) => s.resultado?.carta);
  const cartaSalva = usePerfil((s) => s.cartaLiteraria);
  const tratamento = usePerfil((s) => s.tratamento);
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const { dados: consultaDesafios } = useConsulta(() => (eu ? meusDesafios() : Promise.resolve(null)), [eu]);
  const ativos = consultaDesafios?.desafios.filter((d) => prazoDoDesafio(d) !== "cancelado" && prazoDoDesafio(d) !== "encerrado" && !d.meuParticipante?.concluido_em);
  const hidratado = useHidratado();
  const carregandoConta = useNuvem((s) => s.estado === "carregando");
  const fechados = usePerfil((s) => s.descubraFechados);
  const faixa = useRef<HTMLUListElement>(null);
  const [pode, setPode] = useState({ e: false, d: false });
  const medir = () => { const el = faixa.current; if (!el) return; const e = el.scrollLeft > 8, d = el.scrollLeft + el.clientWidth < el.scrollWidth - 8; setPode((o) => (o.e === e && o.d === d ? o : { e, d })); };
  useEffect(() => { medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir); });
  // não mostra cartões antes de saber quais esta conta dispensou
  if (!hidratado || carregandoConta) return null;

  const minhaCarta = cartaEmExibicao(cartaSalva?.carta, resultadoCarta);
  const poucos = livros.length < 4;
  const capas: Capa[] = [...livros.filter((l) => l.capa && !l.oculto).slice(-3), ...EXEMPLOS].slice(0, 3);
  const arteDaCarta = (slug: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={imagemDaCarta(slug)} alt="" width={76} height={130} className="absolute right-5 -bottom-7 w-[76px] rotate-[8deg] drop-shadow-md" />
  );
  const itens: Item[] = [
    ...(poucos ? [{ id: "importar", href: "/estantes/importar", titulo: "traga seus livros", texto: "do goodreads, storygraph ou planilha", arte: <span className="absolute -right-2 -bottom-4 flex -rotate-6 -space-x-2">{capas.map((l) => <Capinha key={l.id} livro={l} className="w-12" />)}</span> }] : []),
    minhaCarta
      ? { id: "carta", href: "/nas-entrelinhas?ver=carta", titulo: nomeDaCarta(minhaCarta, cartaSalva?.forma ?? tratamento).toLowerCase(), texto: "sua carta literária", arte: arteDaCarta(CATALOGO[minhaCarta].slug) }
      : { id: "carta", href: "/nas-entrelinhas", titulo: "que leitura te define?", texto: "10 perguntas e uma carta só sua", arte: arteDaCarta("alquimista-dos-afetos") },
    { id: "foto", href: "/estantes/importar?foto=1", titulo: "sua estante por foto", texto: "a câmera reconhece as lombadas", arte: <span className="absolute -right-2 -bottom-4 flex -rotate-6 -space-x-2">{capas.map((l) => <Capinha key={l.id} livro={l} className="w-12" />)}</span> },
    { id: "valendo", href: "/estantes/lendo", titulo: "até aqui, está valendo?", texto: "registre a página e conte o que achou", arte: <span className="absolute right-4 bottom-4 flex items-end gap-1.5">{[22, 27, 36].map((t, i) => <span key={t} style={{ width: t, height: t, color: COR_DA_RESPOSTA[[0, 1, 3][i]] }}><Estrela className="size-full" /></span>)}</span> },
    { id: "exemplar", href: "/estantes/exemplares", titulo: "emprestou? anote", texto: "segure a capa e escreva com quem está", arte: <><span className="absolute right-4 -bottom-3 rotate-6"><Capinha livro={capas[0]} className="w-[60px]" /></span><span className="absolute right-[62px] bottom-4 rounded-full bg-[#fffaf0] px-3 py-1.5 text-[12px] font-semibold text-[#2c3a16]">com a Ana</span></> },
    { id: "foco", href: "/foco", titulo: "modo foco", texto: "o tempo lido entra no seu ritmo", arte: <span className={`absolute right-4 bottom-4 grid size-[72px] place-items-center rounded-full text-[17px] font-semibold tabular-nums ${folha}`}>25:00</span> },
    { id: "comunidade", href: "/inicio?postar=enquete", titulo: "pergunte pra todo mundo", texto: "uma enquete ou um pedido de indicação", arte: <span className="absolute right-4 bottom-4 grid w-[84px] gap-1.5">{[64, 36].map((p) => <span key={p} className={`block h-5 overflow-hidden rounded-full ${folha}`}><span className="block h-full rounded-full bg-current/35" style={{ width: `${p}%` }} /></span>)}</span> },
    { id: "ritmo", href: "/numeros#minha-estrela", titulo: "seu ritmo", texto: "os dias e os horários em que você lê", arte: <span className="absolute right-4 bottom-4 flex h-14 items-end gap-1.5">{[30, 62, 44, 100, 72].map((h) => <span key={h} className={`w-3 rounded-full ${h === 100 ? "bg-current" : "bg-current/25"}`} style={{ height: `${h}%` }} />)}</span> },
    { id: "juntos", href: "/juntos", titulo: "leia junto", texto: "convide alguém e conversem sem spoiler", arte: <span className="absolute right-4 bottom-4"><Rostos letras="ab" /></span> },
    { id: "publica", href: "/juntos#publicas", titulo: "leituras abertas", texto: "entre na leitura de outras pessoas", arte: <span className="absolute right-4 bottom-4"><Rostos letras="lmr" /></span> },
    ...(ativos && !ativos.length ? [{ id: "desafios", href: "/juntos?ver=desafios", titulo: "um desafio por vez", texto: "em grupo ou no seu tempo, com selo no fim", arte: <span className={`absolute right-4 bottom-4 rounded-full px-4 py-2.5 text-[17px] font-semibold tabular-nums ${folha}`}>3 de 5</span> }] : []),
  ];
  const dispensados = new Set(unirDescubraFechados(fechados));
  const lista = itens.filter((i) => !dispensados.has(i.id));
  if (!lista.length) return null;
  const fechar = (id: string) => {
    const perfil = usePerfil.getState();
    perfil.atualizar({ descubraFechados: unirDescubraFechados(perfil.descubraFechados, [id]) });
  };
  const seta = (para: 1 | -1) => (
    <button type="button" aria-label={para > 0 ? "ver próximos" : "ver anteriores"} onClick={() => faixa.current?.scrollBy({ left: para * 280, behavior: "smooth" })} className={`absolute top-1/2 z-10 hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-creme-quente text-ameixa shadow-md lg:grid ${para > 0 ? "-right-3" : "-left-3"}`}>
      <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={para > 0 ? "m9 6 6 6-6 6" : "m15 6-6 6 6 6"} /></svg>
    </button>
  );
  return (
    <section aria-label="descubra o bookside" className={`font-sans ${className}`}>
      <h2 className="mb-3 px-4 !text-[20px] leading-tight !font-semibold tracking-tight text-texto-post lg:px-0">{destacar("descubra no bookside")}</h2>
      <div className="relative">
        <ul ref={faixa} onScroll={medir} className="flex snap-x scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] lg:scroll-px-0 lg:px-0 [&::-webkit-scrollbar]:hidden">
          {lista.map((i, k) => (
            <li key={i.id} className="relative w-[264px] flex-none snap-start">
              <Link href={i.href} className={`${lavado[CORES[k % CORES.length]]} relative block h-[148px] overflow-hidden rounded-3xl p-4 transition-transform duration-150 active:scale-[.98] motion-reduce:transition-none`}>
                <span aria-hidden>{i.arte}</span>
                <span className="relative block w-[158px] text-[17px] leading-[1.15] font-semibold tracking-tight">{i.titulo}</span>
                <span className="relative mt-1.5 block w-[142px] text-[13px] leading-[1.35]">{i.texto}</span>
              </Link>
              <button type="button" aria-label={`dispensar ${i.titulo}`} onClick={() => fechar(i.id)} className="absolute top-0.5 right-0.5 grid size-11 place-items-center text-[#2a1a1c] [[data-modo=escuro]_&]:text-white">
                <span className={`grid size-7 place-items-center rounded-full ${folha}`}><svg aria-hidden viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg></span>
              </button>
            </li>
          ))}
        </ul>
        {pode.e ? seta(-1) : null}
        {pode.d ? seta(1) : null}
      </div>
    </section>
  );
}

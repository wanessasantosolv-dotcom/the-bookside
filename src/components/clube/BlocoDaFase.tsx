"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { AjustesDaLeitura, FaseEscolher, FaseFechar, MeuProgresso } from "@/components/clube/Fases";
import { trancadosDe } from "@/components/clube/Mensagem";
import { Pista } from "@/components/clube/Pista";
import type { Membro } from "@/lib/clubes";
import { ehAviso } from "@/lib/conversa";
import { Avatar } from "@/components/social/Pessoas";
import { atividadesDoClube, useConsulta } from "@/lib/social";
import { nomeCurto, useClube, type Fase } from "@/components/clube/Contexto";

/** a estrela de sete pontas do i da marca */
function Estrela({ x, y, r, cor }: { x: number; y: number; r: number; cor: string }) {
  const pontos = Array.from({ length: 14 }, (_, i) => {
    const raio = i % 2 ? r * 0.55 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 7;
    return `${(x + raio * Math.cos(a)).toFixed(1)},${(y + raio * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return <polygon points={pontos} fill={cor} />;
}

const BORDO = "#75132c";
const ROSA = "#ecaabb";
const AZUL = "#8297d1";
const CREME = "#f6f0e5";
const MANTEIGA = "#f1dfa0";

/** cada fase tem cor, ilustração e ícone; "espiar" é o texto de quem abre uma fase que não é a atual */
export const VISUAL: Record<Fase, { nome: string; cor: string; espiar: string; icone: string; arte: ReactNode }> = {
  escolher: {
    nome: "escolhendo",
    cor: "bg-[#f1dfa0] text-[#272725]",
    espiar: "O clube sugere livros e define a próxima leitura",
    icone: "M5 4h4v16H5zM9 4h4v16H9zM14 5l3.8-1 3.2 15-3.8 1z",
    arte: (
      <>
        <rect x="22" y="74" width="104" height="16" rx="3" fill={BORDO} />
        <rect x="34" y="56" width="84" height="18" rx="3" fill={AZUL} />
        <rect x="26" y="41" width="92" height="15" rx="3" fill={ROSA} />
        <rect x="36" y="74" width="5" height="16" fill={MANTEIGA} />
        <rect x="104" y="56" width="5" height="18" fill={MANTEIGA} />
        <rect x="40" y="41" width="5" height="15" fill={BORDO} />
        <Estrela x={74} y={22} r={15} cor={BORDO} />
      </>
    ),
  },
  lendo: {
    nome: "lendo",
    cor: "bg-bordo text-creme",
    espiar: "Cada pessoa lê no seu ritmo e marca a página",
    icone: "M12 6.5C9.5 5 6.5 4.5 3 5v13c3.5-.5 6.5 0 9 1.5 2.5-1.5 5.5-2 9-1.5V5c-3.5-.5-6.5 0-9 1.5zM12 6.5v13",
    arte: (
      <>
        <path d="M74 36C60 25 38 24 18 29v54c20-5 42-4 56 7z" fill={CREME} />
        <path d="M74 36c14-11 36-12 56-7v54c-20-5-42-4-56 7z" fill={ROSA} />
        <path d="M30 43c12-2 23-1 32 3M30 55c12-2 23-1 32 3M30 67c12-2 23-1 32 3" stroke={BORDO} strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <Estrela x={102} y={54} r={15} cor={BORDO} />
      </>
    ),
  },
  encontro: {
    nome: "encontro",
    cor: "bg-[#ecaabb] text-[#272725]",
    espiar: "Dia, hora e lugar para conversar sobre o livro",
    icone: "M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8",
    arte: (
      <>
        <rect x="14" y="80" width="120" height="8" rx="4" fill={BORDO} />
        <path d="M26 48h32v18a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill={CREME} />
        <path d="M58 53h4a7 7 0 0 1 0 15h-5" stroke={CREME} strokeWidth="5" fill="none" />
        <path d="M90 48h32v18a14 14 0 0 1-14 14h-4a14 14 0 0 1-14-14z" fill={AZUL} />
        <path d="M90 53h-4a7 7 0 0 0 0 15h5" stroke={AZUL} strokeWidth="5" fill="none" />
        <Estrela x={74} y={26} r={15} cor={BORDO} />
      </>
    ),
  },
  fechar: {
    nome: "fechando",
    cor: "bg-[#d5dd76] text-[#272725]",
    espiar: "Cada pessoa dá uma nota e conta o que achou",
    icone: "M6 21V4M6 5c4-2.5 8 2.5 12 0v9c-4 2.5-8-2.5-12 0",
    arte: (
      <>
        <rect x="46" y="16" width="56" height="74" rx="5" fill="#59634f" />
        <rect x="46" y="16" width="9" height="74" rx="4" fill="#38252c" />
        <path d="M84 16h10v30l-5-5-5 5z" fill={ROSA} />
        <Estrela x={76} y={64} r={14} cor={MANTEIGA} />
        <Estrela x={24} y={52} r={11} cor={BORDO} />
        <Estrela x={124} y={52} r={11} cor={BORDO} />
      </>
    ),
  },
};

/** O que está acontecendo agora e o que vem depois, com os dados do clube. */
function useFrases(): { agora: string; depois: string } {
  const { fase, lendo, encontro, sugeridos, membros, progresso, fichasDaVez, jeito, modoEncontro, votacao, rodizio, eu } = useClube();
  const total = membros.length;
  const doClube = (id: string) => membros.some((m) => m.usuario_id === id);
  if (fase === "escolher" && jeito === "rodizio") {
    const vez = rodizio.vez;
    const livro = vez ? rodizio.escolhas.get(vez.usuario_id) : undefined;
    const quem = !vez ? "alguém" : vez.usuario_id === eu ? "você" : nomeCurto(vez.pessoa.nome) || "alguém";
    return {
      agora: vez?.usuario_id === eu ? "É a sua vez de escolher" : `É a vez de ${quem}`,
      depois: livro ? `${quem === "você" ? "Você escolheu" : `${quem} escolheu`} ${livro.livro.titulo}` : `Quando ${quem} escolher, a leitura começa`,
    };
  }
  if (fase === "escolher") {
    const n = sugeridos.length;
    return {
      agora: n === 0 ? "Nenhum livro sugerido ainda" : n === 1 ? "1 livro sugerido até agora" : `${n} livros sugeridos até agora`,
      depois: jeito === "votacao" ? (votacao.aberta ? `Votação aberta${votacao.ate ? ` até ${new Date(`${votacao.ate}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "")}` : ""}: quando fechar, a leitura começa` : "Depois, quem organiza abre a votação") : jeito === "sorteio" ? "Depois, a roleta escolhe a leitura" : "Depois, quem organiza escolhe a leitura",
    };
  }
  if (fase === "lendo") {
    const meus = progresso.filter((p) => doClube(p.usuario_id));
    const terminaram = meus.filter((p) => p.status === "terminei").length;
    const comecaram = meus.filter((p) => p.status !== "nao_comecei" || (p.numero ?? 0) > 0).length;
    return {
      agora:
        comecaram === 0
          ? "Ninguém começou ainda"
          : terminaram === total
            ? total === 1 ? "Você terminou o livro" : "Todo mundo terminou o livro"
            : comecaram === terminaram
              ? `${terminaram} de ${total} já ${terminaram === 1 ? "terminou" : "terminaram"}`
              : `${comecaram} de ${total} já ${comecaram === 1 ? "começou" : "começaram"}${terminaram ? ` e ${terminaram} ${terminaram === 1 ? "terminou" : "terminaram"}` : ""}`,
      depois: encontro
        ? `Encontro marcado para ${new Date(encontro.quando).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
        : modoEncontro === "sempre"
          ? terminaram === total ? "Já dá para marcar o encontro" : "Quando der, marquem o encontro para conversar"
          : lendo?.prazo ? "Quando o prazo acabar ou todo mundo terminar, cada pessoa dá a sua nota" : "Quando todo mundo terminar, cada pessoa dá a sua nota",
    };
  }
  if (fase === "encontro") {
    const d = encontro ? new Date(encontro.quando) : null;
    const dia = d?.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) ?? "";
    return {
      agora: d ? `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Encontro marcado",
      depois: "Depois da conversa, cada pessoa dá a sua nota",
    };
  }
  const notas = fichasDaVez.filter((f) => f.nota && doClube(f.autor)).length;
  return {
    agora: notas === 0 ? "Ninguém deu nota ainda" : notas === total ? "Todas as notas chegaram" : `${notas} de ${total} já ${notas === 1 ? "deu" : "deram"} a nota do livro`,
    depois: "Depois, o clube escolhe a próxima leitura",
  };
}

const DIA = 86400000;

/** A barra do meio: quanto do tempo (ou das notas) já foi, com uma legenda curta. */
function useMedida(): { pct: number; legenda: string } | null {
  const { fase, lendo, encontro, membros, fichasDaVez } = useClube();
  if (fase === "lendo" && lendo?.prazo) {
    const ini = Date.parse(lendo.iniciado_em ?? lendo.criado_em);
    const fim = Date.parse(`${lendo.prazo.slice(0, 10)}T23:59:00`);
    const total = Math.max(1, Math.round((fim - ini) / DIA));
    const passou = Math.min(total, Math.max(0, Math.round((Date.now() - ini) / DIA)));
    const faltam = total - passou;
    return { pct: (passou / total) * 100, legenda: faltam <= 0 ? "último dia" : faltam === 1 ? "falta 1 dia" : `faltam ${faltam} dias` };
  }
  if (fase === "encontro" && encontro) {
    const dias = Math.ceil((Date.parse(encontro.quando) - Date.now()) / DIA);
    return { pct: Math.max(8, 100 - dias * 14), legenda: dias <= 0 ? "é hoje" : dias === 1 ? "é amanhã" : `em ${dias} dias` };
  }
  if (fase === "fechar" && membros.length) {
    const notas = fichasDaVez.filter((f) => f.nota && membros.some((m) => m.usuario_id === f.autor)).length;
    return { pct: (notas / membros.length) * 100, legenda: `${notas}/${membros.length} notas` };
  }
  return null;
}

/** O que falta você fazer agora; sem nada pendente, um "tudo certo". */
function useMinhaVez(): { texto: string; alvo: string } | { feito: string } | null {
  const { fase, eu, souMembro, sugeridos, progresso, fichasDaVez, jeito, votacao, encontro, rodizio } = useClube();
  if (!souMembro || !eu) return null;
  if (fase === "escolher") {
    if (jeito === "rodizio") return rodizio.escolhas.has(eu) ? { feito: "Seu livro está escolhido" } : { texto: "Escolher meu livro", alvo: "minha-acao" };
    if (jeito === "votacao" && votacao.aberta) return sugeridos.some((l) => l.votos.some((v) => v.usuario_id === eu)) ? { feito: "Você votou" } : { texto: "Votar", alvo: "minha-acao" };
    return sugeridos.some((l) => l.sugerido_por === eu) ? { feito: "Sua sugestão está lá" } : { texto: "Sugerir livro", alvo: "minha-acao" };
  }
  if (fase === "lendo") {
    const p = progresso.find((x) => x.usuario_id === eu);
    if (p?.status === "terminei") return { feito: "Você terminou" };
    return { texto: p && (p.numero ?? 0) > 0 ? "Marcar página" : "Comecei a ler", alvo: "minha-acao" };
  }
  if (fase === "encontro") return encontro ? { texto: "Vou ou não vou", alvo: "encontro" } : null;
  return fichasDaVez.some((f) => f.autor === eu) ? { feito: "Sua nota foi" } : { texto: "Dar minha nota", alvo: "minha-acao" };
}

function irPara(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  el.querySelector<HTMLElement>("input, textarea, button")?.focus({ preventScroll: true });
}

/**
 * O cartão que encaixa no topo: o livro, onde cada pessoa está e o botão do que
 * é a sua vez. O que ele abre (marcar página, votar, nota…) aparece logo abaixo.
 */
export function BlocoDaFase() {
  const { clube, fase, lendo, membros, progresso, encontro, eu, organizo } = useClube();
  const recados = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  const frases = useFrases();
  const medida = useMedida();
  const vez = useMinhaVez();
  const [aberto, setAberto] = useState(false);
  const [ajustando, setAjustando] = useState(false);
  // links de fora (novidades, bem-vinda) chegam já com o painel aberto
  useEffect(() => {
    if (window.location.hash === "#minha-acao") setAberto(true);
  }, []);
  const livro = fase === "lendo" || fase === "encontro" ? lendo : null;
  const total = livro?.livro.paginas ?? 0;
  const pessoas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const pagina = p?.unidade === "pagina" ? p.numero ?? 0 : 0;
      const pct = p?.status === "terminei" ? 100 : total && pagina ? Math.min(99, Math.round((pagina / total) * 100)) : 0;
      return { id: m.usuario_id, pessoa: m.pessoa, nome: m.usuario_id === eu ? "você" : (nomeCurto(m.pessoa.nome) || "alguém").toLowerCase(), pct, pagina, souEu: m.usuario_id === eu };
    })
    .sort((a, b) => Number(b.id === eu) - Number(a.id === eu) || b.pct - a.pct);
  // onde, na corrida, há recado esperando você
  const guardados = livro && total
    ? trancadosDe((recados.dados ?? []).filter((a) => !ehAviso(a) && a.livro.id === livro.livro.id), eu, progresso.find((p) => p.usuario_id === eu))
    : [];
  const marcas = [...new Set(guardados.map((g) => g.pagina))].map((pagina) => ({ pagina, pct: Math.min(96, Math.round((pagina / total) * 100)) }));
  // a ficha: o que se quer saber do livro sem abrir nada
  const dia = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replaceAll(".", "").replace(" de ", " ");
  const escolheu = livro?.sugerido_por && !livro.livro.historico ? membros.find((m) => m.usuario_id === livro.sugerido_por) : undefined;
  const ficha: [string, string, Membro["pessoa"]?][] = livro
    ? [
        ...(total ? [["páginas", String(total)] as [string, string]] : []),
        ...(escolheu ? [["quem escolheu", escolheu.usuario_id === eu ? "você" : (nomeCurto(escolheu.pessoa.nome) || "alguém").toLowerCase(), escolheu.pessoa] as [string, string, Membro["pessoa"]]] : []),
        livro.prazo ? ["até", dia(livro.prazo)] : ["desde", dia(livro.iniciado_em ?? livro.criado_em)],
      ]
    : [];
  const texto = vez && !("feito" in vez) ? vez.texto.toLowerCase() : "ver detalhes";
  const botao = (
    <button type="button" aria-expanded={fase === "encontro" ? undefined : aberto} onClick={() => (fase === "encontro" ? irPara("encontro") : setAberto((v) => !v))} className="min-h-10 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme">
      {texto}
    </button>
  );
  const feito = vez && "feito" in vez ? <p className="text-[12px] font-semibold text-bordo">{vez.feito} ✓</p> : null;
  return (
    <>
      <section aria-label="lendo agora" className="relative rounded-t-[22px] bg-creme-quente p-3.5">
        {livro ? (
          <>
            {organizo ? (
              <button type="button" aria-expanded={ajustando} aria-label="Ajustes da leitura" onClick={() => setAjustando((v) => !v)} className="absolute top-1.5 right-2 grid size-10 place-items-center text-[20px] leading-none text-cinza">
                ⋯
              </button>
            ) : null}
            <div className="flex gap-4">
              <Link href={`/clubes/${livro.clube_id}/livro/${livro.id}`} aria-label={livro.livro.titulo} className="flex-none">
                <CapaAuto livro={livro.livro} className="h-[144px] w-[96px] rounded-[10px] shadow-md lg:h-[168px] lg:w-[112px]" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="pr-8 text-[12px] text-cinza">{["lendo agora", fase === "encontro" ? "encontro marcado" : medida?.legenda].filter(Boolean).join(" · ")}</p>
                <p style={{ fontStyle: "normal" }} className="nome-do-clube mt-0.5 line-clamp-3 text-[20px] leading-[1.15] text-ameixa lg:text-[23px]">{livro.livro.titulo}</p>
                {livro.livro.autor ? <p className="mt-0.5 truncate text-[13px] text-cinza">{livro.livro.autor}</p> : null}
                <dl className="mt-2.5 flex flex-wrap gap-x-6 gap-y-1.5">
                  {ficha.map(([rotulo, valor, rosto]) => (
                    <div key={rotulo}>
                      <dt className="text-[11px] text-cinza">{rotulo}</dt>
                      <dd className="flex items-center gap-1.5 text-[13px] font-semibold text-tinta">
                        {rosto ? <Avatar pessoa={rosto} tamanho={20} /> : null}
                        {valor}
                      </dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3 flex flex-wrap items-center gap-x-3">
                  {botao}
                  {feito}
                </div>
              </div>
            </div>
            {/* a corridinha: cada pessoa no ponto em que está, a estrela na chegada */}
            <div className="mt-4 border-t border-linha pt-3">
              <Pista corredores={pessoas} marcas={marcas} />
            </div>
            {organizo && ajustando ? <AjustesDaLeitura /> : null}
          </>
        ) : (
          <div className="py-2 text-center">
            <p style={{ fontStyle: "normal" }} className="nome-do-clube text-[21px] leading-tight text-ameixa">{frases.agora}</p>
            <p className="mx-auto mt-1 mb-3 max-w-[36ch] text-[13px] text-cinza">{frases.depois}</p>
            {feito}
            {botao}
          </div>
        )}
        {/* o que o botão abre fica dentro do mesmo cartão, para a conversa não se soltar do livro */}
        {aberto && fase !== "encontro" ? (
          <div id="minha-acao" className="mt-3 scroll-mt-24 space-y-3 border-t border-linha pt-3">
            {fase === "escolher" ? <FaseEscolher /> : null}
            {fase === "lendo" && lendo ? <MeuProgresso l={lendo} /> : null}
            {fase === "fechar" ? <FaseFechar /> : null}
          </div>
        ) : null}
      </section>
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Cadeado } from "@/components/leituras/ConversaLeitura";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import type { MarcoSpoiler } from "@/lib/conversa";

const amarelo = "border-[#d8bc76] bg-[#f1dfa0] text-[#711427]";
const verde = "border-[#bdcbb0] bg-[#e0e8d7] text-[#40543b]";
const cor = (bloqueado: boolean) => bloqueado ? amarelo : verde;
const mensagens = (n: number) => `${n} ${n === 1 ? "mensagem" : "mensagens"}`;
type Escolher = (marco: MarcoSpoiler) => void;

function Icone({ bloqueado }: { bloqueado: boolean }) {
  return bloqueado ? <Cadeado className="size-3.5 shrink-0" /> : <Estrela className="size-3.5 shrink-0" />;
}

/** Marcas no eixo da pista. Páginas próximas viram um grupo clicável, sem etiquetas sobrepostas. */
export function MarcadoresSpoiler({ marcos, total, aoEscolher }: { marcos: MarcoSpoiler[]; total: number; aoEscolher: Escolher }) {
  const [aberto, setAberto] = useState<string | null>(null);
  if (!marcos.length || !total) return null;
  const pos = (p: number) => Math.max(0, Math.min(100, p / total * 100));
  const grupos: { pos: number; itens: MarcoSpoiler[] }[] = [];
  for (const m of marcos) {
    const x = Math.max(9, Math.min(91, pos(m.pagina)));
    const anterior = grupos.at(-1);
    if (anterior && x - anterior.pos < 28) anterior.itens.push(m);
    else grupos.push({ pos: x, itens: [m] });
  }
  return <div className="relative h-[62px]" aria-label="mensagens por página da leitura">
    {marcos.map(m => <span key={`${m.pagina}-${m.bloqueado}`} aria-hidden className={`absolute bottom-0 size-2 -translate-x-1/2 rounded-full border ${m.bloqueado ? "border-[#a88a43] bg-[#f1dfa0]" : "border-[#52664e] bg-[#b5c5a9]"}`} style={{left: `${pos(m.pagina)}%`}} />)}
    {grupos.map(({ pos: x, itens }) => {
      const m = itens[0], temBloqueado = itens.some(i => i.bloqueado);
      const chave = itens.map(i => `${i.pagina}-${i.bloqueado}`).join(",");
      const varios = itens.length > 1;
      const n = itens.reduce((s, i) => s + i.quantas, 0);
      return <div key={chave} className="absolute top-0 flex -translate-x-1/2 flex-col items-center" style={{left: `clamp(34px, ${x}%, calc(100% - 34px))`}}>
        <button type="button" title={itens.map(i => `pág. ${i.pagina}: ${mensagens(i.quantas)} ${i.bloqueado ? "bloqueadas" : "liberadas"}`).join("; ")} aria-expanded={varios ? aberto === chave : undefined} aria-label={varios ? `Ver ${n} mensagens em ${itens.length} marcos` : `Pág. ${m.pagina}, ${mensagens(n)} ${m.bloqueado ? "bloqueadas" : "liberadas"}`} onClick={() => varios ? setAberto(v => v === chave ? null : chave) : aoEscolher(m)} className={`flex min-h-9 items-center gap-1 whitespace-nowrap rounded-lg border px-2 text-[11px] font-bold tabular-nums ${cor(temBloqueado)}`}>
          <Icone bloqueado={temBloqueado} />
          <span className="text-left leading-[1.15]"><span className="block">{n} {n === 1 ? "recado" : "recados"}</span><span className="block font-semibold opacity-80">{varios ? "desde a " : ""}pág. {m.pagina}</span></span>
        </button>
        <span aria-hidden className="h-5 w-px bg-cinza/50" />
        {varios && aberto === chave ? <div className="absolute top-10 z-40 w-36 space-y-1 rounded-xl border border-linha bg-creme-quente p-2 shadow-lg" style={{left: x < 25 ? 0 : undefined, right: x > 75 ? 0 : undefined}}>
          {itens.map(i => <button key={`${i.pagina}-${i.bloqueado}`} type="button" onClick={() => { setAberto(null); aoEscolher(i); }} className={`flex min-h-9 w-full items-center gap-1 rounded-lg border px-2 text-left text-[11px] font-semibold ${cor(i.bloqueado)}`}><Icone bloqueado={i.bloqueado} /> pág. {i.pagina} · {i.quantas}</button>)}
        </div> : null}
      </div>;
    })}
  </div>;
}

/** A faixa fica amarela enquanto há recados guardados, verde ao atravessar um marco. */
export function ResumoSpoiler({ soLiberados, marcos, paginaAtual, chave, aoEscolher }: { /** os bloqueados já aparecem na pista e na conversa */ soLiberados?: boolean;  marcos: MarcoSpoiler[]; paginaAtual: number | null; chave: string; aoEscolher: Escolher }) {
  const anterior = useRef<{ chave: string; pagina: number | null; bloqueados: number[] } | null>(null);
  const [novos, setNovos] = useState<number[]>([]);
  useEffect(() => {
    if (!marcos.length) return;
    const antes = anterior.current;
    if (antes?.chave === chave) {
      const abriu = marcos.filter(m => !m.bloqueado && antes.bloqueados.includes(m.pagina));
      if (abriu.length) setNovos(v => [...new Set([...v, ...abriu.map(m => m.pagina)])]);
      else if (paginaAtual !== null && antes.pagina !== null && paginaAtual < antes.pagina) setNovos([]);
    } else setNovos([]);
    anterior.current = { chave, pagina: paginaAtual, bloqueados: marcos.filter(m => m.bloqueado).map(m => m.pagina) };
  }, [marcos, paginaAtual, chave]);
  const bloqueados = marcos.filter(m => m.bloqueado);
  const liberados = marcos.filter(m => !m.bloqueado);
  const recentes = liberados.filter(m => novos.includes(m.pagina));
  const mostrar = recentes.length ? recentes : !bloqueados.length ? liberados.slice(-1) : bloqueados;
  if (!mostrar.length || (soLiberados && mostrar[0].bloqueado)) return null;
  const alvo = mostrar[0], n = mostrar.reduce((s, m) => s + m.quantas, 0), pendentes = bloqueados.reduce((s, m) => s + m.quantas, 0);
  const faltam = paginaAtual !== null && Number.isFinite(paginaAtual) ? Math.max(0, alvo.pagina - paginaAtual) : null;
  return <div className="mt-2">
    <button type="button" onClick={() => { aoEscolher(alvo); if (!alvo.bloqueado) setNovos([]); }} className={`flex min-h-14 w-full items-center gap-3 rounded-xl border p-3 text-left ${cor(alvo.bloqueado)}`} aria-live="polite">
      <span className={`grid size-9 flex-none place-items-center rounded-full text-[#fffefa] ${alvo.bloqueado ? "bg-[#711427]" : "bg-[#52664e] motion-safe:animate-[pulse_0.7s_ease-out_1]"}`}><Icone bloqueado={alvo.bloqueado} /></span>
      <span className="min-w-0 flex-1"><b className="block text-[13px] leading-tight">{alvo.bloqueado ? `${mensagens(n)} esperando por você` : `${mensagens(n)} ${n === 1 ? "liberada" : "liberadas"}!`}</b><span className="mt-1 block text-[11px] leading-snug">{alvo.bloqueado ? `Próxima: pág. ${alvo.pagina}${faltam !== null ? ` · faltam ${faltam} pág.` : ""}` : recentes.length > 1 ? `Págs. ${recentes.map(m => m.pagina).join(", ")}` : `Pág. ${alvo.pagina} · já pode ler`}</span></span>
      <span className="shrink-0 text-[11px] font-bold underline underline-offset-2">{alvo.bloqueado ? "ver" : "ler agora"}</span>
    </button>
    {!alvo.bloqueado && pendentes ? <p className="mt-2 text-xs text-cinza">{mensagens(pendentes)} ainda bloqueadas · próxima pág. {bloqueados[0].pagina}</p> : null}
  </div>;
}

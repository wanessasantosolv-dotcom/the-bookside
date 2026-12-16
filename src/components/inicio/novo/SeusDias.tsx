"use client";

import { EstrelaCalendario, useEstrela } from "@/components/numeros/MinhaEstrela";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/* Os dias de leitura, com a capa do livro no dia. No celular abre na semana; no computador, no mês. */

const chave = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

export function SeusDias({ sempreMes = false }: { sempreMes?: boolean }) {
  const livros = usePerfil((s) => s.livros);
  const { protegidos } = useEstrela();
  const [aberto, setAberto] = useState(false);
  const [salto, setSalto] = useState(0);
  const mes = sempreMes || aberto;
  const hoje = new Date();
  const ref = new Date(hoje.getFullYear(), hoje.getMonth() + (mes ? salto : 0), 1);

  // só datas registradas: terminar num dia certo ou avançar a leitura nele
  const porDia = useMemo(() => {
    const m = new Map<string, LivroSalvo[]>();
    const por = (k: string, l: LivroSalvo) => {
      const lista = m.get(k) ?? [];
      if (!lista.some((x) => x.id === l.id)) m.set(k, [...lista, l]);
    };
    for (const l of leiturasConcluidas(livros)) if (l.lidoEm && !l.lidoSoAno && !l.lidoSoMes) por(chave(new Date(l.lidoEm)), l);
    for (const l of registrosUnicos(livros)) for (const d of l.diasLeitura ?? []) por(d, l);
    return m;
  }, [livros]);

  const doMes = Array.from({ length: new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate() }, (_, i) => new Date(ref.getFullYear(), ref.getMonth(), i + 1));
  const dias = mes ? doMes : Array.from({ length: 7 }, (_, i) => new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - hoje.getDay() + i));
  const lidos = doMes.filter((d) => porDia.has(chave(d))).length;
  const nome = ref.toLocaleDateString("pt-BR", { month: "long", ...(ref.getFullYear() !== hoje.getFullYear() ? { year: "numeric" } : {}) });
  const seta = "grid size-11 place-items-center text-bordo disabled:opacity-30";

  return (
    <section aria-label="seus dias de leitura" className="rounded-[24px] bg-creme-quente px-3.5 pt-3 pb-3 lg:rounded-[20px] lg:px-3 lg:pt-2">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <div className="min-w-0 pl-1">
          <Titulo>{mes ? nome : "seus dias"}</Titulo>
          {mes ? <p className="text-[13px] text-cinza">{lidos ? `${lidos} ${lidos === 1 ? "dia" : "dias"} de leitura` : "nenhum dia marcado"}</p> : null}
        </div>
        <div className="flex flex-none items-center">
          <EstrelaCalendario />
          {mes ? (
            <>
              <button type="button" aria-label="mês anterior" onClick={() => setSalto((s) => s - 1)} className={seta}>
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
              </button>
              <button type="button" aria-label="próximo mês" disabled={salto >= 0} onClick={() => setSalto((s) => s + 1)} className={seta}>
                <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
              </button>
            </>
          ) : null}
          {sempreMes ? null : (
            <button type="button" aria-expanded={aberto} onClick={() => { setAberto(!aberto); setSalto(0); }} className="h-11 px-1 text-[14px] font-semibold text-bordo">
              {aberto ? "ver a semana" : "ver o mês"}
            </button>
          )}
        </div>
      </div>
      <div className="mt-1 grid grid-cols-7 text-center">
        {SEMANA.map((s) => <span key={s} className="text-[12px] leading-5 text-cinza lg:text-[11px]">{s}</span>)}
        {mes ? Array.from({ length: ref.getDay() }, (_, i) => <span key={`v${i}`} />) : null}
        {dias.map((d) => {
          const lista = porDia.get(chave(d)) ?? [];
          const ehHoje = chave(d) === chave(hoje);
          return (
            <span key={chave(d)} className="grid h-[54px] place-items-center text-[14px] lg:h-[42px] lg:text-[12px] tabular-nums">
              {lista.length ? (
                <Link href={`/livro/${lista[0].id}`} aria-label={`dia ${d.getDate()}: ${lista.map((l) => l.titulo).join(", ")}`} className={`relative block rounded-[3px] ${ehHoje ? "outline-2 outline-offset-2 outline-bordo" : ""}`}>
                  <CapaLivro titulo={lista[0].titulo} capa={lista[0].capa} cor={corDoLivro(lista[0].id)} className="w-[31px] lg:w-[24px] !rounded-[2px] !p-0 !shadow-none [&>span:last-child]:hidden" />
                  {lista.length > 1 ? <span className="absolute -right-2 -bottom-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-bordo px-1 text-[10px] font-semibold text-creme">+{lista.length - 1}</span> : null}
                </Link>
              ) : protegidos.has(chave(d)) ? (
                <span title="Dia protegido pela estrela guardiã" aria-label={`dia ${d.getDate()}: protegido`} className="flex flex-col items-center gap-0.5"><svg aria-hidden viewBox="0 0 32 32" className="size-5" fill="#96BFE4" stroke="#711427" strokeWidth=".7"><polygon points={Array.from({length:14},(_,i)=>{const a=i*Math.PI/7-Math.PI/2,r=i%2===0?15:6;return `${16+Math.cos(a)*r},${16+Math.sin(a)*r}`}).join(" ")}/></svg><span className="text-[10px] text-cinza">{d.getDate()}</span></span>
              ) : ehHoje ? (
                <span className="grid size-8 place-items-center rounded-full bg-bordo lg:size-7 font-semibold text-creme">{d.getDate()}</span>
              ) : (
                <span className={d > hoje ? "text-cinza/70" : "text-cinza"}>{d.getDate()}</span>
              )}
            </span>
          );
        })}
      </div>
    </section>
  );
}

"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { pontosDaEstrela } from "@/components/cadastro/Arte";
import { CapaAuto } from "@/components/CapaAuto";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import type { Celebracao } from "@/lib/celebrar";
import { diaDaData, diasEntre } from "@/lib/datas";
import { concluidasNoAno } from "@/lib/leituras";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { TelaViva } from "./TelaViva";
import css from "./TelaViva.module.css";

const num = (n: number) => n.toLocaleString("pt-BR");
// [esquerda %, alto px, tamanho, giro]: em volta da capa, nunca por cima do botão de fechar
const ESTRELAS = [[24, 30, 12, 10], [36, 58, 8, 30], [57, 22, 18, 12], [70, 46, 10, 40], [86, 24, 13, 20], [92, 84, 8, 0], [80, 108, 18, 25], [95, 150, 11, 8], [84, 186, 9, 35], [77, 238, 14, 15], [93, 262, 17, 28], [5, 104, 10, 14], [16, 134, 15, 32], [7, 182, 8, 5], [19, 212, 12, 22], [6, 258, 18, 18], [20, 292, 9, 40], [88, 316, 10, 12]];
const CORES = ["var(--realce)", "var(--papelzinho)", "var(--festa)"];

function Festa() {
  return (
    <span aria-hidden className={css.festa}>
      {ESTRELAS.map(([x, y, t, r], i) => (
        <svg key={i} viewBox="0 0 24 24" style={{ "--x": `${x}%`, "--y": `${y}px`, "--t": `${t}px`, "--r": `${r}deg`, "--d": `${(i * 53) % 480}ms` } as CSSProperties}>
          <polygon points={pontosDaEstrela(12, 12, 11)} fill={CORES[i % 3]} />
        </svg>
      ))}
    </span>
  );
}

/** terminou um livro: a capa, a nota, o que ele foi no ano e para onde ir depois */
export function Comemoracao({ c, fechar }: { c: Celebracao; fechar: () => void }) {
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const salvo = livros.find((l) => l.id === c.livroId);
  const [livro] = useState(() => ({ id: c.livroId!, titulo: c.titulo, autor: c.autor ?? salvo?.autor ?? "", capa: c.capa || salvo?.capa }));

  const titulo = tituloLimpo(c.titulo);
  const ano = new Date().getFullYear();
  const posicao = diaDaData(salvo?.lidoEm)?.startsWith(`${ano}-`) ? concluidasNoAno(livros, ano).length : 0;
  const frase =
    c.tipo === "meta" ? "meta do ano batida!"
      : c.momento === "coletivo" ? "vocês leram juntos!"
        : c.chamada === "Releitura concluída" ? "mais uma vez com ele!"
          : c.chamada === "Primeira leitura concluída" ? "sua primeira leitura!"
            : "mais um pra estante!";
  const detalhe = c.texto ?? (posicao ? `${titulo} foi ${posicao === 1 ? "o primeiro livro" : `o ${num(posicao)}º livro`} do seu ano` : titulo);
  const exato = salvo?.iniciadoEm && salvo.lidoEm && !salvo.lidoSoAno && !salvo.lidoSoMes;
  const dias = exato ? diasEntre(diaDaData(salvo.iniciadoEm), diaDaData(salvo.lidoEm)) : null;
  const numeros = [
    ...(dias ? [{ v: num(dias), r: dias === 1 ? "dia" : "dias" }] : []),
    ...(salvo?.paginas ? [{ v: num(salvo.paginas), r: "páginas" }] : []),
    ...(c.meta ? [{ v: `${num(c.meta.lidos)} de ${num(c.meta.meta)}`, r: "sua meta" }] : []),
  ];

  return (
    <TelaViva livro={livro} rotulo={`${frase} ${titulo}`} aoFechar={fechar}>
      <Festa />
      <div className="relative my-auto flex flex-col items-center py-4 text-center">
        <CapaAuto livro={livro} className={`${css.chega} w-[clamp(76px,calc(30dvh-92px),148px)] !shadow-[0_20px_34px_-16px_rgba(20,0,10,.75)] [&>span:last-child]:hidden`} />
        {salvo ? <span className={`${css.estrelas} mt-4`}><EstrelasEscolha valor={salvo.nota ?? 0} onMudar={(nota) => editarLivro(salvo, { nota })} rotulo="Sua nota" tamanho={26} /></span> : null}
        <h2 className="mt-3 text-[28px] leading-tight font-semibold tracking-tight">{frase}</h2>
        <p className="mt-2 max-w-[320px] text-[15px] leading-snug [overflow-wrap:anywhere]">{detalhe}</p>
        {numeros.length ? (
          <dl className="mt-6 flex justify-center gap-8">
            {numeros.map((n) => <div key={n.r} className="flex flex-col-reverse"><dt className="mt-1 text-[12px]">{n.r}</dt><dd className="text-[20px] leading-none font-semibold tabular-nums">{n.v}</dd></div>)}
          </dl>
        ) : null}
        {c.conquistas?.length ? <p className={`${css.veu} mt-5 rounded-full px-4 py-2 text-[13px] font-semibold`}>✸ {c.conquistas[0].titulo}</p> : null}
      </div>
      <div className="relative grid flex-none gap-3">
        <Link href={`/story?tipo=terminei&livro=${encodeURIComponent(livro.id)}`} onClick={fechar} data-foco className={`${css.cheio} flex min-h-13 items-center justify-center gap-2 rounded-full text-[15px] font-semibold`}>
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 15V4M8 8l4-4 4 4M5 12v7h14v-7" /></svg>
          compartilhar
        </Link>
        <Link href={`/livro/${encodeURIComponent(livro.id)}/avaliar`} onClick={fechar} className={`${css.veu} flex min-h-13 items-center justify-center gap-2 rounded-full text-[15px] font-semibold`}>
          <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z" /></svg>
          escrever review
        </Link>
      </div>
    </TelaViva>
  );
}

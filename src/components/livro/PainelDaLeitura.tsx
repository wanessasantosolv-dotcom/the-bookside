"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { avisar } from "@/lib/aviso";
import { dataParcial } from "@/lib/estantes";
import { percentualDoLivro, rotuloDoProgresso } from "@/lib/progresso-modelo";
import { EscolherFormato } from "./EscolherFormato";
import type { FormatoLivro, LivroSalvo, StatusLivro } from "@/lib/perfil-store";
import css from "./Livro.module.css";

const dia = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", ...(new Date(iso).getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }) }) : null);
const botao = "flex min-h-12 min-w-0 items-center justify-center gap-2 rounded-full px-4 text-[15px] font-semibold transition-transform duration-150 active:scale-[.97] motion-reduce:transition-none";
const principal = `${botao} ${css.cheio} flex-1`;
const segundo = `${botao} ${css.pilula} flex-none`;
const Tocar = () => <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" className="size-3.5 flex-none"><path d="M7 4.2c0-.8.9-1.3 1.6-.9l12 7.8c.6.4.6 1.4 0 1.8l-12 7.8c-.7.4-1.6 0-1.6-.9z" /></svg>;

/** o momento da leitura num cartão só, com a ação que faz sentido agora */
export function PainelDaLeitura({ livro, status, onMarcar, onReler, onFormato }: { livro: LivroSalvo; status: StatusLivro | null; onFormato: (f: FormatoLivro | undefined) => void; onMarcar: (s: StatusLivro) => void; onReler: () => void }) {
  const p = percentualDoLivro(livro);
  const relendo = status !== "lido" && !!livro.releituras?.length;
  const rotulo = rotuloDoProgresso(livro).replace(/^./, (c) => c.toLowerCase());
  const caixa = (conteudo: ReactNode) => <section aria-label="sua leitura" className={`${css.painel} rounded-3xl p-4`}>{conteudo}</section>;

  const formato = <EscolherFormato rotulo={status === "lendo" ? "como está lendo" : "como leu"} valor={livro.formato} aoMudar={onFormato} ligado={css.pilula} solto="opacity-75" className="mt-3 pl-1" />;

  // ainda sem lista de leitura: as três escolhas à mostra, um toque cada
  if (status === null || status === "tenho") return caixa(
    <div role="group" aria-label="adicionar à estante" className="flex gap-2">
      {([["quero", "quero ler"], ["lendo", "lendo"], ["lido", "já li"]] as const).map(([s, nome], i) => (
        <button key={s} type="button" onClick={() => { onMarcar(s); if (s !== "lido") avisar(`na estante: ${nome}`); }} className={i ? segundo : principal}>{nome}</button>
      ))}
    </div>,
  );

  if (status === "quero") return caixa(<>
    <p className="px-1 text-[13px]">{relendo ? "releitura na sua lista" : "na sua lista"}{livro.adicionadoEm && !relendo ? ` desde ${dia(livro.adicionadoEm)}` : ""}</p>
    <div className="mt-3 flex gap-2">
      <button type="button" onClick={() => onMarcar("lendo")} className={principal}><Tocar />{relendo ? "começar a releitura" : "começar a ler"}</button>
      <button type="button" onClick={() => onMarcar("lido")} className={segundo}>já li</button>
    </div>
  </>);

  if (status === "lido") {
    const quando = dataParcial(livro) ?? dia(livro.lidoEm);
    return caixa(<>
      <div className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[13px]">sua nota</p>
          {livro.nota ? (
            <p className="mt-1 flex items-center gap-2">
              <b className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{livro.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}</b>
              <span className={`text-[17px] leading-none tracking-[1px] ${css.realce}`} aria-hidden>{"★".repeat(Math.floor(livro.nota)) + (livro.nota % 1 >= 0.5 ? "⯪" : "")}</span>
            </p>
          ) : <p className="mt-1 text-[17px] font-semibold">sem nota ainda</p>}
        </div>
        {quando ? <p className="text-right text-[13px]">terminou em<b className="block text-[15px] font-semibold">{quando}</b></p> : null}
      </div>
      {formato}
      <div className="mt-3 flex gap-2">
        <Link href={`/livro/${livro.id}/avaliar`} className={principal}>{livro.resenha || livro.nota ? "minha ficha" : "escrever minha ficha"}</Link>
        <button type="button" onClick={onReler} className={segundo}>reler</button>
      </div>
      {livro.fichaClubesPendente ? <Link href={`/livro/${livro.id}/avaliar`} className="mt-1 flex min-h-11 items-center justify-center text-[13px] font-semibold underline">a ficha não chegou ao clube · tentar de novo</Link> : null}
    </>);
  }

  const parado = status === "pausado" || status === "abandonado";
  return caixa(<>
    <div className="flex items-baseline justify-between gap-3 px-1">
      {p !== null ? <b className="text-[34px] leading-none font-semibold tracking-tight tabular-nums">{p}%</b> : <b className="text-[17px] font-semibold">{relendo ? "relendo agora" : "lendo agora"}</b>}
      <span className="text-right text-[13px]">{parado ? `${status} ${dia(livro.paradoEm ?? livro.atualizadoEm) ? `em ${dia(livro.paradoEm ?? livro.atualizadoEm)}` : ""}` : rotulo}</span>
    </div>
    {p !== null ? (
      <div role="progressbar" aria-label="progresso da leitura" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} className={`${css.trilho} relative mx-2 mt-5 mb-1 h-1 rounded-full`}>
        <span className={`${css.fundoRealce} block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none`} style={{ width: `${p}%` }} />
        <span aria-hidden className={`${css.realce} absolute top-1/2 -translate-1/2`} style={{ left: `${p}%` }}><Estrela className="size-5" /></span>
      </div>
    ) : null}
    {formato}
    <div className="mt-3 flex gap-2">
      {parado ? <>
        <button type="button" onClick={() => onMarcar("lendo")} className={principal}><Tocar />voltar a ler</button>
        <button type="button" onClick={() => onMarcar("lido")} className={segundo}>terminei</button>
      </> : <>
        <Link href={`/livro/${livro.id}/progresso`} className={principal}><Estrela className="size-4" />registrar</Link>
        <Link href={`/foco?livro=${encodeURIComponent(livro.id)}`} className={segundo}><Tocar />foco</Link>
      </>}
    </div>
  </>);
}

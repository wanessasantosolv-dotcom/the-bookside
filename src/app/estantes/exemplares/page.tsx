"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { Voltar } from "@/components/Voltar";
import { EstanteDeCasa } from "@/components/estantes/EstanteDeCasa";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const tra = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONE = "h-[20px] w-[20px] flex-none";
const Casa = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M4 11l8-7 8 7v9H4z M9 20v-6h6v6" /></svg>;
const Dedo = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M9 11V5a1.5 1.5 0 0 1 3 0v5m0-1a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L4 14a1.5 1.5 0 0 1 2.5-1.6L9 15" /></svg>;
const Mao = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M4 15h3l4 2h4a1.5 1.5 0 0 0 0-3h-3 M7 15v5H4v-5 M15 14l4-2a1.5 1.5 0 0 1 1.5 2.5L14 19H8" /><rect x="10" y="3" width="7" height="8" rx="1" /></svg>;
const Volta = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M9 7H5V3 M5.5 7A8 8 0 1 1 4 12" /></svg>;

type Passo = { icone: ReactNode; titulo: string; texto: ReactNode };

const MARCAR: Passo[] = [
  { icone: Casa, titulo: "na página do livro", texto: <>abra o livro e desça até <b className="text-ameixa">meu exemplar</b>. ligue a chavinha de “você tem este livro?”: pronto, ele está na sua casa. não precisa pôr em quero ler nem em outra lista.</> },
  { icone: Dedo, titulo: "direto na estante", texto: <>nas suas estantes, <b className="text-ameixa">aperte e segure a capa</b> e escolha “marcar como meu exemplar”. dá para marcar vários em sequência.</> },
];

const EMPRESTAR: Passo[] = [
  { icone: Mao, titulo: "emprestou para alguém?", texto: <>na página do livro, em <b className="text-ameixa">meu exemplar</b>, toque em “emprestei para alguém” e escreva o nome. o bookside guarda com quem está e desde quando.</> },
  { icone: Volta, titulo: "voltou para casa", texto: <>quando devolverem, toque em <b className="text-ameixa">voltou pra mim</b> e ele sai dos emprestados.</> },
];

function Passos({ itens, inicio = 1 }: { itens: Passo[]; inicio?: number }) {
  return (
    <ol className="mt-3 space-y-2.5">
      {itens.map((p, i) => (
        <li key={p.titulo} className="flex gap-3.5 rounded-[18px] border border-linha bg-creme-quente p-4">
          <span className="font-revista grid size-9 flex-none place-items-center rounded-full bg-bordo text-[17px] text-creme">{i + inicio}</span>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[15.5px] font-bold text-ameixa">{p.titulo}<span className="text-bordo">{p.icone}</span></p>
            <p className="mt-1 text-[14px] leading-snug text-cinza">{p.texto}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

const dia = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" }).replace(".", "");
};

/** explica a estante física: marcar exemplares e controlar empréstimos */
export default function ExemplaresPage() {
  const livros = usePerfil((s) => s.livros);
  const tenho = livros.filter((l) => l.possuido || l.emprestado).length;
  const emprestados = livros.filter((l) => l.emprestado);

  return (
    <AppShell aba="estantes">
      <div className="flex-1 bg-creme">
        <div className="mx-auto max-w-[560px] px-5 pt-2 pb-14 text-ameixa">
          <Voltar padrao="/estantes" rotulo="Estantes" className="inline-flex items-center" />

          <div className="mt-3 overflow-hidden rounded-[24px] bg-[linear-gradient(160deg,#D6DCF2,#B7C2EA)] p-5">
            <EstanteDeCasa />
            <h1 className="font-revista mt-4 text-[29px] leading-[1.08] text-[#3b0716]">sua estante <i className="text-[#75132C]">de verdade</i></h1>
            <p className="mt-2 text-[14.5px] leading-snug text-[#3b0716]/80">marque os livros que você tem em casa (físicos ou e-books) e saiba sempre com quem está cada um que você emprestou.</p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Link href="/estantes/meus-livros" className="rounded-[18px] border border-linha bg-creme-quente p-4">
              <span className="font-revista block text-[30px] leading-none text-bordo">{tenho}</span>
              <span className="mt-1 block text-[13px] font-semibold">{tenho === 1 ? "livro na sua casa" : "livros na sua casa"} ›</span>
            </Link>
            <Link href="/estantes/emprestados" className="rounded-[18px] border border-linha bg-creme-quente p-4">
              <span className="font-revista block text-[30px] leading-none text-bordo">{emprestados.length}</span>
              <span className="mt-1 block text-[13px] font-semibold">{emprestados.length === 1 ? "emprestado" : "emprestados"} ›</span>
            </Link>
          </div>

          <h2 className="font-revista mt-8 text-[21px]">como marcar seu exemplar</h2>
          <Passos itens={MARCAR} />
          <p className="mt-2.5 px-1 text-[13px] text-cinza">os livros marcados aparecem juntos na estante <b className="text-ameixa">meus livros</b>.</p>

          <h2 className="font-revista mt-8 text-[21px]">controle dos emprestados</h2>
          <Passos itens={EMPRESTAR} inicio={3} />
          <p className="mt-2.5 px-1 text-[13px] text-cinza">a estante <b className="text-ameixa">emprestados</b> mostra tudo que está fora de casa, com o nome de quem levou.</p>

          {emprestados.length ? (
            <section aria-label="seus empréstimos" className="mt-6 rounded-[18px] border border-linha bg-creme-quente p-4">
              <p className="text-[13px] font-bold text-bordo">fora de casa agora</p>
              <ul className="mt-2 divide-y divide-linha">
                {emprestados.slice(0, 6).map((l) => (
                  <li key={l.id}>
                    <Link href={`/livro/${encodeURIComponent(l.id)}`} className="flex min-h-11 items-center justify-between gap-3 py-2 text-[14px]">
                      <span className="min-w-0 truncate font-semibold">{tituloLimpo(l.titulo)}</span>
                      <span className="flex-none text-[12.5px] text-cinza">com {l.emprestado!.para}{l.emprestado!.em ? ` · ${dia(l.emprestado!.em)}` : ""}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-8 flex flex-col gap-2.5">
            <Link href="/estantes" className="flex min-h-12 items-center justify-center rounded-full bg-bordo px-6 text-[15px] font-bold text-creme">marcar meus livros</Link>
            <Link href="/estantes/emprestados" className="flex min-h-12 items-center justify-center rounded-full border border-bordo/40 px-6 text-[15px] font-bold text-bordo">ver emprestados</Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

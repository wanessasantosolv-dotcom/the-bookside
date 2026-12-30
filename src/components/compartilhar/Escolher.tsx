"use client";

import { useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { SetaVoltar } from "@/components/Voltar";
import { usePintura } from "@/components/comunidade/cores";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const simples = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const marcado = "outline-[3px] outline-offset-2 outline-bordo outline-solid";

function Cabeca({ antes, destaque, aoVoltar, direita }: { antes: string; destaque: string; aoVoltar: () => void; direita?: React.ReactNode }) {
  return (
    <header className="flex min-h-11 items-center gap-1">
      <button type="button" onClick={aoVoltar} aria-label="voltar" className="-ml-3 grid size-11 flex-none place-items-center rounded-full"><SetaVoltar /></button>
      <h2 className="flex-1 text-[20px] font-semibold tracking-tight">{antes} <em className="font-accent font-normal">{destaque}</em></h2>
      {direita}
    </header>
  );
}

/** qual livro vai na arte: dos mais novos para os antigos */
export function EscolherLivro({ livros, atual, aoEscolher, aoVoltar }: { livros: LivroSalvo[]; atual?: string; aoEscolher: (id: string) => void; aoVoltar: () => void }) {
  const [busca, setBusca] = useState("");
  const [limite, setLimite] = useState(30);
  const termo = simples(busca.trim());
  const achados = termo ? livros.filter((l) => simples(`${l.titulo} ${l.autor}`).includes(termo)) : livros;
  return (
    <>
      <Cabeca antes="qual" destaque="livro?" aoVoltar={aoVoltar} />
      {livros.length > 9 ? <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="procurar livro" placeholder="título ou autoria" className="mt-2 h-11 w-full rounded-full bg-papel px-5 text-[16px] outline-none focus:outline-2 focus:outline-bordo" /> : null}
      <ul className="mt-4 grid grid-cols-3 gap-x-3.5 gap-y-4">
        {achados.slice(0, limite).map((l) => (
          <li key={l.id}>
            <button type="button" aria-pressed={l.id === atual} onClick={() => aoEscolher(l.id)} className="block w-full text-left">
              <span className={`block rounded-[8px] ${l.id === atual ? marcado : ""}`}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full" /></span>
              <span className="mt-2 block truncate text-[12px] font-semibold">{tituloLimpo(l.titulo)}</span>
            </button>
          </li>
        ))}
      </ul>
      {!achados.length ? <p className="py-8 text-center text-[15px] text-cinza">nenhum livro com esse nome.</p> : null}
      {achados.length > limite ? <button type="button" onClick={() => setLimite((n) => n + 30)} className="mt-5 min-h-12 w-full rounded-full bg-papel text-[14px] font-semibold">mostrar mais</button> : null}
    </>
  );
}

export type MesParaEscolher = { chave: string; nome: string; ano: string; livros: LivroSalvo[]; total: number; parcial: boolean };

function CartaoDoMes({ m, on, aoEscolher }: { m: MesParaEscolher; on: boolean; aoEscolher: () => void }) {
  const pintura = usePintura(m.livros[0]);
  return (
    <button type="button" aria-pressed={on} onClick={aoEscolher} style={{ background: "var(--fundo)", color: "var(--tinta)", ...pintura }} className={`rounded-3xl p-4 text-left ${on ? marcado : ""}`}>
      <span className="flex h-[78px]">{m.livros.slice(0, 3).map((l, i) => <CapaLivro key={l.id} titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={`w-[52px] flex-none [&>span:last-child]:hidden ${i ? "-ml-3.5" : ""}`} />)}</span>
      <b className="mt-3 block text-[16px] font-semibold">{m.nome}</b>
      <span className="text-[12.500px]">{m.total} {m.total === 1 ? "livro" : "livros"}{m.parcial ? " até agora" : ""}</span>
    </button>
  );
}

export function EscolherMes({ meses, atual, aoEscolher, aoVoltar }: { meses: MesParaEscolher[]; atual?: string; aoEscolher: (chave: string) => void; aoVoltar: () => void }) {
  const anos = [...new Set(meses.map((m) => m.ano))].sort();
  const [ano, setAno] = useState(atual?.slice(0, 4) ?? anos[anos.length - 1]);
  const i = anos.indexOf(ano);
  const seta = "grid size-11 place-items-center rounded-full disabled:opacity-25";
  return (
    <>
      <Cabeca antes="qual" destaque="mês?" aoVoltar={aoVoltar} direita={
        <div className="-mr-2 flex items-center text-[15px] font-semibold tabular-nums">
          <button type="button" aria-label="ano anterior" disabled={i <= 0} onClick={() => setAno(anos[i - 1])} className={seta}>‹</button>{ano}
          <button type="button" aria-label="próximo ano" disabled={i >= anos.length - 1} onClick={() => setAno(anos[i + 1])} className={seta}>›</button>
        </div>
      } />
      <div className="mt-3 grid grid-cols-2 gap-3">
        {meses.filter((m) => m.ano === ano).map((m) => <CartaoDoMes key={m.chave} m={m} on={m.chave === atual} aoEscolher={() => aoEscolher(m.chave)} />)}
      </div>
    </>
  );
}

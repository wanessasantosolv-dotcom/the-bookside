"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CaraDoClube } from "@/components/clube/CaraDoClube";
import { escolhaDoJeito, modoEncontroDe, useClube, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { EscolherJeito } from "@/components/clube/EscolherJeito";
import { apagarClube, editarClube, tirarMembro } from "@/lib/clubes";

const rotulo = "text-[12px] font-semibold text-cinza";
const campo = "mt-1 block w-full rounded-xl border border-linha bg-creme-quente px-4 py-3 text-[15px] outline-none focus:border-bordo";

function Editar() {
  const { clube, jeito: jeitoAtual, recarregar } = useClube();
  const [jeito, setJeito] = useState<Jeito>(jeitoAtual);
  const [limite, setLimite] = useState<number | null>(clube.limite_sugestoes);
  const [encontros, setEncontros] = useState<ModoEncontro>(modoEncontroDe(clube));
  const [perguntas, setPerguntas] = useState<string[]>(() => [...(clube.perguntas ?? []), "", "", ""].slice(0, 3));
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  async function salvar() {
    setEstado("salvando");
    try {
      await editarClube(clube.id, {
        escolha: escolhaDoJeito(jeito),
        limite_sugestoes: limite,
        metas: { ...((clube.metas as Record<string, unknown> | null) ?? {}), encontros },
        perguntas: perguntas.map((p) => p.trim()).filter(Boolean),
      });
      setEstado("salvo");
      recarregar();
    } catch {
      setEstado("erro");
    }
  }
  return (
    <section aria-label="Funcionamento do clube" className="space-y-6">
      <div>
        <span className={rotulo}>Como escolhem o próximo livro</span>
        <div className="mt-1">
          <EscolherJeito valor={jeito} aoMudar={setJeito} />
        </div>
      </div>
      <div>
        <span className={rotulo}>O clube se encontra?</span>
        <div role="radiogroup" aria-label="O clube se encontra?" className="mt-1 space-y-2">
          {(
            [
              ["as_vezes", "Às vezes", "Dá para marcar um encontro quando quiserem, sem cobrança"],
              ["sempre", "Sempre", "O encontro é uma fase de cada leitura"],
              ["nunca", "Não, só lemos juntos", "Nada de encontro no clube; a conversa acontece aqui"],
            ] as const
          ).map(([id, nome, texto]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={encontros === id}
              onClick={() => setEncontros(id)}
              className={`block w-full rounded-2xl border p-3 text-left ${encontros === id ? "border-bordo bg-rosa-fundo/50" : "border-linha bg-creme-quente"}`}
            >
              <span className="block text-[14px] font-semibold text-tinta">{nome}</span>
              <span className="mt-0.5 block text-[12px] leading-snug text-cinza">{texto}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <span className={rotulo}>Perguntas do clube (opcional)</span>
        <p className="mt-0.5 text-[12px] text-cinza">Até 3 perguntas que entram na ficha de cada leitura.</p>
        <div className="mt-2 space-y-2">
          {perguntas.map((p, i) => (
            <input
              key={i}
              value={p}
              onChange={(e) => setPerguntas(perguntas.map((x, k) => (k === i ? e.target.value.slice(0, 120) : x)))}
              placeholder={["O que você achou do final?", "Que personagem você levaria para um café?", "Esse livro mudou alguma coisa em você?"][i]}
              aria-label={`Pergunta ${i + 1}`}
              className={`${campo} mt-0 placeholder:text-cinza/70`}
            />
          ))}
        </div>
      </div>
      <div>
        <span className={rotulo}>Sugestões por pessoa, por mês</span>
        <div role="group" aria-label="Sugestões por pessoa por mês" className="mt-1 flex flex-wrap gap-2">
          {[null, 1, 2, 3].map((n) => (
            <button
              key={String(n)}
              type="button"
              aria-pressed={limite === n}
              onClick={() => setLimite(n)}
              className={`min-h-10 rounded-pill border px-4 text-[13px] font-semibold ${limite === n ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
            >
              {n === null ? "Sem limite" : n}
            </button>
          ))}
        </div>
      </div>
      <button type="button" disabled={estado === "salvando"} onClick={salvar} className="min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo" : "Salvar funcionamento"}
      </button>
      {estado === "erro" ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </section>
  );
}

function Sair() {
  const { clube, eu } = useClube();
  const router = useRouter();
  const criei = clube.criado_por === eu;
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function confirmar() {
    if (!eu) return;
    setOcupado(true);
    setErro(false);
    try {
      if (criei) await apagarClube(clube.id);
      else await tirarMembro(clube.id, eu);
      router.replace("/comunidade");
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }
  return (
    <section className="mt-10 border-t border-linha pt-5">
      {!certeza ? (
        <button type="button" onClick={() => setCerteza(true)} className="min-h-11 text-[14px] font-semibold text-erro">
          {criei ? "Apagar o clube" : "Sair do clube"}
        </button>
      ) : (
        <div className="rounded-2xl bg-creme-quente p-4">
          <p className="text-[14px] text-tinta">
            {criei
              ? "O clube some para todo mundo, com livros, notas e conversa. Não dá para desfazer."
              : "Você sai do clube. Para voltar, vai precisar de um convite."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={ocupado} onClick={confirmar} className="min-h-11 rounded-pill bg-erro px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
              {ocupado ? "Um momento…" : criei ? "Apagar de vez" : "Sair"}
            </button>
            <button type="button" onClick={() => setCerteza(false)} className="min-h-11 px-4 text-[14px] font-semibold text-cinza">
              Voltar
            </button>
          </div>
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu certo. Tente de novo.</p> : null}
        </div>
      )}
    </section>
  );
}

const ABAS = [
  { id: "identidade", nome: "Identidade", dica: "Nome, fotos e visual", icone: "M12 3a9 9 0 0 0 0 18c1 0 1.5-.7 1.5-1.5 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.8.7-1.5 1.5-1.5H16a5 5 0 0 0 5-5c0-4.2-4-7.8-9-7.8ZM7.5 12h.01M10 7.5h.01M15 7.5h.01" },
  { id: "funcionamento", nome: "Funcionamento", dica: "Escolha, encontros e fichas", icone: "M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" },
] as const;

export default function AjustesPage() {
  const { clube, organizo } = useClube();
  const q = useSearchParams();
  const [aba, setAba] = useState<(typeof ABAS)[number]["id"]>(q.get("aba") === "funcionamento" ? "funcionamento" : "identidade");
  return (
    <div className="mx-auto w-full max-w-[720px] px-6 pt-4 lg:px-0 lg:pt-8">
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[14px] font-semibold text-bordo">
        ← {clube.nome}
      </Link>
      <h1 className="mt-1 font-revista text-[30px] text-ameixa">Ajustes do clube</h1>
      {organizo ? (
        <>
          {/* duas partes bem separadas: como o clube é (identidade) e como ele funciona */}
          <div role="tablist" aria-label="Partes dos ajustes" className="mt-4 mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-linha/60 p-1">
            {ABAS.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                onClick={() => setAba(a.id)}
                className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-left ${aba === a.id ? "bg-creme text-bordo shadow-sm" : "text-cinza"}`}
              >
                <svg aria-hidden viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="flex-none">
                  <path d={a.icone} />
                </svg>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold">{a.nome}</span>
                  <span className="block truncate text-[11.5px] opacity-80">{a.dica}</span>
                </span>
              </button>
            ))}
          </div>
          {aba === "identidade" ? <CaraDoClube /> : <Editar />}
        </>
      ) : (
        <p className="mt-4 text-[14px] text-cinza">Quem organiza o clube cuida do nome, do visual e de como escolhem os livros.</p>
      )}
      <Sair />
    </div>
  );
}

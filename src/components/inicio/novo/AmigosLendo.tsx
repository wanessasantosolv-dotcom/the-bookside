"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { lembrarLivros } from "@/lib/catalogo";
import type { LivroSalvo } from "@/lib/perfil-store";
import { percentualDoLivro } from "@/lib/progresso-pessoal";
import { atividadesDe, lendoEntreAmigas, nomeDe, reacoesDe, reagir, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

/*
 * Quem os amigos estão lendo, numa linha só que se arrasta. Tocar na capa abre
 * as reações ali embaixo; a reação vai para a publicação da pessoa sobre o
 * livro, e ela fica sabendo pelas novidades.
 */

type Leitura = { pessoa: PessoaResumo; livro: LivroSalvo; atividade?: string; minha?: string };
const EMOJIS = ["♥", "😭", "😂", "😮", "🔥"] as const;
const mostrar = (e: string) => (e === "♥" ? "❤️" : e);
const DICA = "bookside-dica-reagir";

export function AmigosLendo() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const lendo = await lendoEntreAmigas();
    lembrarLivros(lendo.map((x) => x.livro));
    // a reação precisa de uma publicação da pessoa sobre o livro
    const comAtividade: Leitura[] = await Promise.all(
      lendo.slice(0, 20).map(async (x) => ({ ...x, atividade: (await atividadesDe(x.pessoa.id).catch(() => [])).find((a) => a.livro.id === x.livro.id)?.id })),
    );
    const { curtidas } = await reacoesDe(comAtividade.map((x) => x.atividade).filter((x): x is string => !!x)).catch(() => ({ curtidas: [] as { atividade_id: string; autor: string; emoji?: string }[] }));
    return comAtividade.map((x) => {
      const c = curtidas.find((c) => c.atividade_id === x.atividade && c.autor === eu);
      return { ...x, minha: c ? c.emoji ?? "♥" : undefined };
    });
  }, [eu]);
  const [escolhas, setEscolhas] = useState<Record<string, string | null>>({});
  const [aberta, setAberta] = useState<string | null>(null);
  const [aviso, setAviso] = useState("");
  const [dica, setDica] = useState(false);
  useEffect(() => {
    try {
      setDica(!localStorage.getItem(DICA));
    } catch {
      /* sem armazenamento: fica sem a dica */
    }
  }, []);
  const verDica = () => {
    setDica(false);
    try {
      localStorage.setItem(DICA, "1");
    } catch {
      /* sem armazenamento */
    }
  };

  const lista = consulta.dados ?? [];
  const minha = (x: Leitura) => (x.pessoa.id in escolhas ? escolhas[x.pessoa.id] ?? undefined : x.minha);
  const escolhida = lista.find((x) => x.pessoa.id === aberta);

  async function escolher(x: Leitura, e: string) {
    if (!x.atividade) return;
    const antes = minha(x);
    const nova = antes === e ? null : e;
    setEscolhas((m) => ({ ...m, [x.pessoa.id]: nova }));
    setAberta(null);
    setAviso("");
    try {
      await reagir(x.atividade, nova);
    } catch {
      setEscolhas((m) => ({ ...m, [x.pessoa.id]: antes ?? null }));
      setAviso("não deu para reagir agora.");
    }
  }

  if (consulta.erro) return null;
  return (
    <section aria-labelledby="amigos-lendo">
      <div className="flex min-h-9 items-center justify-between px-5 lg:px-0">
        <Titulo id="amigos-lendo">amigos lendo</Titulo>
        <Link href="/pessoas" className="flex min-h-9 items-center text-[13px] font-bold text-bordo">ver todos</Link>
      </div>
      {consulta.carregando && !lista.length ? (
        <p role="status" className="h-[132px] px-5 pt-3 text-[14px] text-cinza lg:px-0">Carregando</p>
      ) : lista.length ? (
        <>
          <ul className="mt-1 flex gap-3 overflow-x-auto px-5 pt-1 pb-1 [scrollbar-width:none] lg:px-0">
            {lista.map((x) => {
              const e = minha(x);
              const pct = percentualDoLivro(x.livro);
              const nome = nomeDe(x.pessoa).split(" ")[0];
              return (
                <li key={x.pessoa.id} className="w-[68px] flex-none text-center">
                  <button type="button" aria-expanded={aberta === x.pessoa.id} aria-label={`${nomeDe(x.pessoa)} está lendo ${x.livro.titulo}${e ? `. sua reação: ${mostrar(e)}` : ""}`} onClick={() => { verDica(); setAberta(aberta === x.pessoa.id ? null : x.pessoa.id); }} className="relative block w-full">
                    <CapaAuto livro={x.livro} className={`w-full [&>span:last-child]:hidden ${aberta === x.pessoa.id ? "ring-2 ring-bordo" : ""}`} />
                    {x.atividade ? (
                      <span aria-hidden className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border border-linha bg-creme-quente text-[14px] text-cinza shadow-sm">
                        {e ? mostrar(e) : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></svg>}
                      </span>
                    ) : null}
                  </button>
                  <span className="mt-2 flex justify-center"><Avatar pessoa={x.pessoa} tamanho={22} /></span>
                  <span className="block truncate text-[12px]">{nome}</span>
                  {pct !== null ? <span className="block text-[11px] text-cinza tabular-nums">{Math.round(pct)}%</span> : null}
                </li>
              );
            })}
          </ul>
          {escolhida ? (
            <div className="mx-5 mt-2 rounded-[18px] border border-linha bg-creme-quente p-2 lg:mx-0">
              {escolhida.atividade ? (
                <div role="group" aria-label={`reagir à leitura de ${nomeDe(escolhida.pessoa)}`} className="flex justify-around">
                  {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={minha(escolhida) === e} onClick={() => void escolher(escolhida, e)} className={`size-11 rounded-full text-[22px] ${minha(escolhida) === e ? "bg-papel ring-1 ring-bordo" : ""}`}>{mostrar(e)}</button>)}
                </div>
              ) : null}
              <div className="flex justify-between px-2 text-[13px] font-bold text-bordo">
                <Link href={`/livro/${escolhida.livro.id}`} className="flex min-h-9 min-w-0 items-center truncate">ver {escolhida.livro.titulo}</Link>
                <Link href={escolhida.pessoa.usuario ? `/u/${escolhida.pessoa.usuario}` : "/pessoas"} className="flex min-h-9 flex-none items-center pl-3">perfil</Link>
              </div>
            </div>
          ) : dica ? (
            <p className="px-5 text-[12px] text-cinza lg:px-0">toque num livro para reagir <button type="button" onClick={verDica} className="min-h-9 px-1 font-bold text-bordo">ok</button></p>
          ) : null}
          <p role="status" className="px-5 text-[12px] text-erro lg:px-0">{aviso}</p>
        </>
      ) : (
        <p className="mt-1 px-5 text-[15px] text-cinza lg:px-0">
          Ninguém que você segue está lendo agora. <Link href="/pessoas" className="font-semibold text-bordo">Encontrar pessoas</Link>
        </p>
      )}
    </section>
  );
}

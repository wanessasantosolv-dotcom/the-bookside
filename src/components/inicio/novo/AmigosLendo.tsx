"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { lembrarLivros } from "@/lib/catalogo";
import type { LivroSalvo } from "@/lib/perfil-store";
import { mostrar, PainelReagir, useSegurar } from "@/components/inicio/novo/Reagir";
import { percentualDoLivro } from "@/lib/progresso-pessoal";
import { atividadesDe, lendoEntreAmigas, nomeDe, reacoesDe, reagir, reagirLeitura, minhasReacoesDeLeitura, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";

/*
 * Quem os amigos estão lendo, numa linha só que se arrasta. Segurar a capa abre
 * as reações por cima da tela, como num story: dá para deslizar o dedo até uma e
 * soltar. Um toque simples abre o mesmo painel. A reação vai para a publicação da pessoa sobre o
 * livro (ou, se não houver, para a própria leitura), e ela fica sabendo pelas novidades.
 */

type Leitura = { pessoa: PessoaResumo; livro: LivroSalvo; atividade?: string; minha?: string; /** a reação está guardada na leitura, não numa publicação */ naLeitura?: boolean };
const DICA = "bookside-dica-reagir";

export function AmigosLendo() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const lendo = await lendoEntreAmigas();
    lembrarLivros(lendo.map((x) => x.livro));
    // com publicação sobre o livro, a reação vai nela; sem, vai na leitura
    const comAtividade: Leitura[] = await Promise.all(
      lendo.slice(0, 20).map(async (x) => ({ ...x, atividade: (await atividadesDe(x.pessoa.id).catch(() => [])).find((a) => a.livro.id === x.livro.id)?.id })),
    );
    const { curtidas } = await reacoesDe(comAtividade.map((x) => x.atividade).filter((x): x is string => !!x)).catch(() => ({ curtidas: [] as { atividade_id: string; autor: string; emoji?: string }[] }));
    const nasLeituras = await minhasReacoesDeLeitura(comAtividade.map((x) => x.pessoa.id)).catch(() => []);
    return comAtividade.map((x) => {
      const l = nasLeituras.find((r) => r.dono === x.pessoa.id && r.livro === x.livro.id);
      const c = curtidas.find((c) => c.atividade_id === x.atividade && c.autor === eu);
      return { ...x, minha: l ? l.emoji : c ? c.emoji ?? "♥" : undefined, naLeitura: !!l || !x.atividade };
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

  const segurar = useSegurar((id) => {
    verDica();
    setAberta(id);
  });

  const lista = consulta.dados ?? [];
  const minha = (x: Leitura) => (x.pessoa.id in escolhas ? escolhas[x.pessoa.id] ?? undefined : x.minha);
  const escolhida = lista.find((x) => x.pessoa.id === aberta);

  async function escolher(x: Leitura, e: string) {
    const antes = minha(x);
    const nova = antes === e ? null : e;
    setEscolhas((m) => ({ ...m, [x.pessoa.id]: nova }));
    setAviso("");
    try {
      if (x.naLeitura || !x.atividade) await reagirLeitura(x.pessoa.id, x.livro, nova);
      else await reagir(x.atividade, nova);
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
          <ul className="mt-1 flex gap-3 overflow-x-auto px-5 pt-1 pb-1 [scrollbar-width:none] lg:grid lg:grid-flow-col lg:auto-cols-[calc((100%-60px)/6)] lg:px-0 lg:pt-2 lg:pb-2">
            {lista.map((x) => {
              const e = minha(x);
              const pct = percentualDoLivro(x.livro);
              const nome = nomeDe(x.pessoa).split(" ")[0];
              return (
                <li key={x.pessoa.id} className="w-[68px] flex-none text-center lg:w-auto">
                  <button type="button" aria-expanded={aberta === x.pessoa.id} aria-label={`${nomeDe(x.pessoa)} está lendo ${x.livro.titulo}${e ? `. sua reação: ${mostrar(e)}` : ""}`} {...segurar.alvo(x.pessoa.id)} className="relative block w-full lg:mx-auto lg:w-[96px] select-none [-webkit-touch-callout:none] transition-transform active:scale-95 [&_img]:pointer-events-none">
                    <CapaAuto livro={x.livro} className={`w-full [&>span:last-child]:hidden`} />
                    {e ? (
                      <span aria-hidden className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border border-linha bg-creme-quente text-[14px] text-cinza shadow-sm">
                        {mostrar(e)}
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
          {dica ? (
            <p className="px-5 text-[12px] text-cinza lg:px-0">segure um livro para reagir <button type="button" onClick={verDica} className="min-h-9 px-1 font-bold text-bordo">ok</button></p>
          ) : null}
          {escolhida ? (
            <PainelReagir
              pessoa={escolhida.pessoa}
              livro={escolhida.livro}
              minha={minha(escolhida)}
              segurando={segurar.segurando}
              aoEscolher={(e) => void escolher(escolhida, e)}
              aoFechar={() => setAberta(null)}
            />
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

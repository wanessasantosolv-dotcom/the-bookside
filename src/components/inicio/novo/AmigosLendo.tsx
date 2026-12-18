"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { lembrarLivros } from "@/lib/catalogo";
import type { LivroSalvo } from "@/lib/perfil-store";
import { mostrar, PainelReagir, useSegurar } from "@/components/inicio/novo/Reagir";
import { percentualDoLivro } from "@/lib/progresso-pessoal";
import { lendoEntreAmigas, nomeDe, reagirLeitura, minhasReacoesDeLeitura, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * Quem os amigos estão lendo, numa linha só que se arrasta. Segurar a capa abre
 * as reações por cima da tela, como num story: dá para deslizar o dedo até uma e
 * soltar. Um toque simples abre o mesmo painel. A reação temporária vai para a leitura, separada das publicações.
 */

type Leitura = { pessoa: PessoaResumo; livro: LivroSalvo; atividade?: string; minha?: string; minhaAte?: number; /** a reação está guardada na leitura, não numa publicação */ naLeitura?: boolean };
const DICA = "bookside-dica-reagir";
const chave = (x: Leitura) => `${x.pessoa.id}:${x.livro.id}`;

export function AmigosLendo() {
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const lendo = await lendoEntreAmigas();
    lembrarLivros(lendo.map((x) => x.livro));
    const lista = lendo.slice(0, 20);
    const reacoes = await minhasReacoesDeLeitura(lista.map(x => x.pessoa.id));
    return lista.map(x => {
      const r = reacoes.find(r => r.dono === x.pessoa.id && r.livro === x.livro.id);
      return { ...x, minha: r?.emoji, minhaAte: r ? Date.parse(r.criado_em) + 86_400_000 : undefined };
    });
  }, [eu]);
  const [escolhas, setEscolhas] = useState<Record<string, { emoji: string | null; ate: number }>>({});
  const [agora, setAgora] = useState(() => Date.now());
  const enviando = useRef(new Set<string>());
  const trilho = useRef<HTMLUListElement>(null);
  const recarregar = consulta.recarregar;
  useEffect(() => {
    const atualizar = () => { setAgora(Date.now()); recarregar(); };
    const timer = window.setInterval(atualizar, 60_000);
    const voltar = () => { if (document.visibilityState === "visible") atualizar(); };
    document.addEventListener("visibilitychange", voltar);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", voltar); };
  }, [recarregar]);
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
  useEffect(() => {
    const prazos = [...Object.values(escolhas).map(x => x.ate), ...(consulta.dados ?? []).map(x => x.minhaAte ?? 0)];
    const proximo = Math.min(...prazos.filter(t => t > agora));
    if (!Number.isFinite(proximo)) return;
    const id = window.setTimeout(() => setAgora(Date.now()), Math.max(0, proximo - Date.now()));
    return () => window.clearTimeout(id);
  }, [agora, escolhas, consulta.dados]);
  useEffect(() => {
    if (consulta.carregando || !consulta.dados || consulta.erro) return;
    const dados = consulta.dados;
    setEscolhas(m => {
      const atual = { ...m };
      for (const x of dados) {
        const k = chave(x);
        if (!enviando.current.has(k) && atual[k] && (atual[k].emoji ?? undefined) === x.minha) delete atual[k];
      }
      return Object.keys(atual).length === Object.keys(m).length ? m : atual;
    });
  }, [consulta.dados, consulta.carregando, consulta.erro]);
  const minha = (x: Leitura) => {
    const local = escolhas[chave(x)];
    return local ? (local.ate > agora ? local.emoji ?? undefined : undefined) : (x.minhaAte && x.minhaAte > agora ? x.minha : undefined);
  };
  const escolhida = lista.find((x) => chave(x) === aberta);

  async function escolher(x: Leitura, e: string) {
    const k = chave(x);
    if (enviando.current.has(k)) return;
    enviando.current.add(k);
    const antes = minha(x);
    const nova = antes === e ? null : e;
    setEscolhas((m) => ({ ...m, [k]: { emoji: nova, ate: Date.now() + 86_400_000 } }));
    setAviso("");
    try {
      await reagirLeitura(x.pessoa.id, x.livro, nova);
    } catch {
      setEscolhas(m => { const atual = { ...m }; delete atual[k]; return atual; });
      setAviso("não deu para reagir agora.");
    } finally {
      enviando.current.delete(k);
      recarregar();
    }
  }

  if (consulta.erro) return null;
  return (
    <section aria-labelledby="amigos-lendo">
      <div className="flex min-h-9 items-center justify-between px-5 lg:px-0">
        <Titulo id="amigos-lendo">amigos lendo</Titulo>
        <div className="flex items-center gap-1">
          {lista.length > 4 ? (
            <span className="hidden gap-1 lg:flex">
              <button type="button" aria-label="Ver leituras anteriores" onClick={() => trilho.current?.scrollBy({ left: -trilho.current.clientWidth * 0.8, behavior: "smooth" })} className="grid size-9 place-items-center rounded-full border border-linha text-bordo hover:bg-linha/40">‹</button>
              <button type="button" aria-label="Ver mais leituras" onClick={() => trilho.current?.scrollBy({ left: trilho.current.clientWidth * 0.8, behavior: "smooth" })} className="grid size-9 place-items-center rounded-full border border-linha text-bordo hover:bg-linha/40">›</button>
            </span>
          ) : null}
          <Link href="/amigos-lendo" className="flex min-h-9 items-center px-1 text-[13px] font-bold text-bordo">ver todos</Link>
        </div>
      </div>
      {consulta.carregando && !lista.length ? (
        <Carregamento texto="buscando leituras…" className="h-[132px]" />
      ) : lista.length ? (
        <>
          <ul ref={trilho} className="mt-1 flex snap-x gap-3 overflow-x-auto overscroll-x-contain scroll-smooth px-5 pt-1 pb-1 [scrollbar-width:none] lg:gap-4 lg:px-0 lg:pt-2 lg:pb-2">
            {lista.map((x) => {
              const e = minha(x);
              const pct = percentualDoLivro(x.livro);
              const nome = nomeDe(x.pessoa).split(" ")[0];
              return (
                <li key={chave(x)} className="w-[68px] flex-none text-center lg:w-[94px] xl:w-[100px]">
                  <button type="button" aria-expanded={aberta === chave(x)} aria-label={`${nomeDe(x.pessoa)} está lendo ${tituloLimpo(x.livro.titulo)}${e ? `. sua reação: ${mostrar(e)}` : ""}`} {...segurar.alvo(chave(x))} className="relative block w-full lg:mx-auto select-none [-webkit-touch-callout:none] transition-transform active:scale-95 [&_img]:pointer-events-none">
                    <CapaAuto livro={x.livro} className={`w-full [&>span:last-child]:hidden`} />
                    {e ? (
                      <span aria-hidden className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-full border border-linha bg-creme-quente text-[14px] text-cinza shadow-sm">
                        {mostrar(e)}
                      </span>
                    ) : null}
                  </button>
                  {x.pessoa.usuario ? (
                    <Link href={`/u/${encodeURIComponent(x.pessoa.usuario)}`} aria-label={`ver o perfil de ${nomeDe(x.pessoa)}`} className="mt-1 block min-h-11 rounded-lg pt-1">
                      <span className="flex justify-center"><Avatar pessoa={x.pessoa} tamanho={22} /></span>
                      <span className="mt-1 block truncate text-[12px]">{nome}</span>
                    </Link>
                  ) : (
                    <span className="mt-1 block pt-1">
                      <span className="flex justify-center"><Avatar pessoa={x.pessoa} tamanho={22} /></span>
                      <span className="mt-1 block truncate text-[12px]">{nome}</span>
                    </span>
                  )}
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

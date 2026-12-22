"use client";

import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { OrdemDoRodizio } from "@/components/clube/Fases";
import { Avatar } from "@/components/social/Pessoas";
import { apagarLivroDoClube, ordenarMinhasSugestoes, porPreferencia, sugerir, trocarMinhaSugestao, type LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** botão discreto de sugerir: abre a busca no mesmo lugar */
export function SugerirLivro() {
  const { clube, souMembro, recarregar } = useClube();
  const [buscando, setBuscando] = useState(false);
  if (!souMembro) return null;
  if (!buscando)
    return (
      <button type="button" onClick={() => setBuscando(true)} className="min-h-11 w-full rounded-pill border border-bordo/40 text-[14px] font-semibold text-bordo">
        + sugerir livro
      </button>
    );
  return (
    <BuscarLivro
      rotulo="Sugerir um livro"
      acao="Sugerir"
      aoFechar={() => setBuscando(false)}
      aoEscolher={async (livro) => {
        try {
          await sugerir(clube.id, livro, "");
        } catch {
          throw new Error(clube.limite_sugestoes ? `Cada pessoa pode sugerir ${clube.limite_sugestoes} por mês.` : "Não deu para sugerir agora.");
        }
        setBuscando(false);
        recarregar();
      }}
    />
  );
}

/** na aba leitura: o botão e, no rodízio, os dois próximos livros da fila */
export function SugerirNaLeitura() {
  const { fase, jeito, votacao, rodizio, membros, eu, souMembro } = useClube();
  // na hora de escolher, o cartão da leitura já tem o próprio botão
  if (!souMembro || fase === "escolher" || (jeito === "votacao" && votacao.aberta)) return null;
  const vez = rodizio.vez ? rodizio.ordem.findIndex((m) => m.usuario_id === rodizio.vez?.usuario_id) : 0;
  const proximos = jeito !== "rodizio" ? [] : [...rodizio.ordem.slice(vez), ...rodizio.ordem.slice(0, vez)]
    .flatMap((m) => {
      const livro = rodizio.escolhas.get(m.usuario_id);
      return livro && membros.some((x) => x.usuario_id === m.usuario_id) ? [{ m, livro }] : [];
    })
    .slice(0, 2);
  return (
    <div className="border-b border-linha px-4 py-3 lg:border-t lg:border-b-0">
      <SugerirLivro />
      {proximos.length ? (
        <>
        <p className="mt-3 text-[12px] font-semibold text-bordo">próximos na fila</p>
        <ol aria-label="próximos na fila" className="mt-1">
          {proximos.map(({ m, livro }, i) => (
            <li key={livro.id} className="flex items-center gap-2.5 py-1.5">
              <span aria-hidden className="w-4 text-center text-[12px] font-semibold text-cinza">{i + 1}</span>
              <CapaAuto livro={livro.livro} className="h-11 w-[30px] flex-none rounded-[3px]" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-semibold text-tinta">{tituloLimpo(livro.livro.titulo)}</span>
                <span className="block truncate text-[11px] text-cinza">de {m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario}</span>
              </span>
            </li>
          ))}
        </ol>
        </>
      ) : null}
    </div>
  );
}

/** na estante: um cartão fechado, para os livros já lidos ficarem à vista; aberto, mostra a ordem ou as sugestões */
export function ProximaLeituraDoRodizio() {
  const { rodizio, sugeridos, eu } = useClube();
  const [aberto, setAberto] = useState(false);
  const [aba, setAba] = useState<"ordem" | "sugestoes">("ordem");
  const vez = rodizio.vez;
  // a fila começa por quem está na vez
  const inicio = Math.max(0, rodizio.ordem.findIndex((m) => m.usuario_id === vez?.usuario_id));
  const fila = [...rodizio.ordem.slice(inicio), ...rodizio.ordem.slice(0, inicio)];
  const quem = !vez ? "" : nomeCurto(vez.pessoa.nome) || vez.pessoa.usuario || "alguém";
  const frase = !vez
    ? "veja a ordem de quem escolhe"
    : rodizio.lendo
      ? vez.usuario_id === eu ? "você escolhe depois" : `${quem} escolhe depois`
      : vez.usuario_id === eu ? "é a sua vez de escolher" : `é a vez de ${quem}`;
  return (
    <div className={`overflow-hidden border border-linha bg-creme-quente text-ameixa ${aberto ? "rounded-[26px]" : "rounded-pill"}`}>
      <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="flex min-h-[64px] w-full items-center gap-3 py-2.5 pr-3 pl-3 text-left">
        <span aria-hidden className="flex flex-none -space-x-3">
          {fila.slice(0, 4).map((m, i) => (
            <span key={m.usuario_id} style={{ zIndex: 4 - i }} className={`relative rounded-full ring-2 ${i === 0 ? "ring-bordo" : "ring-creme-quente"}`}>
              <Avatar pessoa={m.pessoa} tamanho={36} />
            </span>
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="font-revista block truncate text-[17px] leading-tight font-semibold">próxima leitura</span>
          <span className="mt-0.5 block truncate text-[12px] font-semibold text-bordo">{frase}</span>
        </span>
        <span aria-hidden className="grid size-9 flex-none place-items-center rounded-full bg-rosa-fundo text-bordo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform motion-reduce:transition-none ${aberto ? "rotate-180" : ""}`}><path d="m6 9 6 6 6-6" /></svg>
        </span>
      </button>
      {aberto ? (
        <div className="space-y-3 border-t border-linha px-4 pt-3 pb-4">
          <div role="group" aria-label="O que ver" className="grid grid-cols-2 gap-1 rounded-pill bg-creme p-1">
            {([["ordem", "ordem do clube"], ["sugestoes", `sugestões · ${sugeridos.length}`]] as const).map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={aba === id} onClick={() => setAba(id)} className={`min-h-10 rounded-pill text-[13px] font-semibold ${aba === id ? "bg-bordo text-creme" : "text-cinza"}`}>{nome}</button>
            ))}
          </div>
          {aba === "ordem" ? <OrdemDoRodizio /> : <SugestoesPorPessoa />}
          <SugerirLivro />
        </div>
      ) : null}
    </div>
  );
}

/** as sugestões separadas por quem sugeriu; cada pessoa ordena só as suas */
function SugestoesPorPessoa() {
  const { clube, sugeridos, membros, eu, recarregar } = useClube();
  const [ordem, setOrdem] = useState<string[] | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  // a indicação com as opções abertas, e o que se está fazendo com ela
  const [opcoes, setOpcoes] = useState<{ id: string; modo: "menu" | "trocar" | "excluir" } | null>(null);

  async function excluir(id: string) {
    setSalvando(true);
    setErro(null);
    try {
      await apagarLivroDoClube(id);
      setOpcoes(null);
      setOrdem(null);
      recarregar();
    } catch {
      setErro("Não deu para excluir agora.");
    } finally {
      setSalvando(false);
    }
  }
  const grupos = [...membros]
    .sort((a, b) => Number(b.usuario_id === eu) - Number(a.usuario_id === eu))
    .map((m) => {
      let livros = sugeridos.filter((l) => l.sugerido_por === m.usuario_id).sort(porPreferencia);
      // a ordem recém-tocada vale na tela enquanto o banco responde
      if (m.usuario_id === eu && ordem) livros = [...livros].sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));
      return { m, livros };
    })
    .filter((g) => g.livros.length);

  async function mover(livros: LivroDoClube[], i: number, para: number) {
    const ids = livros.map((l) => l.id);
    [ids[i], ids[para]] = [ids[para], ids[i]];
    setOrdem(ids);
    setSalvando(true);
    setErro(null);
    try {
      await ordenarMinhasSugestoes(clube.id, ids);
      recarregar();
    } catch {
      setOrdem(null);
      setErro("Não deu para salvar a ordem agora.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div>
      {grupos.length ? null : <p className="py-3 text-[13px] text-cinza">Ninguém sugeriu ainda.</p>}
      {grupos.map(({ m, livros }) => {
        const minhas = m.usuario_id === eu;
        // sem o SQL novo a coluna não existe: aí a lista aparece sem as setas
        const podeOrdenar = minhas && livros.length > 1 && "preferencia" in livros[0];
        const nome = minhas ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém";
        return (
          <section key={m.usuario_id} aria-label={`sugestões de ${nome}`} className="border-t border-linha py-2 first-of-type:border-t-0 first-of-type:pt-0">
            <p className="text-[13px] font-semibold text-tinta">
              {nome}
              {podeOrdenar ? <span className="ml-1.5 text-[11px] font-semibold text-bordo">sua ordem de preferência</span> : null}
            </p>
            <ol>
              {livros.map((l, i) => (
                <li key={l.id} className="py-1.5">
                  <div className="flex items-center gap-2.5">
                  {minhas ? <span aria-hidden className="w-4 text-center text-[12px] font-semibold text-cinza">{i + 1}</span> : null}
                  <CapaAuto livro={l.livro} className="h-12 w-8 flex-none rounded-[3px]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-tinta">{tituloLimpo(l.livro.titulo)}</span>
                    {l.livro.autor ? <span className="block truncate text-[11px] text-cinza">{l.livro.autor}</span> : null}
                  </span>
                  {podeOrdenar ? (
                    <span className="flex flex-none gap-1">
                      {([[-1, "Subir", "m6 15 6-6 6 6"], [1, "Descer", "m6 9 6 6 6-6"]] as const).map(([passo, verbo, desenho]) => (
                        <button key={verbo} type="button" aria-label={`${verbo} ${tituloLimpo(l.livro.titulo)}`} disabled={salvando || i + passo < 0 || i + passo >= livros.length} onClick={() => mover(livros, i, i + passo)} className="grid size-8 place-items-center rounded-full border border-linha text-bordo disabled:opacity-25">
                          <svg aria-hidden width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={desenho} /></svg>
                        </button>
                      ))}
                    </span>
                  ) : null}
                  {minhas ? (
                    <button type="button" aria-label={`Opções de ${tituloLimpo(l.livro.titulo)}`} aria-expanded={opcoes?.id === l.id} onClick={() => setOpcoes(opcoes?.id === l.id ? null : { id: l.id, modo: "menu" })} className="grid size-8 flex-none place-items-center text-[18px] leading-none text-bordo">⋯</button>
                  ) : null}
                  </div>
                  {minhas && opcoes?.id === l.id ? (
                    opcoes.modo === "trocar" ? (
                      <div className="mt-2">
                        <BuscarLivro
                          rotulo="Trocar por outro livro"
                          acao="Trocar"
                          aoFechar={() => setOpcoes(null)}
                          aoEscolher={async (livro) => {
                            try {
                              await trocarMinhaSugestao(l.id, livro);
                            } catch {
                              throw new Error("Não deu para trocar agora.");
                            }
                            setOpcoes(null);
                            recarregar();
                          }}
                        />
                      </div>
                    ) : (
                      <div className="mt-1.5 flex flex-wrap items-center justify-end gap-2 text-[12px] font-semibold">
                        {opcoes.modo === "menu" ? (
                          <>
                            <button type="button" onClick={() => setOpcoes({ id: l.id, modo: "trocar" })} className="min-h-9 rounded-pill border border-linha px-3 text-bordo">trocar livro</button>
                            <button type="button" onClick={() => setOpcoes({ id: l.id, modo: "excluir" })} className="min-h-9 rounded-pill border border-linha px-3 text-erro">excluir</button>
                          </>
                        ) : (
                          <>
                            <span className="text-cinza">excluir esta indicação?</span>
                            <button type="button" onClick={() => setOpcoes(null)} className="min-h-9 rounded-pill border border-linha px-3 text-bordo">cancelar</button>
                            <button type="button" disabled={salvando} onClick={() => excluir(l.id)} className="min-h-9 rounded-pill bg-bordo px-3 text-creme disabled:opacity-50">excluir</button>
                          </>
                        )}
                      </div>
                    )
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        );
      })}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}

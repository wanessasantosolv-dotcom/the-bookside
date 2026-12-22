"use client";

import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { OrdemDoRodizio } from "@/components/clube/Fases";
import { SugerirLivro, SugestoesPorPessoa } from "@/components/clube/Sugestoes";
import { Titulo } from "@/components/ui/Titulo";
import { sugerir, votar, type LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** o que o clube pode ler depois: as sugestões com as capas, o voto (se a votação está aberta) e "sugerir" */
export function ProximoLivro() {
  const { clube, sugeridos, membros, jeito, votacao, eu, souMembro, recarregar } = useClube();
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState(false);
  if (jeito === "rodizio")
    return (
      <section id="proximo" aria-label="o próximo livro" className="mt-3 scroll-mt-24 space-y-3">
        <div className="rounded-[18px] border border-linha bg-creme-quente px-4 py-3">
          <OrdemDoRodizio titulo="Ordem do clube" />
        </div>
        <SugestoesPorPessoa />
        <SugerirLivro />
      </section>
    );
  // com a data da votação vencida, quem organiza começa o mais votado e ninguém mais vota
  const hoje = new Date().toLocaleDateString("sv-SE");
  const aberta = jeito === "votacao" && votacao.aberta && !(votacao.ate && votacao.ate < hoje);
  const quem = (id: string | null) => (!id ? null : id === eu ? "você" : (nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém").toLowerCase());
  async function alternar(l: LivroDoClube) {
    setErro(false);
    await votar(l.id, !l.votos.some((v) => v.usuario_id === eu)).catch(() => setErro(true));
    recarregar();
  }
  return (
    <section id="proximo" aria-label="o próximo livro" className="mt-3 scroll-mt-24 rounded-[22px] bg-creme-quente p-3.5">
      <Titulo>o próximo livro</Titulo>
      {sugeridos.length ? (
        <ul className="mt-3 flex gap-3 overflow-x-auto pb-1">
          {sugeridos.map((l) => {
            const votei = l.votos.some((v) => v.usuario_id === eu);
            const por = quem(l.sugerido_por);
            return (
              <li key={l.id} className="flex w-[92px] flex-none flex-col">
                <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[5px] shadow-sm" />
                <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug font-semibold text-tinta">{tituloLimpo(l.livro.titulo)}</p>
                {por ? <p className="truncate text-[11px] text-cinza">de {por}</p> : null}
                {aberta ? (
                  <button type="button" aria-pressed={votei} aria-label={`${votei ? "Tirar voto de" : "Votar em"} ${tituloLimpo(l.livro.titulo)}`} onClick={() => alternar(l)} className={`mt-auto min-h-9 rounded-pill border text-[12px] font-semibold ${votei ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}>
                    {votei ? "✓ " : "votar · "}{l.votos.length}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-2 text-[13px] text-cinza">Ninguém sugeriu ainda.</p>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para votar agora.</p> : null}
      {!souMembro || aberta ? null : buscando ? (
        <div className="mt-3">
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
        </div>
      ) : (
        <button type="button" onClick={() => setBuscando(true)} className="mt-3 min-h-11 w-full rounded-pill border border-bordo/40 text-[14px] font-semibold text-bordo">
          + sugerir livro
        </button>
      )}
    </section>
  );
}

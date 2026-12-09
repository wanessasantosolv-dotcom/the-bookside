"use client";

import { useCallback, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { ConviteDoClube } from "@/components/clube/ConviteDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { conviteVencido, mudarPapel, novoCodigo, tirarMembro, type Membro } from "@/lib/clubes";

/** em que pé a pessoa está no livro atual */
export function ondeEsta(numero: number | null | undefined, status: string | null | undefined, total: number | null | undefined) {
  if (status === "terminei") return "terminou ★";
  if (!numero) return "não começou";
  return total ? `lendo: ${Math.min(100, Math.round((numero / total) * 100))}%` : `lendo: pág. ${numero}`;
}

export function emOrdem(membros: Membro[], eu: string | null | undefined) {
  // eu primeiro, depois quem organiza
  return [...membros].sort(
    (a, b) => Number(b.usuario_id === eu) - Number(a.usuario_id === eu) || Number(b.papel !== "membro") - Number(a.papel !== "membro") || a.entrou_em.localeCompare(b.entrou_em),
  );
}

export function QuemFazOClube() {
  const { clube, membros, livros, progresso, lendo, eu, organizo, recarregar } = useClube();
  const [aberta, setAberta] = useState<string | null>(null);
  const [convidando, setConvidando] = useState(false);
  const fechar = useCallback(() => setConvidando(false), []);
  const vencido = conviteVencido(clube);
  const escolhida = membros.find((m) => m.usuario_id === aberta);
  const mexivel = (m: Membro) => organizo && m.usuario_id !== eu && m.usuario_id !== clube.criado_por;

  return (
    <section id="membros" className="mt-8 scroll-mt-24 rounded-[22px] bg-rosa-fundo/60 p-5">
      <p className="font-revista text-[22px] text-bordo italic">quem faz o clube</p>
      <ul className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">
        {emOrdem(membros, eu).map((m) => {
          const p = progresso.find((x) => x.usuario_id === m.usuario_id);
          const miolo = (
            <>
              <Avatar pessoa={m.pessoa} tamanho={52} />
              <span className="mt-2 block w-full truncate text-[13px] font-semibold text-ameixa">{m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém"}</span>
              {lendo ? <span className="block w-full truncate text-[11px] text-cinza">{ondeEsta(p?.numero, p?.status, lendo.livro.paginas)}</span> : null}
              {m.papel !== "membro" ? <span className="mt-1 rounded-pill bg-bordo px-2 py-0.5 text-[10px] font-semibold text-creme">{m.papel === "moderadora" ? "modera" : "organiza"}</span> : null}
            </>
          );
          const caixa = "flex h-full w-full flex-col items-center rounded-2xl bg-creme px-2 py-3 text-center";
          return (
            <li key={m.usuario_id}>
              {mexivel(m) ? (
                <button type="button" aria-expanded={aberta === m.usuario_id} onClick={() => setAberta(aberta === m.usuario_id ? null : m.usuario_id)} className={`${caixa} ${aberta === m.usuario_id ? "ring-2 ring-bordo" : ""}`}>
                  {miolo}
                </button>
              ) : (
                <div className={caixa}>{miolo}</div>
              )}
            </li>
          );
        })}
        {!vencido || organizo ? (
          <li>
            <button
              type="button"
              onClick={async () => {
                if (!vencido) return setConvidando(true);
                await novoCodigo(clube.id).catch(() => {});
                recarregar();
              }}
              className="flex h-full min-h-[118px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-bordo/40 px-2 py-3 text-bordo"
            >
              <span aria-hidden className="text-[26px] leading-none">+</span>
              <span className="mt-1 text-[13px] font-semibold">{vencido ? "gerar convite" : "chamar"}</span>
            </button>
          </li>
        ) : null}
      </ul>
      {escolhida ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-[13px] font-semibold text-ameixa">{nomeCurto(escolhida.pessoa.nome) || "esta pessoa"}:</span>
          <button
            type="button"
            onClick={async () => {
              await mudarPapel(clube.id, escolhida.usuario_id, escolhida.papel === "membro" ? "organizadora" : "membro").catch(() => {});
              setAberta(null);
              recarregar();
            }}
            className="min-h-10 rounded-pill border border-bordo/40 bg-creme px-4 text-[13px] font-semibold text-bordo"
          >
            {escolhida.papel === "membro" ? "pode organizar" : "tirar da organização"}
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!window.confirm(`Tirar ${nomeCurto(escolhida.pessoa.nome) || "esta pessoa"} do clube?`)) return;
              await tirarMembro(clube.id, escolhida.usuario_id).catch(() => {});
              setAberta(null);
              recarregar();
            }}
            className="min-h-10 rounded-pill px-4 text-[13px] font-semibold text-erro"
          >
            tirar do clube
          </button>
        </div>
      ) : null}
      {!vencido ? (
        <p className="mt-3 text-center text-[12.5px] text-cinza">
          código do clube <span className="ml-1 font-mono text-[15px] tracking-[.2em] text-bordo">{clube.codigo}</span>
        </p>
      ) : null}
      {convidando ? <ConviteDoClube nome={clube.nome} codigo={clube.codigo} livros={livros} fechar={fechar} /> : null}
    </section>
  );
}

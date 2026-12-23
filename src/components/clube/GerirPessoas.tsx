"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { emOrdem } from "@/components/clube/MembrosDoClube";
import { Avatar } from "@/components/social/Pessoas";
import { cargos, mudarPapel, tirarMembro, type Papel } from "@/lib/clubes";

/* Nos ajustes: quem é moderador, quem ajuda a organizar e quem sai do clube. Vale na hora. */
export function GerirPessoas() {
  const { clube, membros, eu, organizo, recarregar } = useClube();
  const [aberta, setAberta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  // só quem modera muda cargo; o clube nunca fica sem moderador (o banco garante)
  const modero = membros.find((m) => m.usuario_id === eu)?.papel === "moderadora";

  async function fazer(acao: () => Promise<unknown>, falha: string) {
    setOcupado(true);
    setErro("");
    try {
      await acao();
      recarregar();
    } catch {
      setErro(falha);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="rounded-2xl border border-linha bg-creme-quente px-4">
      <ul className="divide-y divide-linha">
        {emOrdem(membros, eu).map((m) => {
          const nome = m.usuario_id === eu ? "você" : m.pessoa.nome || m.pessoa.usuario || "alguém";
          const tiravel = organizo && m.usuario_id !== eu && m.usuario_id !== clube.criado_por;
          const mexivel = modero || tiravel;
          const aberto = aberta === m.usuario_id;
          return (
            <li key={m.usuario_id} className="py-2.5">
              <button type="button" disabled={!mexivel} aria-expanded={mexivel ? aberto : undefined} onClick={() => setAberta(aberto ? null : m.usuario_id)} className="flex min-h-11 w-full items-center gap-3 text-left">
                <Avatar pessoa={m.pessoa} tamanho={36} />
                <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ameixa">{nome}</span>
                {m.papel !== "membro" ? <span className="rounded-pill bg-rosa-fundo px-2.5 py-0.5 text-[11px] font-semibold text-bordo">{cargos.find((c) => c.id === m.papel)?.nome}</span> : null}
                {mexivel ? <span aria-hidden className="w-5 text-center text-bordo">⋯</span> : <span aria-hidden className="w-5" />}
              </button>
              {aberto ? (
                <div className="pt-2 pb-1">
                  {modero ? (
                    <>
                      <div role="radiogroup" aria-label={`Cargo de ${nome}`} className="flex gap-1 rounded-pill bg-linha/60 p-1">
                        {[...cargos].reverse().map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            role="radio"
                            aria-checked={m.papel === c.id}
                            disabled={ocupado}
                            onClick={() => m.papel !== c.id && fazer(() => mudarPapel(clube.id, m.usuario_id, c.id as Papel), "não deu para mudar. o clube precisa de pelo menos um moderador.")}
                            className={`h-10 min-w-0 flex-1 rounded-pill px-2 text-[13px] font-semibold ${m.papel === c.id ? "bg-bordo text-creme" : "text-cinza"}`}
                          >
                            {c.nome}
                          </button>
                        ))}
                      </div>
                      <p className="mt-1.5 text-[12px] text-cinza">{cargos.find((c) => c.id === m.papel)?.descricao}.</p>
                    </>
                  ) : null}
                  {tiravel ? (
                    <button
                      type="button"
                      disabled={ocupado}
                      onClick={async () => (await confirmar(`tirar ${nomeCurto(m.pessoa.nome) || "esta pessoa"} do clube?`, { sim: "tirar do clube", perigo: true })) && fazer(() => tirarMembro(clube.id, m.usuario_id), "não deu para tirar. tente de novo.")}
                      className="min-h-10 text-[13px] font-semibold text-erro"
                    >
                      tirar do clube
                    </button>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {erro ? <p role="alert" className="pb-3 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}

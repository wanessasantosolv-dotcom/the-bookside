"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Carregando, ErroOuFalta } from "@/components/social/Estados";
import { BotaoSeguir, LinhaPessoa } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { buscarPessoas, idsQueSigo, sugestoesDePessoas, useConsulta } from "@/lib/social";

/*
 * A parte de gente da busca. Sem nada digitado, sugere quem seguir.
 * Com `resumo` (aba "tudo"), mostra poucas e some quando não acha ninguém.
 */
export function PessoasDaBusca({ termo, resumo, aoVerTodas }: { termo: string; resumo?: boolean; aoVerTodas: () => void }) {
  const [atraso, setAtraso] = useState(termo);
  useEffect(() => {
    const t = setTimeout(() => setAtraso(termo), 300);
    return () => clearTimeout(t);
  }, [termo]);
  const limpo = atraso.trim().replace(/^@/, "");
  const buscando = limpo.length >= 2;

  const consulta = useConsulta(async () => {
    const [sigo, pessoas] = await Promise.all([
      idsQueSigo(),
      buscando ? buscarPessoas(limpo).then((l) => l.map((p) => ({ ...p, motivo: "" }))) : sugestoesDePessoas(),
    ]);
    return { sigo, pessoas };
  }, [limpo]);

  if (consulta.carregando && !consulta.dados) return resumo ? null : <Carregando texto="procurando pessoas…" linhas={2} />;
  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { sigo, pessoas } = consulta.dados!;
  if (!pessoas.length && resumo) return null;
  const lista = resumo ? pessoas.slice(0, 3) : pessoas;

  return (
    <section className="mt-7" aria-live="polite">
      <Titulo>{buscando ? "as pessoas" : "gente pra seguir"}</Titulo>
      {lista.length ? (
        <ul className={`mt-2 ${consulta.carregando ? "opacity-60" : ""}`}>
          {lista.map((p) => (
            <LinhaPessoa
              key={p.id}
              pessoa={p}
              detalhe={p.motivo || undefined}
              acao={<BotaoSeguir key={`${p.id}-${sigo.has(p.id)}`} id={p.id} seguindo={sigo.has(p.id)} />}
            />
          ))}
        </ul>
      ) : (
        <p className="py-4 text-[14px] text-cinza">{buscando ? "ninguém com esse nome ou @usuário ainda" : "nenhuma sugestão por enquanto"}</p>
      )}
      {pessoas.length > lista.length ? <button type="button" onClick={aoVerTodas} className="min-h-11 text-[13px] font-semibold text-bordo">ver todas as pessoas</button> : null}
      {!buscando ? (
        <Link href="/match" className="mt-3 flex min-h-11 items-center justify-between text-[14px] font-semibold text-bordo">
          leitores parecidos com você <span aria-hidden>→</span>
        </Link>
      ) : null}
    </section>
  );
}

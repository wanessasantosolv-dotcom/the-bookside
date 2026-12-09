"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { fichasComAntigas, fichasDoClube, type Ficha, type LivroDoClube } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import { ranking, useDadosDoClube } from "@/components/clube/Conquistas";
import { Historia } from "@/components/retrospectiva/Historia";
import { telasDoClube } from "@/components/retrospectiva/telas";

const quando = (l: LivroDoClube) => l.encerrado_em ?? l.iniciado_em ?? l.criado_em;

/** A retrospectiva do clube: abre direto nas telas do ano, feitas para passar e compartilhar. */
export default function AnoDoClubePage() {
  const { clube, livros, encontros, membros, eu } = useClube();
  const lidosTodos = useMemo(() => livros.filter((l) => l.estado === "lido" && l.encerrado_em), [livros]);
  // a jornada manda o ano no endereço; sem ele, o ano mais recente com leitura terminada
  const [ano] = useState(() => (typeof window !== "undefined" && Number(new URLSearchParams(location.search).get("ano"))) || (lidosTodos.length ? Math.max(...lidosTodos.map((l) => new Date(l.encerrado_em!).getFullYear())) : new Date().getFullYear()));

  const doAno = lidosTodos.filter((l) => new Date(l.encerrado_em!).getFullYear() === ano).sort((a, b) => quando(a).localeCompare(quando(b)));
  const ids = doAno.map((l) => l.id);
  const fichasDb = useConsulta(() => fichasDoClube(ids), [ids.join()]);
  const fichas: Ficha[] = useMemo(
    () => doAno.flatMap((l) => fichasComAntigas(l, (fichasDb.dados ?? []).filter((f) => f.clube_livro_id === l.id), membros)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fichasDb.dados, ids.join(), membros],
  );

  const notasDe = (id: string) => fichas.filter((f) => f.clube_livro_id === id && f.nota).map((f) => f.nota as number);
  const encontrosDoAno = encontros.filter((e) => new Date(e.quando).getFullYear() === ano && Date.parse(e.quando) <= Date.now());

  // a retrospectiva em telas, igual à pessoal: um assunto por tela
  const d = useDadosDoClube();
  const router = useRouter();
  const telas = useMemo(() => {
    const notas: Record<string, number[]> = {};
    for (const l of doAno) notas[l.id] = notasDe(l.id);
    const linhas = d ? ranking(membros, livros, d, ano) : [];
    return telasDoClube({
      ano,
      clube: clube.nome,
      lidos: doAno.map((l) => ({ id: l.id, titulo: l.livro.titulo, capa: l.livro.capa ?? null, paginas: l.livro.paginas ?? null, mes: new Date(quando(l)).getMonth() })),
      notas,
      encontros: encontrosDoAno.length,
      fichas: fichas.length,
      leitoras: [...linhas].sort((a, b) => b.leituras - a.leituras).map((x) => ({ nome: x.m.usuario_id === eu ? "você" : nomeCurto(x.m.pessoa.nome) || x.m.pessoa.usuario || "alguém", leituras: x.leituras })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, ano, ids.join(), fichas, encontrosDoAno.length, membros]);

  const jornada = `/clubes/${clube.id}/jornada`;
  return <Historia telas={telas} nome={`clube-${ano}`} periodo={`o ${ano} do clube`} vazio={`nenhuma leitura terminada em ${ano}.`} aoFechar={() => router.push(jornada)} />;
}

"use client";

import { useMemo, useState, type ReactNode } from "react";
import { anoDe } from "@/components/clube/Conquistas";
import { useClube } from "@/components/clube/Contexto";
import { useAmados } from "@/components/clube/OQueAmamos";
import { PrateleirasDoClube } from "@/components/clube/PrateleirasDoClube";
import { Recortes, ResumoDaEstante, TrocaDeEstante, type AcaoDoResumo } from "@/components/estantes/CabecaDaEstante";
import type { LivroDoClube } from "@/lib/clubes";
import type { LivroSalvo } from "@/lib/perfil-store";

const limpo = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** se a leitura do clube ainda vai começar, a estante dela diz isso */
export function agendada(l: LivroDoClube | null | undefined) {
  return !!l?.iniciado_em && l.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
}

/** Uma estante aberta do clube: o mesmo topo, os mesmos recortes e as mesmas formas de ver da estante pessoal. */
export function EstanteDoClube({ secao, livros, media, acao, legenda, semLink, vazio, porAno = false, children }: {
  secao: "lidos" | "amados" | "lendo" | "queremos-ler";
  livros: LivroDoClube[];
  /** a nota média que o clube deu a cada livro, quando a estante mostra isso */
  media?: (id: string) => number | null;
  acao?: AcaoDoResumo | null;
  legenda?: (livro: LivroDoClube) => ReactNode;
  semLink?: boolean;
  vazio: string;
  porAno?: boolean;
  children?: ReactNode;
}) {
  const { clube, lendo, lidos, sugeridos } = useClube();
  const amados = useAmados();
  const base = `/clubes/${clube.id}/estante`;
  const estantes = [
    { id: "lidos", nome: "já lemos", n: lidos.length },
    { id: "amados", nome: "mais amados", n: amados.length },
    { id: "lendo", nome: agendada(lendo) ? "leitura agendada" : "estamos lendo", n: lendo ? 1 : 0 },
    { id: "queremos-ler", nome: "queremos ler", n: sugeridos.length },
  ];
  const [ano, setAno] = useState("todos");
  const [buscando, setBuscando] = useState(false);
  const [busca, setBusca] = useState("");
  const anos = useMemo(() => (porAno ? [...new Set(livros.map(anoDe))].sort((a, b) => b - a) : []), [livros, porAno]);
  const doAno = ano === "todos" ? livros : livros.filter((l) => String(anoDe(l)) === ano);
  const termo = limpo(busca.trim());
  const visiveis = termo ? doAno.filter((l) => limpo(`${l.livro.titulo} ${l.livro.autor}`).includes(termo)) : doAno;
  const notas = media ? doAno.flatMap((l) => media(l.id) || []) : [];
  return (
    <div className="min-w-0 font-sans">
      <div className="pt-3 lg:pt-0"><TrocaDeEstante ativa={secao} estantes={estantes} base={base} /></div>
      <div className="mt-3 px-4 lg:px-0">
        <ResumoDaEstante
          nome={estantes.find((e) => e.id === secao)!.nome}
          sub={clube.nome}
          livros={doAno.map((l) => l.livro as LivroSalvo)}
          media={media ? { valor: notas.length ? notas.reduce((t, n) => t + n, 0) / notas.length : null, rotulo: "nossa média" } : null}
          acao={acao}
        />
      </div>
      <div className="mt-3 px-4 lg:px-0">
        {children}
        {anos.length > 1 ? <Recortes valor={ano} onMudar={setAno} opcoes={[{ id: "todos", nome: "todos" }, ...anos.map((a) => ({ id: String(a), nome: String(a) }))]} /> : null}
        {livros.length ? (
          <PrateleirasDoClube livros={visiveis} legenda={legenda} semLink={semLink}
            aoLado={livros.length > 4 ? <button type="button" aria-label="buscar nesta estante" aria-expanded={buscando} onClick={() => { setBuscando((v) => !v); setBusca(""); }} className="ml-auto grid size-11 place-items-center rounded-full text-texto-post"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.500 15.500 5 5" /></svg></button> : null}
            abaixo={<>
              {buscando ? <input autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="buscar nesta estante" placeholder="buscar nesta estante" className="mb-4 h-12 w-full rounded-full bg-papel px-5 text-[16px] text-texto-post" /> : null}
              {visiveis.length ? null : <p className="text-[15px] text-cinza">nenhum livro com esse nome aqui.</p>}
            </>} />
        ) : <p className="mt-4 text-[15px] text-cinza">{vazio}</p>}
      </div>
    </div>
  );
}

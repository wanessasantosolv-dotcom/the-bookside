"use client";

import Link from "next/link";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { BlocoDaFase } from "@/components/clube/BlocoDaFase";
import { ateOnde } from "@/components/clube/Mensagem";
import { Avatar } from "@/components/social/Pessoas";
import { OQueAmamos } from "@/components/clube/PerfilDoClube";
import { ehAviso, marcaDe } from "@/lib/conversa";
import { atividadesDoClube, useConsulta } from "@/lib/social";
import { CartaoEncontro, FaseEscolher, FaseFechar, FaseLendo, NotaPendente, ProximasDoRodizio } from "@/components/clube/Fases";

/** Primeiros passos de quem acabou de criar o clube. Some sozinho quando tudo estiver feito. */
function PrimeirosPassos() {
  const { clube, membros, livros, encontros, organizo, modoEncontro } = useClube();
  if (!organizo) return null;
  // os livros de antes do app não contam como a primeira leitura daqui
  const daqui = livros.filter((l) => !l.livro.historico);
  const passos = [
    { feito: membros.length > 1, nome: "Convidar pessoas", href: `/clubes/${clube.id}/jornada#membros` },
    { feito: daqui.length > 0, nome: "Sugerir ou escolher o primeiro livro" },
    ...(modoEncontro === "sempre" ? [{ feito: encontros.length > 0, nome: "Marcar o primeiro encontro" }] : []),
  ];
  if (passos.every((p) => p.feito) || daqui.some((l) => l.estado === "lido")) return null;
  return (
    <section aria-label="Primeiros passos" className="rounded-2xl bg-rosa-fundo/60 p-5">
      <p className="font-revista text-[20px] text-ameixa">Primeiros passos</p>
      <ol className="mt-3 space-y-2">
        {passos.map((p, i) => (
          <li key={p.nome} className="flex items-center gap-3 text-[14px]">
            <span className={`grid size-6 flex-none place-items-center rounded-full text-[12px] font-semibold ${p.feito ? "bg-bordo text-creme" : "border border-bordo/40 text-bordo"}`}>
              {p.feito ? "✓" : i + 1}
            </span>
            {p.href && !p.feito ? (
              <Link href={p.href} className="font-semibold text-bordo underline-offset-4 hover:underline">
                {p.nome}
              </Link>
            ) : (
              <span className={p.feito ? "text-cinza line-through" : "text-tinta"}>{p.nome}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** a última coisa que dá para ler; o que está à frente vira uma linha pontilhada */
function NoMural() {
  const { clube, membros, progresso, lendo, eu } = useClube();
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  const cheguei = ateOnde(progresso.find((p) => p.usuario_id === eu));
  const daqui = (lista.dados ?? []).filter((a) => !ehAviso(a) && (!lendo || a.livro.id === lendo.livro.id));
  const paginaDe = (a: (typeof daqui)[number]) => {
    const { marca } = marcaDe(a);
    return marca?.tipo === "pagina" ? marca.pagina : null;
  };
  const trancado = (a: (typeof daqui)[number]) => {
    const pagina = paginaDe(a);
    return !!pagina && a.autor !== eu && (cheguei === null || cheguei < pagina);
  };
  const pessoa = (id: string) => membros.find((m) => m.usuario_id === id)?.pessoa;
  const nome = (id: string) => (id === eu ? "você" : nomeCurto(pessoa(id)?.nome) || "alguém");
  const ultimo = daqui.find((a) => !trancado(a));
  const aFrente = daqui.filter(trancado).sort((a, b) => paginaDe(a)! - paginaDe(b)!)[0];
  const href = `/clubes/${clube.id}/conversa`;
  return (
    <section aria-label="no mural">
      <div className="flex min-h-10 items-center justify-between">
        <p className="font-revista text-[18px] text-ameixa italic">no mural</p>
        <Link href={href} className="inline-flex min-h-10 items-center text-[13px] font-semibold text-bordo">ver tudo →</Link>
      </div>
      <div className="space-y-2">
        {ultimo ? (
          <Link href={href} className="flex items-start gap-3 rounded-2xl border border-linha bg-creme-quente p-3.5">
            {pessoa(ultimo.autor) ? <Avatar pessoa={pessoa(ultimo.autor)!} tamanho={34} /> : null}
            <span className="min-w-0 flex-1">
              <span className="block text-[12px] text-cinza">
                <b className="font-semibold text-tinta">{nome(ultimo.autor)}</b>
                {paginaDe(ultimo) ? ` · pág. ${paginaDe(ultimo)}` : ""}
              </span>
              <span className="line-clamp-3 text-[14px] leading-relaxed break-words text-tinta">{marcaDe(ultimo).texto}</span>
            </span>
          </Link>
        ) : null}
        {aFrente ? (
          <Link href={href} className="block rounded-2xl border border-dashed border-bordo/40 p-3.5 text-[13px] text-cinza">
            <b className="font-semibold text-bordo">{nome(aFrente.autor)}</b> deixou um recado · abre quando você chegar na pág. {paginaDe(aFrente)}
          </Link>
        ) : null}
        {lista.dados && !ultimo && !aFrente ? (
          <Link href={href} className="flex min-h-12 items-center justify-center rounded-2xl border border-dashed border-bordo/40 px-4 text-[14px] text-bordo">deixe o primeiro recado</Link>
        ) : null}
      </div>
    </section>
  );
}

export default function ClubePage() {
  const { fase, encontro } = useClube();
  const lendoOuEncontro = fase === "lendo" || fase === "encontro";
  // no computador: o livro ocupa a coluna larga e o resto vai para a lateral
  const lateral = (
    <>
      <PrimeirosPassos />
      {lendoOuEncontro || (fase === "fechar" && !encontro) ? <CartaoEncontro /> : null}
      {fase !== "escolher" ? <ProximasDoRodizio /> : null}
      <LidosSemMim />
    </>
  );
  return (
    <div className="space-y-4 px-6 pt-5 lg:px-0">
      <BlocoDaFase key={fase} />
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5 lg:space-y-0">
        <div className="space-y-4">
          {fase === "escolher" ? (
            <>
              <div id="minha-acao" className="scroll-mt-24">
                <FaseEscolher />
              </div>
              <NotaPendente />
            </>
          ) : lendoOuEncontro ? (
            <FaseLendo />
          ) : (
            <FaseFechar />
          )}
          <OQueAmamos />
          <NoMural />
        </div>
        <aside className="space-y-4 lg:sticky lg:top-[calc(var(--topo)+16px)]">{lateral}</aside>
      </div>
    </div>
  );
}

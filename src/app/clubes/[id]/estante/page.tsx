"use client";

import Link from "next/link";
import { AdicionarLido } from "@/components/clube/Estante";
import { LidosSemMim } from "@/components/clube/LidosSemMim";
import { useAmados, useMediasDoClube } from "@/components/clube/OQueAmamos";
import { useClube } from "@/components/clube/Contexto";
import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** A estante do clube: quanto já leram juntos, os mais amados e as fileiras de cada momento. */
export default function EstantePage() {
  const { clube, lendo, lidos, sugeridos, organizo } = useClube();
  const { media } = useMediasDoClube();
  const amados = useAmados();
  const base = `/clubes/${clube.id}/estante`;
  const paginas = lidos.reduce((t, l) => t + (l.livro.paginas ?? 0), 0);
  const agendado = !!lendo?.iniciado_em && lendo.iniciado_em.slice(0, 10) > new Date().toLocaleDateString("sv-SE");
  const queremos = [...sugeridos].sort((a, b) => a.criado_em.localeCompare(b.criado_em));
  return (
    <div className="min-w-0 space-y-6 px-4 pt-4 lg:px-0">
      <h2 className="sr-only">estante do clube</h2>
      <section aria-label="o que já leram juntos" className={`${lavado.amarelo} overflow-hidden rounded-3xl`}>
        {lidos.length ? (
          <div aria-hidden className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${Math.min(12, Math.max(6, lidos.length))}, 1fr)` }}>
            {lidos.slice(0, 12).map((l) => <CapaAuto key={l.id} livro={l.livro} className="w-full !rounded-none !shadow-none [&>span:last-child]:hidden" />)}
          </div>
        ) : null}
        <div className="flex items-end justify-between gap-3 p-5">
          <p className="text-[15px]"><b className="text-[48px] leading-none font-semibold tracking-tight tabular-nums">{lidos.length}</b> {lidos.length === 1 ? "livro juntos" : "livros juntos"}</p>
          {paginas ? <p className="text-right text-[12px]"><b className="block text-[17px] leading-tight font-semibold tabular-nums">{paginas.toLocaleString("pt-BR")}</b>páginas</p> : null}
        </div>
      </section>
      <div className="empty:hidden"><LidosSemMim /></div>
      {amados.length ? <Fileira nome="os mais amados" href={`${base}/amados`} livros={amados} nota={media} /> : null}
      {lendo ? <Fileira nome={agendado ? "leitura agendada" : "estamos lendo"} href={`${base}/lendo`} livros={[lendo]} /> : null}
      <Fileira nome="já lemos" href={`${base}/lidos`} livros={lidos} vazio="quando terminarem a primeira leitura, ela aparece aqui." />
      {organizo && !lidos.length ? <AdicionarLido /> : null}
      <Fileira nome="queremos ler" href={`${base}/queremos-ler`} livros={queremos} vazio="as próximas histórias começam com uma sugestão." />
    </div>
  );
}

function Fileira({ nome, href, livros, nota, vazio }: { nome: string; href: string; livros: LivroDoClube[]; nota?: (id: string) => number; vazio?: string }) {
  return (
    <section aria-label={nome}>
      <div className="flex items-center justify-between gap-3">
        <Titulo>{nome}</Titulo>
        {livros.length ? <Link href={href} className="flex min-h-11 items-center text-[13px] font-semibold text-bordo">{nota || livros.length === 1 ? "abrir" : `ver os ${livros.length}`}</Link> : null}
      </div>
      {livros.length ? (
        <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] lg:mx-0 lg:px-0">
          {livros.slice(0, 14).map((l) => (
            <li key={l.id} className="w-20 flex-none lg:w-24">
              <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} aria-label={tituloLimpo(l.livro.titulo)} className="block">
                <CapaAuto livro={l.livro} className="aspect-[2/3] w-full [&>span:last-child]:hidden" />
                {nota ? <span className="mt-2 flex items-center gap-1 text-[13px] font-semibold tabular-nums"><Estrela className="size-3 text-bordo" />{nota(l.id).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> : null}
              </Link>
            </li>
          ))}
        </ul>
      ) : vazio ? <p className="mt-1 text-[13px] text-cinza">{vazio}</p> : null}
    </section>
  );
}

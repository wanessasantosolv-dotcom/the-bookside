"use client";

import Link from "next/link";
import { Estrela } from "@/components/numeros/jornada/Pecas";

/*
 * Os recados que ainda estão à frente da sua página: o caminho do livro com um
 * marcador onde cada um espera e, embaixo, as cartas lacradas de cada pessoa.
 */

export type Recado = { id: string; autor: string; pagina: number };

const recados = (n: number) => `${n} ${n === 1 ? "recado" : "recados"}`;

function Caminho({ trancados, minha, total, atualizar }: { trancados: Recado[]; minha: number | null; total: number; atualizar?: string }) {
  const onde = (p: number) => Math.min(94, Math.max(6, (p / total) * 100));
  // marcadores muito próximos viram um só, para os números não se atropelarem
  const marcas: { pagina: number; n: number }[] = [];
  for (const r of [...trancados].sort((a, b) => a.pagina - b.pagina)) {
    const ultima = marcas.at(-1);
    if (ultima && onde(r.pagina) - onde(ultima.pagina) < 13) ultima.n++;
    else marcas.push({ pagina: r.pagina, n: 1 });
  }
  return (
    <div className="rounded-2xl bg-bordo p-5 text-creme">
      <p className="font-revista text-[21px] leading-tight italic">{recados(trancados.length)} à frente</p>
      <div className="relative mt-3 h-[62px]">
        <div aria-hidden className="absolute inset-x-0 top-[34px] h-[3px] rounded-full bg-creme/30" />
        {minha !== null ? (
          <>
            <div aria-hidden className="absolute top-[34px] left-0 h-[3px] rounded-full bg-manteiga" style={{ width: `${onde(minha)}%` }} />
            <span aria-hidden className="absolute top-[26px] -translate-x-1/2 text-manteiga" style={{ left: `${onde(minha)}%` }}><Estrela className="size-[19px]" /></span>
            <span className="absolute top-[46px] -translate-x-1/2 text-[11px]" style={{ left: `${onde(minha)}%` }}>
              você
            </span>
          </>
        ) : null}
        {marcas.map((m) => (
          <span key={m.pagina} className="absolute top-0 -translate-x-1/2" style={{ left: `${onde(m.pagina)}%` }}>
            <span aria-hidden className="grid h-[34px] w-[20px] place-items-start justify-center bg-manteiga pt-1.5 text-[11px] font-bold text-[#75132c] [clip-path:polygon(0_0,100%_0,100%_100%,50%_76%,0_100%)]">
              {m.n}
            </span>
            <span className="absolute top-[46px] left-1/2 -translate-x-1/2 text-[11px] tabular-nums">{m.pagina}</span>
          </span>
        ))}
      </div>
      {atualizar ? (
        <Link href={atualizar} className="mt-3 inline-flex min-h-10 items-center rounded-pill bg-creme px-5 text-[13px] font-semibold text-bordo">
          atualizar progresso
        </Link>
      ) : null}
    </div>
  );
}

/** um envelope pequeno, com o lacre; `marca` é o que vai escrito na cera */
function Envelope({ marca, aberto }: { marca: string; aberto?: boolean }) {
  return (
    <span aria-hidden className="relative block h-[48px] w-[64px] flex-none overflow-hidden rounded-lg border border-linha bg-creme-quente">
      <svg viewBox="0 0 64 28" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[28px] w-full">
        <path d="M0 0H64L32 28Z" className="fill-manteiga" />
      </svg>
      <span className={`absolute top-[14px] left-1/2 grid size-[28px] -translate-x-1/2 place-content-center rounded-full font-revista text-[11px] italic tabular-nums ${aberto ? "border border-dashed border-bordo/50 bg-creme-quente text-bordo" : "bg-bordo text-creme"}`}>{aberto ? <Estrela className="size-4" /> : marca}</span>
    </span>
  );
}

/** a porta da conversa: uma carta, lacrada ou já aberta */
export function Bilhete({ href, titulo, texto, marca, aberto }: { href: string; titulo: string; texto: string; marca: string; aberto?: boolean }) {
  return (
    <Link href={href} className="mt-3 flex items-center gap-3 rounded-2xl border border-linha bg-creme p-3">
      <Envelope marca={marca} aberto={aberto} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-revista text-[17px] leading-snug text-bordo italic">{titulo}</span>
        <span className="block truncate text-[12.5px] text-cinza">{texto}</span>
      </span>
      <span aria-label="abrir a conversa" className="flex-none pr-1 text-[18px] text-bordo">→</span>
    </Link>
  );
}

export function Lacres({ trancados, minha, total, nome, atualizar, abrir }: {
  trancados: Recado[];
  /** a página em que você está; null para quem marca por capítulo */
  minha: number | null;
  total: number;
  nome: (autor: string) => string;
  atualizar?: string;
  /** quem marca por capítulo abre à mão */
  abrir: (ids: string[]) => void;
}) {
  const pessoas = new Map<string, Recado[]>();
  for (const r of [...trancados].sort((a, b) => a.pagina - b.pagina)) pessoas.set(r.autor, [...(pessoas.get(r.autor) ?? []), r]);
  return (
    <div className="space-y-3">
      <Caminho trancados={trancados} minha={minha} total={total} atualizar={atualizar} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {[...pessoas].map(([autor, dela]) => {
          const pagina = dela[0].pagina;
          const proximos = dela.filter((r) => r.pagina === pagina);
          return (
            <li key={autor} className="overflow-hidden rounded-2xl border border-linha bg-creme-quente text-center">
              <div className="relative h-[86px]">
                <svg aria-hidden viewBox="0 0 220 62" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-[62px] w-full">
                  <path d="M0 0H220L110 62Z" className="fill-manteiga" />
                  <path d="M0 0L110 62L220 0" fill="none" className="stroke-bordo/25" vectorEffect="non-scaling-stroke" />
                </svg>
                <span aria-hidden className="absolute top-[36px] left-1/2 grid size-[50px] -translate-x-1/2 place-content-center rounded-full bg-bordo leading-none text-creme ring-1 ring-bordo ring-offset-0">
                  <span className="absolute inset-[4px] rounded-full border border-creme/35" />
                  <span className="text-[9px]">pág.</span>
                  <span className="font-revista text-[14px] italic tabular-nums">{pagina}</span>
                </span>
              </div>
              <div className="px-4 pt-2 pb-4">
                <p className="font-revista text-[19px] leading-snug text-bordo italic">de {nome(autor)}, pra você</p>
                <p className="mt-0.5 text-[12.5px] text-cinza">
                  {recados(dela.length)} · {minha === null ? `abre na pág. ${pagina}` : `faltam ${pagina - minha} ${pagina - minha === 1 ? "página" : "páginas"}`}
                </p>
                {minha === null ? (
                  <button type="button" onClick={() => abrir(proximos.map((r) => r.id))} className="mt-1 min-h-9 text-[13px] font-semibold text-bordo underline underline-offset-4">
                    já passei da pág. {pagina}
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

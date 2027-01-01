"use client";

import { useCorDaCapa } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import { MESES } from "@/lib/jornada";
import type { LivroSalvo } from "@/lib/perfil-store";
import { contar, mesDe } from "./Pecas";

const LARGURAS = [84, 92, 100];
/** a largura vem do próprio livro, então a pilha não muda de uma visita para outra */
const larguraDe = (l: LivroSalvo) => LARGURAS[[...l.id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 997, 7) % LARGURAS.length];

function Deitado({ l, altura }: { l: LivroSalvo; altura: number }) {
  const cor = useCorDaCapa(l.oculto ? undefined : l.capa) ?? corDoLivro(l.id);
  return <span className="block" style={{ width: `${larguraDe(l)}%`, height: altura, borderRadius: Math.min(4, altura / 2), background: `color-mix(in srgb, ${cor} 60%, #fff3dc)` }} />;
}

/** o ano em pilhas: cada livro deitado no mês em que terminou, na cor clareada da própria capa */
export function PilhasDoAno({ livros }: { livros: LivroSalvo[] }) {
  const meses = MESES.map((_, m) => livros.filter((l) => mesDe(l) === m).reverse());
  const maior = Math.max(...meses.map((m) => m.length));
  const semMes = livros.length - meses.reduce((t, m) => t + m.length, 0);
  if (!maior) return null;
  // mês muito cheio: os livros afinam para a pilha caber
  const vao = maior > 8 ? 2 : 3;
  const altura = Math.max(3, Math.min(13, (120 - vao * maior) / maior));
  return (
    <span aria-hidden className="block">
      <span className="flex items-end gap-[5px] lg:gap-4">
        {meses.map((ls, m) => (
          <span key={m} className="flex min-w-0 flex-1 flex-col-reverse items-center" style={{ gap: vao }}>
            <span className={`pt-1 text-[10px] min-[360px]:text-[11px] lg:text-[13px] ${ls.length ? "" : "opacity-50"}`}>{MESES[m].slice(0, 3).toLowerCase()}</span>
            {ls.map((l, i) => <Deitado key={`${l.id}-${i}`} l={l} altura={altura} />)}
          </span>
        ))}
      </span>
      {semMes ? <span className="mt-3 block text-[13px]">mais {contar(semMes)} sem mês marcado</span> : null}
    </span>
  );
}

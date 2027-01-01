"use client";

import { useCorDaCapa } from "@/lib/corDaCapa";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";

const CABEM = 18;
const FILEIRAS = 3;
/** a altura vem do próprio livro, então ela não muda de uma visita para outra */
const alturaDe = (l: LivroSalvo) => 74 + ([...l.id].reduce((t, c) => (t * 31 + c.charCodeAt(0)) % 997, 7) % 27);

function Lombada({ l }: { l: LivroSalvo }) {
  const cor = useCorDaCapa(l.oculto ? undefined : l.capa) ?? corDoLivro(l.id);
  return <span className="block min-w-0 max-w-[22px] flex-1 rounded-t-[4px] border-t-[6px] border-white/35 bg-clip-padding lg:max-w-[26px]" style={{ height: `${alturaDe(l)}%`, background: `linear-gradient(90deg, rgba(255,255,255,.16), transparent 30%, rgba(0,0,0,.12)) , ${cor}` }} />;
}
function Fileira({ livros }: { livros: LivroSalvo[] }) {
  return <span className="block"><span className="flex h-[104px] items-end gap-[2px] px-1 lg:h-[150px]">{livros.map((l, i) => <Lombada key={`${l.id}-${i}`} l={l} />)}</span><span className="block h-[7px] rounded-[3px] bg-[#8a5636] shadow-[0_6px_10px_-6px_rgba(74,29,12,.5)]" /></span>;
}

/** cada livro do ano é uma lombada na cor da própria capa, de pé na prateleira */
export function Lombadas({ livros }: { livros: LivroSalvo[] }) {
  const mostra = livros.slice(0, CABEM * FILEIRAS), sobra = livros.length - mostra.length;
  const fileiras = Array.from({ length: Math.ceil(mostra.length / CABEM) }, (_, i) => mostra.slice(i * CABEM, (i + 1) * CABEM));
  return (
    <span aria-hidden className="block">
      <span className="grid gap-4 lg:hidden">{fileiras.map((f, i) => <Fileira key={i} livros={f} />)}</span>
      <span className="hidden lg:block"><Fileira livros={mostra} /></span>
      {sobra > 0 ? <span className="mt-2 block text-right text-[13px]">e mais {sobra}</span> : null}
    </span>
  );
}

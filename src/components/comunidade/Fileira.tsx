"use client";

import Link from "next/link";
import { CapaAuto } from "@/components/CapaAuto";
import { Etiqueta } from "@/components/comunidade/Selo";
import { Avatar } from "@/components/social/Pessoas";
import { nomeDe, type Atividade, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

const MOVIMENTOS = ["comecou", "progresso", "terminou", "quer"];
/** começou, andou, terminou ou quer ler, sem nota, texto nem conversa: cabe numa capa da fileira */
export function ehMovimento(a: Atividade, respostas: number) {
  return MOVIMENTOS.includes(a.tipo) && !respostas && !a.nota && !a.livro.id.startsWith("encontro-") && (a.tipo === "progresso" || !a.texto?.trim());
}

function rotulo(a: Atividade) {
  if (a.tipo === "comecou") return "abriu";
  if (a.tipo !== "progresso") return undefined;
  const [pagina, total] = (a.texto ?? "").split("/").map(Number);
  return total ? `${Math.min(100, Math.round((pagina / total) * 100))}%` : pagina ? `p. ${pagina}` : "lendo";
}

/** quem está lendo agora: a capa, a pessoa e a tag do que aconteceu; tocar abre a publicação */
export function Fileira({ lista, pessoas, eu, aoAbrir }: { lista: Atividade[]; pessoas: Map<string, PessoaResumo>; eu: string | null; aoAbrir: (id: string) => void }) {
  if (!lista.length) return null;
  return (
    <section aria-label="leituras de agora">
      <ul className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none] lg:-mx-8 lg:scroll-px-8 lg:px-8 [&::-webkit-scrollbar]:hidden">
        {lista.map((a) => {
          const pessoa = pessoas.get(a.autor) ?? null;
          const nome = a.autor === eu ? "você" : nomeDe(pessoa).split(" ")[0];
          return (
            <li key={a.id} id={ehMovimento(a, a.comentarios[0]?.count ?? 0) ? `publicacao-${a.id}` : undefined} className="flex-none snap-start">
              <Link href={`/atividade/${a.id}?de=comunidade`} onClick={() => aoAbrir(a.id)} aria-label={`${nome}: ${tituloLimpo(a.livro.titulo)}`} className="flex w-[104px] flex-col items-center rounded-2xl bg-creme-quente px-1 pt-3 pb-2 transition-transform duration-150 active:scale-[.97] motion-reduce:transition-none">
                <span className="relative">
                  <CapaAuto livro={a.livro} className="w-14 [&>span:last-child]:hidden" />
                  <span className="absolute -right-3 -bottom-2 rounded-full border-2 border-creme-quente"><Avatar pessoa={pessoa} tamanho={26} /></span>
                </span>
                <span className="mt-3 max-w-full truncate text-[12px] font-semibold">{nome}</span>
                <span className="mt-1"><Etiqueta a={a} nome={rotulo(a)} pequena /></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

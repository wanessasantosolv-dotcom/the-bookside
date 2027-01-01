import Link from "next/link";
import { CapaLivro } from "@/components/CapaLivro";
import { Estrela, tituloLimpo } from "@/components/numeros/jornada/Pecas";
import lavado from "@/components/ui/Lavado.module.css";
import { corDoLivro } from "@/lib/cores";
import type { LivroSalvo } from "@/lib/perfil-store";

/** a chamada da retrospectiva, do mês ou do ano: as capas em leque saindo da borda */
export function CartaoRetro({ href, periodo, livros, aoAbrir, aoFechar, grande = false, cor = "amarelo", className = "" }: {
  href: string;
  /** "dezembro" ou "2026" */
  periodo: string;
  livros: Pick<LivroSalvo, "id" | "titulo" | "capa" | "oculto">[];
  aoAbrir?: () => void;
  aoFechar?: () => void;
  grande?: boolean;
  cor?: "amarelo" | "rosa";
  className?: string;
}) {
  const capas = livros.filter((l) => !l.oculto).slice(0, 3);
  // a primeira fica no meio, na frente
  const lugar = ["z-10", "order-first -mr-[26px] translate-y-3 -rotate-[9deg]", "-ml-[26px] translate-y-3 rotate-[9deg] max-[374px]:hidden"];
  return (
    <div className={`${lavado[cor]} relative min-w-0 overflow-hidden rounded-3xl ${className}`}>
      <Link href={href} onClick={aoAbrir} aria-label={`Ver retrospectiva: seu ${periodo} em livros`} className={`group flex flex-col justify-between rounded-3xl p-5 focus-visible:-outline-offset-2 ${grande ? "min-h-52 lg:min-h-72 lg:p-8" : "min-h-[152px]"}`}>
        <span className={`relative z-20 block font-semibold tracking-[-.04em] ${grande ? "text-[30px] lg:text-[40px]" : "text-[23px]"}`}><span className="block leading-[1.08]">seu {periodo}</span><i className="font-accent block text-[1.14em] leading-[1.1] font-normal tracking-[-.02em]">em livros</i></span>
        <span className="relative z-20 flex items-center gap-1.5 text-[13px] font-semibold"><Estrela className="size-3.5 flex-none" />ver retrospectiva</span>
        <span aria-hidden className={`absolute flex items-start transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none ${grande ? "top-[84px] right-4 lg:top-16 lg:right-10" : "top-[56px] right-5"}`}>
          {capas.map((l, i) => <span key={l.id} className={`flex-none ${grande ? "w-[76px] lg:w-36" : "w-[66px]"} ${lugar[i]}`}><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-full !shadow-[0_14px_24px_-12px_rgba(43,20,26,.55)] [&>span:last-child]:hidden" /></span>)}
        </span>
      </Link>
      {aoFechar ? <button type="button" aria-label="Fechar o aviso da retrospectiva" onClick={aoFechar} className="absolute top-0.5 right-0.5 z-20 grid size-11 place-items-center rounded-full text-[20px] opacity-65 hover:opacity-100">×</button> : null}
    </div>
  );
}

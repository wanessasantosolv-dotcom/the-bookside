import { CapaAuto } from "@/components/CapaAuto";
import type { LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

/**
 * O livro escolhido pelo clube, igual em todos os jeitos de escolher (votação, sorteio, rodízio, direto):
 * legenda, capa com estrelinhas, título em itálico, autor e um selo com o detalhe da escolha.
 * Não tem fundo próprio: herda a cor da moldura em que está.
 */
export function RevelacaoDoLivro({ livro, legenda = "o livro do clube é", selo }: { livro: LivroDoClube["livro"]; legenda?: string; selo?: string | null }) {
  return (
    <div className="text-center">
      <p className="text-[12px] font-bold tracking-[.14em] uppercase opacity-70">{legenda}</p>
      <div className="relative mx-auto mt-4 w-[132px]">
        <span aria-hidden className="absolute -left-10 top-3 text-[34px] text-[#75132C] opacity-70">✦</span>
        <span aria-hidden className="absolute -top-4 right-[-26px] text-[20px] text-[#75132C] opacity-60">✧</span>
        <span aria-hidden className="absolute -right-11 bottom-6 text-[28px] text-[#75132C] opacity-70">✦</span>
        <CapaAuto livro={livro} className="w-full rotate-[-2deg] rounded-[5px] shadow-[0_16px_30px_#75132c55]" />
      </div>
      <h2 className="mx-auto mt-5 max-w-[320px] break-words font-revista text-[30px] leading-[1.05] italic">{tituloLimpo(livro.titulo)}</h2>
      {livro.autor ? <p className="mt-1 text-[13px] opacity-75">{livro.autor}</p> : null}
      {selo ? <p className="mt-3 inline-flex rounded-full bg-[#75132C] px-4 py-1.5 text-[13px] font-semibold text-[#FBF2E6]">{selo}</p> : null}
    </div>
  );
}

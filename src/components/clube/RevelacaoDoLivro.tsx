import { CapaAuto } from "@/components/CapaAuto";
import { Estrela } from "@/components/numeros/jornada/Pecas";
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
      <p className="text-[15px]">{legenda}</p>
      <div className="relative mx-auto mt-5 w-[164px]">
        <Estrela className="absolute -top-4 -left-7 z-10 size-11 text-[#f3c65c]" />
        <Estrela className="absolute top-[42%] -right-6 z-10 size-7" />
        <Estrela className="absolute bottom-6 -left-5 z-10 size-5 text-[#fffdf8]" />
        <CapaAuto livro={livro} className="w-full !rounded-xl shadow-[0_30px_44px_-24px_rgba(20,10,20,.75)]" />
      </div>
      <h2 className="mx-auto mt-6 max-w-[320px] font-accent !text-[36px] !leading-[1.05] !font-normal !text-inherit text-balance break-words italic">{tituloLimpo(livro.titulo)}</h2>
      {livro.autor ? <p className="mt-1.5 text-[14px]">{livro.autor}</p> : null}
      {selo ? <p className="mt-1 text-[13px]">{selo}</p> : null}
    </div>
  );
}

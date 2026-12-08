import { ComSpoiler } from "@/components/marginalia/ComSpoiler";
import { EstrelasFixas } from "@/components/marginalia/Estrelas";
import { CRITERIOS, RECOMENDARIA, RELERIA } from "@/lib/marginalia";
import type { LivroSalvo, NotasDetalhe } from "@/lib/perfil-store";

const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

/** estrelas (com meia de verdade) e o número */
export function NotaDaFicha({ nota, tamanho = 16 }: { nota: number; tamanho?: number }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <EstrelasFixas valor={Math.round(nota * 2) / 2} tamanho={tamanho} />
      <span className="text-[13px] font-semibold text-tinta">{num(nota)}</span>
    </span>
  );
}

/** A ficha pronta, igual na página do livro e no clube: sensações, resenha, trecho e o resto em linhas pequenas. */
export function CorpoDaFicha({
  sensacoes,
  texto,
  spoiler,
  citacao,
  notas,
  personagem,
  recomendaria,
  releria,
  children,
}: {
  sensacoes?: string[];
  texto?: string | null;
  spoiler?: boolean;
  citacao?: string | null;
  notas?: Partial<NotasDetalhe>;
  personagem?: string | null;
  recomendaria?: LivroSalvo["recomendaria"];
  releria?: LivroSalvo["releria"];
  children?: React.ReactNode;
}) {
  const aspectos = CRITERIOS.filter((c) => notas?.[c.id]);
  const linhas = [
    aspectos.length ? aspectos.map((c) => `${c.nome} ${num(notas![c.id]!)}`).join(" · ") : null,
    personagem ? `personagem favorita: ${personagem}` : null,
    recomendaria ? `recomenda: ${RECOMENDARIA.find((x) => x.id === recomendaria)?.nome}` : null,
    releria ? `releria: ${RELERIA.find((x) => x.id === releria)?.nome}` : null,
  ].filter(Boolean);
  if (!sensacoes?.length && !texto?.trim() && !citacao && !linhas.length && !children) return null;
  return (
    <div className="mt-3 space-y-3">
      {sensacoes?.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {sensacoes.map((s) => (
            <li key={s} className="inverso rounded-pill bg-rosa-claro px-3 py-1 text-[12px] text-ameixa">
              {s.toLocaleLowerCase("pt-BR")}
            </li>
          ))}
        </ul>
      ) : null}
      {texto?.trim() ? (
        <ComSpoiler spoiler={spoiler}>
          <p className="text-[14px] leading-relaxed break-words whitespace-pre-line text-tinta">{texto}</p>
        </ComSpoiler>
      ) : null}
      {citacao ? <blockquote className="border-l-2 border-rosa-claro pl-3 text-[14px] leading-relaxed text-ameixa">“{citacao}”</blockquote> : null}
      {linhas.length ? (
        <div className="space-y-0.5 text-[12px] text-cinza">
          {linhas.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
      ) : null}
      {children}
    </div>
  );
}

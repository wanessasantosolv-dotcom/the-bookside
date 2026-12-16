import Link from "next/link";
import { Estrela } from "@/components/numeros/jornada/Pecas";

/** "azul noturno": a chamada da retrospectiva, com a estrela e a poeira de estrelas */
export function BannerAno({ href, inicio, destaque = "em livros.", rotulo = "ver retrospectiva", aria, className = "" }: {
  href: string; inicio: string; destaque?: string; rotulo?: string; aria?: string; className?: string;
}) {
  return (
    <Link href={href} aria-label={aria ?? `Ver retrospectiva: ${inicio} ${destaque}`}
      className={`group relative flex min-h-[58px] w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl bg-[#232b48] px-4 text-[#f6f0e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f1dfa0] ${className}`}>
      {/* poeira de estrelas */}
      <span aria-hidden className="pointer-events-none absolute inset-0">
        {[[22, 22], [48, 12], [61, 70], [72, 28], [86, 16], [38, 78], [93, 62]].map(([x, y], i) => (
          <span key={i} className="absolute rounded-full bg-[#f1dfa0]" style={{ left: `${x}%`, top: `${y}%`, width: i % 3 ? 2 : 3, height: i % 3 ? 2 : 3, opacity: i % 2 ? 0.4 : 0.65 }} />
        ))}
      </span>
      <Estrela className="relative size-[19px] shrink-0 text-[#f1dfa0]" />
      <span className="relative min-w-0 flex-1 truncate font-revista text-[19px] leading-tight">
        {inicio} <i className="text-[#f1dfa0]">{destaque}</i>
      </span>
      <span className="relative flex shrink-0 items-center gap-1.5 text-[12px] font-semibold text-[#f1dfa0]">
        <span className="hidden whitespace-nowrap sm:inline">{rotulo}</span>
        <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-[#f6f0e5] transition-transform group-hover:translate-x-0.5"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
      </span>
    </Link>
  );
}

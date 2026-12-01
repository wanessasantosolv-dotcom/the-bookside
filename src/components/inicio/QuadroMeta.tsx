import Link from "next/link";
import type { LivroSalvo } from "@/lib/perfil-store";

const LOMBADAS = ["#ECAABB", "#D5DD76", "#8297D1", "#F1DFA0", "#692536"];

const LOMBADAS_VITRINE = ["#692536", "#A86F7F", "#59634F", "#35466C", "#C5A36A"];

type Props = {
  ano: number;
  lidos: LivroSalvo[];
  meta: number | null;
  href?: string;
  rotulo?: string;
  editorial?: boolean;
  vitrine?: boolean;
};

export function QuadroMeta({ ano, lidos, meta, href, rotulo, editorial, vitrine }: Props) {
  const n = lidos.length;
  const faltam = meta ? Math.max(0, meta - n) : 0;

  const conteudo = vitrine ? (
    <>
      <p className="flex items-center justify-between gap-2 text-[13px] font-semibold"><span>Meta de {ano}</span><span aria-hidden>↗</span></p>
      <p className="mt-2 flex items-baseline gap-1 font-revista text-[38px] leading-none text-bordo tabular-nums">{n}{meta ? <span className="text-[20px] text-cinza">/ {meta}</span> : null}</p>
      <p className="mt-1 text-xs text-cinza">{meta ? (faltam ? `Faltam ${faltam} ${faltam === 1 ? "livro" : "livros"}` : "Meta alcançada") : "Definir meta"}</p>
      <LombadasDaMeta lidos={lidos} meta={meta} vitrine />
    </>
  ) : (
    <>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[13px]">
        <span>Meta de {ano}</span>
        <span className="text-cinza">{meta ? (faltam ? `${n} de ${meta} · faltam ${faltam}` : `${n} de ${meta} · meta alcançada`) : href ? "Definir meta" : null}</span>
      </p>
      <p className="mt-1 font-revista text-[30px] leading-none text-bordo tabular-nums">
        {n}
        {meta ? <span className="text-[16px] text-cinza"> / {meta}</span> : null}
      </p>
      <LombadasDaMeta lidos={lidos} meta={meta} editorial={editorial} />
    </>
  );

  return href ? (
    <Link href={href} aria-label={rotulo} className="block min-w-0 rounded-md bg-creme-quente p-4 text-ameixa shadow-[0_0_0_1px_var(--color-linha)] transition-transform hover:-translate-y-px">
      {conteudo}
    </Link>
  ) : (
    <div className="block min-w-0 rounded-md bg-creme-quente p-4 text-ameixa shadow-[0_0_0_1px_var(--color-linha)]">{conteudo}</div>
  );
}


export function LombadasDaMeta({ lidos, meta, editorial, vitrine }: Pick<Props, "lidos" | "meta" | "editorial" | "vitrine">) {
  const n = lidos.length;
  // cabe até ~36 lombadas; acima disso cada lombada representa mais de um livro
  const alvo = Math.max(meta ?? 0, n);
  const vagas = Math.min(36, meta ? Math.max(alvo, 1) : Math.max(n, 12));
  const cheias = !meta ? Math.min(n, vagas) : alvo ? Math.round((n / alvo) * vagas) : 0;
  const altura = (l?: LivroSalvo) => (l?.paginas ? Math.round(26 + Math.min(1, l.paginas / 600) * 16) : 34);
  if (vitrine) return (
    <span aria-hidden className="mt-4 flex items-end gap-[2px] border-b-2 border-bordo/30 pb-[2px]" style={{height: 52}}>
      {Array.from({length: vagas}, (_, i) => {
        const livro = n <= vagas ? lidos[i] : lidos[Math.floor((i / vagas) * n)];
        const cor = LOMBADAS_VITRINE[(Math.floor(i / 3) + i % 2) % LOMBADAS_VITRINE.length];
        const preenchida = i < cheias;
        return <span key={i} className="relative flex-1 rounded-[2px] overflow-hidden" style={{minWidth:0,maxWidth:16,height:altura(livro)+5,background:preenchida?cor:"transparent",border:preenchida?"1px solid #38252c26":"1px dashed var(--color-bege)",boxShadow:preenchida?"inset 1px 0 0 #ffffff40":undefined}}>
          {preenchida ? <span className="absolute inset-x-0 top-[5px] h-[1px] bg-white/40" /> : null}
        </span>;
      })}
    </span>
  );
  return (
    <span aria-hidden className="mt-3 flex h-[44px] items-end gap-[3px] overflow-hidden">
      {Array.from({ length: vagas }, (_, i) => {
        const livro = n <= vagas ? lidos[i] : lidos[Math.floor((i / vagas) * n)];
        if (i < cheias)
          return <span key={i} className="flex-1 rounded-[2px]" style={{ maxWidth: 10, minWidth: 0, height: altura(livro), background: editorial ? "var(--color-bordo)" : LOMBADAS[(livro ? livro.id.length + i : i) % LOMBADAS.length] }} />;
        return <span key={i} className="flex-1 rounded-[2px] border border-dashed border-bege" style={{ maxWidth: 10, minWidth: 0, height: 34 }} />;
      })}
    </span>
  );
}

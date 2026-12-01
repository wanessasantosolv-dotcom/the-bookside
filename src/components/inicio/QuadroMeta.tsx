import Link from "next/link";
import type { LivroSalvo } from "@/lib/perfil-store";

const LOMBADAS = ["#ECAABB", "#D5DD76", "#8297D1", "#F1DFA0", "#692536"];

const LOMBADAS_VITRINE = ["#75132C", "#8196CE", "#52664E", "#D9DF8B", "#B65C3B"];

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

  const total = Math.max(meta ?? 0, n);
  const vagasVitrine = Math.min(24, meta ? Math.max(1, total) : Math.max(12, n));
  const cheiasVitrine = !meta ? Math.min(n, vagasVitrine) : total ? Math.min(vagasVitrine, Math.floor(n / total * vagasVitrine)) : 0;
  const conteudo = vitrine ? (
    <>
      <p className="flex items-center justify-between gap-2 text-[14px] font-semibold"><span>Meta de leitura</span><span aria-hidden className="text-bordo">↗</span></p>
      <div className="relative isolate mt-3 overflow-hidden rounded-md" style={{aspectRatio:"320 / 164"}}>
        <svg viewBox="0 0 320 164" className="absolute inset-0 h-full w-full" aria-hidden="true">
          {Array.from({ length: vagasVitrine }, (_, i) => {
            const passo = 284 / vagasVitrine;
            const largura = Math.max(2, passo - 2);
            const livro = lidos[Math.floor(i * n / Math.max(1, cheiasVitrine))];
            const altura = livro?.paginas ? 78 + Math.min(1, livro.paginas / 650) * 39 : 76 + (i * 13 % 42);
            const x = 18 + i * passo;
            const y = 126 - altura;
            const cheia = i < cheiasVitrine;
            const cor = LOMBADAS_VITRINE[Math.floor(i / 3) % LOMBADAS_VITRINE.length];
            return <g key={i}>
              <rect x={x} y={y} width={largura} height={altura} rx="1.5" fill={cheia ? cor : "var(--color-papel)"} stroke={cheia ? "#38252C" : "#BCA99A"} strokeOpacity={cheia ? .25 : .8} strokeWidth=".7" strokeDasharray={cheia ? undefined : "2 2"} />
              {cheia ? <><path d={`M${x+2} ${y+7}h${Math.max(0,largura-4)}`} stroke="#fff" strokeOpacity=".65" strokeWidth=".8"/><path d={`M${x+1.5} ${y+2}v${altura-4}`} stroke="#fff" strokeOpacity=".18"/></> : null}
            </g>;
          })}
        </svg>
        <div className="absolute inset-x-[2%] bottom-[7%] flex min-h-[44%] items-center justify-between gap-2 rounded-xl px-3 py-2 text-ameixa sm:px-4" style={{background:"color-mix(in srgb, var(--color-creme-quente) 90%, transparent)",backdropFilter:"blur(5px)",border:"1px solid var(--color-linha)"}}>
          <span className="min-w-0 font-display text-[clamp(25px,3vw,40px)] leading-none tracking-tight tabular-nums">{n}{meta ? <span>/{meta}</span> : null}</span>
          <span className="shrink-0 text-right text-[11px] leading-tight sm:text-xs">{meta ? (faltam ? <>Faltam<br/><strong>{faltam} {faltam === 1 ? "livro" : "livros"}</strong></> : <strong>Meta alcançada</strong>) : "Definir meta"}</span>
        </div>
      </div>
      <p className="mt-1 text-center text-xs text-cinza">Sua meta de {ano}{meta ? ` · ${Math.round(n / meta * 100)}% concluído` : ""}</p>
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

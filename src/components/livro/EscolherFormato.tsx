import { formatos } from "@/lib/formatos";
import type { FormatoLivro } from "@/lib/perfil-store";

export function DesenhoDoFormato({ d, className = "size-6" }: { d: string; className?: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" className={`flex-none ${className}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
}

/** físico, e-book ou áudio, numa linha só; tocar de novo desmarca. as cores vêm de quem usa */
export function EscolherFormato({ rotulo, valor, aoMudar, ligado, solto, className = "" }: { rotulo: string; valor?: FormatoLivro; aoMudar: (f: FormatoLivro | undefined) => void; ligado: string; solto: string; className?: string }) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-x-2 ${className}`}>
      <span className="text-[13px]">{rotulo}</span>
      <span role="radiogroup" aria-label={rotulo} className="flex gap-0.5">
        {formatos.map((f) => {
          const on = valor === f.id;
          return <button key={f.id} type="button" role="radio" aria-checked={on} onClick={() => aoMudar(on ? undefined : f.id)} className={`flex min-h-10 items-center gap-1.5 rounded-full px-2.5 text-[13px] sm:px-3 font-semibold transition-colors ${on ? ligado : solto}`}>{on ? <DesenhoDoFormato d={f.icone} className="size-4" /> : null}{f.curto}</button>;
        })}
      </span>
    </div>
  );
}

import { REGRAS } from "@/components/clube/pontos";

/** A explicação fica disponível sem alongar a tela do clube. */
export function RegrasDoRanking() {
  return (
    <details className="group mt-4 rounded-2xl border border-linha bg-creme-quente">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 text-[14px] font-medium text-bordo focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        como ganhar pontos
        <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="flex-none transition-transform group-open:rotate-180 motion-reduce:transition-none">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="divide-y divide-linha border-t border-linha px-4 pb-1">
        {REGRAS.map(grupo => (
          <div key={grupo.titulo} className="py-3">
            <p className="mb-2 text-[12px] font-semibold text-bordo">{grupo.titulo}</p>
            <ul className="space-y-2">
              {grupo.itens.map(([texto, pontos, limite]) => (
                <li key={texto} className="flex items-start justify-between gap-3 text-[13px] leading-snug text-tinta">
                  <span className="min-w-0">{texto}{limite ? <span className="block text-[11.5px] text-cinza">{limite}</span> : null}</span>
                  <span className="flex-none font-semibold tabular-nums text-bordo">+{pontos}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </details>
  );
}

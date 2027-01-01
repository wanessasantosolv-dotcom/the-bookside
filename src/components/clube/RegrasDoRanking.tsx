import { REGRAS } from "@/components/clube/pontos";

/** quanto vale cada coisa; abre num painel, para não alongar a tela do clube */
export function RegrasDoRanking() {
  return (
    <div className="space-y-5">
      {REGRAS.map(grupo => (
        <div key={grupo.titulo}>
          <p className="mb-2 text-[13px] font-semibold text-texto-post">{grupo.titulo}</p>
          <ul className="space-y-2">
            {grupo.itens.map(([texto, pontos, limite]) => (
              <li key={texto} className="flex items-start justify-between gap-3 text-[13px] leading-snug text-tinta">
                <span className="min-w-0">{texto}{limite ? <span className="block text-[12px] text-cinza">{limite}</span> : null}</span>
                <span className="flex-none font-semibold tabular-nums text-texto-post">+{pontos}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

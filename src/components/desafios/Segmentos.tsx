/** progresso em segmentos: um por livro/dia (ou 10 faixas quando a meta é grande) */
export function Segmentos({ valor, meta, cor, className = "" }: { valor: number; meta: number; cor: string; className?: string }) {
  const n = meta <= 14 ? Math.max(1, meta) : 10;
  const cheio = Math.min(n, Math.max(0, (valor / Math.max(1, meta)) * n));
  return (
    <div role="progressbar" aria-label="Progresso" aria-valuenow={Math.min(100, Math.round((100 * valor) / Math.max(1, meta)))} className={`flex gap-1 ${className}`}>
      {Array.from({ length: n }, (_, i) => {
        const parte = Math.min(1, Math.max(0, cheio - i));
        return (
          <span key={i} className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${cor} 20%, transparent)` }}>
            {parte > 0 ? <span className="block h-full origin-left animate-[cresce_.7s_ease-out_both] rounded-full" style={{ width: `${parte * 100}%`, background: cor, animationDelay: `${i * 70}ms` }} /> : null}
          </span>
        );
      })}
    </div>
  );
}

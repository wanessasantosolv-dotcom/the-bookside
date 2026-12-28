"use client";

/** "só eu vejo": o livro conta na jornada, mas os outros não sabem qual é. */
export function LivroOculto({ oculto, onMudar }: { oculto: boolean; onMudar: (oculto: boolean) => void }) {
  return (
    <section aria-label="livro oculto" className="mt-4 rounded-[20px] border border-linha bg-papel p-4 text-ameixa">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[18px] leading-tight">só eu vejo</h2>
          <p className="mt-0.5 text-[12px] text-tinta-suave">
            {oculto ? "conta na sua jornada, mas a capa não aparece para os outros nem na retrospectiva" : "ocultar este livro dos outros?"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={oculto}
          aria-label="ocultar este livro dos outros"
          onClick={() => onMudar(!oculto)}
          className={`relative h-8 w-14 flex-none rounded-full transition-colors ${oculto ? "bg-bordo" : "bg-linha"}`}
        >
          <span className={`absolute top-1 size-6 rounded-full bg-creme transition-all ${oculto ? "left-7" : "left-1"}`} />
        </button>
      </div>
    </section>
  );
}

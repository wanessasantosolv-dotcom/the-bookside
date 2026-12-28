"use client";

/** "só eu vejo": o livro conta na jornada, mas os outros não sabem qual é. */
export function LivroOculto({ oculto, onMudar }: { oculto: boolean; onMudar: (oculto: boolean) => void }) {
  return (
    <section aria-label="livro oculto" className="px-4 py-3 text-ameixa">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="font-sans text-[15px] leading-tight font-normal">só eu vejo</h2>
          <p className="mt-1 text-[13px] text-cinza">
            {oculto ? "conta na sua jornada, mas a capa não aparece para os outros nem na retrospectiva" : "ocultar este livro dos outros?"}
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={oculto}
          aria-label="ocultar este livro dos outros"
          onClick={() => onMudar(!oculto)}
          className={`relative h-6 w-10 flex-none after:absolute after:-inset-2.5 rounded-full transition-colors ${oculto ? "bg-bordo" : "bg-linha"}`}
        >
          <span className={`absolute top-[3px] size-[18px] rounded-full bg-creme transition-all ${oculto ? "left-[19px]" : "left-[3px]"}`} />
        </button>
      </div>
    </section>
  );
}

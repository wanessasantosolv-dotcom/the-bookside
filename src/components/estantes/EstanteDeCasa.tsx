/** a mesma arte do card: uma prateleira com etiquetas de “meu exemplar” e um livro saindo, emprestado */
export function EstanteDeCasa({ compacta = false }: { compacta?: boolean }) {
  const LOMBADAS: [string, number, boolean][] = [["#75132C", 78, true], ["#F2C14E", 64, true], ["#6C8FC9", 84, false], ["#C94F6D", 70, true], ["#52664e", 60, true], ["#8A5CB0", 76, false]];
  return (
    <div aria-hidden className={`relative mx-auto ${compacta ? "h-full w-full" : "h-[150px] w-full max-w-[320px]"}`}>
      <div className="absolute inset-x-4 bottom-5 flex items-end gap-[5px]">
        {LOMBADAS.map(([cor, h, meu], k) => (
          <span key={cor} className="relative flex-1 origin-bottom animate-[altura_.6s_ease-out_both] rounded-t-[4px]" style={{ height: h, background: cor, animationDelay: `${k * 0.07}s`, opacity: k === 2 ? 0 : 1 }}>
            {meu ? <i className="absolute top-2 left-1/2 grid size-[15px] -translate-x-1/2 place-items-center rounded-full bg-[#FBF2E6] not-italic"><svg viewBox="0 0 24 24" width="9" height="9" fill="none" stroke="#75132C" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4 11l8-7 8 7v9H4z" /></svg></i> : null}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-1 bottom-2 h-[12px] rounded-[3px] bg-[#8A5A3C] shadow-[0_6px_10px_-6px_rgba(40,10,25,.6)]" />
      <span className="absolute top-1 right-1 w-[44%] rotate-[8deg] animate-[pop_.5s_.5s_both]">
        <span className="block h-[22px] rounded-[4px] bg-[#6C8FC9] shadow-md" />
        <span className="mt-1.5 block rounded-[10px_10px_10px_3px] bg-white px-2 py-1 text-[10.5px] leading-tight font-bold text-[#3b0716] shadow-md">com a Ana<span className="block text-[9.5px] font-semibold text-[#7a6670]">emprestado · 3 dez</span></span>
      </span>
      <span className="absolute top-2 left-1 -rotate-6 animate-[pop_.5s_.2s_both] rounded-full bg-[#75132C] px-2.5 py-1 text-[10.5px] font-bold text-[#FBF2E6] shadow-md">meu exemplar ✓</span>
    </div>
  );
}

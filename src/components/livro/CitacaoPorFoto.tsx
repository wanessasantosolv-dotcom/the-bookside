"use client";

import { useState } from "react";

/** reduz a foto antes de ler: mais rápido e com menos memória no celular */
async function reduzir(arquivo: File) {
  const img = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1800 / Math.max(img.width, img.height));
  const tela = document.createElement("canvas");
  tela.width = Math.round(img.width * escala);
  tela.height = Math.round(img.height * escala);
  const c = tela.getContext("2d")!;
  c.filter = "grayscale(1) contrast(1.15)";
  c.drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  return tela;
}

/**
 * Fotografa a página e a pessoa toca nas linhas da frase.
 * A leitura acontece no próprio celular: a foto não é enviada a lugar nenhum.
 */
export function CitacaoPorFoto({ aoEscolher }: { aoEscolher: (texto: string) => void }) {
  const [estado, setEstado] = useState<"parado" | "lendo" | "escolher" | "erro">("parado");
  const [linhas, setLinhas] = useState<string[]>([]);
  const [marcadas, setMarcadas] = useState<number[]>([]);

  async function ler(arquivo?: File) {
    if (!arquivo) return;
    setEstado("lendo");
    setMarcadas([]);
    try {
      const { createWorker } = await import("tesseract.js");
      const leitor = await createWorker("por");
      const { data } = await leitor.recognize(await reduzir(arquivo));
      await leitor.terminate();
      const achadas = data.text.split("\n").map((l) => l.trim()).filter((l) => /\p{L}{2}/u.test(l));
      setLinhas(achadas);
      setEstado(achadas.length ? "escolher" : "erro");
    } catch {
      setEstado("erro");
    }
  }

  function usar() {
    // junta as linhas, emendando a palavra que o livro partiu no fim da linha
    const texto = [...marcadas].sort((a, b) => a - b).map((i) => linhas[i]).join("\n").replace(/(\p{L})-\n(\p{Ll})/gu, "$1$2").replace(/\n/g, " ");
    aoEscolher(texto.slice(0, 1000));
    setEstado("parado");
  }

  return (
    <div className="mt-2">
      <label className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-dashed border-[#c7b8aa] text-[13px] font-semibold text-bordo ${estado === "lendo" ? "pointer-events-none opacity-60" : ""}`}>
        <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
        {estado === "lendo" ? "lendo a página…" : "fotografar a página"}
        <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { void ler(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {estado === "erro" ? <p role="alert" className="mt-2 text-[12.5px] text-erro">não consegui ler. tente com mais luz, a página bem reta e de perto.</p> : null}
      {estado === "escolher" ? (
        <div className="mt-3 rounded-2xl border border-linha p-3">
          <p className="text-[12.5px] text-cinza">toque nas linhas da frase que você quer guardar.</p>
          <ul className="mt-2 max-h-[260px] overflow-y-auto">
            {linhas.map((l, i) => (
              <li key={i}>
                <button type="button" aria-pressed={marcadas.includes(i)} onClick={() => setMarcadas((m) => (m.includes(i) ? m.filter((x) => x !== i) : [...m, i]))} className={`w-full rounded-lg px-2 py-1.5 text-left text-[13.5px] leading-snug ${marcadas.includes(i) ? "bg-[#F6E3B2] text-[#3b2a2f]" : ""}`}>
                  {l}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <button type="button" disabled={!marcadas.length} onClick={usar} className="min-h-10 flex-1 rounded-full bg-bordo text-[13px] font-semibold text-creme disabled:opacity-50">usar essa frase</button>
            <button type="button" onClick={() => setEstado("parado")} className="min-h-10 px-3 text-[13px] text-bordo">cancelar</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

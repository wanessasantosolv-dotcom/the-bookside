"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { avisar } from "@/lib/aviso";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const CHAVE = "bookside-emprestimo-adiado";
const DIA = 86_400_000;

function tempo(dias: number) {
  if (dias < 60) return `há ${dias} dias`;
  return `há ${Math.floor(dias / 30)} meses`;
}

/** lembrete: um exemplar seu está fora de casa há 30 dias ou mais */
export function LembreteEmprestado() {
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const [adiados, setAdiados] = useState<Record<string, number> | null>(null);
  useEffect(() => {
    try { setAdiados(JSON.parse(localStorage.getItem(CHAVE) ?? "{}")); } catch { setAdiados({}); }
  }, []);
  if (!adiados) return null;

  const agora = Date.now();
  const fora = livros
    .flatMap((l) => {
      if (!l.emprestado) return [];
      const dias = Math.floor((agora - new Date(`${l.emprestado.em}T12:00:00`).getTime()) / DIA);
      return dias >= 30 && !(adiados[l.id] > agora) ? [{ l, dias, para: l.emprestado.para }] : [];
    })
    .sort((a, b) => b.dias - a.dias);
  const x = fora[0];
  if (!x) return null;
  const titulo = tituloLimpo(x.l.titulo);

  async function lembrar() {
    const texto = `oi, ${x.para}! lembra do meu ${titulo}? quando terminar, me devolve :)`;
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else {
        await navigator.clipboard.writeText(texto);
        avisar("recado copiado");
      }
    } catch { /* desistiu de compartilhar */ }
  }
  function adiar() {
    const novos = { ...adiados, [x.l.id]: agora + 14 * DIA };
    setAdiados(novos);
    try { localStorage.setItem(CHAVE, JSON.stringify(novos)); } catch { /* sem armazenamento */ }
  }

  return (
    <aside className="rounded-[20px] border border-linha bg-creme-quente p-4" aria-label="livro emprestado">
      <p className="text-[10.5px] font-extrabold tracking-[.14em] text-bordo uppercase">fora de casa{fora.length > 1 ? ` · ${fora.length} livros` : ""}</p>
      <p className="mt-1.5 text-[15px] leading-snug">
        <Link href={`/livro/${x.l.id}`} className="font-bold">{titulo}</Link> está com <b>{x.para}</b> {tempo(x.dias)}.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" onClick={lembrar} className="min-h-10 rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">mandar lembrete</button>
        <button
          type="button"
          onClick={() => {
            editarLivro(x.l, { emprestado: undefined, possuido: true });
            avisar("de volta na sua estante");
          }}
          className="min-h-10 rounded-full border border-linha px-4 text-[13px] font-semibold text-bordo"
        >
          voltou pra mim
        </button>
        <button type="button" onClick={adiar} className="ml-auto min-h-10 px-2 text-[12.5px] text-cinza">depois</button>
      </div>
    </aside>
  );
}

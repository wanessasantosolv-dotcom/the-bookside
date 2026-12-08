"use client";

import { useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";

/** Escolher a capa do clube: abre a foto, ajusta o recorte, devolve a imagem pronta. */
export function CapaDoClube({ valor, aoMudar }: { valor: string | null; aoMudar: (v: string | null) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [ajustando, setAjustando] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        onClick={() => entrada.current?.click()}
        className="relative block h-28 w-full overflow-hidden rounded-2xl border border-dashed border-bordo/40 bg-rosa-fundo/50 text-[14px] font-semibold text-bordo"
      >
        {valor ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={valor} alt="Capa do clube" className="size-full object-cover" />
        ) : (
          "+ Escolher uma foto de capa"
        )}
      </button>
      {valor ? (
        <div className="mt-1 flex gap-4">
          <button type="button" onClick={() => entrada.current?.click()} className="min-h-10 text-[13px] font-semibold text-bordo">
            Trocar foto
          </button>
          <button type="button" onClick={() => aoMudar(null)} className="min-h-10 text-[13px] font-semibold text-cinza">
            Tirar foto
          </button>
        </div>
      ) : null}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Foto de capa do clube"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setAjustando(URL.createObjectURL(f));
          e.target.value = "";
        }}
      />
      {ajustando ? (
        <AjustarFoto
          src={ajustando}
          formato="clube"
          onCancelar={() => setAjustando(null)}
          onPronto={(url) => {
            aoMudar(url);
            setAjustando(null);
          }}
        />
      ) : null}
    </div>
  );
}

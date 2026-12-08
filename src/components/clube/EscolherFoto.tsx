"use client";

import { useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";

/** Escolher a foto redonda do clube: abre a foto, ajusta o recorte, devolve a imagem pronta. */
export function EscolherFoto({ valor, aoMudar }: { valor: string | null; aoMudar: (v: string | null) => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [ajustando, setAjustando] = useState<string | null>(null);
  const fechar = () => {
    if (ajustando) URL.revokeObjectURL(ajustando);
    setAjustando(null);
  };
  return (
    <div className="flex items-center gap-4">
      {valor ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={valor} alt="Foto do clube" className="size-[72px] flex-none rounded-full object-cover" />
      ) : (
        <span aria-hidden className="size-[72px] flex-none rounded-full border border-dashed border-bordo/40 bg-rosa-fundo/50" />
      )}
      <div className="flex flex-wrap gap-x-4">
        <button type="button" onClick={() => entrada.current?.click()} className="min-h-11 text-[13px] font-semibold text-bordo">
          {valor ? "Trocar foto" : "+ Escolher uma foto"}
        </button>
        {valor ? (
          <button type="button" onClick={() => aoMudar(null)} className="min-h-11 text-[13px] font-semibold text-cinza">
            Tirar foto
          </button>
        ) : null}
      </div>
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        className="sr-only"
        aria-label="Foto do clube"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setAjustando(URL.createObjectURL(f));
          e.target.value = "";
        }}
      />
      {ajustando ? (
        <AjustarFoto
          src={ajustando}
          formato="foto"
          onCancelar={fechar}
          onPronto={(url) => {
            aoMudar(url);
            fechar();
          }}
        />
      ) : null}
    </div>
  );
}

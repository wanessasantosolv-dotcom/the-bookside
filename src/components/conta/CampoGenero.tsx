"use client";

import { GENEROS_PESSOA, type GeneroPessoa } from "@/lib/genero-pessoa";

export function CampoGenero({ valor, onChange, classeRotulo = "" }: { valor: GeneroPessoa | null; onChange: (g: GeneroPessoa) => void; classeRotulo?: string }) {
  return (
    <fieldset className="min-w-0">
      <legend className={classeRotulo}>gênero</legend>
      <div className="mt-2 flex flex-wrap gap-2">
        {GENEROS_PESSOA.map(([id, nome]) => (
          <label
            key={id}
            className={`inline-flex min-h-11 cursor-pointer items-center rounded-full border px-4 text-[14px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-bordo ${
              valor === id ? "border-bordo bg-bordo text-creme" : "border-bege text-ameixa"
            }`}
          >
            <input type="radio" name="genero-pessoa" value={id} checked={valor === id} onChange={() => onChange(id)} className="sr-only" />
            {nome}
          </label>
        ))}
      </div>
      <p className="mt-2 text-[12px] text-cinza">não aparece no seu perfil.</p>
    </fieldset>
  );
}

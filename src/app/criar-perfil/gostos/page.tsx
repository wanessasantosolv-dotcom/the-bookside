"use client";

import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { pilhasDeGostos } from "@/lib/dados";
import { usePerfil } from "@/lib/perfil-store";

const TONS_GOSTO: Record<string, [string, string]> = {
  romance: ["#F7D9DF", "#8E2B44"], drama: ["#EBD3E8", "#6B2E66"], fantasia: ["#D9E0F4", "#33478C"], suspense: ["#DCD8E8", "#3F3566"],
  "ficção científica": ["#CFE6EC", "#1F5D70"], terror: ["#E6D2CF", "#7A2A22"], clássicos: ["#F1E2C4", "#7A5517"], humor: ["#FBE6A8", "#8A5B00"],
  biografia: ["#D9E8D2", "#3D6B34"], "não ficção": ["#D9E8D2", "#3D6B34"], poesia: ["#F4D6E6", "#8A2D63"], "histórias de família": ["#F8DCC8", "#8A4416"],
};

const tr = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const ICONES_FORMATO: Record<string, React.ReactNode> = {
  físico: (<svg {...tr}><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z" /><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z" /></svg>),
  "e-book": (<svg {...tr}><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><path d="M10 6.5h4M10 9.5h4M11 18.5h2" /></svg>),
  áudio: (<svg {...tr}><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>),
};

export default function GostosPage() {
  const concluido = usePerfil((s) => s.onboardingConcluido);
  const gostos = usePerfil((s) => s.gostos);
  const alternarGosto = usePerfil((s) => s.alternarGosto);
  const formatos = usePerfil((s) => s.formatos);
  const atualizar = usePerfil((s) => s.atualizar);

  return (
    <Passo
      tipoArte="gostos"
      voltar={concluido ? { href: "/perfil/editar", rotulo: "editar perfil" } : { href: "/criar-perfil/meta", rotulo: "meta anual" }}
      passo={concluido ? undefined : 4}
      totalPassos={7}
      titulo="o que te prende num *livro*?"
      descricao="marque quantos quiser. isso muda o que a gente sugere."
      pular={concluido ? undefined : "/criar-perfil/estante"}
      rodape={
        <BotaoLink href={concluido ? "/perfil/editar" : "/criar-perfil/estante"}>
          {concluido ? "voltar ao perfil" : "continuar"}
        </BotaoLink>
      }
    >
      <fieldset>
        <legend className="sr-only">gêneros que você gosta</legend>
        <div className="flex flex-wrap gap-2">
          {pilhasDeGostos.flat().map((g) => {
            const on = gostos.includes(g.nome);
            return (
              <label
                key={g.nome}
                style={on ? { background: (TONS_GOSTO[g.nome] ?? ["#F1E2E4", "#711427"])[1], borderColor: (TONS_GOSTO[g.nome] ?? ["#F1E2E4", "#711427"])[1], color: "#FBF2E6" } : { background: (TONS_GOSTO[g.nome] ?? ["#F1E2E4", "#711427"])[0], borderColor: "transparent", color: (TONS_GOSTO[g.nome] ?? ["#F1E2E4", "#711427"])[1] }}
                className="flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] px-4 text-[13px] font-semibold transition-all active:scale-95"
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={() => alternarGosto(g.nome)}
                />
                {g.nome}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-7 border-t border-linha pt-5">
        <legend className="text-[13px] font-bold">como você lê?</legend>
        <div className="mt-3 flex flex-wrap gap-2">
          {["físico", "e-book", "áudio"].map((f) => {
            const icone = ICONES_FORMATO[f];
            const on = formatos.includes(f);
            return (
              <label key={f} className={`flex h-10 cursor-pointer items-center rounded-pill border-[1.5px] pl-3.5 pr-4 text-[13px] font-semibold transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-bordo ${on ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-ameixa"}`}>
                <input type="checkbox" className="sr-only" checked={on} onChange={() => atualizar({ formatos: on ? formatos.filter((x) => x !== f) : [...formatos, f] })} />
                <span className="mr-2 inline-flex" aria-hidden>{icone}</span>
                {f}
              </label>
            );
          })}
        </div>
      </fieldset>
      <p className="mt-6 text-center text-[13px] text-cinza" aria-live="polite">
        {gostos.length} {gostos.length === 1 ? "gênero escolhido" : "gêneros escolhidos"}
      </p>
    </Passo>
  );
}

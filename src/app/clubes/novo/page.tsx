"use client";

import { modelosFicha, type ModeloFicha } from "@/lib/modelos-ficha-clube";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { CampoCapa } from "@/components/clube/CampoCapa";
import {
  botaoPrincipal,
  campo,
  Rodape,
  rotuloCampo,
  TopoForm,
} from "@/components/clube/Pecas";
import { ComConta, faltaTabela } from "@/components/social/Estados";
import {
  criarClube,
  editarClube,
  modosDeEscolha,
  type ModoEscolha,
} from "@/lib/clubes";

function Formulario() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [capa, setCapa] = useState<string | null>(null);
  const [escolha, setEscolha] = useState<ModoEscolha>("fila");
  const [modeloFicha, setModeloFicha] = useState<ModeloFicha>("essencial");
  const [criado, setCriado] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (!nome.trim()) return setErro("dê um nome para o clube.");
    setEnviando(true);
    setErro(null);
    try {
      const id = criado ?? await criarClube(nome, descricao, capa);
      setCriado(id);
      await editarClube(id, { escolha, identidade: { modeloFicha } });
      router.push(`/clubes/${id}`);
    } catch (x) {
      setErro(
        faltaTabela(x)
          ? "falta criar as tabelas de clubes no Supabase (supabase/social.sql)."
          : "Não foi possível concluir a configuração. Tente novamente.",
      );
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={criar} className="flex flex-1 flex-col">
      <div className="mt-5 space-y-5 px-5 lg:max-w-[680px] lg:px-0">
        <label className="block">
          <span className={rotuloCampo}>nome do clube</span>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            maxLength={60}
            placeholder="dois amores"
            className={campo}
            required
          />
        </label>
        <label className="block">
          <span className={rotuloCampo}>descrição</span>
          <textarea
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            maxLength={280}
            rows={2}
            placeholder="Sobre o clube (opcional)"
            className={`${campo} resize-none font-accent italic`}
          />
        </label>
        <details className="rounded-xl border border-linha p-4"><summary className="cursor-pointer font-semibold text-sm">Personalizar e definir regras (opcional)</summary><div className="mt-4 space-y-5"><CampoCapa valor={capa} onMudar={setCapa} />
        <fieldset>
          <legend className="text-sm font-semibold text-ameixa">
            como vocês escolhem os livros?
          </legend>
          <div className="mt-2 space-y-2">
            {modosDeEscolha.map((m) => (
              <label
                key={m.id}
                className={`flex cursor-pointer gap-3 rounded-md border p-3 ${
                  escolha === m.id
                    ? "border-bordo bg-rosa-fundo/50"
                    : "border-linha"
                }`}
              >
                <input
                  type="radio"
                  name="escolha"
                  checked={escolha === m.id}
                  onChange={() => setEscolha(m.id)}
                  className="mt-1 size-4 accent-bordo"
                />
                <span>
                  <span className="block text-sm font-semibold">{m.nome}</span>
                  <span className="block text-xs text-cinza">
                    {m.descricao}
                  </span>
                </span>
              </label>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-cinza">
            dá para mudar depois em “informações do clube”.
          </p>
        </fieldset>
        <fieldset className="border-t border-linha pt-4">
          <legend className="font-revista text-xl text-ameixa">Modelo da ficha de leitura</legend>
          <div className="mt-3 grid gap-2">
            {modelosFicha.map((modelo) => <label key={modelo.id} className={`flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 ${modeloFicha === modelo.id ? "border-bordo bg-rosa-fundo/50" : "border-linha bg-creme-quente"}`}>
              <input type="radio" name="modeloFicha" value={modelo.id} checked={modeloFicha === modelo.id} onChange={() => setModeloFicha(modelo.id)} className="size-4 shrink-0 accent-bordo" />
              <span><span className="block font-semibold text-ameixa">{modelo.nome}</span><span className="block text-sm text-cinza">{modelo.descricao}</span></span>
            </label>)}
          </div>
        </fieldset>
        </div></details>
        {erro ? (
          <p role="alert" className="text-[13px] text-bordo">
            {erro}
          </p>
        ) : null}
      </div>
      <Rodape>
        <button
          type="submit"
          disabled={enviando}
          className={`${botaoPrincipal} lg:max-w-[560px]`}
        >
          {enviando ? "criando…" : "criar clube ✧"}
        </button>
      </Rodape>
    </form>
  );
}

export default function NovoClubePage() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <TopoForm
          voltar={{ href: "/clubes", r: "clubes" }}
          rotulo="novo clube"
          titulo="Criar clube"
          frase="Dê um nome ao clube. Você pode personalizá-lo e convidar pessoas depois."
        />
        <ComConta>
          <Formulario />
        </ComConta>
      </div>
    </AppShell>
  );
}

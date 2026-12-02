"use client";

import { modelosFicha, type ModeloFicha } from "@/lib/modelos-ficha-clube";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { CampoCapa } from "@/components/clube/CampoCapa";
import { CampoFoto } from "@/components/clube/CampoFoto";
import { botaoPrincipal, campo, rotuloCampo, TopoForm } from "@/components/clube/Pecas";
import { ComConta, faltaTabela } from "@/components/social/Estados";
import { criarClube, editarClube, modosDeEscolha, type ModoEscolha } from "@/lib/clubes";

function Formulario() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [foto, setFoto] = useState<string | null>(null);
  const [capa, setCapa] = useState<string | null>(null);
  const [escolha, setEscolha] = useState<ModoEscolha>("fila");
  const [modeloFicha, setModeloFicha] = useState<ModeloFicha>("essencial");
  const [criado, setCriado] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function criar(e: FormEvent) {
    e.preventDefault();
    if (enviando) return;
    if (!nome.trim()) return setErro("Informe o nome do clube.");
    setEnviando(true);
    setErro(null);
    try {
      const id = criado ?? await criarClube(nome.trim(), descricao.trim(), null);
      setCriado(id);
      await editarClube(id, {
        nome: nome.trim(),
        descricao: descricao.trim() || null,
        foto,
        capa,
        escolha,
        identidade: { modeloFicha },
      });
      router.replace(`/clubes/${id}/convidar?novo=1`);
    } catch (x) {
      setErro(faltaTabela(x)
        ? "O cadastro de clubes ainda não está configurado no banco de dados."
        : "Não foi possível concluir a configuração. Tente novamente.");
      setEnviando(false);
    }
  }

  const painel = "min-w-0 rounded-2xl border border-linha bg-creme-quente p-5 sm:p-6";
  return (
    <form onSubmit={criar} autoComplete="off" className="mt-6 flex flex-col gap-5 pb-8">
      <div aria-label="Etapas do cadastro" className="flex items-center gap-3 text-xs font-semibold">
        <span aria-current="step" className="flex items-center gap-2 text-bordo"><span className="grid size-6 place-items-center rounded-full bg-bordo text-creme">1</span> Seu clube</span>
        <span aria-hidden className="h-px w-8 bg-linha sm:w-16" />
        <span className="flex items-center gap-2 text-cinza"><span className="grid size-6 place-items-center rounded-full border border-linha">2</span> Convidar membros</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start">
        <section aria-labelledby="novo-dados" className={painel}>
          <h2 id="novo-dados" className="font-revista text-[23px] leading-tight text-ameixa">Sobre o clube</h2>
          <p className="mt-1 text-xs text-cinza">O nome e a descrição aparecem no perfil do clube.</p>
          <div className="mt-5 space-y-5">
            <label className="block">
              <span className={rotuloCampo}>Nome do clube</span>
              <input name="nome-do-novo-clube" autoComplete="off" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={60} placeholder="Digite o nome do clube" className={campo} required />
            </label>
            <label className="block">
              <span className={rotuloCampo}>Descrição <span className="font-normal text-cinza">(opcional)</span></span>
              <textarea name="descricao-do-novo-clube" value={descricao} onChange={(e) => setDescricao(e.target.value)} maxLength={280} rows={4} placeholder="Conte um pouco sobre o clube" className={`${campo} resize-y`} />
              <span className="mt-1 block text-right text-xs tabular-nums text-cinza">{descricao.length}/280</span>
            </label>
          </div>
        </section>
        <section aria-labelledby="novo-aparencia" className={painel}>
          <h2 id="novo-aparencia" className="font-revista text-[23px] leading-tight text-ameixa">Identidade visual</h2>
          <p className="mt-1 text-xs text-cinza">Escolha as imagens do clube ou personalize depois.</p>
          <div className="mt-5 space-y-4">
            <CampoFoto valor={foto} onMudar={setFoto} />
            <div className="border-t border-linha pt-4"><CampoCapa valor={capa} onMudar={setCapa} /></div>
          </div>
        </section>
      </div>
      <details className={painel}>
        <summary className="cursor-pointer text-sm font-semibold text-ameixa">Regras e ficha de leitura <span className="font-normal text-cinza">(opcional)</span></summary>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <fieldset className="min-w-0">
            <legend className="font-revista text-xl text-ameixa">Escolha dos livros</legend>
            <div className="mt-3 space-y-2">
              {modosDeEscolha.map((m) => (
                <label key={m.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${escolha === m.id ? "border-bordo bg-rosa-fundo/50" : "border-linha"}`}>
                  <input type="radio" name="escolha" checked={escolha === m.id} onChange={() => setEscolha(m.id)} className="mt-1 size-4 shrink-0 accent-bordo" />
                  <span><span className="block text-sm font-semibold text-ameixa">{m.nome}</span><span className="mt-0.5 block text-xs text-cinza">{m.descricao}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="font-revista text-xl text-ameixa">Modelo da ficha de leitura</legend>
            <div className="mt-3 space-y-2">
              {modelosFicha.map((modelo) => (
                <label key={modelo.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${modeloFicha === modelo.id ? "border-bordo bg-rosa-fundo/50" : "border-linha"}`}>
                  <input type="radio" name="modeloFicha" checked={modeloFicha === modelo.id} onChange={() => setModeloFicha(modelo.id)} className="mt-1 size-4 shrink-0 accent-bordo" />
                  <span><span className="block text-sm font-semibold text-ameixa">{modelo.nome}</span><span className="mt-0.5 block text-xs text-cinza">{modelo.descricao}</span></span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
      </details>
      {erro ? <p role="alert" className="rounded-lg border border-bordo/30 bg-rosa-fundo p-3 text-sm text-bordo">{erro}</p> : null}
      <div className="flex flex-col gap-3 border-t border-linha pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-cinza">Na próxima etapa, você pode compartilhar o convite.</p>
        <button type="submit" disabled={enviando} className={`${botaoPrincipal} sm:flex-none sm:min-w-[210px]`}>
          {enviando ? "Criando…" : "Criar e continuar →"}
        </button>
      </div>
    </form>
  );
}

export default function NovoClubePage() {
  return (
    <AppShell aba="clubes">
      <div className="flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="mx-auto w-full max-w-[940px]">
          <TopoForm voltar={{ href: "/clubes", r: "clubes" }} rotulo="novo clube" titulo="Criar clube" frase="Monte seu clube e convide as pessoas para ler com você." />
          <div className="px-5 lg:px-0"><ComConta><Formulario /></ComConta></div>
        </div>
      </div>
    </AppShell>
  );
}

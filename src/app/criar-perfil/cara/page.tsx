"use client";

import { useRef, useState } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { Estrela } from "@/components/cadastro/Arte";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { reduzirImagem } from "@/lib/imagem";
import { usePerfil } from "@/lib/perfil-store";
import { TEMAS_APP, temaApp } from "@/lib/temas";

const FRASES = ["um capítulo e já vou dormir", "releio o que me fez chorar", "sempre com um livro na bolsa"];

export default function CaraPage() {
  const { nome, usuario, foto, frase, tema } = usePerfil();
  const atualizar = usePerfil((s) => s.atualizar);
  const arquivo = useRef<HTMLInputElement>(null);
  const [original, setOriginal] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [propria, setPropria] = useState(false);
  const atual = temaApp(tema) ?? TEMAS_APP[0];
  const cor = atual.claro.primaria;

  async function escolher(f?: File) {
    if (!f) return;
    try {
      setErro(null);
      setOriginal(await reduzirImagem(f, 1600, 0.9));
    } catch {
      setErro("não deu pra abrir essa imagem. tente outra.");
    }
  }

  return (
    <Passo
      voltar={{ href: "/criar-perfil/gente", rotulo: "gente" }}
      passo={7}
      totalPassos={7}
      titulo="deixe com a *sua cara*."
      descricao="foto, cor e frase são opcionais. você pode mudar tudo depois."
      pular="/bem-vinda/abrindo"
      rodape={<BotaoLink href="/bem-vinda/abrindo">ficou lindo</BotaoLink>}
    >
      <div className="overflow-hidden rounded-[22px] border border-linha bg-creme-quente">
        <div className="relative h-[84px] transition-colors" style={{ background: cor }}>
          <Estrela tamanho={26} cor="#f1dfa0" style={{ position: "absolute", right: 22, top: 18 }} />
          <Estrela tamanho={12} cor="#fbf3e6" style={{ position: "absolute", right: 64, top: 46 }} />
          <Estrela tamanho={9} cor="#fbf3e6" style={{ position: "absolute", right: 112, top: 22 }} />
        </div>
        <div className="flex gap-3.5 px-[18px] pb-3">
          <button type="button" onClick={() => arquivo.current?.click()} aria-label={foto ? "trocar a foto" : "colocar uma foto"} className="relative -mt-8 size-[76px] flex-none rounded-full border-4 border-creme-quente bg-papel">
            {foto ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={foto} alt="" className="size-full rounded-full object-cover" />
            ) : (
              <span className="font-revista text-[32px]" style={{ color: cor }}>{(nome.trim()[0] ?? "b").toUpperCase()}</span>
            )}
            <span aria-hidden className="absolute -right-1 -bottom-1 flex size-7 items-center justify-center rounded-full text-creme" style={{ background: cor }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z" /></svg>
            </span>
          </button>
          <div className="min-w-0 pt-2">
            <div className="font-revista truncate text-[22px] leading-[26px]">{nome || "seu nome"}</div>
            <div className="truncate text-[12px] text-cinza">@{usuario || "seu.usuario"}</div>
          </div>
        </div>
        <p className="px-[18px] pb-[18px] font-accent text-[16px] leading-[22px] font-medium italic" style={{ color: cor }}>
          {frase ? `“${frase}”` : "uma frase sobre você"}
        </p>
      </div>
      <input ref={arquivo} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void escolher(f); }} />
      {erro ? <p role="alert" className="mt-2 text-xs font-medium text-bordo-suave">{erro}</p> : null}
      {original ? (
        <AjustarFoto src={original} onCancelar={() => setOriginal(null)} onPronto={(dataUrl) => { atualizar({ foto: dataUrl }); setOriginal(null); }} />
      ) : null}

      <section className="mt-6">
        <h2 className="text-[13px] font-bold">sua cor</h2>
        <div role="radiogroup" aria-label="tema" className="mt-3 grid grid-cols-6 gap-1 sm:grid-cols-8">
          {TEMAS_APP.map((t) => {
            const on = t.id === atual.id;
            return (
              <button key={t.id} type="button" role="radio" aria-checked={on} aria-label={`tema ${t.nome}`} onClick={() => atualizar({ tema: t.id })} className="size-11 justify-self-center rounded-full border-2 p-[3px]" style={{ borderColor: on ? t.claro.primaria : "transparent" }}>
                <span className="block size-full rounded-full" style={{ background: t.claro.primaria }} />
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-[12px] text-cinza">tema {atual.nome}</p>
      </section>

      <section className="mt-5">
        <h2 className="text-[13px] font-bold">uma frase sobre você</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {FRASES.map((f) => (
            <button key={f} type="button" aria-pressed={frase === f} onClick={() => { setPropria(false); atualizar({ frase: f }); }} className={`min-h-10 rounded-pill border px-3.5 text-[13px] ${frase === f ? "border-bordo" : "border-linha"} bg-creme-quente`}>
              {f}
            </button>
          ))}
          <button type="button" aria-pressed={propria} onClick={() => setPropria((v) => !v)} className="min-h-10 rounded-pill border border-dashed border-bege px-3.5 text-[13px] text-cinza">
            escrever a minha
          </button>
        </div>
        {propria ? (
          <input autoFocus maxLength={80} value={frase} onChange={(e) => atualizar({ frase: e.target.value })} placeholder="escreva a sua…" aria-label="sua frase" className="mt-3 h-[54px] w-full rounded-[14px] border border-linha bg-creme-quente px-4 text-[15px] outline-none focus:border-bordo focus:ring-1 focus:ring-bordo" />
        ) : null}
      </section>
    </Passo>
  );
}

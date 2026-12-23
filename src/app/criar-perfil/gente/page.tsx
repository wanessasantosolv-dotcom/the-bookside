"use client";

import { useState, type FormEvent } from "react";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { ConviteInvalido, entrarNoClube } from "@/lib/clubes";

const limpar = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

export default function GentePage() {
  const [aviso, setAviso] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [erroCodigo, setErroCodigo] = useState<string | null>(null);

  async function convidar() {
    const url = window.location.origin;
    const texto = "estou montando minha estante no bookside. vem ler junto?";
    try {
      if (navigator.share) await navigator.share({ title: "bookside", text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setAviso("link copiado. é só colar na conversa.");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setAviso("não deu pra compartilhar agora. tente de novo.");
    }
  }

  async function entrarComCodigo(e: FormEvent) {
    e.preventDefault();
    if (codigo.length < 6) return setErroCodigo("o código tem 6 letras e números.");
    setEntrando(true);
    setErroCodigo(null);
    try {
      const id = await entrarNoClube(codigo);
      if (!id) setErroCodigo("não achamos nenhum clube com esse código.");
      else setAviso("você entrou no clube. ele já te espera no app.");
      if (id) setCodigo("");
    } catch (x) {
      setErroCodigo(x instanceof ConviteInvalido ? x.message : "não deu pra entrar agora. tente de novo.");
    }
    setEntrando(false);
  }

  return (
    <Passo
      tipoArte="gente"
      voltar={{ href: "/criar-perfil/privacidade", rotulo: "privacidade" }}
      passo={7}
      totalPassos={9}
      titulo="ler junto é mais *gostoso*."
      descricao="chame alguém agora ou deixe pra depois."
      pular="/criar-perfil/cara"
      rodape={<BotaoLink href="/criar-perfil/cara">continuar</BotaoLink>}
    >
      <div className="flex flex-col gap-3">
        <button type="button" onClick={convidar} className="flex w-full items-center gap-3.5 rounded-[18px] bg-bordo p-4 text-left text-creme">
          <span className="flex size-11 flex-none items-center justify-center rounded-full bg-creme/15">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M10 14a4 4 0 005.700 0l3-3a4 4 0 00-5.700-5.700l-1 1M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1" />
            </svg>
          </span>
          <span>
            <span className="block text-[15px] font-bold">convidar alguém</span>
            <span className="block text-[13px] text-[#f6dfe3]">mande o link do bookside pra quem você quiser</span>
          </span>
        </button>

        <form onSubmit={entrarComCodigo} className="rounded-[18px] border border-linha bg-creme-quente p-4">
          <label className="block">
            <span className="block text-[15px] font-bold">tenho um convite</span>
            <span className="block text-[13px] text-cinza">cole o código do clube</span>
            <div className="mt-3 flex gap-2">
              <input
                value={codigo}
                onChange={(e) => setCodigo(limpar(e.target.value))}
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                placeholder="ABC123"
                className="h-12 min-w-0 flex-1 rounded-[14px] border border-linha bg-creme px-4 text-[15px] tracking-[0.2em] outline-none focus:border-bordo focus:ring-1 focus:ring-bordo"
              />
              <button type="submit" disabled={entrando || codigo.length < 6} className="h-12 flex-none rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
                {entrando ? "entrando…" : "entrar"}
              </button>
            </div>
          </label>
          <p role="alert" className="mt-2 min-h-4 text-xs font-medium text-bordo-suave">{erroCodigo}</p>
        </form>
      </div>
      <p role="status" className="mt-4 min-h-5 text-center text-[13px] text-cinza">{aviso}</p>
      <p className="mt-2 text-center text-[13px] text-cinza">encontre pessoas e clubes na aba juntos, quando quiser.</p>
    </Passo>
  );
}

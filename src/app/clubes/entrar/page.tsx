"use client";

import { Titulo } from "@/components/ui/Titulo";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ComConta } from "@/components/social/Estados";
import { ConviteInvalido, entrarNoClube } from "@/lib/clubes";

const limpar = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);

function Codigo() {
  const router = useRouter();
  const [codigo, setCodigo] = useState(limpar(useSearchParams().get("codigo") ?? ""));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function entrar(e: FormEvent) {
    e.preventDefault();
    if (codigo.length < 6) return setErro("O código tem 6 letras e números.");
    setOcupado(true);
    setErro(null);
    try {
      const id = await entrarNoClube(codigo);
      if (!id) {
        setErro("Não achamos nenhum clube com esse código. Confira com quem te convidou.");
        setOcupado(false);
      } else router.replace(`/clubes/${id}/bem-vinda`);
    } catch (x) {
      setErro(x instanceof ConviteInvalido ? x.message.charAt(0).toUpperCase() + x.message.slice(1) : "Não deu para entrar agora. Tente de novo.");
      setOcupado(false);
    }
  }

  return (
    <form onSubmit={entrar} className="mx-auto w-full max-w-[520px] px-6 pt-8 pb-10 lg:pt-14">
      <Titulo nivel="tela">entrar num clube</Titulo>
      <p className="mt-1 text-[14px] text-cinza">Digite o código do convite. Se você abriu o link, ele já vem preenchido.</p>
      <input
        autoFocus={!codigo}
        value={codigo}
        onChange={(e) => setCodigo(limpar(e.target.value))}
        aria-label="Código do convite"
        autoCapitalize="characters"
        autoComplete="one-time-code"
        placeholder="ABC123"
        className="mt-6 block w-full rounded-2xl border border-linha bg-creme-quente py-4 text-center font-mono text-[28px] tracking-[.35em] text-bordo uppercase outline-none placeholder:text-cinza/40 focus:border-bordo"
      />
      {erro ? (
        <p role="alert" className="mt-3 text-[13px] text-erro">
          {erro}
        </p>
      ) : null}
      <button type="submit" disabled={ocupado || codigo.length < 6} className="mt-6 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Entrando…" : "Entrar no clube"}
      </button>
    </form>
  );
}

export default function EntrarNoClubePage() {
  return (
    <AppShell aba="clubes">
      <span data-rodape-acao data-sem-mais hidden />
      <ComConta>
        <Suspense>
          <Codigo />
        </Suspense>
      </ComConta>
    </AppShell>
  );
}

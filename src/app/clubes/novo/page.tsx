"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaDoClube } from "@/components/clube/CapaDoClube";
import { EscolherTema, Previa } from "@/components/clube/CaraDoClube";
import { EscolherFoto } from "@/components/clube/EscolherFoto";
import { escolhaDoJeito, type Jeito } from "@/components/clube/Contexto";
import { EscolherJeito } from "@/components/clube/EscolherJeito";
import { ComConta } from "@/components/social/Estados";
import { clube as buscarClube, criarClube, editarClube, linkDeConvite } from "@/lib/clubes";
import { emblemaDe, identidadeInicial, type Identidade } from "@/lib/identidade";

const campo = "mt-1 block w-full rounded-xl border border-linha bg-creme-quente px-4 py-3 text-[16px] outline-none placeholder:text-cinza/70 focus:border-bordo";
const botao = "min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50";

function Passos({ atual }: { atual: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Passo ${atual} de 4`}>
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={`h-1 flex-1 rounded-full ${n <= atual ? "bg-bordo" : "bg-linha"}`} />
      ))}
    </div>
  );
}

function Criar() {
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [nome, setNome] = useState("");
  const [capa, setCapa] = useState<string | null>(null);
  const [foto, setFoto] = useState<string | null>(null);
  const [jeito, setJeito] = useState<Jeito>("votacao");
  const [ident, setIdent] = useState<Identidade>(() => identidadeInicial());
  const [comVisual, setComVisual] = useState(false);
  const [id, setId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [copiado, setCopiado] = useState(false);

  async function criar() {
    setOcupado(true);
    setErro(false);
    try {
      const novo = await criarClube(nome.trim(), "", capa);
      // o selo com as iniciais vira a foto quando ninguém escolheu uma
      const visual = comVisual ? { ...ident, emblema: { ...emblemaDe(ident, nome.trim()), noAvatar: !foto } } : null;
      await editarClube(novo, { escolha: escolhaDoJeito(jeito), ...(foto ? { foto } : {}), ...(visual ? { identidade: visual } : {}) }).catch(() => {});
      const c = await buscarClube(novo).catch(() => null);
      setId(novo);
      setCodigo(c?.codigo ?? "");
      setPasso(4);
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  async function compartilhar() {
    const url = linkDeConvite(codigo);
    const texto = `Vem ler com a gente no ${nome.trim()}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: nome.trim(), text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        setCopiado(true);
      }
    } catch {
      /* fechou o compartilhar */
    }
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-6 pt-4 pb-10 lg:pt-10">
      {passo < 4 ? (
        <button
          type="button"
          onClick={() => (passo === 1 ? router.back() : setPasso(passo - 1))}
          className="-ml-1 min-h-11 px-1 text-[14px] font-semibold text-bordo"
        >
          ← {passo === 1 ? "Voltar" : "Passo anterior"}
        </button>
      ) : null}
      <div className="mt-2">
        <Passos atual={passo} />
      </div>

      {passo === 1 ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (nome.trim()) setPasso(2);
          }}
        >
          <h1 className="mt-6 font-revista text-[30px] leading-tight text-ameixa">Como o clube se chama?</h1>
          <label className="mt-5 block">
            <span className="text-[12px] font-semibold text-cinza">Nome</span>
            <input autoFocus value={nome} onChange={(e) => setNome(e.target.value.slice(0, 60))} placeholder="Clube das quintas" className={campo} />
          </label>
          <div className="mt-5">
            <span className="text-[12px] font-semibold text-cinza">Foto do clube (opcional)</span>
            <div className="mt-2">
              <EscolherFoto valor={foto} aoMudar={setFoto} />
            </div>
          </div>
          <div className="mt-5">
            <span className="text-[12px] font-semibold text-cinza">Capa (opcional)</span>
            <div className="mt-1">
              <CapaDoClube valor={capa} aoMudar={setCapa} />
            </div>
          </div>
          <button type="submit" disabled={!nome.trim()} className={`${botao} mt-8`}>
            Continuar
          </button>
        </form>
      ) : passo === 2 ? (
        <div>
          <h1 className="mt-6 font-revista text-[30px] leading-tight text-ameixa">Qual é a cara do clube?</h1>
          <p className="mt-1 text-[14px] text-cinza">Escolha um tema. Cores, letra e banner vêm junto, e dá para ajustar depois.</p>
          <div className="mt-5">
            <Previa id={comVisual ? { ...ident, emblema: { ...emblemaDe(ident, nome.trim()), noAvatar: !foto } } : identidadeInicial()} nome={nome.trim()} foto={foto} capa={capa} />
          </div>
          <div className="mt-5">
            <EscolherTema
              id={comVisual ? ident : { ...ident, modo: "simples" }}
              aoMudar={(x) => {
                setIdent((a) => ({ ...a, ...x }));
                setComVisual(true);
              }}
            />
          </div>
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-8`}>
            {comVisual ? "Continuar" : "Pular, deixar o visual do app"}
          </button>
        </div>
      ) : passo === 3 ? (
        <div>
          <h1 className="mt-6 font-revista text-[30px] leading-tight text-ameixa">Como vocês escolhem o próximo livro?</h1>
          <p className="mt-1 text-[14px] text-cinza">Dá para mudar depois nos ajustes.</p>
          <div className="mt-5">
            <EscolherJeito valor={jeito} aoMudar={setJeito} />
          </div>
          <button type="button" disabled={ocupado} onClick={criar} className={`${botao} mt-8`}>
            {ocupado ? "Criando…" : "Criar clube"}
          </button>
          {erro ? <p role="alert" className="mt-3 text-[13px] text-erro">Não deu para criar agora. Tente de novo.</p> : null}
        </div>
      ) : (
        <div>
          <h1 className="mt-6 font-revista text-[30px] leading-tight text-ameixa">{nome.trim()} está pronto</h1>
          <p className="mt-1 text-[14px] text-cinza">Agora chame quem vai ler com você.</p>
          {codigo ? (
            <>
              <p className="mt-6 rounded-2xl bg-creme-quente py-4 text-center font-mono text-[26px] tracking-[.3em] text-bordo" aria-label={`Código ${codigo}`}>
                {codigo}
              </p>
              <button type="button" onClick={compartilhar} className={`${botao} mt-4`}>
                {copiado ? "Link copiado" : "Compartilhar convite"}
              </button>
            </>
          ) : null}
          <Link href={id ? `/clubes/${id}/bem-vinda` : "/comunidade"} className="mt-3 flex min-h-12 w-full items-center justify-center rounded-pill border border-bordo/40 text-[15px] font-semibold text-bordo">
            {codigo ? "Chamo depois, ir para o clube" : "Ir para o clube"}
          </Link>
        </div>
      )}
    </div>
  );
}

export default function NovoClubePage() {
  return (
    <AppShell aba="clubes">
      <span data-rodape-acao hidden />
      <ComConta>
        <Criar />
      </ComConta>
    </AppShell>
  );
}

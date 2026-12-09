"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { DESENHOS, tomDoFundo } from "@/components/entrelinhas/desenhos";
import { LivrosDaCarta } from "@/components/entrelinhas/Estante";
import { movimentoReduzido, Palco } from "@/components/entrelinhas/Palco";
import { Recomendacoes } from "@/components/entrelinhas/Recomendacoes";
import { compartilharCarta, type FormatoPeca } from "@/components/entrelinhas/compartilhar";
import { CARTAS, CATALOGO, ehCarta, nomeDaCarta, type CartaId, type Forma } from "@/lib/entrelinhas";
import { marcarVisibilidade } from "@/lib/entrelinhas-store";
import { usePerfil } from "@/lib/perfil-store";

const cheio = "min-h-12 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme hover:bg-bordo-suave";
const claro = "min-h-12 rounded-full bg-papel px-5 text-[15px] font-semibold text-ameixa hover:bg-linha disabled:opacity-50";

export function ResultadoCarta({
  carta: minha,
  afinidade,
  execucaoId,
  respostas,
  puxar = false,
  aoAbrir,
  refazer,
  consulta = false,
  formaDaOutra = null,
}: {
  carta: CartaId;
  afinidade: CartaId | null;
  execucaoId: string;
  /** resultados antigos não guardaram as respostas neste aparelho */
  respostas?: Record<string, string>;
  /** acabou de responder: a carta ainda está entre os livros */
  puxar?: boolean;
  aoAbrir?: () => void;
  refazer: () => void;
  consulta?: boolean;
  formaDaOutra?: Forma | null;
}) {
  const [fechada, setFechada] = useState(puxar);
  const [subindo, setSubindo] = useState(false);
  // as oito cartas embaixo: dá para espiar outra sem perder a sua
  const [vista, setVista] = useState<CartaId>(minha);
  const [livroAberto, setLivroAberto] = useState<number | null>(null);
  const comecouPuxando = useRef(puxar).current;
  const c = CATALOGO[vista];
  const noPerfil = usePerfil((s) => s.cartaLiteraria);
  const atualizar = usePerfil((s) => s.atualizar);
  const tratamento = usePerfil((s) => s.tratamento);
  const forma = consulta ? formaDaOutra : tratamento;
  const nome = nomeDaCarta(vista, forma);
  const [confirmar, setConfirmar] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [formato, setFormato] = useState<FormatoPeca>("stories");
  const [gerando, setGerando] = useState(false);
  const jaGuardada = noPerfil?.carta === minha;

  function guardar() {
    if (noPerfil && noPerfil.carta !== minha && !confirmar) return setConfirmar(true);
    atualizar({ cartaLiteraria: { carta: minha, em: new Date().toISOString(), forma: tratamento ?? undefined } });
    if (execucaoId) void marcarVisibilidade(execucaoId, true);
    setConfirmar(false);
    setAviso(null);
  }

  async function compartilhar() {
    setGerando(true);
    setAviso(null);
    try {
      const r = await compartilharCarta(minha, formato, forma);
      if (r === "baixado") setAviso("A imagem da carta foi baixada.");
    } catch {
      setAviso("Não foi possível gerar a imagem agora.");
    } finally {
      setGerando(false);
    }
  }

  function espiar(k: CartaId) {
    setVista(k);
    setLivroAberto(null);
    window.scrollTo({ top: 0, behavior: movimentoReduzido() ? "auto" : "smooth" });
  }

  return (
    <main
      className="flex min-h-dvh flex-col overflow-x-clip bg-creme font-sans text-ameixa transition-[background-color] duration-1000"
      style={fechada && !subindo ? undefined : { backgroundColor: `color-mix(in srgb, ${DESENHOS[vista].g} ${tomDoFundo(vista) * 100}%, var(--color-creme))` }}
    >
      <header className="mx-auto flex h-14 w-full max-w-[600px] flex-none items-center px-3 pt-[env(safe-area-inset-top)]">
        <Link href="/descobrir" className="flex min-h-11 items-center px-2 text-[14px] font-semibold text-bordo">
          ‹ sair
        </Link>
      </header>

      <div className="mx-auto flex w-full max-w-[560px] flex-col items-center px-5 text-center">
        <h1 aria-live="polite" className="grid min-h-16 place-items-center text-[27px] leading-[1.15] font-medium tracking-[-.025em] text-balance">
          {fechada ? "tem uma carta entre os seus livros" : nome}
        </h1>
        <Palco
          carta={vista}
          forma={forma}
          puxar={comecouPuxando}
          respostas={respostas}
          aoSubir={() => setSubindo(true)}
          aoAbrir={() => {
            setFechada(false);
            aoAbrir?.();
          }}
        />
        <p className="mt-4 mb-6 min-h-6 text-[15px] text-tinta-suave">{!fechada ? "passe o dedo para ler a frase do fundo" : subindo ? "" : "puxe a carta para cima"}</p>
      </div>

      {fechada ? null : (
        <div className={`flex-1 rounded-t-[32px] bg-creme ${comecouPuxando ? "animate-[subir_.7s_ease-out_both] motion-reduce:animate-none" : ""}`}>
          <div className="mx-auto w-full max-w-[560px] space-y-9 px-5 pt-8 pb-[max(48px,env(safe-area-inset-bottom))]">
            <section>
              <p className="font-revista text-[23px] leading-[1.32] text-bordo italic">{c.assinatura}</p>
              <div className="mt-3.5 space-y-3 text-[16px] leading-relaxed">
                {c.descricao.map((t) => (
                  <p key={t}>{t}</p>
                ))}
              </div>
              <p className="mt-3 text-[15px] text-cinza">{c.tracos.join(", ").toLowerCase()}</p>
              {afinidade && vista === minha ? (
                <p className="mt-3 text-[15px]">
                  Também há em você um pouco de <b className="font-semibold">{nomeDaCarta(afinidade, forma)}</b>.
                </p>
              ) : null}

              {consulta ? (
                <Link href="/nas-entrelinhas" className={`${cheio} mt-6 inline-flex items-center`}>
                  Descobrir minha carta
                </Link>
              ) : vista !== minha ? (
                <button type="button" onClick={() => espiar(minha)} className={`${cheio} mt-6`}>
                  Voltar para a minha carta
                </button>
              ) : confirmar ? (
                <div className="mt-6 rounded-[20px] bg-creme-quente p-[18px]">
                  <p className="text-[15px]">
                    Seu perfil mostra <b className="font-semibold">{ehCarta(noPerfil?.carta) ? nomeDaCarta(noPerfil.carta, forma) : "outra carta"}</b>. Substituir por {nome}?
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={guardar} className={cheio}>
                      Substituir
                    </button>
                    <button type="button" onClick={() => setConfirmar(false)} className={claro}>
                      Manter a atual
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  {jaGuardada ? (
                    <Link href="/perfil" className={`${claro} col-span-2 flex items-center justify-center`}>
                      ✓ No seu perfil
                    </Link>
                  ) : (
                    <button type="button" onClick={guardar} className={`${cheio} col-span-2`}>
                      Guardar no perfil
                    </button>
                  )}
                  <label className="relative">
                    <span className="sr-only">Formato da imagem</span>
                    <select value={formato} onChange={(e) => setFormato(e.target.value as FormatoPeca)} className={`${claro} w-full appearance-none`}>
                      <option value="stories">Stories</option>
                      <option value="quadrado">Quadrado</option>
                      <option value="vertical">Vertical</option>
                    </select>
                    <span aria-hidden className="pointer-events-none absolute top-1/2 right-5 -translate-y-1/2 text-[11px] text-cinza">▾</span>
                  </label>
                  <button type="button" onClick={compartilhar} disabled={gerando} className={claro}>
                    {gerando ? "Preparando…" : "Compartilhar"}
                  </button>
                </div>
              )}
              {aviso ? (
                <p role="status" className="mt-3 text-[14px] text-cinza">
                  {aviso}
                </p>
              ) : null}
            </section>

            {consulta ? null : (
              <>
                <Recomendacoes key={vista} carta={vista} />
                {respostas ? <LivrosDaCarta carta={vista} respostas={respostas} aberto={livroAberto} abrir={setLivroAberto} /> : null}
                <section>
                  <h2 className="text-[20px] font-medium tracking-[-.025em]">as oito cartas</h2>
                  <div className="-mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pt-1.5 pb-4">
                    {CARTAS.map((k) => (
                      <button key={k} type="button" aria-label={nomeDaCarta(k, forma)} aria-pressed={k === vista} onClick={() => espiar(k)} className={`flex-none rounded-[10px] ${k === vista ? "outline-2 outline-offset-3 outline-bordo" : ""}`}>
                        <ArteCarta carta={k} forma={forma} largura={116} decorativa />
                      </button>
                    ))}
                  </div>
                  <button type="button" onClick={refazer} className="mt-2 min-h-11 text-[14px] font-semibold text-bordo">
                    Refazer o teste
                  </button>
                </section>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

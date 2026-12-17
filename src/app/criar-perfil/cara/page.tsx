"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AjustarFoto } from "@/components/AjustarFoto";
import { Passo } from "@/components/onboarding/Passo";
import { BotaoLink } from "@/components/ui/Botao";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import { reduzirImagem } from "@/lib/imagem";
import { usePerfil } from "@/lib/perfil-store";
import { TEMAS_APP, temaApp } from "@/lib/temas";

type Folha = "capa" | "foto" | "bio" | null;

function FolhaInferior({ titulo, sub, fechar, children }: { titulo: string; sub: string; fechar: () => void; children: ReactNode }) {
  return createPortal(
    <div className="fixed inset-0 z-[80]">
      <button type="button" aria-label="Fechar" onClick={fechar} className="absolute inset-0 size-full bg-[#27272566]" />
      <section role="dialog" aria-modal aria-label={titulo} className="absolute inset-x-0 bottom-0 mx-auto max-w-[480px] rounded-t-[28px] bg-creme-quente px-5 pt-6 pb-[max(28px,env(safe-area-inset-bottom))] text-ameixa">
        <p className="font-revista text-[24px] leading-tight">{titulo}</p>
        <p className="mt-1 text-[14px] text-cinza">{sub}</p>
        {children}
      </section>
    </div>,
    document.body,
  );
}

const botaoCheio = "min-h-[52px] w-full rounded-full bg-bordo text-[15px] font-semibold text-creme";
const botaoContorno = "min-h-[52px] w-full rounded-full border border-linha text-[15px] font-semibold";

export default function CaraPage() {
  const { nome, usuario, foto, frase, tema, capaImagem, capaPosY } = usePerfil();
  const atualizar = usePerfil((s) => s.atualizar);
  const fotoRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);
  const capaRef = useRef<HTMLInputElement>(null);
  const [fotoParaAjustar, setFotoParaAjustar] = useState<string | null>(null);
  const [capaParaAjustar, setCapaParaAjustar] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [folha, setFolha] = useState<Folha>(null);
  const atual = temaApp(tema) ?? TEMAS_APP[0];
  const c = coresDaCarteirinha(atual.id, false);
  const cor = c.frente;

  async function abrir(f: File | undefined, tipo: "foto" | "capa") {
    if (!f) return;
    setFolha(null);
    try {
      setErro(null);
      if (tipo === "foto") setFotoParaAjustar(await reduzirImagem(f, 1600, 0.9));
      else setCapaParaAjustar(await reduzirImagem(f, 3000, 0.92));
    } catch {
      setErro("não deu pra abrir essa imagem. tente outra.");
    }
  }
  const entrada = (ref: React.RefObject<HTMLInputElement | null>, tipo: "foto" | "capa", camera?: boolean) => (
    <input ref={ref} type="file" accept="image/*" {...(camera ? { capture: "user" as const } : {})} hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void abrir(f, tipo); }} />
  );

  return (
    <Passo
      voltar={{ href: "/criar-perfil/gente", rotulo: "gente" }}
      passo={7}
      totalPassos={7}
      titulo="este é o seu *perfil*."
      descricao="toque no que quiser mudar. tudo é opcional e dá pra mudar depois."
      rodape={
        <div className="flex flex-col gap-0.5">
          <BotaoLink href="/bem-vinda/abrindo">continuar</BotaoLink>
          <Link href="/bem-vinda/abrindo" className="flex min-h-11 items-center justify-center text-[15px] font-semibold text-cinza">escolher depois</Link>
        </div>
      }
    >
      {/* o cartão do perfil: cada parte é um botão */}
      <div className="overflow-hidden rounded-[24px] transition-colors" style={{ background: cor.fundo, color: cor.texto }}>
        <button
          type="button"
          onClick={() => setFolha("capa")}
          aria-label="mudar a capa"
          className="relative block h-[72px] w-full bg-cover"
          style={capaImagem ? { backgroundImage: `url("${capaImagem}")`, backgroundPosition: `center ${capaPosY ?? 50}%` } : { background: c.capa }}
        >
          <span className="absolute top-2.5 right-2.5 flex h-7 items-center gap-1.5 rounded-full bg-[#ffffffd9] px-3 text-[13px] font-semibold text-ameixa">
            <svg aria-hidden width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8" /><circle cx="8.5" cy="11" r="1" fill="currentColor" /><circle cx="12" cy="8" r="1" fill="currentColor" /><circle cx="15.5" cy="11" r="1" fill="currentColor" /></svg>
            mudar a capa
          </span>
        </button>
        <div className="-mt-[30px] flex items-end gap-3 px-5">
          <button type="button" onClick={() => setFolha("foto")} aria-label={foto ? "trocar a foto" : "colocar uma foto"} className="relative size-[68px] flex-none rounded-full" style={{ background: cor.fundo, padding: 4 }}>
            <span className="grid size-full place-items-center overflow-hidden rounded-full bg-[#fffefa] text-[#75132c]">
              {foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto} alt="" className="size-full object-cover object-[50%_30%]" />
              ) : (
                <span className="font-revista text-[28px] leading-none">{(nome.trim()[0] ?? "b").toLowerCase()}</span>
              )}
            </span>
            <span aria-hidden className="absolute -right-1 -bottom-1 grid size-7 place-items-center rounded-full" style={{ background: cor.acento, color: cor.fundo, border: `2px solid ${cor.fundo}` }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.500 3.500 0 100 7 3.500 3.500 0 000-7z" /></svg>
            </span>
          </button>
          <div className="min-w-0 pb-1">
            <p className="text-[20px] leading-[1.15] font-medium tracking-[-.025em] break-words">{nome || "seu nome"}</p>
            <p className="text-[13px] opacity-80">@{usuario || "seu.usuario"}</p>
          </div>
        </div>
        <button type="button" onClick={() => setFolha("bio")} aria-label="escrever a bio" className="m-5 mt-3 flex w-[calc(100%-40px)] items-start gap-2.5 rounded-2xl border-[1.5px] border-dashed px-3.5 py-2.5 text-left" style={{ borderColor: `${cor.texto}66` }}>
          <span className="font-revista min-w-0 flex-1 text-[17px] leading-[1.3] break-words" style={{ color: frase ? cor.acento : `${cor.texto}aa` }}>{frase ? `“${frase}”` : "escreva sua bio"}</span>
          <svg aria-hidden className="mt-[3px] flex-none opacity-70" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z" /></svg>
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-xs font-medium text-bordo-suave">{erro}</p> : null}
      {entrada(fotoRef, "foto")}
      {entrada(cameraRef, "foto", true)}
      {entrada(capaRef, "capa")}

      <section className="mt-4">
        <h2 className="font-revista text-[18px] text-bordo">o <em>tema</em></h2>
        <p className="text-[12px] text-cinza">muda o app inteiro, não só o cartão</p>
        <div role="radiogroup" aria-label="Tema do perfil" className="mt-2 grid grid-cols-4 gap-x-2.5 gap-y-2 p-[3px]">
          {TEMAS_APP.map((t) => {
            const v = t.claro;
            const on = atual.id === t.id;
            return (
              <button key={t.id} type="button" role="radio" aria-checked={on} aria-label={`${t.nome} ${t.descricao}`} onClick={() => atualizar({ tema: t.id })} className="min-w-0 text-center">
                <span aria-hidden className={`flex h-8 overflow-hidden rounded-lg border border-linha ${on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme" : ""}`}>
                  {[v.fundo, v.acento, v.primaria].map((cc, i) => <span key={i} className="flex-1" style={{ background: cc }} />)}
                </span>
                <span className={`mt-1 block text-[11.5px] leading-tight font-medium [overflow-wrap:anywhere] ${on ? "text-ameixa" : "text-cinza"}`}>{t.nome}</span>
              </button>
            );
          })}
        </div>
      </section>

      {folha === "foto" ? (
        <FolhaInferior titulo="sua foto" sub="pode ser qualquer uma, e dá pra trocar quando quiser" fechar={() => setFolha(null)}>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" onClick={() => fotoRef.current?.click()} className={botaoCheio}>escolher da galeria</button>
            <button type="button" onClick={() => cameraRef.current?.click()} className={botaoContorno}>tirar agora</button>
            {foto ? <button type="button" onClick={() => { atualizar({ foto: null }); setFolha(null); }} className="min-h-11 text-[15px] font-semibold text-cinza">tirar a foto</button> : null}
          </div>
        </FolhaInferior>
      ) : null}
      {folha === "capa" ? (
        <FolhaInferior titulo="sua capa" sub="uma foto para a faixa do seu perfil" fechar={() => setFolha(null)}>
          <div className="mt-4 flex flex-col gap-2">
            <button type="button" onClick={() => capaRef.current?.click()} className={botaoCheio}>{capaImagem ? "trocar a foto de capa" : "escolher uma foto de capa"}</button>
            {capaImagem ? <button type="button" onClick={() => { setCapaParaAjustar(capaImagem); setFolha(null); }} className={botaoContorno}>ajustar a capa</button> : null}
            <button type="button" onClick={() => { atualizar({ capaImagem: null, capaPosY: 50 }); setFolha(null); }} className={capaImagem ? "min-h-11 text-[15px] font-semibold text-cinza" : botaoContorno}>{capaImagem ? "tirar a capa" : "sem foto, usar a cor do tema"}</button>
          </div>
        </FolhaInferior>
      ) : null}
      {folha === "bio" ? (
        <FolhaInferior titulo="sua bio" sub="uma frase que aparece embaixo do seu nome" fechar={() => setFolha(null)}>
          <div className="mt-4">
            <input autoFocus maxLength={80} value={frase} onChange={(e) => atualizar({ frase: e.target.value })} placeholder="escreva sua bio" aria-label="sua bio" className="font-revista h-14 w-full rounded-2xl border-[1.5px] border-bordo bg-white px-4 text-[17px] outline-none" />
            <p className="mt-2 px-1 text-[13px] text-cinza">até 80 letras</p>
            <button type="button" onClick={() => setFolha(null)} className={`${botaoCheio} mt-4`}>pronto</button>
          </div>
        </FolhaInferior>
      ) : null}

      {fotoParaAjustar ? (
        <AjustarFoto src={fotoParaAjustar} onCancelar={() => setFotoParaAjustar(null)} onPronto={(dataUrl) => { atualizar({ foto: dataUrl }); setFotoParaAjustar(null); }} />
      ) : null}
      {capaParaAjustar ? (
        <AjustarFoto
          src={capaParaAjustar}
          formato="capa"
          posY={capaParaAjustar === capaImagem ? (capaPosY ?? 50) : 50}
          onCancelar={() => setCapaParaAjustar(null)}
          onPronto={(dataUrl, posY) => { atualizar({ capaImagem: dataUrl, capaPosY: posY ?? 50 }); setCapaParaAjustar(null); }}
        />
      ) : null}
    </Passo>
  );
}

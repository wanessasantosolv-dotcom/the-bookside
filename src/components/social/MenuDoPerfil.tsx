"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { confirmar } from "@/components/ui/Confirmacao";
import { avisar } from "@/lib/aviso";
import { bloquearPessoa, denunciarPessoa, reativarPessoa, silenciarPessoa, silenciados, useBloqueios, type MotivoDenuncia } from "@/lib/bloqueios";
import { useMeuId } from "@/lib/social";

const MOTIVOS: { id: MotivoDenuncia; nome: string }[] = [
  { id: "spam", nome: "spam ou propaganda" },
  { id: "assedio", nome: "assédio, ofensa ou ameaça" },
  { id: "falso", nome: "perfil falso ou se passando por outra pessoa" },
  { id: "improprio", nome: "conteúdo impróprio" },
  { id: "outro", nome: "outro motivo" },
];

/** o "⋯" no topo do perfil de outra pessoa: abre uma folha com silenciar, denunciar e bloquear */
export function MenuDoPerfil({ id, nome }: { id: string; nome: string }) {
  const eu = useMeuId();
  const router = useRouter();
  const mudos = useBloqueios((s) => s.mudos);
  const [aberto, setAberto] = useState(false);
  const [tela, setTela] = useState<"menu" | "denuncia">("menu");
  const [motivo, setMotivo] = useState<MotivoDenuncia | null>(null);
  const [detalhe, setDetalhe] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const folha = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);
  const muda = mudos.has(id);

  useEffect(() => { void silenciados(); }, []);
  useEffect(() => {
    if (!aberto) return;
    folha.current?.querySelector("button")?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); fechar(); }
    };
    document.addEventListener("keydown", tecla, true);
    const rolagem = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tecla, true);
      document.body.style.overflow = rolagem;
      botao.current?.focus();
    };
  }, [aberto, tela]);

  if (!eu || eu === id) return null;

  function fechar() {
    setAberto(false);
    setTela("menu");
    setMotivo(null);
    setDetalhe("");
  }

  async function alternarSilencio() {
    fechar();
    setOcupado(true);
    try {
      if (muda) await reativarPessoa(id);
      else await silenciarPessoa(id);
      avisar(muda ? `${nome} voltou ao seu feed` : `${nome} silenciada. ela não sabe, e vocês continuam se seguindo.`);
    } catch {
      avisar("não deu para salvar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function bloquear() {
    fechar();
    if (!(await confirmar(`bloquear ${nome}? ela deixa de ver seu perfil e suas publicações, e você deixa de ver as dela. vocês deixam de se seguir. ela não é avisada. dá para desbloquear em configurações.`, { sim: "bloquear", perigo: true }))) return;
    setOcupado(true);
    try {
      await bloquearPessoa(id);
      avisar("bloqueada");
      router.back();
    } catch {
      avisar("não deu para bloquear agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  async function enviarDenuncia() {
    if (!motivo) return;
    setOcupado(true);
    try {
      await denunciarPessoa(id, motivo, detalhe);
      fechar();
      avisar("denúncia enviada. a gente vai ler. se quiser, bloqueie também pelo ⋯.");
    } catch {
      avisar("não deu para enviar agora. tente de novo.");
    } finally {
      setOcupado(false);
    }
  }

  const linha = "flex min-h-14 w-full items-center gap-3 px-5 text-left text-[17px] hover:bg-papel";
  const traco = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <>
      <button ref={botao} type="button" onClick={() => setAberto(true)} disabled={ocupado} aria-label="mais opções" aria-haspopup="dialog" className="flex size-11 items-center justify-center rounded-full text-[var(--acc)]">
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
      </button>
      {aberto && typeof document !== "undefined"
        ? createPortal(
            <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 sm:items-center" onClick={fechar}>
              <div ref={folha} role="dialog" aria-modal="true" aria-label={`opções de ${nome}`} onClick={(e) => e.stopPropagation()} className="w-full max-w-[420px] overflow-hidden rounded-t-2xl bg-creme-quente pb-[env(safe-area-inset-bottom)] text-ameixa sm:rounded-2xl">
                {tela === "menu" ? (
                  <>
                    <p className="px-5 pt-4 pb-2 text-[13px] text-cinza">{nome}</p>
                    <button type="button" onClick={() => void alternarSilencio()} className={linha}>
                      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" {...traco}><path d="M11 5L6 9H3v6h3l5 4z" /><path d="M16 9l5 6M21 9l-5 6" /></svg>
                      {muda ? `Reativar ${nome}` : `Silenciar ${nome}`}
                    </button>
                    <button type="button" onClick={() => setTela("denuncia")} className={linha}>
                      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" {...traco}><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
                      Denunciar
                    </button>
                    <button type="button" onClick={() => void bloquear()} className={`${linha} text-erro`}>
                      <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" {...traco}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>
                      Bloquear {nome}
                    </button>
                    <button type="button" onClick={fechar} className={`${linha} justify-center border-t border-linha font-semibold`}>Cancelar</button>
                  </>
                ) : (
                  <>
                    <p className="px-5 pt-4 pb-1 text-[17px] font-semibold">Denunciar {nome}</p>
                    <p className="px-5 pb-2 text-[13px] text-cinza">o que está acontecendo? ela não é avisada.</p>
                    <div role="radiogroup" aria-label="motivo da denúncia">
                      {MOTIVOS.map((m) => (
                        <button key={m.id} type="button" role="radio" aria-checked={motivo === m.id} onClick={() => setMotivo(m.id)} className={`${linha} justify-between text-[15px]`}>
                          {m.nome}
                          <span aria-hidden className={`size-5 flex-none rounded-full border-2 ${motivo === m.id ? "border-bordo bg-bordo shadow-[inset_0_0_0_3px_var(--color-creme-quente)]" : "border-campo"}`} />
                        </button>
                      ))}
                    </div>
                    <label className="block px-5 pt-2 text-[13px] text-cinza">
                      quer contar mais? (opcional)
                      <textarea value={detalhe} onChange={(e) => setDetalhe(e.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-xl border border-campo bg-creme-quente p-3 text-[16px] text-ameixa" />
                    </label>
                    <div className="flex gap-2 px-5 py-4">
                      <button type="button" onClick={() => setTela("menu")} className="min-h-11 flex-1 rounded-full border border-campo text-[15px] font-semibold">voltar</button>
                      <button type="button" onClick={() => void enviarDenuncia()} disabled={!motivo || ocupado} className="min-h-11 flex-1 rounded-full bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">enviar denúncia</button>
                    </div>
                  </>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

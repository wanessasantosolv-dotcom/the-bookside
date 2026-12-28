"use client";

import { mostrarLink } from "@/components/ui/Confirmacao";
import { avisar } from "@/lib/aviso";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { EstanteInfo } from "@/lib/estantes";
import type { StatusLivro } from "@/lib/perfil-store";

/** um menu que abre embaixo de um botão e fecha ao tocar fora ou no Esc */
function Menu({
  botao,
  rotulo,
  children,
  alinhar = "esquerda",
  classeBotao,
}: {
  botao: ReactNode;
  rotulo: string;
  children: (fechar: () => void) => ReactNode;
  alinhar?: "esquerda" | "direita";
  classeBotao: string;
}) {
  const [aberto, setAberto] = useState(false);
  const [mobile, setMobile] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1023.98px)");
    const atualizar = () => { setMobile(media.matches); setAberto(false); };
    atualizar();
    media.addEventListener("change", atualizar);
    return () => media.removeEventListener("change", atualizar);
  }, []);
  useEffect(() => {
    if (!aberto) return;
    if (mobile) {
      const d = dialogo.current;
      d?.showModal();
      return () => d?.close();
    }
    const fora = (e: MouseEvent) =>
      caixa.current && !caixa.current.contains(e.target as Node) && setAberto(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("mousedown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto, mobile]);
  const fechar = () => setAberto(false);
  return (
    <div ref={caixa} className="relative min-w-0">
      <button type="button" aria-haspopup={mobile ? "dialog" : "menu"} aria-expanded={aberto}
        aria-label={rotulo} onClick={() => setAberto(v => !v)} className={classeBotao}>
        {botao}
      </button>
      {aberto && mobile ? (
        <dialog ref={dialogo} aria-label={rotulo}
          onCancel={e => { e.preventDefault(); fechar(); }}
          onClick={e => { if (e.target === e.currentTarget) fechar(); }}
          className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[80dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-[16px] border border-linha bg-creme-quente p-0 text-ameixa backdrop:bg-black/40">
          <div className="pb-[max(16px,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between border-b border-linha px-4 py-2">
              <span className="text-sm font-semibold">{rotulo}</span>
              <button type="button" aria-label="Fechar menu" onClick={fechar} className="grid size-9 place-items-center rounded-full border border-linha bg-papel text-bordo focus-visible:outline-2 focus-visible:outline-bordo">✕</button>
            </div>
            <div role="menu">{children(fechar)}</div>
          </div>
        </dialog>
      ) : aberto ? (
        <div role="menu" className={`absolute top-full z-30 mt-2 min-w-[220px] overflow-hidden rounded-[12px] border border-linha bg-creme-quente py-2 shadow-[0_18px_40px_-20px_rgba(43,20,32,.45)] ${alinhar === "direita" ? "right-0" : "left-0"}`}>
          {children(fechar)}
        </div>
      ) : null}
    </div>
  );
}

const itemMenu =
  "flex min-h-12 w-full items-center gap-3 px-4 text-left text-[15px] text-ameixa hover:bg-rosa-fundo";

function Icone({ d, cheio }: { d: string; cheio?: boolean }) {
  return (
    <svg
      aria-hidden
      className="flex-none"
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill={cheio ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {d.split(" M").map((p, i) => (
        <path key={i} d={i ? `M${p}` : p} />
      ))}
    </svg>
  );
}

const ICONE = {
  livro: "M4 19.5V5.5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v14 M6.5 22a2 2 0 0 1-2-2 2 2 0 0 1 2-2H19",
  marcador: "M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z",
  coracao: "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z",
  compartilhar: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.6 13.5l6.8 4 M15.4 6.5l-6.8 4",
  mais: "M5 12h.01 M12 12h.01 M19 12h.01",
  editar: "M12 20h9 M4 16l11-11 4 4-11 11H4v-4z",
  ficha: "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  juntos: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2z M17 4a4 4 0 0 1 0 7 M18 14a5 5 0 0 1 4 5v2",
  remover: "M4 6h16 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7",
  seta: "M6 9l6 6 6-6",
};

const rotuloStatus: Record<string, string> = {
  quero: "quero ler",
  lendo: "lendo agora",
  lido: "lido",
  pausado: "pausado",
  abandonado: "abandonado",
  tenho: "só tenho",
};

const redondo =
  "flex size-10 flex-none items-center justify-center rounded-full border border-linha text-ameixa hover:text-bordo";

/**
 * A linha de ações do livro: o status (o único botão cheio), as estantes,
 * favoritar, compartilhar e um menu com o resto.
 */
export function AcoesDoLivro({
  id,
  titulo,
  status,
  amei,
  estantes,
  naEstante,
  salvo,
  onMarcar,
  onAmei,
  onEstante,
  onTirar,
  releitura,
  onCancelarReleitura,
  onTrocarCapa,
  onEditarInfo,
}: {
  id: string;
  titulo: string;
  status: StatusLivro | null;
  amei: boolean;
  /** as estantes criadas pela pessoa */
  estantes: EstanteInfo[];
  /** em quais delas o livro está */
  naEstante: string[];
  salvo: boolean;
  onMarcar: (s: StatusLivro) => void;
  onAmei: () => void;
  onEstante: (id: string) => void;
  onTrocarCapa: () => void;
  onEditarInfo: () => void;
  onTirar: () => void;
  releitura: boolean;
  onCancelarReleitura: () => void;
}) {
  const router = useRouter();
  const fora = status === null || status === "tenho";
  async function compartilhar() {
    // lendo ou lido: compartilhar é criar o story deste livro (lendo agora / terminei)
    if (status === "lido" || status === "lendo") {
      router.push(`/story?tipo=${status === "lido" ? "terminei" : "lendo"}&livro=${encodeURIComponent(id)}`);
      return;
    }
    const url = `${window.location.origin}/livro/${encodeURIComponent(id)}`;
    try {
      if (navigator.share) {
        try {
          await navigator.share({ title: `${titulo} · the bookside`, url });
          return;
        } catch (erro) {
          if (erro instanceof Error && erro.name === "AbortError") return;
        }
      }
      await navigator.clipboard.writeText(url);
      avisar("link copiado");
    } catch {
      void mostrarLink(url);
    }
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-linha bg-papel p-2">
    {fora ? (
      // ainda sem lista de leitura: as três escolhas à mostra, um toque cada
      <div role="group" aria-label="adicionar à estante" className="grid w-full grid-cols-3 gap-1.5">
        {([["quero", "quero ler"], ["lendo", "lendo"], ["lido", "já li"]] as const).map(([s, nome], i) => (
          <button key={s} type="button" onClick={() => { onMarcar(s); if (s !== "lido") avisar(`na estante: ${rotuloStatus[s].toLowerCase()}`); }} className={`min-h-12 rounded-[13px] px-2 text-[14px] font-semibold ${i ? "border border-bordo/30 text-bordo hover:border-bordo" : "bg-bordo text-creme hover:bg-bordo-suave"}`}>{nome}</button>
        ))}
      </div>
    ) : (
    <div className="flex flex-wrap items-center gap-2">
      {/* o status: o botão principal */}
      <Menu
        rotulo={status ? `status: ${rotuloStatus[status]}. trocar` : "adicionar à estante"}
        classeBotao="flex min-h-10 items-center gap-2 rounded-pill bg-bordo px-3 text-[15px] font-semibold text-creme hover:bg-bordo-suave"
        botao={
          <>
            <Icone d={ICONE.livro} />
            {releitura && status === "lendo" ? "relendo" : status === "lendo" ? "lendo" : status ? rotuloStatus[status] : "adicionar"}
            <Icone d={ICONE.seta} />
          </>
        }
      >
        {(fechar) =>
          (["quero", "lendo", "lido", "pausado", "abandonado", "tenho"] as StatusLivro[])
            // "só tenho" vale para quem ainda não começou o livro
            .filter((s) => s !== "tenho" || (status === "quero" && !releitura))
            .map((s) => (
              <button
                key={s}
                type="button"
                role="menuitemradio"
                aria-checked={status === s}
                onClick={() => {
                  fechar();
                  onMarcar(s);
                  if (s !== status && (s === "quero" || s === "lendo")) avisar(`na estante: ${rotuloStatus[s].toLowerCase()}`);
                  if (s !== status && s === "tenho") avisar("guardado em meus livros");
                }}
                className={itemMenu}
              >
                <span aria-hidden className="w-4 text-bordo">
                  {status === s ? "✓" : ""}
                </span>
                {status === "lido" && s === "lendo" ? "começar releitura" : status === "lido" && s === "quero" ? "quero reler" : rotuloStatus[s]}
              </button>
            ))
        }
      </Menu>

      {status === "lendo" ? <Link href={`/foco?livro=${encodeURIComponent(id)}`} aria-label="ler agora" title="ler agora" className="flex size-10 flex-none items-center justify-center rounded-full bg-manteiga text-[#75132c]"><Icone d="M12 9v4l3 2 M9 2h6 M12 2v3 M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z" /></Link> : null}
    </div>
    )}
    <div className={`flex flex-wrap items-center gap-1 ${fora ? "w-full justify-between px-1" : ""}`}>
      <button
        type="button"
        aria-pressed={amei}
        aria-label={amei ? "tirar dos favoritos" : "favoritar"}
        title={amei ? "favorito" : "favoritar"}
        onClick={onAmei}
        key={amei ? "amei" : "nao"}
        className={`${redondo} ${amei ? "pulo-coracao !border-bordo bg-bordo !text-creme" : ""}`}
      >
        <Icone d={ICONE.coracao} cheio={amei} /><span className="sr-only">{amei ? "Favorito" : "Favoritar"}</span>
      </button>

      {/* estantes */}
      <Menu
        rotulo="listas"
        classeBotao={redondo}
        botao={<><Icone d={ICONE.marcador} cheio={naEstante.length > 0} /><span className="sr-only">Estantes</span></>}
      >
        {(fechar) => (
          <>
            <p className="px-4 pt-2 pb-1 text-[11px] font-semibold tracking-[.14em] text-cinza uppercase">
              suas listas
            </p>
            {estantes.length ? (
              estantes.map((e) => {
                const on = naEstante.includes(e.id);
                return (
                  <button
                    key={e.id}
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={on}
                    onClick={() => { onEstante(e.id); avisar(on ? `saiu de ${e.nome}` : `entrou em ${e.nome}`); }}
                    className={itemMenu}
                  >
                    <span
                      aria-hidden
                      className="size-2.5 flex-none rounded-full"
                      style={{ background: e.etiqueta.fundo }}
                    />
                    <span className="flex-1">{e.nome}</span>
                    <span aria-hidden className="text-bordo">{on ? "✓" : ""}</span>
                  </button>
                );
              })
            ) : (
              <p className="px-4 py-2 text-[13px] text-cinza">você ainda não criou listas.</p>
            )}
            <Link href="/estantes/nova" onClick={fechar} className={`${itemMenu} text-bordo`}>
              + nova lista
            </Link>
          </>
        )}
      </Menu>


      <button
        type="button"
        onClick={compartilhar}
        aria-label={status === "lido" || status === "lendo" ? "compartilhar como story" : "compartilhar o livro"}
        className={redondo}
      >
        <Icone d={ICONE.compartilhar} /><span className="sr-only">Compartilhar</span>
      </button>

      {/* o resto */}
      <Menu rotulo="mais ações" classeBotao={redondo} botao={<><Icone d={ICONE.mais} /><span className="sr-only">Mais</span></>} alinhar="direita">
        {(fechar) => (
          <>
            {salvo ? <button type="button" className={itemMenu} onClick={() => { fechar(); onTrocarCapa(); }}><Icone d="M4 7h3l2-3h6l2 3h3v13H4z M12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7" />trocar capa</button> : null}
            {salvo ? <button type="button" className={itemMenu} onClick={() => { fechar(); onEditarInfo(); }}><Icone d={ICONE.editar} />editar informações e gêneros</button> : null}
            <Link href={`/livro/${id}/avaliar`} onClick={fechar} className={itemMenu}>
              <Icone d={ICONE.ficha} />escrever ou editar a ficha
            </Link>
            {status === "lendo" || status === "quero" ? (
              <Link href={`/co-read/novo?livro=${id}`} onClick={fechar} className={itemMenu}>
                <Icone d={ICONE.juntos} />começar a ler junto
              </Link>
            ) : null}
            {releitura ? <button type="button" className={itemMenu} onClick={() => { fechar(); onCancelarReleitura(); }}><Icone d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5" />cancelar releitura</button> : null}
            {salvo ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    fechar();
                    onTirar();
                  }}
                  className={`${itemMenu} border-t border-linha !text-erro`}
                >
                  <Icone d={ICONE.remover} />tirar da estante
                </button>
              </>
            ) : null}
          </>
        )}
      </Menu>
    </div>
    </div>
  );
}

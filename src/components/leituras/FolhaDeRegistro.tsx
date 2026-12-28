"use client";

import { useEffect, useState } from "react";
import { CamposProgresso } from "@/components/CamposProgresso";
import { CapaLivro } from "@/components/CapaLivro";
import { PainelContextual } from "@/components/PainelContextual";
import { PerguntaTermino } from "@/components/PerguntaTermino";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { atualizarValor, registroDoLivro, salvarRegistro } from "@/lib/progresso-pessoal";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** "em que página você parou?": número grande, de 10 em 10 ou arrastando; capítulos e áudio em "outro jeito" */
export function RegistrarLeitura({ l, aoFechar, aoTerminar }: { l: LivroSalvo; aoFechar: () => void; aoTerminar: () => void }) {
  const editar = usePerfil((s) => s.editarLivro);
  const [r, setR] = useState(() => registroDoLivro(l));
  const [simples, setSimples] = useState(r.unidade === "pagina" && r.total > 0);
  const andou = r.valor - (l.paginaAtual ?? 0);
  const fim = r.total > 0 && r.valor >= r.total;
  const passo = "size-14 flex-none rounded-full bg-papel text-[16px] font-semibold disabled:opacity-40";
  return (
    <PainelContextual fecharFora titulo={simples ? "em que página você parou?" : "registrar leitura"} aoFechar={aoFechar}>
      <div className="mt-3 flex items-center gap-3">
        <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className="w-12 [&>span:last-child]:hidden" />
        <p className="min-w-0 font-revista text-[22px] leading-tight">{tituloLimpo(l.titulo)}</p>
      </div>
      {simples ? (
        <div className="pt-5">
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="menos 10 páginas" disabled={!r.valor} onClick={() => setR(atualizarValor(r, r.valor - 10))} className={passo}>−10</button>
            <div className="min-w-0 text-center">
              <input
                type="number"
                inputMode="numeric"
                aria-label="página"
                min={0}
                max={r.total}
                value={r.valor || ""}
                placeholder="0"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))}
                className="w-[170px] [appearance:textfield] rounded-xl bg-transparent text-center text-[60px]! leading-none font-medium tracking-[-.05em] text-bordo [&::-webkit-inner-spin-button]:appearance-none"
              />
              <p className="mt-1 text-[15px] text-cinza">de {r.total}</p>
            </div>
            <button type="button" aria-label="mais 10 páginas" disabled={fim} onClick={() => setR(atualizarValor(r, r.valor + 10))} className={passo}>+10</button>
          </div>
          <input type="range" aria-label="arraste até a página" min={0} max={r.total} value={r.valor} onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))} className="mt-3 block h-11 w-full accent-bordo" />
          <p className="min-h-6 text-center text-[15px]">
            {andou > 0 ? `${andou} ${andou === 1 ? "página" : "páginas"} desde a última vez` : andou < 0 ? `voltando ${-andou} ${andou === -1 ? "página" : "páginas"}` : ""}
          </p>
        </div>
      ) : (
        <CamposProgresso livro={l} registro={r} onChange={setR} />
      )}
      <button
        type="button"
        onClick={() => {
          if (fim) return aoTerminar();
          salvarRegistro(editar, l, r);
          aoFechar();
        }}
        className="mt-3 h-[52px] w-full rounded-full bg-bordo text-[16px] font-semibold text-creme"
      >
        {fim ? "Terminei o livro" : "Guardar"}
      </button>
      <div className="mt-1 flex justify-between text-[15px] font-semibold text-bordo">
        {simples ? <button type="button" onClick={() => setSimples(false)} className="min-h-11">Capítulos ou áudio</button> : <span />}
        {fim ? null : <button type="button" onClick={aoTerminar} className="min-h-11">Já terminei</button>}
      </div>
    </PainelContextual>
  );
}

const ENDERECO = /^\/livro\/([^/]+)\/progresso$/;

/**
 * Registrar sem sair da tela: qualquer link para /livro/…/progresso abre esta folha por cima.
 * A página continua existindo para quem chega direto pelo endereço.
 */
export function FolhaDeRegistro() {
  const [id, setId] = useState<string | null>(null);
  const [terminou, setTerminou] = useState(false);
  const livro = usePerfil((s) => (id ? s.livros.find((l) => l.id === id) : undefined));
  const editar = usePerfil((s) => s.editarLivro);
  useEffect(() => {
    function aoTocar(e: MouseEvent) {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      const alvo = link && link.origin === location.origin ? ENDERECO.exec(link.pathname)?.[1] : undefined;
      if (!alvo) return;
      const pedido = decodeURIComponent(alvo);
      if (!usePerfil.getState().livros.some((l) => l.id === pedido)) return;
      // o link do app vê que o toque já foi atendido e não troca de tela
      e.preventDefault();
      setTerminou(false);
      setId(pedido);
    }
    document.addEventListener("click", aoTocar, true);
    return () => document.removeEventListener("click", aoTocar, true);
  }, []);
  if (!livro) return null;
  const fechar = () => { setId(null); setTerminou(false); };
  if (terminou) return (
    <PerguntaTermino
      titulo={tituloLimpo(livro.titulo)}
      autor={livro.autor}
      capa={livro.capa}
      anterior={livro}
      formatoInicial={registroDoLivro(livro).unidade === "tempo" ? "audio" : livro.formato}
      onCancelar={fechar}
      onConfirmar={(t) => { salvarRegistro(editar, livro, registroDoLivro(livro), t); fechar(); }}
    />
  );
  return <RegistrarLeitura key={livro.id} l={livro} aoFechar={fechar} aoTerminar={() => setTerminou(true)} />;
}

"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";
import { CamposProgresso, SeletorDeFormato } from "@/components/CamposProgresso";
import { CapaLivro } from "@/components/CapaLivro";
import { PainelContextual } from "@/components/PainelContextual";
import { PerguntaTermino } from "@/components/PerguntaTermino";
import { corDoLivro } from "@/lib/cores";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { atualizarTotal, atualizarValor, registroDoLivro, salvarRegistro, type RegistroProgresso, type UnidadeProgresso } from "@/lib/progresso-pessoal";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** "em que página você parou?": número grande, de 10 em 10 ou arrastando; o total se corrige ali mesmo, tocando nele */
export function RegistrarLeitura({ l, aoFechar, aoTerminar }: { l: LivroSalvo; aoFechar: () => void; aoTerminar: () => void }) {
  const editar = usePerfil((s) => s.editarLivro);
  const [r, setR] = useState(() => registroDoLivro(l));
  const simples = r.unidade === "pagina";
  /** o total sendo digitado; só vale ao confirmar, para "4" de "453" não puxar a página para trás */
  const [total, setTotal] = useState<string | null>(null);
  const rascunhos = useRef<Partial<Record<UnidadeProgresso, RegistroProgresso>>>({});
  const mudar = (novo: RegistroProgresso) => {
    if (novo.unidade !== r.unidade) {
      rascunhos.current[r.unidade] = r;
      novo = rascunhos.current[novo.unidade] ?? novo;
    }
    setR(novo);
  };
  const comTotal = (base: RegistroProgresso) => (total === null ? base : atualizarTotal(base, Number(total) || 0));
  const confirmarTotal = () => { setR(comTotal(r)); setTotal(null); };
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
        <div className="pt-4">
          <SeletorDeFormato unidade="pagina" onTrocar={(u) => { setTotal(null); mudar(registroDoLivro({ ...l, unidadeProgresso: u })); }} />
          <div className="h-5" />
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="menos 10 páginas" disabled={!r.valor} onClick={() => setR(atualizarValor(r, r.valor - 10))} className={passo}>−10</button>
            <div className="min-w-0 text-center">
              <input
                type="number"
                inputMode="numeric"
                aria-label="página"
                min={0}
                max={r.total || 99999}
                value={r.valor || ""}
                placeholder="0"
                onFocus={(e) => e.target.select()}
                onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))}
                className="w-[170px] [appearance:textfield] rounded-xl bg-transparent text-center text-[60px]! leading-none font-medium tracking-[-.05em] text-bordo [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
            <button type="button" aria-label="mais 10 páginas" disabled={fim} onClick={() => setR(atualizarValor(r, r.valor + 10))} className={passo}>+10</button>
          </div>
          {total === null ? (
            <button type="button" onClick={() => setTotal(r.total ? String(r.total) : "")} aria-label={r.total ? `o livro tem ${r.total} páginas, corrigir` : "dizer quantas páginas o livro tem"} className="mx-auto flex min-h-11 items-center gap-2 px-3 text-[15px] text-cinza">
              {r.total ? <>de <b className="font-semibold text-ameixa">{r.total}</b> páginas</> : <b className="font-semibold text-bordo">quantas páginas o livro tem?</b>}
              {r.total ? <svg aria-hidden viewBox="0 0 24 24" className="size-4 text-bordo" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m4 20 1-4L16 5l3 3L8 19l-4 1ZM14 7l3 3" /></svg> : null}
            </button>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); confirmarTotal(); }} className="mx-auto flex min-h-11 w-fit items-center gap-2 text-[15px] text-cinza">
              <label htmlFor="total-paginas">o livro tem</label>
              <input id="total-paginas" autoFocus type="number" inputMode="numeric" min={1} max={99999} placeholder="0" value={total} onFocus={(e) => e.target.select()} onChange={(e) => setTotal(e.target.value)} className="h-11 w-20 [appearance:textfield] rounded-xl border border-bordo bg-creme-quente text-center text-[17px] font-semibold text-ameixa outline-none [&::-webkit-inner-spin-button]:appearance-none" />
              páginas
              <button type="submit" className="min-h-11 px-2 font-semibold text-bordo">ok</button>
            </form>
          )}
          {r.total ? <input type="range" aria-label="arraste até a página" min={0} max={r.total} value={r.valor} onChange={(e) => setR(atualizarValor(r, Number(e.target.value)))} style={{ "--v": `calc(13px + (100% - 26px) * ${r.valor / r.total})` } as CSSProperties} className="barra-estrela block h-11 w-full" /> : null}
          <p className="min-h-6 text-center text-[15px]">
            {andou > 0 ? `${andou} ${andou === 1 ? "página" : "páginas"} desde a última vez` : andou < 0 ? `voltando ${-andou} ${andou === -1 ? "página" : "páginas"}` : ""}
          </p>
        </div>
      ) : (
        <CamposProgresso livro={l} registro={r} onChange={mudar} />
      )}
      <button
        type="button"
        onClick={() => {
          // quem corrige o total e já toca em guardar não perde a correção
          const pronto = comTotal(r);
          if (pronto.total > 0 && pronto.valor >= pronto.total) {
            if (simples && pronto.total !== l.paginas) editar(l, { paginas: pronto.total });
            return aoTerminar();
          }
          salvarRegistro(editar, l, pronto);
          aoFechar();
        }}
        className="mt-3 h-[52px] w-full rounded-full bg-bordo text-[16px] font-semibold text-creme"
      >
        {fim ? "Terminei o livro" : "Guardar"}
      </button>
      <div className="mt-1 flex justify-center text-[15px] font-semibold text-bordo">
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

"use client";

import { pontosDaEstrela } from "@/components/cadastro/Arte";
import { MascoteCelebracao } from "@/components/MascoteCelebracao";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { useCelebracao } from "@/lib/celebrar";
import css from "./Celebracao.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

export function EstrelaFesta({ className }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" className={className}><polygon points={pontosDaEstrela(12,12,11)} fill="currentColor" /></svg>;
}

export function FecharFesta({ fechar }: { fechar: () => void }) {
  return <button type="button" className={css.fechar} onClick={fechar} aria-label="Fechar"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button>;
}

/** Mantém Tab e Escape dentro da recompensa, sem perder o foco de volta à página. */
export function useFocoFesta(ativo: boolean | number, fechar: () => void, caixa: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!ativo) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const foco = document.activeElement as HTMLElement | null;
    const list = () => Array.from(caixa.current?.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],[tabindex="0"]') ?? []);
    (caixa.current?.querySelector<HTMLElement>("[data-foco]") ?? list()[0])?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); fechar(); }
      if (e.key !== "Tab") return;
      const itens = list();
      if (!itens.length) return;
      const i = itens.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); itens.at(-1)?.focus(); }
      else if (!e.shiftKey && (i < 0 || i === itens.length - 1)) { e.preventDefault(); itens[0].focus(); }
    };
    document.addEventListener("keydown", tecla);
    return () => { document.body.style.overflow = antes; document.removeEventListener("keydown", tecla); if (foco?.isConnected) foco.focus(); };
  }, [ativo, fechar, caixa]);
}

export function Celebracao() {
  const atual = useCelebracao((s) => s.atual);
  const fechar = useCelebracao((s) => s.fechar);
  const caixa = useRef<HTMLDivElement>(null);
  const pequeno = atual?.tipo === "amei" || atual?.tipo === "favorito";
  const breve = atual?.tipo === "inicio" || atual?.tipo === "progresso";
  // terminou livro, bateu meta ou desafio: um toque no celular (Android)
  const chave = atual && !pequeno && !breve ? `${atual.tipo}-${atual.livroId ?? atual.titulo}` : "";
  useEffect(() => {
    if (chave) navigator.vibrate?.([14, 60, 22]);
  }, [chave]);
  const grande = !!atual && !pequeno && !breve;
  useFocoFesta(grande ? atual!.id : false, fechar, caixa);
  useEffect(() => {
    if (!atual || (!pequeno && !breve)) return;
    const t = setTimeout(fechar, breve ? 4500 : 1500);
    return () => clearTimeout(t);
  }, [atual, fechar, pequeno, breve]);

  if (!atual || typeof document === "undefined") return null;
  if (pequeno) return createPortal(<div className={`${css.mini} celebra-cartao`} role="status" key={atual.id}><EstrelaFesta className="size-4 shrink-0" />livro favoritado!</div>, document.body);

  if (breve) {
    const pct = atual.percentual;
    return createPortal(<aside className={`${css.toast} celebra-cartao`} key={atual.id}>
      <MascoteCelebracao momento={atual.tipo === "inicio" ? "inicio" : "progresso"} variante={atual.variante} compacto />
      <div className="min-w-0 flex-1" role="status">
        <div className="flex flex-wrap items-center gap-1"><p className={css.chamada}>{atual.chamada}</p>{atual.marco ? <span className={css.marco}><EstrelaFesta className="size-3" />{atual.marco}%</span> : null}</div>
        <p className={css.livroNome}>{tituloLimpo(atual.titulo)}</p>
        {atual.texto ? <div className={css.medidor}><div className={css.info}><span>{atual.texto}</span>{pct !== undefined && atual.tipo === "progresso" ? <b>{Math.round(pct)}%</b> : null}</div>
        {pct !== undefined && atual.tipo === "progresso" ? <div className={css.trilho} role="progressbar" aria-label="Progresso da leitura" aria-valuenow={pct}><span className="celebra-avanco" style={{ width: `${pct}%`, "--de": String(Math.min(1, (atual.percentualAnterior ?? 0) / Math.max(1, pct))) } as CSSProperties} /></div> : null}</div> : null}
      </div>
      <FecharFesta fechar={fechar} />
    </aside>,document.body);
  }

  const meta = atual.meta;
  const comLivro = !!atual.livroId && atual.tipo !== "lote";
  const pct = meta ? Math.min(100, Math.round((meta.lidos / meta.meta) * 100)) : 0;
  const faltam = meta ? Math.max(0, meta.meta - meta.lidos) : 0;
  const momento = atual.momento ?? (atual.tipo === "meta" ? "meta" : atual.tipo === "desafio" ? "desafio" : atual.tipo === "lote" ? "lote" : "livro");
  const nome = atual.tipo === "meta" ? "meta atingida!" : atual.tipo === "desafio" ? "desafio concluído!" : atual.tipo === "lote" ? "estante atualizada!" : momento === "coletivo" ? "leitura compartilhada concluída!" : atual.chamada === "Releitura concluída" ? "releitura finalizada!" : atual.chamada === "Primeira leitura concluída" ? "primeira leitura finalizada!" : "livro finalizado!";
  return createPortal(<div className={`${css.fundo} celebra-fundo`} onClick={(e) => e.target === e.currentTarget && fechar()}>
    <div ref={caixa} role="dialog" aria-modal="true" aria-labelledby="celebra-titulo" className={`${css.cartao} celebra-cartao`} key={atual.id}>
      <FecharFesta fechar={fechar} />
      <MascoteCelebracao momento={momento} variante={atual.variante} />
      <h2 id="celebra-titulo" className={css.titulo}>{nome}</h2>
      <p className={css.sub}>{atual.tipo === "meta" ? "Sua meta de leitura foi alcançada." : atual.tipo === "desafio" ? "Você completou o desafio." : atual.tipo === "lote" ? "Suas leituras foram registradas." : "Mais uma história na sua estante."}</p>
      {atual.tipo === "lote" && atual.quantos ? <div className={css.painel}><div className={css.numero}>{atual.quantos}</div><p className={css.detalhe}>livros registrados</p></div> : null}
      {atual.tipo === "desafio" ? <div className={css.painel}><strong className="text-sm">{tituloLimpo(atual.titulo)}</strong><div className={css.medidor}><div className={css.info}><span>{atual.desafioMeta ? `${atual.desafioMeta} ${atual.desafioUnidade ?? ""}` : "Concluído"}</span><b>100%</b></div><div className={css.trilho} role="progressbar" aria-valuenow={100} aria-label="Desafio concluído"><span className="celebra-barra" style={{width:"100%"}} /></div></div></div> : null}
      {atual.tipo === "meta" && meta ? <div className={css.painel}><div className={css.numero}>{meta.lidos}<span className="text-2xl"> / {meta.meta}</span></div><p className={css.detalhe}>livros na meta de {meta.ano}</p><div className={css.trilho} role="progressbar" aria-label="Meta anual" aria-valuenow={pct}><span className="celebra-barra" style={{width:`${pct}%`}} /></div></div> : null}
      {comLivro ? <div className={css.livro}><CapaLivro titulo={tituloLimpo(atual.titulo)} capa={atual.capa} cor={corDoLivro(atual.livroId ?? atual.titulo)} className="w-10 [&>span:last-child]:text-[6px]" /><div className="min-w-0 flex-1"><strong>{tituloLimpo(atual.titulo)}</strong>{atual.autor ? <small>{atual.autor}</small> : null}</div></div> : null}
      {atual.texto && atual.tipo !== "desafio" ? <p className={css.detalhe}>{atual.texto}</p> : null}
      {meta && atual.tipo !== "meta" ? <div className={css.painel}><div className={css.info}><span>{meta.lidos} de {meta.meta} livros na meta</span><b>{pct}%</b></div><div className={css.trilho} role="progressbar" aria-label="Meta anual" aria-valuenow={pct}><span className="celebra-barra" style={{width:`${pct}%`}} /></div><p className={`${css.detalhe} mt-1 text-left`}>{faltam ? `Faltam ${faltam} ${faltam === 1 ? "livro" : "livros"}.` : "Meta do ano alcançada."}</p></div> : null}
      {atual.conquistas?.map(c => <div key={c.titulo} className={css.linhaSelo}><EstrelaFesta className="size-6 shrink-0 text-[#F8E9C3]" /><div><strong>{c.titulo}</strong>{c.detalhe ? <small>{c.detalhe}</small> : null}</div></div>)}
      <div className={css.acoes}>
        {atual.tipo === "meta" ? <Link href="/perfil?aba=jornada" onClick={fechar} className={css.primario} data-foco>ver minha jornada</Link> : atual.tipo === "desafio" && atual.desafioId ? <Link href={`/desafios/${encodeURIComponent(atual.desafioId)}`} className={css.primario} data-foco onClick={fechar}>ver meu desafio</Link> : atual.tipo === "lote" ? <Link href="/perfil?aba=estantes" onClick={fechar} className={css.primario} data-foco>ver minha estante</Link> : comLivro ? <Link href={`/livro/${atual.livroId}/avaliar`} onClick={fechar} className={css.primario} data-foco>registrar minha resenha</Link> : null}
        {atual.tipo === "meta" && comLivro ? <Link href={`/livro/${atual.livroId}/avaliar`} onClick={fechar} className={css.secundario}>registrar minha resenha</Link> : null}
        {comLivro ? <Link href={`/story?tipo=terminei&livro=${encodeURIComponent(atual.livroId!)}`} onClick={fechar} className={css.secundario}>compartilhar leitura</Link> : null}
        <button type="button" className={css.terciario} onClick={fechar}>continuar</button>
      </div>
    </div>
  </div>,document.body);
}

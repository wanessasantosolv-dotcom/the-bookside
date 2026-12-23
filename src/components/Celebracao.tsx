"use client";

import { pontosDaEstrela } from "@/components/cadastro/Arte";
import { MascoteCelebracao } from "@/components/MascoteCelebracao";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { CapaLivro } from "@/components/CapaLivro";
import { corDoLivro } from "@/lib/cores";
import { useCelebracao } from "@/lib/celebrar";
import { arteDaCelebracao } from "@/lib/artes-celebracao";
import festa from "@/components/conquistas/mural.module.css";
import { acaoPrincipal, acaoTexto, TelaFesta } from "@/components/TelaFesta";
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
  const momento = atual.momento ?? (atual.tipo === "meta" ? "meta" : atual.tipo === "desafio" ? "desafio" : atual.tipo === "lote" ? "lote" : "livro");
  const titulo = tituloLimpo(atual.titulo);
  const [antes, destaque] =
    atual.tipo === "meta" ? [`meta de ${meta?.ano ?? new Date().getFullYear()}`, "batida!"]
      : atual.tipo === "desafio" ? ["desafio concluído:", titulo]
        : atual.tipo === "lote" ? ["sua estante ganhou", atual.quantos ? `${atual.quantos} ${atual.quantos === 1 ? "livro" : "livros"}` : "livros novos"]
          : [atual.chamada === "Releitura concluída" ? "você releu" : atual.chamada === "Primeira leitura concluída" ? "sua primeira leitura:" : "você terminou", titulo];
  const feito = atual.tipo === "desafio" && atual.desafioMeta ? `${atual.desafioMeta.toLocaleString("pt-BR")} ${atual.desafioUnidade ?? ""}`.trim() : "";
  const detalhe = atual.tipo === "meta" && meta ? `${meta.lidos} livros lidos, de ${meta.meta} que você queria`
    : atual.tipo === "desafio" ? feito && `você chegou a ${feito}`
      : atual.tipo === "lote" ? atual.texto : [atual.autor, atual.texto].filter(Boolean).join(" · ");
  return createPortal(
    <TelaFesta
      key={atual.id}
      caixa={caixa}
      rotulo={`${antes} ${destaque}`}
      antes={antes}
      destaque={destaque}
      cena={
        // terminou um livro: a capa é a estrela, com o gato ao lado
        comLivro && atual.tipo === "livro" ? (
          <div aria-hidden className="relative mx-auto h-[236px] w-[250px]">
            <CapaLivro titulo={titulo} capa={atual.capa} cor={corDoLivro(atual.livroId ?? atual.titulo)} carregarLogo className={`${festa.leque} !absolute top-1 left-[34px] w-[150px] -rotate-3 !shadow-[0_14px_28px_rgba(60,20,30,.32)] [&>span:last-child]:text-[15px]`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={arteDaCelebracao(momento, atual.variante)} alt="" className={`${festa.leque} absolute right-0 bottom-0 w-[128px]`} style={{ animationDelay: "220ms" }} />
          </div>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={arteDaCelebracao(momento, atual.variante)} alt="" className={`${festa.leque} mx-auto h-[230px] w-auto max-w-full object-contain`} />
        )
      }
      acoes={
        <>
          {atual.tipo === "meta" ? <Link href="/numeros" onClick={fechar} className={acaoPrincipal} data-foco>ver minha jornada</Link>
            : atual.tipo === "desafio" && atual.desafioId ? <Link href={`/desafios/${encodeURIComponent(atual.desafioId)}`} className={acaoPrincipal} data-foco onClick={fechar}>ver meu desafio</Link>
              : atual.tipo === "lote" ? <Link href="/estantes" onClick={fechar} className={acaoPrincipal} data-foco>ver minha estante</Link>
                : comLivro ? <Link href={`/livro/${atual.livroId}/avaliar`} onClick={fechar} className={acaoPrincipal} data-foco>escrever minha resenha</Link> : null}
          <div className="mt-1 flex flex-wrap justify-center">
            {atual.tipo === "meta" && comLivro ? <Link href={`/livro/${atual.livroId}/avaliar`} onClick={fechar} className={acaoTexto}>escrever resenha</Link> : null}
            {comLivro ? <Link href={`/story?tipo=terminei&livro=${encodeURIComponent(atual.livroId!)}`} onClick={fechar} className={acaoTexto}>compartilhar</Link> : null}
            <button type="button" className={acaoTexto} onClick={fechar}>continuar</button>
          </div>
        </>
      }
    >
      {detalhe ? <p className="mx-auto mt-3 max-w-[320px] text-[15px] leading-snug text-cinza">{detalhe}</p> : null}
      {meta && atual.tipo !== "meta" && atual.tipo !== "desafio" ? (
        <div className="mx-auto mt-6 max-w-[280px]">
          <span role="progressbar" aria-label="Meta anual" aria-valuenow={pct} className="block h-2 overflow-hidden rounded-full bg-linha"><span className="celebra-barra block h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} /></span>
          <p className="mt-2 text-[13px] text-cinza">{meta.lidos >= meta.meta ? `${meta.lidos} livros em ${meta.ano}, meta batida ✦` : `${meta.lidos} de ${meta.meta} livros da meta de ${meta.ano}`}</p>
        </div>
      ) : null}
      {atual.conquistas?.length ? (
        <ul className="mx-auto mt-5 grid max-w-[300px] gap-2">
          {atual.conquistas.map((c) => (
            <li key={c.titulo} className="flex items-center gap-2.5 rounded-2xl bg-papel px-3.5 py-2.5 text-left text-[13px] leading-snug">
              <EstrelaFesta className="size-5 shrink-0 text-bordo" /><span><b className="block text-ameixa">{c.titulo}</b>{c.detalhe ? <span className="text-cinza">{c.detalhe}</span> : null}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </TelaFesta>, document.body);
}

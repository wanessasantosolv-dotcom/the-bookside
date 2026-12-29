"use client";

import { pontosDaEstrela } from "@/components/cadastro/Arte";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useCelebracao } from "@/lib/celebrar";
import { Aviso } from "@/components/termino/Aviso";
import { Comemoracao } from "@/components/termino/Comemoracao";
import { TelaViva } from "@/components/termino/TelaViva";
import { useFocoFesta } from "@/components/termino/useFocoFesta";
import { acaoPrincipal, acaoTexto, TelaFesta } from "@/components/TelaFesta";
import css from "./Celebracao.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

export function EstrelaFesta({ className }: { className?: string }) {
  return <svg aria-hidden viewBox="0 0 24 24" className={className}><polygon points={pontosDaEstrela(12,12,11)} fill="currentColor" /></svg>;
}

export function FecharFesta({ fechar }: { fechar: () => void }) {
  return <button type="button" className={css.fechar} onClick={fechar} aria-label="Fechar"><svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button>;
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
  // terminou um livro (ou bateu a meta com ele): a tela viva, com as cores da capa
  const viva = !!atual?.livroId && (atual.tipo === "livro" || atual.tipo === "meta");
  const grande = !!atual && !pequeno && !breve && !viva;
  const cortina = useCelebracao((s) => s.cortina);
  useFocoFesta(grande ? atual!.id : false, fechar, caixa);
  useEffect(() => {
    if (!atual || !pequeno) return;
    const t = setTimeout(fechar, 1500);
    return () => clearTimeout(t);
  }, [atual, fechar, pequeno]);

  // entre dar a nota e a comemoração abrir, a tela continua viva em vez de piscar
  if (!atual) return cortina ? <TelaViva livro={cortina} rotulo="guardando sua leitura" /> : null;
  if (viva) return <Comemoracao key={atual.id} c={atual} fechar={fechar} />;
  if (pequeno) return createPortal(<div className={`${css.mini} celebra-cartao`} role="status" key={atual.id}><EstrelaFesta className="size-4 shrink-0" />livro favoritado!</div>, document.body);

  if (breve) return <Aviso key={atual.id} c={atual} fechar={fechar} />;

  const meta = atual.meta;
  const titulo = tituloLimpo(atual.titulo);
  const frase = atual.tipo === "meta" ? "meta do ano batida!" : atual.tipo === "desafio" ? "desafio cumprido!" : atual.tipo === "lote" ? "sua estante cresceu!" : titulo;
  // o número é a cena: quantos livros, páginas ou dias
  const grandeNumero = atual.tipo === "meta" ? meta?.lidos : atual.tipo === "desafio" ? atual.desafioMeta : atual.quantos;
  const feito = atual.tipo === "desafio" && atual.desafioMeta ? `${atual.desafioMeta.toLocaleString("pt-BR")} ${atual.desafioUnidade ?? ""}`.trim() : "";
  const detalhe = atual.tipo === "meta" && meta ? `${meta.lidos} livros em ${meta.ano}, do jeito que você queria`
    : atual.tipo === "desafio" ? [titulo, feito].filter(Boolean).join(" · ")
      : atual.tipo === "lote" ? atual.texto : [atual.autor, atual.texto].filter(Boolean).join(" · ");
  return createPortal(
    <TelaFesta
      key={atual.id}
      caixa={caixa}
      rotulo={`${frase} ${detalhe ?? ""}`.trim()}
      titulo={frase}
      fechar={fechar}
      cena={grandeNumero
        ? <span className={`block leading-[.85] font-semibold tracking-[-.06em] tabular-nums ${grandeNumero > 999 ? "text-[84px]" : "text-[144px]"}`}>{grandeNumero.toLocaleString("pt-BR")}</span>
        : <EstrelaFesta className="size-32" />}
      acoes={
        <>
          {atual.tipo === "meta" ? <Link href="/numeros" onClick={fechar} className={acaoPrincipal} data-foco>ver minha jornada</Link>
            : atual.tipo === "desafio" && atual.desafioId ? <Link href={`/desafios/${encodeURIComponent(atual.desafioId)}`} className={acaoPrincipal} data-foco onClick={fechar}>ver meu desafio</Link>
              : atual.tipo === "lote" ? <Link href="/estantes" onClick={fechar} className={acaoPrincipal} data-foco>ver minha estante</Link>
                : null}
          <button type="button" className={acaoTexto} onClick={fechar}>continuar</button>
        </>
      }
    >
      {detalhe ? <p className="mt-2 max-w-[320px] text-[15px] leading-snug [overflow-wrap:anywhere]">{detalhe}</p> : null}
    </TelaFesta>, document.body);
}

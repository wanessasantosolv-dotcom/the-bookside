"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import css from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { Estrelas } from "@/components/comunidade/Publicacao";
import { lembrarLivros } from "@/lib/catalogo";
import type { LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const semAspas = (t: string) => t.trim().replace(/^["“”'«]+|["“”'»]+$/g, "");

/** uma resenha inteira num cartão da cor da capa: o livro, a nota, o texto e a citação andam juntos */
export function CartaoDaResenha({ l, quando, menu, proteger }: { l: LivroSalvo; quando?: string; menu?: ReactNode; /** cobre o texto quando há spoiler */ proteger?: (texto: ReactNode) => ReactNode }) {
  const [aberta, setAberta] = useState(false);
  const [longa, setLonga] = useState(false);
  const texto = useRef<HTMLParagraphElement>(null);
  const livro = { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa };
  const pintura = usePintura(livro);
  const titulo = tituloLimpo(l.titulo);
  useEffect(() => {
    const el = texto.current;
    if (!el || aberta) return;
    const olho = new ResizeObserver(() => setLonga(el.scrollHeight > el.clientHeight + 4));
    olho.observe(el);
    return () => olho.disconnect();
  }, [l.resenha, aberta]);
  const citacao = l.citacao ? semAspas(l.citacao) : "";
  const corpo = (
    <>
      <p ref={texto} className={`text-[15px] leading-normal break-words whitespace-pre-line ${aberta ? "" : "line-clamp-5"}`}>{(l.resenha ?? "").trim()}</p>
      {longa || aberta ? <button type="button" aria-expanded={aberta} onClick={() => setAberta((v) => !v)} className="min-h-10 text-[13px] font-semibold">{aberta ? "recolher" : "continuar lendo"}</button> : null}
    </>
  );
  return (
    <article style={pintura} className={`${css.vivo} rounded-[26px] p-4 [--color-bordo:var(--tinta)] [--color-cinza:var(--tinta)] [--color-tinta-suave:var(--tinta)] [--color-ameixa:var(--tinta)] [--color-rosa-fundo:color-mix(in_srgb,var(--tinta)_14%,transparent)] [--color-bege:color-mix(in_srgb,var(--tinta)_40%,transparent)]`}>
      <div className="flex gap-4">
        <Link href={`/livro/${l.id}`} onClick={() => lembrarLivros([livro])} tabIndex={-1} aria-hidden className="w-[84px] flex-none self-start">
          <CapaAuto livro={livro} className="w-full !rounded-md [&>span:last-child]:hidden" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-start gap-1">
            <h3 className="min-w-0 flex-1 pt-1 !text-[17px] leading-[1.2] !font-semibold tracking-tight">
              <Link href={`/livro/${l.id}`} onClick={() => lembrarLivros([livro])} className="line-clamp-2 [color:var(--tinta)]">{titulo}</Link>
            </h3>
            {menu ? <div className="-mt-1 -mr-3 flex-none [&_button]:[color:var(--tinta)]">{menu}</div> : null}
          </div>
          {l.nota ? <Estrelas nota={l.nota} /> : null}
          <div className="mt-2">{proteger ? proteger(corpo) : corpo}</div>
        </div>
      </div>
      {citacao ? (
        <figure className="mt-3 rounded-[18px] bg-[color-mix(in_srgb,var(--tinta)_9%,transparent)] px-4 py-3">
          <blockquote className="font-accent text-[15px] leading-normal break-words whitespace-pre-line italic"><span className={css.grifo}>{citacao}</span></blockquote>
        </figure>
      ) : null}
      {quando ? <p className="mt-3 text-[12px] opacity-75">{quando}</p> : null}
    </article>
  );
}

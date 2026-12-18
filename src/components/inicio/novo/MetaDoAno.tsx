"use client";

import { useEffect, useState } from "react";
import { metas } from "@/lib/dados";
import { definirMetaDoAno, definirMetaDoProximoAno } from "@/lib/meta-anual";
import { usePerfil } from "@/lib/perfil-store";

const SERIF = { fontFamily: "var(--font-fraunces), Georgia, serif" };

/**
 * A meta do ano novo: na segunda quinzena de dezembro, convida a escolher a do ano
 * que vem (vale só na virada); nos primeiros dias de janeiro, se nada foi escolhido,
 * pergunta se a meta continua a mesma.
 */
export function MetaDoAno({ hoje = new Date() }: { hoje?: Date }) {
  const email = usePerfil((s) => s.email);
  const meta = usePerfil((s) => s.meta);
  const metasPorAno = usePerfil((s) => s.metasPorAno);
  const ano = hoje.getFullYear();
  const dezembro = hoje.getMonth() === 11 && hoje.getDate() >= 15;
  const janeiro = hoje.getMonth() === 0 && hoje.getDate() <= 20;
  const alvo = dezembro ? ano + 1 : ano;
  const escolhida = metasPorAno?.[alvo];
  const chave = `bookside-meta-card-${alvo}-${dezembro ? "antes" : "virada"}`;
  const [fechado, setFechado] = useState(true);
  const [mudando, setMudando] = useState(false);
  useEffect(() => {
    try { setFechado(!!localStorage.getItem(chave)); } catch { setFechado(false); }
  }, [chave]);
  if (!email || fechado || (!dezembro && !janeiro)) return null;
  // em janeiro, quem já escolheu (em dezembro ou agora) não precisa ver
  if (janeiro && escolhida !== undefined && !mudando) return null;
  const fechar = () => { try { localStorage.setItem(chave, "1"); } catch {} setFechado(true); };
  const escolher = (n: number | null) => {
    if (dezembro) definirMetaDoProximoAno(n, hoje);
    else { definirMetaDoAno(n, hoje); fechar(); }
    setMudando(false);
  };
  const pronta = dezembro && escolhida !== undefined && !mudando;
  return (
    <section aria-label={`meta de ${alvo}`} className="relative rounded-[22px] bg-manteiga px-4 py-4 text-[#3b2a2f]">
      <button type="button" aria-label="fechar" onClick={fechar} className="absolute top-2 right-2 grid size-9 place-items-center text-[15px] text-[#711427]/70">✕</button>
      <p className="text-[10.5px] font-bold tracking-[.16em] text-[#711427] uppercase">{dezembro ? "já pensando no ano que vem" : "o ano virou ✦"}</p>
      {pronta ? (
        <>
          <p className="mt-1.5 pr-8 text-[19px] leading-tight font-extrabold">sua meta de {alvo}: <i className="font-normal text-[#711427]" style={SERIF}>{escolhida ? `${escolhida} livros` : "sem meta"}</i></p>
          <p className="mt-1 text-[13px] opacity-75">começa a valer em 1º de janeiro. até lá, segue a meta de {ano}.</p>
          <button type="button" onClick={() => setMudando(true)} className="mt-2 min-h-9 text-[13px] font-bold text-[#711427] underline underline-offset-4">mudar</button>
        </>
      ) : (
        <>
          <p className="mt-1.5 pr-8 text-[19px] leading-tight font-extrabold">{dezembro ? <>já quer definir sua meta de <i className="font-normal text-[#711427]" style={SERIF}>{alvo}?</i></> : <>sua meta de <i className="font-normal text-[#711427]" style={SERIF}>{alvo}</i> {meta ? `ficou em ${meta} livros` : "está em aberto"}. quer mudar?</>}</p>
          {dezembro ? <p className="mt-1 text-[13px] opacity-75">ela só passa a valer quando o ano virar.</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {metas.map((m) => (
              <button key={String(m.valor)} type="button" onClick={() => escolher(m.valor)}
                className={`h-10 min-w-12 rounded-full px-3.5 text-[13px] font-bold ${(dezembro ? escolhida : meta) === m.valor ? "bg-[#711427] text-[#FBF2E6]" : "bg-white/60"}`}>
                {m.valor ?? "sem meta"}
              </button>
            ))}
            {!dezembro && meta ? <button type="button" onClick={() => escolher(meta)} className="h-10 rounded-full border border-[#711427]/40 px-3.5 text-[13px] font-bold text-[#711427]">manter {meta}</button> : null}
          </div>
        </>
      )}
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { metas } from "@/lib/dados";
import { definirMetaDoAno, definirMetaDoProximoAno } from "@/lib/meta-anual";
import { usePerfil } from "@/lib/perfil-store";

const SERIF = { fontFamily: "var(--font-fraunces), Georgia, serif" };

/**
 * A meta do ano novo: na segunda quinzena de dezembro, convida a escolher a do ano
 * que vem (vale só na virada; sem escolha, o ano começa sem meta); nos primeiros dias
 * de janeiro, quem começou sem meta é convidado a definir uma.
 */
export function MetaDoAno({ hoje = new Date(), aoFechar }: { hoje?: Date; aoFechar?: () => void }) {
  const email = usePerfil((s) => s.email);
  const meta = usePerfil((s) => s.meta);
  const metasPorAno = usePerfil((s) => s.metasPorAno);
  const ano = hoje.getFullYear();
  const dezembro = hoje.getMonth() === 11 && hoje.getDate() >= 15;
  const janeiro = hoje.getMonth() === 0 && hoje.getDate() <= 20;
  const alvo = dezembro ? ano + 1 : ano;
  const escolhida = metasPorAno?.[alvo];
  const chave = `bookside-meta-card-${email}-${alvo}-${dezembro ? "antes" : "virada"}`;
  const [fechado, setFechado] = useState(true);
  const [personalizada, setPersonalizada] = useState("");
  const numero = Number(personalizada);
  const numeroValido = /^\d+$/.test(personalizada) && Number.isInteger(numero) && numero >= 1 && numero <= 999;
  useEffect(() => {
    try { setFechado(!!localStorage.getItem(chave)); } catch { setFechado(false); }
  }, [chave]);
  if (!email || fechado || (!dezembro && !janeiro)) return null;
  // A confirmação de qualquer meta (inclusive sem meta) encerra o convite.
  if (escolhida !== undefined) return null;
  const fechar = () => { try { localStorage.setItem(chave, "1"); } catch {} setFechado(true); aoFechar?.(); };
  const escolher = (n: number | null) => {
    if (dezembro) definirMetaDoProximoAno(n, hoje);
    else definirMetaDoAno(n, hoje);
  };
  return (
    <section aria-label={`meta de ${alvo}`} className="relative rounded-[22px] bg-manteiga px-4 py-4 text-[#3b2a2f]">
      <button type="button" aria-label="fechar" onClick={fechar} className="absolute top-2 right-2 grid size-9 place-items-center text-[15px] text-[#711427]/70">✕</button>
      <p className="text-[10.5px] font-bold tracking-[.16em] text-[#711427] uppercase">{dezembro ? "já pensando no ano que vem" : "o ano virou ✦"}</p>
          <p className="mt-1.5 pr-8 text-[19px] leading-tight font-extrabold">{dezembro ? <>já quer definir sua meta de <i className="font-normal text-[#711427]" style={SERIF}>{alvo}?</i></> : <>você começou <i className="font-normal text-[#711427]" style={SERIF}>{alvo}</i> sem meta. quer definir uma?</>}</p>
          {dezembro ? <p className="mt-1 text-[13px] opacity-75">ela só passa a valer quando o ano virar. se não escolher, {alvo} começa sem meta.</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            {metas.map((m) => (
              <button key={String(m.valor)} type="button" onClick={() => escolher(m.valor)}
                className={`h-10 min-w-12 rounded-full px-3.5 text-[13px] font-bold ${(dezembro ? escolhida : meta) === m.valor ? "bg-[#711427] text-[#FBF2E6]" : "bg-white/60"}`}>
                {m.valor ?? "sem meta"}
              </button>
            ))}
          </div>
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (numeroValido) escolher(numero); }}>
            <label className="min-w-[120px] flex-1 text-[12px] font-semibold">ou digite sua meta
              <input type="text" inputMode="numeric" pattern="[0-9]*" maxLength={3} value={personalizada} onChange={(e) => setPersonalizada(e.target.value.replace(/[^0-9]/g, ""))} placeholder="ex.: 27" className="mt-1 h-11 w-full rounded-xl border border-[#711427]/30 bg-white/70 px-3 text-base text-[#3b2a2f]" />
            </label>
            <button type="submit" disabled={!numeroValido} className="min-h-11 rounded-full bg-[#711427] px-4 text-[13px] font-bold text-[#FBF2E6] disabled:opacity-45">definir meta</button>
          </form>
    </section>
  );
}


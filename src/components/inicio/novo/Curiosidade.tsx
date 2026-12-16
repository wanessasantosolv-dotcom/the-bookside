"use client";

import { tituloLimpo } from "@/lib/titulo-limpo";
import { useEffect, useId, useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { curiosidadeDoDia, guardarCuriosidade, lerHistoricoCuriosidades, numeroDiaLocal, type Escolha, type Item } from "@/lib/curiosidade-do-dia";
import { guardado } from "@/lib/estantes-publicas";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";

/** sem a tabela (supabase/curiosidades-2026-12-10.sql) ou sem textos, as gerais não aparecem */
async function buscar(): Promise<Item[]> {
  if (!supabase) return [];
  const db = supabase;
  const meiaNoite = new Date();
  meiaNoite.setHours(0, 0, 0, 0);
  return guardado("curiosidades", Math.min(6 * 3_600_000, Date.now() - meiaNoite.getTime()), async () => {
    const { data, error } = await db.from("curiosidades").select("texto,livro,fonte,link").eq("ativo", true).order("id").limit(500);
    if (error) throw error;
    return (data ?? []) as Item[];
  });
}

/** recolher vale apenas para a curiosidade do dia */
const RECOLHIDA = "bookside-curiosidade-recolhida";

/** uma por dia, aberta por padrão; a ordem de prioridade está em lib/curiosidade-do-dia */
export function Curiosidade({ className = "" }: { className?: string }) {
  const livros = usePerfil((s) => s.livros);
  const lendo = useMemo(() => livros.filter((l) => l.status === "lendo"), [livros]);
  const email = usePerfil((s) => s.email);
  const usuario = usePerfil((s) => s.usuario);
  const conta = email?.trim().toLowerCase() || usuario || "local";
  const chaveLendo = JSON.stringify(lendo.map((l) => [l.titulo, l.autor]).sort());
  const [dia, setDia] = useState(numeroDiaLocal);
  const recolhida = `${RECOLHIDA}:${conta}`;
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [aberta, setAberta] = useState(true);
  const conteudoId = useId();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const atualizarDia = () => {
      clearTimeout(timer);
      setDia(numeroDiaLocal());
      const amanha = new Date();
      amanha.setHours(24, 0, 0, 0);
      timer = setTimeout(atualizarDia, Math.min(60_000, Math.max(50, amanha.getTime() - Date.now() + 50)));
    };
    atualizarDia();
    window.addEventListener("focus", atualizarDia);
    window.addEventListener("pageshow", atualizarDia);
    document.addEventListener("visibilitychange", atualizarDia);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", atualizarDia);
      window.removeEventListener("pageshow", atualizarDia);
      document.removeEventListener("visibilitychange", atualizarDia);
    };
  }, []);
  useEffect(() => {
    try {
      setAberta(localStorage.getItem(recolhida) !== String(dia));
    } catch {
      setAberta(true);
    }
  }, [dia, recolhida]);
  const alternar = () => {
    setAberta(!aberta);
    try {
      if (aberta) localStorage.setItem(recolhida, String(dia));
      else localStorage.removeItem(recolhida);
    } catch {
      /* sem armazenamento */
    }
  };

  useEffect(() => {
    let vivo = true;
    setEscolha(null);
    (async () => {
      const historico = lerHistoricoCuriosidades(conta);
      const salvo = historico.at(-1);
      if (salvo?.dia === dia && salvo.contexto === chaveLendo) {
        if (vivo) setEscolha(salvo.escolha);
        return;
      }
      const gerais = await buscar().catch(() => []);
      const nova = await curiosidadeDoDia(dia, lendo, gerais, undefined, undefined, historico, livros);
      if (!vivo || dia !== numeroDiaLocal()) return;
      // Uma segunda aba pode ter escolhido enquanto as fontes eram carregadas.
      const recente = lerHistoricoCuriosidades(conta).at(-1);
      if (recente?.dia === dia && recente.contexto === chaveLendo) {
        setEscolha(recente.escolha);
        return;
      }
      if (nova) guardarCuriosidade(conta, { dia, contexto: chaveLendo, escolha: nova });
      setEscolha(nova);
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o dia e a chave resumem o contexto da escolha
  }, [dia, conta, chaveLendo]);

  if (!escolha) return null;
  // de que obra ela fala, e a capa, se for um dos livros em leitura
  const obra = escolha.rotulo.replace(/^sobre |^em alta no mundo: /, "") === "curiosidade literária" ? escolha.livro : escolha.rotulo.replace(/^sobre |^em alta no mundo: /, "");
  const meu = lendo.find((l) => l.titulo === obra || (!!obra && tituloLimpo(l.titulo) === tituloLimpo(obra)));
  const de = escolha.rotulo.startsWith("em alta") ? "em alta no mundo" : meu ? "da sua leitura atual" : null;
  const cabeca = (
    <span className="flex items-center gap-2.5 text-left">
      {meu ? <CapaAuto livro={meu} className="w-8 flex-none -rotate-3 shadow-md [&>span:last-child]:hidden" /> : <span aria-hidden className="grid size-8 flex-none place-items-center rounded-full bg-manteiga text-[17px] text-[#3b0716]">✸</span>}
      <span className="min-w-0 flex-1">
        <span className="block text-[10px] font-bold tracking-[.08em] text-bordo uppercase">curiosidade do dia</span>
        <span className="line-clamp-2 font-revista text-[17px] leading-tight text-bordo italic">{obra ? tituloLimpo(obra) : "do mundo dos livros"}</span>
      </span>
    </span>
  );
  return (
    <section aria-label="curiosidade literária" className={`lg:self-start rounded-[18px] bg-manteiga/25 px-3.5 py-2.5 ${className}`}>
      <button type="button" onClick={alternar} aria-expanded={aberta} aria-controls={conteudoId} className="flex min-h-11 w-full items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bordo rounded-lg">
        <span className="min-w-0 flex-1">{cabeca}</span>
        <span className="grid size-8 flex-none place-items-center text-bordo" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" width="18" height="18" className={`transition-transform motion-reduce:transition-none ${aberta ? "rotate-180" : ""}`}>
            <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="sr-only">{aberta ? "recolher curiosidade" : "expandir curiosidade"}</span>
      </button>
      <div id={conteudoId} hidden={!aberta}>
        <p className="mt-1.5 font-revista text-[15px] leading-snug">{escolha.texto}</p>
        <p className="mt-1.5 text-[11px] text-cinza">
          {de && `${de} · `}fonte: {escolha.link ? <a href={escolha.link} target="_blank" rel="noreferrer" className="underline underline-offset-2">{escolha.fonte}</a> : escolha.fonte}
        </p>
      </div>
    </section>
  );
}

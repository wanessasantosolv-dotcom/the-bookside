"use client";

import { tituloLimpo } from "@/lib/titulo-limpo";
import { useEffect, useId, useMemo, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { curiosidadeDoDia, guardarCuriosidade, lerHistoricoCuriosidades, numeroDiaLocal, sincronizarCuriosidade, type Escolha, type Item, type RegistroCuriosidade } from "@/lib/curiosidade-do-dia";
import { guardado } from "@/lib/estantes-publicas";
import { useNuvem } from "@/lib/nuvem";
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
  const id = useNuvem((s) => s.usuario?.id);
  const emailNuvem = useNuvem((s) => s.usuario?.email);
  const estado = useNuvem((s) => s.estado);
  const aguardando = !!supabase && (estado === "carregando" || (!id && estado !== "sem-conta" && estado !== "desligada"));
  const conta = id ? (emailNuvem?.trim().toLowerCase() || id) : (email?.trim().toLowerCase() || usuario || "local");
  const chaveConta = id ?? conta;
  const chaveLendo = JSON.stringify(lendo.map((l) => [l.titulo, l.autor]).sort());
  const [dia, setDia] = useState(numeroDiaLocal);
  const recolhida = `${RECOLHIDA}:${conta}`;
  const [resultado, setResultado] = useState<{ conta: string; dia: number; escolha: Escolha } | null>(null);
  const escolha = resultado?.conta === chaveConta && resultado.dia === dia && !aguardando ? resultado.escolha : null;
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
    if (aguardando) return;
    let vivo = true;
    let executando = false;
    let concluido = false;
    const db = supabase;
    const cache = id ? `nuvem:${id}` : conta;
    const ativo = () => vivo && dia === numeroDiaLocal() && (!db || useNuvem.getState().usuario?.id === id);
    const exibir = (registro: RegistroCuriosidade) => {
      if (!ativo()) return;
      guardarCuriosidade(cache, registro);
      setResultado({ conta: chaveConta, dia, escolha: registro.escolha });
      concluido = true;
    };
    const gerar = async (historico: RegistroCuriosidade[]) => {
      const gerais = await buscar().catch(() => []);
      return curiosidadeDoDia(dia, lendo, gerais, undefined, undefined, historico, livros);
    };
    const atualizar = async () => {
      if (!ativo() || executando || concluido) return;
      executando = true;
      try {
        const confirmado = [...lerHistoricoCuriosidades(cache)].reverse().find((r) => r.dia === dia);
        if (confirmado) { exibir(confirmado); return; }
        if (db && id) {
          const ler = async () => {
            const { data, error } = await db.from("curiosidades_diarias")
              .select("dia,contexto,escolha").eq("usuario_id", id).lte("dia", dia).order("dia", { ascending: false }).limit(500);
            if (error) throw error;
            return (data ?? []) as RegistroCuriosidade[];
          };
          const inserir = async (registros: RegistroCuriosidade[]) => {
            if (!ativo()) throw new Error("conta ou dia mudou");
            const { error } = await db.from("curiosidades_diarias")
              .upsert(registros.map(({ dia, contexto, escolha }) => ({ usuario_id: id, dia, contexto, escolha })), { onConflict: "usuario_id,dia", ignoreDuplicates: true });
            if (error) throw error;
          };
          const registro = await sincronizarCuriosidade(dia, chaveLendo, lerHistoricoCuriosidades(conta), ler, inserir, gerar, ativo);
          if (registro) exibir(registro);
        } else {
          const historico = lerHistoricoCuriosidades(conta);
          const nova = await gerar(historico);
          if (!ativo()) return;
          const recente = [...lerHistoricoCuriosidades(conta)].reverse().find((r) => r.dia === dia);
          if (recente) exibir(recente);
          else if (nova) exibir({ dia, contexto: chaveLendo, escolha: nova });
        }
      } catch {
        // Sem conexão, nunca inventa uma segunda escolha para uma conta sincronizada.
        // A curiosidade confirmada fica disponível offline; o restante tenta novamente.
      } finally {
        executando = false;
      }
    };
    void atualizar();
    const timer = setInterval(atualizar, 30_000);
    window.addEventListener("online", atualizar);
    window.addEventListener("focus", atualizar);
    return () => {
      vivo = false;
      clearInterval(timer);
      window.removeEventListener("online", atualizar);
      window.removeEventListener("focus", atualizar);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- dia/conta e chave resumem o contexto
  }, [dia, conta, chaveConta, chaveLendo, aguardando, id]);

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

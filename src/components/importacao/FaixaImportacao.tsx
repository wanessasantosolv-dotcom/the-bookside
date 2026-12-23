"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useHidratado } from "@/components/PerfilHidratacao";
import { prepararAnoAtual } from "@/lib/anos-de-publicacao";
import { executarFila, resumo, useImportacao } from "@/lib/importacao";
import { usePerfil } from "@/lib/perfil-store";

/**
 * Faixa discreta no topo de qualquer tela enquanto uma importação roda (e um aviso
 * quando ela termina). Também é quem mantém a fila andando: enquanto o app estiver
 * aberto, em qualquer tela, a busca continua.
 */
export function FaixaImportacao() {
  const hidratado = useHidratado();
  const imp = useImportacao((s) => s.atual);
  const fecharAviso = useImportacao((s) => s.fecharAviso);
  const email = usePerfil((s) => s.email);
  const caminho = usePathname();
  const roteador = useRouter();
  const minha = !!imp && !!imp.dono && imp.dono === email;
  const importando = minha && imp!.situacao === "importando";

  useEffect(() => {
    if (hidratado && importando) void executarFila();
  }, [hidratado, importando]);

  // deixa a tela de andamento já carregada: o toque na faixa abre na hora, sem esperar a rede ocupada pela busca
  useEffect(() => {
    if (hidratado && importando) roteador.prefetch("/estantes/importar");
  }, [hidratado, importando, roteador]);

  // terminou de importar: já deixa o ano pronto em segundo plano, para a retrospectiva abrir completa
  const concluida = minha && imp!.situacao === "concluida";
  useEffect(() => {
    if (hidratado && concluida) prepararAnoAtual();
  }, [hidratado, concluida]);

  if (!hidratado || !minha || caminho?.startsWith("/estantes/importar")) return null;
  const r = resumo(imp);

  if (importando)
    return (
      <Link href="/estantes/importar" className="sticky top-[var(--topo)] z-30 block bg-bordo px-5 py-2.5 text-creme lg:px-10" aria-live="polite">
        <span className="mx-auto flex max-w-[1180px] items-center gap-3 text-[13px]">
          <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="flex-none animate-spin motion-reduce:animate-none">
            <path d="M12 3a9 9 0 1 0 9 9" />
          </svg>
          <span className="min-w-0 flex-1 truncate">
            Importando livros · {r.feitos} de {r.total}
          </span>
          <span className="hidden h-1 w-28 overflow-hidden rounded-full bg-creme/25 sm:block">
            <span className="block h-full rounded-full bg-creme" style={{ width: `${r.pct}%` }} />
          </span>
          <span className="font-semibold">Ver</span>
        </span>
      </Link>
    );

  if (imp!.situacao === "concluida" && !imp!.avisoFechado)
    return (
      <div role="status" className="sticky top-[var(--topo)] z-30 bg-meta-suave px-5 py-2.5 text-ameixa lg:px-10">
        <div className="mx-auto flex max-w-[1180px] items-center gap-3 text-[13px]">
          <span className="min-w-0 flex-1">
            <b className="font-semibold">{imp!.interrompida ? "Importação interrompida:" : "Importação concluída:"}</b> {r.importado} {r.importado === 1 ? "livro" : "livros"}
            {r.revisar + r.naoAchado ? ` · ${r.revisar + r.naoAchado} para revisar` : ""}
          </span>
          <Link href="/estantes/importar" className="font-semibold text-bordo hover:underline">
            {r.revisar + r.naoAchado ? "Revisar" : "Ver"}
          </Link>
          <button type="button" onClick={fecharAviso} aria-label="Fechar aviso" className="-mr-2 grid size-9 place-items-center rounded-full hover:bg-creme/50">
            ×
          </button>
        </div>
      </div>
    );
  return null;
}

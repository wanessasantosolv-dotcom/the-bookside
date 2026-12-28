"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { registrarTela, useVoltar } from "@/lib/navegacao";

function Rastro() {
  const pathname = usePathname();
  const busca = useSearchParams().toString();
  useEffect(() => {
    registrarTela(pathname + (busca ? `?${busca}` : ""));
  }, [pathname, busca]);
  return null;
}

/** Anota cada tela aberta no caminho do app (fica no layout raiz). */
export function RastroNavegacao() {
  return (
    <Suspense fallback={null}>
      <Rastro />
    </Suspense>
  );
}

/** a seta de voltar, igual em todas as telas */
export function SetaVoltar() {
  return <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>;
}
/** o alvo de toque da seta: a ponta dela fica na linha do texto da tela */
export const CLASSE_VOLTAR = "-ml-3 grid size-11 flex-none place-items-center rounded-full";

/**
 * Botão de voltar do app: leva para a tela que trouxe a pessoa até aqui,
 * não importa o histórico do navegador. Sem caminho (link aberto direto),
 * vai para `padrao`. Na tela é só a seta; o `rotulo` (ex. "estantes") é lido em voz alta
 * quando o destino é mesmo o padrão.
 */
export function Voltar({
  padrao,
  rotulo,
  className = "text-ameixa",
  sempre,
  children,
}: {
  padrao: string;
  rotulo?: string;
  className?: string;
  /** mostra o rótulo mesmo quando o destino é outro (ex. nome do livro) */
  sempre?: boolean;
  children?: ReactNode;
}) {
  const v = useVoltar(padrao);
  const texto = rotulo && rotulo !== "voltar" && (sempre || v.mesmaQueOPadrao) ? (sempre ? rotulo : `voltar para ${rotulo}`) : "voltar";
  return (
    <Link href={v.href} data-voltar aria-label={children ? undefined : texto} title={children ? undefined : texto} className={`${CLASSE_VOLTAR} ${className}`}>
      {children ?? <SetaVoltar />}
    </Link>
  );
}

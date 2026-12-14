"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useNuvem } from "@/lib/nuvem";
import { CartaoEstado, PontosEstado } from "@/components/ui/EstadoVisual";
import { useDepoisDe } from "@/components/Animacao";

/** Carregando: o esqueleto do feed com a frase e os três pontinhos. */
export function Carregando({
  texto = "trazendo as novidades…",
  linhas = 3,
}: {
  texto?: string;
  linhas?: number;
}) {
  // esperas curtas não mostram nada
  const visivel = useDepoisDe(350);
  if (!visivel) return <div aria-hidden className="min-h-[200px]" />;
  return (
    <div role="status" aria-live="polite" className="px-6 pt-4 lg:px-0">
      <span className="sr-only">{texto}</span>
      <div aria-hidden className="space-y-3">
        {Array.from({ length: linhas }, (_, i) => (
          <div
            key={i}
            className="flex gap-4 rounded-xl border border-linha bg-creme-quente p-4 lg:rounded-[18px] lg:border-fio"
          >
            <span className="h-[78px] w-[52px] flex-none motion-safe:animate-pulse rounded-[2px_5px_5px_2px] bg-linha/70" />
            <span className="flex flex-1 flex-col gap-2.5 pt-1.5">
              <span className="h-2.5 w-3/5 motion-safe:animate-pulse rounded-full bg-linha/70" />
              <span className="h-2.5 w-2/5 motion-safe:animate-pulse rounded-full bg-linha/70" />
              <span className="h-2.5 w-4/5 motion-safe:animate-pulse rounded-full bg-linha/60" />
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden className="flex min-h-14 items-center justify-center gap-3 py-3 text-[13px] text-cinza"><span>{texto}</span><PontosEstado/></div>
    </div>
  );
}

/** Quando não tem nada: estrela, título em itálico, frase e uma ação. */
export function Vazio({
  titulo,
  texto,
  acao,
  className = "",
}: {
  titulo: string;
  texto?: string;
  acao?: { href?: string; onClick?: () => void; rotulo: string };
  className?: string;
}) {
  const botao =
    "mt-4 inline-flex min-h-11 items-center rounded-pill bg-bordo px-5 text-[13px] font-semibold text-creme";
  return (
    <div
      className={`relative rounded-xl border border-linha bg-creme-quente px-5 py-6 lg:rounded-[18px] lg:border-fio ${className}`}
    >
      <span aria-hidden className="absolute top-4 right-5 text-lg text-ouro">
        ✦
      </span>
      <p className="max-w-[16em] font-display text-xl leading-[1.2] font-semibold italic text-bordo lg:font-revista lg:font-normal lg:text-tinta">
        {titulo}
      </p>
      {texto ? (
        <p className="mt-2 text-[13px] leading-normal text-cinza">{texto}</p>
      ) : null}
      {acao?.href ? (
        <Link href={acao.href} className={botao}>
          {acao.rotulo}
        </Link>
      ) : acao?.onClick ? (
        <button type="button" onClick={acao.onClick} className={botao}>
          {acao.rotulo}
        </button>
      ) : null}
    </div>
  );
}

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

/** Quando falha: distingue "sem conexão" de "não carregou". */
export function Erro({
  onTentar,
  voltar = true,
}: {
  onTentar?: () => void;
  voltar?: boolean;
}) {
  const online = useOnline();
  return (
    <CartaoEstado alerta className="mx-6 mt-4 lg:mx-0"
      titulo={online ? "não conseguimos carregar." : "sem conexão."}
      texto={online ? "tente novamente daqui a pouco." : "confira sua conexão com a internet e tente novamente."}>
      {onTentar ? <button type="button" onClick={onTentar} className="min-h-11 rounded-pill bg-bordo px-5 text-[13px] font-semibold text-creme">tentar de novo</button> : null}
      {voltar ? <Link href="/inicio" className="flex min-h-11 items-center rounded-pill border border-bordo px-5 text-[13px] font-semibold text-bordo">voltar ao início</Link> : null}
    </CartaoEstado>
  );
}

/**
 * Telas sociais precisam de conta na nuvem. Sem Supabase (modo local) mostra
 * um aviso; carregando a sessão, o esqueleto; com conta, o conteúdo.
 */
export function ComConta({
  children,
  carregando,
}: {
  children: ReactNode;
  carregando?: ReactNode;
}) {
  const estado = useNuvem((s) => s.estado);
  const usuario = useNuvem((s) => s.usuario);
  if (estado === "desligada")
    return (
      <div className="px-6 pt-4 lg:px-0">
        <Vazio
          titulo="isso precisa de uma conta"
          texto="amigos, clubes e comentários ficam na nuvem. o app está no modo local, só neste navegador."
          acao={{ href: "/configuracoes", rotulo: "ver configurações" }}
        />
      </div>
    );
  if (!usuario) return <>{carregando ?? <Carregando />}</>;
  return <>{children}</>;
}

/** Erro amigável quando as tabelas sociais ainda não foram criadas no Supabase. */
export function faltaTabela(erro: unknown) {
  const e = erro as { code?: string; message?: string } | null;
  return (
    e?.code === "42P01" ||
    e?.code === "PGRST205" ||
    /does not exist|could not find the table/i.test(e?.message ?? "")
  );
}

export function ErroOuFalta({
  erro,
  onTentar,
}: {
  erro: unknown;
  onTentar: () => void;
}) {
  if (faltaTabela(erro))
    return (
      <div className="px-6 pt-4 lg:px-0">
        <Vazio
          titulo="este recurso está indisponível"
          texto="não conseguimos acessar os dados agora. tente novamente daqui a pouco."
          acao={{ onClick: onTentar, rotulo: "tentar de novo" }}
        />
      </div>
    );
  return <Erro onTentar={onTentar} />;
}

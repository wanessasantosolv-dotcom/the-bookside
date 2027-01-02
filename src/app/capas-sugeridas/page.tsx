"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { Topo } from "@/components/ui/Topo";
import { capasPendentes, decidirCapa, souAdminDasCapas, type CapaSugerida } from "@/lib/capas-comunidade";
import { useNuvem } from "@/lib/nuvem";

/** A fila de capas sugeridas, só para quem aprova (o banco também barra as outras pessoas). */
export default function CapasSugeridas() {
  const usuario = useNuvem((s) => s.usuario?.id);
  const [lista, setLista] = useState<CapaSugerida[] | null>(null);
  const [estado, setEstado] = useState<"carregando" | "ok" | "fora" | "erro">("carregando");
  const [ocupada, setOcupada] = useState<string>();

  useEffect(() => {
    if (!usuario) return;
    let vivo = true;
    void (async () => {
      try {
        if (!(await souAdminDasCapas())) return vivo && setEstado("fora");
        const l = await capasPendentes();
        if (vivo) {
          setLista(l);
          setEstado("ok");
        }
      } catch {
        if (vivo) setEstado("erro");
      }
    })();
    return () => {
      vivo = false;
    };
  }, [usuario]);

  async function decidir(c: CapaSugerida, aprovar: boolean) {
    setOcupada(c.id);
    try {
      await decidirCapa(c, aprovar);
      setLista((l) => (l ?? []).filter((x) => x.id !== c.id));
    } catch {
      setEstado("erro");
    }
    setOcupada(undefined);
  }

  return (
    <AppShell aba="perfil">
      <div className="largura-app mx-auto w-full max-w-[960px] px-4 pt-2 pb-16 sm:px-6 lg:pt-8">
        <header className="flex items-center gap-2">
          <Topo padrao="/configuracoes">capas sugeridas{estado === "ok" && lista?.length ? ` · ${lista.length}` : ""}</Topo>
        </header>
        {estado === "carregando" ? <Carregamento texto="abrindo a fila…" className="py-10" /> : null}
        {estado === "fora" ? <p className="mt-6 text-sm text-cinza">essa página é só da administração.</p> : null}
        {estado === "erro" ? <p role="alert" className="mt-6 text-sm text-bordo">não deu certo. recarregue a página e tente de novo.</p> : null}
        {estado === "ok" && !lista?.length ? <p className="mt-6 text-sm text-cinza">nenhuma capa esperando.</p> : null}
        <ul className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {(estado === "ok" ? lista ?? [] : []).map((c) => (
            <li key={c.id} className="flex min-w-0 flex-col font-sans">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt={`capa sugerida para ${c.titulo}`} className="aspect-[2/3] w-full rounded-2xl bg-papel object-cover" />
              <p className="mt-3 line-clamp-2 text-[15px] leading-tight font-semibold text-texto-post">{c.titulo}</p>
              <p className="mt-0.5 truncate text-[13px] text-cinza">{c.autor}</p>
              {c.usuario ? <p className="truncate text-[13px] text-cinza">de @{c.usuario}</p> : null}
              <div className="mt-auto flex gap-2 pt-3">
                <button type="button" disabled={ocupada === c.id} onClick={() => void decidir(c, true)} className="min-h-11 min-w-0 flex-1 rounded-full bg-[#fbe3a6] px-3 text-[14px] font-semibold text-[#4a0d1c] disabled:opacity-50">aprovar</button>
                <button type="button" aria-label={`recusar a capa de ${c.titulo}`} disabled={ocupada === c.id} onClick={() => void decidir(c, false)} className="grid size-11 flex-none place-items-center rounded-full bg-papel text-ameixa disabled:opacity-50"><svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}

"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Botao } from "@/components/ui/Botao";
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
      <div className="largura-app mx-auto w-full max-w-[640px] px-4 pt-2 pb-16 sm:px-6 lg:pt-8">
        <header className="flex items-center gap-2">
          <Topo padrao="/configuracoes">capas sugeridas{estado === "ok" && lista?.length ? ` · ${lista.length}` : ""}</Topo>
        </header>
        {estado === "carregando" ? <Carregamento texto="abrindo a fila…" className="py-10" /> : null}
        {estado === "fora" ? <p className="mt-6 text-sm text-cinza">essa página é só da administração.</p> : null}
        {estado === "erro" ? <p role="alert" className="mt-6 text-sm text-bordo">não deu certo. recarregue a página e tente de novo.</p> : null}
        {estado === "ok" && !lista?.length ? <p className="mt-6 text-sm text-cinza">nenhuma capa esperando.</p> : null}
        <ul className="mt-5 space-y-3">
          {(estado === "ok" ? lista ?? [] : []).map((c) => (
            <li key={c.id} className="flex gap-4 rounded-xl border border-linha bg-creme-quente p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.url} alt={`capa sugerida para ${c.titulo}`} className="aspect-[2/3] w-24 flex-none self-start rounded-[2px_4px_4px_2px] object-cover" />
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="text-[15px] font-semibold text-ameixa">{c.titulo}</p>
                <p className="text-[13px] text-cinza">{c.autor}</p>
                {c.usuario ? <p className="mt-1 text-[13px] text-cinza">enviada por @{c.usuario}</p> : null}
                <div className="mt-auto flex gap-2 pt-3">
                  <Botao variante="contorno" className="flex-1" disabled={ocupada === c.id} onClick={() => void decidir(c, false)}>recusar</Botao>
                  <Botao className="flex-1" disabled={ocupada === c.id} onClick={() => void decidir(c, true)}>aprovar</Botao>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}

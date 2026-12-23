"use client";

import { PerfilPrivado, ehSoEu } from "@/components/privacidade/PerfilPrivado";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Carregando, ComConta, ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar, BotaoSeguir, Topo } from "@/components/social/Pessoas";
import { contagemSeguidores, idsQueSigo, listaDeSeguidores, perfilPorUsuario, useConsulta } from "@/lib/social";

function Lista({ usuario }: { usuario: string }) {
  const [modo, setModo] = useState<"lista" | "grade">("lista");
  const [busca, setBusca] = useState("");
  const aba = useSearchParams().get("aba") === "seguindo" ? "seguindo" : "seguidores";
  const consulta = useConsulta(async () => {
    const pessoa = await perfilPorUsuario(usuario);
    if (!pessoa) return null;
    const [lista, numeros, sigo] = await Promise.all([listaDeSeguidores(pessoa.id, aba), contagemSeguidores(pessoa.id), idsQueSigo()]);
    return { pessoa, lista, numeros, sigo };
  }, [usuario, aba]);

  if (consulta.carregando && !consulta.dados) return <Carregando texto="trazendo as pessoas…" linhas={2} />;
  if (consulta.erro) return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados) return <Vazio className="mx-6 mt-6 lg:mx-0" titulo={`não achamos @${usuario}`} />;
  const { pessoa, lista, numeros, sigo } = consulta.dados;
  if (ehSoEu(pessoa.dados)) return <PerfilPrivado usuario={pessoa.usuario ?? usuario} />;
  const base = `/u/${pessoa.usuario}/seguidores`;
  const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const visiveis = lista.filter(p => normalizar(`${p.nome ?? ""} ${p.usuario ?? ""}`).includes(normalizar(busca.trim().replace(/^@/, ""))));

  return (
    <>
      <Topo voltar={{ href: `/u/${pessoa.usuario}`, r: pessoa.nome || pessoa.usuario || "perfil" }} rotulo="pessoas" />
      <nav aria-label="seguidores e seguindo" className="mx-6 mt-4 flex overflow-hidden rounded-pill border border-bege lg:mx-0 lg:max-w-[420px]">
        {[
          { id: "seguidores", r: `seguidores · ${numeros.seguidores}`, href: base },
          { id: "seguindo", r: `seguindo · ${numeros.seguindo}`, href: `${base}?aba=seguindo` },
        ].map((t) => (
          <Link
            key={t.id}
            href={t.href}
            aria-current={aba === t.id ? "page" : undefined}
            className={`flex min-h-11 flex-1 items-center justify-center text-xs font-semibold ${
              aba === t.id ? "rounded-pill bg-bordo text-creme" : "text-cinza"
            }`}
          >
            {t.r}
          </Link>
        ))}
      </nav>
      <div className="px-6 pt-4 pb-8 lg:px-0">
        <div className="mb-4 flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Buscar pessoas</span>
            <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="buscar por nome ou @" className="h-11 w-full rounded-xl border border-linha bg-creme-quente px-3 text-base text-ameixa" />
          </label>
          <div role="group" aria-label="Visualização" className="flex rounded-xl border border-linha bg-creme-quente p-0.5">
            {(["lista", "grade"] as const).map(m => <button key={m} type="button" aria-label={m === "lista" ? "Ver em lista" : "Ver em grade"} aria-pressed={modo === m} onClick={() => setModo(m)} className={`grid size-10 place-items-center rounded-lg ${modo === m ? "bg-bordo text-creme" : "text-cinza"}`}>
              <svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">{m === "lista" ? <><path d="M8 6h13M8 12h13M8 18h13"/><path d="M3 6h1M3 12h1M3 18h1"/></> : <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>}</svg>
            </button>)}
          </div>
        </div>
        {visiveis.length ? (
          <ul className={modo === "grade" ? "grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" : "grid gap-2 lg:grid-cols-2"}>
            {visiveis.map(p => <li key={p.id} className={`flex min-w-0 gap-3 rounded-2xl border border-linha bg-creme-quente p-3 ${modo === "grade" ? "flex-col items-center text-center" : "items-center"}`}>
              <Link href={`/u/${p.usuario}`} className={`flex min-w-0 flex-1 items-center gap-3 ${modo === "grade" ? "w-full flex-col" : ""}`}>
                <Avatar pessoa={p} tamanho={modo === "grade" ? 64 : 48} />
                <span className="min-w-0 max-w-full"><span className="block truncate text-[15px] font-semibold text-ameixa">{p.nome || p.usuario}</span><span className="block truncate text-xs text-cinza">@{p.usuario}</span></span>
              </Link>
              <BotaoSeguir id={p.id} seguindo={sigo.has(p.id)} />
            </li>)}
          </ul>
        ) : (
          <Vazio titulo={busca.trim() ? "ninguém encontrado" : aba === "seguidores" ? "ninguém segue ainda" : "ainda não segue ninguém"} />
        )}
      </div>
    </>
  );
}

export default function SeguidoresPage() {
  const { usuario } = useParams<{ usuario: string }>();
  return (
    <AppShell aba="perfil">
      <div className="largura-app flex flex-1 flex-col lg:bg-jornal lg:px-12 lg:py-8">
        <div className="lg:max-w-[720px] lg:max-w-none lg:mx-0">
          <ComConta>
            <Suspense fallback={<Carregando />}>
              <Lista usuario={decodeURIComponent(usuario)} />
            </Suspense>
          </ComConta>
        </div>
      </div>
    </AppShell>
  );
}


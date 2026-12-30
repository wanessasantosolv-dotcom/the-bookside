"use client";

import { Alternar, DesenhoGrade, DesenhoLista } from "@/components/ui/Alternar";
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
      <Topo voltar={{ href: `/u/${pessoa.usuario}`, r: pessoa.nome || pessoa.usuario || "perfil" }} />
      <Alternar rotulo="seguidores e seguindo" className="mx-6 mt-4 lg:mx-0 lg:max-w-[420px]" valor={aba} opcoes={[
        { id: "seguidores", nome: `seguidores · ${numeros.seguidores}`, href: base },
        { id: "seguindo", nome: `seguindo · ${numeros.seguindo}`, href: `${base}?aba=seguindo` },
      ]} />
      <div className="px-6 pt-4 pb-8 lg:px-0">
        <div className="mb-4 flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Buscar pessoas</span>
            <input type="search" value={busca} onChange={e => setBusca(e.target.value)} placeholder="buscar por nome ou @" className="h-11 w-full rounded-xl border border-campo bg-creme-quente px-3 text-base text-ameixa" />
          </label>
            <Alternar rotulo="jeito de ver" cheio={false} soIcones valor={modo} aoMudar={setModo} opcoes={[{ id: "lista", nome: "ver em lista", icone: <DesenhoLista /> }, { id: "grade", nome: "ver em grade", icone: <DesenhoGrade /> }]} />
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


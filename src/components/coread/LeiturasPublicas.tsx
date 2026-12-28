"use client";

import { ArteDoBanner } from "@/components/juntos/Cartoes";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { FileiraLeituras } from "./FileiraLeituras";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { Titulo } from "@/components/ui/Titulo";
import { entrarNaLeituraPublica, leiturasPublicas, type LeituraPublica } from "@/lib/lerjunto";
import { useConsulta, useMeuId } from "@/lib/social";
import { useModoEscuro } from "@/lib/modo-escuro";
import { usePerfil } from "@/lib/perfil-store";

const normal = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const chave = (l: { titulo: string; autor: string }) => normal(l.titulo) + "|" + normal(l.autor);
const dataCurta = (d: string) => d.split("-").slice(1).reverse().join("/");

export function LeiturasPublicas() {
  const eu = useMeuId();
  const escuro = useModoEscuro();
  const router = useRouter();
  const livros = usePerfil((s) => s.livros);
  const consulta = useConsulta(async () => eu ? await leiturasPublicas() : [], [eu]);
  const [busca, setBusca] = useState("");
  const [entrando, setEntrando] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [expandida, setExpandida] = useState(false);
  // vindo do card "Leituras públicas" do início: rola até aqui
  useEffect(() => {
    if (location.hash === "#publicas") requestAnimationFrame(() => document.getElementById("publicas")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, []);
  const quero = livros.filter((l) => l.status === "quero");
  const desejados = new Set(quero.map(chave));
  const ids = new Set(quero.map((l) => l.id));
  const combina = (l: LeituraPublica) => ids.has(l.livro.id) || desejados.has(chave(l.livro));
  const lista = [...(consulta.dados ?? [])]
    .filter((l) => normal(l.livro.titulo + " " + l.livro.autor + " " + (l.nome ?? "")).includes(normal(busca)))
    .sort((a, b) => Number(combina(b)) - Number(combina(a)));
  const hoje = new Date().toLocaleDateString("sv-SE");

  async function participar(l: LeituraPublica) {
    if (entrando) return;
    setEntrando(l.id);
    setErro("");
    try {
      const id = await entrarNaLeituraPublica(l.id);
      if (id) router.push(`/co-read/${id}`);
      else { setErro("Essa leitura não está mais disponível."); consulta.recarregar(); }
    } catch (e) {
      setErro((e as { message?: string }).message?.includes("sem vagas") ? "As vagas dessa leitura acabaram." : "Não deu para entrar agora. Tente novamente.");
      consulta.recarregar();
    } finally {
      setEntrando(null);
    }
  }

  // sem nenhuma leitura aberta, só o convite: buscar no vazio e dois botões iguais não ajudam
  const vazia = !!consulta.dados && !lista.length && !busca.trim();
  // sem nenhuma leitura aberta não mostra nada: o convite fica só na aba "tudo"
  if (vazia) return null;
  return (
    <section id="publicas" className="min-w-0 scroll-mt-24" aria-labelledby="leituras-publicas">
      <div className="mb-2 flex min-h-9 items-center justify-between gap-2">
        <Titulo id="leituras-publicas" nivel="sub">leituras públicas</Titulo>
        {vazia ? null : <Link href="/co-read/novo?publica=1" className="flex min-h-11 items-center text-[13px] font-bold text-bordo">abrir leitura</Link>}
      </div>
      {vazia ? null : <><p className="mb-3 text-[13px] text-tinta-suave">encontre livros que outras pessoas estão lendo e participe.</p>
      <input value={busca} onChange={(e) => { setBusca(e.target.value); setExpandida(false); }} placeholder="buscar por livro ou autor" aria-label="buscar leituras públicas" className="mb-3 h-11 w-full rounded-xl border border-linha bg-creme px-4 text-[13px] outline-none placeholder:text-cinza focus:border-bordo" /></>}
      {consulta.carregando && !consulta.dados ? <Carregamento texto="buscando leituras…" /> : consulta.erro ? <button type="button" onClick={consulta.recarregar} className="text-sm text-bordo">Não foi possível carregar. Tentar novamente.</button> : lista.length ? (
        <FileiraLeituras label="Leituras públicas disponíveis" quantidade={expandida ? lista.length : Math.min(4, lista.length)}>
          {(expandida ? lista : lista.slice(0, 4)).map((l) => (
            <li key={l.id} className="flex min-w-0 items-start gap-3 rounded-[16px] border border-linha bg-creme-quente p-3">
              <CapaAuto livro={l.livro} className="w-[48px] flex-none rounded-[4px] [&>span:last-child]:hidden" />
              <div className="min-w-0 flex-1">
                {combina(l) ? <p className="text-[11px] font-bold text-bordo">da sua lista quero ler</p> : null}
                <p className="line-clamp-2 font-sans text-[16px] font-semibold leading-tight text-ameixa">{l.nome || l.livro.titulo}</p>
                <p className="truncate text-[12px] text-cinza">{l.nome ? l.livro.titulo + " · " : ""}{l.livro.autor}</p>
                <p className="mt-1 text-[12px] text-tinta-suave">{l.inicio && l.inicio > hoje ? "começa " + dataCurta(l.inicio) : "já começou"} · {l.prazo ? "até " + dataCurta(l.prazo) : "ritmo livre"}</p>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-cinza">{l.participantes} de {l.limite_pessoas} vagas ocupadas</span>
                  <button type="button" disabled={!!entrando} onClick={() => participar(l)} className="min-h-10 rounded-full bg-bordo px-4 text-[12px] font-semibold text-creme disabled:opacity-50">{entrando === l.id ? "entrando…" : "participar"}</button>
                </div>
              </div>
            </li>
          ))}
        </FileiraLeituras>
      ) : busca.trim() ? <p className="rounded-[16px] border border-dashed border-linha p-4 text-[13px] text-tinta-suave">nenhuma leitura com esse título ou autor.</p> : (
        <div className={`relative flex min-h-[150px] flex-col gap-2 overflow-hidden rounded-[24px] p-4 font-sans ${escuro ? "bg-creme-quente text-tinta" : "bg-[#DFE6F5] text-[#283A67]"}`}>
          <ArteDoBanner qual="publica" />
          <p className="relative text-[20px] font-semibold leading-[1.25]">abra uma leitura <em className="font-revista font-semibold italic">pública</em></p>
          <p className="relative max-w-[62%] text-[13px] leading-[1.45] opacity-80">escolha um livro e convide outros leitores da comunidade para ler com você.</p>
          <div className="relative pt-2"><Link href="/co-read/novo?publica=1" className="inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[13px] font-bold text-creme">abrir leitura</Link></div>
        </div>
      )}
      {lista.length > 4 ? <button type="button" onClick={() => setExpandida(!expandida)} className="mt-2 min-h-11 text-[13px] font-bold text-bordo">{expandida ? "ver menos" : "ver todas as leituras"}</button> : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-bordo">{erro}</p> : null}
    </section>
  );
}

"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CabecalhoInicial } from "@/components/CabecalhoInicial";
import { useHidratado } from "@/components/PerfilHidratacao";
import { GradeDeListas, ListaGrande } from "@/components/listas/Pecas";
import { Titulo } from "@/components/ui/Titulo";
import { livrosDaEstante, todasAsEstantes } from "@/lib/estantes";
import { carregarListasPublicas, chaveDaLista, curtidasDasListas, type Curtidas, type ListaDaComunidade } from "@/lib/listas-comunidade";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useMeuId } from "@/lib/social";

const plural = (n: number) => `${n} ${n === 1 ? "livro" : "livros"}`;
export const enderecoDaLista = (dono: string, estante: string) => `/listas/ver?criador=${encodeURIComponent(dono)}&estante=${encodeURIComponent(estante)}`;

/** a aba listas: as suas e as da comunidade */
/** o que a lista em destaque mostra além do título: descrição, autores, tamanho e o seu andamento nela */
function detalhesDaLista(l: ListaDaComunidade, meus: LivroSalvo[]) {
  const chave = (x: { id: string; titulo?: string }) => x.id;
  const porId = new Map(meus.map((m) => [chave(m), m]));
  const porTitulo = new Map(meus.map((m) => [(m.titulo ?? "").trim().toLowerCase(), m]));
  const meu = (x: LivroSalvo) => porId.get(x.id) ?? porTitulo.get((x.titulo ?? "").trim().toLowerCase());
  const nomes = [...new Set(l.livros.map((x) => (x.autor ?? "").trim()).filter(Boolean))];
  const autores = nomes.length ? `${nomes.slice(0, 3).join(", ")}${nomes.length > 3 ? ` e mais ${nomes.length - 3}` : ""}` : undefined;
  const paginas = l.livros.reduce((a, x) => a + (x.paginas ?? 0), 0);
  const lidos = l.livros.filter((x) => meu(x)?.status === "lido").length;
  const queroLer = l.livros.filter((x) => meu(x)?.status === "quero").length;
  return { descricao: l.estante.descricao?.trim() || undefined, autores, paginas: paginas || undefined, lidos, total: l.livros.length, queroLer: queroLer || undefined };
}

export function Listas() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const eu = useMeuId();
  const [aba, setAba] = useState<"suas" | "comunidade">("comunidade");
  const [publicas, setPublicas] = useState<ListaDaComunidade[] | null>(null);
  const [curtidas, setCurtidas] = useState<Curtidas | null>(null);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("ver") === "suas") setAba("suas");
  }, []);
  useEffect(() => {
    let ativo = true;
    void (async () => {
      const todas = (await carregarListasPublicas()).filter((l) => l.livros.length);
      const c = await curtidasDasListas([...todas.map((l) => l.dono), ...(eu ? [eu] : [])], eu);
      if (!ativo) return;
      setCurtidas(c);
      setPublicas(todas);
    })().catch(() => {
      if (!ativo) return;
      setErro(true);
      setPublicas([]);
    });
    return () => {
      ativo = false;
    };
  }, [eu]);

  const trocar = (a: "suas" | "comunidade") => {
    setAba(a);
    window.history.replaceState(window.history.state, "", a === "suas" ? "/listas?ver=suas" : "/listas");
  };

  const estantes = todasAsEstantes(proprias ?? []);
  const querem = livrosDaEstante(estantes.find((e) => e.id === "quero-ler")!, livros);
  const minhas = estantes.filter((e) => e.propria).map((e) => {
    const dentro = livrosDaEstante(e, livros);
    const n = eu ? curtidas?.total[chaveDaLista(eu, e.id)] ?? 0 : 0;
    return { chave: e.id, href: `/estantes/${e.id}`, nome: e.nome, info: `${plural(dentro.length)}${e.propria?.publica ? n ? ` · salva por ${n}` : "" : " · privada"}`, livros: dentro };
  });

  const total = (l: ListaDaComunidade) => curtidas?.total[chaveDaLista(l.dono, l.estante.id)] ?? 0;
  const item = (l: ListaDaComunidade) => ({ chave: chaveDaLista(l.dono, l.estante.id), href: enderecoDaLista(l.dono, l.estante.id), nome: l.estante.nome, info: `${l.criador}${total(l) ? ` · salva por ${total(l)}` : ` · ${plural(l.livros.length)}`}`, livros: l.livros });
  const deOutros = (publicas ?? []).filter((l) => l.dono !== eu).sort((a, b) => total(b) - total(a));
  const curti = deOutros.filter((l) => curtidas?.minhas.has(chaveDaLista(l.dono, l.estante.id)));
  const [destaque, ...resto] = deOutros;

  return (
    <AppShell aba="listas">
      <CabecalhoInicial ativa="listas" />
      <div className="largura-app mx-auto w-full max-w-[900px] px-5 pt-2 pb-8 lg:px-8 lg:pt-8">
        <Titulo nivel="tela" className="sr-only lg:not-sr-only lg:mb-4">listas</Titulo>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div role="group" aria-label="quais listas" className="flex">
            {([["comunidade", "da comunidade"], ["suas", "suas"]] as const).map(([id, nome]) => (
              <button key={id} type="button" aria-pressed={aba === id} onClick={() => trocar(id)} className={`h-11 rounded-full px-4 text-[13px] font-bold ${aba === id ? "bg-ameixa text-creme" : "text-cinza"}`}>{nome}</button>
            ))}
          </div>
          <Link href="/estantes/nova" aria-label="nova lista" className="grid size-11 flex-none place-items-center rounded-full bg-bordo text-[22px] text-creme">+</Link>
        </div>
        {!hidratado ? null : aba === "suas" ? (
          <div className="space-y-5">
            <ListaGrande href="/estantes/quero-ler" nome="para ler depois" info={plural(querem.length)} livros={querem} />
            {minhas.length ? <GradeDeListas itens={minhas} /> : <p className="text-[14px] text-cinza">crie a sua primeira lista no botão +.</p>}
            {curti.length ? (
              <section aria-labelledby="curtiu">
                <div className="mb-2 flex items-center justify-between"><Titulo id="curtiu">você salvou</Titulo><button type="button" onClick={() => trocar("comunidade")} className="min-h-11 text-[13px] font-bold text-bordo">ver todas</button></div>
                <GradeDeListas itens={curti.slice(0, 4).map(item)} />
              </section>
            ) : null}
          </div>
        ) : publicas === null ? (
          <Carregamento texto="abrindo listas…" />
        ) : destaque ? (
          <div className="space-y-5">
            <ListaGrande detalhes={detalhesDaLista(destaque, livros)} href={item(destaque).href} nome={destaque.estante.nome} info={`de ${destaque.criador} · ${plural(destaque.livros.length)}${total(destaque) ? ` · salva por ${total(destaque)}` : ""}`} livros={destaque.livros} />
            {resto.length ? (
              <section aria-labelledby="curtidas">
                <Titulo id="curtidas" className="mb-2">{resto.some(total) ? "mais salvas" : "de outros leitores"}</Titulo>
                <GradeDeListas itens={resto.slice(0, 24).map(item)} />
              </section>
            ) : null}
          </div>
        ) : (
          <p className="rounded-[18px] border border-linha p-4 text-[14px] text-cinza">{erro ? "não conseguimos carregar as listas agora." : "ainda não há listas públicas por aqui."}</p>
        )}
      </div>
    </AppShell>
  );
}

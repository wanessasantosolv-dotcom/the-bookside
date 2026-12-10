"use client";

import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { SuaEstante } from "@/components/estantes/SuaEstante";
import { AvisoRemovido } from "@/components/AvisoRemovido";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CapaDoLivro, ICONE_MAIS, Icone, MenuDeAcoes, PrateleiraMadeira, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { Janela } from "@/components/estantes/AcoesDoLivro";
import { ExcluirEstante } from "@/components/estantes/ExcluirEstante";
import { CartaoDaLista } from "@/components/estantes/CartaoDaLista";
import { ListasDeOutros } from "@/components/estantes/ListasDeOutros";
import { chaveDaLista } from "@/lib/listas-comunidade";
import { livrosDaEstante, todasAsEstantes, type EstanteInfo } from "@/lib/estantes";
import { excluirLista } from "@/lib/listas";
import { livrosDuplicados, unirFichas } from "@/lib/duplicatas-livros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Bloco = { id: string; nome: string; livros: LivroSalvo[]; info?: string; estante?: EstanteInfo };

/** uma estante no índice: mini prateleira de madeira com as primeiras capas, nome e quantidade (celular e computador) */
function BlocoDaEstante({ b, menu }: { b: Bloco; menu?: ReactNode }) {
  const capas = b.livros.slice(0, 6);
  return (
    <li className="group">
      <div className="mb-2 flex items-end justify-between gap-3 px-1">
        <Link href={`/estantes/${b.id}`} className="min-w-0 flex-1">
          <span className="block truncate text-[19px] leading-tight font-medium tracking-[-.025em] text-ameixa decoration-1 underline-offset-4 group-hover:underline sm:text-[20px]">
            {b.nome}
          </span>
          <span className="text-[13px] text-cinza">
            {plural(b.livros.length, "livro", "livros")}
            {b.info ? ` · ${b.info}` : ""}
          </span>
        </Link>
        {menu}
      </div>
      <Link href={`/estantes/${b.id}`} className="block outline-offset-4" aria-label={`${b.nome}, ${plural(b.livros.length, "livro", "livros")}`}>
        <div className="flex h-[92px] items-end gap-2 overflow-hidden px-3 sm:h-[104px]">
          {capas.length ? (
            capas.map((l, i) => (
              <span
                key={l.id}
                className={`flex-none transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none ${i >= 4 ? "hidden sm:block" : ""}`}
                style={{ transitionDelay: `${i * 30}ms` }}
              >
                <span className="sm:hidden">
                  <CapaDoLivro livro={l} altura={84} />
                </span>
                <span className="hidden sm:block">
                  <CapaDoLivro livro={l} altura={96} />
                </span>
              </span>
            ))
          ) : (
            <span className="mb-3 text-[13px] text-cinza">ainda sem livros</span>
          )}
        </div>
        <PrateleiraMadeira className="-mt-[5px]" />
      </Link>
    </li>
  );
}

type Pendente = { tipo: "renomear" | "excluir"; id: string; nome: string };

type Aba = "estantes" | "listas";

/** /estantes: duas abas. estantes dizem em que pé está a leitura; listas são coleções por tema */
export default function EstantesPage() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const idsFavoritos = usePerfil((s) => s.favoritos);
  const atualizar = usePerfil((s) => s.atualizar);
  const [pendente, setPendente] = useState<Pendente | null>(null);
  const [texto, setTexto] = useState("");
  const [aba, setAba] = useState<Aba>("estantes");
  const [curtidas, setCurtidas] = useState<Record<string, number>>({});
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("aba") === "listas") setAba("listas");
  }, []);
  const guardarCurtidas = useCallback((total: Record<string, number>, eu: string) => {
    const minhas: Record<string, number> = {};
    for (const [k, n] of Object.entries(total)) if (k.startsWith(chaveDaLista(eu, ""))) minhas[k.slice(eu.length + 1)] = n;
    setCurtidas(minhas);
  }, []);
  const trocarAba = (a: Aba) => {
    setAba(a);
    window.history.replaceState(window.history.state, "", a === "listas" ? "/estantes?aba=listas" : "/estantes");
  };

  if (!hidratado) return <AppShell aba="estantes">{null}</AppShell>;

  const estantes = todasAsEstantes(proprias ?? []);
  const fixa = (id: string) => estantes.find((e) => e.id === id)!;
  const favoritos = (idsFavoritos ?? []).map((id) => livros.find((l) => l.id === id)).filter((l): l is LivroSalvo => !!l);
  const ano = new Date().getFullYear();
  const lidos = livrosDaEstante(fixa("lidos"), livros);

  const emPausa = livrosDaEstante(fixa("pausados"), livros).length;
  const largados = livrosDaEstante(fixa("abandonados"), livros).length;

  // pausados moram em "lendo agora" e abandonados em "lidos": não têm estante própria aqui
  const blocos: Bloco[] = [
    {
      id: "lendo",
      nome: "lendo agora",
      livros: livrosDaEstante(fixa("lendo"), livros),
      info: emPausa ? `${emPausa} dando um tempo` : undefined,
      estante: fixa("lendo"),
    },
    { id: "favoritos", nome: "meus favoritos", livros: favoritos, info: "no seu perfil" },
    {
      id: "lidos",
      nome: "lidos",
      livros: lidos,
      info: `${lidos.filter((l) => l.lidoEm?.startsWith(String(ano))).length} em ${ano}${largados ? ` · ${plural(largados, "abandonado", "abandonados")}` : ""}`,
      estante: fixa("lidos"),
    },
    { id: "quero-ler", nome: "quero ler", livros: livrosDaEstante(fixa("quero-ler"), livros), estante: fixa("quero-ler") },
    {
      id: "todos",
      nome: "todos os livros",
      livros: [...livros].sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? "")),
    },
  ];

  const listas: Bloco[] = estantes
    .filter((e) => e.propria)
    .map((e) => ({ id: e.id, nome: e.nome, livros: livrosDaEstante(e, livros), estante: e }));

  const menuDe = (b: Bloco) => {
    const acoes: AcaoDoMenu[] =
      b.id === "favoritos"
        ? [{ tipo: "link", nome: "escolher favoritos", href: "/perfil/favoritos" }]
        : b.id === "todos"
          ? [{ tipo: "link", nome: "adicionar livro", href: "/buscar" }]
          : [
              { tipo: "link", nome: "adicionar livro", href: `/buscar?estante=${b.id}` },
              ...(b.estante?.propria
                ? [
                    {
                      tipo: "botao" as const,
                      nome: "renomear",
                      onClick: () => {
                        setTexto(b.nome);
                        setPendente({ tipo: "renomear", id: b.id, nome: b.nome });
                      },
                    },
                    {
                      tipo: "botao" as const,
                      nome: b.estante.propria.publica ? "deixar privada" : "deixar pública",
                      onClick: () =>
                        atualizar({
                          estantesProprias: (proprias ?? []).map((p) => (p.id === b.id ? { ...p, publica: !p.publica } : p)),
                        }),
                    },
                    { tipo: "botao" as const, nome: "excluir lista", perigo: true, onClick: () => setPendente({ tipo: "excluir", id: b.id, nome: b.nome }) },
                  ]
                : []),
            ];
    return <MenuDeAcoes semTexto rotulo={`gerenciar ${b.nome}`} acoes={acoes} />;
  };

  const confirmar = () => {
    if (!pendente) return;
    if (pendente.tipo === "renomear" && texto.trim())
      atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === pendente.id ? { ...p, nome: texto.trim() } : p)) });
    if (pendente.tipo === "excluir") excluirLista(pendente.id);
    setPendente(null);
  };

  return (
    <AppShell aba="estantes">
      <SuaEstante>
      <AvisoRemovido />
      <div className="mx-auto w-full max-w-[1240px] px-5 pt-4 pb-16 text-ameixa sm:px-8 lg:px-14 lg:pt-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Titulo nivel="tela">estantes</Titulo>
          {aba === "estantes" ? (
            <Link href="/estantes/importar" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-bordo">
              importar livros
            </Link>
          ) : (
            <Link
              href="/estantes/nova"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme hover:bg-bordo/90"
            >
              <Icone d={ICONE_MAIS} />
              nova lista
            </Link>
          )}
        </header>

        <div role="tablist" aria-label="estantes ou listas" className="mt-4 flex gap-6 border-b border-linha">
          {(["estantes", "listas"] as Aba[]).map((a) => (
            <button
              key={a}
              type="button"
              role="tab"
              aria-selected={aba === a}
              onClick={() => trocarAba(a)}
              className={`-mb-px min-h-11 border-b-2 text-[15px] font-semibold ${aba === a ? "border-bordo text-bordo" : "border-transparent text-cinza hover:text-ameixa"}`}
            >
              {a}
            </button>
          ))}
        </div>

        {aba === "estantes" ? (
          <>
            <RevisarDuplicatas livros={livros} />
            {livros.length === 0 ? (
              <div className="py-14 text-center">
                <Titulo>sua biblioteca ainda está em branco</Titulo>
                <p className="mt-2 text-[14px] text-tinta-suave">adicione o primeiro livro que você está lendo ou quer ler.</p>
                <Link href="/buscar" className="mt-5 inline-flex h-11 items-center rounded-full bg-bordo px-6 text-[14px] font-semibold text-creme">
                  buscar um livro
                </Link>
              </div>
            ) : (
              <ul className="mt-5 grid gap-y-8 sm:mt-6 sm:grid-cols-2 sm:gap-x-10 xl:grid-cols-3">
                {blocos.map((b) => (
                  <BlocoDaEstante key={b.id} b={b} menu={menuDe(b)} />
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <p className="mt-3 text-[13px] text-cinza">junte livros por tema. entrar numa lista não muda a estante do livro.</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-4">
              {listas.map((b, i) => {
                const n = curtidas[b.id];
                const publica = b.estante?.propria?.publica;
                return (
                  <CartaoDaLista
                    key={b.id}
                    href={`/estantes/${b.id}`}
                    nome={b.nome}
                    info={`${plural(b.livros.length, "livro", "livros")} · ${publica ? `pública${n ? ` · ♡ ${n}` : ""}` : "privada"}`}
                    livros={b.livros}
                    indice={i}
                    menu={menuDe(b)}
                  />
                );
              })}
              <li>
                <Link
                  href="/estantes/nova"
                  className="flex aspect-square flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-bege p-3 text-center hover:bg-bordo/[.03]"
                >
                  <Icone d={ICONE_MAIS} className="size-6 text-bordo" />
                  <span className="text-[14px] font-semibold text-bordo">nova lista</span>
                </Link>
              </li>
            </ul>
            <ListasDeOutros minhasCurtidas={guardarCurtidas} />
          </>
        )}
      </div>

      {pendente?.tipo === "excluir" ? (
        <ExcluirEstante nome={pendente.nome} livros={listas.find((b) => b.id === pendente.id)?.livros ?? []} onFechar={() => setPendente(null)} onExcluir={confirmar} />
      ) : pendente ? (
        <Janela titulo="renomear lista" onFechar={() => setPendente(null)}>
          <input
            autoFocus
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") confirmar();
            }}
            aria-label="novo nome da lista"
            className="h-11 w-full rounded-[8px] border border-linha bg-transparent px-3 text-[14px] focus:border-bordo focus:outline-none"
          />
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setPendente(null)} className="h-10 rounded-full px-4 text-[13px] font-semibold text-cinza hover:text-ameixa">
              cancelar
            </button>
            <button type="button" onClick={confirmar} className="h-10 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">
              salvar
            </button>
          </div>
        </Janela>
      ) : null}
      </SuaEstante>
    </AppShell>
  );
}


function RevisarDuplicatas({ livros }: { livros: LivroSalvo[] }) {
  const unirLivros = usePerfil((s) => s.unirLivros);
  const grupos = livrosDuplicados(livros);
  if (!grupos.length) return null;
  return (
    <details className="mt-4 rounded-md border border-linha px-4 py-3 text-sm">
      <summary className="cursor-pointer font-semibold text-bordo">Revisar possíveis duplicatas ({grupos.length})</summary>
      <ul className="mt-2 divide-y divide-linha">
        {grupos.map(([primeiro, ...outros]) => (
          <li key={primeiro.id} className="py-3">
            <strong>{primeiro.titulo}</strong>
            {" · "}{primeiro.autor}
            <ul className="mt-1 space-y-1">
              {outros.map((outro) => (
                <li key={outro.id} className="flex flex-wrap items-center gap-x-3">
                  <Link href={`/livro/${primeiro.id}`} className="underline">Primeira ficha</Link>
                  <Link href={`/livro/${outro.id}`} className="underline">Outra ficha</Link>
                  {unirFichas(primeiro, outro) ? (
                    <button type="button" className="min-h-11 font-semibold text-bordo underline" onClick={() => unirLivros(primeiro.id, outro.id)}>Unir fichas</button>
                  ) : <span>As fichas têm registros diferentes. Confira as duas antes de alterar.</span>}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </details>
  );
}

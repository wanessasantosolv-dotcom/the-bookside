"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { SuaEstante } from "@/components/estantes/SuaEstante";
import { AvisoRemovido } from "@/components/AvisoRemovido";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CapaDoLivro, MenuDeAcoes, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { livrosDaEstante, todasAsEstantes, ESTANTES_DO_ACERVO, type EstanteInfo } from "@/lib/estantes";
import { livrosDuplicados, unirFichas } from "@/lib/duplicatas-livros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Bloco = { id: string; nome: string; livros: LivroSalvo[]; info?: string; estante?: EstanteInfo };

const MADEIRAS = [
  ["Nogueira", "#AC805C", "#80563C", "#573723"],
  ["Carvalho", "#E6C9A5", "#C6A17A", "#98734E"],
  ["Bordô", "#A65560", "#711427", "#410C17"],
  ["Oliva", "#A0A77B", "#68704B", "#454B32"],
  ["Creme", "#FFF2DC", "#DCCDB6", "#AC9A80"],
  ["Azul", "#B6D3EB", "#7195B1", "#4D708D"],
  ["Rosa", "#E5B3BE", "#C77D7C", "#96545C"],
  ["Ébano", "#64605C", "#3B3633", "#211D1B"],
] as const;
type Preferencias = { madeira: number; individuais: Record<string, { madeira?: number }> };
const PADRAO: Preferencias = { madeira: 0, individuais: {} };
const CHAVE = "bookside-estantes-indice-v1";
function Madeira({ indice }: { indice: number }) {
  const [, topo, frente, sombra] = MADEIRAS[indice] ?? MADEIRAS[0];
  return <div aria-hidden className="relative">
    <div className="h-[6px]" style={{ background: topo, clipPath: "polygon(4% 0,96% 0,100% 100%,0 100%)" }} />
    <div className="h-[11px] rounded-b-[2px]" style={{ background: `repeating-linear-gradient(2deg, transparent 0 3px, ${sombra}55 4px, transparent 5px), linear-gradient(${frente},${sombra})`, borderTop: `1px solid ${topo}`, boxShadow: "0 5px 7px -4px #38251b66" }} />
  </div>;
}

/** uma estante no índice: mini prateleira de madeira com as primeiras capas, nome e quantidade (celular e computador) */
function BlocoDaEstante({ b, menu, madeira }: { b: Bloco; menu?: ReactNode; madeira: number }) {
  const capas = b.livros.slice(0, 4);
  return (
    <li className="group min-w-0 rounded-lg p-2.5 sm:p-4">
      <div className="mb-2 flex h-[60px] items-start justify-between gap-1 overflow-hidden sm:h-[52px]">
        <Link href={`/estantes/${b.id}`} className="min-w-0 flex-1">
          <span className="block truncate text-[19px] leading-tight font-medium tracking-[-.025em] text-ameixa decoration-1 underline-offset-4 group-hover:underline sm:text-[20px]">
            {b.nome}
          </span>
          <span className="line-clamp-3 text-[11px] leading-tight text-cinza sm:line-clamp-2 sm:text-[13px]">
            {plural(b.livros.length, "livro", "livros")}
            {b.info ? ` · ${b.info}` : ""}
          </span>
        </Link>
        <div className="-mt-1 shrink-0">{menu}</div>
      </div>
      <Link href={`/estantes/${b.id}`} className="block outline-offset-4" aria-label={`${b.nome}, ${plural(b.livros.length, "livro", "livros")}`}>
        <div className="flex h-[84px] items-end gap-1 overflow-hidden px-1 sm:h-[112px] sm:gap-2">
          {capas.length ? (
            capas.map((l, i) => (
              <span
                key={l.id}
                className={`flex-none transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none ${i >= 2 ? "hidden min-[400px]:block" : ""}`}
                style={{ transitionDelay: `${i * 30}ms` }}
              >
                <span className="sm:hidden">
                  <CapaDoLivro livro={l} altura={72} />
                </span>
                <span className="hidden sm:block">
                  <CapaDoLivro livro={l} altura={100} />
                </span>
              </span>
            ))
          ) : (
            <span className="mb-3 text-[13px] text-cinza">ainda sem livros</span>
          )}
        </div>
        <Madeira indice={madeira} />
      </Link>
    </li>
  );
}

/** /estantes: em que pé está cada leitura. as listas por tema têm a própria aba, em /listas */
export default function EstantesPage() {
  const hidratado = useHidratado();
  const router = useRouter();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const idsFavoritos = usePerfil((s) => s.favoritos);
  const [prefs, setPrefs] = useState<Preferencias>(PADRAO);
  const [editor, setEditor] = useState<string | null>(null);
  useEffect(() => {
    try {
      const salvo = JSON.parse(localStorage.getItem(CHAVE) ?? "null");
      if (salvo && Number.isInteger(salvo.madeira) && salvo.individuais && typeof salvo.individuais === "object") setPrefs(salvo);
    } catch { /* preferências indisponíveis */ }
  }, []);
  const salvar = (p: Preferencias) => {
    setPrefs(p);
    try { localStorage.setItem(CHAVE, JSON.stringify(p)); } catch { /* mantém a escolha nesta sessão */ }
  };
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("aba") === "listas") router.replace("/listas?ver=suas");
  }, [router]);

  if (!hidratado) return <AppShell aba="estantes" className="casca-estantes"><Carregamento painel texto="abrindo sua biblioteca…"/></AppShell>;

  const estantes = todasAsEstantes(proprias ?? []);
  const fixa = (id: string) => estantes.find((e) => e.id === id)!;
  const favoritos = livros.filter(l => !!l.amei || (idsFavoritos ?? []).includes(l.id));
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
    { id: "favoritos", nome: "favoritos", livros: favoritos, info: "livros que você favoritou" },
    {
      id: "lidos",
      nome: "lidos",
      livros: lidos,
      info: `${lidos.filter((l) => l.lidoEm?.startsWith(String(ano))).length} em ${ano}${largados ? ` · ${plural(largados, "abandonado", "abandonados")}` : ""}`,
      estante: fixa("lidos"),
    },
    { id: "quero-ler", nome: "quero ler", livros: livrosDaEstante(fixa("quero-ler"), livros), estante: fixa("quero-ler") },
    ...ESTANTES_DO_ACERVO.map((e) => ({ id: e.id, nome: e.nome, livros: livrosDaEstante(e, livros), estante: e, info: e.acervo === "emprestados" ? "com outras pessoas" : "na sua casa" })).filter((b) => b.id === "meus-livros" || b.livros.length),
  ];

  const menuDe = (b: Bloco) => {
    const acoes: AcaoDoMenu[] =
      b.id === "favoritos"
        ? [{ tipo: "link", nome: "escolher destaques do perfil", href: "/perfil/favoritos" }]
        : [{ tipo: "link", nome: "adicionar livro", href: b.id === "todos" || b.estante?.acervo ? "/buscar" : `/buscar?estante=${b.id}` }];
    acoes.push({ tipo: "botao", nome: "personalizar", onClick: () => setEditor(b.id) });
    return <MenuDeAcoes semTexto rotulo={`gerenciar ${b.nome}`} acoes={acoes} />;
  };

  return (
    <AppShell aba="estantes" className="casca-estantes">
      <SuaEstante>
      <AvisoRemovido />
      <div className="largura-app mx-auto w-full max-w-[1240px] px-5 pt-4 pb-16 text-ameixa sm:px-8 lg:px-14 lg:pt-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Titulo nivel="tela">estantes</Titulo>
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => setEditor("geral")} aria-label="personalizar" title="personalizar" className="inline-flex size-11 items-center justify-center text-bordo">
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>
            </button>
            
            <Link href="/estantes/importar" aria-label="importar livros" title="importar livros" className="inline-flex size-11 items-center justify-center text-bordo">
              <svg aria-hidden width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/></svg>
            </Link>
          </div>
        </header>

        {editor !== null && (
          <section aria-label="Personalizar prateleiras" className="mt-4 rounded-lg border border-linha bg-papel p-4">
            <div className="flex items-center justify-between gap-2"><h2 className="font-display text-lg">{editor === "geral" ? "minhas prateleiras" : blocos.find(b => b.id === editor)?.nome}</h2><button type="button" onClick={() => setEditor(null)} className="min-h-11 px-2 text-sm text-bordo">concluir</button></div>
            <p className="mb-2 text-xs text-cinza">acabamento da madeira</p>
            <div className="grid grid-cols-4 gap-2">
              {MADEIRAS.map(([nome, topo, frente, sombra], i) => (
                <button type="button" key={nome} aria-pressed={(editor === "geral" ? prefs.madeira : prefs.individuais[editor]?.madeira ?? prefs.madeira) === i} onClick={() => salvar(editor === "geral" ? { ...prefs, madeira: i } : { ...prefs, individuais: { ...prefs.individuais, [editor]: { ...prefs.individuais[editor], madeira: i } } })} className="rounded-md border border-linha p-1.5 text-xs aria-pressed:ring-2 aria-pressed:ring-bordo">
                  <span className="mb-1 block h-8 rounded-sm" style={{ background: `repeating-linear-gradient(3deg,${frente} 0 5px,${sombra} 6px,${topo} 7px,${frente} 9px)` }} />{nome}
                </button>
              ))}
            </div>
            <button type="button" className="mt-3 min-h-11 text-sm text-bordo underline" onClick={() => { if (editor === "geral") salvar(PADRAO); else { const individuais = { ...prefs.individuais }; delete individuais[editor]; salvar({ ...prefs, individuais }); } }}>restaurar padrão</button>
          </section>
        )}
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
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5">
              {blocos.map((b) => (
                <BlocoDaEstante key={b.id} b={b} menu={menuDe(b)} madeira={prefs.individuais[b.id]?.madeira ?? prefs.madeira} />
              ))}
            </ul>
          )}
      </div>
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


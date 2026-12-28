"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { SuaEstante } from "@/components/estantes/SuaEstante";
import { AvisoRemovido } from "@/components/AvisoRemovido";
import { useHidratado } from "@/components/PerfilHidratacao";
import { BlocoDaEstante, MADEIRAS } from "@/components/estantes/BlocoDaEstante";
import { CapaDoLivro, MenuDeAcoes, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { livrosDaEstante, todasAsEstantes, ESTANTES_DO_ACERVO, type EstanteInfo } from "@/lib/estantes";
import { livrosDuplicados, unirFichas } from "@/lib/duplicatas-livros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Vazio } from "@/components/ui/Vazio";

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

type Bloco = { id: string; nome: string; livros: LivroSalvo[]; info?: string; estante?: EstanteInfo };

type Preferencias = { madeira: number; individuais: Record<string, { madeira?: number }> };
const PADRAO: Preferencias = { madeira: 0, individuais: {} };
const CHAVE = "bookside-estantes-indice-v1";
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

  if (!hidratado) return <AppShell aba="estantes" className="casca-estantes"><Carregamento painel texto="abrindo sua biblioteca…" forma="estante"/></AppShell>;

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
    ...ESTANTES_DO_ACERVO.map((e) => ({ id: e.id, nome: e.nome, livros: livrosDaEstante(e, livros), estante: e, info: e.acervo === "ocultos" ? "só você vê" : e.acervo === "emprestados" ? "com outras pessoas" : "na sua casa" })).filter((b) => b.id === "meus-livros" || b.livros.length),
  ];

  const menuDe = (b: Bloco) => {
    const acoes: AcaoDoMenu[] =
      b.id === "favoritos"
        ? [{ tipo: "link", nome: "escolher destaques do perfil", href: "/perfil/favoritos" }]
        : b.id === "ocultos" ? [] : [{ tipo: "link", nome: "adicionar livro", href: b.id === "todos" || b.estante?.acervo ? "/buscar" : `/buscar?estante=${b.id}` }];
    acoes.push({ tipo: "botao", nome: "personalizar", onClick: () => setEditor(b.id) });
    return <MenuDeAcoes semTexto rotulo={`gerenciar ${b.nome}`} acoes={acoes} />;
  };

  return (
    <AppShell aba="estantes" className="casca-estantes">
      <SuaEstante>
      <AvisoRemovido />
      <div className="largura-app mx-auto w-full max-w-[1240px] px-5 pt-4 pb-16 text-ameixa sm:px-8 lg:px-16 lg:pt-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Titulo nivel="tela">estantes</Titulo>
          <div className="-my-2 flex items-center gap-1">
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
                <button type="button" key={nome} aria-pressed={(editor === "geral" ? prefs.madeira : prefs.individuais[editor]?.madeira ?? prefs.madeira) === i} onClick={() => salvar(editor === "geral" ? { ...prefs, madeira: i } : { ...prefs, individuais: { ...prefs.individuais, [editor]: { ...prefs.individuais[editor], madeira: i } } })} className="rounded-md border border-linha p-2 text-xs aria-pressed:ring-2 aria-pressed:ring-bordo">
                  <span className="mb-1 block h-8 rounded-sm" style={{ background: `repeating-linear-gradient(3deg,${frente} 0 5px,${sombra} 6px,${topo} 7px,${frente} 9px)` }} />{nome}
                </button>
              ))}
            </div>
            <button type="button" className="mt-3 min-h-11 text-sm text-bordo underline" onClick={() => { if (editor === "geral") salvar(PADRAO); else { const individuais = { ...prefs.individuais }; delete individuais[editor]; salvar({ ...prefs, individuais }); } }}>restaurar padrão</button>
          </section>
        )}
        <RevisarDuplicatas livros={livros} />
          {livros.length === 0 ? (
            <Vazio gato="poltrona" largura={220} className="!py-10" titulo={<>sua estante começa <em className="font-accent">aqui</em></>} texto="adicione o livro que você está lendo, ou traga de uma vez os que já tem em casa.">
              <Link href="/buscar" className="inline-flex h-11 min-w-[220px] items-center justify-center rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme">buscar um livro</Link>
              <Link href="/estantes/importar?foto=1" className="inline-flex min-h-11 items-center px-3 text-[15px] font-semibold text-bordo">ou fotografe a sua estante</Link>
            </Vazio>
          ) : (
            <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-5">
              {blocos.map((b) => (
                <BlocoDaEstante key={b.id} b={b} href={`/estantes/${b.id}`} renderCapa={(l, altura) => <CapaDoLivro livro={l} altura={altura} />} menu={menuDe(b)} madeira={prefs.individuais[b.id]?.madeira ?? prefs.madeira} />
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


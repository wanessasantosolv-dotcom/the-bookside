"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { BibliotecaExperimental } from "@/components/estantes/BibliotecaExperimental";
import { SuaEstante } from "@/components/estantes/SuaEstante";
import { AvisoRemovido } from "@/components/AvisoRemovido";
import { useHidratado } from "@/components/PerfilHidratacao";
import { CapaDoLivro, MenuDeAcoes, PrateleiraMadeira, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { livrosDaEstante, todasAsEstantes, type EstanteInfo } from "@/lib/estantes";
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

/** /estantes: em que pé está cada leitura. as listas por tema têm a própria aba, em /listas */
export default function EstantesPage() {
  const [nova,setNova] = useState(true);
  const hidratado = useHidratado();
  const router = useRouter();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const idsFavoritos = usePerfil((s) => s.favoritos);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("aba") === "listas") router.replace("/listas");
  }, [router]);

  if (!hidratado) return <AppShell aba="estantes"><Carregamento painel texto="abrindo sua biblioteca…"/></AppShell>;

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

  const menuDe = (b: Bloco) => {
    const acoes: AcaoDoMenu[] =
      b.id === "favoritos"
        ? [{ tipo: "link", nome: "escolher favoritos", href: "/perfil/favoritos" }]
        : [{ tipo: "link", nome: "adicionar livro", href: b.id === "todos" ? "/buscar" : `/buscar?estante=${b.id}` }];
    return <MenuDeAcoes semTexto rotulo={`gerenciar ${b.nome}`} acoes={acoes} />;
  };

  return (
    <AppShell aba="estantes">
      <SuaEstante>
      <AvisoRemovido />
      <div className="mx-auto w-full max-w-[1240px] px-5 pt-4 pb-16 text-ameixa sm:px-8 lg:px-14 lg:pt-10">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Titulo nivel="tela">estantes</Titulo>
          <div className="flex flex-wrap items-center gap-x-4">
            <Link href="/caderno" className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-semibold text-bordo">
              <svg aria-hidden viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><rect x="5" y="3" width="15" height="18" rx="2" /><path d="M9 3v18M3 7h4M3 12h4M3 17h4" /></svg>
              caderninho
            </Link>
            <Link href="/estantes/importar" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-bordo">
              importar livros
            </Link>
          </div>
        </header>

        <div className="mt-3 flex justify-end"><button type="button" onClick={()=>setNova(v=>!v)} className="text-xs text-bordo underline underline-offset-4">{nova?"ver estante clássica":"experimentar nova biblioteca"}</button></div>
        <RevisarDuplicatas livros={livros} />
          {livros.length === 0 ? (
            <div className="py-14 text-center">
              <Titulo>sua biblioteca ainda está em branco</Titulo>
              <p className="mt-2 text-[14px] text-tinta-suave">adicione o primeiro livro que você está lendo ou quer ler.</p>
              <Link href="/buscar" className="mt-5 inline-flex h-11 items-center rounded-full bg-bordo px-6 text-[14px] font-semibold text-creme">
                buscar um livro
              </Link>
            </div>
          ) : nova ? <BibliotecaExperimental colecoes={[...blocos, {id:"cinco",nome:"cinco estrelas",livros:livros.filter(l=>(l.nota??0)>=5)}, ...estantes.filter(e=>e.propria).map(e=>({id:e.id,nome:e.nome,livros:livrosDaEstante(e,livros)}))]} /> : (
            <ul className="mt-5 grid gap-y-8 sm:mt-6 sm:grid-cols-2 sm:gap-x-10 xl:grid-cols-3">
              {blocos.map((b) => (
                <BlocoDaEstante key={b.id} b={b} menu={menuDe(b)} />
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

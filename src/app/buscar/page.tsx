"use client";

import { confirmar } from "@/components/ui/Confirmacao";
import { Titulo } from "@/components/ui/Titulo";
import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { isbnCanonico } from "@/lib/catalogo-identificadores";
import { livroNaEstante } from "@/lib/identidade-livro";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { ConvidarAmigos } from "@/components/busca/ConvidarAmigos";
import { LeitorDeCodigo } from "@/components/busca/LeitorDeCodigo";
import { PessoasDaBusca } from "@/components/busca/Pessoas";
import { AtalhosDaBusca, lembrarBusca } from "@/components/busca/Atalhos";
import { ComConta } from "@/components/social/Estados";
import { useHidratado } from "@/components/PerfilHidratacao";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import { todasAsEstantes } from "@/lib/estantes";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const FILTROS = ["tudo", "livros", "pessoas"] as const;
type Filtro = (typeof FILTROS)[number];

function Busca() {
  const params = useSearchParams();
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const [busca, setBusca] = useState(() => params.get("q") ?? "");
  // vindo de uma estante, a busca é só de livros
  const naEstante = !!params.get("estante");
  const [filtro, setFiltro] = useState<Filtro>(() => FILTROS.find((f) => f === params.get("ver")) ?? "tudo");
  const ver: Filtro = naEstante ? "livros" : filtro;

  const estante =
    todasAsEstantes(proprias ?? []).find(
      (e) => e.id === params.get("estante"),
    ) ?? todasAsEstantes([])[2];
  const { estado, resultados } = useBuscaLivros(busca);
  // guarda nas recentes a busca em que a pessoa parou um pouco
  useEffect(() => {
    if (estado !== "pronto" || !resultados.length) return;
    const t = setTimeout(() => lembrarBusca(busca), 1500);
    return () => clearTimeout(t);
  }, [estado, resultados.length, busca]);

  const [concluir, setConcluir] = useState<LivroBusca | null>(null);

  function estaNaEstante(obra: LivroBusca) {
    const l = livroNaEstante(livros, obra);
    if (!l) return false;
    if (!params.get("estante")) return true;
    return estante.status
      ? (l.status ?? "lendo") === estante.status
      : !!l.estantes?.includes(estante.id);
  }

  function adicionar(l: LivroBusca, termino?: Termino) {
    if (estante.status === "lido" && !termino) return setConcluir(l);
    const base = {
      id: l.id,
      titulo: l.titulo,
      autor: l.autor,
      capa: l.capa,
      genero: l.genero, isbn: l.isbn, asin: l.asin, idioma: l.idioma, editora: l.editora,
    };
    const atual = livroNaEstante(livros, l);
    if (estante.status) {
      const agora = new Date().toISOString();
      editarLivro(base, {
        status: estante.status,
        paginas: atual?.paginas ?? l.paginas,
        ...(estante.status === "lendo"
          ? { iniciadoEm: atual?.iniciadoEm ?? agora }
          : {}),
        ...(termino ? dadosDoTermino(termino) : {}),
      });
    } else {
      editarLivro(base, {
        status: atual?.status ?? "quero",
        paginas: atual?.paginas ?? l.paginas,
        estantes: [...new Set([...(atual?.estantes ?? []), estante.id])],
      });
    }
  }

  return (
    <div data-sem-mais className="largura-app flex flex-1 flex-col px-6 pb-8 lg:max-w-[760px] lg:px-14 lg:pt-8">
      <header className="flex items-center pt-2">
        <Voltar
          padrao={naEstante ? `/estantes/${estante.id}` : "/inicio"}
          rotulo={naEstante ? estante.nome : "início"}
          className="-ml-2 flex min-h-11 items-center px-2 text-[13px] font-semibold text-bordo"
        />
      </header>
      <Titulo nivel="tela" className="mt-3 animate-subir">
        {naEstante ? "buscar livro" : "o que você procura?"}
      </Titulo>
      {naEstante ? (
        <p className="mt-1.5 text-[13px] text-cinza">
          adicionando em <b className="text-bordo">{estante.nome}</b>
        </p>
      ) : null}

      <label className="relative mt-5 block">
        <span className="sr-only">{naEstante ? "buscar um livro" : "buscar livro, autor ou pessoa"}</span>
        <svg
          aria-hidden
          className="absolute top-1/2 left-4 -translate-y-1/2"
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#715F65"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          type="search"
          autoFocus
          placeholder={ver === "pessoas" ? "nome ou @usuário" : ver === "livros" ? "título, autor ou isbn" : "livro, autor ou pessoa"}
          autoComplete="off"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          className="h-[52px] w-full rounded-pill border border-linha bg-creme-quente pr-12 pl-[44px] text-[15px] shadow-[0_8px_20px_-14px_#3b071655] outline-none placeholder:text-cinza focus:border-bordo focus:ring-1 focus:ring-bordo [&::-webkit-search-cancel-button]:hidden"
        />
        {busca ? (
          <button type="button" aria-label="limpar a busca" onClick={() => setBusca("")} className="absolute top-1/2 right-2.5 grid size-8 -translate-y-1/2 place-items-center rounded-full bg-rosa-fundo text-[13px] text-bordo">✕</button>
        ) : null}
      </label>

      {ver !== "pessoas" && !busca ? <LeitorDeCodigo aoLer={setBusca} /> : null}

      {naEstante ? null : (
        <div role="group" aria-label="o que buscar" className="mt-3 flex gap-2">
          {FILTROS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
              className={`flex h-10 items-center rounded-pill border px-4 text-[13.5px] font-bold transition-colors ${filtro === f ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-cinza"}`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      {ver !== "pessoas" && (estado !== "sugestoes" || naEstante || ver === "livros") ? (
        <>
      {estado === "sugestoes" ? (
        <p className="mt-6 text-[13px] text-tinta-suave">
          Digite o título, a autoria ou o ISBN do livro.{" "}
          <Link href="/descobrir" className="font-semibold text-bordo hover:underline">
            Procurando ideias? Descobrir →
          </Link>
        </p>
      ) : naEstante ? null : (
        <span className="mt-3 block" />
      )}
      <EstadoBusca
        estado={estado}
        vazio={!resultados.length}
        termo={busca}
        volta="/buscar"
      />
      <ul className="mt-2 space-y-2.5">
        {(estado === "carregando" || estado === "sugestoes" ? [] : ver === "tudo" ? resultados.slice(0, 5) : resultados).map((l, i) => {
          const ok = hidratado && estaNaEstante(l);
          const destaque = i === 0 && !naEstante;
          const salvo = livroNaEstante(livros, l);
          const href = `/livro/${salvo?.id ?? l.id}`;
          // Um registro antigo pode não ter ISBN. A leitora decide se o resultado é outra edição.
          const outraEdicao = hidratado && salvo && salvo.id !== l.id && (l.isbn || l.asin) &&
            !(isbnCanonico(l.isbn) && isbnCanonico(l.isbn) === isbnCanonico(salvo.isbn)) &&
            !(l.asin && l.asin.toUpperCase() === salvo.asin?.toUpperCase()) &&
            !livros.some(x => x.id === l.id || (isbnCanonico(l.isbn) && isbnCanonico(l.isbn) === isbnCanonico(x.isbn)));
          const guardarOutra = outraEdicao ? <button type="button" onClick={async () => {
            if (!(await confirmar("guardar esta edição separadamente em quero ler? o histórico do outro exemplar será mantido.", { sim: "guardar" }))) return;
            editarLivro(dadosBibliograficos(l), { status: "quero", edicaoSeparada: true, paginas: l.paginas, ano: l.ano });
          }} className="min-h-11 px-3 text-left text-[13px] font-semibold text-bordo">guardar outra edição em quero ler</button> : null;
          const idioma = l.idioma && l.idioma !== "pt" ? ({ en: "em inglês", es: "em espanhol", fr: "em francês", it: "em italiano", de: "em alemão" } as Record<string, string>)[l.idioma] ?? `em ${l.idioma}` : null;
          const etiquetas = [ok ? "✓ na sua estante" : null, idioma, l.ano ? String(l.ano) : null, l.paginas ? `${l.paginas} págs` : null, l.isbn ? `ISBN ${l.isbn}` : null].filter((x): x is string => !!x);
          const seta = <svg aria-hidden viewBox="0 0 24 24" className="size-5 flex-none text-bordo/70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>;
          if (destaque)
            return (
              <li key={l.id}>
                <Link href={href} className="relative flex items-center gap-4 rounded-[26px] bg-[linear-gradient(150deg,#F6E3B2,#FBF0D3)] p-4 text-[#711427] shadow-[0_16px_30px_-22px_#3b071688] transition-transform active:scale-[.99]">
                  <CapaAuto livro={l} cor={l.cor} className="w-[88px] flex-none -rotate-2 [&>span:last-child]:hidden" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[10px] font-extrabold tracking-[.14em] uppercase opacity-70">✦ melhor resultado</span>
                    <span className="font-revista mt-1.5 block text-[21px] leading-[1.08]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{tituloLimpo(l.titulo)}</span>
                    {l.autor ? <span className="mt-1 block truncate text-[12.5px] text-[#6b4a50]">{l.autor}</span> : null}
                    {etiquetas.length ? (
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        {etiquetas.map((t) => <span key={t} className="rounded-full bg-white/60 px-2 py-0.5 text-[11px] font-bold">{t}</span>)}
                      </span>
                    ) : null}
                  </span>
                  <svg aria-hidden viewBox="0 0 24 24" className="size-5 flex-none text-[#711427]/70" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
                </Link>
                {guardarOutra}
              </li>
            );
          return (
            <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-[22px] border border-linha/70 bg-creme-quente p-3 shadow-[0_10px_22px_-18px_#3b071666]">
              <Link href={href} className="flex min-w-0 flex-1 items-center gap-3.5">
                <CapaAuto livro={l} cor={l.cor} className="w-[54px] flex-none [&>span:last-child]:hidden" />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 block text-[15px] leading-[1.2] font-extrabold text-ameixa">{tituloLimpo(l.titulo)}</span>
                  {l.autor ? <span className="mt-0.5 block truncate text-[12.5px] text-cinza">{l.autor}</span> : null}
                  {etiquetas.length ? (
                    <span className="mt-2 flex flex-wrap gap-1.5">
                      {etiquetas.map((t) => (
                        <span key={t} className={`rounded-full px-2 py-0.5 text-[10.5px] font-extrabold tracking-[.04em] uppercase ${t.startsWith("✓") ? "bg-rosa-fundo text-bordo" : "border border-linha text-cinza"}`}>{t}</span>
                      ))}
                    </span>
                  ) : null}
                </span>
                {naEstante ? null : seta}
              </Link>
              {naEstante ? (
                <button type="button" disabled={ok} onClick={() => adicionar(l)}
                  className={`flex h-11 flex-none items-center rounded-pill border px-3 text-[11px] font-semibold whitespace-nowrap ${ok ? "border-linha bg-linha/70 text-cinza" : "border-bordo text-bordo hover:bg-rosa-fundo"}`}>
                  {ok ? "adicionado" : `+ ${estante.nome}`}
                </button>
              ) : null}
              {guardarOutra && <div className="basis-full border-t border-linha">{guardarOutra}</div>}
            </li>
          );
        })}
      </ul>
      {ver === "tudo" && estado === "pronto" && resultados.length > 5 ? (
        <button type="button" onClick={() => setFiltro("livros")} className="min-h-11 self-start text-[13px] font-semibold text-bordo">ver todos os livros</button>
      ) : null}
      {estado === "pronto" && resultados.length ? (
        <LinkCadastrar termo={busca} volta="/buscar" />
      ) : null}
      {estado === "sugestoes" ? (
        <LinkCadastrar termo="" volta="/buscar" />
      ) : null}
        </>
      ) : null}
      {ver !== "livros" ? (
        <ComConta>
          {ver === "tudo" && !busca.trim() ? <AtalhosDaBusca buscar={setBusca} /> : null}
          <PessoasDaBusca termo={busca} resumo={ver === "tudo" && busca.trim().length >= 2} aoVerTodas={() => setFiltro("pessoas")} />
          {busca.trim() ? null : <ConvidarAmigos />}
        </ComConta>
      ) : null}
      {concluir ? (
        <PerguntaTermino
          titulo={concluir.titulo} autor={concluir.autor} capa={concluir.capa}
          anterior={livroNaEstante(livros, concluir)}
          onCancelar={() => setConcluir(null)}
          onConfirmar={(termino) => { adicionar(concluir, termino); setConcluir(null); }}
        />
      ) : null}
      <p className={`mt-6 text-center text-[11px] text-cinza ${ver === "pessoas" ? "hidden" : ""}`}>
        busca e capas: Google Books e Open Library
      </p>
    </div>
  );
}

export default function BuscarPage() {
  return (
    <AppShell aba="inicio">
      <Suspense>
        <Busca />
      </Suspense>
    </AppShell>
  );
}

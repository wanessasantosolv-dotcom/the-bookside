"use client";

import { Filtros } from "@/components/ui/Alternar";
import { confirmar } from "@/components/ui/Confirmacao";
import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { isbnCanonico } from "@/lib/catalogo-identificadores";
import { livroNaEstante } from "@/lib/identidade-livro";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ConvidarAmigos } from "@/components/busca/ConvidarAmigos";
import { AtalhosDeLivro, CampoDeBusca, FaixaDeCapas, LinhaDeLivro } from "@/components/busca/Pecas";
import { EmAlta } from "@/components/busca/EmAlta";
import { PessoasDaBusca } from "@/components/busca/Pessoas";
import { AtalhosDaBusca, CaminhosDaBusca, lembrarBusca } from "@/components/busca/Atalhos";
import { ComConta } from "@/components/social/Estados";
import { useHidratado } from "@/components/PerfilHidratacao";
import { EstadoBusca, LinkCadastrar } from "@/components/EstadoBusca";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import { todasAsEstantes } from "@/lib/estantes";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { Topo } from "@/components/ui/Topo";

const FILTROS = ["tudo", "livros", "pessoas"] as const;
type Filtro = (typeof FILTROS)[number];

/** o mínimo para guardar; o que vem da busca traz o resto */
type Achado = Pick<LivroBusca, "id" | "titulo" | "autor"> & Partial<LivroBusca>;

/** o convite muda com a estante: em lidos, o que está em andamento; em lendo, o que espera na fila */
function conviteDaEstante(status: LivroSalvo["status"], livros: LivroSalvo[]) {
  const de = (...s: NonNullable<LivroSalvo["status"]>[]) => s.flatMap((x) => livros.filter((l) => l.titulo && !l.oculto && (l.status ?? "lendo") === x).sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? ""))).slice(0, 15);
  if (status === "lido") return { titulo: "já terminou algum destes?", livros: de("lendo", "quero") };
  if (status === "lendo") return { titulo: "vai começar algum destes?", livros: de("quero", "pausado") };
  if (status === "pausado" || status === "abandonado") return { titulo: "parou algum destes?", livros: de("lendo") };
  if (status === "quero") return { titulo: "", livros: [] };
  return { titulo: "da sua estante", livros: de("lendo", "lido", "quero") };
}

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

  // dá para trocar de estante sem sair da busca
  const [estanteId, setEstanteId] = useState(() => params.get("estante"));
  const opcoes = todasAsEstantes(proprias ?? []).filter((e) => e.status || e.propria);
  const estante = opcoes.find((e) => e.id === estanteId) ?? todasAsEstantes([])[2];
  // com nada digitado, o que já está no app e faz sentido para esta estante
  const [aoAbrir, setAoAbrir] = useState(livros);
  useEffect(() => { if (hidratado) setAoAbrir(usePerfil.getState().livros); }, [hidratado, estanteId]);
  const convite = useMemo(() => conviteDaEstante(estante.status, aoAbrir), [estante.status, aoAbrir]);
  const { estado, resultados } = useBuscaLivros(busca);
  // guarda nas recentes a busca em que a pessoa parou um pouco
  useEffect(() => {
    if (estado !== "pronto" || !resultados.length) return;
    const t = setTimeout(() => lembrarBusca(busca), 1500);
    return () => clearTimeout(t);
  }, [estado, resultados.length, busca]);

  const [concluir, setConcluir] = useState<Achado | null>(null);

  function estaNaEstante(obra: Achado) {
    const l = livroNaEstante(livros, obra);
    if (!l) return false;
    if (!params.get("estante")) return true;
    return estante.status
      ? (l.status ?? "lendo") === estante.status
      : !!l.estantes?.includes(estante.id);
  }

  function adicionar(l: Achado, termino?: Termino) {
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
    <div data-sem-mais className="largura-app flex flex-1 flex-col px-6 pb-8 lg:max-w-[760px] lg:px-16 lg:pt-8">
      <Topo padrao={naEstante ? `/estantes/${estante.id}` : "/inicio"} rotulo={naEstante ? estante.nome : "início"} className="animate-subir" direita={naEstante ? (
        <label className="relative flex min-h-10 flex-none items-center gap-1 rounded-full bg-papel pr-2.5 pl-4 text-[13px] font-semibold text-texto-post focus-within:outline-2 focus-within:outline-current/40 [[data-modo=escuro]_&]:bg-white/10">
          <span aria-hidden className="max-w-[104px] truncate">{estante.nome}</span>
          <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7 10 5 5 5-5" /></svg>
          <select aria-label="guardar em" value={estante.id} onChange={(e) => setEstanteId(e.target.value)} className="absolute inset-0 w-full cursor-pointer appearance-none !text-[16px] opacity-0">{opcoes.map((e) => <option key={e.id} value={e.id}>{e.nome}</option>)}</select>
        </label>
      ) : undefined}>{naEstante ? "buscar livro" : "o que você procura?"}</Topo>

      <CampoDeBusca className="mt-4" autoFocus valor={busca} aoMudar={setBusca} rotulo={naEstante ? "buscar um livro" : "buscar livro, autoria ou pessoa"} placeholder={ver === "pessoas" ? "nome ou @usuário" : ver === "livros" ? "título, autoria ou isbn" : "livro, autoria ou pessoa"} />

      {naEstante ? null : (
        <Filtros rotulo="o que buscar" className="mt-3" valor={filtro} aoMudar={setFiltro} opcoes={FILTROS.map((f) => ({ id: f, nome: f }))} />
      )}
      {ver !== "pessoas" && !busca ? <AtalhosDeLivro className="mt-3" volta="/buscar" aoLer={setBusca} /> : null}

      {ver !== "pessoas" && !busca && hidratado ? (
        <>
          {naEstante ? null : <AtalhosDaBusca buscar={setBusca} />}
          {naEstante ? <FaixaDeCapas titulo={convite.titulo} livros={convite.livros} aoEscolher={(l) => adicionar(l)} marcado={estaNaEstante} /> : null}
          <ComConta carregando={<></>}><EmAlta fora={livros} aoEscolher={naEstante ? (l) => adicionar(l) : undefined} marcado={estaNaEstante} /></ComConta>
        </>
      ) : null}

      {ver !== "pessoas" && estado !== "sugestoes" ? (
        <>
      <div className="mt-4"><EstadoBusca estado={estado} vazio={!resultados.length} termo={busca} volta="/buscar" /></div>
      <ul>
        {(estado === "carregando" ? [] : ver === "tudo" ? resultados.slice(0, 5) : resultados).map((l) => {
          const ok = hidratado && estaNaEstante(l);
          const salvo = livroNaEstante(livros, l);
          // Um registro antigo pode não ter ISBN. A leitora decide se o resultado é outra edição.
          const outraEdicao = hidratado && salvo && salvo.id !== l.id && (l.isbn || l.asin) &&
            !(isbnCanonico(l.isbn) && isbnCanonico(l.isbn) === isbnCanonico(salvo.isbn)) &&
            !(l.asin && l.asin.toUpperCase() === salvo.asin?.toUpperCase()) &&
            !livros.some(x => x.id === l.id || (isbnCanonico(l.isbn) && isbnCanonico(l.isbn) === isbnCanonico(x.isbn)));
          const idioma = l.idioma && l.idioma !== "pt" ? ({ en: "em inglês", es: "em espanhol", fr: "em francês", it: "em italiano", de: "em alemão" } as Record<string, string>)[l.idioma] ?? `em ${l.idioma}` : null;
          return (
            <LinhaDeLivro key={l.id} livro={l} href={`/livro/${salvo?.id ?? l.id}`}
              detalhe={[l.ano ? String(l.ano) : null, l.paginas ? `${l.paginas} páginas` : null, idioma].filter(Boolean).join(" · ") || undefined}
              destaque={ok ? (naEstante ? `em ${estante.nome}` : "na sua estante") : undefined}
              acao={naEstante ? "mais" : "seta"} marcado={ok} aoEscolher={naEstante ? () => adicionar(l) : undefined}>
              {outraEdicao ? <button type="button" onClick={async () => {
                if (!(await confirmar("guardar esta edição separadamente em quero ler? o histórico do outro exemplar será mantido.", { sim: "guardar" }))) return;
                editarLivro(dadosBibliograficos(l), { status: "quero", edicaoSeparada: true, paginas: l.paginas, ano: l.ano });
              }} className="ml-[74px] min-h-11 text-left text-[13px] font-semibold text-texto-post underline underline-offset-4">guardar outra edição em quero ler</button> : null}
            </LinhaDeLivro>
          );
        })}
      </ul>
      {ver === "tudo" && estado === "pronto" && resultados.length > 5 ? (
        <button type="button" onClick={() => setFiltro("livros")} className="min-h-11 self-start text-[13px] font-semibold text-bordo">ver todos os livros</button>
      ) : null}
      {estado === "pronto" && resultados.length ? (
        <LinkCadastrar termo={busca} volta="/buscar" />
      ) : null}
        </>
      ) : null}
      {ver !== "livros" ? (
        <ComConta>
          {ver === "tudo" && !busca.trim() ? <CaminhosDaBusca /> : null}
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
      {ver !== "pessoas" && estado === "pronto" && resultados.length ? <p className="mt-2 text-center text-[11px] text-cinza">busca e capas: Google Books e Open Library</p> : null}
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

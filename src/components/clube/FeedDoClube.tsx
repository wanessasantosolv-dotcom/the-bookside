"use client";

import { CapaAuto } from "@/components/CapaAuto";
import Link from "next/link";
import { useState } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { Carregando, ErroOuFalta, Vazio } from "@/components/social/Estados";
import { Avatar, CartaoAtividade } from "@/components/social/Pessoas";
import { encontrosDe, livrosDoClube, progressoDe, type LivroDoClube, type Progresso } from "@/lib/clubes";
import { lerMarca } from "@/lib/conversa";
import { Roleta } from "@/components/clube/Proximas";
import {
  atividadesDoClube,
  nomeDe,
  useMeuId,
  pessoasPorId,
  quandoFoi,
  useConsulta,
  type Atividade,
  type PessoaResumo,
} from "@/lib/social";

type Item =
  | { tipo: "atividade"; quando: string; a: Atividade }
  | {
      tipo: "evento";
      quando: string;
      id: string;
      quem: string | null;
      texto: string;
      livro?: { id: string; titulo: string; autor: string; capa?: string };
      detalhe?: string;
      href?: string;
    };

/** O feed do clube (atividades, leituras e encontros) — mostrado no início do clube. */
export function FeedDoClube({ limite }: { limite?: number } = {}) {
  const { clube, membros } = useClube();
  const [todas, setTodas] = useState(false);
  const consulta = useConsulta(async () => {
    const [atividades, livros, encontros] = await Promise.all([
      atividadesDoClube(clube.id),
      livrosDoClube(clube.id),
      encontrosDe(clube.id),
    ]);
    const pessoas = await pessoasPorId(atividades.map((a) => a.autor));
    const lendo = livros.find((l) => l.estado === "lendo") ?? null;
    const progresso: Progresso[] = lendo ? await progressoDe(lendo.id).catch(() => []) : [];
    return { atividades, livros, encontros, pessoas, lendo, progresso };
  }, [clube.id]);
  const eu = useMeuId();

  if (consulta.carregando && !consulta.dados)
    return <Carregando texto="carregando a atividade do clube…" />;
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  const { atividades, livros, encontros, pessoas, lendo, progresso } = consulta.dados!;
  // a página em que eu estou na leitura atual (o que passa disso é spoiler)
  const meu = progresso.find((p) => p.usuario_id === eu);
  const minhaPagina = meu?.status === "terminei" ? Infinity : meu?.unidade === "pagina" ? (meu.numero ?? 0) : 0;
  const pessoa = (id: string | null): PessoaResumo | null =>
    id
      ? (membros.find((m) => m.usuario_id === id)?.pessoa ??
        pessoas.get(id) ??
        null)
      : null;

  const itens: Item[] = [
    ...atividades.map((a) => ({
      tipo: "atividade" as const,
      quando: a.criado_em,
      a,
    })),
    ...livros
      .filter((l) => l.iniciado_em)
      .map((l) => ({
        tipo: "evento" as const,
        quando: l.iniciado_em!,
        id: `l-${l.id}`,
        quem: l.sugerido_por,
        texto: l.rodada ? `leitura nº ${l.rodada} começou` : "a leitura começou",
        livro: l.livro,
        detalhe: l.prazo
          ? `até ${new Date(`${l.prazo}T12:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}`
          : undefined,
        href: `/clubes/${clube.id}/leitura`,
      })),
    ...encontros.map((e) => ({
      tipo: "evento" as const,
      quando: e.criado_em,
      id: `e-${e.id}`,
      quem: e.criado_por,
      texto: `agendou o encontro "${e.titulo}"`,
      detalhe: `${new Date(e.quando).toLocaleString("pt-BR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}${e.local ? ` · ${e.local}` : ""}`,
      href: `/clubes/${clube.id}/agenda`,
    })),
  ].sort((a, b) => b.quando.localeCompare(a.quando));
  const visiveis = limite && !todas ? itens.slice(0, limite) : itens;

  return (
    <div>
      <div className="space-y-3">
        {itens.length ? (
          visiveis.map((i) =>
            i.tipo === "atividade" ? (
              (() => {
                const { marca, texto } = lerMarca(i.a.texto);
                if (i.a.tipo === "clube" && marca?.tipo === "pagina")
                  return <Mensagem key={i.a.id} pessoa={pessoa(i.a.autor)} texto={texto} pagina={marca.pagina} quando={i.a.criado_em} spoiler={!!lendo && i.a.livro.id === lendo.livro.id && i.a.autor !== eu && marca.pagina > minhaPagina} />;
                if (i.a.tipo === "clube" && marca?.tipo === "sorteio")
                  return <ReplaySorteio key={i.a.id} id={i.a.id} pessoa={pessoa(i.a.autor)} livros={livros} ids={marca.ids} escolhido={marca.escolhido} quando={i.a.criado_em} />;
                return <CartaoAtividade key={i.a.id} a={i.a} pessoa={pessoa(i.a.autor)} />;
              })()
            ) : (
              <Link
                key={i.id}
                href={i.href ?? "#"}
                className="flex gap-3.5 rounded-xl border border-dashed border-bege p-4 lg:rounded-[4px]"
              >
                <Avatar pessoa={pessoa(i.quem)} tamanho={30} />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs">
                    <b className="font-semibold">{nomeDe(pessoa(i.quem))}</b>{" "}
                    <span className="text-cinza">{i.texto}</span>
                  </span>
                  {i.livro ? (
                    <span className="mt-1.5 block font-display text-[17px] font-semibold italic lg:font-revista lg:font-normal">
                      {i.livro.titulo}
                    </span>
                  ) : null}
                  {i.detalhe ? (
                    <span className="mt-1 block text-xs text-cinza">
                      {i.detalhe}
                    </span>
                  ) : null}
                  <span className="mt-1.5 block text-[10px] font-semibold tracking-[.12em] text-cinza uppercase">
                    {quandoFoi(i.quando)}
                  </span>
                </span>
                {i.livro ? (
                  <CapaAuto
                    livro={i.livro}
                    className="w-11 self-start [&>span:last-child]:hidden"
                  />
                ) : null}
              </Link>
            ),
          )
        ) : (
          <Vazio
            titulo="nenhuma atividade recente"
            texto="fichas de leitura publicadas, leituras iniciadas e encontros agendados aparecem aqui."
            acao={{
              href: `/clubes/${clube.id}/leitura`,
              rotulo: "ver leitura",
            }}
          />
        )}
      </div>
      {visiveis.length < itens.length ? (
        <button
          type="button"
          onClick={() => setTodas(true)}
          className="mt-4 flex min-h-10 items-center text-[13px] font-semibold text-bordo hover:underline"
        >
          ver as outras {itens.length - visiveis.length} atividades
        </button>
      ) : itens.length ? (
        <p className="py-8 text-center font-accent text-[13px] italic text-cinza">
          isso é tudo por enquanto.
        </p>
      ) : null}
    </div>
  );
}

/** mensagem da conversa, marcada com a página; o que passa da minha página fica escondido */
function Mensagem({ pessoa, texto, pagina, quando, spoiler }: { pessoa: PessoaResumo | null; texto: string; pagina: number; quando: string; spoiler: boolean }) {
  const [ver, setVer] = useState(false);
  return (
    <article className="rounded-[16px] bg-creme-quente p-4 shadow-[0_0_0_1px_var(--color-linha)]">
      <header className="flex items-center gap-2.5">
        <Avatar pessoa={pessoa} tamanho={30} />
        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-ameixa">{nomeDe(pessoa)}</span>
        <span className="rounded-full bg-papel px-2.5 py-1 text-[11px] text-tinta-suave tabular-nums">pág. {pagina}</span>
      </header>
      {spoiler && !ver ? (
        <button type="button" onClick={() => setVer(true)} className="mt-2.5 w-full rounded-[12px] bg-papel px-3 py-3 text-left text-[13px] text-tinta-suave hover:text-ameixa">
          Spoiler da página {pagina}. Você ainda não chegou lá. Toque para ver mesmo assim.
        </button>
      ) : (
        <p className="mt-2.5 text-[14px] leading-[1.5] whitespace-pre-line text-ameixa">{texto}</p>
      )}
      <p className="mt-2 text-[11px] text-cinza">{quandoFoi(quando)}</p>
    </article>
  );
}

/** o sorteio que escolheu a leitura, com a roleta para rever (gira sozinha na primeira vez) */
function ReplaySorteio({ id, pessoa, livros, ids, escolhido, quando }: { id: string; pessoa: PessoaResumo | null; livros: LivroDoClube[]; ids: string[]; escolhido: string; quando: string }) {
  const naRoleta = ids.map((x) => livros.find((l) => l.id === x)).filter((l): l is LivroDoClube => !!l);
  const vencedor = naRoleta.find((l) => l.id === escolhido);
  const chave = `bookside-sorteio-visto-${id}`;
  const [aberto, setAberto] = useState(false);
  const [primeira] = useState(() => {
    try {
      return typeof window !== "undefined" && !localStorage.getItem(chave);
    } catch {
      return false;
    }
  });
  if (!vencedor) return null;
  const abrir = () => {
    setAberto(true);
    try {
      localStorage.setItem(chave, "1");
    } catch {}
  };
  return (
    <article className="rounded-[16px] bg-descoberta-suave p-4 text-ameixa">
      <header className="flex items-center gap-2.5">
        <Avatar pessoa={pessoa} tamanho={30} />
        <p className="min-w-0 flex-1 text-[13px]">
          <b className="font-semibold">{nomeDe(pessoa)}</b> girou a roleta
        </p>
        <span className="text-[11px] text-cinza">{quandoFoi(quando)}</span>
      </header>
      {aberto ? (
        <div className="mt-3">
          <Roleta livros={naRoleta} resultado={escolhido} autoGirar rotulo="Ver de novo" />
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-3">
          <span className="w-[44px] flex-none">
            <CapaAuto livro={vencedor.livro} className="w-full [&>span:last-child]:hidden" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12px] text-descoberta-tinta">A roleta escolheu, entre {naRoleta.length} livros</span>
            <span className="block font-revista text-[18px] leading-tight">{vencedor.livro.titulo}</span>
          </span>
          <button type="button" onClick={abrir} className={`min-h-10 flex-none rounded-full px-4 text-[13px] font-semibold ${primeira ? "bg-bordo text-creme" : "border border-bege text-ameixa"}`}>
            Ver o sorteio
          </button>
        </div>
      )}
    </article>
  );
}

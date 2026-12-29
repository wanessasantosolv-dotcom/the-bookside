"use client";

import { visiveis } from "@/lib/ocultos";
import { PerfilPrivado, ehSoEu } from "@/components/privacidade/PerfilPrivado";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { PerfilEditorial, type AbaDoPerfil } from "@/components/perfil/PerfilEditorial";
import { EstantesDela } from "@/components/perfil/DaAmiga";
import { PublicacoesDoPerfil } from "@/components/perfil/PublicacoesDoPerfil";
import { AbaConquistas } from "@/components/conquistas/Conquistas";
import { JornadaEmFaixas } from "@/components/numeros/jornada/JornadaEmFaixas";
import { ResenhasDela } from "@/components/perfil/ResenhasDela";
import {
  Carregando,
  ComConta,
  ErroOuFalta,
  Vazio,
} from "@/components/social/Estados";
import { BotaoSeguir, CartaoAtividade } from "@/components/social/Pessoas";
import { MenuDoPerfil } from "@/components/social/MenuDoPerfil";
import { lembrarLivros } from "@/lib/catalogo";
import { corDoLivro } from "@/lib/cores";
import { estiloDoPerfil } from "@/lib/tema";
import { estanteDoPerfil } from "@/lib/temas";
import { calcularMatch, rotuloDoMatch, type Match } from "@/lib/match";
import { linkDaAutoria } from "@/lib/autores";
import { AnelMatch } from "@/components/social/AnelMatch";
import { porDataDeLeitura } from "@/lib/estantes";
import { useModoEscuro } from "@/components/Aparencia";
import {
  perfilInicial,
  usePerfil,
  type LivroSalvo,
  type Perfil,
} from "@/lib/perfil-store";
import {
  atividadesDe,
  contagemSeguidores,
  idsQueSigo,
  perfilPorUsuario,
  useConsulta,
  useMeuId,
} from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";

/** "vocês duas": o match com essa leitora, no perfil dela */
function SecaoMatch({
  match,
  nome,
  id,
}: {
  match: Match;
  nome: string;
  id?: string;
}) {
  const m = match;
  const lista = (titulo: string, livros: LivroSalvo[]) =>
    livros.length ? (
      <div className="mt-4">
        <p className="text-[11px] font-semibold tracking-[.14em] text-[var(--suave)] uppercase">
          {titulo}
        </p>
        <ul className="mt-2 flex gap-2 overflow-x-auto [scrollbar-width:none]">
          {livros.slice(0, 6).map((l) => (
            <li key={l.id} className="w-[52px] flex-none">
              <Link href={`/livro/${l.id}`}>
                <CapaLivro
                  titulo={tituloLimpo(l.titulo)}
                  capa={l.capa}
                  cor={corDoLivro(l.id)}
                  className="w-full [&>span:last-child]:hidden"
                />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ) : null;
  return (
    <section
      id={id}
      className="mt-8 scroll-mt-6 rounded-[16px] border border-[var(--linha)] p-4"
    >
      <div className="flex items-center gap-4">
        <AnelMatch pontos={m.pontos} tamanho={70} />
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-[.14em] text-[var(--suave)] uppercase">
            match de leitura
          </p>
          <h2 className="font-display text-[22px] leading-tight font-semibold italic text-[var(--acc)]">
            {rotuloDoMatch(m.pontos)}
          </h2>
          <p className="mt-1 text-[12px] text-[var(--suave)]">{m.resumo}</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-[repeat(3,minmax(0,1fr))] border-y border-[var(--linha)] text-center">
        {[
          { n: m.emComum.length, r: "em comum" },
          { n: m.concordam, r: "notas iguais" },
          { n: m.autorias.length, r: "autorias" },
        ].map((x, i) => (
          <div
            key={x.r}
            className={`py-3 ${i ? "border-l border-[var(--linha)]" : ""}`}
          >
            <dt className="sr-only">{x.r}</dt>
            <dd>
              <b className="block font-display text-xl leading-none font-semibold text-[var(--acc)]">
                {x.n}
              </b>
              <span className="mt-1 block text-[11px] [overflow-wrap:anywhere] font-semibold tracking-[.1em] text-[var(--suave)] uppercase">
                {x.r}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      {lista("as duas amaram", m.amaram)}
      {lista(`${nome} pode te indicar`, m.paraVoce)}
      {lista("você pode indicar pra ela", m.paraEla)}
      {m.autorias.length || m.generos.length ? (
        <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
          {m.autorias.slice(0, 4).map((a) => (
            <Link
              key={a}
              href={linkDaAutoria(a)}
              className="rounded-pill bg-rosa-fundo px-3 py-1 font-semibold text-bordo"
            >
              {a}
            </Link>
          ))}
          {m.generos.slice(0, 4).map((g) => (
            <span
              key={g}
              className="rounded-pill border border-[var(--linha)] px-3 py-1 font-semibold"
            >
              {g}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

const ABAS_DELA: AbaDoPerfil[] = ["geral", "estantes", "publicacoes", "jornada", "conquistas", "resenhas"];
const abaDaUrl = (): AbaDoPerfil => {
  const q = new URLSearchParams(window.location.search);
  const a = q.get("aba") as AbaDoPerfil | null;
  if (a && ABAS_DELA.includes(a)) return a;
  if (q.has("ano") || q.has("ver")) {
    // Links antigos sem aba explícita continuam na jornada ao trocar de ano.
    const url = new URL(window.location.href);
    url.searchParams.set("aba", "jornada");
    window.history.replaceState(null, "", url);
    return "jornada";
  }
  return "geral";
};

function PerfilDela({ usuario, onPapel }: { usuario: string; onPapel: (papel?: string) => void }) {
  const router = useRouter();
  const [aba, setAba] = useState<AbaDoPerfil>("geral");
  useEffect(() => {
    setAba(abaDaUrl());
    const voltar = () => setAba(abaDaUrl());
    window.addEventListener("popstate", voltar);
    return () => window.removeEventListener("popstate", voltar);
  }, []);
  function mudarAba(a: AbaDoPerfil) {
    setAba(a);
    window.history.pushState(null, "", a === "geral" ? `/u/${usuario}` : `/u/${usuario}?aba=${a}`);
  }
  const eu = useMeuId();
  const meuUsuario = usePerfil((s) => s.usuario);
  const modoEscuro = useModoEscuro();

  const consulta = useConsulta(async () => {
    const pessoa = await perfilPorUsuario(usuario);
    if (!pessoa) return null;
    const [numeros, sigo, atividades] = await Promise.all([
      contagemSeguidores(pessoa.id),
      idsQueSigo(),
      atividadesDe(pessoa.id, 10),
    ]);
    lembrarLivros([...(pessoa.dados.livros ?? []), ...(pessoa.dados.estantesProprias ?? []).flatMap((e) => e.livros ?? [])]);
    return { pessoa, numeros, seguindo: sigo.has(pessoa.id), atividades };
  }, [usuario]);

  // A casca fica fora do conteúdo temático. Sincroniza só o papel do
  // perfil visitado, antes da pintura, sem mudar as cores do menu global.
  const papel = consulta.dados && !consulta.erro && consulta.dados.pessoa.usuario === usuario
    ? (estiloDoPerfil(consulta.dados.pessoa.dados.tema ?? perfilInicial.tema, modoEscuro) as Record<string, string>)["--papel"]
    : undefined;
  useLayoutEffect(() => {
    onPapel(papel);
  }, [papel, onPapel]);

  useEffect(() => {
    if (consulta.dados?.pessoa.id && consulta.dados.pessoa.id === eu)
      router.replace("/perfil");
  }, [consulta.dados, eu, router]);

  if (consulta.carregando && !consulta.dados)
    return <Carregando texto="abrindo o perfil…" linhas={2} />;
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados)
    return (
      <div className="px-6 pt-10 lg:px-0">
        <Vazio
          titulo={`não achamos @${usuario}`}
          texto={
            usuario === meuUsuario
              ? undefined
              : "confira se o @usuário está certinho."
          }
          acao={{ href: "/pessoas", rotulo: "buscar pessoas" }}
        />
      </div>
    );

  const { pessoa, numeros, seguindo, atividades } = consulta.dados;
  if (ehSoEu(pessoa.dados)) return <PerfilPrivado usuario={pessoa.usuario ?? usuario} />;
  const p = {
    ...perfilInicial,
    ...pessoa.dados,
    caderno: consulta.carregando || pessoa.usuario !== usuario ? {} : pessoa.dados.caderno ?? {},
    nome: pessoa.nome ?? "",
    usuario: pessoa.usuario ?? "",
    // a foto é uma coluna à parte, não vem dentro de `dados`
    foto: pessoa.foto ?? (pessoa.dados as { foto?: string | null } | null)?.foto ?? null,
  } as Perfil;
  const aMostra = visiveis(p.livros);
  const lidos = aMostra
    .filter((l) => l.status === "lido")
    .sort(porDataDeLeitura);
  const lendo = aMostra.filter((l) => !l.status || l.status === "lendo");
  const quero = aMostra.filter((l) => l.status === "quero");
  const favoritos = (p.favoritos ?? [])
    .map((id) => p.livros.find((l) => l.id === id))
    .filter((l) => l !== undefined)
    .slice(0, 4);
  const base = `/u/${pessoa.usuario}`;
  const meusLivros = new Set(
    usePerfil
      .getState()
      .livros.filter((l) => l.status === "lido")
      .map((l) => l.id),
  );
  const emComum = lidos.filter((l) => meusLivros.has(l.id)).length;
  const meuPerfil = usePerfil.getState();
  const match = calcularMatch(
    meuPerfil.livros,
    meuPerfil.gostos ?? [],
    p.livros,
    p.gostos ?? [],
  );

  const estilo = estiloDoPerfil(p.tema, modoEscuro);

  const seguidores = (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      <Link href={`${base}/seguidores`} className="hover:underline">
        <b className="font-semibold">{numeros.seguidores}</b>{" "}
        {numeros.seguidores === 1 ? "seguidor" : "seguidores"}
      </Link>
      <Link
        href={`${base}/seguidores?aba=seguindo`}
        className="hover:underline"
      >
        <b className="font-semibold">{numeros.seguindo}</b> seguindo
      </Link>
    </span>
  );

  const nomeCurto = (p.nome || p.usuario).split(" ")[0].toLowerCase();

  return (
    <div style={{ ...estilo, ...estanteDoPerfil(p.estiloEstante, p.tema, modoEscuro).estilo }} data-previa-estante={estanteDoPerfil(p.estiloEstante, p.tema, modoEscuro).atributo} className="acc-tema">
      <PerfilEditorial
        p={p}
        proprio={false}
        dono={pessoa.id}
        numeros={numeros}
        acoesDela={<BotaoSeguir key={pessoa.id} id={pessoa.id} seguindo={seguindo} compactoPerfil={{ fundo: "var(--papel)", acento: "var(--acc)" }} onMudar={consulta.recarregar} />}
        menuDela={<MenuDoPerfil id={pessoa.id} nome={nomeCurto} />}
        match={match}
        aba={aba}
        onAba={mudarAba}
        conteudoAba={{
          // a jornada já traz as próprias margens
          jornada: <div className="-mx-5 lg:-mx-10"><JornadaEmFaixas naAba de={{ livros: p.livros, meta: p.meta || null }} /></div>,
          conquistas: <AbaConquistas livros={p.livros} meta={p.meta} proprio={false} nome={nomeCurto} />,
          publicacoes: <PublicacoesDoPerfil dono={pessoa.id} proprio={false} fixada={p.publicacaoFixada} />,
          resenhas: <ResenhasDela dono={pessoa.id} livros={aMostra} fixada={p.resenhaFixada} />,
          estantes: <EstantesDela p={p} base={base} nome={nomeCurto} />,
        }}
      />
    </div>
  );
}

export default function PerfilDeOutraPage() {
  const { usuario } = useParams<{ usuario: string }>();
  const nomeUsuario = usuario;
  const [fundo, setFundo] = useState<{ usuario: string; papel?: string } | null>(null);
  const onPapel = useCallback((papel?: string) => setFundo({ usuario: nomeUsuario, papel }), [nomeUsuario]);
  return (
    <AppShell faixaDoRelogio aba="inicio"
      className="[&_main]:!bg-[var(--papel,var(--color-creme))]"
      style={{ "--papel": fundo?.usuario === nomeUsuario ? fundo.papel : undefined } as CSSProperties}>
      <ComConta>
        <PerfilDela usuario={nomeUsuario} onPapel={onPapel} />
      </ComConta>
    </AppShell>
  );
}

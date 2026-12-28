"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { dataCurta, encerrada, type Coread } from "@/components/coread/calculos";
import { LeiturasPublicas } from "@/components/coread/LeiturasPublicas";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { Titulo } from "@/components/ui/Titulo";
import { Vazio } from "@/components/ui/Vazio";
import { meusClubes, progressoDoClube, type ResumoClube } from "@/lib/clubes";
import { calcularProgresso, diasRestantes, meusDesafios, prazoDoDesafio, progressoTotal, type Desafio } from "@/lib/desafios";
import { minhasLeiturasJuntas, recadosRecentes, vistoEm } from "@/lib/lerjunto";
import { useModoEscuro } from "@/lib/modo-escuro";
import { usePerfil } from "@/lib/perfil-store";
import { pessoasPorId, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";
import { Comecar } from "./Comecar";
import { Clube, Convite, Dupla } from "./Cartoes";
import { ConvitesDeClube } from "./ConvitesDeClube";
import { CartaoDesafio } from "@/components/desafios/CartaoDesafio";
import { esperaDoClube, porAtividade, vivoDaLeitura, vivoDoClube, type Vivo } from "./ordem";

/* juntos: o que se lê com mais gente. O que está vivo vem primeiro, em destaque; o resto, logo abaixo. */

const FILTROS = ["tudo", "leituras", "clubes", "desafios"] as const;
type Filtro = (typeof FILTROS)[number];
const CHAVE_FILTRO = "bookside-juntos-filtro";

/** [fundo, tinta] no claro e no escuro; cada item guarda a sua cor mesmo quando a ordem muda */
const CORES = [
  ["#FBDB91", "#3B0716", "#3A2F16", "#FBDB91"],
  ["#ECAABB", "#3B0716", "#41202B", "#F3C3CF"],
  ["#99BFE4", "#1B2A47", "#1E2A40", "#B9D5F0"],
  ["#D5DD76", "#2F3318", "#2E3218", "#DDE48C"],
  ["#F0C3A4", "#3B0716", "#40291B", "#F3CFB6"],
] as const;
function coresPor(ids: string[], escuro: boolean) {
  return new Map([...ids].sort().map((id, i) => {
    const c = CORES[i % CORES.length];
    return [id, { background: c[escuro ? 2 : 0], color: c[escuro ? 3 : 1] }] as const;
  }));
}





type NoDesafio = { d: Desafio; valor: number; feito: boolean; participo: boolean; dias: number; chama: boolean };

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="mt-8"><Titulo id={id} className="mb-3">{titulo}</Titulo>{children}</section>;
}
/** o convite do que a pessoa ainda não tem: some sozinho quando ela começa um */
function Banner({ qual }: { qual: "leitura" | "publica" | "clube" | "desafio" }) {
  return (
    <li className="min-w-0 [&>div]:h-full">
      {qual === "leitura" ? <Convite cor="manteiga" qual="leitura" chamada="leia" destaque="junto" texto="escolha um livro, convide amigos ou abra a leitura para a comunidade" href="/co-read/novo" botao="nova leitura" />
        : qual === "publica" ? <Convite cor="azul" qual="publica" chamada="abra uma leitura" destaque="pública" texto="escolha um livro e convide outros leitores da comunidade para ler com você" href="/co-read/novo?publica=1" botao="abrir leitura" />
        : qual === "clube" ? <Convite cor="rosa" qual="clube" chamada="comece um" destaque="clube" texto="junte a sua turma para ler o mesmo livro" href="/clubes/novo" botao="criar um clube" />
        : <Convite cor="bordo" qual="desafio" chamada="participe de" destaque="desafios" texto="escolha um modelo e chame seus amigos" href="/desafios/novo" botao="criar desafio" segundo={{ href: "/desafios", nome: "ver desafios" }} />}
    </li>
  );
}
const botao = "inline-flex min-h-12 min-w-[220px] items-center justify-center rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme";
const discreto = "inline-flex min-h-11 items-center px-3 text-[15px] font-semibold text-bordo";

function Conteudo({ filtro, comecar }: { filtro: Filtro; comecar: () => void }) {
  const eu = useMeuId();
  const escuro = useModoEscuro();
  const livros = usePerfil((s) => s.livros);
  const leituras = useConsulta(async () => {
    const abertas = ((await minhasLeiturasJuntas()) as Coread[]).filter((l) => !encerrada(l));
    return { abertas, recados: await recadosRecentes(abertas.map((l) => l.id)).catch(() => []) };
  }, [eu]);
  const clubes = useConsulta(async () => {
    const todos = await meusClubes();
    const lendo = todos.filter((c) => c.lendo);
    const [marcas, pessoas] = await Promise.all([
      progressoDoClube(lendo.map((c) => c.lendo!.id)).catch(() => null),
      lendo.length ? pessoasPorId([...new Set(lendo.flatMap((c) => c.membros))]).catch(() => new Map<string, PessoaResumo>()) : new Map<string, PessoaResumo>(),
    ]);
    return { todos, marcas, pessoas };
  }, [eu]);
  const desafios = useConsulta(meusDesafios, [eu]);

  // só ordena com as três listas em mãos, para nada pular de lugar enquanto carrega
  const esperando = !eu || [leituras, clubes, desafios].some((c) => !c.dados && !c.erro);
  if (esperando) return <div aria-busy aria-label="carregando" className="mt-4 h-[400px] w-[calc(100%-48px)] max-w-[320px] animate-pulse rounded-3xl bg-papel" />;

  const vivos = [
    ...(leituras.dados?.abertas ?? []).map((l) => {
      const recados = (leituras.dados?.recados ?? []).filter((r) => r.leitura_id === l.id);
      const visto = vistoEm(l.id);
      return vivoDaLeitura(l, eu, recados, recados.filter((r) => r.autor !== eu && (!visto || r.criado_em > visto)).length, dataCurta);
    }),
    ...(clubes.dados?.todos ?? []).map((c) => vivoDoClube(c, eu, clubes.dados!.marcas, clubes.dados!.pessoas, dataCurta)),
  ].filter((v): v is Vivo => !!v).sort(porAtividade);

  const blocos = (clubes.dados?.todos ?? []).map((c) => {
    const vivo = vivos.find((v) => v.tipo === "clube" && v.id === c.id);
    const espera = esperaDoClube(c, eu);
    return { c, lendo: !!vivo, texto: vivo ? vivo.aviso || "lendo agora" : espera.texto, chama: vivo?.chama ?? espera.chama, parado: vivo?.parado, quando: vivo?.quando ?? espera.quando };
  }).sort(porAtividade);
  const semLivro = blocos.filter((b) => !b.lendo);

  const meus: NoDesafio[] = (desafios.dados?.desafios ?? [])
    .filter((d) => ["ativo", "agendado"].includes(prazoDoDesafio(d)))
    .map((d) => {
      const participo = !!desafios.dados?.participo.has(d.id);
      const valor = participo ? progressoTotal(d, calcularProgresso(d, livros).progresso) : 0;
      const feito = participo && (valor >= d.meta || !!desafios.dados?.participantes.some((p) => p.desafio_id === d.id && p.usuario_id === eu && p.concluido_em));
      const dias = diasRestantes(d.fim);
      return { d, valor, feito, participo, dias, chama: participo && !feito && prazoDoDesafio(d) === "ativo" && dias <= 7 };
    })
    // em andamento e acabando antes, primeiro; cumpridos no fim
    .sort((a, b) => Number(b.participo) - Number(a.participo) || Number(a.feito) - Number(b.feito) || a.d.fim.localeCompare(b.d.fim));
  const participando = meus.filter((x) => x.participo);
  const andando = participando.filter((x) => !x.feito);

  const cores = coresPor([...new Set([...vivos.map((v) => v.id), ...blocos.map((b) => b.c.id)])], escuro);
  const cor = (id: string) => cores.get(id)!;
  void cor;
  const marcas = clubes.dados?.marcas ?? null, pessoas = clubes.dados?.pessoas ?? new Map<string, PessoaResumo>();
  const novos = (id: string) => {
    const visto = vistoEm(id);
    return (leituras.dados?.recados ?? []).filter((m) => m.leitura_id === id && m.autor !== eu && (!visto || m.criado_em > visto)).length;
  };
  const cartaoDoClube = (c: ResumoClube) => <Clube key={c.id} c={c} eu={eu} marcas={marcas} pessoas={pessoas} />;
  const cartaoDoVivo = (v: Vivo) => {
    if (v.tipo === "clube") { const c = clubes.dados?.todos.find((x) => x.id === v.id); return c ? cartaoDoClube(c) : null; }
    const l = leituras.dados?.abertas.find((x) => x.id === v.id);
    return l && eu ? <Dupla key={l.id} l={l} eu={eu} recados={novos(l.id)} /> : null;
  };
  const cartaoDoDesafio = (x: NoDesafio) => <li key={x.d.id}><CartaoDesafio d={x.d} pessoas={desafios.dados?.participantes.filter((p) => p.desafio_id === x.d.id) ?? []} livros={livros} eu={eu ?? null} participo={x.participo} /></li>;
  const cartoes = "grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2 lg:grid-cols-3";
  const erros = (cs: { erro?: unknown; recarregar: () => void }[]) => cs.filter((c) => c.erro).map((c, i) => <ErroOuFalta key={i} erro={c.erro as never} onTentar={c.recarregar} />);
  const grade = (lista: typeof blocos) => <ul className={cartoes}>{lista.map((b) => cartaoDoClube(b.c))}</ul>;

  if (filtro === "leituras") {
    const minhas = vivos.filter((v) => v.tipo === "leitura");
    return <>
      {erros([leituras])}
      <ConvitesDoInicio className="mt-4" horizontal />
      {minhas.length ? <ul className={`mt-4 ${cartoes}`}>{minhas.map((v) => cartaoDoVivo(v))}</ul> : leituras.erro ? null : (
        <Vazio gato="lendo" titulo={<>com quem você vai <em className="font-accent">ler?</em></>} texto="escolha um livro e chame alguém para ler junto."><Link href="/co-read/novo" className={botao}>ler com amigos</Link></Vazio>
      )}
      <div className="mt-8"><LeiturasPublicas /></div>
    </>;
  }
  if (filtro === "clubes") return <>
    {erros([clubes])}
    {blocos.length ? <div className="mt-4">{grade(blocos)}</div> : clubes.erro ? null : (
      <Vazio gato="espiando" titulo={<>comece um <em className="font-accent">clube</em></>} texto="junte a sua turma para ler o mesmo livro."><Link href="/clubes/novo" className={botao}>criar um clube</Link><button type="button" onClick={comecar} className={discreto}>tenho um código</button></Vazio>
    )}
  </>;
  if (filtro === "desafios") {
    const convites = meus.filter((x) => !x.participo && x.d.clube_id);
    return <>
      {erros([desafios])}
      {participando.length ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{participando.map(cartaoDoDesafio)}</ul> : desafios.erro ? null : (
        <Vazio gato="passeio" titulo={<>nenhum desafio <em className="font-accent">aberto</em></>} texto="escolha uma meta e chame os amigos."><Link href="/desafios/novo" className={botao}>criar um desafio</Link></Vazio>
      )}
      {convites.length ? <Secao id="dos-clubes" titulo="dos seus clubes"><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{convites.map(cartaoDoDesafio)}</ul></Secao> : null}
      <Link href="/desafios" className="mt-2 inline-flex min-h-11 items-center text-[15px] font-semibold text-bordo">ver todos os desafios ›</Link>
    </>;
  }

  const nada = !vivos.length && !blocos.length && !participando.length;
  // lista que falhou ao carregar não é lista vazia: sem convite nesse caso
  const faltam = ([
    ["leitura", !leituras.erro && !vivos.some((v) => v.tipo === "leitura")],
    ["publica", !leituras.erro && !vivos.some((v) => v.tipo === "leitura")],
    ["clube", !clubes.erro && !blocos.length],
    ["desafio", !desafios.erro && !participando.length],
  ] as const).filter(([, falta]) => falta).map(([q]) => q);
  // o que tem alguém esperando por você sobe
  const secoes = [
    { chave: "clubes", peso: semLivro.some((b) => b.chama) ? 2 : 0, no: semLivro.length ? <Secao key="clubes" id="t-clubes" titulo={vivos.some((v) => v.tipo === "clube") ? "outros clubes" : "clubes"}>{grade(semLivro)}</Secao> : null },
    { chave: "desafios", peso: andando.some((x) => x.chama) ? 1 : 0, no: andando.length ? <Secao key="desafios" id="t-desafios" titulo="desafios"><ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{andando.slice(0, 3).map(cartaoDoDesafio)}</ul></Secao> : null },
  ].sort((a, b) => b.peso - a.peso);
  return <>
    {erros([leituras, clubes, desafios])}
    <ConvitesDoInicio className="mt-4" horizontal />
    {vivos.length ? (
      <ul aria-label="lendo agora" className={`mt-4 ${cartoes}`}>
        {vivos.map((v) => cartaoDoVivo(v))}
      </ul>
    ) : null}
    {secoes.map((s) => s.no)}
    {faltam.length ? (
      <ul aria-label="para começar" className={`grid items-stretch gap-3 ${faltam.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"} ${nada ? "mt-4" : "mt-8"}`}>
        {faltam.map((q) => <Banner key={q} qual={q} />)}
      </ul>
    ) : null}
    {nada ? <p className="mt-3 text-center"><button type="button" onClick={comecar} className={discreto}>tenho um código</button></p> : null}
  </>;
}

export function Juntos() {
  const [filtro, setFiltro] = useState<Filtro>("tudo");
  const [comecando, setComecando] = useState(false);
  // o filtro vale enquanto o app estiver aberto: sair de um clube devolve à mesma lista
  useEffect(() => {
    let pedido = location.hash === "#publicas" ? "leituras" : new URLSearchParams(location.search).get("ver");
    try { pedido ??= sessionStorage.getItem(CHAVE_FILTRO); } catch { /* sem sessionStorage: começa em tudo */ }
    if (FILTROS.includes(pedido as Filtro)) setFiltro(pedido as Filtro);
  }, []);
  function escolher(f: Filtro) {
    setFiltro(f);
    try { sessionStorage.setItem(CHAVE_FILTRO, f); } catch { /* só não lembra */ }
    window.history.replaceState(window.history.state, "", f === "tudo" ? "/juntos" : `/juntos?ver=${f}`);
  }
  return (
    <AppShell aba="juntos">
      <div data-topo-proprio data-sem-mais className="largura-app mx-auto w-full max-w-[760px] px-5 pt-[calc(16px+env(safe-area-inset-top))] pb-8 font-sans lg:max-w-[1120px] lg:px-10 lg:pt-8">
        <header className="flex min-h-12 items-center justify-between gap-3">
          <Titulo nivel="tela">juntos</Titulo>
          <button type="button" onClick={() => setComecando(true)} className="min-h-11 flex-none rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">+ começar</button>
        </header>
        <ComConta>
          <MenuSecoes rotulo="mostrar" ativa={filtro} itens={FILTROS.map((f) => ({ id: f, nome: f, onClick: () => escolher(f) }))} className="-mx-5 mt-2 lg:mx-0 lg:justify-start! lg:px-0!" />
          <ConvitesDeClube />
          <Conteudo filtro={filtro} comecar={() => setComecando(true)} />
        </ComConta>
      </div>
      {comecando ? <Comecar aoFechar={() => setComecando(false)} /> : null}
    </AppShell>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { dataCurta, encerrada, type Coread } from "@/components/coread/calculos";
import { LeiturasPublicas } from "@/components/coread/LeiturasPublicas";
import { ConvitesDoInicio } from "@/components/coread/LerJunto";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { ComConta, ErroOuFalta } from "@/components/social/Estados";
import { Avatar } from "@/components/social/Pessoas";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { Titulo } from "@/components/ui/Titulo";
import { GatoParado, Vazio } from "@/components/ui/Vazio";
import { meusClubes, progressoDoClube, type ResumoClube } from "@/lib/clubes";
import { calcularProgresso, diasRestantes, meusDesafios, prazoDoDesafio, progressoTotal, unidade, type Desafio } from "@/lib/desafios";
import { minhasLeiturasJuntas, recadosRecentes, vistoEm } from "@/lib/lerjunto";
import { useModoEscuro } from "@/lib/modo-escuro";
import { usePerfil } from "@/lib/perfil-store";
import { pessoasPorId, useConsulta, useMeuId, type PessoaResumo } from "@/lib/social";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Comecar } from "./Comecar";
import { esperaDoClube, porAtividade, vivoDaLeitura, vivoDoClube, type Leitor, type Vivo } from "./ordem";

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

/** a barra do livro, com cada pessoa no ponto em que está */
function Trilha({ leitores, tamanho, className = "" }: { leitores: Leitor[]; tamanho: number; className?: string }) {
  const eu = leitores.find((p) => p.souEu);
  const naBarra = leitores.filter((p) => p.pct !== null).slice(0, 6);
  const semBarra = leitores.filter((p) => p.pct === null);
  return (
    <div className={className}>
      <span className="sr-only">{leitores.map((p) => `${p.nome}: ${p.rotulo}`).join("; ")}</span>
      <div aria-hidden style={{ padding: `${tamanho / 2 - 3}px ${tamanho / 2}px` }}>
        <div className="relative h-1.5 rounded-full bg-current/20">
          <i className="absolute inset-y-0 left-0 rounded-full bg-current" style={{ width: `${eu?.pct ?? 0}%` }} />
          {/* você por cima de todo mundo */}
          {[...naBarra].reverse().map((p) => (
            <span key={p.id} className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full ${p.souEu ? "ring-2 ring-current" : ""}`} style={{ left: `${p.pct}%` }}><Avatar pessoa={p.pessoa} tamanho={tamanho} /></span>
          ))}
        </div>
      </div>
      {semBarra.length ? <p aria-hidden className="mt-1 truncate text-[13px] opacity-80">{semBarra.map((p) => `${p.nome} ${p.rotulo}`).join(" · ")}</p> : null}
    </div>
  );
}

function Destaque({ v, cor, sozinho }: { v: Vivo; cor: { background: string; color: string }; sozinho: boolean }) {
  return (
    <li className={`flex-none snap-center ${sozinho ? "w-full sm:w-[320px]" : "w-[calc(100%-48px)] max-w-[320px]"}`}>
      <Link href={v.href} className="flex h-[400px] flex-col rounded-3xl p-5 text-center" style={cor}>
        <span className="flex min-h-7 items-center justify-between gap-3 text-[13px] font-semibold">
          <span className="min-w-0 truncate">{v.quem}</span>
          {v.aviso ? <span className={`flex-none ${v.chama ? "rounded-full bg-[#711427] px-3 py-1 text-[#FBF3EA]" : ""}`}>{v.aviso}</span> : null}
        </span>
        <span className="mx-auto mt-4 block w-[140px]"><CapaAuto livro={v.livro} className="w-full rounded-[4px] shadow-[0_18px_28px_-14px_rgba(43,20,32,.6)]" /></span>
        <span className="mt-4 line-clamp-2 text-[20px] leading-[1.15] font-semibold tracking-[-.02em] text-balance">{tituloLimpo(v.livro.titulo)}</span>
        {v.leitores.length ? <Trilha leitores={v.leitores} tamanho={32} className="mt-auto" /> : null}
      </Link>
    </li>
  );
}

function LinhaDeLeitura({ v }: { v: Vivo }) {
  return (
    <li className="border-b border-linha last:border-0">
      <Link href={v.href} className="flex gap-4 py-4">
        <CapaAuto livro={v.livro} className="w-14 flex-none rounded-[4px]" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex justify-between gap-3 text-[13px] text-cinza"><span className="min-w-0 truncate">{v.quem}</span><span className={`flex-none ${v.chama ? "font-semibold text-bordo" : ""}`}>{v.aviso}</span></span>
          <span className="mt-1 line-clamp-2 text-[17px] leading-tight font-semibold tracking-[-.02em] text-ameixa">{tituloLimpo(v.livro.titulo)}</span>
          <Trilha leitores={v.leitores} tamanho={24} className="mt-auto pt-2 text-bordo" />
        </span>
      </Link>
    </li>
  );
}

function BlocoDoClube({ c, cor, texto, chama }: { c: ResumoClube; cor: { background: string; color: string }; texto: string; chama: boolean }) {
  const livro = c.lendo?.livro ?? c.sugeridos[0]?.livro;
  return (
    <li className="min-w-0">
      <Link href={`/clubes/${c.id}`} className="relative flex h-[184px] flex-col items-start overflow-hidden rounded-2xl p-4" style={cor}>
        <span className="line-clamp-2 text-[15px] leading-tight font-semibold">{c.nome}</span>
        <span className={`mt-1 text-[13px] ${chama ? "rounded-full bg-[#711427] px-3 py-1 font-semibold text-[#FBF3EA]" : "opacity-85"}`}>{texto}</span>
        {livro ? <span aria-hidden className="absolute right-4 -bottom-8 block w-20 rotate-6"><CapaAuto livro={livro} className="w-full rounded-[4px] shadow-[0_12px_20px_-12px_rgba(43,20,32,.6)]" /></span>
          : <span aria-hidden className="absolute right-4 bottom-3 text-[44px] leading-none opacity-30">★</span>}
      </Link>
    </li>
  );
}

type NoDesafio = { d: Desafio; valor: number; feito: boolean; participo: boolean; dias: number; chama: boolean };
function LinhaDeDesafio({ x }: { x: NoDesafio }) {
  const { d, valor, dias } = x;
  const num = (n: number) => n.toLocaleString("pt-BR");
  const unid = d.config?.filtro === "autor-novo" ? "autores novos" : unidade[d.tipo][d.meta === 1 ? 0 : 1];
  const prazo = prazoDoDesafio(d) === "agendado" ? `começa ${dataCurta(d.inicio)}` : x.feito ? "cumprido" : dias <= 0 ? "último dia" : dias === 1 ? "falta 1 dia" : `faltam ${dias} dias`;
  return (
    <li className="border-b border-linha last:border-0">
      <Link href={`/desafios/${d.id}`} className="flex items-center gap-4 py-4">
        <SeloIlustrado d={d} progresso={x.participo ? valor : undefined} className="w-14 flex-none" />
        <span className="min-w-0 flex-1">
          <span className="flex justify-between gap-3 text-[13px] text-cinza"><span className="min-w-0 truncate">{x.participo ? `${num(valor)} de ${num(d.meta)}` : num(d.meta)} {unid}</span><span className={`flex-none ${x.chama ? "font-semibold text-bordo" : ""}`}>{x.participo ? prazo : "participar"}</span></span>
          <span className="mt-1 line-clamp-2 text-[17px] leading-tight font-semibold tracking-[-.02em] text-ameixa">{d.titulo}</span>
          {x.participo ? <span aria-hidden className="mt-3 block h-1.5 rounded-full bg-bordo/15"><i className="block h-full rounded-full bg-bordo" style={{ width: `${Math.min(100, (valor / (d.meta || 1)) * 100)}%` }} /></span> : null}
        </span>
      </Link>
    </li>
  );
}

function Secao({ id, titulo, children }: { id: string; titulo: string; children: ReactNode }) {
  return <section aria-labelledby={id} className="mt-8"><Titulo id={id} className="mb-3">{titulo}</Titulo>{children}</section>;
}
/** o convite do que a pessoa ainda não tem: some sozinho quando ela começa um */
const CONVITES = {
  leitura: { href: "/co-read/novo", titulo: "leia com", destaque: "um amigo", texto: "o mesmo livro, cada um no seu ritmo", gato: "lendo", cor: 0 },
  clube: { href: "/clubes/novo", titulo: "comece um", destaque: "clube", texto: "junte a turma em volta de um livro", gato: "espiando", cor: 1 },
  desafio: { href: "/desafios/novo", titulo: "crie um", destaque: "desafio", texto: "uma meta para cumprir em grupo ou só", gato: "passeio", cor: 2 },
} as const;
function Banner({ qual, escuro }: { qual: keyof typeof CONVITES; escuro: boolean }) {
  const b = CONVITES[qual], c = CORES[b.cor];
  return (
    <li className="min-w-0">
      <Link href={b.href} className="flex min-h-[120px] items-center gap-3 overflow-hidden rounded-2xl py-4 pr-3 pl-5" style={{ background: c[escuro ? 2 : 0], color: c[escuro ? 3 : 1] }}>
        <span className="min-w-0 flex-1">
          <span className="block text-[20px] leading-tight font-semibold tracking-[-.02em]">{b.titulo} <em className="font-accent font-normal">{b.destaque}</em></span>
          <span className="mt-1 block text-[13px] leading-snug text-balance opacity-85">{b.texto}</span>
        </span>
        <span className="w-[104px] flex-none"><GatoParado gato={b.gato} largura={104} /></span>
      </Link>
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
  const erros = (cs: { erro?: unknown; recarregar: () => void }[]) => cs.filter((c) => c.erro).map((c, i) => <ErroOuFalta key={i} erro={c.erro as never} onTentar={c.recarregar} />);
  const grade = (lista: typeof blocos) => <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{lista.map((b) => <BlocoDoClube key={b.c.id} c={b.c} cor={cor(b.c.id)} texto={b.texto} chama={b.chama} />)}</ul>;

  if (filtro === "leituras") {
    const minhas = vivos.filter((v) => v.tipo === "leitura");
    return <>
      {erros([leituras])}
      <ConvitesDoInicio className="mt-4" horizontal />
      {minhas.length ? <ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-10">{minhas.map((v) => <LinhaDeLeitura key={v.id} v={v} />)}</ul> : leituras.erro ? null : (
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
      {participando.length ? <ul className="mt-2 lg:grid lg:grid-cols-2 lg:gap-x-10">{participando.map((x) => <LinhaDeDesafio key={x.d.id} x={x} />)}</ul> : desafios.erro ? null : (
        <Vazio gato="passeio" titulo={<>nenhum desafio <em className="font-accent">aberto</em></>} texto="escolha uma meta e chame os amigos."><Link href="/desafios/novo" className={botao}>criar um desafio</Link></Vazio>
      )}
      {convites.length ? <Secao id="dos-clubes" titulo="dos seus clubes"><ul className="lg:grid lg:grid-cols-2 lg:gap-x-10">{convites.map((x) => <LinhaDeDesafio key={x.d.id} x={x} />)}</ul></Secao> : null}
      <Link href="/desafios" className="mt-2 inline-flex min-h-11 items-center text-[15px] font-semibold text-bordo">ver todos os desafios ›</Link>
    </>;
  }

  const nada = !vivos.length && !blocos.length && !participando.length;
  // lista que falhou ao carregar não é lista vazia: sem convite nesse caso
  const faltam = ([
    ["leitura", !leituras.erro && !vivos.some((v) => v.tipo === "leitura")],
    ["clube", !clubes.erro && !blocos.length],
    ["desafio", !desafios.erro && !participando.length],
  ] as const).filter(([, falta]) => falta).map(([q]) => q);
  // o que tem alguém esperando por você sobe
  const secoes = [
    { chave: "clubes", peso: semLivro.some((b) => b.chama) ? 2 : 0, no: semLivro.length ? <Secao key="clubes" id="t-clubes" titulo={vivos.some((v) => v.tipo === "clube") ? "outros clubes" : "clubes"}>{grade(semLivro)}</Secao> : null },
    { chave: "desafios", peso: andando.some((x) => x.chama) ? 1 : 0, no: andando.length ? <Secao key="desafios" id="t-desafios" titulo="desafios"><ul className="lg:grid lg:grid-cols-2 lg:gap-x-10">{andando.slice(0, 3).map((x) => <LinhaDeDesafio key={x.d.id} x={x} />)}</ul></Secao> : null },
  ].sort((a, b) => b.peso - a.peso);
  return <>
    {erros([leituras, clubes, desafios])}
    <ConvitesDoInicio className="mt-4" horizontal />
    {vivos.length ? (
      <ul aria-label="lendo agora" className="-mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {vivos.map((v) => <Destaque key={`${v.tipo}-${v.id}`} v={v} cor={cor(v.id)} sozinho={vivos.length === 1} />)}
      </ul>
    ) : null}
    {secoes.map((s) => s.no)}
    {faltam.length ? (
      <ul aria-label="para começar" className={`grid gap-3 lg:grid-cols-3 ${nada ? "mt-4" : "mt-8"}`}>
        {faltam.map((q) => <Banner key={q} qual={q} escuro={escuro} />)}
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
          <MenuSecoes rotulo="mostrar" ativa={filtro} itens={FILTROS.map((f) => ({ id: f, nome: f, onClick: () => escolher(f) }))} className="-mx-5 mt-2 lg:mx-0" />
          <Conteudo filtro={filtro} comecar={() => setComecando(true)} />
        </ComConta>
      </div>
      {comecando ? <Comecar aoFechar={() => setComecando(false)} /> : null}
    </AppShell>
  );
}

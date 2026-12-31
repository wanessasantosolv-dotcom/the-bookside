"use client";
import { Alternar } from "@/components/ui/Alternar";
import { retirarResenhaDosClubes } from "@/lib/ficha-unificada";
import { FimDaLista } from "@/components/ui/FimDaLista";
import { ComSpoiler } from "@/components/marginalia/ComSpoiler";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { FaixaDoLivro } from "@/components/comunidade/Publicacao";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Icone, MenuDeAcoes, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { generosValidosDoLivro } from "@/lib/genero-seguro";
import { traduzirGenero } from "@/lib/generos";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

// ───────── regras ─────────

/** resenha = livro com texto escrito pela pessoa (nota só com estrelas não conta) */
const temResenha = (l: LivroSalvo) => !!l.resenha?.trim();

type Ordem = "recentes" | "antigas" | "maior" | "menor";
type FiltroNota = "todas" | "5" | "4" | "3" | "2" | "sem";

const ORDENS: { id: Ordem; nome: string }[] = [
  { id: "recentes", nome: "Mais recentes" },
  { id: "antigas", nome: "Mais antigas" },
  { id: "maior", nome: "Maior avaliação" },
  { id: "menor", nome: "Menor avaliação" },
];
const NOTAS: { id: FiltroNota; nome: string }[] = [
  { id: "todas", nome: "Todas as notas" },
  { id: "5", nome: "5 estrelas" },
  { id: "4", nome: "4 ou mais" },
  { id: "3", nome: "3 ou mais" },
  { id: "2", nome: "Até 2" },
  { id: "sem", nome: "Sem nota" },
];
const POR_PAGINA = 12;

const dataDe = (l: LivroSalvo) => l.lidoEm ?? l.adicionadoEm ?? "";
const generoDe = (l: LivroSalvo) => (l.classificacao?.genero ? generosValidosDoLivro(l)[0] : undefined) ?? traduzirGenero(l.genero);
const semAcento = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const numero = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const dataLonga = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });

function passaNota(l: LivroSalvo, f: FiltroNota) {
  if (f === "todas") return true;
  if (f === "sem") return !l.nota;
  if (!l.nota) return false;
  if (f === "2") return l.nota <= 2;
  return l.nota >= Number(f);
}

// ───────── peças ─────────

/** o texto com parágrafos preservados; resenhas longas abrem e fecham ali mesmo */
function Texto({ texto }: { texto: string }) {
  const [aberto, setAberto] = useState(false);
  const [longo, setLongo] = useState(false);
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !aberto) setLongo(el.scrollHeight > el.clientHeight + 4);
  }, [texto, aberto]);
  return (
    <>
      <p ref={ref} className={`text-[15px] leading-normal break-words whitespace-pre-line ${aberto ? "" : "line-clamp-5"}`}>{texto.trim()}</p>
      {longo || aberto ? <button type="button" aria-expanded={aberto} onClick={() => setAberto((v) => !v)} className="min-h-10 text-[13px] font-semibold text-bordo">{aberto ? "recolher" : "continuar lendo"}</button> : null}
    </>
  );
}

// ───────── uma resenha: a mesma faixa do livro da comunidade e, embaixo, o texto ─────────

function Resenha({ l, fixada, acoes }: { l: LivroSalvo; fixada?: boolean; acoes: AcaoDoMenu[] }) {
  const g = generoDe(l);
  const quando = l.lidoEm ? (l.lidoSoAno ? String(new Date(l.lidoEm).getFullYear()) : dataLonga(l.lidoEm)) : "sem data";
  return (
    <li className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-[12px] text-cinza">{[fixada ? "fixada" : "", quando, g?.toLowerCase(), l.amei ? "favorito" : ""].filter(Boolean).join(" · ")}</p>
        <MenuDeAcoes semTexto rotulo={`ações da resenha de ${tituloLimpo(l.titulo)}`} acoes={acoes} />
      </div>
      <FaixaDoLivro a={{ tipo: "avaliou", livro: { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa }, nota: l.nota ?? null, texto: null }} />
      <div className="mt-3"><ComSpoiler spoiler={l.resenhaSpoiler}><Texto texto={l.resenha ?? ""} /></ComSpoiler></div>
      {l.citacao ? <p className="mt-3 font-accent text-[15px] leading-normal text-bordo italic">“{l.citacao.trim().replace(/^["“”'«]+|["“”'»]+$/g, "")}”</p> : null}
    </li>
  );
}

// ───────── a aba ─────────

const campo = "h-12 w-full rounded-2xl border border-linha bg-transparent px-4 text-[16px] text-ameixa focus:border-bordo focus:outline-none";
const redondo = "grid size-11 flex-none place-items-center rounded-full bg-papel text-ameixa";

/** a aba "resenhas" do perfil: um arquivo pessoal de crítica, com as palavras da pessoa em primeiro plano */
export function ResenhasLista() {
  const hidratado = useHidratado();
  const livros = usePerfil((s) => s.livros);
  const fixada = usePerfil((s) => s.resenhaFixada ?? null);
  const atualizar = usePerfil((s) => s.atualizar);
  const editarLivro = usePerfil((s) => s.editarLivro);

  const [aba, setAba] = useState<"publicadas" | "pendentes">("publicadas");
  const [busca, setBusca] = useState("");
  const [nota, setNota] = useState<FiltroNota>("todas");
  const [genero, setGenero] = useState("todos");
  const [ano, setAno] = useState("todos");
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [procurando, setProcurando] = useState(false);
  const [painel, setPainel] = useState(false);
  const [quantas, setQuantas] = useState(POR_PAGINA);
  const [apagando, setApagando] = useState<LivroSalvo | null>(null);
  const [aviso, setAviso] = useState("");

  const resenhas = useMemo(() => livros.filter(temResenha), [livros]);
  const pendentes = useMemo(
    () => livros.filter((l) => l.status === "lido" && !temResenha(l)),
    [livros],
  );
  // a busca, os filtros e a ordem valem para a aba aberta
  const daAba = aba === "pendentes" ? pendentes : resenhas;
  const generos = useMemo(
    () => [...new Set(daAba.map(generoDe).filter((g): g is string => !!g))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [daAba],
  );
  const anos = useMemo(
    () => [...new Set(daAba.map((l) => l.lidoEm?.slice(0, 4)).filter((a): a is string => !!a))].sort().reverse(),
    [daAba],
  );

  useEffect(() => setQuantas(POR_PAGINA), [busca, nota, genero, ano, ordem, aba]);

  if (!hidratado) {
    return (
      <div aria-busy className="space-y-6 pt-4">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-28 animate-pulse rounded-[8px] bg-linha/40" />
        ))}
      </div>
    );
  }

  // ── números ──
  const comNota = resenhas.filter((l) => l.nota);
  const media = comNota.length ? comNota.reduce((t, l) => t + (l.nota ?? 0), 0) / comNota.length : null;

  // ── filtros ──
  const q = semAcento(busca.trim());
  const filtradas = daAba
    .filter(
      (l) =>
        (!q || semAcento(`${tituloLimpo(l.titulo)} ${l.autor} ${l.resenha ?? ""}`).includes(q)) &&
        passaNota(l, nota) &&
        (genero === "todos" || generoDe(l) === genero) &&
        (ano === "todos" || l.lidoEm?.startsWith(ano)),
    )
    .sort((a, b) => {
      if (ordem === "antigas") return dataDe(a).localeCompare(dataDe(b));
      if (ordem === "maior") return (b.nota ?? 0) - (a.nota ?? 0) || dataDe(b).localeCompare(dataDe(a));
      if (ordem === "menor") return (a.nota ?? 6) - (b.nota ?? 6) || dataDe(b).localeCompare(dataDe(a));
      return dataDe(b).localeCompare(dataDe(a));
    });
  const filtrando = !!q || nota !== "todas" || genero !== "todos" || ano !== "todos";
  const livroFixado = fixada ? resenhas.find((l) => l.id === fixada) : undefined;
  // a fixada vem primeiro só quando não há filtro
  const lista = filtrando || !livroFixado || aba === "pendentes" ? filtradas : [livroFixado, ...filtradas.filter((l) => l.id !== livroFixado.id)];

  const limpar = () => {
    setBusca("");
    setNota("todas");
    setGenero("todos");
    setAno("todos");
  };

  const compartilhar = async (l: LivroSalvo) => {
    const url = `${window.location.origin}/livro/${l.id}`;
    const texto = `Minha resenha de ${tituloLimpo(l.titulo)}, de ${l.autor}${l.nota ? ` · ${numero(l.nota)}★` : ""}`;
    try {
      if (navigator.share) await navigator.share({ title: l.titulo, text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto}\n${url}`);
        setAviso("Link copiado.");
        setTimeout(() => setAviso(""), 2500);
      }
    } catch {
      /* a pessoa cancelou */
    }
  };

  const acoesDe = (l: LivroSalvo): AcaoDoMenu[] => [
    { tipo: "link", nome: "Editar resenha", href: `/livro/${l.id}/avaliar` },
    { tipo: "botao", nome: fixada === l.id ? "Desafixar do topo" : "Fixar no topo", onClick: () => atualizar({ resenhaFixada: fixada === l.id ? null : l.id }) },
    { tipo: "botao", nome: "Compartilhar", onClick: () => { compartilhar(l); } },
    { tipo: "link", nome: "Compartilhar leitura", href: `/story?tipo=terminei&livro=${l.id}` },
    { tipo: "botao", nome: "Excluir resenha", perigo: true, onClick: () => setApagando(l) },
  ];

  const filtros = (
    <>
      <label className="block text-[13px] text-cinza">ordem
        <select value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} className={`${campo} mt-1`} aria-label="ordem">{ORDENS.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select>
      </label>
      <label className="block text-[13px] text-cinza">nota
        <select value={nota} onChange={(e) => setNota(e.target.value as FiltroNota)} className={`${campo} mt-1`} aria-label="filtrar por avaliação">{NOTAS.map((n) => <option key={n.id} value={n.id}>{n.nome}</option>)}</select>
      </label>
      {generos.length ? (
      <label className="block text-[13px] text-cinza">gênero
        <select value={genero} onChange={(e) => setGenero(e.target.value)} className={`${campo} mt-1`} aria-label="filtrar por gênero"><option value="todos">Todos os gêneros</option>{generos.map((g) => <option key={g} value={g}>{maiuscula(g)}</option>)}</select>
      </label>
      ) : null}
      {anos.length ? (
      <label className="block text-[13px] text-cinza">ano de leitura
        <select value={ano} onChange={(e) => setAno(e.target.value)} className={`${campo} mt-1`} aria-label="filtrar por ano de leitura"><option value="todos">Todos os anos</option>{anos.map((a) => <option key={a} value={a}>{a}</option>)}</select>
      </label>
      ) : null}
    </>
  );
  const contagem = aba === "pendentes" ? (lista.length === 1 ? "1 livro" : `${lista.length} livros`) : lista.length === 1 ? "1 resenha" : `${lista.length} resenhas`;
  const ferramentas = (
    <>
      {procurando ? <input type="search" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder={aba === "pendentes" ? "livro ou autoria" : "livro, autoria ou texto"} aria-label={aba === "pendentes" ? "procurar livro" : "procurar resenha"} className={`${campo} mt-4 !rounded-full`} /> : null}
      {filtrando ? <p className="mt-4 text-[13px] text-cinza">{lista.length ? contagem : aba === "pendentes" ? "nenhum livro encontrado" : "nenhuma resenha encontrada"} · <button type="button" onClick={limpar} className="min-h-10 font-semibold text-bordo">limpar filtros</button></p> : null}
    </>
  );
  const marcado = nota !== "todas" || genero !== "todos" || ano !== "todos" || ordem !== "recentes";

  return (
    <div className="text-ameixa">
      <header className="flex min-h-11 items-center gap-2">
        <p className="min-w-0 flex-1 text-[15px]"><b className="text-[28px] leading-none font-semibold tracking-tight tabular-nums">{resenhas.length}</b> {resenhas.length === 1 ? "resenha" : "resenhas"}{media !== null ? <span className="text-cinza"> · média {numero(media)}</span> : null}</p>
        {daAba.length ? <>
          <button type="button" aria-label={aba === "pendentes" ? "procurar livro" : "procurar resenha"} aria-expanded={procurando} onClick={() => { if (procurando) setBusca(""); setProcurando((v) => !v); }} className={redondo}><Icone d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" className="size-5" /></button>
          <button type="button" aria-label={marcado ? "filtrar e ordenar (ligado)" : "filtrar e ordenar"} aria-haspopup="dialog" onClick={() => setPainel(true)} className={`${redondo} ${marcado ? "!bg-rosa-fundo !text-bordo" : ""}`}><Icone d="M4 7h16M7 12h10M10 17h4" className="size-5" /></button>
        </> : null}
        <Link href="/avaliar" aria-label="escrever resenha" className={`${redondo} !bg-bordo !text-creme`}><Icone d="M4 20l1-4L16 5l3 3L8 19z" className="size-5" /></Link>
      </header>

      <Alternar rotulo="o que mostrar" valor={aba} aoMudar={(a) => { setAba(a); setGenero("todos"); setAno("todos"); }} className="mt-4 lg:max-w-[360px]" opcoes={[{ id: "publicadas", nome: `publicadas ${resenhas.length}` }, { id: "pendentes", nome: `sem resenha ${pendentes.length}` }]} />

      {aba === "pendentes" ? (
        pendentes.length ? (<>
          {ferramentas}
          <ul className="mt-3 divide-y divide-linha lg:grid lg:grid-cols-2 lg:gap-x-10">
            {lista.slice(0, quantas).map((l) => (
              <li key={l.id} className="flex items-center gap-4 py-3">
                <Link href={`/livro/${l.id}`} tabIndex={-1} aria-hidden className="w-10 flex-none"><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></Link>
                <Link href={`/livro/${l.id}`} className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold">{tituloLimpo(l.titulo)}</span><span className="mt-1 block truncate text-[12px] text-cinza">{l.autor}{l.nota ? ` · ${numero(l.nota)} ★` : ""}</span></Link>
                <Link href={`/livro/${l.id}/avaliar`} aria-label={`escrever sobre ${tituloLimpo(l.titulo)}`} className="flex min-h-10 flex-none items-center rounded-full bg-papel px-4 text-[13px] font-semibold">escrever</Link>
              </li>
            ))}
          </ul>
        </>) : <p className="py-8 text-[15px] text-cinza">todos os seus lidos já têm resenha.</p>
      ) : !resenhas.length ? (
        <div className="py-8">
          <p className="text-[20px] font-semibold">sua primeira resenha começa aqui</p>
          <p className="mt-2 text-[15px] text-cinza">{pendentes.length ? `${pendentes.length === 1 ? "um livro lido espera" : `${pendentes.length} livros lidos esperam`} suas palavras.` : "quando terminar um livro, conte aqui o que ficou dele."}</p>
          {pendentes.length ? <Link href={`/livro/${pendentes[0].id}/avaliar`} className="mt-4 inline-flex min-h-11 items-center rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme">começar por {tituloLimpo(pendentes[0].titulo)}</Link> : null}
        </div>
      ) : (
        <>
          {ferramentas}
          <ul className="mt-4 grid gap-6 lg:grid-cols-2 lg:gap-x-10">
            {lista.slice(0, quantas).map((l) => <Resenha key={l.id} l={l} fixada={l.id === fixada} acoes={acoesDe(l)} />)}
          </ul>
        </>
      )}
      {lista.length > quantas ? <FimDaLista chave={quantas} aoChegar={() => setQuantas((n) => n + POR_PAGINA)} /> : null}

      {/* filtros e ordem */}
      {painel ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="filtros"
          className="fixed inset-0 z-[80] flex items-end bg-[#110d11]/50 sm:items-center sm:justify-center"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPainel(false);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setPainel(false);
          }}
        >
          <div className="w-full rounded-t-[28px] bg-creme-quente px-5 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] sm:max-w-[420px] sm:rounded-[28px]">
            <p className="text-[20px] font-semibold">filtrar e ordenar</p>
            <div className="mt-4 grid gap-3">{filtros}</div>
            <div className="mt-6 flex justify-between">
              <button type="button" onClick={limpar} className="h-11 px-2 text-[15px] font-semibold text-cinza">
                limpar
              </button>
              <button type="button" autoFocus onClick={() => setPainel(false)} className="h-11 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme">
                ver {contagem}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* confirmar exclusão */}
      {apagando ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="excluir resenha"
          className="fixed inset-0 z-[80] grid place-items-center bg-[#110d11]/50 px-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setApagando(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setApagando(null);
          }}
        >
          <div className="w-full max-w-[380px] rounded-[28px] bg-creme-quente p-5">
            <p className="text-[20px] leading-tight font-semibold">excluir a resenha de {tituloLimpo(apagando.titulo)}?</p>
            <p className="mt-2 text-[15px] text-tinta-suave">Só o texto sai, daqui e dos clubes em que você compartilhou. O livro, a nota e o resto da ficha continuam.</p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setApagando(null)} className="h-10 rounded-full px-4 text-[13px] font-semibold text-cinza">
                cancelar
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => {
                  const base = { id: apagando.id, titulo: apagando.titulo, autor: apagando.autor, capa: apagando.capa, genero: apagando.genero };
                  editarLivro(base, { resenha: undefined, resenhaSpoiler: undefined, resenhaApagadaEm: new Date().toISOString() });
                  void retirarResenhaDosClubes(apagando).catch(() => {
                    editarLivro(base, { fichaClubesPendente: true });
                    setAviso("A resenha saiu da sua estante, mas ainda está no clube. Abra a ficha e salve para enviar.");
                  });
                  if (fixada === apagando.id) atualizar({ resenhaFixada: null });
                  setApagando(null);
                }}
                className="h-10 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme"
              >
                excluir
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {aviso ? (
        <p role="status" className="fixed bottom-[calc(var(--altura-menu,0px)+12px)] left-1/2 z-50 -translate-x-1/2 rounded-full bg-ameixa px-4 py-2 text-[13px] text-creme">
          {aviso}
        </p>
      ) : null}
    </div>
  );
}

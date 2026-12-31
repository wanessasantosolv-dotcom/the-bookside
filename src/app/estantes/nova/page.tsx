"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { TelaApp } from "@/components/AppShell";
import { CapaAuto } from "@/components/CapaAuto";
import { Carregamento } from "@/components/ui/EstadoVisual";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { Topo } from "@/components/ui/Topo";
import { chaveTitulo, useBuscaLivros } from "@/lib/catalogo";
import { adicionarNaLista } from "@/lib/listas";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const COR_PADRAO = "#692536";
type Escolhido = { id: string; titulo: string; autor: string; capa?: string; paginas?: number };

/** criar uma lista: o cartão mostra a lista nascendo, e os livros já entram na mesma tela */
export default function NovaEstantePage() {
  const router = useRouter();
  const criarEstante = usePerfil((s) => s.criarEstante);
  const livros = usePerfil((s) => s.livros);
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [publica, setPublica] = useState(false);
  const [escolhidos, setEscolhidos] = useState<Escolhido[]>([]);
  const [procurando, setProcurando] = useState(false);
  const [busca, setBusca] = useState("");
  const [quantos, setQuantos] = useState(12);
  const procura = busca.trim().length >= 2;
  const { estado, resultados } = useBuscaLivros(procurando ? busca : "", { sugerir: false });
  // os mais recentes da estante primeiro
  const daEstante = useMemo(
    () => livros.filter((l) => l.titulo && !l.oculto).sort((a, b) => (b.lidoEm ?? b.iniciadoEm ?? b.adicionadoEm ?? "").localeCompare(a.lidoEm ?? a.iniciadoEm ?? a.adicionadoEm ?? "")),
    [livros],
  );
  const tem = (l: Escolhido) => escolhidos.some((x) => chaveTitulo(x.titulo) === chaveTitulo(l.titulo));
  const alternar = (l: Escolhido) =>
    setEscolhidos((v) => (tem(l) ? v.filter((x) => chaveTitulo(x.titulo) !== chaveTitulo(l.titulo)) : [...v, { id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, paginas: l.paginas }]));
  const mostrar: Escolhido[] = procurando && procura ? resultados.slice(0, 12) : daEstante.slice(0, quantos);
  const n = escolhidos.length;
  const quantosLivros = n === 1 ? "1 livro" : `${n} livros`;

  function criar() {
    if (!nome.trim()) return;
    const id = criarEstante({ nome: nome.trim(), cor: COR_PADRAO, publica, ...(descricao.trim() ? { descricao: descricao.trim() } : {}) });
    if (n) adicionarNaLista(id, escolhidos);
    router.replace(`/estantes/${id}`);
  }

  return (
    <TelaApp aba="listas">
      <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-5 pt-2 pb-32 lg:pt-6 lg:pb-8">
        <Topo padrao="/listas?ver=suas" rotulo="listas">nova lista</Topo>

        <div className={`${lavado.rosa} mt-3 rounded-[26px] p-5`}>
          <div aria-hidden className="flex h-[78px] items-end">
            {n ? escolhidos.slice(-5).reverse().map((l, i) => (
              <span key={l.id} className="block w-[52px] flex-none" style={{ marginLeft: i ? -18 : 0, zIndex: 6 - i, position: "relative" }}><CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" /></span>
            )) : [0, 1, 2].map((i) => <span key={i} className="block h-[78px] w-[52px] flex-none rounded-md border-[1.5px] border-dashed border-current/35" style={{ marginLeft: i ? 8 : 0 }} />)}
          </div>
          <input autoFocus aria-label="nome da lista" value={nome} maxLength={40} placeholder="dê um nome" onChange={(e) => setNome(e.target.value)} className="mt-4 w-full bg-transparent !text-[28px] leading-tight font-semibold tracking-tight !outline-none placeholder:text-current/45" />
          <textarea aria-label="descrição, se quiser" value={descricao} maxLength={160} rows={2} placeholder="do que ela é feita? (se quiser)" onChange={(e) => setDescricao(e.target.value)} className="mt-1 block w-full resize-none bg-transparent !text-[16px] leading-snug !outline-none placeholder:text-current/55" />
          <p className="mt-2 text-[13px]">{n ? quantosLivros : "nenhum livro ainda"} · {publica ? "aparece no perfil" : "só você vê"}</p>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <Titulo>já põe alguns livros</Titulo>
          <button type="button" aria-label="procurar um livro" aria-expanded={procurando} onClick={() => { setProcurando((v) => !v); setBusca(""); }} className="grid size-11 flex-none place-items-center rounded-full bg-papel text-ameixa">
            <svg aria-hidden className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={procurando ? "M6 6l12 12M18 6L6 18" : "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4"} /></svg>
          </button>
        </div>
        {procurando ? <input type="search" autoFocus value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="título ou autoria" aria-label="título ou autoria" className="mt-3 h-12 w-full rounded-full bg-papel px-5 text-[16px] text-ameixa outline-none focus:outline-2 focus:outline-bordo" /> : null}
        {procurando && procura && estado === "carregando" && !mostrar.length ? <Carregamento texto="buscando livros…" /> : null}
        {mostrar.length ? (
          <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6">
            {mostrar.map((l) => {
              const on = tem(l);
              return (
                <li key={l.id} className="min-w-0">
                  <button type="button" aria-pressed={on} aria-label={tituloLimpo(l.titulo)} onClick={() => alternar(l)} className="relative block w-full transition-transform active:scale-95 motion-reduce:transition-none">
                    <CapaAuto livro={l} className={`w-full transition-opacity [&>span:last-child]:text-[10px] ${n && !on ? "opacity-60" : ""}`} />
                    {on ? <span aria-hidden className="absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-bordo text-creme"><svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg></span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : <p className="mt-4 text-[15px] text-cinza">{procurando && procura && estado !== "carregando" ? "nenhum livro com esse nome." : procurando ? "" : "sua estante ainda está vazia. procure um livro pelo nome."}</p>}
        {!(procurando && procura) && daEstante.length > quantos ? <button type="button" onClick={() => setQuantos((v) => v + 12)} className="mt-4 min-h-11 self-center px-4 text-[13px] font-semibold text-cinza">mostrar mais</button> : null}

        <button type="button" role="switch" aria-checked={publica} onClick={() => setPublica(!publica)} className="mt-6 flex w-full items-center gap-4 rounded-[20px] bg-creme-quente p-4 text-left">
          <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-texto-post">mostrar no meu perfil</span><span className="block text-[13px] text-cinza">quem visita você pode ver esta lista</span></span>
          <span aria-hidden className={`relative h-7 w-12 flex-none rounded-full transition-colors ${publica ? "bg-bordo" : "bg-linha"}`}><span className={`absolute top-1 size-5 rounded-full bg-creme transition-[left] ${publica ? "left-6" : "left-1"}`} /></span>
        </button>
      </div>

      <footer data-rodape-acao className="fixed inset-x-0 bottom-0 z-20 bg-[linear-gradient(transparent,var(--color-creme)_36%)] px-5 pt-8 pb-[max(24px,env(safe-area-inset-bottom))] lg:static lg:mx-auto lg:w-full lg:max-w-[640px] lg:bg-none lg:pt-0 lg:pb-28">
        <button type="button" disabled={!nome.trim()} onClick={criar} className="mx-auto block min-h-13 w-full max-w-[600px] rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-45">{!nome.trim() ? "dê um nome para criar" : n ? `criar lista com ${quantosLivros}` : "criar lista"}</button>
      </footer>
    </TelaApp>
  );
}

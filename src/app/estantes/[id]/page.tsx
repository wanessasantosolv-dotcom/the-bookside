"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { chaveTitulo } from "@/lib/catalogo";
import { leiturasConcluidas } from "@/lib/leituras";
import { Lidos } from "@/components/listas/Lidos";
import { QuemSalvou } from "@/components/listas/QuemSalvou";
import { Voltar } from "@/components/Voltar";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  FilaDaPrateleira,
  GradeDeLivros,
  MODOS_ESTANTE,
  useFaceSalva,
  ListaDeLivros,
  MenuDeAcoes,
  useVistaSalva,
} from "@/components/estantes/Biblioteca";
import { Janela, useAcoesDoLivro } from "@/components/estantes/AcoesDoLivro";
import { useMeuId } from "@/lib/social";
import { BarraCompacta } from "@/components/estantes/BarraCompacta";
import { ExcluirEstante } from "@/components/estantes/ExcluirEstante";
import { BotaoFiltros, PainelFiltros } from "@/components/estantes/PainelFiltros";
import { AppShell } from "@/components/AppShell";
import { SuaEstante } from "@/components/estantes/SuaEstante";
import { AvisoRemovido } from "@/components/AvisoRemovido";
import { CapaAuto } from "@/components/CapaAuto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { BotaoLink } from "@/components/ui/Botao";
import {
  livrosDaEstante,
  mesDe,
  todasAsEstantes,
  type EstanteInfo,
} from "@/lib/estantes";
import { excluirLista, adicionarNaLista, tirarDaLista } from "@/lib/listas";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/** "todos", um ano ("2025"), "sem-data", "4mais" ou "amei" */
type Filtro = string;

/** a data que vale para o livro nesta estante (nos lidos: só quando terminou) */
function dataDoLivro(l: LivroSalvo) {
  if (l.status === "lido") return l.lidoEm;
  return l.lidoEm ?? l.iniciadoEm ?? l.adicionadoEm;
}

/** quantos livros cabem em cada andar da estante, pela largura da tela */
/** as formas de ver, com as lombadas como uma delas (e não um botão à parte) */
const MODOS_COM_LOMBADAS = [
  { ...MODOS_ESTANTE[0], nome: "Capas na prateleira" },
  { id: "lombadas", nome: "Lombadas", icone: "M5 4h3v16H5z M10 4h3v16h-3z M15 5l3-1 3 15-3 1z" },
  ...MODOS_ESTANTE.filter(m => m.id !== "estante" && m.id !== "leque"),
];

const MADEIRAS = [["Nogueira","#AC805C","#80563C","#573723"],["Carvalho","#E6C9A5","#C6A17A","#98734E"],["Bordô","#A65560","#711427","#410C17"],["Oliva","#A0A77B","#68704B","#454B32"],["Creme","#FFF2DC","#DCCDB6","#AC9A80"],["Azul","#B6D3EB","#7195B1","#4D708D"],["Rosa","#E5B3BE","#C77D7C","#96545C"],["Ébano","#64605C","#3B3633","#211D1B"]] as const;
type Interior = { movel:boolean; madeira?:number; tamanho:number; compacto:boolean; paginas:boolean };
const PADRAO:Interior = {movel:false,tamanho:1,compacto:false,paginas:false};
function usePorAndar(face: "capas" | "lombadas") {
  const [largura, setLargura] = useState(1200);
  useEffect(() => {
    const medir = () => setLargura(window.innerWidth);
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);
  const celular = largura < 640;
  const util = largura >= 1024 ? largura - 380 : largura - 40;
  if (celular && face === "capas") {
    // no celular a prateleira fecha com 4 (ou 5) capas que enchem a largura, sem sobra
    const n = largura >= 430 ? 5 : 4;
    const dentro = largura - 72 - (n - 1) * 8;
    return { porAndar: n, alturaCapa: Math.floor(dentro / n / 0.66) };
  }
  const porLivro = face === "lombadas" ? 36 : celular ? 90 : 118;
  return { porAndar: Math.max(3, Math.floor(util / porLivro)), alturaCapa: celular ? 112 : 150 };
}

export default function EstanteAbertaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const hidratado = useHidratado();
  /** "feito": a estante já foi excluída e a tela está voltando para o índice */
  const [excluir, setExcluir] = useState<"nao" | "confirmar" | "feito">("nao");
  const livros = usePerfil((s) => s.livros);
  const proprias = usePerfil((s) => s.estantesProprias);
  const idsFavoritos = usePerfil((s) => s.favoritos);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const atualizar = usePerfil((s) => s.atualizar);
  const eu = useMeuId();
  /** o nome sendo editado; null com a janela fechada */
  const [novoNome, setNovoNome] = useState<string | null>(null);
  const [vista, setVista] = useVistaSalva();
  const [face, setFace] = useFaceSalva();
  const [interior, setInterior] = useState<Interior>(PADRAO);
  const [herdada,setHerdada] = useState(0);
  const [painel,setPainel] = useState(false);
  const [contemplar,setContemplar] = useState(false);
  const [pagina,setPagina] = useState(0);
  const [buscar,setBuscar] = useState(false);
  useEffect(()=>{
    setInterior(PADRAO);setPagina(0);
    try {
      const p=JSON.parse(localStorage.getItem("bookside-estantes-indice-v1")??"{}");
      setHerdada(p.individuais?.[id]?.madeira??p.madeira??0);
      const v=JSON.parse(localStorage.getItem("bookside-interior-v1:"+id)??"null");
      if(v)setInterior({...PADRAO,...v});
    } catch {}
  },[id]);
  const salvarInterior=(p:Interior)=>{setInterior(p);setPagina(0);try{localStorage.setItem("bookside-interior-v1:"+id,JSON.stringify(p));}catch{}};
  useEffect(()=>{if(vista==="leque"){setVista("estante");setFace("capas");}},[vista,setVista,setFace]);
  const material=MADEIRAS[interior.madeira??herdada]??MADEIRAS[0];
  const [extra, setExtra] = useState<{ ordem: string; autor?: string; notaMin?: number }>({ ordem: "padrao" });
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const { acoesDoLivro, estantesDoLivro, janela } = useAcoesDoLivro();
  const medidas = usePorAndar(face);
  const porAndar=Math.max(1,Math.floor(medidas.porAndar/interior.tamanho));
  const alturaCapa=Math.round(medidas.alturaCapa*interior.tamanho);
  const [filtro, setFiltro] = useState<Filtro>("todos");
  useEffect(() => { if (new URLSearchParams(window.location.search).get("filtro") === "amei") setFiltro("amei"); }, [id]);
  const [busca, setBusca] = useState("");
  const [adicionados, setAdicionados] = useState(0);
  /** tirando livros da lista; "saiu" guarda o último, para desfazer */
  const [editando, setEditando] = useState(false);
  const [saiu, setSaiu] = useState<LivroSalvo | null>(null);
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("adicionados"));
    if (n > 0) {
      setAdicionados(n);
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  if (!hidratado || excluir === "feito") return <AppShell aba="estantes"><Carregamento painel texto="abrindo a estante…"/></AppShell>;
  // além das estantes, "todos os livros" e "meus favoritos" também abrem aqui
  const etiqueta = { fundo: "#692536", texto: "#F6F0E5" };
  const estante: EstanteInfo | undefined =
    id === "todos"
      ? { id: "todos", nome: "todos os livros", etiqueta }
      : id === "favoritos"
        ? { id: "favoritos", nome: "meus favoritos", etiqueta }
        : todasAsEstantes(proprias ?? []).find((e) => e.id === id);
  if (!estante) notFound();
  const ehLidos = estante.status === "lido";

  const todos =
    estante.id === "todos"
      ? [...livros].sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? ""))
      : estante.id === "favoritos"
        ? (idsFavoritos ?? []).map((f) => livros.find((l) => l.id === f)).filter((l): l is LivroSalvo => !!l)
        : livrosDaEstante(estante, livros);
  // os anos que aparecem na estante, do mais recente ao mais antigo
  const anos = [
    ...new Set(
      todos
        .map((l) => dataDoLivro(l)?.slice(0, 4))
        .filter((a): a is string => !!a && /^\d{4}$/.test(a)),
    ),
  ].sort((a, b) => b.localeCompare(a));
  if (!ehLidos && !anos.length) anos.push(String(new Date().getFullYear()));
  const temSemData = todos.some((l) => !dataDoLivro(l));
  const termo = busca
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  // abandonados aparecem como categoria dentro de lidos, sem contar como lidos
  const largados = ehLidos ? livros.filter((l) => l.status === "abandonado") : [];
  const verLargados = filtro === "abandonados" && largados.length > 0;
  const lidos = estante.propria ? new Set(leiturasConcluidas(livros).map((l) => chaveTitulo(l.titulo))) : null;
  const mover = (i: number, passo: -1 | 1) => {
    const ordem = todos.map((l) => chaveTitulo(l.titulo));
    [ordem[i], ordem[i + passo]] = [ordem[i + passo], ordem[i]];
    setExtra((e) => ({ ...e, ordem: "padrao" }));
    atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, ordem } : p)) });
  };
  const emPausa = estante.status === "lendo" ? livros.filter((l) => l.status === "pausado") : [];
  const filtrada = (verLargados ? largados : todos).filter((l) => {
    if (
      termo &&
      !`${l.titulo} ${l.autor}`
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .includes(termo)
    )
      return false;
    if (/^\d{4}$/.test(filtro))
      return (dataDoLivro(l) ?? "").startsWith(filtro);
    if (filtro === "sem-data") return !dataDoLivro(l);
    if (filtro === "4mais") return (l.nota ?? 0) >= 4;
    if (filtro === "amei") return !!l.amei;
    return true;
  });
  // o mesmo painel de filtros de todas as estantes: ordem, autor e avaliação
  const autoresDaEstante = [...new Set(todos.map((l) => l.autor).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const lista = filtrada
    .filter((l) => (!extra.autor || l.autor === extra.autor) && (!extra.notaMin || (l.nota ?? 0) >= extra.notaMin))
    .sort((a, b) =>
      extra.ordem === "titulo"
        ? a.titulo.localeCompare(b.titulo, "pt-BR")
        : extra.ordem === "autor"
          ? (a.autor ?? "").localeCompare(b.autor ?? "", "pt-BR")
          : extra.ordem === "avaliacao"
            ? (b.nota ?? 0) - (a.nota ?? 0)
            : extra.ordem === "antigos"
              ? (dataDoLivro(a) ?? "9").localeCompare(dataDoLivro(b) ?? "9")
              : extra.ordem === "recentes"
                ? (dataDoLivro(b) ?? "").localeCompare(dataDoLivro(a) ?? "")
                : 0,
    );
  const totalPaginas=Math.max(1,Math.ceil(lista.length/(porAndar*3)));
  const atual=Math.min(pagina,totalPaginas-1);
  const visiveis=interior.paginas?lista.slice(atual*porAndar*3,(atual+1)*porAndar*3):lista;
  const extrasAtivos = [extra.autor, extra.notaMin, extra.ordem !== "padrao" ? extra.ordem : null].filter(Boolean).length;
  const grupos = lista.reduce<{ mes: string; livros: LivroSalvo[] }[]>(
    (acc, l) => {
      const mes = mesDe(dataDoLivro(l));
      const g = acc.find((x) => x.mes === mes);
      if (g) g.livros.push(l);
      else acc.push({ mes, livros: [l] });
      return acc;
    },
    [],
  );
  // os sem data vão para o fim
  grupos.sort(
    (a, b) => Number(a.mes === "sem data") - Number(b.mes === "sem data"),
  );
  const subtitulo =
    estante.id === "todos"
      ? "sua biblioteca inteira"
      : estante.id === "favoritos"
        ? "em destaque no seu perfil"
        :
    estante.status === "lido"
      ? "do mais recente ao mais antigo"
      : estante.status === "quero"
        ? "na ordem em que entraram"
        : estante.status === "lendo"
          ? "leituras em andamento"
          : estante.propria?.publica
            ? "amigos também veem"
            : "só você vê";

  return (
    <AppShell aba={estante.propria ? "listas" : "estantes"}>
      <SuaEstante>
      <AvisoRemovido />
      <div className="flex flex-1 flex-col lg:bg-jornal lg:px-14 lg:pt-10">
        <header className="flex items-center gap-2 px-4 pt-1 lg:px-0 lg:pt-0">
          <Voltar padrao={estante.propria ? "/listas" : "/estantes"} className="-ml-2 grid size-11 flex-none place-items-center text-bordo">
            <span className="sr-only">voltar</span>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Voltar>
          <div className="flex min-w-0 flex-1 items-baseline gap-2.5">
            <h1 className="truncate font-medium text-[25px] leading-none text-ameixa lg:text-[30px]">{estante.nome}</h1>
            <span className="flex-none text-[13px] text-cinza">
              {todos.length} {todos.length === 1 ? "livro" : "livros"}
            </span>
          </div>
          <Link
            href={estante.id === "favoritos" ? "/perfil/favoritos" : estante.id === "todos" ? "/buscar" : estante.propria ? `/estantes/${estante.id}/adicionar` : `/buscar?estante=${estante.id}`}
            aria-label={estante.id === "favoritos" ? "escolher favoritos" : `adicionar livro em ${estante.nome}`}
            className="flex h-9 flex-none items-center gap-1 rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme hover:bg-bordo-suave"
          >
            <span aria-hidden className="text-[16px] leading-none">+</span>
            <span className="sm:hidden">{estante.id === "favoritos" ? "escolher" : "livro"}</span>
            <span className="hidden sm:inline">{estante.id === "favoritos" ? "escolher favoritos" : "adicionar livro"}</span>
          </Link>
          {estante.propria ? (
            <div className="relative z-40 -mr-2 flex-none">
              <MenuDeAcoes semTexto rotulo={`gerenciar ${estante.nome}`} acoes={[
                { tipo: "botao", nome: "renomear", onClick: () => { setNovoNome(estante.nome); } },
                { tipo: "botao", nome: estante.propria.publica ? "deixar privada" : "deixar pública", onClick: () => atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, publica: !p.publica } : p)) }) },
                ...(estante.propria.publica && eu ? [{ tipo: "link" as const, nome: "ver como os outros veem", href: `/listas/ver?criador=${eu}&estante=${encodeURIComponent(estante.id)}` }] : []),
                { tipo: "botao", nome: "excluir lista", perigo: true, onClick: () => setExcluir("confirmar") },
              ]} />
            </div>
          ) : null}
        </header>
        <div className="flex flex-wrap gap-4 px-4 py-2 lg:px-0">
          <button type="button" className="min-h-9 text-sm text-bordo" onClick={()=>{setPainel(v=>!v);setContemplar(false);}}>personalizar</button>
          <button type="button" className="min-h-9 text-sm text-bordo" onClick={()=>{setContemplar(v=>!v);setPainel(false);}}>{contemplar?"sair da contemplação":"contemplar"}</button>
          {!contemplar&&todos.length>4&&<button type="button" className="min-h-9 text-sm text-bordo" onClick={()=>{setBuscar(v=>!v);setBusca("");}}>buscar</button>}
        </div>
        {painel&&<section className="mx-4 mb-3 space-y-3 rounded-lg border border-linha p-4 lg:mx-0">
          <label className="block text-sm">Estrutura <select className="rounded border border-linha bg-papel p-2" value={interior.movel?"movel":"flutuante"} onChange={e=>salvarInterior({...interior,movel:e.target.value==="movel"})}><option value="flutuante">Flutuante</option><option value="movel">Móvel</option></select></label>
          <div className="grid grid-cols-4 gap-2">{MADEIRAS.map(([nome,topo,frente],i)=><button type="button" key={nome} aria-pressed={(interior.madeira??herdada)===i} className="rounded border border-linha p-1 text-xs aria-pressed:ring-2 aria-pressed:ring-bordo" onClick={()=>salvarInterior({...interior,madeira:i})}><span className="mb-1 block h-7 rounded" style={{background:frente,borderTop:"5px solid "+topo}}/>{nome}</button>)}</div>
          <label className="block text-sm">Tamanho <select className="rounded border border-linha bg-papel p-2" value={interior.tamanho} onChange={e=>salvarInterior({...interior,tamanho:Number(e.target.value)})}><option value=".8">Pequeno</option><option value="1">Médio</option><option value="1.2">Grande</option></select></label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={interior.compacto} onChange={e=>salvarInterior({...interior,compacto:e.target.checked})}/> Espaçamento compacto</label>
          <label className="flex gap-2 text-sm"><input type="checkbox" checked={interior.paginas} onChange={e=>salvarInterior({...interior,paginas:e.target.checked})}/> Navegar por páginas</label>
          <button type="button" className="text-sm underline text-bordo" onClick={()=>salvarInterior(PADRAO)}>restaurar padrão</button>
        </section>}
        <div className="mt-1 flex items-center justify-between gap-3 px-4 lg:px-0">
          <p className="text-[12px] text-cinza">{subtitulo}</p>
          {estante.propria && todos.length ? (
            <button type="button" aria-pressed={editando} onClick={() => { setEditando((v) => !v); setSaiu(null); }} className="min-h-9 flex-none text-[13px] font-bold text-bordo">{editando ? "pronto" : "editar lista"}</button>
          ) : null}
        </div>

        {estante.propria?.publica && eu ? <div className="px-4 lg:px-0 [&_p]:justify-start"><QuemSalvou dono={eu} estante={estante.id} /></div> : null}

        <div className={`relative z-30 mt-3 px-4 lg:px-0 ${editando || contemplar ? "hidden" : ""}`}>
          {adicionados ? (
            <p role="status" className="mb-2 text-[13px] text-oliva">
              {adicionados === 1 ? "Livro adicionado à sua lista." : "Livros adicionados à sua lista."}
            </p>
          ) : null}
          <BarraCompacta
            filtrosVisiveis={ehLidos || todos.some((l) => l.amei)}
            filtros={[
              { id: "todos", nome: `Todos · ${todos.length}` },
              ...anos.map((a) => ({ id: String(a), nome: ehLidos ? `${a} · ${todos.filter((livro) => dataDoLivro(livro)?.startsWith(a)).length}` : String(a) })),
              ...(temSemData && estante.status === "lido" ? [{ id: "sem-data", nome: "Sem data" }] : []),
              ...(estante.status === "lido" ? [{ id: "4mais", nome: "Nota 4 ou mais" }] : []),
              ...(todos.some((l) => l.amei) ? [{ id: "amei", nome: "Amei" }] : []),
              ...(largados.length ? [{ id: "abandonados", nome: `Abandonados · ${largados.length}` }] : []),
            ]}
            filtro={filtro}
            onFiltro={(f) => setFiltro(f as Filtro)}
            busca={busca}
            onBusca={buscar ? setBusca : undefined}
            placeholder={estante.propria ? "Buscar nesta lista" : "Buscar nesta estante"}
            modos={MODOS_COM_LOMBADAS}
            modo={vista === "estante" && face === "lombadas" ? "lombadas" : vista}
            onModo={(v) => {
              // lombadas é a prateleira com os livros de lado
              if (v === "lombadas" || v === "estante") setFace(v === "lombadas" ? "lombadas" : "capas");
              setVista((v === "lombadas" ? "estante" : v) as typeof vista);
            }}
            extra={
              <>
                {todos.length > 1 ? <BotaoFiltros ativos={extrasAtivos} onAbrir={() => setFiltrosAbertos(true)} /> : null}
              </>
            }
          />
        </div>
        <div className="flex-1 px-6 pt-4 pb-8 lg:px-0 lg:pt-8">
          {verLargados ? <p className="mb-4 text-[13px] text-cinza">começou e não terminou. não contam nos lidos nem na meta.</p> : null}
          <Lidos.Provider value={lidos}>
          {editando && estante.propria ? (
            <>
              <p role="status" className="mb-3 flex min-h-9 items-center gap-2 text-[13px] text-cinza">
                {saiu ? <>“{saiu.titulo}” saiu da lista. <button type="button" onClick={() => { adicionarNaLista(estante.id, [saiu]); setSaiu(null); }} className="min-h-9 font-bold text-bordo">desfazer</button></> : "use as setas para ordenar e o × para tirar da lista."}
              </p>
              <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5 lg:grid-cols-7">
                {todos.map((l, i) => (
                  <li key={l.id} className="relative flex flex-col">
                    <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
                    <p className="mt-1 line-clamp-2 flex-1 text-[12px] leading-tight">{l.titulo}</p>
                    <div className="mt-1 flex justify-between">
                      {([[-1, "‹", "antes"], [1, "›", "depois"]] as const).map(([passo, seta, para]) => (
                        <button key={passo} type="button" aria-label={`mover ${l.titulo} para ${para}`} disabled={passo < 0 ? i === 0 : i === todos.length - 1} onClick={() => mover(i, passo)} className="grid h-9 w-[46%] place-items-center rounded-full border border-linha text-[18px] leading-none text-bordo disabled:opacity-30">{seta}</button>
                      ))}
                    </div>
                    <button type="button" aria-label={`tirar ${l.titulo} da lista`} onClick={() => { tirarDaLista(estante.id, l); setSaiu(l); }} className="absolute -top-3 -right-3 grid size-11 place-items-center">
                      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-bordo text-[17px] leading-none text-creme shadow-md">×</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : lista.length === 0 && emPausa.length ? (
            <p className="pt-2 text-[14px] text-cinza">nada em andamento agora.</p>
          ) : lista.length === 0 ? (
            <div className="pt-8 text-center">
              <p aria-hidden className="text-xl text-ouro">
                ✦
              </p>
              <h2 className="mt-2 font-display text-[22px] text-ameixa">
                {todos.length
                  ? "nenhum livro com esse filtro"
                  : estante.propria ? "essa lista ainda está vazia" : "essa estante ainda está vazia"}
              </h2>
              {!todos.length ? (
                <BotaoLink
                  href={estante.propria ? `/estantes/${estante.id}/adicionar` : `/buscar?estante=${estante.id}`}
                  className="mx-auto mt-5 !h-11 max-w-[220px] !text-sm"
                >
                  buscar um livro
                </BotaoLink>
              ) : null}
            </div>
          ) : vista === "estante" || vista === "leque" ? (
            <div><div className={interior.movel?"border-[7px] rounded-sm pt-3":interior.compacto?"space-y-3":"space-y-7 sm:space-y-10"} style={interior.movel?{borderColor:material[2],background:material[1]+"35",boxShadow:"inset 0 3px 12px "+material[3]+"44"}:undefined}>
              {Array.from({length:Math.ceil(visiveis.length/porAndar)},(_,k)=><FilaDaPrateleira key={k} livros={visiveis.slice(k*porAndar,(k+1)*porAndar)} altura={alturaCapa} face={face} acabamento={[material[1],material[2],material[3]]} integral />)}
            </div>{interior.paginas&&<div className="mt-4 flex justify-center items-center gap-4 text-sm"><button disabled={atual===0} onClick={()=>setPagina(atual-1)} className="min-h-11 disabled:opacity-30">‹ anterior</button>{atual+1} / {totalPaginas}<button disabled={atual+1>=totalPaginas} onClick={()=>setPagina(atual+1)} className="min-h-11 disabled:opacity-30">próxima ›</button></div>}</div>
          ) : vista === "grade" ? (
            <GradeDeLivros livros={lista} />
          ) : (
            grupos.map((g, gi) => (
              <section key={g.mes} className={gi ? "mt-8" : ""}>
                {ehLidos && !verLargados ? <h2 className="mb-2 font-revista text-[17px] leading-[1.2] text-ameixa">{g.mes}</h2> : null}
                <ListaDeLivros livros={g.livros} acoesDoLivro={acoesDoLivro} estantesDoLivro={estantesDoLivro} />
              </section>
            ))
          )}
          </Lidos.Provider>
          {emPausa.length ? (
            <section className="mt-10">
              <h2 className="font-revista text-[18px] text-ameixa">dando um tempo</h2>
              <ul className="mt-2 divide-y divide-linha">
                {emPausa.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <Link href={`/livro/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="block w-10 flex-none">
                        <CapaAuto livro={l} className="w-full" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-semibold text-ameixa">{l.titulo}</span>
                        <span className="block truncate text-[12px] text-cinza">{l.autor}</span>
                      </span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => editarLivro({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, genero: l.genero }, { status: "lendo" })}
                      className="min-h-11 flex-none rounded-pill border border-bordo px-4 text-[13px] font-semibold text-bordo hover:bg-bordo/[.05]"
                    >
                      retomar
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
      {janela}
      {novoNome !== null ? (
        <Janela titulo="renomear lista" onFechar={() => setNovoNome(null)}>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (novoNome.trim()) atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, nome: novoNome.trim() } : p)) });
            setNovoNome(null);
          }}>
            <input autoFocus value={novoNome} maxLength={40} onChange={(e) => setNovoNome(e.target.value)} aria-label="novo nome da lista" className="h-11 w-full rounded-[8px] border border-linha bg-transparent px-3 text-[16px] focus:border-bordo focus:outline-none" />
            <button type="submit" className="mt-4 h-11 w-full rounded-full bg-bordo text-[14px] font-semibold text-creme">salvar</button>
          </form>
        </Janela>
      ) : null}
      {excluir === "confirmar" ? (
        <ExcluirEstante
          nome={estante.nome}
          livros={todos}
          onFechar={() => setExcluir("nao")}
          onExcluir={() => {
            setExcluir("feito");
            excluirLista(estante.id);
            router.replace("/listas");
          }}
        />
      ) : null}
      {filtrosAbertos ? (
        <PainelFiltros
          ativos={extrasAtivos}
          onLimpar={() => setExtra({ ordem: "padrao" })}
          onFechar={() => setFiltrosAbertos(false)}
          campos={[
            { rotulo: "Ordenar por", valor: extra.ordem, opcoes: [["padrao", estante.propria ? "Ordem da lista" : "Ordem da estante"], ["recentes", "Mais recentes"], ["antigos", "Mais antigos"], ["titulo", "Título"], ["autor", "Autor"], ["avaliacao", "Avaliação"]], onMudar: (v) => setExtra((e) => ({ ...e, ordem: v })) },
            ...(autoresDaEstante.length > 1 ? [{ rotulo: "Autor", valor: extra.autor ?? "", opcoes: [["", "todos"], ...autoresDaEstante.map((a) => [a, a] as [string, string])] as [string, string][], onMudar: (v: string) => setExtra((e) => ({ ...e, autor: v || undefined })) }] : []),
            ...(todos.some((l) => l.nota) ? [{ rotulo: "Minha avaliação", valor: String(extra.notaMin ?? ""), opcoes: [["", "qualquer"], ["3", "3 ou mais"], ["4", "4 ou mais"], ["4.5", "4,5 ou mais"]] as [string, string][], onMudar: (v: string) => setExtra((e) => ({ ...e, notaMin: v ? Number(v) : undefined })) }] : []),
          ]}
        />
      ) : null}
      </SuaEstante>
    </AppShell>
  );
}

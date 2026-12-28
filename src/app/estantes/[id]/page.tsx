"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { chaveTitulo } from "@/lib/catalogo";
import { leiturasConcluidas, livrosComConclusao } from "@/lib/leituras";
import { Lidos } from "@/components/listas/Lidos";
import { QuemSalvou } from "@/components/listas/QuemSalvou";
import { CabecaDaLista, LivrosDaLista, TitulosDaLista, useModoDaLista } from "@/components/listas/VistaDaLista";
import { dadosBibliograficos } from "@/lib/dados-bibliograficos";
import { Voltar } from "@/components/Voltar";
import { registrarTela } from "@/lib/navegacao";
import Link from "next/link";
import { notFound, useParams, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  GradeDeLivros,
  useFaceSalva,
  ListaDeLivros,
  useVistaSalva,
} from "@/components/estantes/Biblioteca";
import { PrateleirasArrumadas, type Composicao } from "@/components/estantes/Prateleiras";
import { Janela, useAcoesDoLivro } from "@/components/estantes/AcoesDoLivro";
import { FolhaDoLivro } from "@/components/estantes/SegurarLivro";
import { useMeuId } from "@/lib/social";
import { ExcluirEstante } from "@/components/estantes/ExcluirEstante";
import { PainelFiltros } from "@/components/estantes/PainelFiltros";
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
  ESTANTES_DO_ACERVO,
  type EstanteInfo,
} from "@/lib/estantes";
import { excluirLista, adicionarNaLista, tirarDaLista } from "@/lib/listas";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { Vazio, type Gato } from "@/components/ui/Vazio";

/** "todos", um ano ("2025"), "sem-data", "4mais" ou "amei" */
type Filtro = string;

/** a data que vale para o livro nesta estante (nos lidos: só quando terminou) */
function dataDoLivro(l: LivroSalvo) {
  if (l.status === "lido") return l.lidoEm;
  return l.lidoEm ?? l.iniciadoEm ?? l.adicionadoEm;
}

/** quantos livros cabem em cada andar da estante, pela largura da tela */
/** as formas de ver, com as lombadas como uma delas (e não um botão à parte) */
const MODELOS = ["Prateleiras flutuantes","Móvel","Grade","Lista"] as const;
function Miniatura({ modelo }: { modelo: number }) {
 const cores=["#711427","#9A8C41","#C77D7C","#96BFE4","#C17F41","#FBDB91"];
 return <svg aria-hidden viewBox="0 0 90 54" className="w-full h-12">
 {modelo===1&&<><rect x="8" y="3" width="74" height="47" rx="1" fill="#80563C"/><rect x="13" y="8" width="64" height="37" fill="#D5C3AC"/></>}
 {modelo<2?<>{Array.from({length:4},(_,i)=><rect key={i} x={15+i*15} y={13+i%2*4} width="13" height={29-i%2*4} rx="1" fill={cores[i%6]}/>)}<rect x="9" y="42" width="72" height="5" rx="1" fill="#80563C"/></>:modelo===2?Array.from({length:6},(_,i)=><rect key={i} x={22+i%3*17} y={3+Math.floor(i/3)*25} width="14" height="22" rx="1" fill={cores[i]}/>):Array.from({length:3},(_,i)=><g key={i}><rect x="15" y={3+i*17} width="10" height="14" rx="1" fill={cores[i]}/><path d={`M32 ${7+i*17}h40 M32 ${12+i*17}h27`} stroke="currentColor" strokeWidth="1.5"/></g>)}
 </svg>;
}
const MADEIRAS = [["Nogueira","#AC805C","#80563C","#573723"],["Carvalho","#E6C9A5","#C6A17A","#98734E"],["Bordô","#A65560","#711427","#410C17"],["Oliva","#A0A77B","#68704B","#454B32"],["Creme","#FFF2DC","#DCCDB6","#AC9A80"],["Azul","#B6D3EB","#7195B1","#4D708D"],["Rosa","#E5B3BE","#C77D7C","#96545C"],["Ébano","#64605C","#3B3633","#211D1B"]] as const;
type Estrutura = "flutuante" | "movel";
type TamanhoGrade = "grande" | "normal" | "compacta";
type Interior = { movel:boolean; composicoes:Partial<Record<Estrutura,Composicao>>; tamanhoGrade:TamanhoGrade; tituloGrade:boolean; listaCompacta:boolean; agruparMes:boolean };
const PADRAO:Interior = {movel:false,composicoes:{},tamanhoGrade:"normal",tituloGrade:false,listaCompacta:false,agruparMes:true};
const COMPOSICOES = [{id:"capas",nome:"Todas as capas"},{id:"lombadas",nome:"Todas as lombadas"},{id:"mista",nome:"Mista (capas, lombadas e pilhas)"}] as const;
function OpcoesVisuais({ rotulo, opcoes, valor, onChange }: {rotulo:string;opcoes:readonly {id:string;nome:string}[];valor:string;onChange:(v:string)=>void}) {
  return <div role="group" aria-label={rotulo} className="border-t border-linha py-2"><p className="mb-1 px-1 text-xs font-semibold text-cinza">{rotulo}</p>{opcoes.map(o=><button key={o.id} type="button" aria-pressed={valor===o.id} onClick={()=>onChange(o.id)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded-md px-2 text-left text-sm text-ameixa hover:bg-linha/40 aria-pressed:bg-linha/40 aria-pressed:font-semibold">{o.nome}{valor===o.id&&<span aria-hidden className="text-bordo">✓</span>}</button>)}</div>;
}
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

/** A composição da estante mista do protótipo, sem trazer de volta o móvel experimental.
 * A largura de cada livro/pilha determina a quebra de prateleira; nenhum livro é omitido.
 */
/** o que cada estante diz quando ainda não tem livros */
const VAZIAS: Record<string, { gato: Gato; titulo: ReactNode; texto: string }> = {
  "quero-ler": { gato: "poltrona", titulo: <>qual vai ser o <em className="font-accent">próximo?</em></>, texto: "guarde aqui os livros que você não quer esquecer." },
  lendo: { gato: "lendo", titulo: <>nenhuma leitura <em className="font-accent">aberta</em></>, texto: "quando você começar um livro, ele aparece aqui." },
  lidos: { gato: "dormindo", titulo: <>sua história começa <em className="font-accent">aqui</em></>, texto: "os livros que você terminar ficam guardados nesta estante." },
  favoritos: { gato: "poltrona", titulo: <>seus livros do <em className="font-accent">coração</em></>, texto: "toque no coração de um livro para ele vir para cá." },
  "meus-livros": { gato: "espiando", titulo: <>o que tem na sua <em className="font-accent">casa?</em></>, texto: "marque “tenho este livro” na página de um livro para montar esta estante." },
  emprestados: { gato: "passeio", titulo: <>todo mundo em <em className="font-accent">casa</em></>, texto: "quando você emprestar um livro, anote com quem ele está." },
};
const VAZIA_COMUM = { gato: "espiando" as Gato, titulo: <>uma estante novinha em <em className="font-accent">folha</em></>, texto: "coloque o primeiro livro nela." };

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
  const [editandoLista, setEditandoLista] = useState(false);
  const [nomeEd, setNomeEd] = useState("");
  const [vista, setVista] = useVistaSalva();
  const [modoLista, escolherModoLista] = useModoDaLista();
  const meuNome = usePerfil((s) => s.nome);
  const guardarLivro = usePerfil((s) => s.guardarLivro);
  const [face] = useFaceSalva();
  const [interior, setInterior] = useState<Interior>(PADRAO);
  const [herdada,setHerdada] = useState(0);
  const [menuModelos,setMenuModelos] = useState(false);
  const [menuAjustes,setMenuAjustes] = useState(false);
  const [buscar,setBuscar] = useState(false);
  useEffect(()=>{
    setInterior(PADRAO);
    try {
      const p=JSON.parse(localStorage.getItem("bookside-estantes-indice-v1")??"{}");
      setHerdada(p.individuais?.[id]?.madeira??p.madeira??0);
      const v=JSON.parse(localStorage.getItem("bookside-interior-v1:"+id)??"null");
      if(v)setInterior({...PADRAO,movel:!!v.movel,composicoes: v.composicoes ?? {},tamanhoGrade:["grande","normal","compacta"].includes(v.tamanhoGrade)?v.tamanhoGrade:"normal",tituloGrade:!!v.tituloGrade,listaCompacta:!!v.listaCompacta,agruparMes:v.agruparMes!==false});
    } catch {}
  },[id]);
  const salvarInterior=(p:Interior)=>{setInterior(p);try{localStorage.setItem("bookside-interior-v1:"+id,JSON.stringify(p));}catch{}};
  useEffect(()=>{if(vista==="leque")setVista("estante");},[vista,setVista]);
  const estrutura: Estrutura = interior.movel ? "movel" : "flutuante";
  const escolha = interior.composicoes[estrutura];
  const composicao: Composicao = escolha==="capas" || escolha==="lombadas" || escolha==="mista" ? escolha : (face==="lombadas"?"mista":"capas");
  const material=MADEIRAS[herdada]??MADEIRAS[0];
  const [extra, setExtra] = useState<{ ordem: string; autor?: string; notaMin?: number }>({ ordem: "padrao" });
  const [filtrosAbertos, setFiltrosAbertos] = useState(false);
  const { acoesDoLivro, estantesDoLivro, janela } = useAcoesDoLivro();
  const [segurado, setSegurado] = useState<LivroSalvo | null>(null);
  const medidas = usePorAndar(composicao==="capas"?"capas":"lombadas");
  const alturaCapa=medidas.alturaCapa;
  const [filtro, setFiltro] = useState<Filtro>("todos");
  useEffect(() => {
    const valor = new URLSearchParams(window.location.search).get("filtro") ?? "todos";
    setFiltro(/^(?:\d{4}|todos|amei|4mais|sem-data|abandonados)$/.test(valor) ? valor : "todos");
  }, [id]);
  const mudarFiltro = (valor: Filtro) => {
    setFiltro(valor);
    const url = new URL(window.location.href);
    if (valor === "todos") url.searchParams.delete("filtro"); else url.searchParams.set("filtro", valor);
    window.history.replaceState(null, "", url.pathname + url.search);
    registrarTela(url.pathname + url.search);
  };
  const [busca, setBusca] = useState("");
  const [adicionados, setAdicionados] = useState(0);
  /** tirando livros da lista; "saiu" guarda o último, para desfazer */
  const [editando, setEditando] = useState(false);
  const [saiu, setSaiu] = useState<LivroSalvo | null>(null);
  useEffect(() => {
    const n = Number(new URLSearchParams(window.location.search).get("adicionados"));
    if (n > 0) {
      setAdicionados(n);
      const url = new URL(window.location.href); url.searchParams.delete("adicionados");
      window.history.replaceState(null, "", url.pathname + url.search);
    }
  }, []);

  if (!hidratado || excluir === "feito") return <AppShell aba="estantes" className="casca-estantes"><Carregamento painel texto="abrindo a estante…" forma="estante"/></AppShell>;
  // além das estantes, "todos os livros" e "meus favoritos" também abrem aqui
  const etiqueta = { fundo: "#692536", texto: "#F6F0E5" };
  const estante: EstanteInfo | undefined =
    id === "todos"
      ? { id: "todos", nome: "todos os livros", etiqueta }
      : id === "favoritos"
        ? { id: "favoritos", nome: "favoritos", etiqueta }
        : [...todasAsEstantes(proprias ?? []), ...ESTANTES_DO_ACERVO].find((e) => e.id === id);
  if (!estante) notFound();
  const ehLidos = estante.status === "lido";

  const todos =
    estante.id === "todos"
      ? [...livros].sort((a, b) => (b.adicionadoEm ?? "").localeCompare(a.adicionadoEm ?? ""))
      : estante.id === "favoritos"
        ? livros.filter(l => !!l.amei || (idsFavoritos ?? []).includes(l.id))
        : livrosDaEstante(estante, livros);
  // os anos que aparecem na estante, do mais recente ao mais antigo
  const conclusoes = ehLidos ? leiturasConcluidas(livros) : todos;
  const anos = [
    ...new Set(
      conclusoes
        .map((l) => dataDoLivro(l)?.slice(0, 4))
        .filter((a): a is string => !!a && /^\d{4}$/.test(a)),
    ),
  ].sort((a, b) => b.localeCompare(a));
  if (!ehLidos && !anos.length) anos.push(String(new Date().getFullYear()));
  const temSemData = conclusoes.some((l) => !dataDoLivro(l));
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
  const livrosDoFiltro = ehLidos && (/^\d{4}$/.test(filtro) || filtro === "sem-data") ? livrosComConclusao(livros, filtro) : todos;
  const filtrada = (verLargados ? largados : livrosDoFiltro).filter((l) => {
    if (
      termo &&
      !`${tituloLimpo(l.titulo)} ${l.autor}`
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
    if (filtro === "amei") return !!l.amei || (idsFavoritos ?? []).includes(l.id);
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
              : (extra.ordem === "recentes" || (extra.ordem === "padrao" && ehLidos))
                ? (dataDoLivro(b) ?? "").localeCompare(dataDoLivro(a) ?? "")
                : 0,
    );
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
  const modelo = vista==="grade"?2:vista==="lista"?3:interior.movel?1:0;
  const escolherModelo=(i:number)=>{
    if(i<2)salvarInterior({...interior,movel:i===1});
    setVista(i===2?"grade":i===3?"lista":"estante");
    setMenuModelos(false);
  };
  return (
    <AppShell aba={estante.propria ? "listas" : "estantes"} className="casca-estantes">
      <SuaEstante>
      <AvisoRemovido />
      <div className={`flex flex-1 flex-col ${estante.propria ? "" : "largura-app lg:bg-jornal lg:px-16 lg:pt-10"}`}>
        {estante.propria ? (
          <CabecaDaLista
            livros={todos.length ? todos : null}
            esquerda={<Voltar padrao="/listas?ver=suas" className="flex min-h-11 items-center px-2 text-[15px] font-bold text-bordo" />}
            direita={<button type="button" onClick={() => { setNomeEd(estante.nome); setEditandoLista(true); }} className="min-h-11 px-3 text-[15px] font-bold text-bordo">editar</button>}
          >
            {todos.length ? <TitulosDaLista nome={estante.nome} criador={meuNome || "você"} total={todos.length} /> : <div className="px-6 text-center"><h1 className="font-revista text-[29px] leading-[1.08]">{estante.nome}</h1></div>}
            {adicionados ? <p role="status" className="mt-3 text-[13px] text-oliva">{adicionados === 1 ? "Livro adicionado à sua lista." : "Livros adicionados à sua lista."}</p> : null}
            {editando ? (
              <button type="button" aria-pressed onClick={() => { setEditando(false); setSaiu(null); }} className="mt-4 min-h-11 rounded-full border border-bordo bg-bordo px-8 text-[15px] font-bold text-creme">pronto</button>
            ) : (
              <Link href={`/estantes/${estante.id}/adicionar`} className="mt-4 inline-flex min-h-11 items-center gap-1 rounded-full border border-bordo bg-bordo px-8 text-[15px] font-bold text-creme"><span aria-hidden className="text-[16px] leading-none">+</span> adicionar livro</Link>
            )}
            {estante.propria.publica && eu ? <div className="[&_p]:justify-center"><QuemSalvou dono={eu} estante={estante.id} /></div> : null}
          </CabecaDaLista>
        ) : null}
        {estante.propria ? null : (<>
        <header className="flex items-center gap-2 px-4 pt-3 lg:px-0 lg:pt-0">
          <Voltar padrao={estante.propria ? "/listas?ver=suas" : "/estantes"} className="-ml-2 grid size-11 flex-none place-items-center text-bordo">
            <span className="sr-only">voltar</span>
            <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </Voltar>
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-medium text-[28px] -my-1 py-1 leading-tight text-ameixa lg:text-[28px]">{estante.nome}</h1>
            <span className="block text-[13px] text-cinza">
              {todos.length} {todos.length === 1 ? "livro" : "livros"}
            </span>
          </div>
          <Link
            href={estante.id === "favoritos" ? "/perfil/favoritos" : estante.id === "todos" ? "/buscar" : estante.propria ? `/estantes/${estante.id}/adicionar` : `/buscar?estante=${estante.id}`}
            aria-label={estante.id === "favoritos" ? "escolher destaques do perfil" : `adicionar livro em ${estante.nome}`}
            className="flex h-9 flex-none items-center gap-1 rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme hover:bg-bordo-suave"
          >
            <span aria-hidden className="text-[16px] leading-none">+</span>
            <span className="sm:hidden">{estante.id === "favoritos" ? "destaques" : "livro"}</span>
            <span className="hidden sm:inline">{estante.id === "favoritos" ? "destaques do perfil" : "adicionar livro"}</span>
          </Link>
          {estante.propria ? (
            <button type="button" aria-label="editar lista" title="editar lista" onClick={() => { setNomeEd(estante.nome); setEditandoLista(true); }} className="grid size-9 flex-none place-items-center rounded-full border border-bordo/30 text-bordo">
              <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>
            </button>
          ) : null}
        </header>
        {editando ? (
          <div className="flex justify-end px-4 lg:px-0">
            <button type="button" aria-pressed onClick={() => { setEditando(false); setSaiu(null); }} className="min-h-9 flex-none text-[13px] font-bold text-bordo">pronto</button>
          </div>
        ) : null}


        <div className={`relative z-30 mt-3 px-4 lg:px-0 ${editando ? "hidden" : ""}`}>
          {adicionados ? (
            <p role="status" className="mb-2 text-[13px] text-oliva">
              {adicionados === 1 ? "Livro adicionado à sua lista." : "Livros adicionados à sua lista."}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            {(ehLidos||estante.id==="favoritos"||todos.some(l=>l.amei||idsFavoritos.includes(l.id)))&&<select aria-label="Filtrar livros" value={filtro} onChange={e=>mudarFiltro(e.target.value)} className="min-h-10 max-w-[55%] bg-transparent text-sm text-bordo">
              <option value="todos">Todos os anos</option>
              {anos.map(a=><option key={a} value={a}>{a}</option>)}
              {temSemData&&(ehLidos||estante.id==="favoritos")&&<option value="sem-data">Sem data</option>}
              {ehLidos&&<option value="4mais">Nota 4 ou mais</option>}
              {estante.id!=="favoritos"&&todos.some(l=>l.amei||idsFavoritos.includes(l.id))&&<option value="amei">Favoritos</option>}
              {!!largados.length&&<option value="abandonados">Abandonados</option>}
            </select>}
            <div className="flex-1"/>
            {todos.length>4&&<button type="button" aria-label="Buscar" aria-expanded={buscar} onClick={()=>{setBuscar(v=>!v);setBusca("");}} className="grid size-10 place-items-center text-bordo"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></svg></button>}
            {todos.length>1&&<button type="button" aria-label="Filtrar e ordenar livros" title="Filtrar e ordenar" onClick={()=>{setMenuAjustes(false);setMenuModelos(false);setFiltrosAbertos(true);}} className="relative grid size-10 place-items-center text-bordo"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16l-6 7v6l-4 2v-8z"/></svg>{extrasAtivos>0&&<span className="absolute right-0 top-0 text-xs">{extrasAtivos}</span>}</button>}
            <button type="button" aria-label="Ajustes da visualização" title="Ajustes da visualização" aria-expanded={menuAjustes} onClick={()=>{setMenuModelos(false);setMenuAjustes(v=>!v);}} className="grid size-10 place-items-center text-bordo"><svg aria-hidden width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="var(--color-papel)"/><circle cx="16" cy="12" r="2" fill="var(--color-papel)"/><circle cx="10" cy="18" r="2" fill="var(--color-papel)"/></svg></button>
            <button type="button" aria-label="Visualização" aria-expanded={menuModelos} onClick={()=>{setMenuAjustes(false);setMenuModelos(v=>!v);}} className="grid size-10 place-items-center text-bordo"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="6" rx="1"/><rect x="14" y="14" width="7" height="6" rx="1"/></svg></button>
          </div>
          {buscar&&<input autoFocus value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Buscar nesta estante" className="mt-2 w-full rounded-md border border-campo bg-transparent p-2 text-sm"/>}
          {menuModelos&&<div className="absolute right-4 top-full z-40 grid w-[min(300px,90vw)] grid-cols-2 gap-1 rounded-lg border border-linha bg-papel p-2 shadow-lg lg:right-0">{MODELOS.map((nome,i)=><button type="button" key={nome} aria-pressed={modelo===i} onClick={()=>escolherModelo(i)} className="rounded-md p-1 text-xs text-bordo aria-pressed:bg-linha/60"><Miniatura modelo={i}/>{nome}</button>)}</div>}
          {menuAjustes&&<div className="absolute right-4 top-full z-40 w-[min(290px,90vw)] rounded-lg border border-linha bg-papel p-2 shadow-lg lg:right-0">
            <div className="flex min-h-10 items-center justify-between px-1"><p className="text-sm font-semibold text-bordo">{MODELOS[modelo]}</p><button type="button" aria-label="Fechar ajustes" onClick={()=>setMenuAjustes(false)} className="grid size-9 place-items-center text-bordo">×</button></div>
            {modelo<2?<OpcoesVisuais rotulo="Composição dos livros" opcoes={COMPOSICOES} valor={composicao} onChange={v=>salvarInterior({...interior,composicoes:{...interior.composicoes,[estrutura]:v as Composicao}})}/>:modelo===2?<><OpcoesVisuais rotulo="Tamanho das capas" opcoes={[{id:"grande",nome:"Grande"},{id:"normal",nome:"Normal"},{id:"compacta",nome:"Compacta"}]} valor={interior.tamanhoGrade} onChange={v=>salvarInterior({...interior,tamanhoGrade:v as TamanhoGrade})}/><label className="flex min-h-11 items-center justify-between gap-2 border-t border-linha px-1 text-sm"><span>Mostrar títulos</span><input type="checkbox" checked={interior.tituloGrade} onChange={e=>salvarInterior({...interior,tituloGrade:e.target.checked})} className="size-4 accent-bordo"/></label></>:<><OpcoesVisuais rotulo="Densidade da lista" opcoes={[{id:"detalhada",nome:"Detalhada"},{id:"compacta",nome:"Compacta"}]} valor={interior.listaCompacta?"compacta":"detalhada"} onChange={v=>salvarInterior({...interior,listaCompacta:v==="compacta"})}/>{ehLidos&&<label className="flex min-h-11 items-center justify-between gap-2 border-t border-linha px-1 text-sm"><span>Agrupar por mês</span><input type="checkbox" checked={interior.agruparMes} onChange={e=>salvarInterior({...interior,agruparMes:e.target.checked})} className="size-4 accent-bordo"/></label>}</>}
          </div>}

        </div>
        </>)}
        {estante.propria && !editando && lista.length > 0 ? (
          <LivrosDaLista livros={lista} lidos={lidos ?? new Set()} guardados={new Set(livros.map((l) => chaveTitulo(l.titulo)))} aoGuardar={(b) => guardarLivro({ ...dadosBibliograficos(b), status: "quero" })} modo={modoLista} aoMudarModo={escolherModoLista} />
        ) : (
        <div className="flex-1 px-6 pt-4 pb-8 lg:px-0 lg:pt-8 mx-auto w-full" style={estante.propria ? { maxWidth: 680 } : undefined}>
          {verLargados ? <p className="mb-4 text-[13px] text-cinza">começou e não terminou. não contam nos lidos nem na meta.</p> : null}
          <Lidos.Provider value={lidos}>
          {editando && estante.propria ? (
            <>
              <p role="status" className="mb-3 flex min-h-9 items-center gap-2 text-[13px] text-cinza">
                {saiu ? <>“{tituloLimpo(saiu.titulo)}” saiu da lista. <button type="button" onClick={() => { adicionarNaLista(estante.id, [saiu]); setSaiu(null); }} className="min-h-9 font-bold text-bordo">desfazer</button></> : "use as setas para ordenar e o × para tirar da lista."}
              </p>
              <ul className="grid grid-cols-3 gap-x-3 gap-y-4 sm:grid-cols-5 lg:grid-cols-7">
                {todos.map((l, i) => (
                  <li key={l.id} className="relative flex flex-col">
                    <CapaAuto livro={l} className="w-full [&>span:last-child]:hidden" />
                    <p className="mt-1 line-clamp-2 flex-1 text-[12px] leading-tight">{tituloLimpo(l.titulo)}</p>
                    <div className="mt-1 flex justify-between">
                      {([[-1, "‹", "antes"], [1, "›", "depois"]] as const).map(([passo, seta, para]) => (
                        <button key={passo} type="button" aria-label={`mover ${tituloLimpo(l.titulo)} para ${para}`} disabled={passo < 0 ? i === 0 : i === todos.length - 1} onClick={() => mover(i, passo)} className="grid h-9 w-[46%] place-items-center rounded-full border border-linha text-[17px] leading-none text-bordo disabled:opacity-30">{seta}</button>
                      ))}
                    </div>
                    <button type="button" aria-label={`tirar ${tituloLimpo(l.titulo)} da lista`} onClick={() => { tirarDaLista(estante.id, l); setSaiu(l); }} className="absolute -top-3 -right-3 grid size-11 place-items-center">
                      <span aria-hidden className="grid size-7 place-items-center rounded-full bg-bordo text-[17px] leading-none text-creme shadow-md">×</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : lista.length === 0 && emPausa.length ? (
            <p className="pt-2 text-[15px] text-cinza">nada em andamento agora.</p>
          ) : lista.length === 0 ? (
            todos.length ? (
              <Vazio gato="passeio" titulo={<>nenhum livro com esse <em className="font-accent">filtro</em></>} texto="tire um filtro para ver mais." />
            ) : (
              <Vazio {...(VAZIAS[estante.id] ?? VAZIA_COMUM)}>
                <BotaoLink
                  href={estante.propria ? `/estantes/${estante.id}/adicionar` : `/buscar?estante=${estante.id}`}
                  className="mx-auto !h-11 min-w-[220px] !text-sm"
                >
                  buscar um livro
                </BotaoLink>
                {estante.id === "quero-ler" || estante.id === "meus-livros" ? <Link href="/estantes/importar?foto=1" className="inline-flex min-h-11 items-center px-3 text-[15px] font-semibold text-bordo">ou fotografe a sua estante</Link> : null}
              </Vazio>
            )
          ) : vista === "estante" || vista === "leque" ? (
            <div className={interior.movel?"border-[7px] rounded-sm pt-3":""} style={interior.movel?{borderColor:material[2],background:material[3],boxShadow:"inset 0 4px 16px #00000035"}:undefined}>
              <PrateleirasArrumadas aoSegurar={setSegurado} livros={lista} altura={alturaCapa} acabamento={[material[1],material[2],material[3]]} composicao={composicao} movel={interior.movel}/>
            </div>
          ) : vista === "grade" ? (
            <GradeDeLivros aoSegurar={setSegurado} livros={lista} tamanho={interior.tamanhoGrade} mostrarTitulo={interior.tituloGrade} />
          ) : (
            (ehLidos && interior.agruparMes ? grupos : [{mes:"",livros:lista}]).map((g, gi) => (
              <section key={g.mes} className={gi ? "mt-8" : ""}>
                {ehLidos && interior.agruparMes && !verLargados ? <h2 className="mb-2 font-revista text-[17px] leading-[1.2] text-ameixa">{g.mes}</h2> : null}
                <ListaDeLivros livros={g.livros} acoesDoLivro={acoesDoLivro} estantesDoLivro={estantesDoLivro} compacta={interior.listaCompacta}/>
              </section>
            ))
          )}
          </Lidos.Provider>
          {emPausa.length ? (
            <section className="mt-10">
              <h2 className="font-revista text-[17px] text-ameixa">dando um tempo</h2>
              <ul className="mt-2 divide-y divide-linha">
                {emPausa.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 py-3">
                    <Link href={`/livro/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="block w-10 flex-none">
                        <CapaAuto livro={l} className="w-full" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[15px] font-semibold text-ameixa">{tituloLimpo(l.titulo)}</span>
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
        )}
      </div>
      {janela}
      {segurado ? <FolhaDoLivro livro={livros.find(l => l.id === segurado.id) ?? segurado} acoes={acoesDoLivro(segurado)} onFechar={() => setSegurado(null)} /> : null}
      {editandoLista && estante.propria ? (
        <Janela titulo="editar lista" onFechar={() => { if (nomeEd.trim() && nomeEd.trim() !== estante.nome) atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, nome: nomeEd.trim() } : p)) }); setEditandoLista(false); }}>
          <label className="block text-[13px] font-semibold text-ameixa">nome
            <input value={nomeEd} maxLength={40} onChange={(e) => setNomeEd(e.target.value)} onBlur={() => { if (nomeEd.trim() && nomeEd.trim() !== estante.nome) atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, nome: nomeEd.trim() } : p)) }); }} aria-label="nome da lista" className="mt-1 h-11 w-full rounded-[8px] border border-campo bg-transparent px-3 text-[16px] font-normal focus:border-bordo focus:outline-none" />
          </label>
          <div className="mt-3 divide-y divide-linha border-t border-linha text-[15px] font-medium text-bordo">
            <button type="button" className="flex min-h-12 w-full items-center justify-between text-left" onClick={() => atualizar({ estantesProprias: (proprias ?? []).map((p) => (p.id === estante.id ? { ...p, publica: !p.publica } : p)) })}>
              <span>{estante.propria.publica ? "lista pública" : "lista privada"}</span><span className="text-[13px] text-cinza">{estante.propria.publica ? "deixar privada" : "deixar pública"}</span>
            </button>
            {estante.propria.publica && eu ? <Link className="flex min-h-12 items-center" href={`/listas/ver?criador=${eu}&estante=${encodeURIComponent(estante.id)}`}>ver como os outros veem</Link> : null}
            {todos.length ? <button type="button" className="flex min-h-12 w-full items-center text-left" onClick={() => { setEditandoLista(false); setEditando(true); setSaiu(null); }}>organizar e tirar livros</button> : null}
            <button type="button" className="flex min-h-12 w-full items-center text-left text-erro" onClick={() => { setEditandoLista(false); setExcluir("confirmar"); }}>excluir lista</button>
          </div>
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
            router.replace("/listas?ver=suas");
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


"use client";

import { PerguntaOcultos, EscolhaOcultos, useContarOcultos } from "@/components/livro/ContarOcultos";
import { Conta } from "@/components/Conta";
import { metaDoAno } from "@/lib/meta-anual";
import { BannerAno } from "@/components/retrospectiva/BannerAno";
import { usePreparoDoAno } from "@/lib/anos-de-publicacao";
import { diaDaData } from "@/lib/datas";
import Link from "next/link";
import { MinhaEstrela } from "@/components/numeros/MinhaEstrela";
import { useModoEscuro } from "@/components/Aparencia";
import { paletaDe, type IdCor } from "@/components/compartilhar/paletas";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { SeloIlustrado } from "@/components/desafios/SeloIlustrado";
import { corDoLivro } from "@/lib/cores";
import { meusDesafios, type Desafio } from "@/lib/desafios";
import { autoresDoLivro, MESES } from "@/lib/jornada";
import { chaveDoMes, estadoDaEdicao, lerChave, livrosDoMes, mesesComLeitura } from "@/lib/journal";
import { leiturasConcluidas } from "@/lib/leituras";
import { paisesDasAutoras, type Pais } from "@/lib/nacionalidade";
import { useClassificacoes } from "@/lib/generos";
import { calcularNumeros, generoDoLivro, numero, type Numeros } from "@/lib/numeros";
import { visiveis } from "@/lib/ocultos";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";
import { Titulo } from "@/components/ui/Titulo";
import { MenuSecoes } from "@/components/ui/MenuSecoes";
import { Compartilhar } from "./Compartilhar";
import { Corrigir } from "./Corrigir";
import { DetalhePaises, marcantesDoAno, type GeneroLido, type PaisLido } from "./Detalhes";
import { DetalheAno, DetalheFormatos, DetalheGeneros, DetalheMarcantes, DetalheMeses } from "./Composicoes";
import { Capas, contar, Estrela, juntar, mesDe, tituloLimpo } from "./Pecas";
import { EstanteDoAno } from "./EstanteDoAno";
import { SemPaginas } from "./SemPaginas";
import css from "./Jornada.module.css";

/*
 * A jornada: o total, a meta e as capas ficam no mesmo cartão; os outros dados
 * vêm em blocos que acompanham o tema do perfil. Tocar num bloco faz a cor do
 * assunto crescer até tomar a tela, com o detalhe dentro; no pé aparece o
 * próximo. Assunto sem dado não aparece.
 */

type Id = "favoritados" | "ano" | "meses" | "generos" | "marcantes" | "paises" | "formatos";
type AbaJornada = "ano" | "ritmo" | "memorias";
const ABAS_JORNADA = [{ id: "ano", nome: "meu ano" }, { id: "ritmo", nome: "meu ritmo" }, { id: "memorias", nome: "memórias" }] as const;
const ROTULOS: Record<Id, string> = { favoritados: "favoritados do ano", ano: "livros do ano", meses: "mês a mês", generos: "gêneros e autoria", marcantes: "livros marcantes", paises: "nacionalidades", formatos: "formatos de leitura" };
const ICONES: Record<Exclude<Id, "ano"> | "desafios" | "caderno" | "calendario", string> = {
  meses: "M4 19v-5m5 5V9m6 10V5m5 14V11",
  generos: "M12 5v15M3 4h4a5 5 0 0 1 5 3 5 5 0 0 1 5-3h4v15h-4a5 5 0 0 0-5 2 5 5 0 0 0-5-2H3z",
  favoritados: "M20.8 8.5c0 4.5-8.8 10.5-8.8 10.5S3.2 13 3.2 8.5a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z",
  marcantes: "M20.8 8.5c0 4.5-8.8 10.5-8.8 10.5S3.2 13 3.2 8.5a4.8 4.8 0 0 1 8.8-2.6 4.8 4.8 0 0 1 8.8 2.6Z",
  paises: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z",
  formatos: "M3 14v-2a9 9 0 0 1 18 0v2m-18 0h4v7H5a2 2 0 0 1-2-2zm18 0h-4v7h2a2 2 0 0 0 2-2z",
  desafios: "M8 14l-2 7 6-3 6 3-2-7M18 9a6 6 0 1 1-12 0 6 6 0 0 1 12 0Z",
  caderno: "M6 3h13a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6zM9 3v18M3 7h3M3 12h3M3 17h3",
  calendario: "M4 6h16v15H4zM8 3v6M16 3v6M4 11h16M8 15h2m4 0h2",
};
function IconeJornada({ id }: { id: keyof typeof ICONES }) {
  return <svg aria-hidden viewBox="0 0 24 24" className="size-[21px] flex-none text-[var(--j-acc)]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONES[id]} /></svg>;
}
function SetaJornada() {
  return <svg aria-hidden viewBox="0 0 24 24" className="size-4 flex-none text-[var(--j-sec)]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>;
}
const CARTAO_JORNADA = (id: string) => `mt-3 flex min-h-[64px] w-full min-w-0 items-center gap-3 rounded-[16px] px-4 py-3 text-left ${css.bloquinho} ${css[id] ?? ""}`;
const LINHA_JORNADA = "flex min-h-[60px] w-full min-w-0 items-center gap-3 border-b border-[var(--j-linha)] py-3 text-left transition-colors hover:bg-[var(--j-card)]";
const CORES_REVISTAS: IdCor[] = ["azul", "oliva", "areia", "amarelo"];

function MemoriasDaJornada({ ano, atual, total, livros, meses }: { ano: number; atual: number; total: number; livros: LivroSalvo[]; meses: string[] }) {
  const edicoes = usePerfil((s) => s.edicoes);
  const escuro = useModoEscuro();
  const revistas = meses.filter((m) => m.startsWith(String(ano)));
  const { pronto } = usePreparoDoAno(ano, true);
  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-x-5 lg:gap-y-6">
      {pronto ? <BannerAno href={`/retrospectivas/${ano}`} inicio={`seu ${ano}`} rotulo={ano === atual ? "ver retrospectiva · até agora" : "ver retrospectiva"} className="min-h-[72px] self-start lg:hidden" /> : null}
      {pronto ? <Link href={`/retrospectivas/${ano}`} className="group relative hidden min-h-[158px] min-w-0 flex-col justify-between overflow-hidden rounded-[16px] bg-[#232b48] p-6 text-[#f6f0e5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f1dfa0] lg:col-start-1 lg:row-start-1 lg:flex">
        <Estrela cor="#f1dfa0" className="pointer-events-none absolute -right-8 -top-8 size-[200px] opacity-[.12]" />
        <span aria-hidden className="pointer-events-none absolute inset-0">
          {[[78,48],[91,74],[55,10],[92,29],[67,85],[37,69]].map(([x,y],i) => <span key={i} className="absolute rounded-full bg-[#f1dfa0]" style={{left:`${x}%`,top:`${y}%`,width:i%2?2:4,height:i%2?2:4,opacity:.45}} />)}
        </span>
        <span className="relative flex items-center gap-2 text-[13px] text-[#f1dfa0]"><Estrela className="size-4 shrink-0" /> Retrospectiva {ano === atual ? "· até agora" : ano}</span>
        <span className="relative my-2 block font-revista text-[clamp(29px,3.6vw,42px)] leading-[1.08] tracking-tight">seu {ano} <i className="text-[#f1dfa0]">em livros.</i></span>
        <span className="relative flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] text-[#f6f0e5]/85">{contar(total)}</span>
          <span className="flex items-center gap-2 text-[13px] font-semibold text-[#f1dfa0]">ver retrospectiva <span aria-hidden className="grid size-9 place-items-center rounded-full bg-[#f1dfa0] text-[20px] text-[#232b48] transition-transform group-hover:translate-x-0.5">→</span></span>
        </span>
      </Link> : null}
      <section aria-label="revistas literárias" className="min-w-0 lg:col-span-2 lg:row-start-2">
        <div className="mb-3 flex items-center justify-between gap-2 lg:mb-3">
          <h2 className="text-[17px] font-semibold text-[var(--j-texto)] lg:text-[20px]">revistas literárias</h2>
          <Link href={`/journal?ano=${ano}`} className="flex min-h-11 shrink-0 items-center gap-1 text-[13px] font-semibold text-[var(--j-acc)]">ver todas <SetaJornada /></Link>
        </div>
        {revistas.length ? <ul className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-5 lg:gap-4">
          {revistas.map((chave, i) => {
            const e = lerChave(chave)!;
            const previa = estadoDaEdicao(chave) === "previa";
            const todos = (!previa && edicoes?.[chave]?.livros) || livrosDoMes(livros, chave);
            const lidos = todos.filter((l) => l.concluido);
            const pal = paletaDe(CORES_REVISTAS[e.mes % CORES_REVISTAS.length], escuro ? "escuro" : "claro");
            return <li key={chave} className={`min-w-0 ${i >= 3 ? "hidden lg:list-item" : ""}`}>
              <Link href={`/retrospectivas/${chave}`} className="group flex aspect-[3/4] min-h-[116px] max-h-[220px] flex-col justify-between overflow-hidden rounded-md p-3 pb-0 sm:p-3 sm:pb-0 lg:max-h-none lg:rounded-[12px] lg:p-4 lg:shadow-[0_6px_16px_-10px_#2b142066] lg:transition-transform lg:hover:-translate-y-1 lg:focus-visible:-translate-y-1" style={{ background: pal.fundo, color: pal.texto }}>
                <span className="text-[11px] font-semibold">bookside</span>
                <span className="min-w-0">
                  <span className="block break-words font-revista text-[clamp(13px,4vw,23px)] leading-tight italic lg:text-[22px]">{e.nome}</span>
                  <span className="block text-[11px] opacity-80">{previa ? "prévia" : contar(lidos.length)}</span>
                </span>
                <span aria-hidden className="flex min-h-6 items-end -mb-3 lg:mb-0 lg:justify-start">
                  {(lidos.length ? lidos : todos).filter((l) => !livros.some((x) => x.id === l.id && x.oculto)).slice(0, 3).map((l, i) => <CapaLivro key={`${l.id}-${i}`} titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={corDoLivro(l.id)} className={`w-[38%] shrink-0 lg:w-[35%] ${i ? "-ml-2 lg:-ml-2" : ""}`} />)}
                </span>
              </Link>
            </li>;
          })}
        </ul> : <p className="py-4 text-sm text-[var(--j-sec)]">Nenhuma edição registrada neste ano.</p>}
      </section>
      <Link href={`/caderno?ano=${ano}`} className="group relative block min-h-[132px] overflow-hidden rounded-[24px] bg-[linear-gradient(150deg,#BFC8EE,#E6EAFA)] px-5 py-4 text-[#4d1526] shadow-[0_10px_22px_-14px_rgba(89,23,42,.55)] transition-transform active:scale-[.985] motion-reduce:transition-none lg:col-start-2 lg:row-start-1 lg:min-h-[158px] lg:rounded-[16px] lg:px-5 lg:py-5">
        <span aria-hidden className="pointer-events-none absolute -bottom-10 -left-8 size-32 rounded-full bg-white/25" />
        <span className="relative block max-w-[56%]">
          <span className="block text-[11px] font-bold tracking-[.12em] uppercase opacity-70">suas anotações</span>
          <span className="mt-1 block font-revista text-[28px] leading-[1.05] italic">meu caderninho</span>
          <span className="mt-2 block text-[13px] leading-snug opacity-85">rejeite a modernidade, abrace a tradição</span>
          <span className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#75132C] px-4 text-[13px] font-semibold text-[#FBF2E6] transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none">abrir <span aria-hidden className="text-[16px] leading-none">›</span></span>
        </span>
        <span aria-hidden className="absolute top-4 right-5 bottom-[-18px] w-[132px]">
          {[["mês", "#C9D0EE", 10], ["lidos", "#F4B8C6", 46], ["quero ler", "#D4DC8C", 82]].map(([t, c, y]) => (
            <span key={t as string} className="absolute -right-[7px] flex h-[34px] w-[20px] items-center justify-center rounded-r-[4px] text-[11px] font-semibold [writing-mode:vertical-rl]" style={{ top: y as number, background: c as string, boxShadow: "1px 2px 3px #2a0b1535" }}>{t}</span>
          ))}
          <span className="absolute inset-y-0 right-[6px] left-0 z-[1] rotate-[4deg] rounded-[4px_9px_9px_4px] bg-[#75132C] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.07)_0_2px,transparent_2px_9px)] shadow-[0_14px_20px_-10px_rgba(40,10,25,.7)] transition-transform duration-300 group-hover:rotate-[2deg] motion-reduce:transition-none">
            <span className="absolute top-3 bottom-3 -left-[6px] w-[11px] bg-[radial-gradient(circle,#2f2a27_0_2px,#C9A24B_2.4px_3.4px,transparent_3.8px)] bg-[length:11px_14px]" />
            <span className="font-accent absolute inset-x-3 top-7 bg-[#F6F0E5] px-2 py-3 text-center text-[11px] leading-tight text-[#75132C] italic shadow-sm outline outline-1 -outline-offset-4 outline-[#75132C]/40">meu caderninho<b className="font-revista mt-1 block text-[20px] leading-none font-light not-italic">{ano}</b></span>
          </span>
        </span>
      </Link>
    </div>
  );
}
/** o título da tela aberta no padrão do app: o fim em itálico com serifa, na cor de destaque */
const DESTAQUES = ["a mês", "e autoria", "marcaram", "de ler", "ano", "leu"];
function tituloComDestaque(t: string) {
  const d = DESTAQUES.find((x) => t.endsWith(x)) ?? t.split(" ").at(-1)!;
  return <>{t.slice(0, t.length - d.length)}<i className="font-normal text-[var(--acento)]" style={{ fontFamily: "var(--font-fraunces), Georgia, serif" }}>{d}</i></>;
}

type Faixa = { id: Id; categoria: string; titulo: string; sub: string; tela: string; visual?: ReactNode; detalhe: ReactNode };
type Aberta = { id: Id; recorte: string; seguindo?: boolean; fechando?: boolean };

/** Capas inteiras, em uma fileira rolável, sem limitar a coleção nem sobrepor livros. */
function CapasDoAno({ livros }: { livros: LivroSalvo[] }) {
  return (
    <ul aria-label="Livros lidos no ano" data-jornada-capas className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1 [scrollbar-width:thin] lg:gap-3">
      {livros.map((l, i) => (
        <li key={`${l.id}-${i}`} className="w-[clamp(52px,15vw,72px)] flex-none lg:w-[84px]">
          <Link href={`/livro/${l.id}`} title={tituloLimpo(l.titulo)} aria-label={tituloLimpo(l.titulo)} className="block w-full rounded-sm focus-visible:outline-offset-2">
            <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} oculto={l.oculto} cor={corDoLivro(l.id)} className="w-full" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ProgressoAnual({ total, meta }: { total: number; meta: number }) {
  const pct = Math.min(100, Math.max(0, Math.floor(total * 100 / meta)));
  return <span aria-hidden className="relative grid size-[62px] flex-none place-items-center lg:size-[76px]">
    <svg viewBox="0 0 64 64" className="absolute inset-0 size-full -rotate-90" fill="none">
      <circle cx="32" cy="32" r="27" stroke="currentColor" strokeOpacity=".16" strokeWidth="4" />
      <circle cx="32" cy="32" r="27" stroke="currentColor" strokeWidth="4" strokeLinecap="round" pathLength="100" strokeDasharray={`${pct} 100`} strokeOpacity={pct ? 1 : 0} />
    </svg>
    <span className="text-[12px] font-semibold tabular-nums lg:text-[15px]">{pct}%</span>
  </span>;
}

const CORES_DOS_GENEROS = ["#b0526b", "#8297d1", "#e3c766", "#9aa648"];

/** os países de quem escreveu os livros; null enquanto consulta */
function usePaises(lidos: LivroSalvo[]): PaisLido[] | null {
  const chave = [...new Set(lidos.map((l) => l.autor).filter(Boolean))].sort().join("|");
  const [r, setR] = useState<{ chave: string; dados: Record<string, Pais | null> } | null>(null);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    paisesDasAutoras(chave.split("|"))
      .then((dados) => vivo && setR({ chave, dados: { ...dados } }))
      .catch(() => vivo && setR({ chave, dados: {} }));
    return () => { vivo = false; };
  }, [chave]);
  return useMemo(() => {
    if (r?.chave !== chave && !lidos.some(l=>l.autoriaPais)) return chave ? null : [];
    const por = new Map<string, PaisLido>();
    for (const l of lidos) {
      const achado = l.autoriaPais ?? (r?.chave===chave ? r?.dados[l.autor?.toLowerCase()] : null);
      if (!achado) continue;
      const pais = paisDeHoje(achado);
      // pelo código: o mesmo país pode vir escrito de dois jeitos
      const k = pais.codigo || pais.nome;
      const x = por.get(k) ?? { pais, qtd: 0, livros: [] };
      x.qtd++;
      x.livros.push(l);
      if (pais.nome.length < x.pais.nome.length) x.pais = pais;
      por.set(k, x);
    }
    return [...por.values()].sort((a, b) => b.qtd - a.qtd);
  }, [chave, r, lidos]);
}

/** os desafios que a pessoa cumpriu no ano, do mais novo ao mais antigo */
function useCumpridos(ano: number, ligado: boolean): Desafio[] {
  const eu = useMeuId();
  const consulta = useConsulta(async () => (eu && ligado ? meusDesafios().catch(() => null) : null), [eu, ligado]);
  return useMemo(() => {
    const fim = new Map((consulta.dados?.participantes ?? []).filter((p) => p.usuario_id === eu && p.concluido_em).map((p) => [p.desafio_id, p.concluido_em!]));
    return (consulta.dados?.desafios ?? [])
      .filter((d) => fim.has(d.id) && new Date(fim.get(d.id)!).getFullYear() === ano)
      .sort((a, b) => fim.get(b.id)!.localeCompare(fim.get(a.id)!));
  }, [consulta.dados, eu, ano]);
}

/** o gênero principal de cada livro (o mesmo da página do livro); "ficção geral" diz pouco e fica por último */
function useGeneros(lidos: LivroSalvo[]): GeneroLido[] {
  const classificar = useClassificacoes(lidos, generoDoLivro);
  const chave = JSON.stringify(lidos.map((l) => classificar(l).genero?.toLowerCase() ?? ""));
  return useMemo(() => {
    const por = new Map<string, LivroSalvo[]>();
    (JSON.parse(chave) as string[]).forEach((g, i) => {
      if (g && lidos[i]) por.set(g, [...(por.get(g) ?? []), lidos[i]]);
    });
    const geral = (g: GeneroLido) => Number(g.nome === "ficção geral");
    return [...por].map(([nome, livros]) => ({ nome, livros })).sort((a, b) => geral(a) - geral(b) || b.livros.length - a.livros.length || a.nome.localeCompare(b.nome));
  }, [chave, lidos]);
}

/** países que mudaram de nome, ou que o Wikidata separa, contam como o de hoje */
const PAIS_DE_HOJE: [RegExp, Pais][] = [
  [/Grã-Bretanha|^(Inglaterra|Escócia|País de Gales)$/i, { nome: "Reino Unido", codigo: "GB" }],
  [/^(Império Alemão|República de Weimar|Alemanha (Nazista|Ocidental|Oriental))$/i, { nome: "Alemanha", codigo: "DE" }],
  [/^Império do Japão$/i, { nome: "Japão", codigo: "JP" }],
  [/^Império do Brasil$/i, { nome: "Brasil", codigo: "BR" }],
  [/^República Popular da China$/i, { nome: "China", codigo: "CN" }],
];
const paisDeHoje = (p: Pais) => PAIS_DE_HOJE.find(([r]) => r.test(p.nome))?.[1] ?? p;

/** sem `de`, a sua jornada; com `de`, a de outra pessoa, dentro do perfil dela e só para ver */
/** a imagem para compartilhar: números com tudo, capas e nomes sem os livros ocultos */
function semOcultos<G extends { livros: LivroSalvo[] }, P extends { livros: LivroSalvo[] }>(n: Numeros, v: Numeros, generos: G[], paises: P[]) {
  const limpar = <T extends { livros: LivroSalvo[] }>(grupos: T[]) => grupos.map((g) => ({ ...g, livros: visiveis(g.livros) })).filter((g) => g.livros.length);
  return {
    n: { ...v, total: n.total, paginas: n.paginas, paginasConhecidas: n.paginasConhecidas, media: n.media },
    generos: limpar(generos),
    paises: limpar(paises),
  };
}

export function JornadaEmFaixas({ de, naAba = false }: { de?: { livros: LivroSalvo[]; meta: number | null }; naAba?: boolean } = {}) {
  const hidratado = useHidratado();
  const meusLivros = usePerfil((s) => s.livros);
  const minhaMeta = usePerfil((s) => s.meta);
  const meusFavoritos = usePerfil(s => s.favoritos);
  const minhasMetas = usePerfil((s) => s.metasPorAno);
  const alheia = !!de;
  const organizada = !alheia && !naAba;
  const [aba, setAba] = useState<AbaJornada>("ano");
  const edicoes = usePerfil((s) => s.edicoes);
  const { livros: contados, temOcultos, contar: contarOcultos, perguntar } = useContarOcultos(de ? de.livros : meusLivros, !de);
  // o oculto que conta entra nos números, sem capa nem título na tela
  const livros = useMemo(() => contados.map((l) => (l.oculto ? { ...l, titulo: "livro oculto", capa: undefined } : l)), [contados]);
  const meta = de ? de.meta : minhaMeta;
  const metasPorAno = de ? undefined : minhasMetas;
  const atual = new Date().getFullYear();
  const [ano, setAno] = useState(atual);
  const concluidas = useMemo(() => leiturasConcluidas(livros), [livros]);
  const meses = useMemo(() => {
    if (!organizada) return [];
    const chaveAtual = chaveDoMes(atual, new Date().getMonth());
    return [...new Set([chaveAtual, ...mesesComLeitura(livros), ...Object.keys(edicoes ?? {}).filter((m) => lerChave(m) && m <= chaveAtual)])].sort().reverse();
  }, [organizada, atual, livros, edicoes]);
  const anos = useMemo(
    () => [...new Set([atual, ...meses.map((m) => Number(m.slice(0, 4))), ...concluidas.map((l) => Number(diaDaData(l.lidoEm)?.slice(0, 4)))].filter((a) => a >= 1900 && a <= atual))].sort((a, b) => b - a),
    [concluidas, atual, meses],
  );
  const visivel = anos.includes(ano) ? ano : atual;
  const n = useMemo(() => calcularNumeros(livros, visivel === atual ? meta : metaDoAno({ meta, metasPorAno }, visivel), visivel), [livros, meta, metasPorAno, visivel, atual]);
  const paises = usePaises(n.lidos);
  const generos = useGeneros(n.lidos);
  const meusCumpridos = useCumpridos(visivel, !alheia);
  const cumpridos = alheia ? [] : meusCumpridos;

  const faixas = useMemo(() => {
    const lista: Faixa[] = [];
    lista.push({
      id: "ano", tela: alheia ? "o ano" : "o seu ano", categoria: alheia ? "o ano" : "seu ano", titulo: contar(n.total),
      sub: !n.meta ? `em ${visivel}` : n.faltam ? `${n.faltam === 1 ? "falta 1" : `faltam ${numero(n.faltam)}`} para a meta de ${numero(n.meta)}` : `meta de ${numero(n.meta)} alcançada`,
      detalhe: <DetalheAno n={n} atual={!alheia && visivel === atual} semData={alheia ? 0 : concluidas.filter((l) => !l.lidoEm).length} />,
    });

    const porMes = MESES.map((_, m) => n.lidos.filter((l) => mesDe(l) === m).length);
    const max = Math.max(...porMes);
    if (max) {
      const cheios = porMes.flatMap((q, m) => (q === max ? [m] : []));
      lista.push({
        id: "meses", tela: "mês a mês", categoria: cheios.length === 1 ? "mês mais cheio" : "meses mais cheios",
        titulo: cheios.length > 2 ? `${MESES[cheios[0]].toLowerCase()} e mais ${cheios.length - 1}` : cheios.map((m) => MESES[m].toLowerCase()).join(" e "),
        sub: contar(max),
        visual: (
          <span aria-hidden className="flex h-[30px] max-w-full flex-none items-end gap-[3px] lg:h-10">
            {porMes.map((q, m) => <span key={m} style={{ height: q ? `${(q / max) * 100}%` : 2 }} className={`w-[5px] rounded-[4px] lg:w-2 ${q === max ? "bg-[var(--j-acc)]" : q ? "bg-[var(--j-acc)] opacity-45" : "bg-[var(--j-texto)] opacity-15"}`} />)}
          </span>
        ),
        detalhe: <DetalheMeses key={visivel} n={n} />,
      });
    }

    const genero = generos[0];
    if (n.total)
      lista.push({
        id: "generos", tela: "gêneros e autoria", categoria: genero ? "gênero mais lido" : "autoria", titulo: genero ? juntar(generos.filter(x=>x.livros.length===genero.livros.length).map(x=>x.nome)) : alheia ? "quem leu" : "quem você leu",
        sub: genero ? contar(genero.livros.length) : "",
        visual: genero ? (
          <span aria-hidden className="flex h-2.5 w-full max-w-[200px] overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--j-texto)_14%,transparent)]">
            {generos.slice(0, 4).map((g, i) => <span key={g.nome} style={{ width: `${(g.livros.length / n.total) * 100}%`, background: CORES_DOS_GENEROS[i] }} />)}
          </span>
        ) : null,
        detalhe: <DetalheGeneros key={visivel} n={n} alheia={alheia} generos={generos} />,
      });

    const marcante = marcantesDoAno(n)[0];
    if (marcante)
      lista.push({
        id: "marcantes", tela: "os que marcaram", categoria: marcante.rotulo,
        titulo: (marcante.livros?.length ?? 0) > 1 ? `${marcante.livros!.length} livros empatados` : tituloLimpo(marcante.livro.titulo),
        sub: marcante.valor,
        visual: (marcante.livros?.length ?? 0) > 1 ? (
          <span aria-hidden className="mt-3 flex flex-wrap gap-2">
            {marcante.livros!.map((l) => <span key={l.id} className="block w-12 lg:w-16"><CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} oculto={l.oculto} cor={corDoLivro(l.id)} className="w-full [&>span:last-child]:hidden" /></span>)}
          </span>
        ) : <span aria-hidden className="absolute right-4 top-1/2 -translate-y-1/2 lg:right-5"><CapaLivro titulo={tituloLimpo(marcante.livro.titulo)} capa={marcante.livro.capa} oculto={marcante.livro.oculto} cor={corDoLivro(marcante.livro.id)} className="w-[56px] lg:w-[72px]" /></span>,
        detalhe: <DetalheMarcantes key={visivel} n={n} alheia={alheia} />,
      });

    const favoritos = [...new Map(n.lidos.filter(l => l.amei || (!alheia && meusFavoritos?.includes(l.id))).map(l=>[l.id,l])).values()];
    if (favoritos.length) lista.push({
      id:"favoritados", tela:"favoritados do ano", categoria:"favoritos", titulo:contar(favoritos.length), sub:"",
      visual:<span className="flex gap-1">{favoritos.slice(0,3).map(l=><CapaLivro key={l.id} titulo={tituloLimpo(l.titulo)} capa={l.capa} oculto={l.oculto} cor={corDoLivro(l.id)} className="w-10"/>)}</span>,
      detalhe:<div className="mx-auto w-full max-w-[840px] px-5 pb-8 lg:col-span-2 lg:px-10"><p className="mb-4 text-sm opacity-80">Livros concluídos neste ano que estão nos favoritos.</p><Capas livros={favoritos}/></div>,
    });
    if (paises?.length)
      lista.push({
        id: "paises", tela: alheia ? "por onde leu" : "por onde você leu", categoria: "nacionalidades", titulo: paises.length === 1 ? paises[0].pais.nome : `${paises.length} países`,
        sub: "",
        visual: (
          <span className="text-[13px] leading-[1.35] opacity-80 lg:text-[15px]">
            {paises.length === 1 ? contar(paises[0].qtd) : paises.length < 4 ? juntar(paises.map((p) => p.pais.nome)) : `${paises.slice(0, 3).map((p) => p.pais.nome).join(", ")} e mais ${paises.length - 3}`}
          </span>
        ),
        detalhe: <DetalhePaises key={visivel} alheia={alheia} lista={paises} total={n.total} />,
      });

    const formato = n.porFormato.filter((f) => f.qtd).sort((a, b) => b.qtd - a.qtd)[0];
    if (formato)
      lista.push({
        id: "formatos", tela: alheia ? "jeito de ler" : "seu jeito de ler", categoria: "formato mais lido", titulo: juntar(n.porFormato.filter(f=>f.qtd===formato.qtd).map(f=>f.onde)),
        sub: contar(formato.qtd),
        visual: <span className="text-[13px] leading-[1.35] opacity-80 lg:text-[15px]">{contar(formato.qtd)}</span>,
        detalhe: <DetalheFormatos key={visivel} n={n} />,
      });
    return lista;
  }, [n, paises, generos, livros, concluidas, visivel, atual, alheia, meusFavoritos]);

  // ── abrir, seguir para a próxima e fechar ──
  const [aberta, setAberta] = useState<Aberta | null>(null);
  const [painel, setPainel] = useState<"corrigir" | "compartilhar" | null>(null);
  const fecharPainel = useCallback(() => setPainel(null), []);
  const [anterior, setAnterior] = useState<Id | null>(null);
  const lugares = useRef(new Map<Id, HTMLButtonElement>());
  const tela = useRef<HTMLElement>(null);
  const empurrou = useRef(false);
  const abertaAgora = useRef<Aberta | null>(null);
  useEffect(() => { abertaAgora.current = aberta; }, [aberta]);

  /** onde a faixa está, como recorte do painel que cobre a tela */
  const recorteDe = useCallback((id: Id) => {
    const f = lugares.current.get(id)?.getBoundingClientRect();
    const main = lugares.current.get(id)?.closest("main")?.getBoundingClientRect();
    if (!f || !main) return "45% 0";
    return [f.top, main.right - f.right, window.innerHeight - f.bottom, f.left - main.left].map((v) => `${Math.max(0, Math.round(v))}px`).join(" ");
  }, []);

  const url = (id: Id | null) => {
    const u = new URL(window.location.href);
    if (id) u.searchParams.set("ver", id);
    else u.searchParams.delete("ver");
    return u;
  };
  function abrir(id: Id) {
    setAberta({ id, recorte: recorteDe(id) });
    window.history.pushState(null, "", url(id));
    empurrou.current = true;
  }
  function seguir(id: Id) {
    setAnterior(aberta?.id ?? null);
    setAberta({ id, recorte: "calc(100% - 52px) 0 0 0", seguindo: true });
    window.history.replaceState(null, "", url(id));
  }
  const recolher = useCallback(() => {
    const a = abertaAgora.current;
    if (!a || a.fechando) return;
    setAnterior(null);
    setPainel(null);
    setAberta({ id: a.id, recorte: recorteDe(a.id), fechando: true });
  }, [recorteDe]);
  const fechar = useCallback(() => {
    // o voltar do celular e o X fazem o mesmo caminho
    if (empurrou.current) window.history.back();
    else {
      window.history.replaceState(null, "", url(null));
      recolher();
    }
  }, [recolher]);

  useEffect(() => {
    const ler = (evento?: Event) => {
      const q = new URLSearchParams(window.location.search);
      const y = Number(q.get("ano"));
      setAno(y >= 1900 && y <= atual ? y : atual);
      const ver = q.get("ver") as Id | null;
      const secao = q.get("aba");
      if (organizada) setAba(ver ? "ano" : window.location.hash === "#minha-estrela" || secao === "ritmo" ? "ritmo" : secao === "memorias" ? "memorias" : "ano");
      if (ver) setAberta({ id: ver, recorte: "0" });
      else if (evento) {
        empurrou.current = false;
        recolher();
      }
    };
    ler();
    window.addEventListener("popstate", ler);
    window.addEventListener("hashchange", ler);
    return () => { window.removeEventListener("popstate", ler); window.removeEventListener("hashchange", ler); };
  }, [atual, recolher, organizada]);

  const idAberta = aberta?.id;
  const fechando = !!aberta?.fechando;
  useEffect(() => {
    if (!idAberta) return;
    if (fechando) {
      const t = setTimeout(() => {
        setAberta(null);
        requestAnimationFrame(() => lugares.current.get(idAberta)?.focus({ preventScroll: true }));
      }, 310);
      return () => clearTimeout(t);
    }
    tela.current?.focus({ preventScroll: true });
    const t = setTimeout(() => setAnterior(null), 470);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
    };
  }, [idAberta, fechando, fechar]);
  const faixaAberta = faixas.find((f) => f.id === idAberta);
  // sem gênero nos livros, a imagem de "o que eu mais li" sairia só com o título
  const temImagem = faixaAberta?.id !== "generos" || generos.length > 0;
  const travada = !!faixaAberta;
  useEffect(() => {
    if (!travada) return;
    const raiz = document.documentElement;
    raiz.style.overflow = "hidden";
    return () => { raiz.style.overflow = ""; };
  }, [travada]);

  function trocarAno(y: number) {
    setAno(y);
    const u = new URL(window.location.href);
    if (y === atual) u.searchParams.delete("ano");
    else u.searchParams.set("ano", String(y));
    window.history.replaceState(null, "", u);
  }

  function trocarAba(proxima: AbaJornada) {
    setAba(proxima);
    const u = new URL(window.location.href);
    if (proxima === "ano") u.searchParams.delete("aba");
    else u.searchParams.set("aba", proxima);
    if (u.hash === "#minha-estrela") u.hash = "";
    window.history.replaceState(null, "", u);
  }

  if (!hidratado) return null;
  const [doAno, ...linhas] = faixas;
  const doMaisNovo = [...n.lidos].sort((a, b) => (b.lidoEm ?? "").localeCompare(a.lidoEm ?? ""));
  const guardar = (id: Id) => (el: HTMLButtonElement | null) => { if (el) lugares.current.set(id, el); else lugares.current.delete(id); };
  // dois blocos por fileira no celular; os largos valem por dois, e o que sobra cresce para não deixar buraco
  const bloco = (largo: boolean) =>
    `relative flex min-w-0 flex-col overflow-hidden rounded-[16px] px-4 py-3 text-left lg:min-h-[128px] lg:px-5 lg:py-4 ${largo ? "col-span-2 min-h-[108px]" : "min-h-[112px]"} ${css.bloquinho}`;
  const proxima = faixaAberta && faixas.length > 1 ? faixas[(faixas.indexOf(faixaAberta) + 1) % faixas.length] : null;
  const faixaAnterior = faixas.find((f) => f.id === anterior);

  return (
    <>
      <div inert={travada} className={`flex flex-1 flex-col font-sans ${css.resumo}`}>
        <header className={`flex min-h-[54px] flex-none items-center justify-between gap-2 px-5 py-2 lg:min-h-[96px] lg:px-10 ${organizada ? "largura-app mx-auto w-full" : ""}`}>
          {naAba ? <Titulo herdarCor style={{ color: "var(--j-texto)" }}>{alheia ? "jornada" : "minha jornada"}</Titulo> : <Titulo nivel="tela" herdarCor style={{ color: "var(--j-texto)" }}>jornada</Titulo>}
          {organizada && aba === "ritmo" ? <span className="text-[15px] font-semibold text-[var(--j-sec)]">{atual}</span> : <select aria-label="Ano da jornada" value={visivel} onChange={(e) => trocarAno(Number(e.target.value))} className="h-11 rounded-lg bg-transparent px-1 text-[15px] font-semibold text-[var(--j-acc)] lg:text-[16px]">
            {anos.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>}
        </header>
        {organizada ? (
          <div className="largura-app mx-auto w-full min-w-0 px-5 pb-8 lg:px-10">
            <MenuSecoes rotulo="Seções da jornada" ativa={aba}
              itens={ABAS_JORNADA.map(a => ({ ...a, onClick: () => trocarAba(a.id) }))}
              className="mx-auto mb-5 max-w-[900px] [--menu-secao-texto:var(--j-texto)] [--menu-secao-suave:var(--j-sec)] [--menu-secao-acento:var(--j-acc)] lg:mb-8" />
            {aba === "memorias" ? null : perguntar ? <PerguntaOcultos className="mb-5" /> : temOcultos && contarOcultos !== null ? <EscolhaOcultos contar={contarOcultos} className="mb-3" /> : null}
            {aba === "ano" ? (
              <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
                <div className="min-w-0">
                  <EstanteDoAno lidos={n.lidos} total={n.total} meta={n.meta} ano={visivel} alheia={alheia} rotulo={tituloLimpo(doAno.titulo)} botao={guardar("ano")} abrir={() => abrir("ano")} />
                  <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--j-linha)] border-b border-[var(--j-linha)] pb-4 text-center">
                    {[
                      { valor: numero(n.total), nome: "livros" },
                      { valor: n.paginasConhecidas ? numero(n.paginas) : "—", nome: n.paginasConhecidas < n.total ? "páginas registradas" : "páginas" },
                      { valor: numero(new Set(n.lidos.flatMap((l) => autoresDoLivro(l.autor ?? "").map((a) => a.toLocaleLowerCase("pt-BR")))).size), nome: "autores" },
                    ].map((d) => <div key={d.nome} className="min-w-0 px-1"><span className="block text-[22px] font-semibold tracking-[-.035em] text-[var(--j-acc)] tabular-nums lg:text-[28px]"><Conta valor={d.valor} /></span><span className="block text-[11px] leading-tight text-[var(--j-sec)] lg:text-[12px]">{d.nome}</span></div>)}
                  </div>
                  {!alheia ? <SemPaginas lidos={n.lidos} /> : null}
                  {n.total ? <section aria-label="últimas leituras" className="mt-4 min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h2 className="text-[17px] font-semibold text-[var(--j-texto)]">últimas leituras</h2>
                      <button type="button" onClick={() => abrir("ano")} className="flex min-h-11 items-center gap-1 text-[13px] font-semibold text-[var(--j-acc)]">ver todas <SetaJornada /></button>
                    </div>
                    <CapasDoAno livros={doMaisNovo} />
                  </section> : <p className="mt-4 text-[15px] text-[var(--j-sec)]">Nenhuma leitura concluída em {visivel}. <Link href="/estantes" className="font-semibold text-[var(--j-acc)]">ir para as estantes</Link></p>}
                </div>
                {linhas.length || cumpridos.length ? <section aria-label="seu ano em detalhes" className="min-w-0">
                  <h2 className="mb-1 text-[17px] font-semibold text-[var(--j-texto)] lg:text-[20px]">seu ano em detalhes</h2>
                  {linhas.map((f) => <button key={f.id} ref={guardar(f.id)} type="button" onClick={() => abrir(f.id)} className={CARTAO_JORNADA(f.id)}>
                    <IconeJornada id={f.id as Exclude<Id, "ano">} />
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-[var(--acento)] lg:text-[15px]">{ROTULOS[f.id]}</span><span className="mt-1 block truncate text-[12px] text-[var(--texto)]">{f.titulo}{f.sub ? ` · ${f.sub}` : ""}</span></span>
                    <SetaJornada />
                  </button>)}
                  {cumpridos.length ? <Link href="/desafios?concluidos=1" className={LINHA_JORNADA}>
                    <IconeJornada id="desafios" />
                    <span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold text-[var(--j-texto)] lg:text-[15px]">desafios concluídos</span><span className="mt-1 block truncate text-[12px] text-[var(--j-sec)]">{cumpridos.length === 1 ? cumpridos[0].titulo : numero(cumpridos.length) + " desafios"}</span></span>
                    <span aria-hidden className="flex flex-none gap-1">{cumpridos.slice(0, 2).map((d) => <SeloIlustrado key={d.id} d={d} className="w-7" />)}</span>
                    <SetaJornada />
                  </Link> : null}
                </section> : null}
              </div>
            ) : aba === "ritmo" ? (
              <div className="mx-auto grid w-full max-w-[800px] min-w-0 items-start gap-4 lg:max-w-none">
                <MinhaEstrela />
              </div>
            ) : <MemoriasDaJornada ano={visivel} atual={atual} total={n.total} livros={livros} meses={meses} />}
          </div>
        ) : <>
        {perguntar ? <PerguntaOcultos className="mx-5 mb-5 lg:mx-10" /> : temOcultos && contarOcultos !== null ? <EscolhaOcultos contar={contarOcultos} className="mx-5 mb-3 lg:mx-10" /> : null}
        {!alheia ? <section aria-label="retrospectivas" className="mx-5 mb-5 lg:mx-10">
          <div className="inverso relative overflow-hidden rounded-[16px] bg-[#75132c] px-4 py-4 text-[#f6f0e5] lg:px-6 lg:py-5">
            <Estrela cor="#f1dfa0" className="pointer-events-none absolute -right-5 -top-7 size-[128px] opacity-[.13] lg:size-[176px]" />
            <Link href={`/retrospectivas/${visivel}`} className="relative flex min-h-16 items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-[12px] font-medium text-[#f1dfa0]">retrospectiva{visivel === atual ? " · até agora" : ""}</span>
                <span className="mt-1 block font-revista text-[28px] leading-tight italic lg:text-[34px]">seu {visivel} em livros</span>
                <span className="mt-1 block text-[13px]">{contar(n.total)} · ver e compartilhar</span>
              </span>
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-[#f1dfa0] text-[22px] text-[#75132c]">→</span>
            </Link>
            <Link href={`/journal?ano=${visivel}`} className="relative mt-3 flex min-h-11 items-center justify-between border-t border-[#f6f0e5]/25 pt-2 text-[15px] font-semibold">retrospectivas mês a mês <span aria-hidden>›</span></Link>
          </div>
        </section> : null}
        <div className="mx-5 mb-5 min-w-0 lg:mx-10 lg:mb-6"><EstanteDoAno lidos={n.lidos} total={n.total} meta={n.meta} ano={visivel} alheia={alheia} rotulo={tituloLimpo(doAno.titulo)} botao={guardar("ano")} abrir={() => abrir("ano")} />{n.total ? <div className="mt-4"><CapasDoAno livros={doMaisNovo} /></div> : null}</div>
        {!alheia && visivel === atual ? <div className="mx-5 mb-5 lg:mx-10"><MinhaEstrela /></div> : null}
        {linhas.length || cumpridos.length ? <h2 className="mx-5 mb-3 font-sans text-[17px] font-semibold text-[var(--j-texto)] lg:mx-10 lg:text-[20px]">destaques</h2> : null}
        <div className="mx-5 mb-5 grid min-w-0 grid-cols-2 gap-3 lg:mx-10 lg:mb-10 lg:gap-3">
          {linhas.map((f) => {
            const largo = f.id === "marcantes";
            const aoLado = largo && !((marcantesDoAno(n)[0]?.livros?.length ?? 0) > 1); // uma capa só: no canto
            return (
              <button key={f.id} ref={guardar(f.id)} type="button" onClick={() => abrir(f.id)} className={`${bloco(largo)} ${css[f.id]}`}>
                <span className={`block text-[12px] leading-5 text-[var(--j-sec)] lg:text-[13px] ${aoLado ? "pr-[68px] lg:pr-[88px]" : ""}`}>{largo && f.sub ? `${f.categoria} · ${f.sub}` : f.categoria}</span>
                <span className={`mt-1 block break-words font-sans text-[20px] font-medium leading-[1.2] tracking-[-.02em] text-[var(--j-acc)] lg:text-[28px] ${aoLado ? "pr-[68px] lg:pr-[88px]" : ""}`}>{f.titulo}</span>
                {largo ? f.visual : <span className="mt-auto flex pt-3">{f.visual}</span>}
              </button>
            );
          })}
          {/* só o que já foi cumprido; começar um desafio é na comunidade */}
          {cumpridos.length ? (
            <Link href="/desafios?concluidos=1" className={`${bloco(true)} lg:!min-h-[92px] ${css.desafios}`}>
              <span className="block pr-32 text-[12px] leading-5 text-[var(--j-sec)] lg:pr-44 lg:text-[13px]">{cumpridos.length === 1 ? "desafio cumprido" : "desafios cumpridos"}</span>
              <span className="mt-1 break-words pr-32 font-sans text-[20px] font-medium leading-[1.2] text-[var(--j-acc)] lg:pr-44 lg:text-[28px]">{cumpridos.length === 1 ? cumpridos[0].titulo : numero(cumpridos.length)}</span>
              <span aria-hidden className="absolute top-1/2 right-4 flex -translate-y-1/2 gap-2">
                {cumpridos.slice(0, 3).map((d) => <SeloIlustrado key={d.id} d={d} className="w-[36px] lg:w-[52px]" />)}
              </span>
            </Link>
          ) : null}
        </div>
        {!n.total ? (
          <p className="px-5 py-6 text-[15px] text-cinza lg:px-10">
            Nenhuma leitura concluída em {visivel}. {alheia ? null : <Link href="/estantes" className="font-semibold text-bordo">ir para as estantes</Link>}
          </p>
        ) : null}
        </>}
      </div>

      {faixaAberta && aberta ? (
        // vai até o fim da tela; a cor da faixa aparece em volta da barra do celular
        <div data-rodape-acao data-jornada-aberta className={`fixed inset-x-0 top-[var(--topo)] bottom-0 z-20 mx-auto w-full max-w-[720px] font-sans lg:left-0 lg:mx-0 lg:w-auto lg:max-w-none`}>
          {faixaAnterior ? <div aria-hidden className={`absolute inset-0 ${css.cor} ${css.creme} ${css[faixaAnterior.id]}`} /> : null}
          <section
            ref={tela}
            tabIndex={-1}
            key={`${aberta.id}-${fechando}`}
            aria-label={faixaAberta.tela}
            style={{ "--recorte": aberta.recorte, ...(aberta.seguindo ? { "--canto": "0px", "--inicio": "var(--tela)" } : { "--inicio": aberta.id === "ano" ? "color-mix(in srgb, var(--acc, var(--color-bordo)) 12%, var(--papel, var(--color-creme)))" : "color-mix(in srgb, var(--acc, var(--color-bordo)) 6%, var(--papel, var(--color-creme)))", "--canto": "18px" }) } as CSSProperties}
            className={`absolute inset-0 flex flex-col pb-[var(--altura-menu)] outline-none! ${css.cor} ${css.creme} ${css[faixaAberta.id]} ${fechando ? css.fecha : css.abre}`}
          >
            <div className={`flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-contain ${fechando ? "" : css.surge}`}>
              <header data-topo-proprio className="box-content flex h-16 flex-none items-center pt-[env(safe-area-inset-top)] pr-2 pl-5 lg:box-border lg:h-20 lg:px-10 lg:pt-0">
                <h2 className="min-w-0 flex-1 text-[22px] leading-tight font-extrabold tracking-[-.02em] lg:text-[34px]">{tituloComDestaque(faixaAberta.tela)}</h2>
                {n.total && !alheia ? ([["compartilhar", "M12 15V3m0 0L7.5 7.5M12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"], ["corrigir", "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4"]] as const).filter(([p]) => temImagem || p !== "compartilhar").map(([p, d]) => (
                  // no celular só o ícone; no computador, com o nome
                  <button key={p} type="button" aria-label={p} onClick={() => setPainel(p)} className="flex h-11 min-w-11 flex-none items-center justify-center gap-2 text-[15px] font-semibold lg:px-3">
                    <svg aria-hidden viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
                    <span className="hidden lg:inline">{p}</span>
                  </button>
                )) : null}
                <button type="button" onClick={fechar} aria-label="Voltar para a jornada" className="grid size-11 rounded-full place-items-center">
                  <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
                </button>
              </header>
              <div className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:content-start [&>*]:min-w-0">{faixaAberta.detalhe}</div>
            </div>
            {proxima && faixaAberta.id !== "ano" ? (
              <button type="button" onClick={() => seguir(proxima.id)} className={`flex h-[52px] flex-none items-center justify-between gap-3 lg:justify-start border-t border-black/15 px-5 text-[16px] font-semibold -outline-offset-4 lg:px-10 ${css.cor} ${css[proxima.id]}`}>
                <span className="truncate"><strong className="font-bold">{proxima.categoria}</strong><span className="font-medium"> · {proxima.titulo}</span></span>
                <svg aria-hidden viewBox="0 0 24 24" className="size-5 flex-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 15 6-6 6 6" /></svg>
              </button>
            ) : null}
            {painel === "corrigir" && !fechando ? <Corrigir lidos={n.lidos} paises={paises ?? []} fechar={fecharPainel} /> : null}
            {painel === "compartilhar" && !fechando ? <Compartilhar id={faixaAberta.id} {...semOcultos(n, calcularNumeros(visiveis(livros), n.meta, visivel), generos, paises ?? [])} favoritos={[...new Map(visiveis(n.lidos).filter(l=>l.amei || (!alheia && meusFavoritos?.includes(l.id))).map(l=>[l.id,l])).values()]} fechar={fecharPainel} /> : null}
          </section>
        </div>
      ) : null}
    </>
  );
}

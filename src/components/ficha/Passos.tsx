"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { olharDe } from "@/components/compartilhar/Modelos";
import { EstrelasEscolha, EstrelasFixas } from "@/components/marginalia/Estrelas";
import { Filtros } from "@/components/ui/Alternar";
import { SetaVoltar } from "@/components/Voltar";
import { useCores } from "@/lib/corDaCapa";
import { diaLocal } from "@/lib/datas";
import { formatos } from "@/lib/formatos";
import { CRITERIOS, RECOMENDARIA, RELERIA, SENSACOES } from "@/lib/marginalia";
import { useModoEscuro } from "@/lib/modo-escuro";
import type { LivroSalvo } from "@/lib/perfil-store";
import { pareceSpoiler } from "@/lib/spoilers";
import { tituloLimpo } from "@/lib/titulo-limpo";
import css from "./Passos.module.css";
import { type Quando, type Trecho, type ValoresDaFicha } from "./valores";

/*
 * A ficha de leitura, uma pergunta por vez: nota, como foi, resenha e detalhes (e o clube, para quem tem).
 * Os nomes lá em cima levam direto a qualquer parte: quem volta para mudar uma coisa só não passa por todas.
 */

const PRINCIPAIS = ["envolvente", "reflexiva", "marcante", "tensa", "comovente", "lenta", "divertida", "intensa"];
const TODAS = [...new Set([...PRINCIPAIS, ...SENSACOES.flatMap((s) => s.opcoes)])];
const LIMITE = 8000;
const min = (t: string) => t.toLocaleLowerCase("pt-BR");
export const campoDaFicha = "block w-full min-w-0 rounded-2xl bg-papel/80 px-4 py-3 text-[16px] text-ameixa outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo";
export const botaoDaFicha = "flex min-h-[54px] w-full items-center justify-center rounded-full bg-bordo px-5 text-[16px] font-semibold text-creme disabled:opacity-50";
export const botaoClaroDaFicha = "flex min-h-[54px] w-full items-center justify-center rounded-full bg-(--bloco) px-5 text-[16px] font-semibold text-ameixa";
const cartao = "rounded-[26px] bg-(--bloco)";
const pilula = (on: boolean) => `min-h-11 rounded-full px-[18px] text-[15px] font-semibold transition-colors ${on ? "bg-bordo text-creme" : "bg-(--bloco) text-ameixa"}`;

/** a tela inteira, com as cores da capa ao fundo; o menu do app fica de fora */
export function MolduraDaFicha({ livro, topo, rodape, chave, children }: { livro: LivroSalvo; topo: ReactNode; rodape?: ReactNode; /** muda a cada passo: a tela volta para o alto */ chave?: string; children: ReactNode }) {
  const escuro = useModoEscuro();
  const olhar = olharDe({ tipo: "capa" }, escuro ? "escuro" : "claro", useCores(livro.capa));
  // no escuro o bloco clareia o fundo; na cor do cartão, ele sumiria
  const bloco = { "--bloco": escuro ? "rgba(255,255,255,.1)" : "rgba(255,253,248,.8)" } as CSSProperties;
  const rolo = useRef<HTMLDivElement>(null);
  useEffect(() => { rolo.current?.scrollTo(0, 0); }, [chave]);
  return (
    <div data-topo-proprio data-rodape-acao data-sem-mais className="fixed inset-0 z-[60] font-sans text-ameixa" style={bloco}>
      {/* passa da borda: em alguns iPhones a tela fixa termina antes do fim */}
      <div aria-hidden className="absolute inset-x-0 top-0 -bottom-32" style={{ background: olhar.css }} />
      <div aria-hidden className="absolute inset-x-0 top-0 -bottom-32 bg-creme/45" />
      <div ref={rolo} className="absolute inset-0 overflow-y-auto overscroll-contain [scrollbar-width:none]">
        <main className="mx-auto flex min-h-full w-full max-w-[540px] flex-col px-5 pt-[max(14px,env(safe-area-inset-top))] pb-[max(18px,env(safe-area-inset-bottom))] lg:py-10">
          {topo}
          {children}
          {rodape ? <div className="mt-auto pt-8">{rodape}</div> : null}
        </main>
      </div>
    </div>
  );
}

const redondo = "-ml-3 grid size-11 flex-none place-items-center rounded-full";
export const VoltarDaFicha = ({ href }: { href: string }) => <Link href={href} data-voltar aria-label="voltar" className={redondo}><SetaVoltar /></Link>;

export type Passo = "nota" | "como" | "resenha" | "detalhes" | "clube";
const NOMES: Record<Passo, string> = { nota: "nota", como: "como foi", resenha: "resenha", detalhes: "detalhes", clube: "clube" };

export function PassosDaFicha({ livro, v, onMudar, passo, irPara, voltar, datas, anotacoes = [], avisos, clube, alerta, nota, podeSalvar, ocupado, rotuloSalvar, aoSalvar }: {
  livro: LivroSalvo;
  v: ValoresDaFicha;
  onMudar: (v: ValoresDaFicha) => void;
  passo: Passo;
  irPara: (p: Passo) => void;
  /** para onde sai quem volta do primeiro passo */
  voltar: string;
  datas: "terminei" | "parei";
  /** trechos já guardados que podem entrar na ficha */
  anotacoes?: Trecho[];
  /** rascunho, clube fora do ar: aparecem no primeiro passo */
  avisos?: ReactNode;
  clube?: ReactNode;
  /** o que deu errado ao salvar: aparece em qualquer passo */
  alerta?: ReactNode;
  /** a linha miúda embaixo do botão, no último passo */
  nota?: ReactNode;
  podeSalvar: boolean;
  ocupado: boolean;
  rotuloSalvar: string;
  aoSalvar: () => void;
}) {
  const mudar = (d: Partial<ValoresDaFicha>) => onMudar({ ...v, ...d });
  const passos: Passo[] = ["nota", "como", "resenha", "detalhes", ...(clube ? (["clube"] as const) : [])];
  const i = passos.indexOf(passo);
  const ultimo = i === passos.length - 1;
  const [recuou, setRecuou] = useState(false);
  const titulo = useRef<HTMLHeadingElement>(null);
  const chegou = useRef(false);
  // quem usa leitor de tela ouve a pergunta nova
  useEffect(() => { if (chegou.current) titulo.current?.focus({ preventScroll: true }); chegou.current = true; }, [passo]);
  const ir = (n: number) => { setRecuou(n < i); irPara(passos[n]); };
  const vazio = passo === "nota" ? !v.nota : passo === "como" ? !v.sensacoes.length : passo === "resenha" ? !v.texto.trim() : false;
  const H = ({ antes, destaque, centro = false }: { antes: string; destaque: string; centro?: boolean }) => <h1 ref={titulo} tabIndex={-1} className={`text-[27px] leading-tight font-semibold tracking-[-.03em] outline-none ${centro ? "text-center" : ""}`}>{antes} <em className="font-accent font-normal">{destaque}</em></h1>;

  const topo = (
    <header>
      <nav aria-label="partes da ficha" className="flex gap-1.5">
        {passos.map((p, n) => (
          <button key={p} type="button" aria-current={n === i ? "step" : undefined} onClick={() => ir(n)} className={`min-h-11 min-w-0 flex-1 pt-2 text-center text-[12px] ${n === i ? "font-semibold" : "font-medium text-cinza"}`}>
            <i aria-hidden className={`mb-2 block h-[3px] rounded-full transition-colors ${n <= i ? "bg-bordo" : "bg-ameixa/15"}`} />
            {NOMES[p]}
          </button>
        ))}
      </nav>
      <div className="flex min-h-12 items-center justify-between">
        {i ? <button type="button" aria-label="voltar" onClick={() => ir(i - 1)} className={redondo}><SetaVoltar /></button> : <VoltarDaFicha href={voltar} />}
        <button type="button" disabled={!podeSalvar || ocupado} onClick={aoSalvar} className="-mr-2 min-h-11 px-2 text-[14px] font-semibold text-bordo transition-opacity disabled:opacity-0">{ocupado ? "salvando…" : "salvar e sair"}</button>
      </div>
    </header>
  );
  const rodape = (
    <>
      {alerta}
      {ultimo
        ? <button type="button" disabled={!podeSalvar || ocupado} onClick={aoSalvar} className={botaoDaFicha}>{rotuloSalvar}</button>
        : <button type="button" onClick={() => ir(i + 1)} className={vazio ? botaoClaroDaFicha : botaoDaFicha}>{!vazio ? "continuar" : passo === "nota" ? "seguir sem nota" : "pular"}</button>}
      {ultimo ? nota : null}
    </>
  );

  return (
    <MolduraDaFicha livro={livro} topo={topo} rodape={rodape} chave={passo}>
      <div key={passo} className={`flex flex-1 flex-col ${css.passo} ${recuou ? css.volta : ""}`}>
        {passo === "nota" ? (
          <div className="flex flex-1 flex-col items-center pt-2">
            {avisos ? <div className="mb-6 w-full space-y-3">{avisos}</div> : null}
            <CapaAuto livro={livro} className="w-[142px] rounded-[6px] shadow-[0_22px_36px_-16px_rgba(20,5,10,.55)] [@media(max-height:700px)]:w-[104px]" />
            <p className="mt-5 text-center text-[17px] leading-snug font-semibold">{tituloLimpo(livro.titulo)}</p>
            <p className="mt-0.5 text-center text-[13px] text-cinza">{livro.autor}</p>
            <div className="mt-8"><H antes="que nota" destaque="você dá?" centro /></div>
            <div className="mt-4"><EstrelasEscolha valor={v.nota} onMudar={(nota) => mudar({ nota })} rotulo="sua nota" tamanho={42} /></div>
            <p aria-live="polite" className="mt-1 flex min-h-11 items-center gap-3 text-[15px] tabular-nums">
              {v.nota ? <><b className="font-semibold">{v.nota.toLocaleString("pt-BR")}</b><button type="button" onClick={() => mudar({ nota: 0 })} className="min-h-11 text-[13px] text-cinza underline underline-offset-2">limpar</button></> : <span className="text-[13px] text-cinza">o lado esquerdo da estrela vale meia</span>}
            </p>
            <button type="button" aria-pressed={v.favorito} onClick={() => mudar({ favorito: !v.favorito })} className={`mt-2 inline-flex items-center gap-2 ${pilula(v.favorito)} !text-[14px]`}>
              <svg aria-hidden className="size-[18px]" viewBox="0 0 24 24" fill={v.favorito ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.700" strokeLinejoin="round"><path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z" /></svg>
              {v.favorito ? "nos favoritos" : "favoritar"}
            </button>
          </div>
        ) : <>
          <div className="mb-6 flex items-center gap-3">
            <CapaAuto livro={livro} className="w-10 flex-none rounded-[4px] shadow-sm" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold">{tituloLimpo(livro.titulo)}</p>
              {v.nota ? <span className="mt-1 block"><EstrelasFixas valor={v.nota} tamanho={14} /></span> : <p className="truncate text-[13px] text-cinza">{livro.autor}</p>}
            </div>
          </div>
          {passo === "como" ? <><H antes="como foi" destaque="a leitura?" /><ComoFoi v={v} mudar={mudar} /></>
            : passo === "resenha" ? <><H antes="o que ficou" destaque="com você?" /><Resenha v={v} mudar={mudar} /></>
            : passo === "detalhes" ? <><H antes="mais alguns" destaque="detalhes" /><Detalhes v={v} mudar={mudar} datas={datas} anotacoes={anotacoes} /></>
            : <><H antes="a ficha" destaque="no clube" /><div className="mt-5 space-y-3">{clube}</div></>}
        </>}
      </div>
    </MolduraDaFicha>
  );
}

type Parte = { v: ValoresDaFicha; mudar: (d: Partial<ValoresDaFicha>) => void };

function ComoFoi({ v, mudar }: Parte) {
  const [todas, setTodas] = useState(() => v.sensacoes.some((s) => !PRINCIPAIS.includes(min(s))));
  const opcoes = [...(todas ? TODAS : PRINCIPAIS), ...v.sensacoes.map(min).filter((s) => !TODAS.includes(s))];
  return (
    <div role="group" aria-label="como foi a leitura" className="mt-6 flex flex-wrap gap-2.5">
      {opcoes.map((s) => {
        const on = v.sensacoes.some((x) => min(x) === s);
        return <button key={s} type="button" aria-pressed={on} onClick={() => mudar({ sensacoes: on ? v.sensacoes.filter((x) => min(x) !== s) : [...v.sensacoes, s] })} className={pilula(on)}>{s}</button>;
      })}
      <button type="button" aria-expanded={todas} onClick={() => setTodas((x) => !x)} className="min-h-11 px-3 text-[15px] font-semibold text-bordo">{todas ? "− menos" : "+ mais"}</button>
    </div>
  );
}

function Resenha({ v, mudar }: Parte) {
  const tem = !!v.texto.trim();
  return (
    <>
      <textarea value={v.texto} onChange={(e) => mudar({ texto: e.target.value })} maxLength={LIMITE} aria-label="sua resenha" placeholder="escreva do seu jeito, uma linha já vale" className={`${cartao} mt-5 block min-h-[220px] w-full flex-1 resize-none px-5 py-4 text-[17px] leading-relaxed text-ameixa outline-none placeholder:text-cinza focus:outline-2 focus:outline-bordo`} />
      {v.texto.length > LIMITE - 1000 ? <p role="status" className="mt-2 text-right text-[12px] text-cinza">faltam {(LIMITE - v.texto.length).toLocaleString("pt-BR")} letras</p> : null}
      {!v.spoiler && pareceSpoiler(v.texto) ? <p role="status" className="mt-3 text-[13px] text-cinza">parece que você conta algo da história. quer cobrir para quem ainda não leu?</p> : null}
      {tem ? <button type="button" aria-pressed={v.spoiler} onClick={() => mudar({ spoiler: !v.spoiler })} className={`mt-3 self-start ${pilula(v.spoiler)} !text-[14px]`}>{v.spoiler ? "coberta: tem spoiler" : "tem spoiler"}</button> : null}
    </>
  );
}

const porExtenso = (dia: string, o: Intl.DateTimeFormatOptions) => new Date(`${dia}T12:00:00`).toLocaleDateString("pt-BR", o);
/** "21 a 30 de dezembro · 10 dias", com o que a pessoa souber */
function resumoDasDatas(v: ValoresDaFicha) {
  const fim = v.quando === "nao" || !v.fim ? "" : v.quando === "ano" ? v.fim.slice(0, 4) : v.quando === "mes" ? porExtenso(`${v.fim.slice(0, 7)}-15`, { month: "long", year: "numeric" }) : porExtenso(v.fim, { day: "numeric", month: "short", year: "numeric" });
  const dias = v.quando === "dia" && v.fim && v.inicio ? Math.round((Date.parse(v.fim) - Date.parse(v.inicio)) / 864e5) + 1 : 0;
  return [fim, dias > 0 ? `${dias} ${dias === 1 ? "dia" : "dias"}` : ""].filter(Boolean).join(" · ");
}

function Detalhes({ v, mudar, datas, anotacoes }: Parte & { datas: "terminei" | "parei"; anotacoes: Trecho[] }) {
  const [aberta, setAberta] = useState<string | null>(null);
  const hoje = diaLocal();
  const parou = datas === "parei";
  const aspectos = CRITERIOS.filter((c) => v.notas[c.id]);
  const trechos = v.trechos.filter((t) => t.texto.trim());
  const fora = anotacoes.filter((t) => !v.trechos.some((x) => x.texto.trim() === t.texto.trim())).slice(0, 12);
  const linha = (id: string, nome: string, resumo: string | undefined, dentro: ReactNode) => (
    <div key={id}>
      <button type="button" aria-expanded={aberta === id} onClick={() => setAberta(aberta === id ? null : id)} className="flex min-h-[54px] w-full items-center justify-between gap-4 text-left text-[15px]">
        <span className="flex-none font-semibold">{nome}</span>
        <span className={`min-w-0 truncate text-[14px] ${aberta === id ? "font-semibold text-bordo" : "text-cinza"}`}>{aberta === id ? "pronto" : resumo || <span aria-label="adicionar" className="text-[20px] leading-none">+</span>}</span>
      </button>
      {aberta === id ? <div className="pb-5">{dentro}</div> : null}
    </div>
  );
  const lista = v.trechos.length ? v.trechos : [{ texto: "", naFicha: true } as Trecho];
  return (
    <div className={`${cartao} mt-5 divide-y divide-linha px-5`}>
      {linha("quando", parou ? "quando parou" : "quando leu", resumoDasDatas(v), <>
        <Filtros rotulo={parou ? "quando parou" : "quando terminou"} valor={v.quando} aoMudar={(id: Quando) => mudar({ quando: id, fim: id === "nao" ? "" : v.fim || hoje })} opcoes={([{ id: "dia", nome: "sei o dia" }, { id: "mes", nome: "só o mês" }, { id: "ano", nome: "só o ano" }, { id: "nao", nome: "não lembro" }] as { id: Quando; nome: string }[]).filter((o) => !parou || o.id === "dia" || o.id === "nao")} />
        {v.quando !== "nao" ? (
          <div className="mt-4 text-[13px] font-semibold">
            <span className="flex min-h-9 items-center justify-between">{parou ? "parou em" : "terminou em"}{v.quando === "dia" && v.fim !== hoje ? <button type="button" onClick={() => mudar({ fim: hoje })} className="min-h-9 text-bordo">foi hoje</button> : null}</span>
            {v.quando === "dia" ? <input type="date" value={v.fim} max={hoje} onChange={(e) => mudar({ fim: e.target.value })} aria-label={parou ? "dia em que parou" : "dia em que terminou"} className={campoDaFicha} />
              : <div className="flex gap-2">
                {v.quando === "mes" ? <select value={v.fim.slice(5, 7)} onChange={(e) => mudar({ fim: `${v.fim.slice(0, 4)}-${e.target.value}-01` })} aria-label="mês" className={campoDaFicha}>{Array.from({ length: 12 }, (_, m) => <option key={m} value={String(m + 1).padStart(2, "0")}>{new Date(2024, m, 1).toLocaleDateString("pt-BR", { month: "long" })}</option>)}</select> : null}
                <Ano v={v} mudar={mudar} />
              </div>}
          </div>
        ) : null}
        <label className="mt-3 block text-[13px] font-semibold"><span className="flex min-h-9 items-center">começou em</span><input type="date" value={v.inicio} max={hoje} onChange={(e) => mudar({ inicio: e.target.value })} className={campoDaFicha} /></label>
      </>)}
      {linha("formato", "formato", formatos.find((f) => f.id === v.formato)?.nome, <Unica rotulo="formato" valor={v.formato} opcoes={formatos} aoMudar={(formato) => mudar({ formato })} />)}
      {linha("aspectos", "notas por aspecto", aspectos.map((c) => `${c.nome} ${v.notas[c.id]!.toLocaleString("pt-BR")}`).join(", "), (
        <ul>{CRITERIOS.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-2 text-[15px]">{c.nome}<EstrelasEscolha limpavel tamanho={24} valor={v.notas[c.id] ?? 0} onMudar={(n) => mudar({ notas: { ...v.notas, [c.id]: n } })} rotulo={`nota para ${c.nome}`} /></li>)}</ul>
      ))}
      {linha("personagem", "personagem favorito", v.personagem.trim(), <input value={v.personagem} onChange={(e) => mudar({ personagem: e.target.value })} maxLength={80} aria-label="personagem favorito" placeholder="quem conquistou você?" className={campoDaFicha} />)}
      {linha("trechos", "trechos", trechos.length > 1 ? `${trechos.length} trechos` : trechos[0]?.texto, <div className="space-y-4">
        {lista.map((t, n) => {
          const trocar = (d: Partial<Trecho>) => mudar({ trechos: lista.map((x, k) => (k === n ? { ...x, ...d } : x)) });
          return (
            <div key={n}>
              <textarea value={t.texto} onChange={(e) => trocar({ texto: e.target.value })} rows={3} maxLength={1000} placeholder="um trecho que ficou com você" aria-label={`trecho ${n + 1}`} className={`${campoDaFicha} resize-none font-accent italic`} />
              {t.texto ? (
                <div className="mt-2 flex items-center justify-between text-[13px] font-semibold">
                  <label className="flex items-center gap-2">página<input inputMode="numeric" value={t.pagina ?? ""} onChange={(e) => trocar({ pagina: Number(e.target.value.replace(/\D/g, "")) || undefined })} className="h-11 w-20 rounded-2xl bg-papel px-3 text-[16px] font-normal outline-none focus:outline-2 focus:outline-bordo" /></label>
                  <button type="button" onClick={() => mudar({ trechos: lista.filter((_, k) => k !== n) })} className="min-h-11 text-cinza">tirar</button>
                </div>
              ) : null}
            </div>
          );
        })}
        {trechos.length && trechos.length === v.trechos.length ? <button type="button" onClick={() => mudar({ trechos: [...v.trechos, { texto: "", naFicha: true }] })} className="min-h-11 text-[14px] font-semibold text-bordo">+ outro trecho</button> : null}
        {fora.length ? <div><p className="text-[13px] font-semibold">das suas anotações</p><ul className="divide-y divide-linha">{fora.map((t) => <li key={t.texto} className="flex items-center justify-between gap-3 text-[14px]"><span className="line-clamp-2 min-w-0">{t.texto}</span><button type="button" onClick={() => mudar({ trechos: [...trechos, { ...t, naFicha: true }] })} className="min-h-11 flex-none font-semibold text-bordo">usar</button></li>)}</ul></div> : null}
      </div>)}
      {linha("recomendaria", "recomendaria?", RECOMENDARIA.find((o) => o.id === v.recomendaria)?.nome, <Unica rotulo="recomendaria" valor={v.recomendaria} opcoes={RECOMENDARIA} aoMudar={(recomendaria) => mudar({ recomendaria })} />)}
      {linha("releria", "leria de novo?", RELERIA.find((o) => o.id === v.releria)?.nome, <Unica rotulo="leria de novo" valor={v.releria} opcoes={RELERIA} aoMudar={(releria) => mudar({ releria })} />)}
    </div>
  );
}

/** escolher uma; tocar de novo tira */
function Unica<T extends string>({ rotulo, valor, opcoes, aoMudar }: { rotulo: string; valor?: T; opcoes: readonly { id: T; nome: string }[]; aoMudar: (id?: T) => void }) {
  return <Filtros<T | ""> rotulo={rotulo} valor={valor ?? ""} opcoes={opcoes} aoMudar={(id) => aoMudar(id === valor || !id ? undefined : id)} />;
}

function Ano({ v, mudar }: Parte) {
  const [texto, setTexto] = useState(v.fim.slice(0, 4));
  return (
    <input
      inputMode="numeric"
      value={texto}
      onChange={(e) => {
        const t = e.target.value.replace(/\D/g, "").slice(0, 4);
        setTexto(t);
        if (t.length === 4) mudar({ fim: `${t}${v.fim.slice(4) || "-01-01"}` });
      }}
      aria-label="ano"
      className={`${campoDaFicha} max-w-32`}
    />
  );
}

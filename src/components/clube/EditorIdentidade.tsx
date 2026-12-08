"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AjustarFoto } from "@/components/AjustarFoto";
import { CapaLivro } from "@/components/CapaLivro";
import { useClube } from "@/components/clube/Contexto";
import { Emblema, IconeSimbolo } from "@/components/clube/Emblema";
import { editarClube } from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import {
  ehEscura,
  emblemaDe,
  estiloDaIdentidade,
  FORMATOS_EMBLEMA,
  lerIdentidade,
  misturar,
  NOME_FORMATO,
  NOME_PADRAO,
  NOME_SIMBOLO,
  PADRAO_DO_TEMA,
  padraoCss,
  paletaDe,
  SIMBOLOS,
  temaDoId,
  TEMAS_CLUBE,
  TIPOGRAFIAS,
  type Identidade,
  type Padrao,
} from "@/lib/identidade";

/*
 * A identidade do clube, editada no próprio clube: tocar na capa, no selo ou no
 * nome muda ali mesmo, e o painel mostra uma escolha por vez. Nada vale para o
 * clube até salvar. Fica fora da pele do clube (portal), para o painel ter
 * sempre as cores do app.
 */

const ABAS = ["visual", "cor", "letra", "capa", "selo"] as const;
type Aba = (typeof ABAS)[number];
/** o que o desfazer guarda; `id` nulo é o visual padrão do app */
type Visual = { id: Identidade | null; foto: string | null; capa: string | null };

const BASE: Identidade = { v: 1, tema: "the-original", modo: "tema" };
const ESTAMPAS: Padrao[] = ["nenhum", "listras", "xadrez", "vichy", "bolas", "pontilhado", "estrelas", "floral", "ondas", "losangos"];
const CORES: [string, string][] = [["bordô", "#75132C"], ["rosa queimado", "#9C4560"], ["terracota", "#A24E30"], ["mostarda", "#7A5A12"], ["oliva", "#48533F"], ["verde", "#1F5A4A"], ["azul", "#344B89"], ["noite", "#26304A"], ["roxo", "#5B3A72"], ["café", "#5A3A28"], ["preto", "#292923"]];
const nomeDoTema = (n: string) => n.replace(/\.$/, "");
const anel = (on: boolean) => (on ? "ring-2 ring-bordo ring-offset-2 ring-offset-creme-quente" : "ring-1 ring-linha");
const acao = "min-h-11 flex-none text-[14px] font-semibold text-bordo";

function Lapis({ className }: { className: string }) {
  return (
    <span aria-hidden className={`absolute grid size-[30px] place-items-center rounded-full bg-[#fffefa] text-[#272725] shadow-md ${className}`}>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><path d="M4 20l1-4L16 5l3 3L8 19z" /></svg>
    </span>
  );
}

function Parte({ titulo, acoes, children }: { titulo: string; acoes?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-[16px] leading-tight font-semibold">{titulo}</h2>
        <span className="flex gap-4">{acoes}</span>
      </div>
      {children}
    </>
  );
}

const trilho = "-mx-5 flex gap-2.5 overflow-x-auto px-5 pt-1 pb-3 [scrollbar-width:none] lg:mx-0 lg:grid lg:overflow-visible lg:px-0";

export function EditorIdentidade({ aoFechar }: { aoFechar: () => void }) {
  const { clube, lendo, recarregar } = useClube();
  const [inicial] = useState<Visual>(() => ({ id: lerIdentidade(clube.identidade), foto: clube.foto ?? null, capa: clube.capa }));
  const [v, setV] = useState(inicial);
  const [antes, setAntes] = useState<Visual[]>([]);
  const [nome, setNome] = useState(clube.nome);
  const [sobre, setSobre] = useState(clube.descricao ?? "");
  const [aba, setAba] = useState<Aba>("visual");
  const [estado, setEstado] = useState<"parado" | "salvando" | "erro">("parado");
  const [ajustando, setAjustando] = useState<{ src: string; qual: "foto" | "capa" } | null>(null);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const escolherCapa = useRef<HTMLInputElement>(null);
  const ultima = useRef("");

  const id = v.id ?? BASE;
  const p = paletaDe(id);
  const e = emblemaDe(id, nome || clube.nome);
  const estampa = id.padrao?.onde.includes("banner") ? id.padrao.tipo : null;
  const letra = id.tipografia ?? temaDoId(id.tema).tipografia;
  const estilo: CSSProperties = v.id ? estiloDaIdentidade(v.id) : {};
  const mudou = v !== inicial || nome !== clube.nome || sobre !== (clube.descricao ?? "");

  /** `chave` junta as mudanças seguidas do mesmo controle (arrastar a cor, digitar) num desfazer só */
  const mudar = (x: Partial<Visual>, chave = "") => {
    if (!chave || chave !== ultima.current) setAntes((a) => [...a.slice(-29), v]);
    ultima.current = chave;
    setV({ ...v, ...x });
    setEstado("parado");
  };
  const mudarId = (x: Partial<Identidade>, chave = "", resto: Partial<Visual> = {}) => mudar({ ...resto, id: { ...id, ...x } }, chave);
  const desfazer = () => {
    const u = antes.at(-1);
    if (!u) return;
    ultima.current = "";
    setV(u);
    setAntes(antes.slice(0, -1));
  };
  /** trocar o visual recomeça cor, letra e estampa; foto, capa e selo já feitos ficam */
  const usarTema = (tema: Identidade["tema"]) => mudarId({ tema, modo: "tema", simples: undefined, cores: undefined, tipografia: undefined, padrao: undefined, familia: undefined, cartoes: undefined });
  const usarCor = (cor: string, escuro: boolean, chave = "") =>
    mudarId({
      modo: "simples",
      cores: undefined,
      simples: { principal: cor.toUpperCase(), complementar: misturar(cor, escuro ? "#151112" : "#FAF6EE", 0.5).toUpperCase(), escuro },
      // a capa acompanha a cor: a estampa do visual passa a usar a paleta nova
      padrao: { tipo: estampa ?? PADRAO_DO_TEMA[id.tema].padrao, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] },
    }, chave);
  const fechar = () => {
    if (!mudou || window.confirm("sair sem salvar as mudanças?")) aoFechar();
  };

  async function salvar() {
    setEstado("salvando");
    try {
      await editarClube(clube.id, {
        nome: nome.trim(),
        descricao: sobre.trim() || null,
        ...(v.capa !== clube.capa ? { capa: v.capa } : {}),
        ...(v.foto !== (clube.foto ?? null) ? { foto: v.foto } : {}),
        ...(v.id !== inicial.id ? { identidade: v.id } : {}),
      });
      recarregar();
      aoFechar();
    } catch {
      setEstado("erro");
    }
  }

  useEffect(() => {
    const raiz = document.documentElement;
    const anterior = raiz.style.overflow;
    raiz.style.overflow = "hidden";
    return () => { raiz.style.overflow = anterior; };
  }, []);

  const entrada = (qual: "foto" | "capa") => (
    <input ref={qual === "foto" ? escolherFoto : escolherCapa} type="file" accept="image/*" tabIndex={-1} className="sr-only" aria-label={qual === "foto" ? "Foto do clube" : "Foto de capa do clube"} onChange={(ev) => { const f = ev.target.files?.[0]; if (f) setAjustando({ src: URL.createObjectURL(f), qual }); ev.target.value = ""; }} />
  );
  const fecharAjuste = () => {
    if (ajustando) URL.revokeObjectURL(ajustando.src);
    setAjustando(null);
  };
  const comSelo = !v.foto || (!!v.id && e.noAvatar);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Identidade do clube" className="fixed inset-0 z-[45] flex flex-col bg-creme font-sans text-ameixa lg:flex-row">
      {/* o clube, como vai ficar */}
      <div style={estilo} className="relative min-h-0 flex-1 overflow-y-auto bg-creme text-ameixa">
        <div className="sticky top-0 z-10 -mb-[calc(60px+env(safe-area-inset-top))] flex h-[calc(60px+env(safe-area-inset-top))] items-center justify-between px-3 pt-[env(safe-area-inset-top)] text-[14px] font-semibold lg:px-6">
          <button type="button" onClick={fechar} className="h-11 rounded-full bg-[#fffefa] px-4 text-[#272725] shadow-sm">{mudou ? "cancelar" : "fechar"}</button>
          <span className="flex gap-2">
            <button type="button" aria-label="Desfazer" disabled={!antes.length} onClick={desfazer} className="grid size-11 place-items-center rounded-full bg-[#fffefa] text-[#272725] shadow-sm disabled:text-[#272725]/35">
              <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6 4 11l5 5M4 11h10a5 5 0 0 1 0 10h-2" /></svg>
            </button>
            <button type="button" onClick={salvar} disabled={!mudou || !nome.trim() || estado === "salvando"} className="h-11 rounded-full bg-[#75132c] px-5 text-[#fffefa] shadow-sm disabled:bg-[#b9a3a8]">{estado === "salvando" ? "salvando" : "salvar"}</button>
          </span>
        </div>
        <button type="button" aria-label="Mudar a capa" onClick={() => setAba("capa")} className="relative block h-[clamp(110px,22dvh,188px)] w-full bg-rosa-fundo lg:h-60" style={v.id ? { background: "var(--club-banner)" } : undefined}>
          {v.capa ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.capa} alt="" className="size-full object-cover" />
          ) : null}
          <Lapis className="right-4 bottom-3" />
        </button>
        <div className="mx-auto max-w-[640px] px-5 pb-6">
          <button type="button" aria-label="Mudar o selo ou a foto" onClick={() => setAba("selo")} className="relative -mt-8 block">
            {comSelo ? (
              v.id ? <Emblema e={e} paleta={p} tamanho={84} className="block" /> : <span className="grid size-[84px] place-items-center rounded-full border-4 border-creme bg-rosa-fundo font-revista text-[34px] text-bordo">{(nome || clube.nome).charAt(0)}</span>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.foto!} alt="" className="block size-[84px] rounded-full border-4 border-creme object-cover" />
            )}
            <Lapis className="-right-1.5 -bottom-1" />
          </button>
          <input aria-label="Nome do clube" value={nome} maxLength={60} onChange={(ev) => setNome(ev.target.value)} placeholder="nome do clube" className="mt-3 block h-12 w-full rounded-none border-b border-dashed border-cinza/60 bg-transparent font-revista text-[28px]! outline-none! focus:border-solid focus:border-bordo" />
          <input aria-label="Uma linha sobre o clube" value={sobre} maxLength={90} onChange={(ev) => setSobre(ev.target.value)} placeholder="uma linha sobre o clube" className="block h-11 w-full rounded-none border-b border-transparent bg-transparent text-[16px] outline-none! placeholder:text-cinza focus:border-bordo" />
          <div className="mt-3 flex items-center gap-3.5 rounded-2xl bg-bordo p-3.5 text-creme">
            {lendo ? <CapaLivro titulo={lendo.livro.titulo} capa={lendo.livro.capa ?? undefined} cor={corDoLivro(lendo.id)} className="w-10 [&>span:last-child]:hidden" /> : null}
            <span className="min-w-0"><span className="block text-[13px]">{lendo ? "lendo agora" : "a leitura do clube"}</span><span className="line-clamp-2 font-revista text-[20px] leading-tight">{lendo ? lendo.livro.titulo : "o próximo livro"}</span></span>
          </div>
          <p className="mt-4 text-[15px]">conversa, estante e jornada <span className="text-bordo">usam este visual</span></p>
        </div>
      </div>

      {/* uma escolha por vez */}
      <div className="relative z-10 flex flex-none flex-col rounded-t-3xl bg-creme-quente shadow-[0_-10px_30px_-16px_rgba(39,39,37,.4)] lg:w-[420px] lg:flex-col-reverse lg:justify-end lg:rounded-none lg:shadow-[0_0_30px_-16px_rgba(39,39,37,.4)]">
        {estado === "erro" ? <p role="alert" className="px-5 pt-3 text-[14px] font-semibold text-erro">não deu para salvar. tente de novo.</p> : null}
        <div className="h-[214px] overflow-y-auto px-5 pt-2 lg:h-auto lg:min-h-0 lg:flex-1 lg:pt-4">
          {aba === "visual" ? (
            <Parte titulo="escolha um visual pronto" acoes={<button type="button" className={acao} onClick={() => { const outros = TEMAS_CLUBE.filter((t) => t.id !== v.id?.tema); usarTema(outros[Math.floor(Math.random() * outros.length)].id); }}>surpresa</button>}>
              <ul className={`${trilho} lg:grid-cols-3`}>
                {[null, ...TEMAS_CLUBE].map((t) => {
                  const on = t ? v.id?.tema === t.id : !v.id;
                  return (
                    <li key={t?.id ?? "padrao"} className="flex-none">
                      <button type="button" aria-pressed={on} onClick={() => (t ? usarTema(t.id) : mudar({ id: null }))} className="block w-[104px] text-left lg:w-full">
                        <span className={`block h-[88px] overflow-hidden rounded-[10px] bg-creme ${anel(on)}`} style={t ? estiloDaIdentidade({ v: 1, tema: t.id, modo: "tema" }) : undefined}>
                          <span className="block h-11 bg-rosa-fundo" style={t ? { background: "var(--club-banner)" } : undefined} />
                          <span className="block bg-creme px-2 pt-1.5 pb-4 text-[19px] leading-tight text-bordo" style={{ fontFamily: t ? "var(--club-heading-font)" : "var(--font-fraunces)", fontStyle: t ? "var(--club-heading-style)" : undefined, fontWeight: t ? "var(--club-heading-weight)" : undefined } as CSSProperties}>Clube</span>
                        </span>
                        <span className="mt-2 block text-[12px] leading-tight font-semibold">{t ? nomeDoTema(t.nome) : "padrão do app"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Parte>
          ) : aba === "cor" ? (
            <Parte titulo="uma cor, e o resto combina" acoes={id.modo === "simples" ? <button type="button" className={acao} onClick={() => mudarId({ modo: "tema", simples: undefined, padrao: undefined })}>a do visual</button> : null}>
              <div className="grid grid-cols-6 justify-items-center gap-x-2 gap-y-3 pt-1">
                {CORES.map(([n, c]) => <button key={c} type="button" aria-label={n} aria-pressed={id.simples?.principal === c} onClick={() => usarCor(c, ehEscura(p))} className={`size-11 rounded-full ${anel(id.modo === "simples" && id.simples?.principal === c)}`} style={{ background: c }} />)}
                <label className="relative grid size-11 cursor-pointer place-items-center rounded-full border-[1.5px] border-dashed border-cinza text-[20px] has-[:focus-visible]:outline-2">
                  <span aria-hidden>+</span>
                  <input type="color" aria-label="Outra cor" value={id.simples?.principal ?? p.primaria} onChange={(ev) => usarCor(ev.target.value, ehEscura(p), "outra-cor")} className="absolute inset-0 size-full cursor-pointer opacity-0" />
                </label>
              </div>
              <label className="mt-1.5 flex min-h-11 w-fit items-center gap-2.5 text-[14px] font-semibold"><input type="checkbox" checked={ehEscura(p)} onChange={(ev) => usarCor(id.simples?.principal ?? p.primaria, ev.target.checked)} className="size-5 accent-bordo" />fundo escuro</label>
            </Parte>
          ) : aba === "letra" ? (
            <Parte titulo="a letra dos títulos">
              <ul className="grid grid-cols-2 gap-1.5 p-1 lg:grid-cols-1 lg:gap-2">
                {TIPOGRAFIAS.map((t) => (
                  <li key={t.id} className="min-w-0"><button type="button" aria-pressed={!!v.id && letra === t.id} onClick={() => mudarId({ tipografia: t.id })} className={`block h-11 w-full truncate rounded-[10px] bg-creme px-3 text-[18px] lg:h-16 lg:text-[24px] ${anel(!!v.id && letra === t.id)}`} style={{ fontFamily: t.familia, fontStyle: t.italico ? "italic" : "normal", fontWeight: t.peso }}>{nome || clube.nome}</button></li>
                ))}
              </ul>
            </Parte>
          ) : aba === "capa" ? (
            <Parte titulo={v.capa ? "foto de capa" : "a capa do clube"} acoes={<>{v.capa ? <button type="button" className={acao} onClick={() => mudar({ capa: null })}>tirar</button> : null}<button type="button" className={acao} onClick={() => escolherCapa.current?.click()}>{v.capa ? "trocar foto" : "usar uma foto"}</button></>}>
              <ul className={`${trilho} lg:grid-cols-3`}>
                {[null, ...ESTAMPAS].map((t) => {
                  const on = !v.capa && !!v.id && estampa === t;
                  const desenho = t && t !== "nenhum" ? padraoCss(t, p.primaria, 2, 0.4) : null;
                  const liso = misturar(p.complementar, p.fundo, 0.35);
                  const doVisual = (estiloDaIdentidade({ ...id, padrao: undefined }) as Record<string, string>)["--club-banner"];
                  return (
                    <li key={t ?? "visual"} className="flex-none">
                      <button type="button" aria-pressed={on} onClick={() => mudarId({ padrao: t ? { tipo: t, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] } : undefined }, "", { capa: null })} className="block w-[84px] text-center lg:w-full">
                        <span className={`block h-[84px] rounded-[10px] ${anel(on)}`} style={{ background: t ? (desenho ? `${desenho}, ${liso}` : liso) : doVisual }} />
                        <span className="mt-2 block truncate text-[12px] font-semibold">{!t ? "do visual" : t === "nenhum" ? "lisa" : NOME_PADRAO[t]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Parte>
          ) : (
            <Parte titulo={comSelo ? "o selo do clube" : "a foto do clube"} acoes={<>{v.foto ? <button type="button" className={acao} onClick={() => mudar({ foto: null })}>tirar foto</button> : null}<button type="button" className={acao} onClick={() => escolherFoto.current?.click()}>{v.foto ? "trocar foto" : "usar uma foto"}</button></>}>
              <ul className={`${trilho} items-center !pb-2 lg:grid-cols-4`}>
                <li className="flex-none lg:col-span-4"><label className="block text-[12px] font-semibold">letras<input value={e.texto} maxLength={4} onChange={(ev) => mudarId({ emblema: { ...e, texto: ev.target.value.replace(/[<>{}]/g, "").toUpperCase(), noAvatar: true } }, "letras")} className="mt-1 block h-11 w-[76px] rounded-[10px] bg-creme px-2 text-center text-[16px] font-semibold uppercase ring-1 ring-linha outline-none focus:ring-2 focus:ring-bordo" /></label></li>
                {FORMATOS_EMBLEMA.map((f) => (
                  <li key={f} className="flex-none"><button type="button" aria-label={NOME_FORMATO[f]} aria-pressed={!!v.id && comSelo && e.formato === f} onClick={() => mudarId({ emblema: { ...e, formato: f, noAvatar: true } })} className={`grid size-[68px] place-items-center rounded-[10px] bg-creme lg:h-20 lg:w-full ${anel(!!v.id && comSelo && e.formato === f)}`}><span style={estiloDaIdentidade(id)}><Emblema e={{ ...e, formato: f }} paleta={p} tamanho={54} className="block" /></span></button></li>
                ))}
              </ul>
              <ul className={`${trilho} lg:grid-cols-6`}>
                {SIMBOLOS.map((s) => (
                  <li key={s} className="flex-none"><button type="button" aria-label={NOME_SIMBOLO[s]} aria-pressed={!!v.id && comSelo && e.simbolo === s} onClick={() => mudarId({ emblema: { ...e, simbolo: s, noAvatar: true } })} className={`grid size-11 place-items-center rounded-[10px] bg-creme text-[12px] font-semibold ${anel(!!v.id && comSelo && e.simbolo === s)}`}>{s === "nenhum" ? "sem" : <svg aria-hidden width="24" height="24" viewBox="0 0 24 24"><IconeSimbolo s={s} cor="currentColor" x={12} y={12} tamanho={24} /></svg>}</button></li>
                ))}
              </ul>
            </Parte>
          )}
        </div>
        <nav aria-label="O que mudar" className="grid flex-none grid-cols-5 border-t border-linha px-3 pb-[max(8px,env(safe-area-inset-bottom))] lg:border-t-0 lg:border-b lg:pt-2 lg:pb-0">
          {ABAS.map((a) => <button key={a} type="button" aria-pressed={aba === a} onClick={() => setAba(a)} className={`h-14 border-t-[3px] text-[14px] font-semibold lg:border-t-0 lg:border-b-[3px] ${aba === a ? "border-bordo text-bordo" : "border-transparent text-cinza"}`}>{a}</button>)}
        </nav>
      </div>
      {entrada("foto")}
      {entrada("capa")}
      {ajustando ? (
        <AjustarFoto
          src={ajustando.src}
          formato={ajustando.qual === "foto" ? "foto" : "clube"}
          onCancelar={fecharAjuste}
          onPronto={(url) => {
            if (ajustando.qual === "capa") mudar({ capa: url });
            // quem escolhe uma foto quer vê-la: o selo sai do lugar dela
            else mudar({ foto: url, id: v.id?.emblema ? { ...v.id, emblema: { ...v.id.emblema, noAvatar: false } } : v.id });
            fecharAjuste();
          }}
        />
      ) : null}
    </div>,
    document.body,
  );
}

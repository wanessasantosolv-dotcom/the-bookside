"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AjustarFoto } from "@/components/AjustarFoto";
import { CapaLivro } from "@/components/CapaLivro";
import { useClube } from "@/components/clube/Contexto";
import { Emblema, IconeSimbolo } from "@/components/clube/Emblema";
import { anel, Cores, Fundo, Letras, Temas } from "@/components/clube/TemaECor";
import { editarClube } from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import { capaIlustrada } from "@/lib/artes-clube";
import { capaEstampada, comCor, corDoClube, emblemaDe, estiloDaIdentidade, fundoEscuro, lerIdentidade, NOME_FORMATO, NOME_SIMBOLO, PADRAO_DO_TEMA, paletaDe, temaDoId, TEMAS_ILUSTRADOS, type CorClube, type FormatoEmblema, type Identidade, type Padrao, type Simbolo } from "@/lib/identidade";

/*
 * A identidade do clube, editada no próprio clube: tocar na capa, no selo ou no
 * nome muda ali mesmo, e o painel leva em cinco passos: tema, cor, letra, capa e selo. Nada vale para o
 * clube até salvar. Fica fora da pele do clube (portal), para o painel ter
 * sempre as cores do app.
 */

const ABAS = ["tema", "cor", "letra", "capa", "selo"] as const;
type Aba = (typeof ABAS)[number];
/** o que o desfazer guarda; `id` nulo é o visual padrão do app */
type Visual = { id: Identidade | null; foto: string | null; capa: string | null };

const BASE: Identidade = { v: 1, tema: "capitulo-um", modo: "tema" };
const SELOS: FormatoEmblema[] = ["estrela", "circulo", "postal"];
const DO_SELO: Simbolo[] = ["nenhum", "livro-aberto", "lua", "sol", "flor", "chave", "marcador"];
const ESTAMPAS: [Padrao, string][] = [["nenhum", "lisa"], ["listras", "listras"], ["xadrez", "xadrez"], ["vichy", "vichy"], ["bolas", "bolinhas"], ["zigue", "zigue-zague"]];
const VAO = "ring-offset-creme-quente";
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

export function EditorIdentidade({ aoFechar }: { aoFechar: () => void }) {
  const { clube, lendo, recarregar } = useClube();
  const [inicial] = useState<Visual>(() => ({ id: lerIdentidade(clube.identidade), foto: clube.foto ?? null, capa: clube.capa }));
  const [v, setV] = useState(inicial);
  const [antes, setAntes] = useState<Visual[]>([]);
  const [nome, setNome] = useState(clube.nome);
  const [sobre, setSobre] = useState(clube.descricao ?? "");
  const [aba, setAba] = useState<Aba>("tema");
  const [estado, setEstado] = useState<"parado" | "salvando" | "erro">("parado");
  const [ajustando, setAjustando] = useState<{ src: string; qual: "foto" | "capa" } | null>(null);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const escolherCapa = useRef<HTMLInputElement>(null);
  const ultima = useRef("");

  const id = v.id ?? BASE;
  const p = paletaDe(id);
  const e = emblemaDe(id, nome || clube.nome);
  const estampa = id.padrao?.onde.includes("banner") ? id.padrao.tipo : null;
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
  /** trocar o tema recomeça letra e estampa e tira a foto da capa; a cor escolhida e o selo ficam */
  const usarTema = (tema: Identidade["tema"]) => {
    const manterCor = !!temaDoId(id.tema).ilustrado && id.modo === "simples";
    mudarId({ tema, ...(manterCor ? {} : { modo: "tema", simples: undefined }), cores: undefined, tipografia: undefined, padrao: undefined, familia: undefined, cartoes: undefined }, "", { capa: null });
  };
  /** nos temas de antes, que não têm desenho, a estampa do topo acompanha a cor */
  const usarCor = (c: CorClube) =>
    mudarId({ ...comCor(c, fundoEscuro(id)), padrao: temaDoId(id.tema).ilustrado ? id.padrao : { tipo: estampa ?? PADRAO_DO_TEMA[id.tema].padrao, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] } });
  const usarFundo = (escuro: boolean) => {
    const c = corDoClube(id);
    mudarId(c ? comCor(c, escuro) : { modo: "simples", cores: undefined, simples: { principal: id.simples?.principal ?? p.primaria, complementar: id.simples?.complementar ?? p.complementar, escuro } });
  };
  // a capa: o desenho do tema, uma estampa na mesma cor ou uma foto. Num tema de antes, o desenho é o banner dele
  const ilustrado = temaDoId(id.tema).ilustrado;
  const tintas = (corDoClube(id) ?? ilustrado?.cor ?? TEMAS_ILUSTRADOS[0].ilustrado!.cor).tintas;
  const doTema = ilustrado ? capaIlustrada(ilustrado.desenho, tintas, true) : (estiloDaIdentidade({ ...id, padrao: undefined }) as Record<string, string>)["--club-banner"];
  const usarEstampa = (tipo: Padrao | null) => mudarId({ padrao: tipo ? { tipo, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] } : undefined }, "", { capa: null });
  const fundoDaEstampa = (tipo: Padrao) => (ilustrado ? capaEstampada(tipo, tintas) : (estiloDaIdentidade({ ...id, padrao: { tipo, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] } }) as Record<string, string>)["--club-banner"]);
  const usarFoto = () => {
    if (v.foto && comSelo && v.id) mudarId({ emblema: { ...e, noAvatar: false } });
    else escolherFoto.current?.click();
  };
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
        <div className="h-[286px] overflow-y-auto px-5 pt-2 lg:h-auto lg:min-h-0 lg:flex-1 lg:pt-4">
          {aba === "tema" ? (
            <Parte titulo="primeiro, o tema" acoes={<button type="button" className={acao} onClick={() => setAba("cor")}>próximo: a cor</button>}>
              <Temas id={v.id} aoMudar={usarTema} sobre={VAO} altura="h-[72px] lg:h-20" className="grid grid-cols-3 gap-3 p-1" />
            </Parte>
          ) : aba === "cor" ? (
            <Parte titulo="agora, a cor" acoes={<button type="button" className={acao} onClick={() => setAba("letra")}>próximo: a letra</button>}>
              <div className="pt-2"><Cores id={v.id} aoMudar={usarCor} sobre={VAO} /></div>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-linha pt-4 text-[14px] font-semibold">
                fundo das telas
                <Fundo escuro={fundoEscuro(id)} aoMudar={usarFundo} />
              </div>
            </Parte>
          ) : aba === "letra" ? (
            <Parte titulo="a letra dos títulos" acoes={<button type="button" className={acao} onClick={() => setAba("capa")}>próximo: a capa</button>}>
              <div className="p-1">
                <Letras id={id} amostra={nome || clube.nome} sobre={VAO} aoMudar={(tipografia) => mudarId({ tipografia })} />
              </div>
            </Parte>
          ) : aba === "capa" ? (
            <Parte titulo="a capa, com ou sem foto" acoes={<button type="button" className={acao} onClick={() => setAba("selo")}>próximo: o selo</button>}>
              <div role="group" aria-label="Capa do clube" className="grid grid-cols-4 gap-x-3 gap-y-3 p-1">
                {([[null, "do tema"], ...ESTAMPAS] as [Padrao | null, string][]).map(([t, n]) => {
                  const on = !!v.id && !v.capa && estampa === t;
                  return (
                    <button key={n} type="button" aria-pressed={on} onClick={() => usarEstampa(t)} className="min-w-0 text-center">
                      <span className={`block h-[72px] rounded-xl lg:h-20 ${anel(on, VAO)}`} style={{ background: t ? fundoDaEstampa(t) : doTema }} />
                      <span className={`mt-1.5 block text-[12px] leading-tight ${on ? "font-semibold text-ameixa" : "text-cinza"}`}>{n}</span>
                    </button>
                  );
                })}
                <button type="button" aria-pressed={!!v.capa} onClick={() => escolherCapa.current?.click()} className="min-w-0 text-center">
                  <span className={`grid h-[72px] place-items-center rounded-xl bg-cover bg-center text-[22px] text-bordo lg:h-20 ${v.capa ? anel(true, VAO) : "border-[1.5px] border-dashed border-cinza/70"}`} style={v.capa ? { backgroundImage: `url("${v.capa}")` } : undefined}>{v.capa ? null : "+"}</span>
                  <span className={`mt-1.5 block text-[12px] leading-tight ${v.capa ? "font-semibold text-ameixa" : "text-cinza"}`}>{v.capa ? "trocar foto" : "uma foto"}</span>
                </button>
              </div>
            </Parte>
          ) : (
            <Parte titulo="por último, o selo ou uma foto" acoes={v.foto && !comSelo ? <button type="button" className={acao} onClick={() => escolherFoto.current?.click()}>trocar foto</button> : null}>
              <div role="group" aria-label="Selo do clube" className="grid grid-cols-4 gap-3 p-1">
                {SELOS.map((f) => {
                  const on = !!v.id && comSelo && e.formato === f;
                  return (
                    <button key={f} type="button" aria-pressed={on} onClick={() => mudarId({ emblema: { ...e, formato: f, noAvatar: true } })} className="min-w-0 text-center">
                      <span style={estiloDaIdentidade(id)} className={`grid h-[72px] place-items-center rounded-xl bg-creme ${on ? "" : "opacity-80"}`}><Emblema e={{ ...e, formato: f }} paleta={p} tamanho={56} className="block" /></span>
                      <span className={`mt-1.5 block text-[12px] leading-tight ${on ? "font-semibold text-bordo" : "text-cinza"}`}>{f === "circulo" ? "círculo" : NOME_FORMATO[f]}{on ? " ✓" : ""}</span>
                    </button>
                  );
                })}
                <button type="button" aria-pressed={!comSelo} onClick={usarFoto} className="min-w-0 text-center">
                  <span className="grid h-[72px] place-items-center rounded-xl border-[1.5px] border-dashed border-cinza/70 text-[22px] text-bordo">
                    {v.foto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={v.foto} alt="" className="size-14 rounded-full object-cover" />
                    ) : "+"}
                  </span>
                  <span className={`mt-1.5 block text-[12px] leading-tight ${comSelo ? "text-cinza" : "font-semibold text-bordo"}`}>uma foto{comSelo ? "" : " ✓"}</span>
                </button>
              </div>
              {comSelo ? (
                <>
                  <div role="group" aria-label="Símbolo do selo" className="mt-3 grid grid-cols-7 gap-1 px-1">
                    {DO_SELO.map((x) => {
                      const on = !!v.id && e.simbolo === x;
                      return (
                        <button key={x} type="button" aria-label={NOME_SIMBOLO[x]} aria-pressed={on} onClick={() => mudarId({ emblema: { ...e, simbolo: x, noAvatar: true } })} className={`grid h-11 place-items-center rounded-xl text-[13px] font-semibold ${on ? "bg-bordo text-creme" : "text-ameixa"}`}>
                          {x === "nenhum" ? "sem" : <svg aria-hidden width="24" height="24" viewBox="0 0 24 24"><IconeSimbolo s={x} cor="currentColor" x={12} y={12} tamanho={24} /></svg>}
                        </button>
                      );
                    })}
                  </div>
                  <label className="mt-2 flex items-center gap-3 px-1 text-[14px]">
                    letras do selo
                    <input value={e.texto} maxLength={4} onChange={(ev) => mudarId({ emblema: { ...e, texto: ev.target.value.replace(/[<>{}]/g, "").toUpperCase(), noAvatar: true } }, "letras")} className="h-11 w-[88px] rounded-[10px] bg-creme px-2 text-center text-[16px] font-semibold uppercase ring-1 ring-linha outline-none focus:ring-2 focus:ring-bordo" />
                  </label>
                </>
              ) : null}
            </Parte>
          )}
        </div>
        <nav aria-label="O que mudar" className="grid flex-none grid-cols-5 border-t border-linha px-3 pb-[max(8px,env(safe-area-inset-bottom))] lg:border-t-0 lg:border-b lg:pt-2 lg:pb-0">
          {ABAS.map((a, i) => <button key={a} type="button" aria-pressed={aba === a} onClick={() => setAba(a)} className={`h-14 border-t-[3px] text-[13px] font-semibold lg:border-t-0 lg:border-b-[3px] ${aba === a ? "border-bordo text-bordo" : "border-transparent text-cinza"}`}>{i + 1}. {a}</button>)}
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

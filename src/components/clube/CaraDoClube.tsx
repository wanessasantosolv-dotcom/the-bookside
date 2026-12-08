"use client";

import { useState, type ReactNode } from "react";
import { CapaDoClube } from "@/components/clube/CapaDoClube";
import { useClube } from "@/components/clube/Contexto";
import { EscolherFoto } from "@/components/clube/EscolherFoto";
import { Emblema } from "@/components/clube/Emblema";
import { editarClube } from "@/lib/clubes";
import {
  emblemaDe,
  estiloDaIdentidade,
  FORMATOS_EMBLEMA,
  identidadeInicial,
  lerIdentidade,
  NOME_FORMATO,
  NOME_PADRAO,
  NOME_SIMBOLO,
  padraoCss,
  paletaDe,
  SIMBOLOS,
  TEMAS_CLUBE,
  TIPOGRAFIAS,
  type Identidade,
  type Padrao,
} from "@/lib/identidade";

const ESTAMPAS: Padrao[] = ["nenhum", "listras", "xadrez", "vichy", "bolas", "pontilhado", "estrelas", "floral", "ondas", "losangos"];
const rotulo = "text-[12px] font-semibold text-cinza";
const chip = (on: boolean) => `min-h-10 flex-none rounded-pill border px-3.5 text-[13px] font-semibold ${on ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`;

const campo = "mt-1 block w-full rounded-xl border border-linha bg-creme-quente px-4 py-3 text-[15px] outline-none focus:border-bordo";

/** um grupo grande dos ajustes, com título e uma linha de explicação */
function Grupo({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }) {
  return (
    <div className="space-y-5 rounded-3xl border border-linha bg-creme-quente/60 p-5">
      <div>
        <h2 className="font-revista text-[21px] leading-tight text-ameixa">{titulo}</h2>
        {dica ? <p className="mt-0.5 text-[13px] text-cinza">{dica}</p> : null}
      </div>
      {children}
    </div>
  );
}

function Bloco({ titulo, dica, children }: { titulo: string; dica?: string; children: ReactNode }) {
  return (
    <div>
      <p className={rotulo}>{titulo}</p>
      {dica ? <p className="text-[12px] text-cinza">{dica}</p> : null}
      <div className="mt-2">{children}</div>
    </div>
  );
}

/** A prévia: um pedacinho do clube com a identidade escolhida, antes de salvar. */
export function Previa({ id, nome, foto, capa }: { id: Identidade; nome: string; foto: string | null; capa?: string | null }) {
  const p = paletaDe(id);
  const e = emblemaDe(id, nome);
  return (
    <div style={estiloDaIdentidade(id)} className="overflow-hidden rounded-2xl border border-linha bg-creme text-ameixa">
      {capa ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={capa} alt="" className="h-16 w-full object-cover" />
      ) : (
        <div className="h-16" style={{ background: "var(--club-banner)" }} />
      )}
      <div className="-mt-7 flex items-end gap-3 px-4">
        {e.noAvatar || !foto ? (
          <Emblema e={e} paleta={p} tamanho={56} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto} alt="" className="size-14 rounded-full border-4 border-creme object-cover" />
        )}
        <p className="truncate pb-1 font-revista text-[22px] leading-tight">{nome || "Seu clube"}</p>
      </div>
      <div className="flex items-center gap-2 p-4">
        <span className="flex h-9 flex-1 items-center rounded-xl bg-bordo px-3 text-[13px] font-semibold text-creme">lendo · faltam 12 dias</span>
        <span className="flex h-9 items-center rounded-pill bg-creme-quente px-3 text-[12px] font-semibold text-bordo">Marcar página</span>
      </div>
    </div>
  );
}

/** A fileira de temas, usada nos ajustes e na criação do clube. */
export function EscolherTema({ id, aoMudar }: { id: Identidade; aoMudar: (x: Partial<Identidade>) => void }) {
  return (
    <ul className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
      {TEMAS_CLUBE.map((t) => {
        const on = id.tema === t.id && id.modo === "tema";
        return (
          <li key={t.id} className="flex-none">
            <button
              type="button"
              aria-pressed={on}
              onClick={() => aoMudar({ tema: t.id, modo: "tema", simples: undefined, cores: undefined, tipografia: undefined })}
              className={`flex w-[118px] flex-col overflow-hidden rounded-2xl border-2 text-left ${on ? "border-bordo" : "border-linha"}`}
            >
              <span className="flex h-12" style={{ background: t.paleta.fundo }}>
                {[t.paleta.primaria, t.paleta.complementar, t.paleta.destaque].map((c) => (
                  <span key={c} className="m-2 mr-0 size-6 rounded-full" style={{ background: c }} />
                ))}
              </span>
              <span className="block px-2.5 py-2">
                <span className="block truncate text-[12.5px] font-semibold text-tinta">{t.nome}</span>
                <span className="line-clamp-2 block text-[11px] leading-snug text-cinza">{t.descricao}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Onde o clube ganha a cara dele: tema, cores, letra, selo e estampa do banner. */
export function CaraDoClube() {
  const { clube, recarregar } = useClube();
  const [id, setId] = useState<Identidade>(() => lerIdentidade(clube.identidade) ?? identidadeInicial());
  const [nome, setNome] = useState(clube.nome);
  const [descricao, setDescricao] = useState(clube.descricao ?? "");
  const [foto, setFoto] = useState<string | null>(clube.foto ?? null);
  const [capa, setCapa] = useState<string | null>(clube.capa);
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  const mudar = (x: Partial<Identidade>) => {
    setId((a) => ({ ...a, ...x }));
    setEstado("parado");
  };
  const e = emblemaDe(id, nome || clube.nome);
  const tipo = id.tipografia ?? TEMAS_CLUBE.find((t) => t.id === id.tema)?.tipografia;
  const estampa = id.padrao?.onde.includes("banner") ? id.padrao.tipo : "nenhum";
  const p = paletaDe(id);

  async function salvar() {
    setEstado("salvando");
    try {
      if (!nome.trim()) throw new Error("sem nome");
      const mudouFoto = foto !== (clube.foto ?? null);
      // quem escolhe uma foto nova quer vê-la: o selo deixa de ser o avatar
      const ident = mudouFoto && foto && id.emblema?.noAvatar ? { ...id, emblema: { ...id.emblema, noAvatar: false } } : id;
      await editarClube(clube.id, { nome: nome.trim(), descricao: descricao.trim() || null, capa, ...(mudouFoto ? { foto } : {}), identidade: ident });
      setId(ident);
      setEstado("salvo");
      recarregar();
    } catch {
      setEstado("erro");
    }
  }

  return (
    <section aria-label="Identidade do clube" className="space-y-7">
      <div className="sticky top-[calc(var(--topo)+8px)] z-10">
        <Previa id={id} nome={nome} foto={foto} capa={capa} />
      </div>

      <Grupo titulo="Nome e apresentação">
        <label className="block">
          <span className={rotulo}>Nome do clube</span>
          <input value={nome} onChange={(ev) => { setNome(ev.target.value.slice(0, 60)); setEstado("parado"); }} className={campo} />
        </label>
        <label className="block">
          <span className={rotulo}>Uma linha sobre o clube (opcional)</span>
          <input value={descricao} onChange={(ev) => { setDescricao(ev.target.value.slice(0, 90)); setEstado("parado"); }} placeholder="Clássicos às quintas" className={`${campo} placeholder:text-cinza/70`} />
        </label>
      </Grupo>

      <Grupo titulo="Fotos" dica="A foto é o rostinho do clube (redonda). A capa é a imagem larga do topo.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <span className={rotulo}>Foto do clube</span>
            <div className="mt-1">
              <EscolherFoto valor={foto} aoMudar={(f) => { setFoto(f); setEstado("parado"); }} />
            </div>
          </div>
          <div>
            <span className={rotulo}>Capa</span>
            <div className="mt-1">
              <CapaDoClube valor={capa} aoMudar={(c) => { setCapa(c); setEstado("parado"); }} />
            </div>
          </div>
        </div>
      </Grupo>

      <Grupo titulo="Visual" dica="Vale para todas as telas do clube, para todo mundo.">
      <Bloco titulo="Tema" dica="Um ponto de partida com cores, letra e banner combinando.">
        <EscolherTema id={id} aoMudar={mudar} />
      </Bloco>

      <Bloco titulo="Cores do clube" dica="Opcional: escolha duas cores e o resto da paleta sai delas.">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-pressed={id.modo === "simples"}
            onClick={() => mudar(id.modo === "simples" ? { modo: "tema", simples: undefined } : { modo: "simples", simples: id.simples ?? { principal: p.primaria, complementar: p.complementar, escuro: false } })}
            className={chip(id.modo === "simples")}
          >
            {id.modo === "simples" ? "Usando cores próprias" : "Usar cores próprias"}
          </button>
          {id.modo === "simples" && id.simples ? (
            <>
              {(["principal", "complementar"] as const).map((k) => (
                <label key={k} className="flex items-center gap-2 text-[13px] text-tinta">
                  <input type="color" value={id.simples![k]} onChange={(ev) => mudar({ simples: { ...id.simples!, [k]: ev.target.value.toUpperCase() } })} className="size-10 cursor-pointer rounded-full border border-linha bg-transparent" />
                  {k}
                </label>
              ))}
              <label className="flex items-center gap-2 text-[13px] text-tinta">
                <input type="checkbox" checked={id.simples.escuro} onChange={(ev) => mudar({ simples: { ...id.simples!, escuro: ev.target.checked } })} className="size-5 accent-[var(--color-bordo)]" />
                fundo escuro
              </label>
            </>
          ) : null}
        </div>
      </Bloco>

      <Bloco titulo="Letra dos títulos">
        <div className="flex flex-wrap gap-2">
          {TIPOGRAFIAS.map((t) => (
            <button key={t.id} type="button" aria-pressed={tipo === t.id} onClick={() => mudar({ tipografia: t.id })} className={`${chip(tipo === t.id)} !font-normal`}>
              <span style={{ fontFamily: t.familia, fontStyle: t.italico ? "italic" : "normal", fontWeight: t.peso }} className="text-[16px]">
                {t.nome}
              </span>
            </button>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Selo do clube" dica="Um carimbo com as iniciais. Pode aparecer no lugar da foto.">
        <div className="flex items-center gap-4">
          <Emblema e={e} paleta={p} tamanho={72} />
          <div className="min-w-0 flex-1 space-y-2">
            <label className="flex items-center gap-2 text-[13px] text-tinta">
              <span className="w-16 text-cinza">Letras</span>
              <input value={e.texto} onChange={(ev) => mudar({ emblema: { ...e, texto: ev.target.value.replace(/[<>{}]/g, "").slice(0, 4).toUpperCase() } })} className="h-10 w-24 rounded-xl border border-linha bg-creme-quente px-3 text-[15px] font-semibold tracking-widest uppercase outline-none focus:border-bordo" />
            </label>
            <label className="flex items-center gap-2 text-[13px] text-tinta">
              <input type="checkbox" checked={e.noAvatar} onChange={(ev) => mudar({ emblema: { ...e, noAvatar: ev.target.checked } })} className="size-5 accent-[var(--color-bordo)]" />
              usar o selo no lugar da foto
            </label>
          </div>
        </div>
        <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
          {FORMATOS_EMBLEMA.map((f) => (
            <button key={f} type="button" aria-pressed={e.formato === f} aria-label={NOME_FORMATO[f]} onClick={() => mudar({ emblema: { ...e, formato: f } })} className={`flex-none rounded-2xl border-2 p-1.5 ${e.formato === f ? "border-bordo" : "border-transparent"}`}>
              <Emblema e={{ ...e, formato: f }} paleta={p} tamanho={44} />
            </button>
          ))}
        </div>
        <div className="-mx-5 mt-1 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
          {SIMBOLOS.map((s) => (
            <button key={s} type="button" aria-pressed={e.simbolo === s} onClick={() => mudar({ emblema: { ...e, simbolo: s } })} className={chip(e.simbolo === s)}>
              {NOME_SIMBOLO[s]}
            </button>
          ))}
        </div>
      </Bloco>

      <Bloco titulo="Estampa do banner" dica="Aparece no topo quando o clube não tem foto de capa.">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
          {ESTAMPAS.map((t) => {
            const fundo = t === "nenhum" ? undefined : padraoCss(t, p.primaria, 2, 0.4);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={estampa === t}
                onClick={() => mudar({ padrao: t === "nenhum" ? undefined : { tipo: t, cor: "primaria", escala: 2, intensidade: 0.25, onde: ["banner"] } })}
                className={`flex w-[76px] flex-none flex-col items-center gap-1 rounded-2xl border-2 p-1.5 ${estampa === t ? "border-bordo" : "border-transparent"}`}
              >
                <span className="block h-11 w-full rounded-xl border border-linha" style={{ background: fundo ? `${fundo}, ${p.fundo2}` : p.fundo2 }} />
                <span className="truncate text-[11px] text-tinta">{t === "nenhum" ? "do tema" : NOME_PADRAO[t]}</span>
              </button>
            );
          })}
        </div>
      </Bloco>

      </Grupo>

      <div className="sticky bottom-[calc(var(--altura-menu,0px)+12px)] z-10 flex gap-3">
        <button type="button" disabled={estado === "salvando" || !nome.trim()} onClick={salvar} className="min-h-12 flex-1 rounded-pill bg-bordo text-[15px] font-semibold text-creme shadow-md disabled:opacity-50">
          {estado === "salvando" ? "Salvando…" : estado === "salvo" ? "Salvo" : "Salvar identidade"}
        </button>
        {clube.identidade ? (
          <button
            type="button"
            onClick={async () => {
              await editarClube(clube.id, { identidade: null }).catch(() => {});
              setId(identidadeInicial());
              recarregar();
            }}
            className="min-h-12 rounded-pill bg-creme px-4 text-[13px] font-semibold text-cinza shadow-md"
          >
            Visual padrão
          </button>
        ) : null}
      </div>
      {estado === "erro" ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </section>
  );
}

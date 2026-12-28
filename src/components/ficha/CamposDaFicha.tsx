"use client";

import { pareceSpoiler } from "@/lib/spoilers";
import { useRef, useState, type ReactNode } from "react";
import { type Quando, type Trecho, type ValoresDaFicha } from "@/components/ficha/valores";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import { diaLocal } from "@/lib/datas";
import { formatos } from "@/lib/formatos";
import { CRITERIOS, RECOMENDARIA, RELERIA, SENSACOES } from "@/lib/marginalia";

const PRINCIPAIS = ["envolvente", "reflexiva", "marcante", "tensa", "comovente", "lenta", "divertida", "intensa"];
const TODAS = [...new Set([...PRINCIPAIS, ...SENSACOES.flatMap((s) => s.opcoes)])];
const min = (t: string) => t.toLocaleLowerCase("pt-BR");
export const campoDaFicha = "block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] text-ameixa outline-none placeholder:text-cinza/70 focus:border-bordo";

function Escolha({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`${on ? "inverso border-rosa-claro bg-rosa-claro font-semibold" : "border-linha bg-creme-quente"} inline-flex min-h-10 items-center justify-center gap-2 rounded-pill border px-4 text-[13px] text-ameixa`}>
      {children}
    </button>
  );
}

/** uma linha que abre: é assim que a ficha cresce */
export function ParteDaFicha({ nome, resumo, aberta: inicial = false, children }: { nome: string; resumo?: string; aberta?: boolean; children: ReactNode }) {
  const [aberta, setAberta] = useState(inicial);
  return (
    <div className="border-t border-linha">
      <button type="button" aria-expanded={aberta} onClick={() => setAberta((v) => !v)} className="flex min-h-13 w-full items-center justify-between gap-4 text-left text-[15px] text-ameixa">
        <span className="flex-none">{nome}</span>
        <span className="min-w-0 truncate text-[13px] text-cinza">{aberta ? "fechar" : resumo || "+"}</span>
      </button>
      {aberta ? <div className="pb-5">{children}</div> : null}
    </div>
  );
}

function Secao({ nome, children }: { nome: string; children: ReactNode }) {
  return <section className="space-y-3">
    <h3 className="text-[17px] font-semibold tracking-tight text-ameixa">{nome}</h3>
    {children}
  </section>;
}

/** Uma ficha compartilhada: o essencial fica visível e os detalhes são opcionais. */
export function CamposDaFicha({
  v,
  onMudar,
  naEstante = true,
  datas,
  anotacoes = [],
  depoisDoTexto,
  aoFavoritar,
  children,
}: {
  v: ValoresDaFicha;
  onMudar: (v: ValoresDaFicha) => void;
  /** favorito, sensações, datas e recomendação ficam na estante pessoal */
  naEstante?: boolean;
  /** "Terminei" ou "Parei": mostra datas e formato */
  datas?: "terminei" | "parei";
  /** trechos já guardados que podem entrar na ficha */
  anotacoes?: Trecho[];
  depoisDoTexto?: ReactNode;
  aoFavoritar?: ReactNode;
  /** partes próprias de cada lugar (ex.: perguntas do clube) */
  children?: ReactNode;
}) {
  const mudar = (d: Partial<ValoresDaFicha>) => onMudar({ ...v, ...d });
  const abasRef = useRef<HTMLDivElement>(null);
  const [aba, setAba] = useState<"essencial" | "detalhes">("essencial");
  const [maisSensacoes, setMaisSensacoes] = useState(() => v.sensacoes.some((s) => !PRINCIPAIS.includes(min(s))));
  const trechos = v.trechos.filter((t) => t.texto.trim()).length;
  const opcoes = [...(maisSensacoes ? TODAS : PRINCIPAIS), ...v.sensacoes.map(min).filter((s) => !TODAS.includes(s))];
  const hoje = diaLocal();
  const fora = anotacoes.filter((t) => !v.trechos.some((x) => x.texto.trim() === t.texto.trim())).slice(0, 12);
  return (
    <div>
      <div data-nota-ficha className="inverso rounded-2xl bg-manteiga px-4 py-4 text-bordo sm:px-5">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[15px] font-semibold">sua nota</p>
          {naEstante ? (
            <button type="button" aria-label={v.favorito ? "Tirar dos favoritos" : "Favoritar"} aria-pressed={v.favorito}
              onClick={() => mudar({ favorito: !v.favorito })}
              className={`grid size-11 shrink-0 place-items-center rounded-full border ${v.favorito ? "border-bordo bg-bordo text-manteiga" : "border-bordo/40 text-bordo"}`}>
              <svg aria-hidden width="21" height="21" viewBox="0 0 24 24" fill={v.favorito ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
              </svg>
            </button>
          ) : null}
        </div>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-2">
          <EstrelasEscolha valor={v.nota} onMudar={(nota) => mudar({ nota })} rotulo="Sua nota" tamanho={30} />
          <span className="font-medium text-[34px] leading-tight tracking-tight tabular-nums">{v.nota ? v.nota.toLocaleString("pt-BR") : "–"}</span>
        </div>
        {v.nota ? (
          <button type="button" onClick={() => mudar({ nota: 0 })} className="min-h-10 text-[12px] text-bordo/80 underline">limpar nota</button>
        ) : (
          <p className="py-2 text-[12px] text-bordo/80">Toque para avaliar, ou escreva sem dar nota.</p>
        )}
      </div>
      {naEstante && v.favorito ? aoFavoritar : null}

      <div ref={abasRef} role="group" aria-label="Partes da ficha" className="my-5 flex scroll-mt-6 gap-1 rounded-pill bg-linha/60 p-1">
        {(["essencial", "detalhes"] as const).map((parte) => (
          <button key={parte} type="button" aria-pressed={aba === parte} onClick={() => setAba(parte)}
            className={`min-h-11 flex-1 rounded-pill px-3 text-[15px] ${aba === parte ? "bg-creme-quente font-semibold text-bordo" : "text-cinza"}`}>
            {parte === "essencial" ? "Essencial" : "Detalhes"}
          </button>
        ))}
      </div>

      <div hidden={aba !== "essencial"}>
        <div className="space-y-6">
          {datas ? (
            <Secao nome={datas === "parei" ? "quando parou?" : "quando terminou?"}>
              <div className="flex items-center gap-2">
                <input type="date" value={v.quando === "dia" ? v.fim : ""} max={hoje}
                  onChange={(e) => mudar({ quando: e.target.value ? "dia" : "nao", fim: e.target.value })}
                  aria-label={datas === "parei" ? "Dia em que parou" : "Dia em que terminou"} className={`${campoDaFicha} min-w-0 flex-1`} />
                {v.quando !== "dia" || v.fim !== hoje ? (
                  <button type="button" onClick={() => mudar({ quando: "dia", fim: hoje })} className="min-h-11 flex-none rounded-pill border border-bordo/40 px-3 text-[13px] font-semibold text-bordo">hoje</button>
                ) : null}
              </div>
              {v.quando === "mes" || v.quando === "ano" ? (
                <p className="mt-2 text-[12px] text-cinza">
                  agora: {v.quando === "mes" ? new Date(`${v.fim.slice(0, 7)}-15T12:00:00`).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }) : v.fim.slice(0, 4)}
                </p>
              ) : null}
              <button type="button" onClick={() => { setAba("detalhes"); abasRef.current?.scrollIntoView({ block: "start" }); }} className="min-h-10 text-[13px] font-semibold text-bordo">
                só lembra o mês ou o ano? e quando começou →
              </button>
            </Secao>
          ) : null}
          {naEstante ? (
            <Secao nome="como foi a leitura?">
              <div className="flex flex-wrap gap-2">
                {opcoes.map((s) => {
                  const on = v.sensacoes.some((x) => min(x) === s);
                  return (
                    <Escolha key={s} on={on} onClick={() => mudar({ sensacoes: on ? v.sensacoes.filter((x) => min(x) !== s) : [...v.sensacoes, s] })}>
                      {s}
                    </Escolha>
                  );
                })}
              </div>
              <button type="button" onClick={() => setMaisSensacoes((x) => !x)} className="min-h-10 text-[13px] font-semibold text-bordo">
                {maisSensacoes ? "− menos" : "+ mais"}
              </button>
            </Secao>
          ) : null}

          <Secao nome="minha resenha">
            <p className="text-right text-[11px] text-cinza">{v.texto.length.toLocaleString("pt-BR")} caracteres</p>
            <textarea value={v.texto} onChange={(e) => mudar({ texto: e.target.value })} maxLength={8000} rows={5} placeholder="O que ficou com você depois da última página?" aria-label="Resenha" className={`${campoDaFicha} resize-y leading-relaxed`} />
            {v.texto.trim() ? (
              <label className="flex min-h-11 items-center gap-3 text-[15px] text-tinta">
                <input type="checkbox" checked={v.spoiler} onChange={(e) => mudar({ spoiler: e.target.checked })} className="size-5 accent-bordo" />
                Minha resenha contém spoilers
              </label>
            ) : null}
            {!v.spoiler && pareceSpoiler(v.texto) ? (
              <div role="status" className="flex items-center gap-3 rounded-2xl bg-rosa-fundo/60 px-4 py-3 text-[13px] text-ameixa">
                <span className="min-w-0 flex-1">parece que você conta algo da história. quer cobrir para quem ainda não leu?</span>
                <button type="button" onClick={() => mudar({ spoiler: true })} className="min-h-11 flex-none rounded-full bg-bordo px-4 text-[13px] font-semibold text-creme">marcar</button>
              </div>
            ) : null}
            {v.texto.trim() ? depoisDoTexto : null}
          </Secao>
          <button type="button" onClick={() => { setAba("detalhes"); abasRef.current?.scrollIntoView({ block: "start" }); }} className="min-h-11 w-full border-b border-linha pb-3 text-left text-[13px] font-semibold text-bordo">+ adicionar detalhes à ficha</button>
        </div>
      </div>

      <div hidden={aba !== "detalhes"}>
        <div className="space-y-6">
          <Secao nome="aspectos da obra">
            <ul className="divide-y divide-linha rounded-xl border border-linha bg-creme-quente px-3">
              {CRITERIOS.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-2 py-1 text-[15px] text-ameixa capitalize">
                  {c.nome}
                  <EstrelasEscolha limpavel tamanho={22} valor={v.notas[c.id] ?? 0} onMudar={(n) => mudar({ notas: { ...v.notas, [c.id]: n } })} rotulo={`Nota para ${c.nome}`} />
                </li>
              ))}
            </ul>
          </Secao>

          <Secao nome="personagem favorito">
            <input value={v.personagem} onChange={(e) => mudar({ personagem: e.target.value })} maxLength={80} aria-label="Personagem favorito" placeholder="Quem conquistou você?" className={campoDaFicha} />
          </Secao>

          <Secao nome={naEstante ? "trechos favoritos" : "trecho favorito"}>
            <div className="inverso space-y-3 rounded-xl bg-manteiga/70 p-3">
              {(v.trechos.length ? v.trechos : [{ texto: "", naFicha: true } as Trecho]).map((t, i, lista) => {
                const trocar = (d: Partial<Trecho>) => mudar({ trechos: lista.map((x, k) => (k === i ? { ...x, ...d } : x)) });
                return (
                  <div key={i}>
                    <textarea value={t.texto} onChange={(e) => trocar({ texto: e.target.value })} rows={2} maxLength={naEstante ? 1000 : 400} placeholder="Um trecho que ficou com você" aria-label={`Trecho ${i + 1}`} className={`${campoDaFicha} resize-y`} />
                    {naEstante && t.texto ? (
                      <div className="mt-1 flex items-center justify-between text-[13px] text-cinza">
                        <label className="flex items-center gap-2">
                          página
                          <input inputMode="numeric" value={t.pagina ?? ""} onChange={(e) => trocar({ pagina: Number(e.target.value.replace(/\D/g, "")) || undefined })} className="h-10 w-20 rounded-lg border border-campo bg-creme-quente px-2 text-[16px] text-ameixa" />
                        </label>
                        <button type="button" onClick={() => mudar({ trechos: lista.filter((_, k) => k !== i) })} className="min-h-10 px-1">
                          Tirar
                        </button>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
            {naEstante && trechos && trechos === v.trechos.length ? (
              <button type="button" onClick={() => mudar({ trechos: [...v.trechos, { texto: "", naFicha: true }] })} className="min-h-11 text-[13px] font-semibold text-bordo">
                + Outro trecho
              </button>
            ) : null}
            {fora.length ? (
              <div className="mt-3">
                <p className="text-[13px] text-cinza">Das suas anotações</p>
                <ul className="divide-y divide-linha">
                  {fora.map((t) => (
                    <li key={t.texto} className="flex items-center justify-between gap-3 text-[13px] text-tinta">
                      <span className="line-clamp-2">{t.texto}</span>
                      <button type="button" onClick={() => mudar({ trechos: [...v.trechos.filter((x) => x.texto.trim()), { ...t, naFicha: true }] })} className="min-h-11 flex-none font-semibold text-bordo">
                        Usar
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </Secao>

          {datas ? (
            <Secao nome="datas e formato">
              <p className="text-[13px] font-semibold text-tinta">{datas === "parei" ? "Quando parou?" : "Quando terminou?"}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ["dia", "Sei o dia"],
                    ["mes", "Só o mês"],
                    ["ano", "Só o ano"],
                    ["nao", "Não lembro"],
                  ] as [Quando, string][]
                )
                  .filter(([id]) => datas === "terminei" || id === "dia" || id === "nao")
                  .map(([id, nome]) => (
                    <Escolha key={id} on={v.quando === id} onClick={() => mudar({ quando: id, fim: id === "nao" ? "" : v.fim || hoje })}>
                      {nome}
                    </Escolha>
                  ))}
              </div>
              {v.quando === "dia" ? (
                <input type="date" value={v.fim} max={hoje} onChange={(e) => mudar({ fim: e.target.value })} aria-label="Dia" className={`${campoDaFicha} mt-3`} />
              ) : v.quando === "mes" ? (
                <div className="mt-3 flex gap-2">
                  <select value={v.fim.slice(5, 7)} onChange={(e) => mudar({ fim: `${v.fim.slice(0, 4)}-${e.target.value}-01` })} aria-label="Mês" className={campoDaFicha}>
                    {Array.from({ length: 12 }, (_, i) => (
                      <option key={i} value={String(i + 1).padStart(2, "0")}>
                        {new Date(2024, i, 1).toLocaleDateString("pt-BR", { month: "long" })}
                      </option>
                    ))}
                  </select>
                  <Ano v={v} mudar={mudar} />
                </div>
              ) : v.quando === "ano" ? (
                <div className="mt-3">
                  <Ano v={v} mudar={mudar} />
                </div>
              ) : null}
              <label className="mt-4 block">
                <span className="text-[13px] font-semibold text-tinta">Quando começou?</span>
                <input type="date" value={v.inicio} max={hoje} onChange={(e) => mudar({ inicio: e.target.value })} className={`${campoDaFicha} mt-2`} />
              </label>
              <p className="mt-4 text-[13px] font-semibold text-tinta">Formato</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {formatos.map((f) => (
                  <Escolha key={f.id} on={v.formato === f.id} onClick={() => mudar({ formato: v.formato === f.id ? undefined : f.id })}>
                    <svg aria-hidden viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={f.icone} /></svg>
                    {f.id === "ebook" ? "digital" : f.id === "fisico" ? "físico" : f.nome}
                  </Escolha>
                ))}
              </div>
            </Secao>
          ) : null}

          {naEstante ? (
            <Secao nome="minha experiência">
              <p className="text-[13px] font-semibold text-tinta">Recomendaria?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {RECOMENDARIA.map((o) => (
                  <Escolha key={o.id} on={v.recomendaria === o.id} onClick={() => mudar({ recomendaria: v.recomendaria === o.id ? undefined : o.id })}>
                    {o.nome}
                  </Escolha>
                ))}
              </div>
              <p className="mt-4 text-[13px] font-semibold text-tinta">Releria?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {RELERIA.map((o) => (
                  <Escolha key={o.id} on={v.releria === o.id} onClick={() => mudar({ releria: v.releria === o.id ? undefined : o.id })}>
                    {o.nome}
                  </Escolha>
                ))}
              </div>
            </Secao>
          ) : null}
        </div>
      </div>

      {children ? <div className="mt-5">{children}</div> : null}
    </div>
  );
}

function Ano({ v, mudar }: { v: ValoresDaFicha; mudar: (d: Partial<ValoresDaFicha>) => void }) {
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
      aria-label="Ano"
      className={`${campoDaFicha} max-w-32`}
    />
  );
}

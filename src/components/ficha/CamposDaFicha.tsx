"use client";

import { useState, type ReactNode } from "react";
import { fimDaFicha, soComNota, temConteudo, type Quando, type Trecho, type ValoresDaFicha } from "@/components/ficha/valores";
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
    <button type="button" aria-pressed={on} onClick={onClick} className={`${on ? "inverso border-rosa-claro bg-rosa-claro font-semibold" : "border-linha bg-creme-quente"} min-h-10 rounded-pill border px-3.5 text-[13px] text-ameixa`}>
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

/**
 * A ficha do app, a mesma em todo lugar. Começa só com as estrelas (e o coração);
 * depois da nota aparecem as outras partes, fechadas, para quem quiser contar mais.
 */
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
  const [cresceu, setCresceu] = useState(() => temConteudo(v));
  const [maisSensacoes, setMaisSensacoes] = useState(() => v.sensacoes.some((s) => !PRINCIPAIS.includes(min(s))));
  const aberta = cresceu || v.nota > 0;
  const aspectos = Object.keys(soComNota(v.notas)).length;
  const trechos = v.trechos.filter((t) => t.texto.trim()).length;
  const opcoes = [...(maisSensacoes ? TODAS : PRINCIPAIS), ...v.sensacoes.map(min).filter((s) => !TODAS.includes(s))];
  const fim = fimDaFicha(v);
  const hoje = diaLocal();
  const fora = anotacoes.filter((t) => !v.trechos.some((x) => x.texto.trim() === t.texto.trim())).slice(0, 12);
  const resumoDoFim = !fim
    ? v.formato
      ? formatos.find((f) => f.id === v.formato)?.nome
      : undefined
    : v.quando === "ano"
      ? fim.slice(0, 4)
      : new Date(`${fim}T12:00:00`).toLocaleDateString("pt-BR", v.quando === "mes" ? { month: "long", year: "numeric" } : { day: "numeric", month: "short", year: "numeric" });

  return (
    <div>
      <div className="flex flex-col items-center">
        <EstrelasEscolha valor={v.nota} onMudar={(nota) => mudar({ nota })} rotulo="Sua nota" tamanho={44} />
        {v.nota ? (
          <button type="button" onClick={() => (setCresceu(true), mudar({ nota: 0 }))} className="min-h-10 text-[13px] text-cinza">
            {v.nota.toLocaleString("pt-BR")} de 5 · <span className="underline">limpar</span>
          </button>
        ) : (
          <p className="flex min-h-10 items-center text-[13px] text-cinza">Toque para dar a nota</p>
        )}
        {naEstante ? (
          <button
            type="button"
            aria-pressed={v.favorito}
            onClick={() => mudar({ favorito: !v.favorito })}
            className={`mt-1 inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 text-[14px] font-semibold ${v.favorito ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
          >
            <svg aria-hidden width="17" height="17" viewBox="0 0 24 24" fill={v.favorito ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z" />
            </svg>
            {v.favorito ? "Favorito" : "Favoritar"}
          </button>
        ) : null}
        {v.favorito ? aoFavoritar : null}
        {aberta ? null : (
          <button type="button" onClick={() => setCresceu(true)} className="mt-1 min-h-11 text-[13px] font-semibold text-cinza">
            Escrever sem dar nota
          </button>
        )}
      </div>

      {aberta ? (
        <div className="mt-5">
          <p className="pb-2 text-[13px] text-cinza">Quer contar mais? É tudo opcional.</p>
          {naEstante ? (
            <ParteDaFicha nome="Como foi a leitura" resumo={v.sensacoes.map(min).join(", ")}>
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
              <button type="button" onClick={() => setMaisSensacoes((x) => !x)} className="mt-1 min-h-10 text-[13px] font-semibold text-bordo">
                {maisSensacoes ? "Ver menos" : "Ver mais"}
              </button>
            </ParteDaFicha>
          ) : null}

          <ParteDaFicha nome="Resenha" resumo={v.texto.trim()} aberta={!!v.texto.trim()}>
            <textarea value={v.texto} onChange={(e) => mudar({ texto: e.target.value })} maxLength={8000} rows={5} placeholder="O que você achou?" aria-label="Resenha" className={`${campoDaFicha} resize-y leading-relaxed`} />
            {v.texto.trim() ? (
              <label className="flex min-h-11 items-center gap-3 text-[14px] text-tinta">
                <input type="checkbox" checked={v.spoiler} onChange={(e) => mudar({ spoiler: e.target.checked })} className="size-5 accent-bordo" />
                Tem spoiler
              </label>
            ) : null}
            {v.texto.trim() ? depoisDoTexto : null}
          </ParteDaFicha>

          {children}

          <ParteDaFicha nome="Aspectos" resumo={aspectos ? `${aspectos} de 4` : undefined}>
            <ul>
              {CRITERIOS.map((c) => (
                <li key={c.id} className="flex items-center justify-between text-[14px] text-ameixa">
                  {c.nome}
                  <EstrelasEscolha limpavel tamanho={22} valor={v.notas[c.id] ?? 0} onMudar={(n) => mudar({ notas: { ...v.notas, [c.id]: n } })} rotulo={`Nota para ${c.nome}`} />
                </li>
              ))}
            </ul>
          </ParteDaFicha>

          <ParteDaFicha nome="Personagem favorita" resumo={v.personagem.trim()}>
            <input value={v.personagem} onChange={(e) => mudar({ personagem: e.target.value })} maxLength={80} aria-label="Personagem favorita" className={campoDaFicha} />
          </ParteDaFicha>

          <ParteDaFicha nome={naEstante ? "Trechos" : "Trecho"} resumo={trechos ? (trechos === 1 ? "1 trecho" : `${trechos} trechos`) : undefined}>
            <div className="space-y-3">
              {(v.trechos.length ? v.trechos : [{ texto: "", naFicha: true } as Trecho]).map((t, i, lista) => {
                const trocar = (d: Partial<Trecho>) => mudar({ trechos: lista.map((x, k) => (k === i ? { ...x, ...d } : x)) });
                return (
                  <div key={i}>
                    <textarea value={t.texto} onChange={(e) => trocar({ texto: e.target.value })} rows={2} maxLength={naEstante ? 1000 : 400} placeholder="Um trecho que ficou com você" aria-label={`Trecho ${i + 1}`} className={`${campoDaFicha} resize-y`} />
                    {naEstante && t.texto ? (
                      <div className="mt-1 flex items-center justify-between text-[13px] text-cinza">
                        <label className="flex items-center gap-2">
                          página
                          <input inputMode="numeric" value={t.pagina ?? ""} onChange={(e) => trocar({ pagina: Number(e.target.value.replace(/\D/g, "")) || undefined })} className="h-10 w-20 rounded-lg border border-linha bg-creme-quente px-2 text-[16px] text-ameixa" />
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
          </ParteDaFicha>

          {datas ? (
            <ParteDaFicha nome="Datas e formato" resumo={resumoDoFim}>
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
                    {f.nome}
                  </Escolha>
                ))}
              </div>
            </ParteDaFicha>
          ) : null}

          {naEstante ? (
            <ParteDaFicha
              nome="Recomendaria? Releria?"
              resumo={[v.recomendaria && `recomendo: ${RECOMENDARIA.find((x) => x.id === v.recomendaria)?.nome}`, v.releria && `releria: ${RELERIA.find((x) => x.id === v.releria)?.nome}`].filter(Boolean).join(" · ")}
            >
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
            </ParteDaFicha>
          ) : null}
        </div>
      ) : null}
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

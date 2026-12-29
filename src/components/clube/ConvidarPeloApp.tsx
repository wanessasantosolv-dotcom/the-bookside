"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { useClube } from "@/components/clube/Contexto";
import { confirmar } from "@/components/ui/Confirmacao";
import lavado from "@/components/ui/Lavado.module.css";
import { convidarParaClube, conviteVencido, convitesPendentesDoClube, linkDeConvite, membrosDe, novoCodigo } from "@/lib/clubes";
import { buscarPessoas, nomeDe, type PessoaResumo } from "@/lib/social";

/** chamar gente para o clube: pelo link (qualquer pessoa), pelo código ou buscando quem já tem conta */
export function ConvidarPeloApp() {
  const { clube, organizo, recarregar } = useClube();
  const { id: clubeId, nome, codigo } = clube;
  const vencido = conviteVencido(clube);
  const [gerando, setGerando] = useState(false);
  const [copiado, setCopiado] = useState<"link" | "codigo" | null>(null);
  const [termo, setTermo] = useState("");
  const [achadas, setAchadas] = useState<PessoaResumo[]>([]);
  const [chamadas, setChamadas] = useState<Set<string>>(new Set());
  const [erro, setErro] = useState("");
  const [membros, setMembros] = useState<string[]>([]);

  useEffect(() => {
    let vivo = true;
    void membrosDe(clubeId).then((m) => vivo && setMembros(m.map((x) => x.usuario_id))).catch(() => {});
    void convitesPendentesDoClube(clubeId).then((ids) => vivo && setChamadas(new Set(ids))).catch(() => {});
    return () => { vivo = false; };
  }, [clubeId]);
  useEffect(() => {
    if (termo.trim().length < 2) { setAchadas([]); return; }
    let vivo = true;
    const t = window.setTimeout(() => void buscarPessoas(termo).then((p) => vivo && setAchadas(p.filter((x) => !membros.includes(x.id)))).catch(() => vivo && setAchadas([])), 250);
    return () => { vivo = false; window.clearTimeout(t); };
  }, [termo, membros]);

  const url = linkDeConvite(codigo);
  async function copiar(oque: "link" | "codigo") {
    try {
      await navigator.clipboard.writeText(oque === "link" ? url : codigo);
      setCopiado(oque);
      setTimeout(() => setCopiado(null), 2000);
    } catch { setErro("não deu para copiar. toque e segure no link para copiar."); }
  }
  /** o link antigo para de valer: por isso pergunta antes, a não ser que ele já tenha vencido */
  async function gerar() {
    if (!vencido && !(await confirmar("gerar um link novo? o link e o código de agora param de funcionar.", { sim: "gerar link novo" }))) return;
    setGerando(true);
    setErro("");
    try { await novoCodigo(clubeId); recarregar(); }
    catch { setErro("não deu para gerar agora. tente de novo."); }
    finally { setGerando(false); }
  }
  async function mandarLink() {
    const texto = `Vem ler com a gente no ${nome}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: nome, text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); setCopiado("link"); setTimeout(() => setCopiado(null), 2000); }
    } catch { /* fechou o compartilhar */ }
  }
  async function chamar(p: PessoaResumo) {
    setErro("");
    setChamadas((s) => new Set(s).add(p.id));
    try { await convidarParaClube(clubeId, [p.id]); }
    catch {
      setChamadas((s) => { const n = new Set(s); n.delete(p.id); return n; });
      setErro("não deu para convidar agora. tente de novo.");
    }
  }

  return (
    <div className="py-3">
      {vencido ? (
        <div className={`${lavado.rosa} rounded-3xl p-5`}>
          <p className="text-[17px] font-semibold">o convite venceu</p>
          <p className="mt-1 text-[13px]">{organizo ? "gere um link novo para chamar mais gente." : "peça um link novo a quem organiza o clube."}</p>
          {organizo ? <button type="button" disabled={gerando} onClick={() => void gerar()} className="mt-4 min-h-11 w-full rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-60">{gerando ? "gerando…" : "gerar link"}</button> : null}
        </div>
      ) : (
        <div className={`${lavado.rosa} rounded-3xl p-5`}>
          <p className="text-[17px] font-semibold">link do clube</p>
          <p className="mt-1 text-[13px]">quem abrir entra no clube.</p>
          <p className="mt-3 truncate rounded-xl bg-creme-quente/70 px-3 py-3 text-[13px] text-ameixa select-all">{url.replace(/^https?:\/\//, "")}</p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void copiar("link")} className="min-h-11 flex-1 rounded-full bg-creme-quente px-4 text-[15px] font-semibold text-bordo">{copiado === "link" ? "copiado" : "copiar link"}</button>
            <button type="button" onClick={() => void mandarLink()} className="min-h-11 flex-1 rounded-full bg-bordo px-4 text-[15px] font-semibold text-creme">enviar</button>
          </div>
        </div>
      )}
      {vencido ? null : (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3">
          <button type="button" onClick={() => void copiar("codigo")} aria-label={`Copiar o código ${codigo}`} className="min-h-11 text-[13px] text-cinza">código <b className="font-semibold tracking-widest text-ameixa">{codigo}</b> · {copiado === "codigo" ? "copiado" : "copiar"}</button>
          {organizo ? <button type="button" disabled={gerando} onClick={() => void gerar()} className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-60">{gerando ? "gerando…" : "gerar link novo"}</button> : null}
        </div>
      )}
      {organizo ? <div className="mt-4">
        <label className="block text-[15px] font-semibold text-ameixa" htmlFor="chamar-no-app">chamar quem já está no app</label>
        <input id="chamar-no-app" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="buscar por nome ou @usuário" autoComplete="off" className="mt-2 h-11 w-full rounded-xl border border-campo bg-creme px-3 text-[16px]" />
        {achadas.length ? (
          <ul className="mt-1 divide-y divide-linha">
            {achadas.map((p) => {
              const ja = chamadas.has(p.id);
              return (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <Avatar pessoa={p} tamanho={36} />
                  <span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-semibold text-ameixa">{nomeDe(p)}</span>{p.usuario ? <span className="block truncate text-[12px] text-cinza">@{p.usuario}</span> : null}</span>
                  <button type="button" disabled={ja} onClick={() => void chamar(p)} className={`min-h-10 flex-none rounded-full px-4 text-[13px] font-semibold ${ja ? "bg-papel text-cinza" : "bg-bordo text-creme"}`}>{ja ? "convidada" : "convidar"}</button>
                </li>
              );
            })}
          </ul>
        ) : termo.trim().length >= 2 ? <p className="mt-2 text-[13px] text-cinza">ninguém encontrado. quem ainda não tem conta entra pelo link.</p> : null}
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </div> : null}
      {erro && !organizo ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}

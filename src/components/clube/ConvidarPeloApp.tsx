"use client";

import { useEffect, useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { avisar } from "@/lib/aviso";
import { convidarParaClube, convitesPendentesDoClube, linkDeConvite, membrosDe } from "@/lib/clubes";
import { buscarPessoas, nomeDe, type PessoaResumo } from "@/lib/social";

/** chamar gente para o clube: pelo link (qualquer pessoa) ou buscando quem já tem conta */
export function ConvidarPeloApp({ clubeId, nome, codigo }: { clubeId: string; nome: string; codigo: string }) {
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

  async function mandarLink() {
    const url = linkDeConvite(codigo);
    const texto = `Vem ler com a gente no ${nome}, no the bookside:`;
    try {
      if (navigator.share) await navigator.share({ title: nome, text: texto, url });
      else { await navigator.clipboard.writeText(`${texto} ${url}`); avisar("link copiado"); }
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
      <button type="button" onClick={() => void mandarLink()} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
        <span><span className="block text-[15px] font-semibold text-ameixa">link de convite</span><span className="block text-[12px] text-cinza">manda por qualquer app; quem abrir entra no clube</span></span>
        <span className="flex-none text-[13px] font-semibold text-bordo">enviar</span>
      </button>
      <div className="mt-3 border-t border-linha pt-3">
        <label className="block text-[15px] font-semibold text-ameixa" htmlFor="chamar-no-app">chamar quem já está no app</label>
        <input id="chamar-no-app" value={termo} onChange={(e) => setTermo(e.target.value)} placeholder="buscar por nome ou @usuário" autoComplete="off" className="mt-2 h-11 w-full rounded-xl border border-campo bg-creme px-3 text-base" />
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
      </div>
    </div>
  );
}

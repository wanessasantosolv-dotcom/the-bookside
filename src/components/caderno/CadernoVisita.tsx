"use client";

import { useMemo, useState } from "react";
import { FolhaCaderno, FONTE_MAO, type Contexto } from "@/components/caderno/Folha";
import { ItensCapa, estiloEtiqueta, panoCapa, textoEtiqueta } from "@/components/caderno/CapaCaderno";
import { anosDoCaderno, leiturasDoAno, montarFolhas, type Folha, type PreferenciasCaderno } from "@/lib/caderno";
import type { LivroSalvo } from "@/lib/perfil-store";

/** o caderninho de outra pessoa, só para ler: capa e folhas, sem editar nada */
export function CadernoVisita({ livros, prefs, nome }: { livros: LivroSalvo[]; prefs: PreferenciasCaderno; nome: string }) {
  const anos = useMemo(() => anosDoCaderno(livros), [livros]);
  const [ano, setAno] = useState(() => { const hoje = String(new Date().getFullYear()); return anos.includes(hoje) || !anos.length ? hoje : anos[0]; });
  const [pag, setPag] = useState(-1);
  const leituras = useMemo(() => leiturasDoAno(livros, ano), [livros, ano]);
  const folhas = useMemo(() => {
    const porId = new Map(livros.map((l) => [l.id, l]));
    const proximas = (prefs.prioridades ?? []).map((id) => porId.get(id)).filter((l): l is LivroSalvo => !!l);
    const base: Folha[] = [...montarFolhas({ livros, leituras, proximas, ano }), ...(prefs.paginas?.[ano] ?? []).map((pagina): Folha => ({ id: pagina.id, tipo: "journal", pagina }))];
    const ordem = prefs.ordem?.[ano] ?? [];
    return base.sort((a, b) => (ordem.includes(a.id) ? ordem.indexOf(a.id) : 9999) - (ordem.includes(b.id) ? ordem.indexOf(b.id) : 9999)).filter((f) => f.id === "rosto" || !prefs.ocultas?.[ano]?.includes(f.id));
  }, [livros, leituras, prefs, ano]);
  const ctx = useMemo<Contexto>(() => ({ ano, nome, livros, leituras, prefs }), [ano, nome, livros, leituras, prefs]);
  const ir = (i: number) => setPag(Math.max(-1, Math.min(folhas.length - 1, i)));
  const seta = "grid size-11 place-items-center rounded-full border border-bordo/30 text-[20px] text-bordo disabled:opacity-30";

  return (
    <div className={`${FONTE_MAO} flex flex-col items-center gap-4 px-4 py-5`}>
      {anos.length > 1 ? (
        <select aria-label="Ano do caderno" value={ano} onChange={(e) => { setAno(e.target.value); setPag(-1); }} className="rounded-full border border-bordo/30 bg-transparent px-3 py-1 text-[14px] text-bordo">
          {anos.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      ) : null}
      {pag < 0 ? (
        <button type="button" aria-label="Abrir o caderno" onClick={() => ir(0)} className="relative aspect-[.68] w-[min(66vw,300px)] overflow-hidden rounded-[6px_14px_14px_6px] shadow-[0_18px_30px_#0004,inset_6px_0_0_#0003]" style={{ ...panoCapa(prefs), containerType: "inline-size" }}>
          <span aria-hidden className="absolute inset-y-0 right-[9%] w-[3.2%] bg-[#2b1a2b] shadow-[0_0_0_1px_#0003]" />
          <span className="absolute left-[14%] right-[20%] -rotate-1 px-4 py-5 text-center text-xl leading-tight shadow-[0_2px_4px_#0003]" style={estiloEtiqueta(prefs)}>{textoEtiqueta(prefs, ano).nome}{textoEtiqueta(prefs, ano).sub ? <small className="mt-2 block text-base font-light">{textoEtiqueta(prefs, ano).sub}</small> : null}</span>
          <ItensCapa itens={prefs.capaItens} />
        </button>
      ) : (
        <div className="relative aspect-[.68] w-[min(90vw,420px)] shadow-[0_14px_28px_#0003]" style={{ containerType: "inline-size" }}>
          {folhas[pag] ? <FolhaCaderno f={folhas[pag]} ctx={ctx} /> : null}
        </div>
      )}
      <div className="flex items-center gap-3">
        <button type="button" aria-label={pag <= 0 ? "Ver a capa" : "Folha anterior"} disabled={pag < 0} onClick={() => ir(pag - 1)} className={seta}>‹</button>
        <span className="min-w-[72px] text-center text-[13px] text-cinza">{pag < 0 ? "capa" : `${pag + 1} de ${folhas.length}`}</span>
        <button type="button" aria-label="Próxima folha" disabled={pag >= folhas.length - 1} onClick={() => ir(pag + 1)} className={seta}>›</button>
      </div>
    </div>
  );
}

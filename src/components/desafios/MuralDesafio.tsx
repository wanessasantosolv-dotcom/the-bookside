"use client";
import { confirmar } from "@/components/ui/Confirmacao";
import { useState } from "react";
import { Avatar } from "@/components/social/Pessoas";
import { Titulo } from "@/components/ui/Titulo";
import { muralDoDesafio, publicarNoMural, apoiarNoMural, removerDoMural, categoriasMural, type CategoriaMural } from "@/lib/desafios-mural";
import { nomeDe, useConsulta } from "@/lib/social";

const caminhos = { recado: "M20 11a8 8 0 0 1-8 8 9 9 0 0 1-4-1l-5 2 2-5a8 8 0 1 1 15-4Z", sugestao: "M12 6c-3-3-7-3-10-2v15c3-1 7-1 10 2 3-3 7-3 10-2V4c-3-1-7-1-10 2v15", conquista: "M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z", coracao: "M12 21 3.9 12.9A5.5 5.5 0 0 1 12 5.5a5.5 5.5 0 0 1 8.1 7.4L12 21Z", remover: "M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7", atualizar: "M20 9a8 8 0 0 0-14-3L3 9m0-6v6h6m-5 6a8 8 0 0 0 14 3l3-3m0 6v-6h-6" };
function Icone({ tipo, tamanho = 16, cheio = false, className }: { tipo: keyof typeof caminhos; tamanho?: number; cheio?: boolean; className?: string }) {
  return <svg aria-hidden width={tamanho} height={tamanho} viewBox="0 0 24 24" fill={cheio ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className={className}><path d={caminhos[tipo]} /></svg>;
}
export function MuralDesafio({ id, eu, dono, aberto }: { id: string; eu: string; dono: boolean; aberto: boolean }) {
  const consulta = useConsulta(() => muralDoDesafio(id), [id, eu]);
  const [texto, setTexto] = useState("");
  const [categoria, setCategoria] = useState<CategoriaMural>("recado");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function executar(fn: () => Promise<void>) {
    setOcupado(true); setErro("");
    try { await fn(); consulta.recarregar(); }
    catch { setErro("Não foi possível concluir a ação. Tente novamente."); }
    finally { setOcupado(false); }
  }
  const bloqueado = ocupado || consulta.carregando || !!consulta.erro;
  return (
    <section className="rounded-2xl border border-linha bg-creme-quente p-4 lg:p-5">
      <div className="flex items-center justify-between gap-2">
        <Titulo>mural de leitura</Titulo>
        <button type="button" title="Atualizar mural" aria-label="Atualizar mural" disabled={ocupado || consulta.carregando} onClick={consulta.recarregar} className="rounded-full border border-linha p-2 text-bordo disabled:opacity-40"><Icone tipo="atualizar" /></button>
      </div>
      <p className="mt-1 text-xs text-cinza">Só quem participa e quem criou o desafio pode ver o mural.</p>
      {consulta.erro ? <p role="alert" className="mt-4 text-sm text-cinza">Não conseguimos abrir o mural agora. Atualize para tentar novamente.</p> : null}
      {!consulta.erro && aberto ? (
        <form className="mt-4 rounded-2xl border border-linha p-3" onSubmit={e => { e.preventDefault(); if (!texto.trim() || bloqueado) return; void executar(async () => { await publicarNoMural(id, categoria, texto); setTexto(""); }); }}>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Tipo de publicação">
            {(Object.keys(categoriasMural) as CategoriaMural[]).map(c => {
              return <button key={c} type="button" aria-pressed={categoria === c} disabled={bloqueado} onClick={() => setCategoria(c)} className={`flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-semibold ${categoria === c ? "border-bordo bg-bordo text-creme" : "border-linha text-cinza"}`}><Icone tipo={c} tamanho={13} />{categoriasMural[c]}</button>;
            })}
          </div>
          <textarea aria-label="Mensagem para o mural" rows={3} maxLength={600} value={texto} onChange={e => setTexto(e.target.value)} disabled={bloqueado} placeholder={categoria === "sugestao" ? "Qual livro você recomenda?" : categoria === "conquista" ? "O que você conseguiu hoje?" : "Como anda a sua leitura?"} className="mt-3 w-full resize-y rounded-xl border border-linha bg-creme p-3 text-sm outline-bordo" />
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-xs text-cinza">{texto.length}/600</span>
            <button type="submit" disabled={bloqueado || !texto.trim()} className="rounded-full bg-bordo px-4 py-2 text-sm font-semibold text-creme disabled:opacity-40">publicar</button>
          </div>
        </form>
      ) : !consulta.erro ? <p className="mt-3 text-xs text-cinza">Desafio encerrado. O mural fica como lembrança.</p> : null}
      {erro ? <p role="alert" className="mt-2 text-sm text-bordo">{erro}</p> : null}
      {consulta.carregando && !consulta.dados ? <p className="mt-4 text-sm text-cinza">Carregando mural…</p> : null}
      {!consulta.erro && !consulta.carregando && !consulta.dados?.length ? <div className="mt-4 rounded-xl border border-dashed border-linha py-6 text-center text-cinza"><Icone tipo="recado" tamanho={25} className="mx-auto mb-2 text-bordo" /><p className="font-revista text-lg">Ainda não há recados</p><p className="mt-1 text-xs">{aberto ? "Compartilhe sua primeira leitura ou uma pequena vitória." : "Não houve publicações neste desafio."}</p></div> : null}
      {!consulta.erro && (consulta.dados ?? []).map(p => {
        return <article key={p.id} className="mt-3 rounded-xl border border-linha p-3">
          <div className="flex items-center gap-2">
            <Avatar pessoa={p.pessoa ?? null} tamanho={32} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{p.usuario_id === eu ? "você" : nomeDe(p.pessoa)}</p><p className="text-xs text-cinza">{new Date(p.criado_em).toLocaleDateString("pt-BR")}</p></div>
            <span className="flex items-center gap-1 text-xs text-bordo"><Icone tipo={p.categoria} tamanho={14} />{categoriasMural[p.categoria]}</span>
          </div>
          <p className="my-3 whitespace-pre-wrap break-words text-sm leading-relaxed">{p.texto}</p>
          <div className="flex items-center justify-between">
            <button type="button" aria-pressed={p.apoiei} aria-label={p.apoiei ? "Retirar apoio" : "Apoiar publicação"} disabled={bloqueado || (!aberto && !p.apoiei)} onClick={() => void executar(() => apoiarNoMural(p.id, p.apoiei))} className="flex items-center gap-1 rounded-full border border-linha px-3 py-2 text-xs text-bordo disabled:opacity-50"><Icone tipo="coracao" tamanho={15} cheio={p.apoiei} />{p.apoios} {p.apoios === 1 ? "apoio" : "apoios"}</button>
            {dono || p.usuario_id === eu ? <button type="button" aria-label="Remover publicação" disabled={bloqueado} onClick={async () => { if (await confirmar("remover esta publicação do mural?", { sim: "remover", perigo: true })) void executar(() => removerDoMural(p.id)); }} className="p-2 text-cinza hover:text-bordo"><Icone tipo="remover" /></button> : null}
          </div>
        </article>;
      })}
      {(consulta.dados?.length ?? 0) >= 40 ? <p className="mt-3 text-xs text-cinza">Mostrando as 40 publicações mais recentes.</p> : null}
    </section>
  );
}

"use client";

import { useState } from "react";
import { CamposDaFicha, campoDaFicha, ParteDaFicha } from "@/components/ficha/CamposDaFicha";
import { NotaDaFicha } from "@/components/ficha/CorpoDaFicha";
import { doLivro, fichaVazia, notaFinal, soComNota, type ValoresDaFicha } from "@/components/ficha/valores";
import { useClube } from "@/components/clube/Contexto";
import { livroPessoalDoClube, salvarFicha, type Ficha, type LivroDoClube, type RespostaDaFicha } from "@/lib/clubes";
import { mesmaObra } from "@/lib/mesma-obra";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

/** A ficha do app dentro do clube. Começa com o que já existe (no clube ou na estante) e grava nos dois. */
export function FichaDoClube({ l, fichas, aoSalvar, aberta }: { l: LivroDoClube; fichas: Ficha[]; aoSalvar: () => void; aberta?: boolean }) {
  const { eu, clube } = useClube();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const pessoal = livroPessoalDoClube(livros, l.livro) ?? livros.find((x) => mesmaObra(x, l.livro));
  const minha = fichas.find((f) => f.autor === eu);
  const [inicial] = useState<ValoresDaFicha>(() => {
    const estante = pessoal ? doLivro(pessoal) : fichaVazia;
    const trecho = minha ? minha.citacao : estante.trechos[0]?.texto;
    return {
      ...estante,
      ...(minha
        ? {
            nota: minha.nota ?? 0,
            notas: soComNota(minha.notas),
            personagem: minha.personagem ?? "",
            // sem texto no clube: a resenha da estante aparece aqui, marcada para não mostrar
            texto: minha.texto ?? estante.texto,
            spoiler: minha.texto ? minha.spoiler : estante.spoiler,
          }
        : {}),
      trechos: trecho ? [{ texto: trecho, naFicha: true }] : [],
    };
  });
  const [v, setV] = useState(inicial);
  const [mostrar, setMostrar] = useState(!(minha && !minha.texto && pessoal?.resenha));
  const perguntas = clube.perguntas ?? [];
  const [respostas, setRespostas] = useState(() => perguntas.map((p) => minha?.respostas?.find((r) => r.pergunta === p)?.resposta ?? ""));
  const [editando, setEditando] = useState(!minha || !!aberta);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const nota = notaFinal(v);

  if (minha && !editando)
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl bg-creme px-4 py-2">
        <span className="text-[13px] text-tinta">{minha.nota ? <NotaDaFicha nota={Number(minha.nota)} /> : "Sua ficha está salva"}</span>
        <button type="button" onClick={() => setEditando(true)} className="min-h-11 text-[13px] font-semibold text-bordo">
          Editar ficha
        </button>
      </div>
    );

  /** leva para a estante só o que ela não tinha ou o que era igual ao do clube (um texto diferente de lá fica intacto) */
  function gravarNaEstante() {
    if (!pessoal) return;
    const texto = v.texto.trim();
    const trecho = v.trechos[0]?.texto.trim() ?? "";
    const pode = (daEstante: string | undefined, antes: string) => !daEstante?.trim() || daEstante.trim() === antes.trim();
    const antigo = inicial.trechos[0]?.texto ?? "";
    const trocaTrecho = trecho !== antigo.trim() && pode(pessoal.citacao, antigo);
    const agora = new Date().toISOString();
    const dados: Partial<LivroSalvo> = {
      ...(nota ? { nota } : {}),
      amei: v.favorito || undefined,
      sensacoes: v.sensacoes.length ? v.sensacoes : undefined,
      recomendaria: v.recomendaria,
      releria: v.releria,
      ...(Object.keys(soComNota(v.notas)).length || Object.keys(inicial.notas).length ? { notas: { personagens: 0, plot: 0, escrita: 0, final: 0, ...soComNota(v.notas) } } : {}),
      ...(pode(pessoal.personagem, inicial.personagem) ? { personagem: v.personagem.trim() || undefined } : {}),
      ...(pode(pessoal.resenha, inicial.texto) ? { resenha: texto || undefined, resenhaSpoiler: (texto && v.spoiler) || undefined } : {}),
      ...(trocaTrecho
        ? {
            citacao: trecho || undefined,
            trechos: [...(pessoal.trechos ?? []).filter((t) => t.texto.trim() !== antigo.trim() || !t.naFicha), ...(trecho ? [{ texto: trecho, naFicha: true, origem: "app" as const }] : [])],
          }
        : {}),
      fichaEm: pessoal.fichaEm ?? agora,
      fichaEditadaEm: agora,
    };
    editarLivro({ id: pessoal.id, titulo: pessoal.titulo, autor: pessoal.autor, capa: pessoal.capa }, dados);
  }

  async function salvar() {
    const lista: RespostaDaFicha[] = perguntas.map((p, i) => ({ pergunta: p, resposta: (respostas[i] ?? "").trim() })).filter((r) => r.resposta);
    const texto = mostrar ? v.texto.trim().slice(0, 4000) : "";
    setOcupado(true);
    setErro(false);
    try {
      await salvarFicha(
        l,
        {
          notas: soComNota(v.notas),
          nota: nota || null,
          personagem: v.personagem.trim().slice(0, 80) || null,
          citacao: v.trechos[0]?.texto.trim().slice(0, 400) || null,
          texto: texto || null,
          spoiler: !!texto && v.spoiler,
          respostas: lista.length ? lista : null,
        },
        !!minha,
      );
      gravarNaEstante();
      setEditando(false);
      aoSalvar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  const respondidas = respostas.filter((r) => r.trim()).length;
  return (
    <div className="rounded-2xl border border-linha bg-creme p-4">
      <CamposDaFicha
        v={v}
        onMudar={setV}
        naEstante={!!pessoal}
        depoisDoTexto={
          <label className="flex min-h-11 items-center gap-3 text-[14px] text-tinta">
            <input type="checkbox" checked={mostrar} onChange={(e) => setMostrar(e.target.checked)} className="size-5 accent-bordo" />
            Mostrar minha resenha para o clube
          </label>
        }
      >
        {perguntas.length ? (
          <ParteDaFicha nome="Perguntas do clube" resumo={respondidas ? `${respondidas} de ${perguntas.length}` : undefined} aberta>
            <div className="space-y-4">
              {perguntas.map((p, i) => (
                <label key={p} className="block text-[14px] leading-snug text-ameixa">
                  {p}
                  <textarea rows={2} maxLength={600} value={respostas[i] ?? ""} onChange={(e) => setRespostas(perguntas.map((_, k) => (k === i ? e.target.value : (respostas[k] ?? ""))))} className={`${campoDaFicha} mt-1.5 resize-y`} />
                </label>
              ))}
            </div>
          </ParteDaFicha>
        ) : null}
      </CamposDaFicha>
      <button type="button" disabled={ocupado || !nota} onClick={salvar} className="mt-4 min-h-12 w-full rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Salvando…" : "Salvar"}
      </button>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

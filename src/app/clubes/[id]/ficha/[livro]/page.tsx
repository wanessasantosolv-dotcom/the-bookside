"use client";

import { modeloDaFicha } from "@/lib/modelos-ficha-clube";
import { Animacao } from "@/components/Animacao";
import { useParams, useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useClube } from "@/components/clube/ClubeContexto";
import { CapaAuto } from "@/components/CapaAuto";
import { EstrelasEscolha } from "@/components/marginalia/Estrelas";
import { CRITERIOS, notaTexto } from "@/lib/marginalia";
import {
  fichaEmBranco,
  notaDaFicha,
  type ValoresFicha,
} from "@/components/FichaLeitura";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import {
  fichasDe,
  livroDoClube,
  livroPessoalDoClube,
  salvarFicha,
  apagarFicha,
  type Ficha,
  type LivroDoClube,
} from "@/lib/clubes";
import { dataDoDia, diaDaData, diaLocal } from "@/lib/datas";
import { notasCompletas } from "@/lib/estantes";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useConsulta, useMeuId } from "@/lib/social";

const rotuloM = "mb-1.5 block text-[12px] font-semibold text-tinta-suave";
const campoM =
  "h-11 w-full min-w-0 rounded-xl border border-bege bg-creme-quente px-3 text-[15px] text-ameixa outline-none focus:border-bordo focus:ring-1 focus:ring-bordo";
const tituloM = "font-revista text-[20px] leading-tight text-ameixa";

/**
 * A ficha do clube no formato marginalia: os mesmos dados de sempre (nota,
 * critérios, personagem, trecho, impressões e spoiler), com a identidade do
 * clube. A nota aceita meia estrela, como o banco guarda.
 */
function indiceDaLeitura(livro: LivroSalvo | undefined, rodada: LivroDoClube) {
  if (!livro) return undefined;
  const dentro = (data?: string) => !!data &&
    (!rodada.iniciado_em || data.slice(0, 10) >= rodada.iniciado_em.slice(0, 10)) &&
    (!rodada.encerrado_em || data.slice(0, 10) <= rodada.encerrado_em.slice(0, 10));
  if (livro.status === "lido" && dentro(livro.lidoEm)) return -1;
  const anteriores = livro.releituras ?? [];
  const candidatas = anteriores.map((r, i) => dentro(r.lidoEm) ? i : -1).filter((i) => i >= 0);
  if (candidatas.length === 1) return candidatas[0];
  if (!anteriores.length && livro.status === "lido" && (!livro.lidoEm || rodada.estado === "lendo")) return -1;
  return undefined;
}

function Formulario({ l, minha }: { l: LivroDoClube; minha: Ficha | null }) {
  const { clube } = useClube();
  const modelo = modeloDaFicha(clube.identidade);
  const router = useRouter();
  const editarLivro = usePerfil((s) => s.editarLivro);
  const pessoal = usePerfil((s) => livroPessoalDoClube(s.livros, l.livro));
  const indice = indiceDaLeitura(pessoal, l);
  const leitura = indice === -1 ? pessoal : indice !== undefined ? pessoal?.releituras?.[indice] : undefined;
  const [notaEscolhida, setNotaEscolhida] = useState<number>();
  const [rascunho, setFicha] = useState<ValoresFicha>(
    fichaEmBranco({
      notas: minha?.notas ?? {},
      // a nota vem como está salva (inclusive meia estrela)
      nota: minha?.nota ? Number(minha.nota) : 0,
      personagem: minha?.personagem ?? "",
      citacao: minha?.citacao ?? "",
      texto: minha?.texto ?? "",
      spoiler: minha?.spoiler ?? false,
    }),
  );
  const ficha = { ...rascunho, nota: notaEscolhida ?? (minha?.nota != null ? Number(minha.nota) : leitura?.nota ?? 0) };
  const mudar = (d: Partial<ValoresFicha>) => {
    if (d.nota !== undefined) setNotaEscolhida(d.nota);
    setFicha((f) => ({ ...f, ...d }));
  };
  const alternativas = [...new Set([leitura?.nota, ...(pessoal?.releituras ?? [])
    .filter((r) => r.lidoEm && l.iniciado_em && r.lidoEm.slice(0, 10) >= l.iniciado_em.slice(0, 10)
      && (!l.encerrado_em || r.lidoEm.slice(0, 10) <= l.encerrado_em.slice(0, 10)))
    .map((r) => r.nota)])].filter((valor): valor is number => !!valor && valor !== ficha.nota);
  const [naEstante, setNaEstante] = useState(!minha);
  const [dia, setDia] = useState(() => {const fim=diaDaData(l.encerrado_em ?? undefined);return fim&&fim<=diaLocal()?fim:diaLocal()});
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const nota = notaDaFicha(ficha);

  async function publicar(e: FormEvent) {
    e.preventDefault();
    if(enviando)return;
    if(!nota&&!ficha.texto.trim()&&!ficha.personagem.trim()&&!ficha.citacao.trim()){setErro("Adicione uma nota ou uma impressão sobre a leitura antes de publicar.");return}
    setEnviando(true);
    setErro(null);
    try {
      await salvarFicha(
        l,
        {
          notas: ficha.notas,
          nota: nota || null,
          personagem: ficha.personagem.trim() || null,
          citacao: ficha.citacao.trim() || null,
          texto: ficha.texto.trim() || null,
          spoiler: ficha.spoiler,
        },
        !!minha,
      );
      const existente = livroPessoalDoClube(usePerfil.getState().livros, l.livro);
      const alvo = indiceDaLeitura(existente, l);
      if ((naEstante || minha) && existente && alvo !== undefined && alvo >= 0) {
        editarLivro(existente, { releituras: existente.releituras?.map((r, i) => i === alvo ? { ...r, nota: nota || undefined } : r) });
      } else if (minha && alvo === -1 && existente) {
        editarLivro(existente, { nota: nota || undefined });
      } else if (naEstante && (!existente || existente.status !== "lido" || alvo === -1)) {
        // a mesma ficha vai para a estante: nota, critérios, personagem, trecho e resenha
        editarLivro(
          { id: existente?.id ?? l.livro.id, titulo: l.livro.titulo, autor: l.livro.autor, capa: l.livro.capa },
          {
            status: "lido",
            ...(existente?.status === "lido" ? {} : { lidoEm: dataDoDia(dia) }),
            nota: nota || undefined,
            ...(Object.keys(ficha.notas).length ? { notas: notasCompletas(ficha.notas) } : {}),
            ...(ficha.personagem.trim() ? { personagem: ficha.personagem.trim() } : {}),
            ...(ficha.citacao.trim() ? { citacao: ficha.citacao.trim() } : {}),
            ...(ficha.texto.trim() ? { resenha: ficha.texto.trim(), resenhaSpoiler: ficha.spoiler } : {}),
            paginas: existente?.paginas ?? l.livro.paginas,
          },
        );
      }
      router.push(`/clubes/${clube.id}/livro/${l.id}`);
    } catch {
      setErro("não foi possível salvar agora. tente de novo.");
      setEnviando(false);
    }
  }

  async function excluir() {
    if (!confirm("excluir sua ficha de leitura? ela deixa de aparecer no clube. sua estante continua igual.")) return;
    setEnviando(true);
    setErro(null);
    try {
      await apagarFicha(l);
      router.push(`/clubes/${clube.id}/livro/${l.id}`);
    } catch {
      setErro("não foi possível excluir agora. tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={publicar} className="mx-auto w-full max-w-[760px] px-4 py-5 sm:px-7 lg:py-8">
      {enviando ? <Animacao tipo="carimbo" titulo="salvando sua ficha" sub="ela aparece nas fichas de leitura do livro" tela /> : null}
      <button type="button" onClick={()=>router.push(`/clubes/${clube.id}/livro/${l.id}`)} className="mb-3 min-h-10 text-sm font-semibold text-bordo">‹ Fichas do livro</button>
      <header className="flex items-center gap-4 rounded-xl bg-creme-quente p-4 sm:gap-5 sm:p-5" style={{ backgroundColor: "var(--club-surface-accent)" }}>
        <CapaAuto livro={l.livro} className="w-16 flex-none rounded shadow-sm sm:w-20 [&>span:last-child]:hidden" />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-bordo">{clube.nome}{l.rodada ? ` · Vol. ${l.rodada}` : ""}</p>
          <h1 className="mt-1 break-words font-revista text-[24px] leading-tight text-ameixa sm:text-[29px]">{l.livro.titulo}</h1>
          <p className="mt-1 text-sm text-tinta-suave">{l.livro.autor}{l.livro.paginas ? ` · ${l.livro.paginas} páginas` : ""}</p>
        </div>
      </header>
      <h2 className="mt-6 font-revista text-[26px] text-bordo">{minha ? "Editar minha avaliação" : "O que você achou da leitura?"}</h2><p className="mt-1 text-sm text-cinza">Sua ficha fica disponível para os membros do clube. Escreva o quanto quiser.</p>
      <div className="mt-4 space-y-4">
        <div className="min-w-0 space-y-4">
          <section aria-labelledby="c-avaliacao" className="rounded-xl bg-creme-quente p-4 sm:p-5">
            <h2 id="c-avaliacao" className={tituloM}>
              Avaliação geral
            </h2>
            <p className="mt-1 text-xs text-cinza">Escolha a nota em estrelas inteiras ou meias estrelas.</p>
            {!minha && leitura?.nota && notaEscolhida === undefined ? <p className="mt-2 text-sm text-tinta-suave">Nota trazida da sua leitura na estante.</p> : null}
            {alternativas.map((valor) => <button key={valor} type="button" onClick={() => mudar({ nota: valor })} className="mr-2 mt-2 min-h-10 rounded-full border border-linha px-3 text-sm text-bordo">Usar nota da estante · {notaTexto(valor)}</button>)}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
              <EstrelasEscolha valor={ficha.nota} onMudar={(n) => mudar({ nota: n })} rotulo="avaliação geral" />
              <p className="font-revista text-[21px] text-ameixa tabular-nums">
                {ficha.nota ? (
                  <>
                    {notaTexto(ficha.nota)} <span className="text-[14px] text-cinza">/ 5</span>
                  </>
                ) : nota ? (
                  <span className="text-[14px] text-cinza">pela média dos aspectos: {notaTexto(nota)}</span>
                ) : (
                  <span className="text-[14px] text-cinza">sem avaliação</span>
                )}
              </p>
              {ficha.nota ? (
                <button type="button" onClick={() => mudar({ nota: 0 })} className="min-h-9 text-[12px] text-cinza underline-offset-4 hover:underline">
                  limpar
                </button>
              ) : null}
            </div>
          </section>

        </div>
        <div className="min-w-0 space-y-4">

          <section aria-labelledby="c-impressoes" className="rounded-xl bg-creme-quente p-4 sm:p-5">
            <h2 id="c-impressoes" className={tituloM}>
              Sua resenha
            </h2>
            {!minha && pessoal?.resenha && indice === -1 && !ficha.texto && <button type="button" onClick={() => mudar({ texto: pessoal.resenha!.slice(0, 4000), spoiler: !!pessoal.resenhaSpoiler })} className="mt-2 min-h-10 text-sm font-semibold text-bordo underline">Usar minha resenha da estante</button>}
            <div className="mt-3 rounded-2xl border border-linha bg-creme-quente focus-within:border-bordo">
              <textarea
                value={ficha.texto}
                onChange={(e) => mudar({ texto: e.target.value })}
                maxLength={4000}
                rows={5}
                placeholder="Escreva suas impressões sobre a obra..."
                aria-label="impressões pessoais"
                className="block min-h-[140px] w-full resize-y bg-transparent px-4 py-3.5 font-accent text-[16px] leading-[1.7] text-ameixa outline-none placeholder:text-cinza"
              />
              <div className="flex items-center justify-between gap-2 border-t border-linha px-3 py-1.5 text-[12px]">
                <label className="flex min-h-9 cursor-pointer items-center gap-2 text-tinta-suave">
                  <input type="checkbox" checked={ficha.spoiler} onChange={(e) => mudar({ spoiler: e.target.checked })} className="size-4 accent-bordo" />
                  Contém spoilers
                </label>
                <span className="tabular-nums text-cinza">{ficha.texto.length} / 4.000</span>
              </div>
            </div>
          </section>

          {(modelo !== "essencial" || Object.values(ficha.notas).some(Boolean)) && <details className="rounded-xl border border-linha p-4">
            <summary className="cursor-pointer text-sm font-semibold text-ameixa">Avaliar aspectos da obra <span className="font-normal text-cinza">· opcional</span></summary>
            <ul className="mt-3 border-t border-linha">
              {CRITERIOS.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 border-b border-linha py-1">
                  <span className="text-[14px] text-ameixa">{c.nome}</span>
                  <span className="flex items-center gap-2">
                    <EstrelasEscolha tamanho={20} valor={ficha.notas[c.id] ?? 0} onMudar={(n) => mudar({ notas: { ...ficha.notas, [c.id]: n } })} rotulo={`nota para ${c.nome}`} />
                    {ficha.notas[c.id] ? (
                      <button type="button" aria-label={`limpar ${c.nome}`} onClick={() => mudar({ notas: { ...ficha.notas, [c.id]: undefined } })} className="grid size-9 place-items-center text-cinza hover:text-bordo">
                        ×
                      </button>
                    ) : null}
                  </span>
                </li>
              ))}
            </ul>
          </details>}
          {(modelo==="caderno"||!!ficha.personagem||!!ficha.citacao)?<details className="rounded-xl border border-linha p-4"><summary className="cursor-pointer text-sm font-semibold text-ameixa">Personagem e citação <span className="font-normal text-cinza">· opcional</span></summary>            {(modelo === "caderno" || !!ficha.personagem) && <label className="mt-4 block max-w-[360px]">
              <span className={rotuloM}>Personagem favorita</span>
              <input value={ficha.personagem} onChange={(e) => mudar({ personagem: e.target.value })} maxLength={80} className={campoM} />
            </label>}
          {(modelo === "caderno" || !!ficha.citacao) && <section aria-labelledby="c-paginas" className="mt-4">
            <h2 id="c-paginas" className={tituloM}>
              Citação do livro
            </h2>
            <div className="mt-3 flex gap-2 rounded-[6px] border-l-2 border-bordo bg-papel px-3 py-3">
              <span aria-hidden className="font-revista text-[28px] leading-none text-bordo">“</span>
              <textarea value={ficha.citacao} onChange={(e) => mudar({ citacao: e.target.value })} maxLength={400} rows={2} placeholder="uma passagem que você quer guardar" aria-label="passagem" className="min-h-[56px] w-full resize-y bg-transparent font-accent text-[15px] leading-[1.55] text-ameixa italic outline-none placeholder:text-cinza" />
            </div>
          </section>}

</details>:null}

          {!minha ? (
            <section aria-labelledby="c-estante" className="rounded-xl bg-papel p-4">
              <h2 id="c-estante" className={tituloM}>
                Na sua estante
              </h2>
              <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 text-[14px]">
                <input type="checkbox" checked={naEstante} onChange={(e) => setNaEstante(e.target.checked)} className="size-5 accent-bordo" />
                Registrar esta leitura e a avaliação na minha estante
              </label>
              {naEstante && pessoal?.status !== "lido" ? (
                <label className="mt-2 block max-w-[260px]">
                  <span className={rotuloM}>Data de conclusão</span>
                  <input type="date" value={dia} max={diaLocal()} onChange={(e) => e.target.value && setDia(e.target.value)} className={`${campoM} appearance-none`} />
                </label>
              ) : null}
            </section>
          ) : (
            <section>
              <button type="button" onClick={excluir} disabled={enviando} className="min-h-11 text-[12px] font-semibold text-cinza underline underline-offset-4 hover:text-bordo">
                Excluir minha ficha
              </button>
            </section>
          )}
          {erro ? (
            <p role="alert" className="py-3 text-[13px] font-semibold text-bordo">
              ⚠ {erro}
            </p>
          ) : null}
        </div>
      </div>

      <div className="sticky bottom-[var(--altura-menu)] z-10 mt-5 border-t border-linha bg-creme py-3 lg:static">
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={() => router.push(`/clubes/${clube.id}/livro/${l.id}`)} className="min-h-11 rounded-full border border-bege px-4 text-[13px] font-semibold text-ameixa">
            Cancelar
          </button>
          <button type="submit" disabled={enviando} className="min-h-11 rounded-full bg-bordo px-5 text-[14px] font-semibold text-creme hover:bg-bordo-suave disabled:opacity-50">
            {enviando ? "Salvando…" : minha ? "Salvar alterações" : "Publicar avaliação"}
          </button>
        </div>
      </div>
    </form>
  );
}

export default function FichaPage() {
  const { livro } = useParams<{ livro: string }>();
  const {clube}=useClube();
  const eu = useMeuId();
  const consulta = useConsulta(async () => {
    const [l, fichas] = await Promise.all([
      livroDoClube(livro),
      fichasDe(livro),
    ]);
    return l&&l.clube_id===clube.id&&l.estado!=="sugerido" ? { l, minha: fichas.find((f) => f.autor === eu) ?? null } : null;
  }, [livro, eu,clube.id]);
  if (consulta.carregando && !consulta.dados)
    return (
      <Animacao
        tipo="escrevendo"
        titulo="carregando sua ficha"
        
        sub="só um instante"
      />
    );
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;
  if (!consulta.dados)
    return (
      <Vazio
        className="mx-6 mt-6 lg:mx-0"
        titulo="esse livro não está no clube"
      />
    );
  return (
    <Formulario
      key={consulta.dados.minha?.id ?? "nova"}
      l={consulta.dados.l}
      minha={consulta.dados.minha}
    />
  );
}

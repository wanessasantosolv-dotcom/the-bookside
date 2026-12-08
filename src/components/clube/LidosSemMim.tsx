"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { useClube } from "@/components/clube/Contexto";
import { useHidratado } from "@/components/PerfilHidratacao";
import { pausarCelebracoes } from "@/lib/celebrar";
import { marcarProgresso } from "@/lib/clubes";
import { completarLidos, fichasPreenchidas, guardarPreenchidas, type LidoSemMim, type Preenchida } from "@/lib/lidos-do-clube";
import { nuvemPronta } from "@/lib/nuvem";
import { usePerfil } from "@/lib/perfil-store";
import { semPublicar } from "@/lib/social";

const botao = "min-h-11 flex-1 rounded-pill px-4 text-[14px] font-semibold disabled:opacity-50";

/** Entrou um livro já lido no clube: usa a avaliação da estante ou pergunta se a pessoa leu, um por vez. */
export function LidosSemMim() {
  const { clube, lidos, souMembro, eu, recarregar } = useClube();
  const router = useRouter();
  const hidratado = useHidratado();
  const [fila, setFila] = useState<LidoSemMim[]>([]);
  const [preenchidas, setPreenchidas] = useState<Preenchida[]>([]);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const chave = lidos.map((l) => l.id).join();

  useEffect(() => {
    if (!hidratado || !souMembro || !eu) return;
    let vivo = true;
    let espera: ReturnType<typeof setTimeout>;
    // a estante precisa ter chegado da nuvem, senão o app perguntaria de livros que já estão nela
    const tentar = async () => {
      if (!nuvemPronta()) {
        espera = setTimeout(tentar, 800);
        return;
      }
      const f = await completarLidos(lidos).catch(() => [] as LidoSemMim[]);
      if (!vivo) return;
      setFila(f);
      setPreenchidas(fichasPreenchidas().filter((p) => p.clube === clube.id && lidos.some((l) => l.id === p.id)));
    };
    void tentar();
    return () => {
      vivo = false;
      clearTimeout(espera);
    };
    // só quando a lista de lidos muda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, hidratado, souMembro, eu]);

  const atual = fila[0];
  const proximo = () => setFila((f) => f.slice(1));

  function li() {
    const { l, meu } = atual;
    const d = new Date(l.encerrado_em ?? l.criado_em);
    pausarCelebracoes(true);
    try {
      // é leitura antiga: entra na estante sem virar novidade no feed; o histórico do clube guarda só o mês
      semPublicar(() =>
        usePerfil.getState().editarLivro(meu ?? { id: l.livro.id, titulo: l.livro.titulo, autor: l.livro.autor, capa: l.livro.capa }, {
          status: "lido",
          lidoEm: new Date(d.getFullYear(), d.getMonth(), 1, 12).toISOString(),
          lidoSoMes: true,
          paginas: meu?.paginas ?? l.livro.paginas,
        }),
      );
    } finally {
      setTimeout(() => pausarCelebracoes(false), 50);
    }
    router.push(`/clubes/${clube.id}/livro/${l.id}#ficha`);
  }

  async function naoLi() {
    setOcupado(true);
    setErro(false);
    try {
      await marcarProgresso(atual.l.id, "nao_comecei");
      proximo();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  if (!atual && !preenchidas.length) return null;
  return (
    <div className="space-y-4">
      {preenchidas.length ? (
        <section aria-label="Ficha preenchida" className="inverso flex items-start gap-3 rounded-2xl bg-manteiga px-4 py-3 text-ameixa">
          <p className="flex-1 text-[14px] leading-snug">
            {preenchidas.length === 1 ? (
              <>
                Preenchi a sua ficha de <b className="font-semibold">{preenchidas[0].titulo}</b> com a avaliação da sua estante.{" "}
                <Link href={`/clubes/${clube.id}/livro/${preenchidas[0].id}`} className="font-semibold underline underline-offset-2">
                  Ver ou editar
                </Link>
              </>
            ) : (
              <>Preenchi {preenchidas.length} fichas suas com as avaliações da sua estante. Em “Estante”, toque em um livro para ver ou editar.</>
            )}
          </p>
          <button
            type="button"
            aria-label="Fechar aviso"
            onClick={() => {
              guardarPreenchidas(fichasPreenchidas().filter((p) => p.clube !== clube.id));
              setPreenchidas([]);
              recarregar();
            }}
            className="-mt-1 -mr-2 grid size-9 flex-none place-items-center"
          >
            ✕
          </button>
        </section>
      ) : null}
      {atual ? (
        <section aria-label="Livro que o clube já leu" className="rounded-2xl border border-linha bg-creme-quente p-4">
          <div className="flex items-center gap-4">
            <CapaAuto livro={atual.l.livro} className="h-[84px] w-14 flex-none rounded-[4px] shadow-sm" />
            <div className="min-w-0">
              <p className="text-[12px] font-semibold text-cinza">
                O clube já leu{fila.length > 1 ? ` · mais ${fila.length - 1} para responder` : ""}
              </p>
              <p className="mt-0.5 text-[17px] leading-snug text-ameixa">
                {atual.pergunta === "leu" ? "Você também leu " : "Que nota você dá para "}
                <b className="font-semibold">{atual.l.livro.titulo}</b>?
              </p>
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            {atual.pergunta === "leu" ? (
              <>
                <button type="button" disabled={ocupado} onClick={li} className={`${botao} bg-bordo text-creme`}>
                  Li
                </button>
                <button type="button" disabled={ocupado} onClick={naoLi} className={`${botao} border border-bordo/40 text-bordo`}>
                  Não li
                </button>
              </>
            ) : (
              <>
                <button type="button" onClick={() => router.push(`/clubes/${clube.id}/livro/${atual.l.id}#ficha`)} className={`${botao} bg-bordo text-creme`}>
                  Dar nota
                </button>
                <button type="button" onClick={proximo} className={`${botao} border border-bordo/40 text-bordo`}>
                  Agora não
                </button>
              </>
            )}
          </div>
          {atual.pergunta === "leu" ? <p className="mt-2 text-[12px] text-cinza">Se você leu, ele entra na sua estante e você já pode avaliar.</p> : null}
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
        </section>
      ) : null}
    </div>
  );
}

"use client";

import { dadosDoTermino, PerguntaTermino, type Termino } from "@/components/PerguntaTermino";
import { FormEmprestar } from "@/components/livro/FormEmprestar";
import { useState, type ReactNode } from "react";
import { NOME_STATUS, statusDe, type AcaoDoMenu } from "@/components/estantes/Biblioteca";
import { avisar } from "@/lib/aviso";
import { temReleituraAberta } from "@/lib/leituras";
import { todasAsEstantes } from "@/lib/estantes";
import { adicionarNaLista, tirarDaLista } from "@/lib/listas";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { usePerfil, type LivroSalvo, type StatusLivro } from "@/lib/perfil-store";

const ORDEM_STATUS: StatusLivro[] = ["lendo", "lido", "quero", "pausado", "abandonado"];
const agora = () => new Date().toISOString();

/** janelinha de confirmação no estilo do app */
export function Janela({ titulo, children, onFechar }: { titulo: string; children: ReactNode; onFechar: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      className="fixed inset-0 z-50 grid place-items-center bg-[#110d11]/50 px-6"
      onKeyDown={(e) => {
        if (e.key === "Escape") onFechar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onFechar();
      }}
    >
      <div className="max-h-[85dvh] w-full max-w-[380px] overflow-y-auto rounded-[28px] bg-creme-quente p-6 shadow-[0_24px_60px_-24px_rgba(0,0,0,.5)]">
        <h2 className="!text-[20px] leading-tight !font-semibold tracking-tight text-ameixa">{titulo}</h2>
        <div className="mt-2">{children}</div>
      </div>
    </div>
  );
}

/** voltar a ler um livro lido: releitura (a anterior fica guardada) ou correção de um "lido" marcado sem querer */
export function PerguntaReleitura({ onReler, onCorrigir, onFechar, planejada = false }: { planejada?: boolean; onReler: () => void; onCorrigir: () => void; onFechar: () => void }) {
  return (
    <Janela titulo={planejada ? "quer reler depois?" : "é uma releitura?"} onFechar={onFechar}>
      <p className="text-[15px] text-tinta-suave">na releitura, a leitura anterior fica guardada, com data e nota.</p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" autoFocus onClick={onReler} className="min-h-11 rounded-full bg-bordo px-5 text-[15px] font-semibold text-creme">
          {planejada ? "sim, quero reler" : "sim, estou relendo"}
        </button>
        <button type="button" onClick={onCorrigir} className="min-h-11 rounded-full px-4 text-[13px] font-semibold text-bordo">
          não, marquei como lido sem querer
        </button>
      </div>
    </Janela>
  );
}

/** dá para ficar só com o exemplar: está em quero ler e nunca foi lido */
export const podeSoTer = (l: LivroSalvo) => l.status === "quero" && !l.soNaLista && !l.lidoEm && !l.releituras?.length;

/** o que desfaz um "lido" marcado por engano, sem criar releitura */
export const correcaoDeLido = (l: LivroSalvo): Partial<LivroSalvo> => ({ releituras: l.releituras ?? [], lidoEm: undefined, lidoSoAno: undefined, lidoSoMes: undefined });

/** as ações de um livro na estante (mover de status, pôr em estante, favoritar, remover) */
export function useAcoesDoLivro() {
  const proprias = usePerfil((s) => s.estantesProprias);
  const idsFavoritos = usePerfil((s) => s.favoritos);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const removerLivro = usePerfil((s) => s.removerLivro);
  const [removendo, setRemovendo] = useState<LivroSalvo | null>(null);
  const [concluindo, setConcluindo] = useState<LivroSalvo | null>(null);
  const [voltando, setVoltando] = useState<{ livro: LivroSalvo; status: "lendo" | "quero" } | null>(null);
  const [emprestando, setEmprestando] = useState<LivroSalvo | null>(null);
  const [cancelando, setCancelando] = useState<LivroSalvo | null>(null);
  const minhas = todasAsEstantes(proprias ?? []).filter((e) => e.propria);

  const noLista = (l: LivroSalvo, e: { id: string; propria?: { livros?: { id: string }[] } }) => !!l.estantes?.includes(e.id) || !!e.propria?.livros?.some((x) => x.id === l.id);
  const base = (l: LivroSalvo) => ({ id: l.id, titulo: l.titulo, autor: l.autor, capa: l.capa, genero: l.genero });
  const mudarStatus = (l: LivroSalvo, s: StatusLivro, termino?: Termino, correcao?: Partial<LivroSalvo>) => {
    if (s === "lido" && !termino) return setConcluindo(l);
    if ((s === "lendo" || s === "quero") && l.status === "lido" && !correcao) return setVoltando({ livro: l, status: s });
    editarLivro(base(l), {
      status: s,
      ...(s === "lendo" && !l.iniciadoEm ? { iniciadoEm: agora() } : {}),
      ...(termino ? { ...dadosDoTermino(termino), paginaAtual: l.paginas ?? l.paginaAtual } : {}),
      ...(s === "pausado" || s === "abandonado" ? { paradoEm: agora() } : {}),
      ...correcao,
    });

  };

  const acoesDoLivro = (registro: LivroSalvo): AcaoDoMenu[] => {
    const l = usePerfil.getState().livros.find(x => x.id === registro.id) ?? registro;
    const favs = idsFavoritos ?? [];
    const fav = !!l.amei || favs.includes(l.id);
    return [
      { tipo: "link", nome: "abrir ficha", href: `/livro/${l.id}` },
      ...(statusDe(l) === "lendo" && !l.soNaLista ? [{ tipo: "link" as const, nome: "atualizar progresso", href: `/livro/${l.id}/progresso` }] : []),
      ...(statusDe(l) === "lido" ? [{ tipo: "link" as const, nome: "avaliar", href: `/livro/${l.id}/avaliar` }] : []),
      ...(temReleituraAberta(l) ? [{ tipo: "botao" as const, nome: "cancelar releitura", onClick: () => setCancelando(l) }] : []),
      ...ORDEM_STATUS.filter((s) => l.soNaLista || s !== statusDe(l)).map((s) => ({
        tipo: "botao" as const,
        nome: `mover para ${s === "lido" ? "lidos" : NOME_STATUS[s]}`,
        onClick: () => mudarStatus(l, s),
      })),
      ...minhas.map((e) => ({
        tipo: "botao" as const,
        nome: `${noLista(l, e) ? "tirar de" : "pôr em"} “${e.nome}”`,
        onClick: () => {
          if (noLista(l, e)) return tirarDaLista(e.id, l);
          if (l.soNaLista) return adicionarNaLista(e.id, [l]);
          editarLivro(base(l), { estantes: [...(l.estantes ?? []), e.id] });
        },
      })),
      {
        tipo: "botao" as const,
        nome: fav ? "tirar dos favoritos" : "favoritar",
        onClick: () => editarLivro(base(l), { amei: !fav, ...(l.soNaLista ? { status: l.status ?? "quero" } : {}) }),
      },
      ...(!l.emprestado ? [{
        tipo: "botao" as const,
        nome: l.possuido ? "desmarcar como meu exemplar" : "marcar como meu exemplar",
        // sem o exemplar, um livro que está só em "meus livros" não teria onde ficar: sai da biblioteca, com confirmação
        onClick: () => (statusDe(l) === "tenho" ? setRemovendo(l) : editarLivro(base(l), l.soNaLista ? { status: "tenho", paginas: l.paginas } : { possuido: !l.possuido })),
      }] : []),
      l.emprestado
        ? { tipo: "botao" as const, nome: `voltou pra mim · está com ${l.emprestado.para}`, onClick: () => { editarLivro(base(l), { emprestado: undefined, possuido: true }); avisar("de volta em casa"); } }
        : { tipo: "botao" as const, nome: "emprestei para alguém", onClick: () => setEmprestando(l) },
      ...(podeSoTer(l) ? [{ tipo: "botao" as const, nome: "deixar só como meu exemplar", onClick: () => editarLivro(base(l), { status: "tenho" }) }] : []),
      ...(!l.soNaLista ? [{ tipo: "botao" as const, nome: l.oculto ? "mostrar este livro para os outros" : "ocultar dos outros", onClick: () => editarLivro(base(l), { oculto: !l.oculto }) }] : []),
      { tipo: "botao", nome: "remover da biblioteca", perigo: true, onClick: () => setRemovendo(l) },
    ];
  };

  const estantesDoLivro = (l: LivroSalvo) => minhas.filter((e) => l.estantes?.includes(e.id)).map((e) => e.nome);

  const janela = emprestando ? (
    <Janela titulo="com quem ele está?" onFechar={() => setEmprestando(null)}>
      <p className="mb-4 text-[15px] text-tinta-suave">{tituloLimpo(emprestando.titulo)} fica em emprestados até voltar.</p>
      <FormEmprestar aoCancelar={() => setEmprestando(null)} aoEmprestar={(emprestado) => {
        editarLivro(base(emprestando), { emprestado, possuido: true, ...(emprestando.soNaLista ? { status: "tenho", paginas: emprestando.paginas } : {}) });
        avisar(`emprestado para ${emprestado.para}`);
        setEmprestando(null);
      }} />
    </Janela>
  ) : voltando ? (
    <PerguntaReleitura
      onFechar={() => setVoltando(null)}
      planejada={voltando.status === "quero"}
      onReler={() => { editarLivro(base(voltando.livro), { status: voltando.status }); setVoltando(null); }}
      onCorrigir={() => { mudarStatus(voltando.livro, voltando.status, undefined, correcaoDeLido(voltando.livro)); setVoltando(null); }}
    />
  ) : cancelando ? (
    <Janela titulo="cancelar releitura?" onFechar={() => setCancelando(null)}>
      <p className="text-sm text-tinta-suave">O livro volta para os lidos com a conclusão anterior. O histórico e suas anotações ficam guardados.</p>
      <div className="mt-5 flex flex-col gap-2">
        <button type="button" className="min-h-11 rounded-full bg-bordo px-4 font-semibold text-creme" onClick={() => { usePerfil.getState().cancelarReleitura(cancelando.id); setCancelando(null); }}>cancelar releitura</button>
        <button type="button" className="min-h-11 text-bordo" onClick={() => setCancelando(null)}>manter releitura</button>
      </div>
    </Janela>
  ) : removendo ? (
    <Janela titulo={`remover “${removendo.titulo}”?`} onFechar={() => setRemovendo(null)}>
      <p className="text-[15px] text-tinta-suave">o livro sai da sua biblioteca, junto com a nota e a ficha dele.</p>
      <div className="mt-5 flex justify-end gap-2">
        <button type="button" onClick={() => setRemovendo(null)} className="h-10 rounded-full px-4 text-[13px] font-semibold text-cinza hover:text-ameixa">
          cancelar
        </button>
        <button
          type="button"
          autoFocus
          onClick={() => {
            removerLivro(removendo.id);
            setRemovendo(null);
          }}
          className="h-10 rounded-full bg-bordo px-5 text-[13px] font-semibold text-creme"
        >
          remover
        </button>
      </div>
    </Janela>
  ) : concluindo ? (
    <PerguntaTermino titulo={concluindo.titulo} autor={concluindo.autor} capa={concluindo.capa}
      anterior={concluindo} onCancelar={() => setConcluindo(null)}
      onConfirmar={(termino) => { mudarStatus(concluindo, "lido", termino); setConcluindo(null); }} />
  ) : null;

  return { acoesDoLivro, estantesDoLivro, janela };
}

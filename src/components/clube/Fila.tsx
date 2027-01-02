"use client";

import { useEffect, useRef, useState } from "react";
import { AbrirLivro } from "@/components/clube/AbrirLivro";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { erroAoSugerir } from "@/components/clube/MudarSugestao";
import { filaDoRodizio, nomeCurto, useClube } from "@/components/clube/Contexto";
import { DatasDaLeitura, daquiA, OrdemDoRodizio } from "@/components/clube/Fases";
import vivo from "@/components/comunidade/Comunidade.module.css";
import { usePintura } from "@/components/comunidade/cores";
import { PainelContextual } from "@/components/PainelContextual";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { apagarLivroDoClube, comecarLeitura, editarClube, ordenarMinhasSugestoes, porPreferencia, sugerir, trocarMinhaSugestao, type LivroDoClube } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

const SEM_LIVRO = { id: "sem-livro", titulo: "", autor: "" };
const contorno = "min-h-11 rounded-full bg-creme-quente/70 px-5 text-[13px] font-semibold text-ameixa";
const cheio = "min-h-12 rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-60";

type Painel = { tipo: "sugerir" | "ordem" } | { tipo: "opcoes" | "trocar" | "excluir" | "comecar"; livro: LivroDoClube };

/**
 * O rodízio do clube num lugar só: em cima, as pessoas na ordem da vez; embaixo, um card
 * que não sai do lugar e mostra o próximo livro de quem está marcado, com as outras ideias dela.
 */
export function FilaDoClube() {
  const { clube, rodizio, sugeridos, lendo, eu, organizo, souMembro, recarregar } = useClube();
  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const card = useRef<HTMLDivElement>(null);
  // quem chega por um atalho de sugerir cai no próprio card
  useEffect(() => {
    if (/^#(sugerir|minhas-sugestoes)$/.test(window.location.hash) && eu) setEscolhida(eu);
  }, [eu]);

  // a fila começa em quem trouxe o livro de agora; sem leitura, em quem está na vez
  const fila = filaDoRodizio(rodizio);
  const rotulos = rodizio.lendo ? ["lendo agora", "depois", "em seguida"] : ["é a vez", "depois", "em seguida"];
  const pessoa = fila.find((m) => m.usuario_id === escolhida) ?? fila[0];
  const livros = pessoa ? sugeridos.filter((l) => l.sugerido_por === pessoa.usuario_id).sort(porPreferencia) : [];
  // a vez de quem escolheu o livro de agora: o card mostra a leitura atual, e as ideias dela ficam embaixo
  const atual = lendo && pessoa && pessoa.usuario_id === rodizio.lendo?.usuario_id ? lendo : null;
  const [proximo, ...outros] = atual ? [atual, ...livros] : livros;
  const minha = pessoa?.usuario_id === eu;
  const nome = !pessoa ? "" : minha ? "você" : nomeCurto(pessoa.pessoa.nome) || pessoa.pessoa.usuario || "alguém";
  const naVez = !!pessoa && pessoa.usuario_id === rodizio.vez?.usuario_id;
  const pintura = usePintura(proximo?.livro ?? SEM_LIVRO);
  if (!pessoa) return null;

  const fechar = () => { setPainel(null); setErro(""); };
  async function fazer(acao: () => Promise<unknown>, falha: string) {
    setOcupado(true);
    setErro("");
    try { await acao(); fechar(); recarregar(); }
    catch { setErro(falha); }
    finally { setOcupado(false); }
  }

  const ate = atual?.prazo ? ` · até ${new Date(`${atual.prazo.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}` : "";
  const situacao = atual ? `leitura atual do clube${ate}` : !proximo
    ? minha ? "escolha o livro da sua vez. dá para deixar pronto antes." : "ainda não escolheu o próximo livro."
    : naVez ? (rodizio.lendo ? "o próximo livro do clube" : "é a vez dessa escolha") : "o próximo, quando chegar a vez";

  return (
    <section id="sugerir" aria-label="de quem é a vez" className="scroll-mt-24">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <Titulo>de quem é a vez</Titulo>
        {organizo && fila.length > 1 ? <button type="button" onClick={() => setPainel({ tipo: "ordem" })} className="min-h-11 text-[13px] font-semibold text-bordo">mudar a ordem</button> : null}
      </div>
      <div role="tablist" aria-label="pessoas, na ordem da vez" className="-mx-4 flex overflow-x-auto px-4 pt-2 pb-3 [scrollbar-width:none] lg:mx-0 lg:px-0">
        {fila.map((m, i) => {
          const on = m.usuario_id === pessoa.usuario_id;
          const n = m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém";
          return (
            <button key={m.usuario_id} type="button" role="tab" id={`vez-${m.usuario_id}`} aria-selected={on} aria-controls="card-da-vez" onClick={() => setEscolhida(m.usuario_id)}
              className="group relative flex w-24 flex-none flex-col items-center text-center !outline-none">
              {/* o fio que liga uma pessoa à próxima */}
              {i < fila.length - 1 ? <span aria-hidden className="absolute top-7 left-[calc(50%+36px)] h-px w-6 bg-bordo/40" /> : null}
              <span className={`rounded-full p-1 transition-shadow group-focus-visible:shadow-[0_0_0_3px_var(--color-bordo)] ${on ? "shadow-[0_0_0_2px_var(--color-bordo)]" : ""}`}><Avatar pessoa={m.pessoa} tamanho={48} /></span>
              <span className={`mt-1 w-full truncate text-[13px] ${on ? "font-bold" : ""}`}>{n}</span>
              <span className="text-[12px] text-cinza">{rotulos[i] ?? `${i + 1}º da fila`}</span>
            </button>
          );
        })}
      </div>

      <div ref={card} id="card-da-vez" role="tabpanel" aria-labelledby={`vez-${pessoa.usuario_id}`} style={proximo ? pintura : undefined} className={`${proximo ? vivo.vivo : lavado.amarelo} rounded-3xl p-5 lg:p-8`}>
        {proximo ? (
          <div className="flex flex-col items-center text-center lg:flex-row lg:items-center lg:gap-10 lg:text-left">
            <AbrirLivro livro={proximo.livro} className="flex-none"><CapaAuto livro={proximo.livro} className="w-36 flex-none !shadow-[0_18px_30px_-14px_rgba(30,5,15,.6)] lg:w-44 [&>span:last-child]:hidden" /></AbrirLivro>
            <div className="mt-4 w-full min-w-0 lg:mt-0">
              <p className="text-[13px]">{situacao}</p>
              <p className="mt-1 text-[22px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{tituloLimpo(proximo.livro.titulo)}</p>
              {proximo.livro.autor ? <p className="mt-1 text-[13px]">{proximo.livro.autor}</p> : null}
              {atual ? <p className="mt-3 text-[13px] font-semibold">{minha ? "foi você que escolheu" : `quem escolheu foi ${nome}`}</p> : null}
              {!atual && (minha || (organizo && naVez && !lendo)) ? (
                <div className="mt-4 flex flex-wrap justify-center gap-2 lg:justify-start">
                  {organizo && naVez && !lendo ? <button type="button" onClick={() => setPainel({ tipo: "comecar", livro: proximo })} className={cheio}>começar a leitura</button> : null}
                  {minha ? <button type="button" onClick={() => setPainel({ tipo: "opcoes", livro: proximo })} className={contorno}>trocar ou excluir</button> : null}
                </div>
              ) : null}
              {outros.length || minha ? (
                <div className="mt-6 text-left">
                  <p className="text-[13px] font-semibold">{atual ? (minha ? "suas ideias para a próxima vez" : `para a próxima vez, ${nome} quer ler`) : minha ? "suas outras ideias" : outros.length ? `${nome} também quer ler` : ""}</p>
                  <ul className="mt-2 flex flex-wrap gap-3">
                    {outros.map((l) => {
                      const capa = <><CapaAuto livro={l.livro} className="aspect-[2/3] w-full [&>span:last-child]:hidden" /><span className="mt-1 line-clamp-2 text-[11px] leading-tight">{tituloLimpo(l.livro.titulo)}</span></>;
                      return <li key={l.id} className="w-16">{minha ? <button type="button" aria-label={`opções de ${tituloLimpo(l.livro.titulo)}`} onClick={() => setPainel({ tipo: "opcoes", livro: l })} className="block w-full text-left">{capa}</button> : <AbrirLivro livro={l.livro} className="block">{capa}</AbrirLivro>}</li>;
                    })}
                    {minha && souMembro ? (
                      <li className="w-16"><button type="button" aria-label="sugerir outro livro" onClick={() => setPainel({ tipo: "sugerir" })} className="grid aspect-[2/3] w-full place-items-center rounded-md border-2 border-dashed border-current/40 text-[22px]">+</button></li>
                    ) : null}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex min-h-60 flex-col items-center justify-center text-center">
            <Avatar pessoa={pessoa.pessoa} tamanho={72} />
            <p className="mt-4 text-[20px] font-semibold tracking-tight">{minha ? "qual vai ser o seu?" : nome}</p>
            <p className="mt-1 text-[13px]">{situacao}</p>
          </div>
        )}
      </div>
      {souMembro ? <button type="button" onClick={() => setPainel({ tipo: "sugerir" })} className={`${cheio} mt-4 w-full lg:w-auto`}>+ sugerir livro</button> : null}

      {painel?.tipo === "ordem" ? <PainelContextual titulo="a ordem da vez" aoFechar={fechar}><OrdemDoRodizio /></PainelContextual> : null}
      {painel?.tipo === "sugerir" ? (
        <PainelContextual titulo="sugerir um livro" aoFechar={fechar}>
          <BuscarLivro emPainel rotulo="Buscar por título ou autor" aoFechar={fechar} aoEscolher={async (livro) => {
            try { await sugerir(clube.id, livro, ""); }
            catch { throw new Error(erroAoSugerir(clube, organizo)); }
            if (eu) setEscolhida(eu);
            fechar();
            recarregar();
          }} />
        </PainelContextual>
      ) : null}
      {painel?.tipo === "trocar" ? (
        <PainelContextual titulo="trocar por outro livro" aoFechar={fechar}>
          <BuscarLivro emPainel rotulo="Buscar por título ou autor" aoFechar={fechar} aoEscolher={async (livro) => {
            try { await trocarMinhaSugestao(painel.livro.id, livro); }
            catch { throw new Error("não deu para trocar agora."); }
            fechar();
            recarregar();
          }} />
        </PainelContextual>
      ) : null}
      {painel?.tipo === "opcoes" || painel?.tipo === "excluir" ? (
        <PainelContextual titulo={tituloLimpo(painel.livro.livro.titulo)} aoFechar={fechar}>
          <div className="mt-4 space-y-2">
            {painel.tipo === "opcoes" ? (
              <>
                {/* sem a coluna de preferência no banco, a ordem não pode mudar */}
                {painel.livro.id !== livros[0]?.id && "preferencia" in painel.livro ? <button type="button" disabled={ocupado} onClick={() => void fazer(() => ordenarMinhasSugestoes(clube.id, [painel.livro.id, ...livros.filter((l) => l.id !== painel.livro.id).map((l) => l.id)]), "não deu para mudar agora. tente de novo.")} className={`${cheio} w-full`}>deixar como o próximo</button> : null}
                <AbrirLivro rotulado livro={painel.livro.livro} className="flex min-h-12 w-full items-center justify-center rounded-full bg-papel text-[15px] font-semibold">ver o livro</AbrirLivro>
                <button type="button" onClick={() => setPainel({ tipo: "trocar", livro: painel.livro })} className="min-h-12 w-full rounded-full bg-papel text-[15px] font-semibold">trocar por outro</button>
                <button type="button" onClick={() => setPainel({ tipo: "excluir", livro: painel.livro })} className="min-h-12 w-full text-[15px] font-semibold text-erro">excluir</button>
              </>
            ) : (
              <>
                <p className="mb-4 text-[15px]">tirar esse livro das suas ideias?</p>
                <button type="button" disabled={ocupado} onClick={() => void fazer(() => apagarLivroDoClube(painel.livro.id), "não deu para excluir agora. tente de novo.")} className="min-h-12 w-full rounded-full bg-erro text-[15px] font-semibold text-creme disabled:opacity-60">{ocupado ? "excluindo…" : "excluir"}</button>
                <button type="button" onClick={() => setPainel({ tipo: "opcoes", livro: painel.livro })} className="min-h-12 w-full text-[15px] font-semibold">cancelar</button>
              </>
            )}
            {erro ? <p role="alert" className="text-[13px] text-erro">{erro}</p> : null}
          </div>
        </PainelContextual>
      ) : null}
      {painel?.tipo === "comecar" ? (
        <PainelContextual titulo="começar a leitura" aoFechar={fechar}>
          <Comecar ocupado={ocupado} erro={erro} aoComecar={(inicio, prazo) => void fazer(async () => {
            await comecarLeitura(clube.id, painel.livro.id, prazo, inicio);
            // sobra de votação ou sorteio de outro modo não pode atrapalhar a próxima rodada
            const metas = clube.metas as { votacao?: unknown; sorteioAtual?: unknown } | null;
            if (metas?.votacao || metas?.sorteioAtual) await editarClube(clube.id, { metas: { ...metas, votacao: null, sorteioAtual: null } }).catch(() => {});
          }, "não deu para começar a leitura. tente de novo.")} />
        </PainelContextual>
      ) : null}
    </section>
  );
}

function Comecar({ ocupado, erro, aoComecar }: { ocupado: boolean; erro: string; aoComecar: (inicio: string, prazo: string) => void }) {
  const [inicio, setInicio] = useState(daquiA(0));
  const [prazo, setPrazo] = useState(daquiA(30));
  const valido = !!inicio && !!prazo && inicio >= daquiA(0) && prazo >= inicio;
  return (
    <div className="mt-4">
      <DatasDaLeitura inicio={inicio} prazo={prazo} aoInicio={(v) => { setInicio(v); if (v > prazo) setPrazo(v); }} aoPrazo={setPrazo} />
      <button type="button" disabled={ocupado || !valido} onClick={() => aoComecar(inicio, prazo)} className={`${cheio} mt-4 w-full`}>{ocupado ? "começando…" : "começar"}</button>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </div>
  );
}

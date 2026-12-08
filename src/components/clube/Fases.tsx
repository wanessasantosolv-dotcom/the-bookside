"use client";

import Link from "next/link";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { Roleta } from "@/components/clube/Roleta";
import { metasCom, useClube, nomeCurto } from "@/components/clube/Contexto";
import { Avatares, EstrelasInput } from "@/components/clube/Pecas";
import { Avatar } from "@/components/social/Pessoas";
import {
  comecarLeitura,
  desmarcarEncontro,
  editarClube,
  encerrarLeitura,
  escolherLivroDaVez,
  fichasDe,
  livroPessoalDoClube,
  marcarEncontro,
  marcarMarca,
  marcarProgresso,
  minhasSugestoesNoMes,
  mudarPrazo,
  presencasDe,
  responderPresenca,
  salvarFicha,
  sugerir,
  votar,
  type Encontro,
  type Ficha,
  type RespostaPresenca,
  type RespostaDaFicha,
  type LivroDoClube,
} from "@/lib/clubes";
import { FichaLeitura, fichaEmBranco, notaDaFicha, type ValoresFicha } from "@/components/FichaLeitura";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { marcaDe } from "@/lib/conversa";
import { atividadesDoClube, publicarAtividade, useConsulta } from "@/lib/social";

// ───────── peças pequenas ─────────

const botao = "inline-flex min-h-12 w-full items-center justify-center rounded-pill bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "inline-flex min-h-11 items-center justify-center rounded-pill border border-bordo/40 px-5 text-[14px] font-semibold text-bordo disabled:opacity-50";
const link = "min-h-11 text-[13px] font-semibold text-bordo underline-offset-4 hover:underline disabled:opacity-50";
const rotulo = "text-[12px] font-semibold text-cinza";

const dia = (iso: string, extra: Intl.DateTimeFormatOptions = {}) =>
  new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("pt-BR", { day: "numeric", month: "short", ...extra }).replace(".", "");
const hora = (iso: string) => new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const daquiA = (dias: number) => {
  const d = new Date(Date.now() + dias * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const faltam = (iso: string) => {
  const hoje = new Date();
  return Math.round((Date.parse(`${iso.slice(0, 10)}T12:00:00`) - new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate(), 12).getTime()) / 86400000);
};

function Cartao({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-linha bg-creme-quente p-5 ${className}`}>{children}</section>;
}

function LivroGrande({ l, sobre }: { l: LivroDoClube; sobre?: string }) {
  return (
    <div className="flex items-center gap-4">
      <CapaAuto livro={l.livro} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
      <div className="min-w-0">
        {sobre ? <p className={rotulo}>{sobre}</p> : null}
        <h2 className="mt-0.5 font-revista text-[24px] leading-tight text-ameixa">{l.livro.titulo}</h2>
        <p className="mt-0.5 text-[13px] text-cinza">{l.livro.autor}</p>
      </div>
    </div>
  );
}

/** Até quando ler: opções prontas, outra data ou sem data para terminar. Vazio = sem data. */
function AteQuando({ valor, aoMudar }: { valor: string; aoMudar: (v: string) => void }) {
  const opcoes = [
    { rotulo: "2 semanas", data: daquiA(14) },
    { rotulo: "1 mês", data: daquiA(30) },
    { rotulo: "2 meses", data: daquiA(60) },
  ];
  const [outra, setOutra] = useState(!!valor && !opcoes.some((o) => o.data === valor));
  return (
    <div role="group" aria-label="Ler até quando">
      <p className={rotulo}>Ler até quando</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        {opcoes.map((o) => {
          const on = !outra && valor === o.data;
          return (
            <button key={o.rotulo} type="button" aria-pressed={on} onClick={() => (setOutra(false), aoMudar(o.data))} className={chip(on)}>
              {o.rotulo} · {dia(o.data)}
            </button>
          );
        })}
        <button type="button" aria-pressed={outra} onClick={() => (setOutra(true), valor ? undefined : aoMudar(daquiA(30)))} className={chip(outra)}>
          Outra data
        </button>
        <button type="button" aria-pressed={!outra && !valor} onClick={() => (setOutra(false), aoMudar(""))} className={chip(!outra && !valor)}>
          Sem data
        </button>
      </div>
      {outra ? (
        <input type="date" value={valor} min={daquiA(0)} onChange={(e) => aoMudar(e.target.value)} aria-label="Data para terminar" className="mt-2 block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[15px]" />
      ) : null}
      <p className="mt-2 text-[12px] text-cinza">{valor ? "Dá para mudar depois." : "Cada pessoa lê no seu ritmo. Dá para colocar uma data depois."}</p>
    </div>
  );
}

/** Quem organiza muda o prazo com a leitura em andamento. */
function MudarPrazo({ l, aoFechar }: { l: LivroDoClube; aoFechar: () => void }) {
  const { recarregar } = useClube();
  const atual = l.prazo?.slice(0, 10) ?? "";
  const [prazo, setPrazo] = useState(atual && atual < daquiA(0) ? daquiA(14) : atual);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <AteQuando valor={prazo} aoMudar={setPrazo} />
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            setErro(false);
            try {
              await mudarPrazo(l.id, prazo || null);
              recarregar();
              aoFechar();
            } catch {
              setErro(true);
              setOcupado(false);
            }
          }}
          className="min-h-12 flex-1 rounded-pill bg-bordo px-4 text-[14px] font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Salvando…" : prazo ? `Ler até ${dia(prazo)}` : "Deixar sem data"}
        </button>
        <button type="button" onClick={aoFechar} className={botaoLeve}>
          Cancelar
        </button>
      </div>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

// ───────── 1 · escolher ─────────

export function FaseEscolher() {
  const { clube, sugeridos, membros, jeito, organizo, eu, recarregar, votacao } = useClube();
  const [buscando, setBuscando] = useState<"sugerir" | "escolher" | null>(null);
  const [ate, setAte] = useState(daquiA(3));
  const hojeIso = daquiA(0);
  // na votação: primeiro sugestões, depois votação aberta (com data para acabar, se quiser)
  const etapa: "sugestoes" | "aberta" | "encerrada" | null =
    jeito !== "votacao" ? null : !votacao.aberta ? "sugestoes" : votacao.ate && votacao.ate < hojeIso ? "encerrada" : "aberta";
  const maisVotos = Math.max(0, ...sugeridos.map((l) => l.votos.length));
  const empatados = etapa && maisVotos > 0 ? sugeridos.filter((l) => l.votos.length === maisVotos) : [];
  const [escolhido, setEscolhido] = useState<string | null>(null);
  const [sorteado, setSorteado] = useState(false);
  const [prazo, setPrazo] = useState(daquiA(30));
  // "escolher outro livro direto": primeiro o livro, depois até quando ler
  const [direto, setDireto] = useState<LivroDoClube["livro"] | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const feitas = useConsulta(() => minhasSugestoesNoMes(clube.id), [clube.id, sugeridos.length]);
  const restam = clube.limite_sugestoes && feitas.dados !== undefined ? Math.max(0, clube.limite_sugestoes - feitas.dados) : null;
  const nome = (id: string | null) => nomeCurto(membros.find((m) => m.usuario_id === id)?.pessoa.nome) || "alguém";
  const alvo = sugeridos.find((l) => l.id === (escolhido ?? sugeridos[0]?.id)) ?? null;

  async function alternarVoto(l: LivroDoClube) {
    const votei = l.votos.some((v) => v.usuario_id === eu);
    await votar(l.id, !votei).catch(() => setErro("Não deu para votar agora."));
    recarregar();
  }

  async function abrirVotacao(abrir: boolean) {
    setOcupado(true);
    setErro(null);
    try {
      await editarClube(clube.id, { metas: metasCom(clube, "votacao", abrir ? { aberta: true, desde: new Date().toISOString(), ate: ate || null } : null) });
      if (abrir)
        await publicarAtividade({
          tipo: "clube",
          livro: { id: `clube-${clube.id}`, titulo: clube.nome, autor: "" },
          texto: `abriu a votação da próxima leitura${ate ? `, até ${dia(ate)}` : ""}`,
          clube_id: clube.id,
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para mudar a votação agora.");
    } finally {
      setOcupado(false);
    }
  }

  async function comecar() {
    if (!alvo) return;
    setOcupado(true);
    setErro(null);
    try {
      await comecarLeitura(clube.id, alvo.id, prazo || null);
      // a próxima rodada começa de novo pelas sugestões
      if ((clube.metas as { votacao?: unknown } | null)?.votacao) await editarClube(clube.id, { metas: metasCom(clube, "votacao", null) }).catch(() => {});
      if (jeito === "sorteio" && sorteado)
        await publicarAtividade({
          tipo: "clube",
          livro: alvo.livro,
          texto: `sorteou a próxima leitura: ${alvo.livro.titulo}`,
          clube_id: clube.id,
          sorteio: { ids: sugeridos.map((x) => x.id), escolhido: alvo.id },
        }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para começar a leitura. Tente de novo.");
      setOcupado(false);
    }
  }

  async function comecarDireto() {
    if (!direto) return;
    setOcupado(true);
    setErro(null);
    try {
      await escolherLivroDaVez(clube.id, direto, prazo || null);
      if ((clube.metas as { votacao?: unknown } | null)?.votacao) await editarClube(clube.id, { metas: metasCom(clube, "votacao", null) }).catch(() => {});
      recarregar();
    } catch {
      setErro("Não deu para começar a leitura. Tente de novo.");
      setOcupado(false);
    }
  }

  if (direto)
    return (
      <Cartao>
        <p className={rotulo}>Próxima leitura</p>
        <div className="mt-3 flex items-center gap-4">
          <CapaAuto livro={direto} className="h-[108px] w-[72px] flex-none rounded-[4px] shadow-sm" />
          <div className="min-w-0">
            <h2 className="font-revista text-[24px] leading-tight text-ameixa">{direto.titulo}</h2>
            <p className="mt-0.5 text-[13px] text-cinza">{direto.autor}</p>
          </div>
        </div>
        <div className="mt-5">
          <AteQuando valor={prazo} aoMudar={setPrazo} />
        </div>
        <button type="button" disabled={ocupado} onClick={comecarDireto} className={`${botao} mt-4`}>
          {ocupado ? "Começando…" : "Começar a leitura"}
        </button>
        <button type="button" disabled={ocupado} onClick={() => (setDireto(null), setErro(null), setBuscando("escolher"))} className={`${link} mt-1`}>
          Trocar livro
        </button>
        {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
      </Cartao>
    );

  return (
    <Cartao>
      <p className={rotulo}>Próxima leitura</p>
      <h2 className="mt-1 font-revista text-[24px] leading-tight text-ameixa">
        {etapa === "sugestoes"
          ? "Hora de sugerir"
          : etapa === "aberta"
            ? `Votação aberta${votacao.ate ? ` até ${dia(votacao.ate)}` : ""}`
            : etapa === "encerrada"
              ? "Votação encerrada"
              : jeito === "sorteio"
                ? "Roleta da próxima leitura"
                : "Sugestões do clube"}
      </h2>
      <p className="mt-1 text-[13px] leading-relaxed text-cinza">
        {etapa === "sugestoes"
          ? "Sugira livros. Quando a lista estiver boa, quem organiza abre a votação."
          : etapa === "aberta"
            ? "Vote em quantos quiser. As sugestões fecharam para a votação ser justa."
            : etapa === "encerrada"
              ? "Quem organiza vai começar a leitura com o mais votado."
              : jeito === "sorteio"
            ? "Sugira livros. Quem organiza gira a roleta e a sorte decide."
            : "Sugira livros. Quem organiza escolhe a próxima leitura."}
      </p>

      {sugeridos.length ? (
        <ul className="mt-4 divide-y divide-linha">
          {sugeridos.map((l) => {
            const votei = l.votos.some((v) => v.usuario_id === eu);
            const marcado = organizo && alvo?.id === l.id;
            return (
              <li key={l.id} className="flex items-center gap-3 py-3">
                <CapaAuto livro={l.livro} className="h-14 w-10 flex-none rounded-[3px]" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-semibold text-tinta">{l.livro.titulo}</p>
                  <p className="truncate text-[12px] text-cinza">
                    {l.livro.autor}
                    {l.sugerido_por ? ` · por ${l.sugerido_por === eu ? "você" : nome(l.sugerido_por)}` : ""}
                  </p>
                </div>
                {etapa === "encerrada" ? (
                  <span className={`min-w-[52px] rounded-pill px-3 py-2 text-center text-[13px] font-semibold ${l.votos.length === maisVotos && maisVotos ? "bg-bordo text-creme" : "bg-creme text-cinza"}`}>
                    {l.votos.length}
                  </span>
                ) : etapa === "aberta" ? (
                  <button
                    type="button"
                    aria-pressed={votei}
                    aria-label={`${votei ? "Tirar voto de" : "Votar em"} ${l.livro.titulo}`}
                    onClick={() => alternarVoto(l)}
                    className={`min-h-10 min-w-[64px] rounded-pill border px-3 text-[13px] font-semibold ${votei ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {votei ? "✓ " : ""}
                    {l.votos.length}
                  </button>
                ) : etapa === "sugestoes" ? null : organizo && jeito === "moderacao" ? (
                  <button
                    type="button"
                    aria-pressed={marcado}
                    onClick={() => setEscolhido(l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${marcado ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {marcado ? "Escolhido" : "Escolher"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl bg-creme px-4 py-3 text-[13px] text-cinza">Ninguém sugeriu ainda. Que tal sugerir o primeiro?</p>
      )}

      {buscando === "sugerir" ? (
        <div className="mt-4">
          <BuscarLivro
            rotulo="Sugerir um livro"
            acao="Sugerir"
            aoFechar={() => setBuscando(null)}
            aoEscolher={async (livro) => {
              try {
                await sugerir(clube.id, livro, "");
              } catch {
                throw new Error(clube.limite_sugestoes ? `Cada pessoa pode sugerir ${clube.limite_sugestoes} por mês.` : "Não deu para sugerir agora.");
              }
              setBuscando(null);
              recarregar();
            }}
          />
        </div>
      ) : buscando === "escolher" ? (
        <div className="mt-4">
          <BuscarLivro
            rotulo="Escolher a leitura direto"
            acao="Escolher"
            aoFechar={() => setBuscando(null)}
            aoEscolher={(livro) => {
              setBuscando(null);
              setDireto(livro);
            }}
          />
        </div>
      ) : etapa === "aberta" || etapa === "encerrada" ? null : (
        <button type="button" disabled={restam === 0} onClick={() => setBuscando("sugerir")} className={`${botaoLeve} mt-4 w-full`}>
          + Sugerir livro{restam !== null ? (restam === 0 ? " · limite do mês" : ` · ${restam === 1 ? "resta 1" : `restam ${restam}`}`) : ""}
        </button>
      )}

      {organizo && etapa === "sugestoes" && !buscando ? (
        <div className="mt-5 border-t border-linha pt-4">
          {sugeridos.length >= 2 ? (
            <>
              <label className="block">
                <span className={rotulo}>Votação até (opcional)</span>
                <input type="date" value={ate} min={hojeIso} onChange={(e) => setAte(e.target.value)} className="mt-1 block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[15px]" />
              </label>
              <button type="button" disabled={ocupado} onClick={() => abrirVotacao(true)} className={`${botao} mt-3`}>
                {ocupado ? "Abrindo…" : `Abrir votação · ${sugeridos.length} livros`}
              </button>
              <p className="mt-2 text-[12px] text-cinza">Quando a votação abre, as sugestões fecham e todo mundo pode votar.</p>
            </>
          ) : (
            <p className="text-[13px] text-cinza">Com 2 sugestões ou mais, dá para abrir a votação.</p>
          )}
        </div>
      ) : null}
      {organizo && jeito === "sorteio" && sugeridos.length >= 2 && !buscando ? (
        <div className="mt-5 border-t border-linha pt-5">
          <Roleta
            livros={sugeridos}
            aoSortear={(l) => {
              setEscolhido(l.id);
              setSorteado(true);
            }}
          />
        </div>
      ) : null}
      {organizo && alvo && !buscando && etapa !== "sugestoes" && (jeito !== "sorteio" || sorteado || sugeridos.length === 1) ? (
        <div className="mt-5 border-t border-linha pt-4">
          {empatados.length > 1 ? (
            <div className="mb-3">
              <p className="text-[13px] text-tinta">Empate. Qual começa?</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {empatados.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    aria-pressed={alvo.id === l.id}
                    onClick={() => setEscolhido(l.id)}
                    className={`min-h-10 rounded-pill border px-3 text-[13px] font-semibold ${alvo.id === l.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
                  >
                    {l.livro.titulo}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <p className="text-[13px] text-tinta">
            {jeito === "votacao" ? "Mais votado: " : jeito === "sorteio" ? (sorteado ? "A roleta escolheu: " : "Única sugestão: ") : "Escolhido: "}
            <b className="font-semibold">{alvo.livro.titulo}</b>
          </p>
          <div className="mt-3">
            <AteQuando valor={prazo} aoMudar={setPrazo} />
          </div>
          <button type="button" disabled={ocupado} onClick={comecar} className={`${botao} mt-3`}>
            {ocupado ? "Começando…" : jeito === "votacao" ? "Fechar votação e começar" : "Começar a leitura"}
          </button>
        </div>
      ) : null}
      {organizo && !buscando ? (
        <div className="mt-2 flex flex-wrap gap-x-5">
          {etapa === "aberta" || etapa === "encerrada" ? (
            <button type="button" disabled={ocupado} onClick={() => abrirVotacao(false)} className={link}>
              Voltar para as sugestões
            </button>
          ) : null}
          <button type="button" onClick={() => setBuscando("escolher")} className={link}>
            Escolher outro livro direto
          </button>
        </div>
      ) : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">{erro}</p> : null}
    </Cartao>
  );
}

// ───────── progresso (lendo e encontro) ─────────

function MeuProgresso({ l }: { l: LivroDoClube }) {
  const { clube, progresso, fichasDaVez, eu, recarregar } = useClube();
  const livros = usePerfil((s) => s.livros);
  const editarLivro = usePerfil((s) => s.editarLivro);
  const meu = progresso.find((p) => p.usuario_id === eu);
  const pessoal = livroPessoalDoClube(livros, l.livro);
  const total = l.livro.paginas ?? pessoal?.paginas ?? 0;
  const atual = meu?.unidade === "pagina" ? meu.numero ?? 0 : pessoal?.paginaAtual ?? 0;
  const terminei = meu?.status === "terminei";
  const [pagina, setPagina] = useState(atual ? String(atual) : "");
  const [ocupado, setOcupado] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState(false);

  async function salvar(fim: boolean) {
    const n = fim ? total || Number(pagina) || 0 : Number(pagina);
    if (!fim && !(n > 0)) return;
    setOcupado(true);
    setErro(false);
    try {
      if (fim) await marcarProgresso(l.id, "terminei");
      else await marcarMarca(l.id, "pagina", n);
      // a estante pessoal anda junto
      const agora = new Date().toISOString();
      editarLivro(
        { id: pessoal?.id ?? l.livro.id, titulo: pessoal?.titulo ?? l.livro.titulo, autor: pessoal?.autor ?? l.livro.autor, capa: pessoal?.capa ?? l.livro.capa },
        fim
          ? { status: "lido", paginaAtual: n || undefined, paginas: total || undefined, lidoEm: agora, iniciadoEm: pessoal?.iniciadoEm ?? agora }
          : { status: "lendo", paginaAtual: n, paginas: total || undefined, iniciadoEm: pessoal?.iniciadoEm ?? agora },
      );
      setSalvo(true);
      setTimeout(() => setSalvo(false), 2500);
      recarregar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }

  // a ficha pode estar no clube, só na estante, ou ainda não existir
  const noClube = fichasDaVez.some((f) => f.autor === eu);
  const naEstante = !!(pessoal?.nota || pessoal?.resenha?.trim());
  if (terminei)
    return (
      <div className="rounded-xl bg-creme px-4 py-3 text-[14px] text-tinta">
        <b className="font-semibold">Você terminou.</b> <span className="text-cinza">Agora é esperar a conversa.</span>
        <Link href={`/clubes/${l.clube_id}/livro/${l.id}`} className="mt-1 block text-[13px] font-semibold text-bordo">
          {noClube ? "Ver minha ficha" : naEstante ? `Levar minha ${clube.ficha === "completa" ? "ficha" : "nota"} para o clube` : "Preencher minha ficha"}
        </Link>
      </div>
    );
  const pct = total && atual ? Math.min(100, Math.round((atual / total) * 100)) : null;
  return (
    <div className="rounded-xl bg-creme p-4">
      <div className="flex items-baseline justify-between">
        <p className="text-[13px] font-semibold text-tinta">Minha leitura</p>
        <p className="text-[12px] text-cinza">{pct !== null ? `${pct}%` : atual ? `pág. ${atual}` : "ainda não comecei"}</p>
      </div>
      {pct !== null ? (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha">
          <div className="h-full rounded-full bg-bordo" style={{ width: `${pct}%` }} />
        </div>
      ) : null}
      <div className="mt-3 flex items-center gap-2">
        <label className="flex flex-1 items-center gap-2 rounded-xl border border-linha bg-creme-quente px-3">
          <span className="text-[13px] text-cinza">Página</span>
          <input
            inputMode="numeric"
            value={pagina}
            onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
            placeholder="0"
            aria-label="Em que página você está"
            className="min-h-11 w-full bg-transparent text-[15px] font-semibold outline-none"
          />
          {total ? <span className="flex-none text-[13px] text-cinza">de {total}</span> : null}
        </label>
        <button type="button" disabled={ocupado || !(Number(pagina) > 0)} onClick={() => salvar(false)} className="min-h-11 rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
          {salvo ? "Salvo" : "Salvar"}
        </button>
      </div>
      <button type="button" disabled={ocupado} onClick={() => salvar(true)} className={`${link} mt-1`}>
        Terminei o livro
      </button>
      {erro ? <p role="alert" className="text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

function Turma() {
  const { progresso, membros } = useClube();
  const comecaram = progresso.filter((p) => p.status === "terminei" || (p.numero ?? 0) > 0 || p.status === "lendo").length;
  const terminaram = progresso.filter((p) => p.status === "terminei").length;
  return (
    <p className="mt-3 text-[13px] text-cinza">
      No clube: {comecaram} de {membros.length} {comecaram === 1 ? "começou" : "começaram"}
      {terminaram ? ` · ${terminaram} ${terminaram === 1 ? "terminou" : "terminaram"}` : ""}
    </p>
  );
}

const isoDe = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const ehLink = (t: string) => /^(https?:\/\/|meet\.|zoom\.|teams\.)/i.test(t.trim());

/** Marcar (ou mudar) o encontro: dia, hora e onde. Só isso. */
function MarcarEncontro({ aoFechar, editar }: { aoFechar: () => void; editar?: Encontro }) {
  const { clube, lendo, recarregar } = useClube();
  const inicio = editar ? new Date(editar.quando) : null;
  const sugestao = lendo?.prazo && lendo.prazo.slice(0, 10) >= isoDe(new Date()) ? lendo.prazo.slice(0, 10) : daquiA(14);
  const [data, setData] = useState(inicio ? isoDe(inicio) : sugestao);
  const [h, setH] = useState(inicio ? inicio.toTimeString().slice(0, 5) : "19:00");
  const [local, setLocal] = useState(editar?.local ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const campo = "mt-1 block w-full min-w-0 rounded-xl border border-linha bg-creme-quente px-3 py-3 text-[16px] outline-none focus:border-bordo";

  async function salvar() {
    setOcupado(true);
    setErro(false);
    try {
      if (editar) await desmarcarEncontro(editar.id);
      await marcarEncontro(clube.id, { titulo: lendo ? `Encontro: ${lendo.livro.titulo}` : "Encontro do clube", quando: new Date(`${data}T${h}:00`).toISOString(), local });
      recarregar();
      aoFechar();
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-linha bg-creme p-4">
      <p className="font-revista text-[20px] text-ameixa">{editar ? "Mudar o encontro" : "Marcar encontro"}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[3fr_2fr] sm:gap-2">
        <label>
          <span className={rotulo}>Dia</span>
          <input type="date" value={data} min={daquiA(0)} onChange={(e) => setData(e.target.value)} className={campo} />
        </label>
        <label>
          <span className={rotulo}>Hora</span>
          <input type="time" value={h} onChange={(e) => setH(e.target.value)} className={campo} />
        </label>
      </div>
      <label className="mt-3 block">
        <span className={rotulo}>Onde {local.trim() && ehLink(local) ? "· online" : ""}</span>
        <input value={local} onChange={(e) => setLocal(e.target.value.slice(0, 120))} placeholder="Lugar ou link da chamada (opcional)" className={`${campo} placeholder:text-cinza/70`} />
      </label>
      {editar ? <p className="mt-2 text-[12px] text-cinza">As confirmações de presença recomeçam.</p> : null}
      <button type="button" disabled={ocupado || !data || !h} onClick={salvar} className="mt-4 min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Salvando…" : editar ? "Salvar mudança" : "Marcar encontro"}
      </button>
      <button type="button" onClick={aoFechar} className="mt-1 min-h-11 w-full text-[14px] font-semibold text-cinza">
        Cancelar
      </button>
      {erro ? <p role="alert" className="mt-1 text-center text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

function EncerrarLeitura({ texto = "Encerrar leitura" }: { texto?: string }) {
  const { lendo, recarregar } = useClube();
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  if (!lendo) return null;
  if (!certeza)
    return (
      <button type="button" onClick={() => setCerteza(true)} className={link}>
        {texto}
      </button>
    );
  return (
    <div className="mt-2 rounded-xl bg-creme p-3 text-[13px] text-tinta">
      <p>{lendo.livro.titulo} vai para os lidos e o clube volta a escolher.</p>
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            await encerrarLeitura(lendo.id).catch(() => {});
            recarregar();
          }}
          className="min-h-10 rounded-pill bg-bordo px-4 font-semibold text-creme disabled:opacity-50"
        >
          {ocupado ? "Encerrando…" : "Encerrar"}
        </button>
        <button type="button" onClick={() => setCerteza(false)} className="min-h-10 px-3 font-semibold text-cinza">
          Voltar
        </button>
      </div>
    </div>
  );
}

// ───────── 2 · lendo ─────────

/** Onde cada pessoa está no livro: as fotos numa régua de 0 a 100%. */
function OndeCadaUm({ l }: { l: LivroDoClube }) {
  const { membros, progresso, eu } = useClube();
  const total = l.livro.paginas ?? 0;
  const pessoas = membros
    .map((m) => {
      const p = progresso.find((x) => x.usuario_id === m.usuario_id);
      const pct = p?.status === "terminei" ? 100 : p?.numero && total ? Math.min(99, Math.round((p.numero / total) * 100)) : p?.numero ? null : 0;
      return { m, pct, eu: m.usuario_id === eu };
    })
    .filter((x): x is { m: (typeof membros)[number]; pct: number; eu: boolean } => x.pct !== null);
  const naoComecaram = pessoas.filter((x) => x.pct === 0 && !x.eu);
  const naRegua = pessoas.filter((x) => x.pct > 0 || x.eu).sort((a, b) => a.pct - b.pct);
  // quem está muito perto sobe uma linha, para as fotos não se cobrirem
  let ultimo = -100;
  let linha = 0;
  const posicoes = naRegua.map((x) => {
    linha = x.pct - ultimo < 9 ? (linha + 1) % 2 : 0;
    ultimo = x.pct;
    return { ...x, linha };
  });
  if (!naRegua.length && !naoComecaram.length) return null;
  return (
    <div className="mt-5">
      <p className={rotulo}>Onde cada pessoa está</p>
      <div className="relative mx-3 mt-9 mb-2 h-1.5 rounded-full bg-linha">
        {posicoes.map(({ m, pct, eu: souEu, linha: l2 }) => (
          <span
            key={m.usuario_id}
            title={`${souEu ? "Você" : nomeCurto(m.pessoa.nome) || "Alguém"}: ${pct === 100 ? "terminou" : `${pct}%`}`}
            className="absolute -translate-x-1/2"
            style={{ left: `${pct}%`, bottom: l2 ? 22 : -9 }}
          >
            <span className={`block rounded-full ${souEu ? "ring-2 ring-bordo ring-offset-1 ring-offset-creme-quente" : ""}`}>
              <Avatar pessoa={m.pessoa} tamanho={24} />
            </span>
          </span>
        ))}
      </div>
      <p className="mt-4 text-[12px] text-cinza">
        {pessoas.filter((x) => x.pct === 100).length ? `${pessoas.filter((x) => x.pct === 100).length === 1 ? "1 terminou" : `${pessoas.filter((x) => x.pct === 100).length} terminaram`}` : ""}
        {pessoas.filter((x) => x.pct === 100).length && naoComecaram.length ? " · " : ""}
        {naoComecaram.length
          ? `${naoComecaram.map((x) => nomeCurto(x.m.pessoa.nome) || "alguém").slice(0, 3).join(", ")}${naoComecaram.length > 3 ? ` e mais ${naoComecaram.length - 3}` : ""} ainda ${naoComecaram.length === 1 ? "não começou" : "não começaram"}`
          : ""}
      </p>
    </div>
  );
}

/** a conversa é o que liga quem lê sem se encontrar: uma prévia leva até ela */
function PreviaDaConversa() {
  const { clube, membros, eu, progresso } = useClube();
  const minha = progresso.find((p) => p.usuario_id === eu);
  const lista = useConsulta(() => atividadesDoClube(clube.id), [clube.id]);
  const mensagens = (lista.dados ?? []).filter((a) => a.tipo === "clube" && !/^(começou a leitura|marcou um encontro|sorteou a próxima|abriu a votação)/i.test(marcaDe(a).texto));
  const ultima = mensagens[0];
  const quem = ultima ? (ultima.autor === eu ? "Você" : nomeCurto(membros.find((m) => m.usuario_id === ultima.autor)?.pessoa.nome) || "Alguém") : "";
  return (
    <Link href={`/clubes/${clube.id}/conversa`} className="mt-3 flex items-center gap-3 rounded-xl bg-creme px-4 py-3">
      <span className="min-w-0 flex-1 text-[13px]">
        {ultima ? (
          <>
            <b className="font-semibold text-tinta">{quem}:</b>{" "}
            <span className="text-cinza">
              {(() => {
                const { marca, texto } = marcaDe(ultima);
                const pag = marca?.tipo === "pagina" ? marca.pagina : null;
                const esconder = !!pag && ultima.autor !== eu && minha?.status !== "terminei" && (minha?.numero ?? 0) < pag;
                return esconder ? `fala da pág. ${pag}, que você ainda não leu` : `${texto.slice(0, 80)}${texto.length > 80 ? "…" : ""}`;
              })()}
            </span>
          </>
        ) : (
          <span className="text-cinza">Ninguém comentou ainda. Conte o que está achando.</span>
        )}
      </span>
      <span className="flex-none text-[12px] font-semibold text-bordo">{mensagens.length > 1 ? `ver ${mensagens.length}` : "conversa"} →</span>
    </Link>
  );
}

export function FaseLendo() {
  const { lendo, organizo, modoEncontro, encontro } = useClube();
  const [abrindo, setAbrindo] = useState<"encontro" | "prazo" | null>(null);
  if (!lendo) return null;
  const restam = lendo.prazo ? faltam(lendo.prazo) : null;
  return (
    <Cartao>
      <div className="flex items-center gap-4">
        <CapaAuto livro={lendo.livro} className="h-[132px] w-[88px] flex-none rounded-[4px] shadow-md" />
        <div className="min-w-0">
          <p className={rotulo}>
            {lendo.prazo ? `${restam !== null && restam < 0 ? "O prazo era" : "Lendo até"} ${dia(lendo.prazo)}${restam !== null && restam >= 0 ? ` · ${restam === 0 ? "termina hoje" : restam === 1 ? "falta 1 dia" : `faltam ${restam} dias`}` : ""}` : "Lendo agora"}
          </p>
          <h2 className="mt-1 font-revista text-[28px] leading-[1.05] text-ameixa">{lendo.livro.titulo}</h2>
          <p className="mt-1 text-[13px] text-cinza">{lendo.livro.autor}</p>
        </div>
      </div>
      <OndeCadaUm l={lendo} />
      <div className="mt-4">
        <MeuProgresso l={lendo} />
      </div>
      <PreviaDaConversa />
      {encontro ? (
        <div className="mt-5 border-t border-linha pt-4">
          <DetalhesDoEncontro e={encontro} />
        </div>
      ) : null}
      {organizo ? (
        abrindo === "encontro" ? (
          <MarcarEncontro aoFechar={() => setAbrindo(null)} />
        ) : abrindo === "prazo" ? (
          <MudarPrazo l={lendo} aoFechar={() => setAbrindo(null)} />
        ) : (
          <div className="mt-4 flex flex-wrap items-center gap-x-5 border-t border-linha pt-2">
            <button type="button" onClick={() => setAbrindo("prazo")} className={link}>
              {lendo.prazo ? "Mudar prazo" : "Colocar prazo"}
            </button>
            {modoEncontro !== "nunca" && !encontro ? (
              <button type="button" onClick={() => setAbrindo("encontro")} className={link}>
                Marcar encontro
              </button>
            ) : null}
            <EncerrarLeitura />
          </div>
        )
      ) : null}
    </Cartao>
  );
}

// ───────── 3 · encontro ─────────

function linkAgenda(e: Encontro) {
  const f = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const fim = new Date(Date.parse(e.quando) + 2 * 3600000).toISOString();
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//the bookside//clube//PT",
    "BEGIN:VEVENT",
    `UID:${e.id}@thebookside`,
    `DTSTART:${f(e.quando)}`,
    `DTEND:${f(fim)}`,
    `SUMMARY:${e.titulo.replace(/[,;]/g, " ")}`,
    e.local ? `LOCATION:${e.local.replace(/[,;]/g, " ")}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .filter(Boolean)
    .join("\r\n");
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`;
}


const respostas: { id: RespostaPresenca; nome: string }[] = [
  { id: "vou", nome: "Vou" },
  { id: "talvez", nome: "Talvez" },
  { id: "nao", nome: "Não vou" },
];

/** Você vai? Três botões e quem já respondeu. */
function Presencas({ e }: { e: Encontro }) {
  const { membros, eu } = useClube();
  const lista = useConsulta(() => presencasDe(e.id), [e.id]);
  const [enviando, setEnviando] = useState<RespostaPresenca | null>(null);
  const [erro, setErro] = useState(false);
  if (lista.dados === null) return null; // banco sem a tabela ainda
  const dados = lista.dados ?? [];
  const minha = dados.find((p) => p.usuario_id === eu)?.resposta;
  const pessoasDe = (r: RespostaPresenca) =>
    dados.filter((p) => p.resposta === r).map((p) => membros.find((m) => m.usuario_id === p.usuario_id)).filter((m): m is NonNullable<typeof m> => !!m);
  const vao = pessoasDe("vou");
  const talvez = pessoasDe("talvez");
  const semResposta = membros.filter((m) => !dados.some((p) => p.usuario_id === m.usuario_id)).length;
  async function responder(r: RespostaPresenca) {
    setEnviando(r);
    setErro(false);
    try {
      await responderPresenca(e.id, r);
      lista.recarregar();
    } catch {
      setErro(true);
    } finally {
      setEnviando(null);
    }
  }
  const nomes = (ms: typeof vao) => ms.map((m) => (m.usuario_id === eu ? "você" : nomeCurto(m.pessoa.nome) || "alguém")).join(", ");
  return (
    <div className="mt-4">
      <p className="text-[13px] font-semibold text-tinta">Você vai?</p>
      <div role="radiogroup" aria-label="Você vai ao encontro?" className="mt-2 grid grid-cols-3 gap-2">
        {respostas.map((r) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={minha === r.id}
            disabled={!!enviando}
            onClick={() => responder(r.id)}
            className={`min-h-11 rounded-pill border text-[14px] font-semibold disabled:opacity-60 ${minha === r.id ? "border-bordo bg-bordo text-creme" : "border-bordo/40 text-bordo"}`}
          >
            {enviando === r.id ? "…" : r.nome}
          </button>
        ))}
      </div>
      {vao.length || talvez.length ? (
        <div className="mt-3 space-y-1.5 text-[13px] text-cinza">
          {vao.length ? (
            <p className="flex items-center gap-2">
              <Avatares pessoas={vao.map((m) => m.pessoa)} max={5} tamanho={22} />
              <span>
                <b className="font-semibold text-tinta">{vao.length === 1 ? "1 vai" : `${vao.length} vão`}</b>: {nomes(vao)}
              </span>
            </p>
          ) : null}
          {talvez.length ? (
            <p>
              <b className="font-semibold text-tinta">Talvez</b>: {nomes(talvez)}
            </p>
          ) : null}
          {semResposta ? <p>{semResposta === 1 ? "1 pessoa ainda não respondeu" : `${semResposta} pessoas ainda não responderam`}</p> : null}
        </div>
      ) : (
        <p className="mt-2 text-[13px] text-cinza">Ninguém respondeu ainda.</p>
      )}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para responder. Tente de novo.</p> : null}
    </div>
  );
}

/** Dia, lugar, presença e agenda. Aparece dentro da leitura e, perto da data, abre o cartão. */
function DetalhesDoEncontro({ e, titulo = "Encontro marcado" }: { e: Encontro; titulo?: string }) {
  const { organizo, recarregar } = useClube();
  const [mudando, setMudando] = useState(false);
  const web = e.local && ehLink(e.local);
  if (mudando) return <MarcarEncontro editar={e} aoFechar={() => setMudando(false)} />;
  return (
    <>
      <p className={rotulo}>{titulo}</p>
      <h2 className="mt-1 font-revista text-[26px] leading-tight text-ameixa first-letter:uppercase">
        {dia(e.quando, { weekday: "short" })} · {hora(e.quando)}
      </h2>
      {e.local ? (
        web ? (
          <a href={e.local.startsWith("http") ? e.local : `https://${e.local}`} target="_blank" rel="noreferrer" className="mt-1 block text-[14px] font-semibold text-bordo underline">
            Entrar na chamada
          </a>
        ) : (
          <p className="mt-1 text-[14px] text-tinta">{e.local}</p>
        )
      ) : null}
      <Presencas e={e} />
      <div className="mt-2 flex flex-wrap gap-x-5">
        <a href={linkAgenda(e)} download="encontro-do-clube.ics" className={`${link} inline-flex items-center`}>
          Adicionar à minha agenda
        </a>
        {organizo ? (
          <>
            <button type="button" onClick={() => setMudando(true)} className={link}>
              Mudar dia ou lugar
            </button>
            <button
              type="button"
              onClick={async () => {
                await desmarcarEncontro(e.id).catch(() => {});
                recarregar();
              }}
              className={link}
            >
              Desmarcar
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}

export function FaseEncontro() {
  const { lendo, encontro, organizo } = useClube();
  if (!lendo || !encontro) return null;
  return (
    <Cartao>
      <DetalhesDoEncontro e={encontro} titulo={`Encontro marcado · ${lendo.livro.titulo}`} />
      <div className="mt-4">
        <MeuProgresso l={lendo} />
      </div>
      <Turma />
      {organizo ? (
        <div className="mt-4 border-t border-linha pt-2">
          <EncerrarLeitura />
        </div>
      ) : null}
    </Cartao>
  );
}

// ───────── 4 · fechar ─────────

/** Nota de 0,5 a 5 e uma frase. Grava como a ficha do livro no clube. */
/** o mesmo livro na estante pessoal: a ficha do clube começa com o que já está lá e grava lá também */
function useNaEstante(l: LivroDoClube) {
  const livros = usePerfil((st) => st.livros);
  const editarLivro = usePerfil((st) => st.editarLivro);
  const pessoal = livroPessoalDoClube(livros, l.livro);
  const gravar = (dados: Partial<LivroSalvo>) => {
    if (!pessoal) return;
    const agora = new Date().toISOString();
    editarLivro(
      { id: pessoal.id, titulo: pessoal.titulo, autor: pessoal.autor, capa: pessoal.capa },
      { ...dados, fichaEm: pessoal.fichaEm ?? agora, fichaEditadaEm: agora },
    );
  };
  return { pessoal, gravar };
}

export function MinhaNota({ l, fichas, aoSalvar, aberta }: { l: LivroDoClube; fichas: Ficha[]; aoSalvar: () => void; aberta?: boolean }) {
  const { eu, clube } = useClube();
  const { pessoal, gravar } = useNaEstante(l);
  const minha = fichas.find((f) => f.autor === eu);
  const perguntas = clube.perguntas ?? [];
  const { respostas, setRespostas, lista } = useRespostas(perguntas, minha);
  const [nota, setNota] = useState(minha?.nota ?? pessoal?.nota ?? 0);
  const [frase, setFrase] = useState(minha?.texto ?? "");
  // ficha já salva sem texto, mas com resenha na estante: a pessoa escolheu não mostrar
  const [mostrar, setMostrar] = useState(!(minha && !minha.texto && pessoal?.resenha));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  const [editando, setEditando] = useState(!minha || !!aberta);

  if (minha && !editando)
    return (
      <div className="rounded-xl bg-creme px-4 py-3">
        <p className="text-[13px] text-tinta">
          Sua nota: <b className="font-semibold text-bordo">{"★".repeat(Math.round(minha.nota ?? 0))}</b> {minha.nota?.toLocaleString("pt-BR")}
        </p>
        {minha.texto ? <p className="mt-1 text-[13px] text-cinza">“{minha.texto}”</p> : null}
        <button type="button" onClick={() => setEditando(true)} className={link}>
          Mudar
        </button>
      </div>
    );
  return (
    <div className="rounded-xl bg-creme p-4">
      <p className="text-[13px] font-semibold text-tinta">Sua nota</p>
      <div className="mt-1">
        <EstrelasInput valor={nota} onMudar={setNota} rotulo={`Nota para ${l.livro.titulo}`} />
      </div>
      <input
        value={frase}
        onChange={(e) => setFrase(e.target.value.slice(0, 240))}
        placeholder="Uma frase sobre o livro (opcional)"
        aria-label="Uma frase sobre o livro"
        className="mt-3 block w-full rounded-xl border border-linha bg-creme-quente px-3 py-2.5 text-[15px] placeholder:text-cinza/70"
      />
      {frase.trim() ? <MostrarAoClube ligado={mostrar} onMudar={setMostrar} /> : null}
      <PerguntasDoClube perguntas={perguntas} respostas={respostas} onMudar={setRespostas} />
      <button
        type="button"
        disabled={ocupado || !nota}
        onClick={async () => {
          setOcupado(true);
          setErro(false);
          try {
            await salvarFicha(l, { notas: minha?.notas ?? {}, nota, personagem: minha?.personagem ?? null, citacao: minha?.citacao ?? null, texto: mostrar ? frase.trim() || null : null, spoiler: minha?.spoiler ?? false, respostas: lista.length ? lista : null }, !!minha);
            gravar({ nota, ...(frase.trim() && !pessoal?.resenha ? { resenha: frase.trim() } : {}) });
            setEditando(false);
            aoSalvar();
          } catch {
            setErro(true);
          } finally {
            setOcupado(false);
          }
        }}
        className="mt-3 min-h-11 w-full rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50"
      >
        {ocupado ? "Salvando…" : "Salvar nota"}
      </button>
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

/** as perguntas próprias do clube, dentro da ficha (rápida ou completa) */
function useRespostas(perguntas: string[], minha?: Ficha) {
  const [respostas, setRespostas] = useState<string[]>(() => perguntas.map((p) => minha?.respostas?.find((r) => r.pergunta === p)?.resposta ?? ""));
  const lista: RespostaDaFicha[] = perguntas.map((p, i) => ({ pergunta: p, resposta: (respostas[i] ?? "").trim() })).filter((r) => r.resposta);
  return { respostas, setRespostas, lista };
}

function PerguntasDoClube({ perguntas, respostas, onMudar }: { perguntas: string[]; respostas: string[]; onMudar: (r: string[]) => void }) {
  if (!perguntas.length) return null;
  return (
    <div className="mt-4 space-y-3 border-t border-linha pt-4">
      <p className="text-[12px] font-semibold text-cinza">Perguntas do clube</p>
      {perguntas.map((p, i) => (
        <label key={p} className="block">
          <span className="font-revista text-[16px] leading-snug text-ameixa">{p}</span>
          <textarea
            rows={2}
            value={respostas[i] ?? ""}
            onChange={(e) => onMudar(perguntas.map((_, k) => (k === i ? e.target.value.slice(0, 600) : (respostas[k] ?? ""))))}
            placeholder="Sua resposta (opcional)"
            className="mt-1 block w-full resize-none rounded-xl border border-linha bg-creme-quente px-3 py-2.5 text-[15px] leading-relaxed placeholder:text-cinza/70"
          />
        </label>
      ))}
    </div>
  );
}

/** a resenha pode ficar só no perfil: o clube vê a nota e o resto da ficha */
function MostrarAoClube({ ligado, onMudar }: { ligado: boolean; onMudar: (v: boolean) => void }) {
  return (
    <label className="mt-3 flex cursor-pointer items-start gap-3 rounded-xl bg-creme px-3 py-2.5">
      <input type="checkbox" checked={ligado} onChange={(e) => onMudar(e.target.checked)} className="mt-0.5 size-4 accent-bordo" />
      <span className="text-[13px] leading-snug text-tinta">
        Mostrar minha resenha para o clube
        <span className="block text-[12px] text-cinza">{ligado ? "Quem é do clube lê o que você escreveu." : "Fica só no seu perfil. O clube vê a sua nota."}</span>
      </span>
    </label>
  );
}

/** A ficha completa do clube (a mesma Ficha de Leitura do app). Grava no clube e na estante. */
function FichaCompleta({ l, fichas, aoSalvar, aberta }: { l: LivroDoClube; fichas: Ficha[]; aoSalvar: () => void; aberta?: boolean }) {
  const { eu, clube } = useClube();
  const { pessoal, gravar } = useNaEstante(l);
  const minha = fichas.find((f) => f.autor === eu);
  const perguntas = clube.perguntas ?? [];
  const { respostas, setRespostas, lista } = useRespostas(perguntas, minha);
  const [valores, setValores] = useState<ValoresFicha>(() =>
    minha
      ? fichaEmBranco({ nota: minha.nota ?? 0, notas: minha.notas ?? {}, personagem: minha.personagem ?? "", citacao: minha.citacao ?? "", texto: minha.texto ?? "", spoiler: minha.spoiler })
      : fichaEmBranco({ nota: pessoal?.nota ?? 0, notas: pessoal?.notas ?? {}, personagem: pessoal?.personagem ?? "", citacao: pessoal?.citacao ?? "", texto: pessoal?.resenha ?? "", spoiler: !!pessoal?.resenhaSpoiler }),
  );
  const [editando, setEditando] = useState(!minha || !!aberta);
  const [mostrar, setMostrar] = useState(!(minha && !minha.texto && pessoal?.resenha));
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  if (minha && !editando)
    return (
      <div className="rounded-xl bg-creme px-4 py-3">
        <p className="text-[13px] text-tinta">
          Sua ficha está salva{minha.nota ? ` · ${minha.nota.toLocaleString("pt-BR")} ★` : ""}.
        </p>
        <button type="button" onClick={() => setEditando(true)} className={link}>
          Editar ficha
        </button>
      </div>
    );
  async function salvar() {
    const nota = notaDaFicha(valores);
    setOcupado(true);
    setErro(false);
    try {
      await salvarFicha(
        l,
        { notas: valores.notas, nota: nota || null, personagem: valores.personagem.trim() || null, citacao: valores.citacao.trim() || null, texto: mostrar ? valores.texto.trim() || null : null, spoiler: valores.spoiler, respostas: lista.length ? lista : null },
        !!minha,
      );
      gravar({
        ...(nota ? { nota } : {}),
        ...(Object.keys(valores.notas).length ? { notas: { personagens: 0, plot: 0, escrita: 0, final: 0, ...pessoal?.notas, ...valores.notas } } : {}),
        ...(valores.personagem.trim() ? { personagem: valores.personagem.trim() } : {}),
        ...(valores.citacao.trim() ? { citacao: valores.citacao.trim() } : {}),
        ...(valores.texto.trim() ? { resenha: valores.texto.trim(), resenhaSpoiler: valores.spoiler } : {}),
      });
      setEditando(false);
      aoSalvar();
    } catch {
      setErro(true);
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div>
      <FichaLeitura livro={l.livro} valores={valores} onMudar={setValores} comSpoiler />
      {valores.texto.trim() ? <MostrarAoClube ligado={mostrar} onMudar={setMostrar} /> : null}
      <PerguntasDoClube perguntas={perguntas} respostas={respostas} onMudar={setRespostas} />
      <button type="button" disabled={ocupado || !notaDaFicha(valores)} onClick={salvar} className="mt-3 min-h-11 w-full rounded-pill bg-bordo px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
        {ocupado ? "Salvando…" : "Salvar ficha"}
      </button>
      {pessoal ? <p className="mt-2 text-[12px] text-cinza">Fica salva no clube e na sua estante.</p> : null}
      {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu para salvar. Tente de novo.</p> : null}
    </div>
  );
}

/** a ficha tem mais do que a rápida sabe editar (critérios, personagem, trecho, spoiler ou texto longo) */
const passaDaRapida = (f?: Ficha) =>
  !!f && (Object.values(f.notas ?? {}).some(Boolean) || !!f.personagem || !!f.citacao || f.spoiler || (f.texto?.length ?? 0) > 240);

/** A ficha que o clube escolheu: rápida (nota e frase) ou completa. Quem já tem uma ficha rica sempre edita tudo. */
export function FichaDoClube(props: { l: LivroDoClube; fichas: Ficha[]; aoSalvar: () => void; aberta?: boolean }) {
  const { clube, eu } = useClube();
  return clube.ficha === "completa" || passaDaRapida(props.fichas.find((f) => f.autor === eu)) ? <FichaCompleta {...props} /> : <MinhaNota {...props} />;
}

function NotasDoClube({ fichas }: { fichas: Ficha[] }) {
  const { membros, eu } = useClube();
  const outras = fichas.filter((f) => f.autor !== eu && f.nota);
  if (!outras.length) return null;
  const media = outras.concat(fichas.filter((f) => f.autor === eu && f.nota)).reduce((s, f) => s + (f.nota ?? 0), 0) / fichas.filter((f) => f.nota).length;
  return (
    <div className="mt-4">
      <p className="text-[13px] text-tinta">
        Média do clube: <b className="font-semibold text-bordo">{media.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} ★</b>
      </p>
      <ul className="mt-2 space-y-2">
        {outras.map((f) => {
          const m = membros.find((x) => x.usuario_id === f.autor);
          return (
            <li key={f.id} className="flex items-start gap-2.5">
              <Avatar pessoa={m?.pessoa ?? null} tamanho={28} />
              <p className="text-[13px] text-tinta">
                <b className="font-semibold">{nomeCurto(m?.pessoa.nome) || "Alguém"}</b> <span className="text-bordo">{f.nota?.toLocaleString("pt-BR")} ★</span>
                {f.texto ? <span className="block text-cinza">{f.spoiler ? "Resenha com spoilers: abra as fichas para ler." : f.texto.length > 160 ? f.texto.slice(0, 160).trimEnd() + "…" : f.texto}</span> : null}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FaseFechar() {
  const { lendo, fichasDaVez, organizo, recarregar, encontro, progresso, membros, eu, modoEncontro } = useClube();
  const [abrindo, setAbrindo] = useState<"encontro" | "prazo" | null>(null);
  if (!lendo) return null;
  const terminaram = membros.filter((m) => progresso.some((p) => p.usuario_id === m.usuario_id && p.status === "terminei")).length;
  const todos = terminaram >= membros.length;
  // fechou só porque a data chegou: quem ainda está lendo continua marcando a página
  const aindaLeio = !encontro && !fichasDaVez.some((x) => x.autor === eu) && !progresso.some((p) => p.usuario_id === eu && p.status === "terminei");
  return (
    <Cartao>
      <LivroGrande l={lendo} sobre={encontro ? "O encontro passou · como foi?" : todos ? "Todo mundo terminou · como foi?" : lendo.prazo ? `O prazo era ${dia(lendo.prazo)}` : "Hora de fechar · como foi?"} />
      <div className="mt-4">
        {aindaLeio ? <MeuProgresso l={lendo} /> : <FichaDoClube l={lendo} fichas={fichasDaVez} aoSalvar={recarregar} />}
      </div>
      <NotasDoClube fichas={fichasDaVez} />
      {fichasDaVez.length ? (
        <Link href={`/clubes/${lendo.clube_id}/livro/${lendo.id}`} className={`${link} mt-2 inline-flex items-center`}>
          Ver as fichas completas
        </Link>
      ) : null}
      {abrindo === "prazo" ? <MudarPrazo l={lendo} aoFechar={() => setAbrindo(null)} /> : null}
      {abrindo === "encontro" ? <MarcarEncontro aoFechar={() => setAbrindo(null)} /> : null}
      <div className="mt-4 border-t border-linha pt-3">
        {organizo ? (
          <div className="flex flex-wrap gap-x-5">
            {!encontro && !todos && !abrindo ? (
              <button type="button" onClick={() => setAbrindo("prazo")} className={link}>
                Dar mais tempo
              </button>
            ) : null}
            {!encontro && modoEncontro !== "nunca" && !abrindo ? (
              <button type="button" onClick={() => setAbrindo("encontro")} className={link}>
                Marcar encontro
              </button>
            ) : null}
            <EncerrarLeitura texto="Encerrar e escolher a próxima" />
          </div>
        ) : (
          <p className="text-[13px] text-cinza">Quando quem organiza encerrar a leitura, o clube volta a escolher.</p>
        )}
      </div>
    </Cartao>
  );
}

/** Depois de encerrar: quem ainda não deu nota no último livro vê um lembrete leve. */
export function NotaPendente() {
  const { lidos, eu } = useClube();
  const ultimo = lidos[0];
  const recente = ultimo && Date.now() - Date.parse(ultimo.encerrado_em ?? ultimo.criado_em) < 30 * 86400000;
  const fichas = useConsulta(() => (recente ? fichasDe(ultimo.id) : Promise.resolve([] as Ficha[])), [ultimo?.id, recente]);
  const [fechado, setFechado] = useState(false);
  if (!recente || fechado || !fichas.dados || fichas.dados.some((f) => f.autor === eu)) return null;
  return (
    <Cartao className="bg-creme">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[14px] text-tinta">
          Como foi <b className="font-semibold">{ultimo.livro.titulo}</b>?
        </p>
        <button type="button" onClick={() => setFechado(true)} aria-label="Agora não" className="-mt-1 min-h-9 px-1 text-[13px] font-semibold text-cinza">
          Agora não
        </button>
      </div>
      <div className="mt-3">
        <FichaDoClube l={ultimo} fichas={fichas.dados} aoSalvar={() => fichas.recarregar()} />
      </div>
    </Cartao>
  );
}

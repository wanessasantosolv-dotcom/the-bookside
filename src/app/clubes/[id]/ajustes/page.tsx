"use client";

import Link from "next/link";
import { DestinoDaLeitura } from "@/components/leituras/DestinoDaLeitura";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { escolhaDoJeito, modoEncontroDe, useClube, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { SeletorDeTema } from "@/components/ui/SeletorDeTema";
import { IconeDoClube } from "@/components/clube/Topo";
import { GerirPessoas } from "@/components/clube/GerirPessoas";
import { ConvidarPeloApp } from "@/components/clube/ConvidarPeloApp";
import { emOrdem } from "@/components/clube/MembrosDoClube";
import { Estrela } from "@/components/numeros/jornada/Pecas";
import { PainelContextual } from "@/components/PainelContextual";
import { Avatar } from "@/components/social/Pessoas";
import lavado from "@/components/ui/Lavado.module.css";
import { Titulo } from "@/components/ui/Titulo";
import { apagarClube, editarClube, tirarMembro, conviteVencido } from "@/lib/clubes";
import { useModoEscuro } from "@/lib/modo-escuro";
import { escolherTemaDoClube, estiloDaIdentidade, lerIdentidade, type Identidade } from "@/lib/identidade";
import { CLASSE_VOLTAR, SetaVoltar } from "@/components/Voltar";

/*
 * Ajustes do clube: o clube no alto e uma lista curta, cada linha com o que vale agora.
 * Tocar na linha abre o painel dela, com o próprio salvar.
 */

const BASE: Identidade = { v: 1, tema: "the-original", modo: "tema" };

type Painel = "nome" | "tema" | "jeito" | "encontros" | "limite" | "convite" | "pessoas";

const JEITOS: [Jeito, string, string][] = [
  ["votacao", "votação", "todo mundo sugere e vota; quem organiza fecha."],
  ["sorteio", "sorteio", "todo mundo sugere e a roleta escolhe."],
  ["rodizio", "por vez", "cada pessoa escolhe na sua vez."],
];
const ENCONTROS: [ModoEncontro, string, string][] = [
  ["as_vezes", "às vezes", "dá para marcar quando quiserem."],
  ["sempre", "sempre", "o encontro faz parte de cada leitura."],
  ["nunca", "nunca", "a conversa acontece só por aqui."],
];

/** as opções de um ajuste: cartões, com a escolhida na cor */
function Opcoes<T extends string | number | null>({ rotulo, opcoes, valor, aoMudar, cor, lado = false }: { rotulo: string; opcoes: [T, string, string?][]; valor: T; aoMudar: (v: T) => void; cor: string; lado?: boolean }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className={`mt-3 grid gap-2 ${lado ? "grid-cols-4" : ""}`}>
      {opcoes.map(([v, nome, dica]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={valor === v} onClick={() => aoMudar(v)} className={`flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 ${lado ? "justify-center" : "text-left"} ${valor === v ? cor : "bg-papel text-ameixa"}`}>
          <span className="min-w-0"><span className="block text-[15px] font-semibold">{nome}</span>{dica ? <span className="mt-1 block text-[13px]">{dica}</span> : null}</span>
          {valor === v && !lado ? <Estrela className="ml-auto size-5 flex-none" /> : null}
        </button>
      ))}
    </div>
  );
}

const TRACO = {
  tema: "M12 3a9 9 0 1 0 0 18c1.500 0 2-1 1.500-2.200-.6-1.500.4-2.800 2-2.800H18a3 3 0 0 0 3-3c0-5.500-4-10-9-10z",
  jeito: "M5 4h10l4 4v12H5zM15 4v4h4M9 13h6M9 16h4",
  encontros: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  limite: "M12 5v14M5 12h14",
  convite: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1",
  pessoas: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zm-6 9a6 6 0 0 1 12 0m1-9a3 3 0 1 0-1-5.800M17 14a5 5 0 0 1 4 6",
};

/** uma linha dos ajustes: o nome, como está agora, e abre o painel dela */
function Linha({ id, nome, cor, aoAbrir, children }: { id: keyof typeof TRACO; nome: string; cor: string; aoAbrir: (p: Painel) => void; children: ReactNode }) {
  return (
    <li>
      <button type="button" aria-haspopup="dialog" onClick={() => aoAbrir(id)} className="flex min-h-16 w-full items-center gap-4 text-left">
        <span aria-hidden className={`${cor} grid size-10 flex-none place-items-center rounded-xl`}><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={TRACO[id]} /></svg></span>
        <span className="flex-none text-[15px] font-semibold">{nome}</span>
        <span className="ml-auto flex min-w-0 items-center gap-2 text-[13px] text-cinza">{children}<svg aria-hidden className="size-4 flex-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg></span>
      </button>
    </li>
  );
}

function Editar() {
  const { clube, livros, membros, eu, jeito: jeitoAtual, recarregar } = useClube();
  const escuro = useModoEscuro();
  const montar = () => ({
    nome: clube.nome,
    frase: clube.descricao ?? "",
    id: lerIdentidade(clube.identidade),
    foto: clube.foto ?? null,
    jeito: jeitoAtual,
    encontros: modoEncontroDe(clube),
    limite: clube.limite_sugestoes,
    limiteConfirmado: (clube.metas as { sugestoesConfiguradas?: boolean } | null)?.sugestoesConfiguradas === true,
    lugares: clube.max_membros,
  });
  const [inicial, setInicial] = useState(montar);
  const [v, setV] = useState(inicial);
  const [estado, setEstado] = useState<"parado" | "salvando" | "erro">("parado");
  const [ajustando, setAjustando] = useState<string | null>(null);
  const [painel, setPainel] = useState<Painel | null>(null);
  // atalhos de outras telas chegam já com o painel certo aberto
  useEffect(() => {
    if (window.location.hash === "#sugestoes-mensais") setPainel("limite");
  }, []);
  const escolherFoto = useRef<HTMLInputElement>(null);

  const mudou = JSON.stringify(v) !== JSON.stringify(inicial);
  const mudar = (x: Partial<typeof v>) => {
    setV((a) => ({ ...a, ...x }));
    setEstado("parado");
  };

  const id = v.id ?? BASE;
  const estilo: CSSProperties = estiloDaIdentidade(v.id, escuro);

  /** fechar sem salvar volta ao que estava */
  function fechar() {
    setPainel(null);
    setV(inicial);
    setEstado("parado");
  }

  async function salvar(extra: Partial<typeof v> = {}) {
    const novo = { ...v, ...extra };
    setV(novo);
    setEstado("salvando");
    try {
      await editarClube(clube.id, {
        nome: novo.nome.trim(),
        descricao: novo.frase.trim() || null,
        escolha: escolhaDoJeito(novo.jeito),
        limite_sugestoes: novo.limite,
        max_membros: novo.lugares,
        metas: { ...((clube.metas as Record<string, unknown> | null) ?? {}), encontros: novo.encontros, sugestoesConfiguradas: novo.limiteConfirmado },
        ...(novo.foto !== inicial.foto ? { foto: novo.foto } : {}),
        ...(JSON.stringify(novo.id) !== JSON.stringify(inicial.id) ? { identidade: novo.id } : {}),
      });
      setInicial(novo);
      setEstado("parado");
      setPainel(null);
      recarregar();
    } catch {
      setEstado("erro");
    }
  }

  const largar = () => {
    if (ajustando) URL.revokeObjectURL(ajustando);
    setAjustando(null);
  };
  const guardar = (
    <div className="mt-5">
      {estado === "erro" ? <p role="alert" className="mb-2 text-[13px] font-semibold text-erro">não deu para salvar. tente de novo.</p> : null}
      <button type="button" disabled={!mudou || !v.nome.trim() || estado === "salvando"} onClick={() => void salvar()} className="min-h-12 w-full rounded-full bg-bordo px-6 text-[15px] font-semibold text-creme disabled:opacity-50">{estado === "salvando" ? "salvando…" : "salvar"}</button>
    </div>
  );
  const limites: [number | null, string][] = [null, 10, 20, 50, ...(inicial.lugares && ![10, 20, 50].includes(inicial.lugares) ? [inicial.lugares] : [])].map((n) => [n, n === null ? "livre" : String(n)]);
  return (
    <div className="mt-4 lg:grid lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start lg:gap-12">
      {/* o clube como ele é; a foto se troca aqui mesmo */}
      <div style={estilo}>
        <div className="flex flex-col items-center rounded-3xl bg-[var(--club-claro)] p-6 text-center text-ameixa">
          <button type="button" aria-label={v.foto ? "Trocar a foto do clube" : "Pôr uma foto do clube"} onClick={() => escolherFoto.current?.click()} className="relative rounded-full">
            <IconeDoClube foto={v.foto} nome={v.nome || clube.nome} tamanho={88} />
            <span aria-hidden className="absolute -right-1 bottom-0 grid size-8 place-items-center rounded-full bg-bordo text-creme shadow-md">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
            </span>
          </button>
          <p className="nome-do-clube mt-3 max-w-full text-[20px] leading-tight font-semibold tracking-tight [overflow-wrap:anywhere]">{clube.nome}</p>
          {clube.descricao?.trim() ? <p className="mt-1 max-w-full font-accent text-[16px] italic [overflow-wrap:anywhere]">{clube.descricao.trim()}</p> : null}
          <button type="button" aria-haspopup="dialog" onClick={() => setPainel("nome")} className="mt-4 min-h-11 rounded-full bg-creme-quente/70 px-5 text-[13px] font-semibold">editar</button>
        </div>
        {estado === "erro" && !painel ? <p role="alert" className="mt-2 text-center text-[13px] text-erro">não deu para salvar a foto. tente de novo.</p> : null}
      </div>
      <input
        ref={escolherFoto}
        type="file"
        accept="image/*"
        tabIndex={-1}
        className="sr-only"
        aria-label="Foto do clube"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setAjustando(URL.createObjectURL(f));
          e.target.value = "";
        }}
      />
      {ajustando ? (
        <AjustarFoto
          src={ajustando}
          formato="fotoDoClube"
          onCancelar={largar}
          onPronto={(url) => {
            largar();
            void salvar({ foto: url });
          }}
        />
      ) : null}

      <div className="mt-4 lg:mt-0">
        <ul>
          <Linha id="tema" nome="tema" cor={lavado.rosa} aoAbrir={setPainel}><span aria-hidden style={estilo} className="flex overflow-hidden rounded-md border border-linha">{["bg-creme", "bg-[var(--club-claro)]", "bg-bordo"].map((c) => <i key={c} className={`h-5 w-4 ${c}`} />)}</span></Linha>
          <Linha id="jeito" nome="próximo livro" cor={lavado.amarelo} aoAbrir={setPainel}>{JEITOS.find(([j]) => j === inicial.jeito)?.[1] ?? "quem organiza"}</Linha>
          <Linha id="encontros" nome="encontros" cor={lavado.azul} aoAbrir={setPainel}>{ENCONTROS.find(([m]) => m === inicial.encontros)?.[1]}</Linha>
          <Linha id="limite" nome="ideias por mês" cor={lavado.verde} aoAbrir={setPainel}>{inicial.limite ?? "livre"}</Linha>
        </ul>
        <ul className="mt-4">
          <Linha id="convite" nome="convidar" cor={lavado.laranja} aoAbrir={setPainel}>{conviteVencido(clube) ? "gerar link" : "link e código"}</Linha>
          <Linha id="pessoas" nome="pessoas" cor={lavado.rosa} aoAbrir={setPainel}><span aria-hidden className="flex -space-x-2">{emOrdem(membros, eu).slice(0, 4).map((m) => <Avatar key={m.usuario_id} pessoa={m.pessoa} tamanho={28} />)}</span><span className="sr-only">{membros.length}</span></Linha>
        </ul>
        <Sair />
      </div>

      {painel === "nome" ? (
        <PainelContextual titulo="nome e frase" aoFechar={fechar}>
          <label className="block text-[13px] text-cinza">nome<input value={v.nome} maxLength={60} onChange={(e) => mudar({ nome: e.target.value })} className="mt-1 h-12 w-full rounded-2xl border border-campo bg-creme px-4 text-[16px] text-ameixa" /></label>
          <label className="mt-4 block text-[13px] text-cinza">frase<input value={v.frase} maxLength={90} onChange={(e) => mudar({ frase: e.target.value })} placeholder="uma frase para o clube" className="mt-1 h-12 w-full rounded-2xl border border-campo bg-creme px-4 text-[16px] text-ameixa" /></label>
          {v.foto ? (
            <div className="mt-3 flex gap-4 text-[13px] font-semibold">
              <button type="button" onClick={() => { const foto = v.foto!; fechar(); setAjustando(foto); }} className="min-h-11 text-bordo">ajustar a foto</button>
              <button type="button" onClick={() => mudar({ foto: null })} className="min-h-11 text-cinza">tirar a foto</button>
            </div>
          ) : null}
          {guardar}
        </PainelContextual>
      ) : null}
      {painel === "tema" ? (
        <PainelContextual titulo="tema do clube" aoFechar={fechar}>
          <div className="mt-3"><SeletorDeTema valor={id.temaPerfil ? id.tema : undefined} escuro={escuro} aoMudar={(tema) => mudar({ id: escolherTemaDoClube(id, tema) })} rotulo="Tema do clube" /></div>
          {!id.temaPerfil ? <p className="mt-2 text-[13px] text-cinza">a cor atual do clube é mantida até vocês escolherem um novo tema.</p> : null}
          {guardar}
        </PainelContextual>
      ) : null}
      {painel === "jeito" ? <PainelContextual titulo="próximo livro" aoFechar={fechar}><Opcoes rotulo="próximo livro" cor={lavado.amarelo} opcoes={JEITOS} valor={v.jeito} aoMudar={(jeito) => mudar({ jeito })} />{guardar}</PainelContextual> : null}
      {painel === "encontros" ? <PainelContextual titulo="encontros" aoFechar={fechar}><Opcoes rotulo="encontros" cor={lavado.azul} opcoes={ENCONTROS} valor={v.encontros} aoMudar={(encontros) => mudar({ encontros })} />{guardar}</PainelContextual> : null}
      {painel === "limite" ? (
        <PainelContextual titulo="ideias por mês" aoFechar={fechar}>
          <p className="text-[13px] text-cinza">quantos livros cada pessoa pode sugerir por mês.</p>
          <Opcoes<number | null> lado rotulo="sugestões por pessoa no mês" cor={lavado.verde} opcoes={[[null, "livre"], [1, "1"], [2, "2"], [3, "3"]]} valor={v.limite} aoMudar={(limite) => mudar({ limite, limiteConfirmado: true })} />
          {!v.limiteConfirmado && !livros.some((l) => !l.livro.historico && l.estado === "lido") ? <p className="mt-3 text-[13px] text-cinza">escolha uma opção e salve para concluir este primeiro passo, mesmo que prefira manter como está.</p> : null}
          {guardar}
        </PainelContextual>
      ) : null}
      {painel === "convite" ? <PainelContextual titulo="convidar" aoFechar={fechar}><ConvidarPeloApp /></PainelContextual> : null}
      {painel === "pessoas" ? (
        <PainelContextual titulo="pessoas" aoFechar={fechar}>
          <GerirPessoas />
          <p className="mt-4 text-[15px] font-semibold">limite de pessoas</p>
          <Opcoes<number | null> lado rotulo="limite de pessoas" cor={lavado.rosa} opcoes={limites} valor={v.lugares} aoMudar={(lugares) => mudar({ lugares })} />
          {mudou ? guardar : null}
        </PainelContextual>
      ) : null}
    </div>
  );
}

function Sair() {
  const { clube, eu, lendo } = useClube();
  const router = useRouter();
  const criei = clube.criado_por === eu;
  const [certeza, setCerteza] = useState(false);
  const [destino, setDestino] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function confirmar() {
    if (!eu) return;
    if (lendo) { setDestino(true); return; }
    setOcupado(true);
    setErro(false);
    try {
      if (criei) await apagarClube(clube.id);
      else await tirarMembro(clube.id, eu);
      router.replace("/juntos");
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }
  return (
    <section className="mt-4">
      {destino && lendo ? <DestinoDaLeitura livro={lendo.livro} acao={criei ? "Apagar clube" : "Sair do clube"} executar={async () => { if (!eu) throw new Error("sem conta"); if (criei) await apagarClube(clube.id); else await tirarMembro(clube.id, eu); }} aoFechar={() => setDestino(false)} aoConcluir={() => router.replace("/juntos")} /> : null}
      {!certeza ? (
        <button type="button" onClick={() => setCerteza(true)} className="min-h-11 text-[15px] font-semibold text-erro">
          {criei ? "apagar o clube" : "sair do clube"}
        </button>
      ) : (
        <div className="rounded-2xl bg-creme-quente p-4">
          <p className="text-[15px] text-tinta">
            {criei
              ? "O clube some para todo mundo, com livros, notas e conversa. Não dá para desfazer."
              : "Você sai do clube. Para voltar, vai precisar de um convite."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={ocupado} onClick={confirmar} className="min-h-11 rounded-pill bg-erro px-5 text-[15px] font-semibold text-creme disabled:opacity-50">
              {ocupado ? "Um momento…" : criei ? "Apagar de vez" : "Sair"}
            </button>
            <button type="button" onClick={() => setCerteza(false)} className="min-h-11 px-4 text-[15px] font-semibold text-cinza">
              Voltar
            </button>
          </div>
          {erro ? <p role="alert" className="mt-2 text-[13px] text-erro">Não deu certo. Tente de novo.</p> : null}
        </div>
      )}
    </section>
  );
}

export default function AjustesPage() {
  const { clube, organizo } = useClube();
  return (
    <div className="mx-auto w-full max-w-[720px] px-5 pt-4 lg:max-w-none lg:px-0 lg:pt-8">
      <header className="flex min-h-12 items-center gap-1"><Link href={`/clubes/${clube.id}`} aria-label="voltar" className={`${CLASSE_VOLTAR} text-ameixa`}>
        <SetaVoltar />
      </Link><Titulo nivel="tela">ajustes do clube</Titulo></header>
      {organizo ? <Editar /> : <p className="mt-4 text-[15px] text-cinza">Quem organiza o clube cuida do nome, do visual e de como escolhem os livros.</p>}
      {organizo ? null : <Sair />}
    </div>
  );
}

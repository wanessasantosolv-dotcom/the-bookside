"use client";

import { Carregamento } from "@/components/ui/EstadoVisual";
import { Titulo } from "@/components/ui/Titulo";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { useModoEscuro } from "@/components/Aparencia";
import { paletaDe } from "@/components/compartilhar/paletas";
import { ComConta } from "@/components/social/Estados";
import { meusClubes } from "@/lib/clubes";
import { criarDesafio, diaHoje, modelos, somarDias, type FiltroDesafio, type TipoDesafio } from "@/lib/desafios";
import { useConsulta } from "@/lib/social";

/** o que dá para contar; `nome` entra na frase "quero ler 4 …" */
const COISAS: { id: string; tipo: TipoDesafio; filtro?: FiltroDesafio; nome: string; padrao: number; conta: string }[] = [
  { id: "livros", tipo: "livros", nome: "livros", padrao: 4, conta: "conta cada livro terminado." },
  { id: "paginas", tipo: "paginas", nome: "páginas", padrao: 800, conta: "conta os livros terminados, o que você já leu dos que começar agora e as páginas lidas no foco." },
  { id: "dias", tipo: "dias", nome: "dias diferentes", padrao: 7, conta: "conta cada dia com leitura registrada, com ou sem o foco." },
  { id: "minutos", tipo: "minutos", nome: "minutos", padrao: 600, conta: "conta o tempo lido no foco." },
  { id: "pilha", tipo: "pilha", nome: "livros parados na estante", padrao: 3, conta: "conta cada livro terminado que já está na sua estante hoje." },
  { id: "autor-novo", tipo: "livros", filtro: "autor-novo", nome: "autores novos", padrao: 5, conta: "conta cada autor que você nunca leu." },
  { id: "classico", tipo: "livros", filtro: "classico", nome: "clássicos", padrao: 3, conta: "conta cada livro classificado como clássico." },
  { id: "bingo", tipo: "bingo", nome: "para fechar o bingo", padrao: 9, conta: "são 9 casas, que se marcam sozinhas com os livros que você terminar." },
];
const PRAZOS = [3, 7, 14, 30, 60, 90, 180];
const palavra = "border-b-[3px] border-current";

/** uma palavra da frase que abre as opções do próprio aparelho */
function Escolha({ rotulo, texto, valor, onMudar, children }: { rotulo: string; texto: string; valor: string; onMudar: (v: string) => void; children: ReactNode }) {
  return (
    <span className="relative inline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4">
      <span aria-hidden className={palavra}>{texto}</span>
      <select aria-label={rotulo} value={valor} onChange={(e) => onMudar(e.target.value)} className="absolute inset-0 size-full cursor-pointer text-[16px] opacity-0">{children}</select>
    </span>
  );
}

function Formulario() {
  const router = useRouter();
  const params = useSearchParams();
  const modelo = modelos.find((m) => m.id === params.get("modelo"));
  const pal = paletaDe("verde", useModoEscuro() ? "escuro" : "claro");
  const [coisaId, setCoisaId] = useState<string>(modelo ? (modelo.filtro ?? modelo.tipo) : "livros");
  const [meta, setMeta] = useState(String(modelo?.meta ?? 4));
  const [dias, setDias] = useState(modelo?.dias ?? 30);
  const [inicio, setInicio] = useState(diaHoje());
  const [fimEscolhido, setFimEscolhido] = useState<string | null>(null);
  const clubePedido = params.get("clube") ?? "";
  const [com, setCom] = useState(clubePedido ? `clube:${clubePedido}` : "so");
  const [juntos, setJuntos] = useState(false);
  const [nome, setNome] = useState(modelo?.titulo ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const clubes = useConsulta(() => meusClubes(), []);

  const coisa = COISAS.find((c) => c.id === coisaId) ?? COISAS[0];
  const bingo = coisa.tipo === "bingo";
  const metaN = bingo ? 9 : Math.round(Number(meta) || 0);
  const fim = fimEscolhido ?? somarDias(inicio, dias - 1);
  const duracao = Math.round((Date.parse(fim) - Date.parse(inicio)) / 864e5) + 1;
  const quando = fimEscolhido ? `até ${new Date(`${fim}T12:00`).toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}` : `em ${dias} dias`;
  const clube = com.startsWith("clube:") ? clubes.dados?.find((c) => c.id === com.slice(6)) : undefined;
  const podeSomar = com !== "so" && !bingo && coisa.tipo !== "dias";
  const titulo = nome.trim() || (bingo ? "bingo literário" : `${metaN.toLocaleString("pt-BR")} ${coisa.nome}`);
  const diasDemais = coisa.tipo === "dias" && metaN > duracao;
  const valido = metaN >= 1 && metaN <= 100000 && fim >= inicio && !diasDemais && (!com.startsWith("clube:") || !!clube);

  async function criar() {
    if (!valido || enviando) return;
    setEnviando(true);
    setErro(null);
    try {
      const id = await criarDesafio({
        titulo: titulo.slice(0, 80), tipo: coisa.tipo, meta: metaN, inicio, fim,
        // mudou o que conta: já não é mais aquele modelo
        modelo: modelo && (modelo.filtro ?? modelo.tipo) === coisaId ? modelo.id : undefined,
        comAmigos: com === "amigos", clubeId: clube?.id ?? null,
        config: { ...(coisa.filtro ? { filtro: coisa.filtro } : {}), ...(podeSomar && juntos ? { juntos: true } : {}) },
      });
      router.replace(`/desafios/${id}`);
    } catch {
      setErro("não deu para criar agora. tente de novo.");
      setEnviando(false);
    }
  }

  const campo = "mt-1 block h-11 w-full border-b border-current bg-transparent text-[16px] font-semibold outline-none";
  return (
    <div className="flex flex-1 flex-col px-5 pb-28 lg:rounded-2xl lg:p-10" style={{ background: pal.fundo, color: pal.texto }}>
      <header className="flex h-[60px] flex-none items-center justify-between">
        <Titulo nivel="tela">novo desafio</Titulo>
        <Link href={clubePedido ? `/clubes/${clubePedido}` : "/desafios"} aria-label="Fechar" className="-mr-2.5 grid size-11 place-items-center">
          <svg aria-hidden width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </Link>
      </header>
      <div className="pt-4 text-[40px] leading-[1.35] font-medium tracking-[-.04em] lg:text-[60px]">
        quero ler{" "}
        <span style={{ color: pal.acento }}>
          {bingo ? null : <><input aria-label="Quantidade" type="number" inputMode="numeric" min={1} value={meta} onChange={(e) => setMeta(e.target.value.slice(0, 6))} className={`${palavra} rounded-none bg-transparent p-0 text-center leading-none tracking-[-.04em] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none`} style={{ width: `${Math.max(1, meta.length) + 0.35}ch`, font: "inherit" }} />{" "}</>}
          <Escolha rotulo="O que conta" texto={coisa.nome} valor={coisa.id} onMudar={(v) => { const c = COISAS.find((x) => x.id === v)!; setCoisaId(v); setMeta(String(c.padrao)); setNome(""); }}>{COISAS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</Escolha>
        </span>{" "}
        <span style={{ color: pal.acento }}>
          <Escolha rotulo="Prazo" texto={quando} valor={fimEscolhido ? "data" : String(dias)} onMudar={(v) => { if (v === "data") setFimEscolhido(fim); else { setFimEscolhido(null); setDias(Number(v)); } }}>{[...new Set([...PRAZOS, dias])].sort((a, b) => a - b).map((n) => <option key={n} value={n}>em {n} dias</option>)}<option value="data">até uma data</option></Escolha>
        </span>,{" "}
        <span style={{ color: pal.acento }}>
          <Escolha rotulo="Com quem" texto={com === "so" ? "sozinho" : com === "amigos" ? "com amigos" : `com ${clube?.nome ?? "o clube"}`} valor={com} onMudar={setCom}>
            <option value="so">sozinho</option><option value="amigos">com amigos</option>
            {(clubes.dados ?? []).map((c) => <option key={c.id} value={`clube:${c.id}`}>com {c.nome}</option>)}
          </Escolha>
        </span>
      </div>
      <p aria-live="polite" className="mt-6 max-w-[52ch] text-[16px] leading-relaxed">
        {diasDemais ? `o prazo tem só ${duracao} dias.` : coisa.conta}{com === "amigos" ? " depois de criar, você recebe um código para convidar." : com.startsWith("clube:") ? " todo o clube vê e pode entrar." : ""}
      </p>
      {podeSomar ? <label className="mt-3 flex min-h-11 w-fit items-center gap-3 text-[16px] font-semibold"><input type="checkbox" checked={juntos} onChange={(e) => setJuntos(e.target.checked)} className="size-5 accent-bordo" />todos somam numa meta só</label> : null}
      <details className="mt-3 max-w-[460px]">
        <summary className="flex min-h-11 w-fit cursor-pointer items-center text-[15px] font-semibold" style={{ color: pal.acento }}>nome e datas</summary>
        <div className="grid grid-cols-2 gap-4 pb-4 text-[13px]">
          <label className="col-span-2">nome<input value={nome} maxLength={80} placeholder={titulo} onChange={(e) => setNome(e.target.value)} className={campo} /></label>
          <label>começa<input type="date" value={inicio} onChange={(e) => e.target.value && setInicio(e.target.value)} className={campo} /></label>
          <label>termina<input type="date" value={fim} min={inicio} onChange={(e) => e.target.value && setFimEscolhido(e.target.value)} className={campo} /></label>
        </div>
      </details>
      <div className="mt-auto pt-6 lg:mt-6">
        {erro ? <p role="alert" className="mb-3 text-[14px] font-semibold">{erro}</p> : null}
        <button type="button" onClick={criar} disabled={!valido || enviando} className="h-14 w-full rounded-full text-[17px] font-semibold disabled:opacity-45 lg:w-auto lg:px-14" style={{ background: pal.acento, color: pal.fundo }}>{enviando ? "criando" : "começar"}</button>
      </div>
    </div>
  );
}

export default function NovoDesafioPage() {
  return (
    <AppShell aba="clubes" menuCelular={false}>
      <div className="flex flex-1 flex-col font-sans lg:bg-jornal lg:px-12 lg:py-8">
        <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col lg:flex-none"><ComConta><Suspense fallback={<Carregamento painel texto="abrindo novo desafio…"/>}><Formulario /></Suspense></ComConta></div>
      </div>
    </AppShell>
  );
}

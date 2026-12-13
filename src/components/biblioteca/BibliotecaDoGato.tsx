"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { lembrarLivros } from "@/lib/catalogo";
import { chaveTitulo } from "@/lib/chave-titulo";
import { corDoLivro } from "@/lib/cores";
import { livroDaObra } from "@/lib/curadoria-visual";
import type { LivroCatalogo } from "@/lib/dados";
import type { LivroDescoberto } from "@/lib/descoberta-servidor";
import { focoDe, lerPedido, novoRoteiro, seguir, semContradicao, somar, tresLivros, type Escolha, type Genero, type Opcao, type Pergunta } from "@/lib/livreiro";
import type { Obra, Tag } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import styles from "./biblioteca.module.css";

type Pose = "ouvindo" | "buscando" | "lendo" | "salvo";
type Fase = "pergunta" | "achados";
type Achado = LivroCatalogo & { pista: string; fonte?: { titulo: string; url: string } };
/** o que o gato está atendendo agora */
type Pedido = { texto: string; escolhas: Escolha[]; foco?: Tag; autor?: string; citados?: string[]; escrito?: boolean };

/** lembra perguntas e livros das últimas visitas, para variar */
const CHAVE = "bookside-livreiro";
type Historico = { perguntas: string[]; livros: string[] };
function lerHistorico(): Historico {
  try {
    const h = JSON.parse(localStorage.getItem(CHAVE) ?? "") as Partial<Historico>;
    return { perguntas: Array.isArray(h.perguntas) ? h.perguntas : [], livros: Array.isArray(h.livros) ? h.livros : [] };
  } catch {
    return { perguntas: [], livros: [] };
  }
}
function lembrarVisita(novo: Partial<Historico>) {
  const h = lerHistorico();
  try {
    localStorage.setItem(CHAVE, JSON.stringify({ perguntas: [...h.perguntas, ...(novo.perguntas ?? [])].slice(-10), livros: [...h.livros, ...(novo.livros ?? [])].slice(-45) }));
  } catch { /* sem armazenamento, só não lembra */ }
}

const AJUSTES: { rotulo: string; texto: string; escolha: Escolha }[] = [
  { rotulo: "Mais leve", texto: "mais leve, sem temas pesados", escolha: { rotulo: "Mais leve", pesos: { conforto: 4, riso: 3, pesado: -6, triste: -4, medo: -3 } } },
  { rotulo: "Mais curto", texto: "curto, até 200 páginas", escolha: { rotulo: "Mais curto", pesos: { curto: 6, longo: -6 } } },
  { rotulo: "Menos óbvio", texto: "menos conhecido, fora das listas de mais vendidos", escolha: { rotulo: "Menos óbvio", pesos: { estranho: 4 } } },
];

/** Cada gênero tem uma pequena ilustração e uma cor constantes, também nas perguntas seguintes. */
const GENERO_ARTE: Record<Genero, { arte: string; tom: string }> = {
  amor: { arte: "coracao", tom: "rosa" },
  suspense: { arte: "chave", tom: "azul" },
  fantasia: { arte: "livro", tom: "rosa" },
  futuro: { arte: "planeta", tom: "azul" },
  medo: { arte: "vela", tom: "rose" },
  drama: { arte: "carta", tom: "rose" },
  leve: { arte: "folha", tom: "manteiga" },
  real: { arte: "caderno", tom: "oliva" },
};
const ARTE_NEUTRA = { arte: "estrela", tom: "manteiga" };
function arteOpcao(o: Opcao): { arte: string; tom: string } {
  if (o.genero) return GENERO_ARTE[o.genero];
  const p = o.pesos;
  if ((p.medo ?? 0) >= 4) return GENERO_ARTE.medo;
  if ((p.futuro ?? 0) >= 4) return GENERO_ARTE.futuro;
  if ((p.magia ?? 0) >= 3 || (p.aventura ?? 0) >= 3) return GENERO_ARTE.fantasia;
  if ((p.misterio ?? 0) >= 2 || (p.segredos ?? 0) >= 3) return GENERO_ARTE.suspense;
  if ((p.amor ?? 0) >= 3) return GENERO_ARTE.amor;
  if ((p.conforto ?? 0) >= 2 || (p.riso ?? 0) >= 3) return GENERO_ARTE.leve;
  if ((p.triste ?? 0) >= 2 || (p.familia ?? 0) >= 3) return GENERO_ARTE.drama;
  if ((p.real ?? 0) >= 2 || (p.pensar ?? 0) >= 2) return GENERO_ARTE.real;
  return ARTE_NEUTRA;
}
const REACOES_GATO = ["Pois não.", "Atrás da orelha. Isso.", "Prrr. Não conte a ninguém.", "Chega. Eu tenho uma reputação."];
const POR_PAGINA = 6;

export function BibliotecaDoGato() {
  const meus = usePerfil((s) => s.livros);
  const editar = usePerfil((s) => s.editarLivro);
  const [pose, setPose] = useState<Pose>("ouvindo");
  const [fase, setFase] = useState<Fase>("pergunta");
  const [roteiro, setRoteiro] = useState<Pergunta[]>([]);
  const [passo, setPasso] = useState(0);
  const [escolhas, setEscolhas] = useState<Escolha[]>([]);
  const [fala, setFala] = useState("");
  const [estourada, setEstourada] = useState<number | null>(null);
  const [achados, setAchados] = useState<Achado[]>([]);
  const [atual, setAtual] = useState<string | null>(null);
  const [pedido, setPedido] = useState<Pedido | null>(null);
  const [chegando, setChegando] = useState(false);
  const [entrada, setEntrada] = useState("");
  const [detalhe, setDetalhe] = useState(false);
  const tituloDetalhe = useRef<HTMLHeadingElement>(null);
  const capaAberta = useRef<HTMLButtonElement | null>(null);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busca = useRef<AbortController | null>(null);
  const mostrados = useRef<Set<string>>(new Set());
  const naTela = useRef(false);
  const selecionarNovos = useRef(false);
  const respostas = useRef<string[]>([]);
  const toques = useRef<Record<string, number>>({});

  /** dá tempo para a pose de busca aparecer sem atrasar as recomendações */
  const foiBuscar = useRef(0);
  const volta = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voltar = useCallback(() => {
    if (volta.current) clearTimeout(volta.current);
    volta.current = setTimeout(() => setPose((p) => p === "salvo" ? p : "lendo"), Math.max(0, 950 - (Date.now() - foiBuscar.current)));
  }, []);

  const pergunta = useMemo(() => (roteiro[passo] ? semContradicao(roteiro[passo], somar(escolhas)) : undefined), [roteiro, passo, escolhas]);
  const depois = useCallback((ms: number, fazer: () => void) => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = setTimeout(fazer, ms);
  }, []);

  useEffect(() => {
    mostrados.current = new Set(lerHistorico().livros);
    setRoteiro(novoRoteiro());
    return () => {
      if (relogio.current) clearTimeout(relogio.current);
      if (volta.current) clearTimeout(volta.current);
      busca.current?.abort();
    };
  }, []);

  const naEstante = useMemo(() => new Set(meus.map((l) => chaveTitulo(l.titulo))), [meus]);
  const tenho = (l: { titulo: string }) => naEstante.has(chaveTitulo(l.titulo));

  const preparar = (obras: Obra[]): Achado[] => obras.map((o) => ({ ...livroDaObra(o), pista: o.pista }));

  /** põe livros no fim da fileira, sem repetir */
  function acrescentar(novos: Achado[]) {
    const ineditos = novos.filter((l) => {
      const k = chaveTitulo(l.titulo);
      if (!k || naEstante.has(k) || mostrados.current.has(k)) return false;
      mostrados.current.add(k);
      return true;
    });
    if (!ineditos.length) return 0;
    lembrarLivros(ineditos);
    lembrarVisita({ livros: ineditos.map((l) => chaveTitulo(l.titulo)) });
    setAchados((xs) => [...xs, ...ineditos]);
    if (selecionarNovos.current) {
      selecionarNovos.current = false;
      setAtual(ineditos[0].id);
    } else setAtual((a) => a ?? ineditos[0].id);
    return ineditos.length;
  }
  function doAcervo(p: Pedido, aproximado = false) {
    const fora = new Set([...naEstante, ...mostrados.current, ...(p.citados ?? [])]);
    return acrescentar(preparar(tresLivros(somar(p.escolhas), fora, p.autor, aproximado ? undefined : p.foco, aproximado ? undefined : p.escolhas.find((e) => e.titulos)?.titulos)));
  }

  async function chamar(corpo: Record<string, unknown>, sinal: AbortSignal) {
    const sessao = await supabase?.auth.getSession().catch(() => null);
    const token = sessao?.data.session?.access_token;
    if (!token) return null;
    const r = await fetch("/api/biblioteca", { method: "POST", signal: sinal, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(corpo) });
    return r.ok ? r : null;
  }

  /**
   * Busca além do acervo. Cada livro entra na fileira assim que é confirmado.
   * Se nada for confirmado num pedido escrito, procura na internet sem pedir nada à pessoa.
   */
  async function buscar(p: Pedido, ctrl: AbortController, continuando = false, jaVieram = 0) {
    const excluir = [...(p.citados ?? []), ...[...mostrados.current].slice(-35), ...meus.slice(-40).map((l) => l.titulo)];
    let candidatos: number | null = null;
    let entraram = jaVieram;
    const receber = (linha: string) => {
      const d = JSON.parse(linha) as { fala?: string; candidatos?: number; livro?: LivroDescoberto & { pista?: string } };
      if (typeof d.candidatos === "number") {
        candidatos = d.candidatos;
        if (p.escrito && d.fala) setFala(d.fala);
      }
      if (d.livro) {
        entraram += acrescentar([{ ...d.livro, cor: corDoLivro(d.livro.id), pista: d.livro.pista ?? "" }]);
        if (entraram) voltar();
      }
    };
    try {
      const r = await chamar({ modo: "rapido", pedido: p.texto, excluir }, AbortSignal.any([ctrl.signal, AbortSignal.timeout(22000)]));
      const leitor = r?.body?.pipeThrough(new TextDecoderStream()).getReader();
      let resto = "";
      while (leitor) {
        const { done, value } = await leitor.read();
        if (ctrl.signal.aborted) return;
        const linhas = (resto + (value ?? "")).split("\n");
        resto = linhas.pop() ?? "";
        linhas.filter(Boolean).forEach(receber);
        if (done) break;
      }
    } catch { /* segue com o que chegou */ }
    if (ctrl.signal.aborted) return;
    if (!entraram && !p.escrito && !naTela.current) {
      if (relogio.current) clearTimeout(relogio.current);
      if (doAcervo(p) || doAcervo(p, true)) naTela.current = true;
      else {
        setFala("Fiquei sem indicação para isso. Tente pedir do seu jeito.");
        setFase("pergunta");
      }
    }
    if (entraram) naTela.current = true;
    if (!entraram && (p.escrito || continuando)) {
      // em "ver mais", lista vazia quer dizer que as indicações acabaram, não que o pedido foge do assunto
      if (candidatos === 0 && !continuando) {
        setFala("Isso eu não sei achar numa estante.");
        if (!naTela.current) setFase("pergunta");
      }
      else if (p.foco && doAcervo(p)) {
        naTela.current = true;
        setFala("Comecei pelo que eu tinha à mão.");
      }
      else {
        setFala(continuando ? "Acabou o que eu tinha aqui. Vou procurar na internet; leva até um minuto." : "Esse é difícil. Vou procurar na internet; leva até um minuto.");
        const r = await chamar({ modo: "fora", pedido: p.texto.slice(0, 200), excluir }, AbortSignal.any([ctrl.signal, AbortSignal.timeout(62000)])).catch(() => null);
        const d = (await r?.json().catch(() => null)) as { livros?: (LivroDescoberto & { pista?: string; fonte?: Achado["fonte"] })[] } | null;
        if (ctrl.signal.aborted) return;
        const n = acrescentar((d?.livros ?? []).map((l) => ({ ...l, cor: corDoLivro(l.id), pista: l.pista ?? "" })));
        setFala(n ? "Achei. Com a fonte de quem recomendou." : continuando ? "Por agora é só isso. Peça de outro jeito que eu volto à estante." : "Não achei nada confirmado. Tente dizer de outro jeito.");
        if (n) naTela.current = true;
        else if (!naTela.current) setFase("pergunta");
      }
    }
    selecionarNovos.current = false;
    setChegando(false);
    voltar();
  }

  /** atende um pedido do começo: o acervo responde na hora e a busca completa a fileira */
  function atender(p: Pedido, texto: string) {
    busca.current?.abort();
    if (relogio.current) clearTimeout(relogio.current);
    const ctrl = new AbortController();
    busca.current = ctrl;
    setEstourada(null);
    setPedido(p);
    selecionarNovos.current = false;
    setAchados([]);
    setAtual(null);
    setFala(texto);
    setFase("achados");
    if (volta.current) clearTimeout(volta.current);
    foiBuscar.current = Date.now();
    setPose("buscando");
    setChegando(true);
    setDetalhe(false);
    naTela.current = false;
    // pedido escrito pode ser qualquer coisa: espera a busca, em vez de chutar com o acervo
    if (!p.escrito) depois(450, () => { if (doAcervo(p)) { naTela.current = true; voltar(); } });
    void buscar(p, ctrl);
  }
  function mais() {
    if (!pedido || chegando) return;
    const ctrl = new AbortController();
    busca.current = ctrl;
    selecionarNovos.current = true;
    setChegando(true);
    setDetalhe(false);
    if (volta.current) clearTimeout(volta.current);
    foiBuscar.current = Date.now();
    setPose("buscando");
    void buscar(pedido, ctrl, true, pedido.escrito ? 0 : doAcervo(pedido));
  }
  function ajustar(a: (typeof AJUSTES)[number]) {
    if (!pedido) return;
    atender({ ...pedido, texto: `${pedido.texto}. Agora: ${a.texto}`.slice(-700), escolhas: [...pedido.escolhas, a.escolha] }, `${a.rotulo}. Certo.`);
  }

  function responder(o: Opcao, i: number) {
    if (estourada !== null || !pergunta) return;
    const base = [...escolhas, { rotulo: o.texto, pesos: o.pesos, define: pergunta.define, titulos: o.titulos }];
    respostas.current = [...respostas.current, `${pergunta.texto} ${o.texto}`];
    if (passo) lembrarVisita({ perguntas: [pergunta.id] });
    setEstourada(i);
    setPose("ouvindo");
    depois(230, () => {
      setEstourada(null);
      setEscolhas(base);
      setFala(o.reacao);
      setRoteiro(seguir(roteiro, passo, o, lerHistorico().perguntas));
      if (passo + 1 < roteiro.length) setPasso(passo + 1);
      else concluir(base);
    });
  }
  function concluir(base: Escolha[]) {
    atender({ texto: respostas.current.join(" / "), escolhas: base, foco: focoDe(base) }, "Eu começaria por estes.");
  }
  function recomecar() {
    busca.current?.abort();
    if (relogio.current) clearTimeout(relogio.current);
    if (volta.current) clearTimeout(volta.current);
    setDetalhe(false);
    setEntrada("");
    naTela.current = false;
    capaAberta.current = null;
    respostas.current = [];
    setRoteiro(novoRoteiro());
    setPasso(0);
    setEscolhas([]);
    setPedido(null);
    selecionarNovos.current = false;
    setChegando(false);
    setFala("");
    setEstourada(null);
    setAchados([]);
    setAtual(null);
    setFase("pergunta");
    setPose("ouvindo");
  }

  /** pedido escrito: novo, ou complemento do que já está na tela */
  function escrever() {
    const frase = entrada.trim().slice(0, 300);
    if (!frase) return;
    const local = lerPedido(frase);
    const complemento = fase === "achados" && pedido && /^(mais|menos|sem|mas|com|e|nada de|outro|outros)\s/i.test(frase);
    const escolha = local ? [{ rotulo: frase, pesos: local.pesos }] : [];
    setEntrada("");
    // pedido novo e explícito pode trazer de volta o que já apareceu
    if (!complemento) mostrados.current = new Set();
    atender(
      complemento
        ? { ...pedido, texto: `${pedido.texto}. Agora: ${frase}`.slice(-700), escolhas: [...pedido.escolhas, ...escolha], escrito: true }
        : { texto: frase, escolhas: escolha, foco: focoDe(escolha), autor: local?.autor, citados: local?.mencionados, escrito: true },
      "Um momento. Deixa eu olhar.",
    );
  }

  function carinho() {
    if (estourada !== null || chegando) return;
    const n = toques.current.gato ?? 0;
    toques.current.gato = n + 1;
    setFala(REACOES_GATO[n % REACOES_GATO.length]);
  }
  function surpreender() {
    mostrados.current = new Set(lerHistorico().livros);
    atender({ texto: "Me surpreenda com livros excelentes de gêneros variados", escolhas: [] }, "Vou escolher um pouco de tudo.");
  }
  function guardar(l: Achado) {
    if (tenho(l)) return;
    editar(l, { status: "quero", paginas: l.paginas, sinopse: l.sinopse });
    if (volta.current) clearTimeout(volta.current);
    setPose("salvo");
    setFala("Guardado em Quero ler. Vou cobrar.");
  }

  const livro = achados.find((l) => l.id === atual) ?? null;
  const indiceAtual = Math.max(0, achados.findIndex((l) => l.id === atual));
  const paginaEstante = Math.floor(indiceAtual / POR_PAGINA);
  const inicioEstante = paginaEstante * POR_PAGINA;
  const livrosDaVez = achados.slice(inicioEstante, inicioEstante + POR_PAGINA);
  const paginas = Math.ceil(achados.length / POR_PAGINA);
  const mascote: Pose = fase === "pergunta" ? "ouvindo" : pose === "salvo" ? "salvo" : chegando && pose === "buscando" ? "buscando" : "lendo";

  function abrirLivro(id: string, gatilho?: HTMLButtonElement) {
    if (gatilho) capaAberta.current = gatilho;
    setAtual(id);
    setDetalhe(true);
    if (!chegando) setPose("lendo");
  }
  function fecharLivro() {
    setDetalhe(false);
    requestAnimationFrame(() => capaAberta.current?.isConnected && capaAberta.current.focus());
  }
  function mudarPagina(pagina: number) {
    const l = achados[pagina * POR_PAGINA];
    if (l) {
      setAtual(l.id);
      setDetalhe(false);
    }
  }
  useEffect(() => {
    if (detalhe) tituloDetalhe.current?.focus();
  }, [detalhe, atual]);

  const painelPergunta = pergunta ? (
    <>
      <div className={styles.opcoes} data-muitas={pergunta.opcoes.length > 4 ? "sim" : "nao"} key={passo}>
        {pergunta.opcoes.map((o, i) => {
          const visual = arteOpcao(o);
          return (
            <button key={o.texto} type="button" data-tom={visual.tom} data-estourada={estourada === i ? "sim" : "nao"}
              disabled={estourada !== null} className={styles.opcao} onClick={() => responder(o, i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/biblioteca/editorial/${visual.arte}.webp`} alt="" className={styles.iconeOpcao} />
              <span>{o.texto}</span>
              <span aria-hidden className={styles.setaOpcao}>›</span>
            </button>
          );
        })}
      </div>
      <div className={styles.passos}>
        <span className={styles.trilha} aria-label={`Pergunta ${passo + 1} de ${roteiro.length}`}>
          {roteiro.map((p, i) => <i key={p.id} data-feito={i <= passo ? "sim" : "nao"} />)}
        </span>
        {escolhas.length ? <button type="button" disabled={estourada !== null} onClick={() => concluir(escolhas)}>indicar já</button> : <button type="button" disabled={estourada !== null} onClick={surpreender}>surpreenda-me</button>}
      </div>
    </>
  ) : <div className={styles.preparando} role="status">Arrumando os livros…</div>;

  const titulo = fase === "pergunta" ? pergunta?.texto ?? "O que você quer ler?" :
    achados.length ? `separei ${achados.length} ${achados.length === 1 ? "livro" : "livros"} para você.` :
      chegando ? "deixa eu olhar na estante…" : "vamos tentar outra busca?";

  return (
    <div className={styles.mundo} data-fase={fase} data-detalhe={detalhe && livro ? "sim" : "nao"}>
      <header className={styles.topo}>
        <Link href="/descobrir" aria-label="Voltar a Descobrir" className={styles.botaoIcone}>
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m15 5-7 7 7 7" /></svg>
        </Link>
        <h1>o livreiro</h1>
        <button type="button" onClick={recomecar} className={styles.botaoIcone} aria-label="Recomeçar a conversa" title="Recomeçar a conversa">
          <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4v6h6M5.5 9a8 8 0 1 1-.3 6" /></svg>
        </button>
      </header>

      <div className={styles.gavetas}>
        <section className={styles.intro} aria-label="O livreiro">
          <div className={styles.fala} role="status" aria-live="polite">
            {fase === "pergunta" && fala ? <p className={styles.reacao}>{fala}</p> : null}
            <h2>{titulo}</h2>
            {fase === "achados" && fala ? <p className={styles.reacao}>{fala}</p> : null}
          </div>
          <button type="button" className={styles.mascote} onClick={carinho} disabled={chegando || estourada !== null} aria-label="Fazer carinho no livreiro">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={mascote} src={`/biblioteca/editorial/${mascote}.webp`} alt="" fetchPriority="high" width={520} height={420} />
          </button>
        </section>

        {fase === "pergunta" ? (
          <section aria-label="Responda ao livreiro" className={styles.controles}>{painelPergunta}</section>
        ) : (
          <>
            <section className={styles.estante} aria-label="Indicações do livreiro" hidden={detalhe && !!livro} aria-busy={chegando}>
              {achados.length ? (
                <div className={styles.cabecaEstante}>
                  <p>toque numa capa para conhecer</p>
                  {paginas > 1 ? <div className={styles.paginasEstante} aria-label="Páginas da estante">
                    <button type="button" disabled={paginaEstante === 0} onClick={() => mudarPagina(paginaEstante - 1)} aria-label="Prateleiras anteriores">‹</button>
                    <span>{paginaEstante + 1}/{paginas}</span>
                    <button type="button" disabled={paginaEstante + 1 >= paginas} onClick={() => mudarPagina(paginaEstante + 1)} aria-label="Próximas prateleiras">›</button>
                  </div> : null}
                </div>
              ) : null}
              <div className={styles.prateleiras}>
                {[0, 1].map((linha) => {
                  const livros = livrosDaVez.slice(linha * 3, linha * 3 + 3);
                  if (!livros.length && !chegando) return null;
                  return (
                    <div className={styles.prateleira} key={linha} data-linha={linha}>
                      <div className={styles.capas}>
                        {livros.map((l) => (
                          <button key={l.id} type="button" className={styles.capa} onClick={(e) => abrirLivro(l.id, e.currentTarget)} aria-label={`Conhecer ${l.titulo}, de ${l.autor}`} title={l.titulo}>
                            <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full" carregarLogo />
                            {tenho(l) ? <span aria-label="Na sua estante" className={styles.salvo}>✓</span> : null}
                          </button>
                        ))}
                        {chegando ? Array.from({ length: 3 - livros.length }, (_, i) => <span key={`vaga-${i}`} aria-hidden className={styles.chegando} />) : null}
                      </div>
                      <div aria-hidden className={styles.madeira} />
                    </div>
                  );
                })}
              </div>
              {!achados.length && !chegando ? <p className={styles.vazio}>Não encontrei nenhum livro confirmado. Tente pedir de outro jeito.</p> : null}
            </section>

            {detalhe && livro ? (
              <section className={styles.detalhe} aria-label="Detalhes da indicação" onKeyDown={(e) => { if (e.key === "Escape") fecharLivro(); }}>
                <button type="button" className={styles.voltarEstante} onClick={fecharLivro}>‹ voltar às indicações</button>
                <article className={styles.ficha} key={livro.id}>
                  <div className={styles.fichaCabeca}>
                    <CapaLivro titulo={livro.titulo} capa={livro.capa} cor={livro.cor} className={styles.fichaCapa} carregarLogo />
                    <div className={styles.fichaTexto}>
                      <h2 ref={tituloDetalhe} tabIndex={-1}>{livro.titulo}</h2>
                      <p className={styles.autor}>{livro.autor}{livro.paginas ? ` · ${livro.paginas} páginas` : ""}</p>
                      <div className={styles.paginasEstante} aria-label="Navegar entre as indicações">
                        <button type="button" disabled={indiceAtual === 0} onClick={() => abrirLivro(achados[indiceAtual - 1].id)} aria-label="Livro anterior">‹</button>
                        <span>{indiceAtual + 1} de {achados.length}</span>
                        <button type="button" disabled={indiceAtual + 1 >= achados.length} onClick={() => abrirLivro(achados[indiceAtual + 1].id)} aria-label="Próximo livro">›</button>
                      </div>
                    </div>
                  </div>
                  {livro.pista ? <div className={styles.motivo}><h3>por que escolhi este</h3><p>{livro.pista}</p></div> : null}
                  {livro.fonte ? <a href={livro.fonte.url} target="_blank" rel="noopener noreferrer" className={styles.puxado}>Fonte: {livro.fonte.titulo} ↗</a> : null}
                  <div className={styles.acoes}>
                    <button type="button" disabled={tenho(livro)} onClick={() => guardar(livro)}>{tenho(livro) ? "✓ na sua estante" : "quero ler"}</button>
                    <Link href={`/livro/${encodeURIComponent(livro.id)}`}>ver livro</Link>
                  </div>
                </article>
              </section>
            ) : null}

            <section className={styles.controles} aria-label="Refinar as indicações">
              {achados.length ? <button type="button" className={styles.maisIndicacoes} onClick={mais} disabled={chegando}>{chegando ? "procurando mais livros…" : "mais indicações"}<span aria-hidden> →</span></button> : null}
              {achados.length ? <div className={styles.ajustes} role="group" aria-label="Refinar a busca">
                {AJUSTES.map((a, i) => <button type="button" data-tom={["azul", "manteiga", "rosa"][i]} key={a.rotulo} onClick={() => ajustar(a)} disabled={chegando}>{a.rotulo.toLowerCase()}</button>)}
              </div> : null}
              {pedido ? <details className={styles.resumo}><summary>sua busca</summary><p>{pedido.texto}</p></details> : null}
            </section>
          </>
        )}
        <form className={styles.escrever} onSubmit={(e) => { e.preventDefault(); escrever(); }}>
          <input value={entrada} onChange={(e) => setEntrada(e.target.value)} maxLength={300} placeholder="me conta o que procura…" aria-label="Seu pedido ao livreiro" />
          <button type="submit" disabled={!entrada.trim()} aria-label="Enviar">
            <svg aria-hidden viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 12h15m-6-6 6 6-6 6" /></svg>
          </button>
        </form>
      </div>
    </div>
  );
}

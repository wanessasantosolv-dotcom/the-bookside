"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { useHidratado } from "@/components/PerfilHidratacao";
import { lembrarLivros } from "@/lib/catalogo";
import { chaveTitulo } from "@/lib/chave-titulo";
import { corDoLivro } from "@/lib/cores";
import { livroDaObra } from "@/lib/curadoria-visual";
import type { LivroCatalogo } from "@/lib/dados";
import type { LivroDescoberto } from "@/lib/descoberta-servidor";
import { focoDe, lerPedido, livrosDoPedidoSimples, novoRoteiro, ordenar, seguir, semContradicao, somar, tresLivros, type Escolha, type Opcao, type Pergunta } from "@/lib/livreiro";
import type { Obra, Tag } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import { Olhos } from "./Olhos";
import styles from "./biblioteca.module.css";
import { tituloLimpo } from "@/lib/titulo-limpo";

type Pose = "ouvindo" | "buscando" | "lendo";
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

/** centro e base de cada vaga da estante, em % da arte */
const VAGAS = {
  desktop: [33.7, 50.3, 66.7].flatMap((y) => [40.1, 47.5, 55, 62.4, 69.9, 77.4].map((x) => [x, y])),
  // coordenadas na arte original 2:3, com dois livros grandes por prateleira
  celular: [[54.2, 53.93], [79, 53.93], [56.2, 68.87], [79, 68.87]],
};
/** lombadas entre as capas: [largura, altura, cor], em % do nicho */
const CORES_LOMBADA = ["#8e4f78", "#7d7a35", "#c9793f", "#f0d9b0", "#a3324a", "#5b5a2c", "#d9a253", "#6b3a5c"];
const LOMBADAS = [
  [[17, 92], [13, 80], [20, 98], [15, 86], [18, 74]],
  [[14, 84], [20, 96], [16, 78], [13, 90], [20, 88]],
  [[19, 76], [15, 94], [14, 86], [20, 100], [15, 82]],
];
// Também funciona nas versões do Safari sem AbortSignal.any/timeout.
function comPrazo(pai: AbortSignal, ms: number) {
  const ctrl = new AbortController();
  const abortar = () => ctrl.abort();
  const timer = setTimeout(abortar, ms);
  const limpar = () => { clearTimeout(timer); pai.removeEventListener("abort", abortar); };
  ctrl.signal.addEventListener("abort", limpar, { once: true });
  pai.addEventListener("abort", abortar, { once: true });
  if (pai.aborted) abortar();
  return { sinal: ctrl.signal, limpar };
}

const ESPERA = [
  "Deixa eu olhar nas prateleiras.",
  "Hmm… tenho uma ideia.",
  "Tenho um palpite literário.",
  "Dei uma volta por outra estante.",
  "Só mais um instante. O café ainda está quente.",
  "A estante é grande. Minhas patas, nem tanto.",
];
const ESPERA_EXTRA = [
  "Estou confirmando os títulos.",
  "Conferindo se tem edição em português.",
  "Vou procurar em outras estantes.",
  "Mais um instante. Estou de olho em boas histórias.",
];
const REACOES_GATO = ["Pois não.", "Isso foi um carinho ou um acidente?", "Atrás da orelha. Isso.", "Prrr. Não conte a ninguém.", "Chega. Eu tenho uma reputação."];
const REACOES_XICARA = ["Está quente. Eu derrubaria, mas hoje estou de bom humor.", "Não empurre da mesa. Esse é o meu trabalho.", "É leite com uma gota de café. Não espalhe."];
const REACOES_ESTATUA = ["Minha avó. Também era livreira.", "Ela só se mexe quando você não está olhando."];
const VIAGENS: { tag: Tag; lugar: string; fala: string }[] = [
  { tag: "asia", lugar: "literatura japonesa, coreana ou chinesa", fala: "Parou na Ásia. Estes vieram de lá." },
  { tag: "latina", lugar: "literatura latino-americana", fala: "Parou na América Latina. Cuidado com os fantasmas." },
  { tag: "brasil", lugar: "literatura brasileira", fala: "Deu a volta e parou no Brasil." },
  { tag: "africa", lugar: "literatura africana", fala: "Parou na África. Bela escolha, globo." },
];

export function BibliotecaDoGato() {
  const hidratado = useHidratado();
  const meus = usePerfil((s) => s.livros);
  const editar = usePerfil((s) => s.editarLivro);
  const [desktop, setDesktop] = useState(false);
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
  const [indiceEspera, setIndiceEspera] = useState(0);
  const [verificando, setVerificando] = useState(false);
  const [entrada, setEntrada] = useState("");
  const [escuro, setEscuro] = useState(false);
  const [fechada, setFechada] = useState(false);
  const [opcoesAbertas, setOpcoesAbertas] = useState(false);
  const [refinando, setRefinando] = useState(false);
  const mundoRef = useRef<HTMLDivElement>(null);
  const conteudoRef = useRef<HTMLDivElement>(null);
  const [chuva, setChuva] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busca = useRef<AbortController | null>(null);
  const mostrados = useRef<Set<string>>(new Set());
  const naTela = useRef(false);
  const selecionarNovos = useRef(false);
  const respostas = useRef<string[]>([]);
  const toques = useRef<Record<string, number>>({});

  /** os livros aparecem na hora; o gato só volta para a poltrona depois de mexer um pouco na estante */
  const foiBuscar = useRef(0);
  const volta = useRef<ReturnType<typeof setTimeout> | null>(null);
  const voltar = useCallback(() => {
    if (volta.current) clearTimeout(volta.current);
    volta.current = setTimeout(() => setPose("ouvindo"), Math.max(0, 1700 - (Date.now() - foiBuscar.current)));
  }, []);

  const pergunta = useMemo(() => (roteiro[passo] ? semContradicao(roteiro[passo], somar(escolhas)) : undefined), [roteiro, passo, escolhas]);
  /** a luz apagada e a chuva também contam na escolha */
  const clima = useMemo<Escolha[]>(() => [
    ...(escuro ? [{ rotulo: "luz apagada", pesos: { medo: 4, pesado: 1 } }] : []),
    ...(chuva ? [{ rotulo: "chuva na janela", pesos: { triste: 2, lento: 2 } }] : []),
  ], [escuro, chuva]);

  const depois = useCallback((ms: number, fazer: () => void) => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = setTimeout(fazer, ms);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const mudar = () => setDesktop(media.matches);
    mudar();
    media.addEventListener("change", mudar);
    mostrados.current = new Set(lerHistorico().livros);
    setRoteiro(novoRoteiro());
    return () => {
      media.removeEventListener("change", mudar);
      if (relogio.current) clearTimeout(relogio.current);
      if (volta.current) clearTimeout(volta.current);
      busca.current?.abort();
    };
  }, []);

  // Só roda enquanto há uma busca real, sem acrescentar atrasos à resposta.
  useEffect(() => {
    if (!chegando) return;
    setIndiceEspera(0);
    const t = window.setInterval(() => setIndiceEspera(i => i + 1), 2800);
    return () => window.clearInterval(t);
  }, [chegando, pedido]);

  // No Safari o teclado reduz a viewport visual, mas não necessariamente a viewport de layout.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const atualizar = () => {
      const el = mundoRef.current;
      if (!el) return;
      el.style.setProperty("--altura-visivel", `${viewport.height}px`);
      el.style.setProperty("--topo-visivel", `${viewport.offsetTop}px`);
      el.dataset.teclado = window.innerHeight - viewport.height > 120 ? "sim" : "nao";
    };
    atualizar();
    viewport.addEventListener("resize", atualizar);
    viewport.addEventListener("scroll", atualizar);
    return () => { viewport.removeEventListener("resize", atualizar); viewport.removeEventListener("scroll", atualizar); };
  }, []);

  // Ao trocar de pergunta ou livro, a ficha começa visível; o campo fica fora da rolagem.
  useEffect(() => { conteudoRef.current?.scrollTo({ top: 0 }); }, [fase, passo, atual]);

  // sem ninguém mexer, ele volta a ler
  useEffect(() => {
    if (pose !== "ouvindo") return;
    const t = setTimeout(() => setPose("lendo"), 25000);
    return () => clearTimeout(t);
  }, [pose, fala, passo, fase, atual]);

  const naEstante = useMemo(() => new Set(meus.map((l) => chaveTitulo(l.titulo))), [meus]);
  const tenho = (l: { titulo: string }) => naEstante.has(chaveTitulo(l.titulo));

  // a estante do fundo é arrumada uma vez por visita e fica quieta
  const [estante, setEstante] = useState<LivroCatalogo[]>([]);
  useEffect(() => {
    if (hidratado) setEstante((atual) => (atual.length ? atual : ordenar({}, naEstante).map(livroDaObra).filter((l) => l.capa).slice(0, 9)));
  }, [hidratado, naEstante]);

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

  function doAcervoEscrito(p: Pedido) {
    const fora = new Set([...naEstante, ...mostrados.current, ...(p.citados ?? [])]);
    return acrescentar(preparar(livrosDoPedidoSimples(p.texto, fora)).filter(l => !!l.capa));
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
    setVerificando(false);
    const receber = (linha: string) => {
      const d = JSON.parse(linha) as { fala?: string; candidatos?: number; livro?: LivroDescoberto & { pista?: string } };
      if (typeof d.candidatos === "number") {
        if (d.candidatos > 0) setVerificando(true);
        candidatos = d.candidatos;
        if (p.escrito && d.fala && d.candidatos > 0) setFala(d.fala);
      }
      if (d.livro) {
        entraram += acrescentar([{ ...d.livro, cor: corDoLivro(d.livro.id), pista: d.livro.pista ?? "" }]);
        if (entraram) voltar();
      }
    };
    const prazoRapido = comPrazo(ctrl.signal, 19000);
    try {
      const r = await chamar({ modo: "rapido", pedido: p.texto, excluir }, prazoRapido.sinal);
      const leitor = r?.body?.pipeThrough(new TextDecoderStream()).getReader();
      let resto = "";
      while (leitor) {
        const { done, value } = await leitor.read();
        if (ctrl.signal.aborted) return;
        const linhas = (resto + (value ?? "")).split("\n");
        resto = linhas.pop() ?? "";
        linhas.filter(Boolean).forEach(linha => { try { receber(linha); } catch { /* uma linha inválida não interrompe as demais */ } });
        if (done) { if (resto.trim()) try { receber(resto); } catch { /* linha incompleta */ } break; }
        if (entraram >= 6) { void leitor.cancel().catch(() => {}); break; }
      }
    } catch { /* segue com o que chegou */ } finally { prazoRapido.limpar(); }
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
      else if (!p.escrito && p.foco && doAcervo(p)) {
        naTela.current = true;
        setFala("Comecei pelo que eu tinha à mão.");
      }
      else {
        setVerificando(true);
        setFala("Vou olhar além da minha estante.");
        const prazoFora = comPrazo(ctrl.signal, 32000);
        const d = await (async () => {
          try {
            const r = await chamar({ modo: "fora", pedido: p.texto.slice(0, 200), excluir }, prazoFora.sinal);
            return (await r?.json()) as { livros?: (LivroDescoberto & { pista?: string; fonte?: Achado["fonte"] })[] } | null;
          } catch { return null; } finally { prazoFora.limpar(); }
        })();
        if (ctrl.signal.aborted) return;
        const n = acrescentar((d?.livros ?? []).map((l) => ({ ...l, cor: corDoLivro(l.id), pista: l.pista ?? "" })));
        setFala(n ? "Achei. Com a fonte de quem recomendou." : continuando ? "Por agora é só isso. Peça de outro jeito que eu volto à estante." : "Não achei nada confirmado. Tente dizer de outro jeito.");
        if (n) naTela.current = true;
        else if (!naTela.current) setFase("pergunta");
      }
    }
    selecionarNovos.current = false;
    setChegando(false);
    setVerificando(false);
    voltar();
  }

  /** atende um pedido do começo: o acervo responde na hora e a busca completa a fileira */
  function atender(p: Pedido, texto: string) {
    busca.current?.abort();
    if (relogio.current) clearTimeout(relogio.current);
    const ctrl = new AbortController();
    busca.current = ctrl;
    setEstourada(null);
    setRefinando(false);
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
    setIndiceEspera(0);
    setVerificando(false);
    setFechada(false);
    naTela.current = false;
    // A curadoria já confirmada aparece imediatamente, sem o temporizador da animação.
    // Pedidos escritos específicos continuam com as verificações da busca.
    const locais = p.escrito ? doAcervoEscrito(p) : doAcervo(p);
    if (locais) { naTela.current = true; setFala("Eu começaria por estes."); voltar(); }
    // Três boas indicações já respondem ao pedido; a pessoa pode pedir mais quando quiser.
    if (locais >= 3) { setChegando(false); return; }
    void buscar(p, ctrl, false, locais);
  }
  function mais() {
    if (!pedido || chegando) return;
    const ctrl = new AbortController();
    busca.current = ctrl;
    selecionarNovos.current = true;
    setChegando(true);
    setIndiceEspera(0);
    setVerificando(false);
    foiBuscar.current = Date.now();
    if (volta.current) clearTimeout(volta.current);
    setPose("buscando");
    const locais = pedido.escrito ? doAcervoEscrito(pedido) : doAcervo(pedido);
    if (locais) voltar();
    if (locais >= 3) {
      selecionarNovos.current = false;
      setChegando(false);
      setFala("Mais uma pilha para você.");
      return;
    }
    void buscar(pedido, ctrl, true, locais);
  }
  function ajustar(a: (typeof AJUSTES)[number]) {
    if (!pedido || chegando) return;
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
      setOpcoesAbertas(false);
      setEscolhas(base);
      setFala(o.reacao);
      setRoteiro(seguir(roteiro, passo, o, lerHistorico().perguntas));
      if (passo + 1 < roteiro.length) setPasso(passo + 1);
      else concluir(base);
    });
  }
  function concluir(base: Escolha[]) {
    atender({ texto: [...respostas.current, ...clima.map((c) => c.rotulo === "luz apagada" ? "Puxar para o terror" : "Puxar para o melancólico")].join(" / "), escolhas: [...base, ...clima], foco: focoDe(base) }, "Eu começaria por estes.");
  }
  function recomecar() {
    busca.current?.abort();
    if (relogio.current) clearTimeout(relogio.current);
    if (volta.current) clearTimeout(volta.current);
    setFechada(false);
    setOpcoesAbertas(false);
    setRefinando(false);
    respostas.current = [];
    setRoteiro(novoRoteiro());
    setPasso(0);
    setEscolhas([]);
    setPedido(null);
    selecionarNovos.current = false;
    setChegando(false);
    setVerificando(false);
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
    const complemento = /^(mais|menos|sem|mas|com|e|nada de|outro|outros)\s/i.test(frase) && pedido;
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

  function mexer(objeto: "gato" | "luz" | "janela" | "xicara" | "globo" | "estrela" | "estatua") {
    if (estourada !== null) return;
    const n = toques.current[objeto] ?? 0;
    toques.current[objeto] = n + 1;
    if (!chegando) setPose("ouvindo");
    if (objeto === "gato" && fechada) {
      setFechada(false);
      return;
    }
    if (objeto === "gato") setFala(REACOES_GATO[n % REACOES_GATO.length]);
    if (objeto === "xicara") setFala(REACOES_XICARA[n % REACOES_XICARA.length]);
    if (objeto === "estatua") setFala(REACOES_ESTATUA[n % REACOES_ESTATUA.length]);
    if (objeto === "luz") {
      setEscuro(!escuro);
      setFala(escuro ? "Melhor. Eu enxergava, mas você estava piscando muito." : "No escuro eu puxo os de terror. Regra da casa.");
    }
    if (objeto === "janela") {
      setChuva(!chuva);
      setFala(chuva ? "Parou. Podemos voltar aos alegres." : "Chuva. Agora eu puxo os melancólicos.");
    }
    if (objeto === "globo") {
      const v = VIAGENS[n % VIAGENS.length];
      atender({ texto: `Ficção de ${v.lugar}, variada`, escolhas: [{ rotulo: "o que o globo sorteou", pesos: { [v.tag]: 9 } }], foco: v.tag }, v.fala);
    }
    if (objeto === "estrela") atender({ texto: "Me surpreenda com livros excelentes de gêneros bem diferentes entre si", escolhas: [] }, "A estrela escolheu. Eu não me responsabilizo.");
  }

  /** capa da estante: abre aquele livro e traz outros na mesma linha */
  function pegar(l: LivroCatalogo) {
    if (estourada !== null) return;
    const obra = ordenar({}).find((o) => livroDaObra(o).id === l.id);
    if (!obra) return;
    const k = chaveTitulo(obra.titulo);
    const base = [{ rotulo: `Parecido com ${tituloLimpo(obra.titulo)}`, pesos: lerPedido(`parecido com ${tituloLimpo(obra.titulo)}`)?.pesos ?? {} }];
    atender({ texto: `Parecido com ${tituloLimpo(obra.titulo)}, de ${obra.autor}`, escolhas: base, foco: focoDe(base), citados: [k] }, "Olho bom. E, na mesma linha, tenho estes.");
    mostrados.current.delete(k);
    if (acrescentar(preparar([obra]))) setAtual(livroDaObra(obra).id);
  }
  function guardar(l: Achado) {
    if (!tenho(l)) editar(l, { status: "quero", paginas: l.paginas, sinopse: l.sinopse });
    setFala("Guardado em Quero ler. Vou cobrar.");
  }

  const livro = achados.find((l) => l.id === atual) ?? null;
  const tamanho = desktop ? "desktop" : "celular";
  const vagas = VAGAS[tamanho];
  const porPagina = vagas.length;
  const indiceAtual = Math.max(0, achados.findIndex((l) => l.id === atual));
  const paginaEstante = Math.floor(indiceAtual / porPagina);
  const inicioEstante = paginaEstante * porPagina;
  const livrosDaVez = achados.slice(inicioEstante, inicioEstante + porPagina);
  const escolherLivro = (id: string) => { setAtual(id); setFechada(false); };
  // a conversa em balões: a sua última resposta à direita, e o gato (com o rostinho dele) à esquerda
  const ultima = fase === "pergunta" ? escolhas.at(-1)?.rotulo : undefined;
  const mensagens = verificando ? ESPERA_EXTRA : ESPERA;
  const falaVisivel = chegando ? mensagens[indiceEspera % mensagens.length] : fala;
  const falaDoLivreiro = roteiro.length ? (
    <div key={`${fase}-${passo}-${falaVisivel}`} className={styles.conversa}>
      {ultima ? <p className={styles.minhaFala}>{ultima.toLowerCase()}</p> : null}
      <div className={styles.falaDoGato}>
        <span aria-hidden className={styles.rostinho} />
        <div className={styles.fala}>
          {fase === "pergunta" ? (
            <>
              {fala ? <p className={styles.reacao}>{fala}</p> : null}
              <p className={styles.pergunta}>{pergunta?.texto}</p>
            </>
          ) : (
            <p className={falaVisivel.length > 60 ? styles.reacao : styles.pergunta}>{falaVisivel}</p>
          )}
        </div>
      </div>
    </div>
  ) : null;
  const prefixo = desktop ? "/biblioteca/sala-granulada-" : "/biblioteca/sala-rosa-";
  const ponto = (id: "gato" | "luz" | "janela" | "xicara" | "globo" | "estrela" | "estatua", nome: string) => (
    <button type="button" data-objeto={id} className={styles.objeto} aria-label={nome} title={nome} onClick={() => mexer(id)} />
  );

  return (
    <div ref={mundoRef} className={styles.mundo} data-topo-proprio data-sem-mais data-fase={fase} data-aberto={livro && !fechada ? "sim" : "nao"} data-fechada={fechada ? "sim" : "nao"}>
      <h1 className="sr-only">O livreiro</h1>
      <div className={styles.cenario}>
        <div className={styles.palco} data-escuro={escuro ? "sim" : "nao"} data-procurando={pose === "buscando" ? "sim" : "nao"}>
          {(["ouvindo", "buscando", "lendo"] as const).map((p) => (
            <picture key={p}>
              <source media="(min-width: 1024px)" srcSet={`/biblioteca/sala-granulada-${p === "lendo" ? "lendo-v2" : p}.webp`} />
              <img src={`/biblioteca/sala-rosa-${p === "buscando" ? "buscando" : "pensando"}.webp`} alt="" className={styles.arte} data-pose={p} data-ativa={pose === p ? "sim" : "nao"} fetchPriority={p === "ouvindo" ? "high" : "low"} />
            </picture>
          ))}
          {chuva ? <span aria-hidden className={styles.chuva} /> : null}
          {vagas.map(([x, y], i) => {
            const coluna = i % (desktop ? 6 : 2);
            const linha = Math.floor(i / (desktop ? 6 : 2));
            const lugar = { left: `${x}%`, top: `${y}%`, "--i": coluna + linha } as CSSProperties;
            // Nas recomendações, cada espaço da estante é uma capa real e selecionável.
            if (fase === "achados") {
              const l = livrosDaVez[i];
              return l ? (
                <button key={l.id} type="button" className={styles.capa} style={lugar}
                  aria-pressed={atual === l.id} onClick={() => escolherLivro(l.id)}
                  aria-label={`${tituloLimpo(l.titulo)}, de ${l.autor}`} title={tituloLimpo(l.titulo)}>
                  <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={l.cor} className="w-full" carregarLogo />
                </button>
              ) : (
                // nicho sem livro (ainda chegando ou sem mais indicações): lombadas, para a estante nunca ficar vazia
                <span key={i} aria-hidden className={styles.lombadas} style={lugar}>
                  {LOMBADAS[i % 3].map(([w, h], n) => <i key={n} style={{ width: `${w}%`, height: `${h}%`, background: CORES_LOMBADA[(i * 3 + n * 5) % 8], "--n": n } as CSSProperties} />)}
                </span>
              );
            }
            // Antes de escolher, capas e lombadas se alternam, como xadrez.
            if ((coluna + linha) % 2)
              return (
                <span key={i} aria-hidden className={styles.lombadas} style={lugar}>
                  {LOMBADAS[i % 3].map(([w, h], n) => <i key={n} style={{ width: `${w}%`, height: `${h}%`, background: CORES_LOMBADA[(i * 3 + n * 5) % 8], "--n": n } as CSSProperties} />)}
                </span>
              );
            const l = estante[Math.floor(i / 2) % 9];
            return l ? (
              <button key={i} type="button" className={styles.capa} style={lugar} onClick={() => pegar(l)} aria-label={`Ver ${tituloLimpo(l.titulo)}`} title={tituloLimpo(l.titulo)}>
                <CapaLivro titulo={tituloLimpo(l.titulo)} capa={l.capa} cor={l.cor} className="w-full" />
              </button>
            ) : null;
          })}
          <span aria-hidden className={styles.penumbra} />
          {pose === "ouvindo" ? <Olhos desktop={desktop} /> : null}
          {ponto("janela", chuva ? "Parar a chuva" : "Fazer chover")}
          {ponto("luz", escuro ? "Acender a luz" : "Apagar a luz")}
          {ponto("globo", "Girar o globo")}
          {ponto("estatua", "Estátua")}
          {ponto("xicara", "Xícara")}
          {ponto("estrela", "Deixar a estrela escolher")}
          {ponto("gato", "Fazer carinho no livreiro")}
        </div>
      </div>

      <div className={styles.topo}>
        <Link href="/descobrir" aria-label="Voltar a Descobrir">‹</Link>
        <button type="button" onClick={recomecar} aria-label="Recomeçar a conversa" title="Recomeçar a conversa">↻</button>
      </div>

      {fechada ? <button type="button" className={styles.reabrir} onClick={() => setFechada(false)}>Voltar à conversa</button> : null}
      <section className={styles.mesa} aria-label="Sua vez" hidden={fechada} data-expandida={opcoesAbertas ? "sim" : "nao"}>
        <button type="button" className={styles.fechar} onClick={() => setFechada(true)} aria-label="Fechar a conversa" title="Fechar a conversa"><span aria-hidden>×</span></button>
        <div ref={conteudoRef} className={styles.conteudoMesa}>
        <div className={styles.cabecaConversa}>
          <div className={styles.falaMesa} role="status">{falaDoLivreiro}</div>
          {fase === "pergunta" && pergunta && pergunta.opcoes.length > 2 ? (
            <button type="button" className={styles.expandirOpcoes} aria-expanded={opcoesAbertas}
              aria-controls="livreiro-opcoes" onClick={() => setOpcoesAbertas(v => !v)}>
              {opcoesAbertas ? "menos opções" : "mais opções"}
            </button>
          ) : null}
        </div>
        {fase === "pergunta" && pergunta ? (
          <>
            <div key={passo} id="livreiro-opcoes" className={styles.opcoes} data-muitas={pergunta.opcoes.length > 4 ? "sim" : "nao"}>
              {pergunta.opcoes.map((o, i) => (
                <button key={o.texto} type="button" data-estourada={estourada === i ? "sim" : estourada === null ? "nao" : "outra"} className={styles.opcao} style={{ "--i": i } as CSSProperties} disabled={estourada !== null} onClick={() => responder(o, i)}>
                  <span>{o.texto}</span>
                </button>
              ))}
            </div>
            <div className={styles.passos}>
              <span aria-label={`Pergunta ${passo + 1} de ${roteiro.length}`}>{roteiro.map((p, i) => <i key={p.id} data-feito={i <= passo ? "sim" : "nao"} />)}</span>
              {escolhas.length ? <button type="button" onClick={() => concluir(escolhas)}>Indicar já</button> : null}
            </div>
          </>
        ) : null}

        {fase === "achados" ? (
          <>
            <div className={styles.cabecaEstante}>
              <div>
                <p className={styles.rotuloEstante}>a estante do livreiro</p>
                <p className={styles.contagemEstante} role="status">{achados.length ? `${achados.length} ${achados.length === 1 ? "indicação" : "indicações"}${chegando ? " · buscando mais" : ""}` : chegando ? "escolhendo suas próximas histórias…" : "Nenhuma indicação ainda"}</p>
              </div>
              {achados.length > porPagina ? (
                <div className={styles.paginasEstante} aria-label="Páginas da estante">
                  <button type="button" disabled={inicioEstante === 0} onClick={() => escolherLivro(achados[inicioEstante - porPagina].id)} aria-label="Prateleiras anteriores">‹</button>
                  <span>{paginaEstante + 1}/{Math.ceil(achados.length / porPagina)}</span>
                  <button type="button" disabled={inicioEstante + porPagina >= achados.length} onClick={() => escolherLivro(achados[inicioEstante + porPagina].id)} aria-label="Próximas prateleiras">›</button>
                </div>
              ) : null}
            </div>
            {livro ? (
              <article key={livro.id} className={styles.ficha}>
                <div className={styles.fichaCabeca}>
                  <CapaLivro titulo={tituloLimpo(livro.titulo)} capa={livro.capa} cor={livro.cor} className={styles.fichaCapa} carregarLogo />
                  <div className="min-w-0">
                    <h2>{tituloLimpo(livro.titulo)}</h2>
                    <p className={styles.autor}>{livro.autor}{livro.paginas ? <span> · {livro.paginas} páginas</span> : null}</p>
                    <div className={styles.navegarLivro}>
                      <button type="button" disabled={indiceAtual === 0} onClick={() => escolherLivro(achados[indiceAtual - 1].id)} aria-label="Livro anterior">‹</button>
                      <span>{indiceAtual + 1} de {achados.length}</span>
                      <button type="button" disabled={indiceAtual + 1 >= achados.length} onClick={() => escolherLivro(achados[indiceAtual + 1].id)} aria-label="Próximo livro">›</button>
                    </div>
                  </div>
                </div>
                {livro.pista ? <p>{livro.pista}</p> : null}
                {livro.fonte ? <a href={livro.fonte.url} target="_blank" rel="noopener noreferrer" className={styles.puxado}>Fonte: {livro.fonte.titulo} ↗</a> : null}
                <div className={styles.acoes}>
                  <button type="button" disabled={tenho(livro)} onClick={() => guardar(livro)}>{tenho(livro) ? "Na sua estante" : "Quero ler"}</button>
                  <Link href={`/livro/${encodeURIComponent(livro.id)}`}>Ver livro</Link>
                </div>
              </article>
            ) : null}
            {achados.length ? (
              <div className={styles.refinar}>
                <div className={styles.ferramentas}>
                  <button type="button" className={styles.maisIndicacoes} onClick={mais} disabled={chegando}>{chegando ? "Buscando…" : "+ Mais indicações"}</button>
                  <button type="button" className={styles.refinarBotao} aria-expanded={refinando} aria-controls="livreiro-refinar" onClick={() => setRefinando(v => !v)}>Refinar <span aria-hidden>{refinando ? "⌃" : "⌄"}</span></button>
                </div>
                {refinando && <div id="livreiro-refinar" className={styles.ajustes} role="group" aria-label="Ajustar as indicações">
                  {AJUSTES.map((a) => <button key={a.rotulo} type="button" disabled={chegando} onClick={() => ajustar(a)}>{a.rotulo}</button>)}
                </div>}
              </div>
            ) : null}
          </>
        ) : null}

        </div>
        <form className={styles.escrever} onSubmit={(e) => { e.preventDefault(); escrever(); }}>
          <input value={entrada} onChange={(e) => setEntrada(e.target.value)} maxLength={300} placeholder={fase === "achados" ? "Peça outra coisa" : "Ou peça do seu jeito"} aria-label="Seu pedido ao livreiro" />
          <button type="submit" disabled={!entrada.trim()} aria-label="Enviar"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m4 4 16 8-16 8 3-8-3-8Zm3 8h13" /></svg></button>
        </form>
      </section>
      {/* a outra pose já fica em cache para a troca ser imediata */}
      <link rel="prefetch" as="image" href={`${prefixo}buscando.webp`} />
    </div>
  );
}

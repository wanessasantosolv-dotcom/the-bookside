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
import { atende, continuar, descrever, lerPedido, novoRoteiro, ordenar, semContradicao, somar, tresLivros, type Escolha, type Opcao, type Pergunta, type Pesos } from "@/lib/livreiro";
import type { Obra, Tag } from "@/lib/livreiro-acervo";
import { usePerfil } from "@/lib/perfil-store";
import { supabase } from "@/lib/supabase";
import { Olhos } from "./Olhos";
import styles from "./biblioteca.module.css";

type Pose = "ouvindo" | "buscando" | "lendo";
type Fase = "pergunta" | "procurando" | "achados";
type Achado = LivroCatalogo & { pista: string; atende?: string[]; fonte?: { titulo: string; url: string } };
type Fora = { estado: "nada" | "indo" | "vazio" } | { estado: "pronto"; livros: Achado[] };

/** centro e base de cada vaga da estante, em % da arte */
const VAGAS = {
  desktop: [33.7, 50.3, 66.7].flatMap((y) => [40.1, 47.5, 55, 62.4, 69.9, 77.4].map((x) => [x, y])),
  celular: [34.2, 47.9].flatMap((y) => [44.3, 55.5, 66.7].map((x) => [x, y])),
};
const REACOES_GATO = ["Pois não.", "Isso foi um carinho ou um acidente?", "Atrás da orelha. Isso.", "Prrr. Não conte a ninguém.", "Chega. Eu tenho uma reputação."];
const REACOES_XICARA = ["Está quente. Eu derrubaria, mas hoje estou de bom humor.", "Não empurre da mesa. Esse é o meu trabalho.", "É leite com uma gota de café. Não espalhe."];
const REACOES_ESTATUA = ["Minha avó. Também era livreira.", "Ela só se mexe quando você não está olhando."];
const REACOES_ABRIR = ["Eu teria aberto esse também.", "Curiosidade. Conheço bem.", "Abriu todos. Sabia."];
const VIAGENS: { tag: Tag; fala: string }[] = [
  { tag: "asia", fala: "Parou na Ásia. Estes vieram de lá." },
  { tag: "latina", fala: "Parou na América Latina. Cuidado com os fantasmas." },
  { tag: "brasil", fala: "Deu a volta e parou no Brasil." },
  { tag: "africa", fala: "Parou na África. Bela escolha, globo." },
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
  /** pedido escrito: vale sozinho, sem a influência da luz e da chuva */
  const [escrito, setEscrito] = useState("");
  const [fala, setFala] = useState("");
  const [estourada, setEstourada] = useState<number | null>(null);
  const [achados, setAchados] = useState<Achado[]>([]);
  const [abertos, setAbertos] = useState<string[]>([]);
  const [atual, setAtual] = useState<string | null>(null);
  const [mostrados, setMostrados] = useState<string[]>([]);
  const [entrada, setEntrada] = useState("");
  const [escuro, setEscuro] = useState(false);
  const [chuva, setChuva] = useState(false);
  const [fora, setFora] = useState<Fora>({ estado: "nada" });
  const relogio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pedido = useRef<AbortController | null>(null);
  const pesquisa = useRef<AbortController | null>(null);
  const toques = useRef<Record<string, number>>({});
  const autorPedido = useRef<string | undefined>(undefined);

  const pergunta = useMemo(() => (roteiro[passo] ? semContradicao(roteiro[passo], somar(escolhas)) : undefined), [roteiro, passo, escolhas]);
  /** a luz apagada e a chuva também contam na escolha */
  const clima = useMemo<Escolha[]>(() => escrito ? [] : [
    ...(escuro ? [{ rotulo: "luz apagada", pesos: { medo: 4, pesado: 1 } }] : []),
    ...(chuva ? [{ rotulo: "chuva na janela", pesos: { triste: 2, lento: 2 } }] : []),
  ], [escuro, chuva, escrito]);

  const depois = useCallback((ms: number, fazer: () => void) => {
    if (relogio.current) clearTimeout(relogio.current);
    relogio.current = setTimeout(fazer, ms);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const mudar = () => setDesktop(media.matches);
    mudar();
    media.addEventListener("change", mudar);
    // a primeira resposta pode vir do convite em Descobrir
    const q = new URLSearchParams(window.location.search);
    const r = novoRoteiro(q.get("p") ?? undefined);
    const opcao = r[0].id === q.get("p") ? r[0].opcoes[Number(q.get("o") ?? NaN)] : undefined;
    setRoteiro(opcao ? continuar(r[0], opcao.veia) : r);
    if (opcao) {
      setEscolhas([{ rotulo: opcao.texto, pesos: opcao.pesos }]);
      setFala(opcao.reacao);
      setPasso(1);
    }
    return () => {
      media.removeEventListener("change", mudar);
      if (relogio.current) clearTimeout(relogio.current);
      pedido.current?.abort();
      pesquisa.current?.abort();
    };
  }, []);

  // sem ninguém mexer, ele volta a ler
  useEffect(() => {
    if (pose !== "ouvindo") return;
    const t = setTimeout(() => setPose("lendo"), 25000);
    return () => clearTimeout(t);
  }, [pose, fala, passo, fase, atual]);

  const naEstante = useMemo(() => new Set(meus.map((l) => chaveTitulo(l.titulo))), [meus]);
  const tenho = (l: { titulo: string }) => naEstante.has(chaveTitulo(l.titulo));

  // a estante do fundo se rearruma a cada resposta
  const estante = useMemo(
    () => (hidratado && roteiro.length ? ordenar(somar([...escolhas, ...clima]), naEstante).slice(0, 18).map(livroDaObra) : []),
    [hidratado, roteiro, escolhas, clima, naEstante],
  );

  function embrulhar(obras: Obra[], base: Escolha[]): Achado[] {
    return obras.map((o) => ({ ...livroDaObra(o), pista: o.pista, atende: atende(o, base) }));
  }
  function entregar(livros: Achado[], texto: string) {
    lembrarLivros(livros);
    setAchados(livros);
    setMostrados((m) => [...m, ...livros.map((l) => chaveTitulo(l.titulo))]);
    setAbertos([]);
    setAtual(null);
    setFala(texto);
    setFase("achados");
    setPose("ouvindo");
  }
  function indicar(base: Escolha[], texto: string, evitar: string[] = mostrados, comClima = clima) {
    let fora = new Set([...naEstante, ...evitar]);
    let obras = tresLivros(somar([...base, ...comClima]), fora, autorPedido.current);
    // já mostrou tudo: recomeça sem repetir o que está na estante
    if (obras.length < 3) {
      setMostrados([]);
      fora = new Set(naEstante);
      obras = tresLivros(somar([...base, ...comClima]), fora);
    }
    if (!obras.length) {
      setFala("Você já leu a minha estante inteira. Posso buscar na internet.");
      setFase("achados");
      return;
    }
    const livros = embrulhar(obras, [...base, ...comClima]);
    setFase("procurando");
    setPose("buscando");
    depois(650, () => entregar(livros, texto));
  }

  function responder(o: Opcao, i: number) {
    if (estourada !== null) return;
    const base = [...(escrito ? [] : escolhas), { rotulo: o.texto, pesos: o.pesos }];
    setEstourada(i);
    setPose("ouvindo");
    depois(230, () => {
      setEstourada(null);
      setEscolhas(base);
      setFala(o.reacao);
      if (passo === 0) setRoteiro(continuar(roteiro[0], o.veia));
      if (passo + 1 < roteiro.length) setPasso(passo + 1);
      else indicar(base, "Três livros, às cegas. Leia as pistas e abra um.");
    });
  }
  function recomecar() {
    pedido.current?.abort();
    if (relogio.current) clearTimeout(relogio.current);
    autorPedido.current = undefined;
    setEscrito("");
    setRoteiro(novoRoteiro());
    setPasso(0);
    setEscolhas([]);
    setFala("");
    setEstourada(null);
    setAchados([]);
    setFase("pergunta");
    setPose("ouvindo");
  }

  async function chamar(corpo: Record<string, unknown>, sinal: AbortSignal) {
    const sessao = await supabase?.auth.getSession().catch(() => null);
    const token = sessao?.data.session?.access_token;
    if (!token) return null;
    const r = await fetch("/api/biblioteca", { method: "POST", signal: sinal, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: JSON.stringify(corpo) });
    return r.ok ? r.json() : null;
  }

  /** pedido escrito: a IA tem até 4,5 s para interpretar; depois disso vale a leitura local */
  async function escrever() {
    const frase = entrada.trim().slice(0, 300);
    if (!frase || fase === "procurando") return;
    if (relogio.current) clearTimeout(relogio.current);
    setEstourada(null);
    pedido.current?.abort();
    const ctrl = new AbortController();
    pedido.current = ctrl;
    const local = lerPedido(frase);
    setEntrada("");
    setFala("Um momento. Vou subir na poltrona.");
    setFase("procurando");
    setPose("buscando");
    // citou livro ou autor do acervo: a leitura local já basta
    const direto = !!local && (local.mencionados.length > 0 || !!local.autor);
    const ia = direto ? null : ((await chamar({ modo: "rapido", pedido: frase }, AbortSignal.any([ctrl.signal, AbortSignal.timeout(4500)])).catch(() => null)) as { fala?: string; pesos?: Pesos } | null);
    if (ctrl.signal.aborted) return;
    const pesos = ia?.pesos && Object.keys(ia.pesos).length ? ia.pesos : local?.pesos;
    if (!pesos) {
      setFala("Não entendi o pedido. Me diga um gênero, um clima ou um livro de que você gostou.");
      setFase(achados.length ? "achados" : "pergunta");
      setPose("ouvindo");
      return;
    }
    const base = [{ rotulo: frase, pesos }];
    autorPedido.current = local?.autor;
    setEscolhas(base);
    indicar(base, ia?.fala || "Com esse pedido, eu começaria por estes três.", [...mostrados, ...(local?.mencionados ?? [])], []);
    setEscrito(frase);
  }

  /** pesquisa completa na internet, sem travar a conversa */
  async function procurarFora() {
    if (fora.estado === "indo") return;
    const ctrl = new AbortController();
    pesquisa.current = ctrl;
    const gosto = escrito || descrever(somar([...escolhas, ...clima])) || "ficção literária muito recomendada";
    setFora({ estado: "indo" });
    setFala("Vou procurar na internet com o que você me contou. Leva até um minuto.");
    const r = (await chamar({ modo: "fora", pedido: gosto, excluir: [...meus.map((l) => l.titulo), ...mostrados].slice(-80) }, AbortSignal.any([ctrl.signal, AbortSignal.timeout(62000)])).catch(() => null)) as
      | { livros?: (LivroDescoberto & { motivo?: string; fonte?: { titulo: string; url: string } })[] }
      | null;
    if (ctrl.signal.aborted) return;
    const livros = (r?.livros ?? []).filter((l) => !tenho(l)).map((l): Achado => ({ ...l, cor: corDoLivro(l.id), pista: l.motivo || "Recomendado por leitores e crítica fora daqui.", fonte: l.fonte }));
    setFora(livros.length ? { estado: "pronto", livros } : { estado: "vazio" });
  }

  function mexer(objeto: "gato" | "luz" | "janela" | "xicara" | "globo" | "estrela" | "estatua") {
    if (fase === "procurando" || estourada !== null) return;
    const n = toques.current[objeto] ?? 0;
    toques.current[objeto] = n + 1;
    setPose("ouvindo");
    if (objeto === "gato") setFala(REACOES_GATO[n % REACOES_GATO.length]);
    if (objeto === "xicara") setFala(REACOES_XICARA[n % REACOES_XICARA.length]);
    if (objeto === "estatua") setFala(REACOES_ESTATUA[n % REACOES_ESTATUA.length]);
    if (objeto === "luz") {
      setEscuro(!escuro);
      setFala(escuro ? "Melhor. Eu enxergava, mas você estava piscando muito." : "No escuro eu puxo os de terror. Regra da casa.");
    }
    if (objeto === "janela") {
      setChuva(!chuva);
      setFala(chuva ? "Parou. Os melancólicos voltam para o fundo." : "Chuva. Vou trazer os melancólicos para a frente.");
    }
    if (objeto === "globo" || objeto === "estrela") {
      autorPedido.current = undefined;
      setEscrito("");
      const v = VIAGENS[n % VIAGENS.length];
      const base: Escolha[] = objeto === "globo" ? [{ rotulo: "o que o globo sorteou", pesos: { [v.tag]: 9 } }] : [];
      setEscolhas(base);
      indicar(base, objeto === "globo" ? v.fala : "A estrela escolheu. Eu não me responsabilizo.");
    }
  }

  function abrir(l: Achado) {
    setAbertos((a) => (a.includes(l.id) ? a : [...a, l.id]));
    setAtual(l.id);
    setFala(REACOES_ABRIR[abertos.length % REACOES_ABRIR.length]);
    setPose("ouvindo");
  }
  /** capa da estante: mostra só aquele livro, já aberto */
  function pegar(l: LivroCatalogo) {
    if (fase === "procurando" || estourada !== null) return;
    const obra = ordenar({}).find((o) => livroDaObra(o).id === l.id);
    if (!obra) return;
    entregar(embrulhar([obra], [...escolhas, ...clima]), "Olho bom. Esse eu não empresto para qualquer um.");
    setAbertos([l.id]);
    setAtual(l.id);
  }
  function guardar(l: Achado) {
    if (!tenho(l)) editar(l, { status: "quero", paginas: l.paginas, sinopse: l.sinopse });
    setFala("Guardado em Quero ler. Vou cobrar.");
  }

  const livro = achados.find((l) => l.id === atual) ?? null;
  const tamanho = desktop ? "desktop" : "celular";
  const prefixo = desktop ? "/biblioteca/sala-" : "/biblioteca/";
  const ponto = (id: "gato" | "luz" | "janela" | "xicara" | "globo" | "estrela" | "estatua", nome: string) => (
    <button type="button" data-objeto={id} className={styles.objeto} aria-label={nome} title={nome} onClick={() => mexer(id)} />
  );

  return (
    <div className={styles.mundo} data-fase={fase} data-aberto={livro ? "sim" : "nao"}>
      <h1 className="sr-only">O livreiro</h1>
      <div className={styles.palco} data-escuro={escuro ? "sim" : "nao"}>
        {(["ouvindo", "buscando", "lendo"] as const).map((p) => (
          <picture key={p}>
            <source media="(min-width: 1024px)" srcSet={`/biblioteca/sala-${p}.webp`} />
            <img src={`/biblioteca/${p}.webp`} alt="" className={styles.arte} data-ativa={pose === p ? "sim" : "nao"} fetchPriority={p === "ouvindo" ? "high" : "low"} />
          </picture>
        ))}
        {chuva ? <span aria-hidden className={styles.chuva} /> : null}
        {VAGAS[tamanho].map(([x, y], i) => {
          const l = estante[i];
          return l ? (
            <button key={`${i}-${l.id}`} type="button" className={styles.capa} style={{ left: `${x}%`, top: `${y}%`, "--i": i } as CSSProperties} onClick={() => pegar(l)} aria-label={`Ver ${l.titulo}`} title={l.titulo}>
              <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full" />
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
        {roteiro.length ? (
          <div className={styles.balao} role="status">
            <div key={`${fase}-${passo}-${fala}`} className={styles.fala}>
              {fase === "pergunta" ? (
                <>
                  {fala ? <p className={styles.reacao}>{fala}</p> : null}
                  <p className={styles.pergunta}>{pergunta?.texto}</p>
                </>
              ) : (
                <p className={fala.length > 60 ? styles.reacao : styles.pergunta}>{fala}</p>
              )}
            </div>
          </div>
        ) : null}
      </div>

      <div className={styles.topo}>
        <Link href="/descobrir" aria-label="Voltar a Descobrir">‹</Link>
        {fora.estado === "indo" ? <span className={styles.aviso}>Buscando na internet…</span> : null}
        {fora.estado === "vazio" ? <button type="button" className={styles.aviso} onClick={() => setFora({ estado: "nada" })}>Nada confirmado na internet ×</button> : null}
        {fora.estado === "pronto" && fase !== "procurando" ? (
          <button type="button" className={styles.aviso} data-novo="sim" onClick={() => { entregar(fora.livros, "Estes vieram da internet, com a fonte de quem recomendou."); setFora({ estado: "nada" }); }}>
            {fora.livros.length === 1 ? "1 livro da internet" : `${fora.livros.length} livros da internet`} · ver
          </button>
        ) : null}
        <button type="button" onClick={recomecar} aria-label="Recomeçar">↻</button>
      </div>

      <section className={styles.mesa} aria-label="Sua vez">
        {fase === "pergunta" && pergunta ? (
          <>
            <div key={passo} className={styles.opcoes}>
              {pergunta.opcoes.map((o, i) => (
                <button key={o.texto} type="button" data-estourada={estourada === i ? "sim" : estourada === null ? "nao" : "outra"} className={styles.opcao} style={{ "--i": i } as CSSProperties} onClick={() => responder(o, i)}>
                  <span>{o.texto}</span>
                </button>
              ))}
            </div>
            <div className={styles.passos}>
              <span aria-label={`Pergunta ${passo + 1} de ${roteiro.length}`}>{roteiro.map((p, i) => <i key={p.id} data-feito={i <= passo ? "sim" : "nao"} />)}</span>
              {escolhas.length ? <button type="button" onClick={() => indicar(escolhas, "Apressado come cru. Mas estes três estão no ponto.")}>Indicar já</button> : null}
            </div>
          </>
        ) : null}

        {fase === "achados" ? (
          <>
            {achados.length ? (
              <div className={styles.embrulhos} data-unico={achados.length === 1 ? "sim" : "nao"}>
                {achados.map((l, i) =>
                  abertos.includes(l.id) ? (
                    <button key={l.id} type="button" className={styles.revelado} data-atual={atual === l.id ? "sim" : "nao"} onClick={() => setAtual(l.id)} aria-label={`Ver ${l.titulo}`}>
                      <CapaLivro titulo={l.titulo} capa={l.capa} cor={l.cor} className="w-full" carregarLogo />
                    </button>
                  ) : (
                    <button key={l.id} type="button" className={styles.embrulho} data-cor={i} style={{ "--i": i } as CSSProperties} onClick={() => abrir(l)}>
                      <span>{l.pista}</span>
                      <b>Abrir</b>
                    </button>
                  ),
                )}
              </div>
            ) : null}
            {livro ? (
              <article key={livro.id} className={styles.ficha}>
                <h2>{livro.titulo}</h2>
                <p className={styles.autor}>{livro.autor}</p>
                <p>{livro.pista}</p>
                {livro.atende?.length ? <p className={styles.puxado}>Você pediu: {livro.atende.map((a) => `“${a}”`).join(" e ")}</p> : null}
                {livro.fonte ? <a href={livro.fonte.url} target="_blank" rel="noopener noreferrer" className={styles.puxado}>Fonte: {livro.fonte.titulo} ↗</a> : null}
                <div className={styles.acoes}>
                  <button type="button" disabled={tenho(livro)} onClick={() => guardar(livro)}>{tenho(livro) ? "Na sua estante" : "Quero ler"}</button>
                  <Link href={`/livro/${encodeURIComponent(livro.id)}`}>Ver livro</Link>
                </div>
              </article>
            ) : null}
            <div className={styles.mais}>
              <button type="button" onClick={() => indicar(escolhas, "Você é exigente. Gosto disso.")}>Mais três assim</button>
              <button type="button" onClick={recomecar}>Recomeçar</button>
              <button type="button" disabled={fora.estado === "indo"} onClick={() => void procurarFora()}>Buscar na internet</button>
            </div>
          </>
        ) : null}

        <form className={styles.escrever} onSubmit={(e) => { e.preventDefault(); void escrever(); }}>
          <input value={entrada} onChange={(e) => setEntrada(e.target.value)} maxLength={300} placeholder="Ou escreva: parecido com…" aria-label="Seu pedido ao livreiro" />
          <button type="submit" disabled={!entrada.trim() || fase === "procurando"} aria-label="Enviar">↑</button>
        </form>
      </section>
      {/* a outra pose já fica em cache para a troca ser imediata */}
      <link rel="prefetch" as="image" href={`${prefixo}buscando.webp`} />
    </div>
  );
}

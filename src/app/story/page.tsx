"use client";

import { fotografarPng } from "@/lib/fotografar";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState } from "react";
import { CHAMADAS, FORMATOS, MODELOS_LEITURA, MODELOS_FINALIZADA, MODELOS_MES, capacidadeMes, Peca, type EventoCalendario, type Conteudo, type Formato, type Modelo } from "@/components/story/Pecas";
import { diasDeLeitura, paginasDoLivro } from "@/lib/numeros";
import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { AppShell } from "@/components/AppShell";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { mesDoReview } from "@/lib/numeros";
import { usePerfil } from "@/lib/perfil-store";

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

type Tipo = "terminei" | "lendo" | "mes";

/**
 * O editor de compartilhamento: uma peça por vez, com modelo, paleta, formato
 * e informações escolhidas pela pessoa. A pré-visualização é a própria arte
 * (o PNG sai dela, em 3×). Rota e parâmetros de sempre: ?tipo=&livro=&mes=.
 */
function Conteudo() {
  const params = useSearchParams();
  const livros = usePerfil((s) => s.livros);
  const usuario = usePerfil((s) => s.usuario);
  const tipoInicial = (params.get("tipo") as Tipo) || "mes";
  const [tipo, setTipo] = useState<Tipo>(["terminei", "lendo", "mes"].includes(tipoInicial) ? tipoInicial : "mes");
  const lidos = livros.filter((l) => l.status === "lido" && l.lidoEm).sort((a, b) => b.lidoEm!.localeCompare(a.lidoEm!));
  const lendo = livros.filter((l) => l.status === "lendo");
  const [livroId, setLivroId] = useState(params.get("livro") ?? "");
  const hoje = new Date();
  // o mês em andamento só entra quando o diário dele abre (penúltimo dia do mês)
  const review = mesDoReview(hoje);
  const chaveMes = (a: number, m: number) => `${a}-${String(m + 1).padStart(2, "0")}`;
  const mesAtual = chaveMes(hoje.getFullYear(), hoje.getMonth());
  const mesReview = review ? chaveMes(review.ano, review.mes) : null;
  const liberado = (m: string) => m < mesAtual || m === mesReview;
  const [mesSel, setMesSel] = useState(() => {
    const pedido = params.get("mes");
    if (pedido && liberado(pedido)) return pedido;
    if (mesReview) return mesReview;
    const anterior = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    return chaveMes(anterior.getFullYear(), anterior.getMonth());
  });
  const concluidas = useMemo(() => leiturasConcluidas(livros).filter(l => l.lidoEm && !l.lidoSoAno), [livros]);
  const eventos = useMemo(() => {
    const lista: { dia: string; evento: EventoCalendario }[] = [];
    const local = (iso: string) => {
      if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
      const d = new Date(iso);
      return Number.isNaN(d.getTime()) ? "" : `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    };
    const incluir = (dia: string | undefined, livro: EventoCalendario["livro"], tipo: EventoCalendario["tipo"]) => {
      if (dia && /^\d{4}-\d{2}-\d{2}$/.test(dia)) lista.push({ dia, evento: { livro, tipo } });
    };
    for (const l of registrosUnicos(livros)) {
      incluir(l.iniciadoEm?.slice(0,10), l, "inicio");
      if (l.status === "lido" && !l.lidoSoAno && !l.lidoSoMes) incluir(l.lidoEm?.slice(0,10), l, "fim");
      for (const dia of l.diasLeitura ?? []) incluir(dia, l, "leitura");
      for (const sessao of l.sessoes ?? []) incluir(local(sessao.em), l, "leitura");
      for (const anterior of l.releituras ?? []) {
        incluir(anterior.iniciadoEm?.slice(0,10), l, "inicio");
        if (!anterior.lidoSoAno && !anterior.lidoSoMes) incluir(anterior.lidoEm?.slice(0,10), l, "fim");
      }
    }
    return lista;
  }, [livros]);
  const meses = [...new Set([...concluidas.map(l => l.lidoEm!.slice(0,7)), ...eventos.map(e => e.dia.slice(0,7))])].filter(m => liberado(m)).sort().reverse();
  const [anoMes, mesNum] = [Number(mesSel.slice(0, 4)), Number(mesSel.slice(5, 7))];
  const doMes = concluidas.filter(l => l.lidoEm!.startsWith(mesSel)).sort((a,b) => a.lidoEm!.localeCompare(b.lidoEm!));
  const calendario: Record<number, EventoCalendario[]> = {};
  for (const { dia, evento } of eventos) {
    if (!dia.startsWith(mesSel + "-")) continue;
    const n = Number(dia.slice(8,10));
    const lista = calendario[n] ?? (calendario[n] = []);
    if (!lista.some(e => e.tipo === evento.tipo && e.livro.id === evento.livro.id)) lista.push(evento);
  }
  const notasMes = doMes.map(l => l.nota).filter((n): n is number => typeof n === "number" && n > 0 && n <= 5);
  const paginasMes = doMes.map(paginasDoLivro).filter((n): n is number => typeof n === "number" && n > 0);

  // o livro da peça
  const opcoesLivro = tipo === "terminei" ? lidos : tipo === "lendo" ? lendo : [];
  const livro = opcoesLivro.find((l) => l.id === livroId) ?? opcoesLivro[0];

  const [modelo, setModelo] = useState<Modelo>("editorial");
  const modelos = tipo === "lendo" ? MODELOS_LEITURA : tipo === "terminei" ? MODELOS_FINALIZADA : MODELOS_MES;
  const infoModelo = modelos.find((m) => m.id === modelo)!;
  const [paletaId, setPaletaId] = useState(infoModelo.paletas[0].id);
  const paleta = infoModelo.paletas.find((p) => p.id === paletaId) ?? infoModelo.paletas[0];
  const [foto, setFoto] = useState<string>();
  const adesivo = tipo !== "mes" && modelo === "contracapa";
  const fotografico = tipo !== "mes" && modelo === "exlibris";
  const editorialLeitura = tipo === "lendo" && modelo === "memorias";
  const [formato, setFormato] = useState<Formato>("story");
  const [paginaMes, setPaginaMes] = useState(0);
  const totalPaginasMes = tipo === "mes" && modelo !== "contracapa" ? Math.max(1, Math.ceil(doMes.length / capacidadeMes(modelo, formato))) : 1;
  const paginaVisivel = Math.min(paginaMes, totalPaginasMes - 1);
  const [chamada, setChamada] = useState<string | null>(null);
  const [propria, setPropria] = useState("");
  const [mostrar, setMostrar] = useState<Record<string, boolean>>({ leitor: false });
  const on = (k: string) => mostrar[k] !== false;

  // as informações possíveis vêm só do que existe nos dados
  const dias = livro ? diasDeLeitura(livro) : null;
  const doAno = lidos.filter((l) => l.lidoEm!.startsWith(String(hoje.getFullYear()))).length;
  const disponiveis: { id: string; rotulo: string; valor?: string }[] =
    tipo === "mes"
      ? [
          { id: "qtd", rotulo: "livros no mês", valor: String(doMes.length) },
          { id: "paginas", rotulo: "páginas dos livros", valor: paginasMes.length ? `${paginasMes.length < doMes.length ? "≥ " : ""}${paginasMes.reduce((a,b) => a+b,0).toLocaleString("pt-BR")}` : undefined },
          { id: "media", rotulo: "nota média", valor: notasMes.length ? (notasMes.reduce((a,b) => a+b,0)/notasMes.length).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}) : undefined },
        ]
      : livro
        ? [
            { id: "fim", rotulo: "concluído em", valor: tipo === "terminei" && livro.lidoEm && !livro.lidoSoAno ? new Date(livro.lidoEm).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" }) : undefined },
            { id: "inicio", rotulo: "início", valor: livro.iniciadoEm ? new Date(livro.iniciadoEm).toLocaleDateString("pt-BR", { day: "numeric", month: "short" }) : undefined },
            { id: "paginas", rotulo: "páginas", valor: livro.paginas ? String(livro.paginas) : undefined },
            { id: "duracao", rotulo: "duração", valor: tipo === "terminei" && dias ? `${dias} ${dias === 1 ? "dia" : "dias"}` : undefined },
            { id: "ano", rotulo: `livros em ${hoje.getFullYear()}`, valor: tipo === "terminei" && doAno ? String(doAno) : undefined },
          ]
        : [];
  const comValor = disponiveis.filter((d) => d.valor);
  const temNota = tipo === "terminei" && !!livro?.nota;
  const temCitacao = !!livro?.citacao?.trim();
  const temResenha = !!livro?.resenha?.trim();
  const temProgresso = tipo === "lendo" && !!livro?.paginas && livro?.paginaAtual !== undefined;

  const frase = propria.trim() || chamada || CHAMADAS[tipo][0];
  const conteudo: Conteudo = {
    chamada: frase,
    tipo,
    foto,
    mes: tipo === "mes" ? { ano: anoMes, numero: mesNum, nome: MESES[mesNum - 1] } : undefined,
    calendario: tipo === "mes" ? calendario : undefined,
    paginaMes: paginaVisivel,
    mostrarNotasMes: on("mesNotas"),
    livro: tipo === "mes" ? undefined : livro,
    livros: tipo === "mes" ? doMes : undefined,
    contexto: tipo === "mes" ? `${MESES[mesNum - 1]} de ${anoMes}` : undefined,
    mostrarCapa: on("capa"),
    mostrarTitulo: tipo === "mes" ? (mostrar.mesTitulo ?? modelo === "exlibris") : on("titulo"),
    mostrarAutor: tipo === "mes" ? (mostrar.mesAutor ?? modelo === "exlibris") : on("autor"),
    nota: temNota && on("nota") ? livro!.nota : undefined,
    dados: comValor.filter((d) => on(d.id)).map((d) => ({ rotulo: d.rotulo, valor: d.valor! })),
    trecho: tipo === "terminei" && temResenha && on("resenha") ? { tipo: "resenha", texto: livro!.resenha!.trim().slice(0, 260) } : temCitacao && on("citacao") ? { tipo: "citação", texto: livro!.citacao!.trim().slice(0, 180) } : temResenha && on("resenha") ? { tipo: "resenha", texto: livro!.resenha!.trim().slice(0, 160) } : undefined,
    progresso: temProgresso && on("progresso") ? Math.min(100, Math.round((livro!.paginaAtual! / livro!.paginas!) * 100)) : undefined,
    leitor: mostrar.leitor && usuario ? usuario : undefined,
  };

  const quadro = useRef<HTMLDivElement>(null);
  const [gerando, setGerando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const podeCompartilhar = typeof navigator !== "undefined" && !!navigator.canShare;
  async function gerar(acao: "salvar" | "compartilhar") {
    if (!quadro.current) return;
    setGerando(true);
    setAviso(null);
    try {
      await document.fonts.ready;
      const png = await fotografarPng(quadro.current, { pixelRatio: 3, includeQueryParams: true });
      const blob = await (await fetch(png)).blob();
      const nome = `the-bookside-${tipo}-${tipo === "mes" ? `${mesSel}-${modelo}-${paginaVisivel+1}-` : ""}${adesivo ? "adesivo" : formato}.png`;
      const arquivo = new File([blob], nome, { type: "image/png" });
      if (acao === "compartilhar" && navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], title: "the bookside" });
      } else {
        const a = document.createElement("a");
        a.href = png;
        a.download = nome;
        a.click();
        setAviso("imagem salva ✓");
      }
    } catch (x) {
      if ((x as Error).name !== "AbortError") setAviso("não deu para gerar a imagem agora. tente de novo.");
    } finally {
      setGerando(false);
    }
  }

  const vazio = (tipo !== "mes" && !livro) || (tipo === "mes" && (modelo === "contracapa" ? !Object.keys(calendario).length && !doMes.length : !doMes.length));
  const alto = adesivo ? 140 : FORMATOS.find((f) => f.id === formato)!.alto;
  const escala = 0.86;
  const rotulo = "mb-2 block text-[12px] font-semibold text-tinta-suave";
  const chip = (ativo: boolean) => `flex min-h-10 items-center rounded-[6px] border px-3 text-[13px] ${ativo ? "border-bordo bg-rosa-fundo font-semibold text-bordo" : "border-linha text-ameixa hover:border-bege"}`;
  const select = "h-11 w-full appearance-none rounded-[6px] border border-linha bg-transparent px-3 text-[14px] text-ameixa outline-none focus:border-bordo";

  const interruptor = (id: string, nome: string) => (
    <button key={id} type="button" aria-pressed={on(id)} onClick={() => setMostrar((m) => ({ ...m, [id]: !on(id) }))} className={chip(on(id))}>
      {on(id) ? "✓ " : ""}
      {nome}
    </button>
  );

  return (
    <div className="flex flex-1 flex-col pb-10 lg:bg-jornal lg:px-10 lg:pt-6">
      <div className="flex items-center justify-between px-5 pt-2 lg:px-0 lg:pt-0">
        <Voltar padrao="/numeros" className="-ml-2 flex min-h-11 w-fit items-center px-2 text-[13px] font-semibold text-bordo" />
        <h1 className="font-revista text-[20px] text-bordo italic lg:text-[24px]">Compartilhar</h1>
      </div>

      <div className="mt-2 lg:grid lg:grid-cols-[minmax(0,3fr)_minmax(340px,2fr)] lg:items-start lg:gap-10">
        {/* pré-visualização: a arte em si, sobre fundo neutro */}
        <div className="lg:sticky lg:top-6">
          <div className="flex justify-center bg-[#E9E4DE] px-4 py-6 lg:rounded-[8px] lg:py-10">
            {vazio ? (
              <div className="flex h-[400px] w-[300px] items-center justify-center rounded-[6px] border border-dashed border-bege p-8 text-center text-[14px] text-cinza italic">
                {tipo === "lendo" ? "nenhum livro em lendo agora." : tipo === "terminei" ? "nenhum livro lido com data ainda." : `nenhum livro terminado em ${MESES[mesNum - 1]} de ${anoMes}.`}
              </div>
            ) : (
              <div style={{ width: 360 * escala, height: alto * escala }} className={adesivo ? "" : "shadow-[0_24px_50px_-24px_rgba(43,20,32,.55)]"}>
                <div style={{ transform: `scale(${escala})`, transformOrigin: "top left" }}>
                  <Peca ref={quadro} modelo={modelo} c={conteudo} formato={formato} paleta={paleta} />
                </div>
              </div>
            )}
          </div>
          {!adesivo ? <div role="radiogroup" aria-label="formato" className="mt-3 flex justify-center gap-2 px-5">
            {FORMATOS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={formato === f.id} onClick={() => (setFormato(f.id), setPaginaMes(0))} className={chip(formato === f.id)}>
                {f.nome}
                <span className="ml-1.5 hidden text-[11px] font-normal text-cinza sm:inline">{f.px}</span>
              </button>
            ))}
          </div> : <p className="mt-3 text-center text-xs text-cinza">PNG transparente · 1080 × 420</p>}
          {totalPaginasMes > 1 ? <div className="mt-3 flex items-center justify-center gap-3">
            <button type="button" aria-label="Página anterior" disabled={paginaVisivel === 0} onClick={() => setPaginaMes(paginaVisivel - 1)} className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30">‹</button>
            <span className="text-xs text-cinza">Página {paginaVisivel + 1} de {totalPaginasMes}</span>
            <button type="button" aria-label="Próxima página" disabled={paginaVisivel + 1 >= totalPaginasMes} onClick={() => setPaginaMes(paginaVisivel + 1)} className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30">›</button>
          </div> : null}
        </div>

        {/* controles */}
        <div className="mt-6 space-y-6 px-5 lg:mt-0 lg:px-0">
          <div role="radiogroup" aria-label="o que compartilhar" className="flex justify-center gap-1 rounded-full bg-creme-quente p-1">
            {([["terminei", "Terminei"], ["lendo", "Lendo"], ["mes", "Meu mês"]] as const).map(([id, r]) => (
              <button key={id} type="button" role="radio" aria-checked={tipo === id} onClick={() => { setTipo(id); setChamada(null); setPropria(""); setPaginaMes(0); setModelo("editorial"); setPaletaId((id === "lendo" ? MODELOS_LEITURA : id === "terminei" ? MODELOS_FINALIZADA : MODELOS_MES)[0].paletas[0].id); }} className={`min-h-10 flex-1 rounded-full px-2 text-[13px] ${tipo === id ? "bg-creme font-semibold text-bordo shadow-sm" : "text-cinza"}`}>
                {r}
              </button>
            ))}
          </div>

          {tipo !== "mes" && opcoesLivro.length ? (
            <label className="block">
              <span className={rotulo}>Livro</span>
              <select value={livro?.id ?? ""} onChange={(ev) => setLivroId(ev.target.value)} className={select}>
                {opcoesLivro.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.titulo}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {tipo === "mes" ? (
            <label className="block">
              <span className={rotulo}>Mês</span>
              <select value={mesSel} onChange={(ev) => (setMesSel(ev.target.value), setPaginaMes(0))} className={select}>
                {[...new Set([mesSel, ...meses])].sort().reverse().map((m) => (
                  <option key={m} value={m}>
                    {MESES[Number(m.slice(5, 7)) - 1]} de {m.slice(0, 4)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div>
            <span className={rotulo}>Modelo</span>
            <div className={`grid gap-2 ${tipo === "mes" ? "grid-cols-3" : "grid-cols-4"}`}>
              {modelos.map((m) => {
                const p = m.id === modelo ? paleta : m.paletas[0];
                return (
                  <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => { setModelo(m.id); setPaletaId(m.paletas[0].id); setPaginaMes(0); if (tipo === "mes") setMostrar(v => ({ ...v, mesTitulo: m.id === "exlibris", mesAutor: m.id === "exlibris" })); }} className={`min-w-0 rounded-lg border p-1.5 text-center ${modelo === m.id ? "border-bordo bg-rosa-fundo" : "border-linha hover:border-bege"}`}>
                    <div aria-hidden="true" className="relative mx-auto h-[96px] w-[54px] max-w-full overflow-hidden rounded-sm" style={{ background: tipo !== "mes" && m.id === "contracapa" ? "#E9E4DE" : p.fundo }}>
                      {(tipo === "mes" ? m.id === "contracapa" ? Object.keys(calendario).length > 0 || doMes.length > 0 : doMes.length > 0 : !vazio) ? <div className="pointer-events-none absolute left-0 top-0 h-full w-full" ><div style={{ transform: "scale(0.15)", transformOrigin: "top left", width: 360, marginTop: tipo !== "mes" && m.id === "contracapa" ? 37 : 0 }}><Peca modelo={m.id} c={tipo === "mes" ? { ...conteudo, paginaMes: 0, mostrarTitulo: m.id === modelo ? conteudo.mostrarTitulo : m.id === "exlibris", mostrarAutor: m.id === modelo ? conteudo.mostrarAutor : m.id === "exlibris" } : conteudo} formato="story" paleta={p} /></div></div> : null}
                    </div>
                    <span className="mt-1.5 block truncate text-[10px] font-semibold text-ameixa sm:text-xs">{m.nome}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {fotografico ? <div>
            <label className={rotulo} htmlFor="foto-story">Foto de fundo</label>
            <input id="foto-story" type="file" accept="image/*" className="block w-full text-xs text-ameixa" onChange={(ev) => {
              const arquivo = ev.target.files?.[0];
              if (!arquivo) return;
              if (arquivo.size > 15 * 1024 * 1024) { setAviso("Escolha uma foto de até 15 MB."); return; }
              const leitor = new FileReader();
              leitor.onload = () => { setFoto(String(leitor.result)); setAviso(null); };
              leitor.onerror = () => setAviso("Não foi possível abrir a foto.");
              leitor.readAsDataURL(arquivo);
            }} />
            {foto ? <button type="button" className="mt-2 text-xs font-semibold text-bordo" onClick={() => setFoto(undefined)}>Remover foto</button> : <p className="mt-2 text-xs text-cinza">Escolha uma foto sua ou use o fundo liso.</p>}
          </div> : null}
          <div>
            <span className={rotulo}>Paleta</span>
            <div className="flex flex-wrap gap-2">
              {infoModelo.paletas.map((p) => (
                <button key={p.id} type="button" aria-pressed={paleta.id === p.id} aria-label={p.nome} title={p.nome} onClick={() => setPaletaId(p.id)} className={`flex items-center gap-2 rounded-[6px] border px-2.5 py-1.5 text-[12px] ${paleta.id === p.id ? "border-bordo text-bordo" : "border-linha text-ameixa"}`}>
                  <span aria-hidden className="flex overflow-hidden rounded-full border border-black/10">
                    {[p.fundo, p.destaque, p.bloco].map((c, i) => (
                      <span key={i} className="block size-4" style={{ background: c }} />
                    ))}
                  </span>
                  {p.nome}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className={rotulo}>Frase</span>
            <div className="flex flex-wrap gap-2">
              {CHAMADAS[tipo].map((f) => (
                <button key={f} type="button" aria-pressed={!propria && frase === f} onClick={() => (setChamada(f), setPropria(""))} className={chip(!propria && frase === f)}>
                  {f}
                </button>
              ))}
            </div>
            <input value={propria} onChange={(ev) => setPropria(ev.target.value.slice(0, 48))} placeholder="ou escreva a sua (até 48 letras)" className={`${select} mt-2`} />
          </div>

          <div>
            <span className={rotulo}>O que aparece</span>
            <div className="flex flex-wrap gap-2">
              {tipo !== "mes" ? [...(fotografico && (tipo === "lendo" || foto) ? [] : [interruptor("capa", "capa")]), interruptor("titulo", "título"), interruptor("autor", "autoria")] : interruptor("capa", "capas")}
              {tipo === "mes" && modelo !== "contracapa" ? [
                <button key="mesTitulo" type="button" aria-pressed={conteudo.mostrarTitulo} onClick={() => setMostrar(v => ({ ...v, mesTitulo: !conteudo.mostrarTitulo }))} className={chip(conteudo.mostrarTitulo)}>{conteudo.mostrarTitulo ? "✓ " : ""}Títulos</button>,
                <button key="mesAutor" type="button" aria-pressed={conteudo.mostrarAutor} onClick={() => setMostrar(v => ({ ...v, mesAutor: !conteudo.mostrarAutor }))} className={chip(conteudo.mostrarAutor)}>{conteudo.mostrarAutor ? "✓ " : ""}Autores</button>,
                interruptor("mesNotas", "Avaliações")
              ] : null}
              {temNota ? interruptor("nota", "avaliação") : null}
              {temProgresso ? interruptor("progresso", "progresso") : null}
              {comValor.filter((d) => !adesivo && (tipo !== "lendo" || editorialLeitura || d.id === "paginas")).map((d) => interruptor(d.id, d.rotulo))}
              {!adesivo && tipo !== "lendo" && temCitacao && !(tipo === "terminei" && temResenha && on("resenha")) ? interruptor("citacao", "citação favorita") : null}
              {!adesivo && tipo !== "lendo" && temResenha && (tipo === "terminei" || !(temCitacao && on("citacao"))) ? interruptor("resenha", "trecho da resenha") : null}
              {usuario ? (
                <button type="button" aria-pressed={!!mostrar.leitor} onClick={() => setMostrar((m) => ({ ...m, leitor: !m.leitor }))} className={chip(!!mostrar.leitor)}>
                  {mostrar.leitor ? "✓ " : ""}@{usuario}
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-[11px] text-cinza">Só aparecem informações que existem no seu registro. Seu @ fica de fora, a menos que você ligue.</p>
          </div>

          <div className="sticky bottom-[calc(76px+env(safe-area-inset-bottom))] z-10 flex gap-2 bg-creme py-2 lg:static lg:bg-transparent">
            {podeCompartilhar ? (
              <button type="button" onClick={() => gerar("compartilhar")} disabled={gerando || vazio} className="flex h-12 flex-1 items-center justify-center rounded-[6px] bg-bordo text-[14px] font-semibold text-creme disabled:opacity-45">
                {gerando ? "gerando…" : "Compartilhar"}
              </button>
            ) : null}
            <button type="button" onClick={() => gerar("salvar")} disabled={gerando || vazio} className={`flex h-12 flex-1 items-center justify-center rounded-[6px] text-[14px] font-semibold disabled:opacity-45 ${podeCompartilhar ? "border border-bege text-ameixa" : "bg-bordo text-creme"}`}>
              {gerando && !podeCompartilhar ? "gerando…" : "Salvar imagem"}
            </button>
          </div>
          {aviso ? <p className="text-[13px] text-cinza">{aviso}</p> : null}
        </div>
      </div>
    </div>
  );
}

export default function StoryPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="perfil">
      {hidratado ? (
        <Suspense fallback={null}>
          <Conteudo />
        </Suspense>
      ) : null}
    </AppShell>
  );
}

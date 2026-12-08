"use client";

import { progressoParaCompartilhar } from "@/lib/progresso-modelo";
import { fotografarPng } from "@/lib/fotografar";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { CHAMADAS, FORMATOS, MODELOS_LEITURA, MODELOS_FINALIZADA, MODELOS_MES, capacidadeMes, Peca, type EventoCalendario, type Conteudo, type Formato, type Modelo } from "@/components/story/Pecas";
import { diasDeLeitura, paginasDoLivro, generoDoLivro } from "@/lib/numeros";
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
  const meta = usePerfil((s) => s.meta);
  const caderno = usePerfil((s) => s.caderno);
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
  const diasMes = Object.keys(calendario).length;
  const minutosMes = registrosUnicos(livros).reduce((total, l) => total + (l.sessoes ?? []).reduce((t, sessao) => {
    const d = new Date(sessao.em);
    return !Number.isNaN(d.getTime()) && chaveMes(d.getFullYear(), d.getMonth()) === mesSel && Number.isFinite(sessao.minutos) && sessao.minutos > 0 ? t + sessao.minutos : t;
  }, 0), 0);
  const generosMes = new Map<string, number>();
  for (const l of doMes) {
    const g = generoDoLivro(l);
    if (g) generosMes.set(g, (generosMes.get(g) ?? 0) + 1);
  }
  const rankingGeneros = [...generosMes.entries()].sort((a,b) => b[1]-a[1]);
  const generoMes = rankingGeneros.length && (rankingGeneros.length === 1 || rankingGeneros[0][1] > rankingGeneros[1][1]) ? rankingGeneros[0][0] : undefined;
  const metaMes = meta && anoMes === hoje.getFullYear() ? concluidas.filter(l => l.lidoEm!.startsWith(String(anoMes)+"-") && l.lidoEm!.slice(0,7) <= mesSel).length : undefined;
  const [favoritosArte, setFavoritosArte] = useState<Record<string,string>>({});
  const favoritoEscolhido = favoritosArte[mesSel] ?? caderno?.favoritos?.[mesSel];
  const favoritoDoMes = doMes.find(l => l.id === favoritoEscolhido);
  const maisBemAvaliado = [...doMes].filter(l => typeof l.nota === "number" && l.nota > 0 && l.nota <= 5).sort((a,b) => (b.nota ?? 0)-(a.nota ?? 0))[0];
  const destaqueDoMes = favoritoDoMes ?? maisBemAvaliado;

  // o livro da peça
  const opcoesLivro = tipo === "terminei" ? lidos : tipo === "lendo" ? lendo : [];
  const livro = opcoesLivro.find((l) => l.id === livroId) ?? opcoesLivro[0];

  const [modelo, setModelo] = useState<Modelo>("editorial");
  const modelos = tipo === "lendo" ? MODELOS_LEITURA : tipo === "terminei" ? MODELOS_FINALIZADA : MODELOS_MES;
  const infoModelo = modelos.find((m) => m.id === modelo)!;
  const [paletaId, setPaletaId] = useState(infoModelo.paletas[0].id);
  const paleta = infoModelo.paletas.find((p) => p.id === paletaId) ?? infoModelo.paletas[0];
  const [fotos, setFotos] = useState<Partial<Record<Tipo, string>>>({});
  const foto = fotos[tipo];
  const setFoto = (valor: string | undefined) => setFotos(v => ({ ...v, [tipo]: valor }));
  const entradaFoto = useRef<HTMLInputElement>(null);
  const adesivo = tipo !== "mes" && modelo === "contracapa";
  const fotografico = tipo !== "mes" && modelo === "exlibris";
  const completo = tipo !== "mes" && modelo === "memorias";
  const podeFoto = fotografico || adesivo;
  const adesivoSolto = adesivo && !foto;
  const [fotoZoom, setFotoZoom] = useState(1);
  const [fotoX, setFotoX] = useState(50);
  const [fotoY, setFotoY] = useState(50);
  const [posicaoArte, setPosicaoArte] = useState(6);
  const [tamanhoAdesivo, setTamanhoAdesivo] = useState(.76);
  const [textoFoto, setTextoFoto] = useState<"claro" | "escuro">("claro");
  const [formato, setFormato] = useState<Formato>("story");
  const [paginaMes, setPaginaMes] = useState(0);
  const totalPaginasMes = tipo === "mes" && modelo === "editorial" ? Math.max(1, Math.ceil(doMes.length / capacidadeMes(modelo, formato))) : 1;
  const paginaVisivel = Math.min(paginaMes, totalPaginasMes - 1);
  const [chamada, setChamada] = useState<string | null>(null);
  const [propria, setPropria] = useState("");
  const [mostrar, setMostrar] = useState<Record<string, boolean>>({ leitor: false });
  const on = (k: string) => mostrar[`${tipo}:${modelo}:${k}`] ?? (k === "leitor" ? false : tipo !== "mes" && k === "titulo" ? completo || fotografico || adesivo : k.startsWith("mesExtra") ? k === "mesExtraDias" && modelo === "contracapa" : true);

  // as informações possíveis vêm só do que existe nos dados
  const dias = livro ? diasDeLeitura(livro) : null;
  const doAno = lidos.filter((l) => l.lidoEm!.startsWith(String(hoje.getFullYear()))).length;
  const disponiveis: { id: string; rotulo: string; valor?: string }[] =
    tipo === "mes"
      ? [
          { id: "qtd", rotulo: "livros no mês", valor: String(doMes.length) },
          { id: "paginas", rotulo: "páginas dos livros", valor: paginasMes.length ? `${paginasMes.length < doMes.length ? "≥ " : ""}${paginasMes.reduce((a,b) => a+b,0).toLocaleString("pt-BR")}` : undefined },
          { id: "media", rotulo: "nota média", valor: notasMes.length ? (notasMes.reduce((a,b) => a+b,0)/notasMes.length).toLocaleString("pt-BR",{minimumFractionDigits:1,maximumFractionDigits:1}) : undefined },
          { id: "mesExtraDias", rotulo: "dias com registro", valor: diasMes ? String(diasMes) : undefined },
          { id: "mesExtraTempo", rotulo: "tempo registrado", valor: minutosMes ? `${Math.floor(minutosMes / 60)}h ${Math.round(minutosMes % 60)}min` : undefined },
          { id: "mesExtraGenero", rotulo: "gênero mais lido", valor: generoMes },
          { id: "mesExtraMeta", rotulo: "meta anual", valor: metaMes !== undefined ? `${metaMes}/${meta}` : undefined },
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
  const pctLendo = tipo === "lendo" && livro ? progressoParaCompartilhar(livro).pct : undefined;
  const temProgresso = pctLendo !== undefined;

  const frase = propria.trim() || chamada || CHAMADAS[tipo][0];
  const conteudo: Conteudo = {
    chamada: frase,
    tipo,
    foto: podeFoto ? foto : undefined,
    fotoZoom, fotoX, fotoY, posicaoArte, tamanhoAdesivo, textoFoto,
    mostrarChamada: on("chamada"), mostrarLogo: on("logo"),
    mes: tipo === "mes" ? { ano: anoMes, numero: mesNum, nome: MESES[mesNum - 1] } : undefined,
    calendario: tipo === "mes" ? calendario : undefined,
    paginaMes: paginaVisivel,
    mostrarNotasMes: on("mesNotas"),
    favoritoMes: tipo === "mes" && on("mesFavorito") ? destaqueDoMes : undefined,
    destaqueMes: favoritoDoMes ? "Favorito do mês" : "Mais bem avaliado",
    livro: tipo === "mes" ? undefined : livro,
    livros: tipo === "mes" ? doMes : undefined,
    contexto: tipo === "mes" ? `${MESES[mesNum - 1]} de ${anoMes}` : undefined,
    mostrarCapa: on("capa"),
    mostrarTitulo: tipo === "mes" ? (mostrar.mesTitulo ?? modelo === "exlibris") : on("titulo"),
    mostrarAutor: tipo === "mes" ? (mostrar.mesAutor ?? modelo === "exlibris") : on("autor"),
    nota: temNota && on("nota") ? livro!.nota : undefined,
    dados: comValor.filter((d) => on(d.id) && (tipo === "mes" || completo)).map((d) => ({ rotulo: d.rotulo, valor: d.valor! })),
    trecho: completo && tipo === "terminei" && temResenha && on("resenha") ? { tipo: "resenha", texto: livro!.resenha!.trim().slice(0, 260) } : completo && temCitacao && on("citacao") ? { tipo: "citação", texto: livro!.citacao!.trim().slice(0, 180) } : completo && temResenha && on("resenha") ? { tipo: "resenha", texto: livro!.resenha!.trim().slice(0, 160) } : undefined,
    progresso: temProgresso && on("progresso") ? pctLendo : undefined,
    leitor: on("leitor") && usuario ? usuario : undefined,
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

  const vazio = (tipo !== "mes" && !livro) || (tipo === "mes" && (modelo === "editorial" ? !doMes.length : !Object.keys(calendario).length && !doMes.length));
  const alto = adesivoSolto ? 140 : FORMATOS.find((f) => f.id === formato)!.alto;
  const areaPrevia = useRef<HTMLDivElement>(null);
  const [medidasPrevia, setMedidasPrevia] = useState({ largura: 320, altura: 720 });
  useEffect(() => {
    const el = areaPrevia.current;
    if (!el) return;
    const medir = () => setMedidasPrevia({ largura: el.clientWidth, altura: window.innerHeight });
    medir();
    const observer = new ResizeObserver(medir);
    observer.observe(el);
    window.addEventListener("resize", medir);
    return () => { observer.disconnect(); window.removeEventListener("resize", medir); };
  }, []);
  const escala = Math.max(.15, Math.min((medidasPrevia.largura - 36) / 360, adesivoSolto ? .88 : Math.min(.95, Math.max(230, medidasPrevia.altura * .59) / alto)));
  const rotulo = "mb-2 block text-[12px] font-semibold text-tinta-suave";
  const chip = (ativo: boolean) => `flex min-h-10 items-center rounded-full border px-3 text-[12px] ${ativo ? "border-bordo bg-rosa-fundo font-semibold text-bordo" : "border-linha text-ameixa hover:border-bege"}`;
  const select = "h-10 w-full rounded-lg border border-linha bg-creme px-3 text-[13px] text-ameixa outline-none focus:border-bordo";

  const interruptor = (id: string, nome: string) => (
    <button key={id} type="button" aria-pressed={on(id)} onClick={() => setMostrar((m) => ({ ...m, [`${tipo}:${modelo}:${id}`]: !on(id) }))} className={chip(on(id))}>
      {on(id) ? "✓ " : ""}
      {nome}
    </button>
  );

  return (
    <div className="mx-auto flex w-full max-w-[1320px] min-w-0 flex-1 flex-col px-4 pb-8 pt-3 sm:px-6 lg:px-8 lg:pt-5">
      <header className="mb-4 flex items-center justify-between gap-3 lg:mb-5">
        <div className="flex min-w-0 items-center gap-3">
          <Voltar padrao="/story" className="flex min-h-10 shrink-0 items-center text-[13px] font-semibold text-bordo" />
          <h1 className="truncate text-[20px] font-semibold tracking-tight text-ameixa lg:text-[24px]">Compartilhar</h1>
        </div>
        <span className="hidden text-xs text-cinza lg:block">Sua leitura, do seu jeito</span>
      </header>
      <div className="mb-4 lg:mb-6"><div role="radiogroup" aria-label="o que compartilhar" className="mx-auto flex w-full max-w-[370px] items-center justify-center gap-1 rounded-full bg-creme-quente p-1">
            {([["lendo", "Lendo"], ["terminei", "Terminei"], ["mes", "Meu mês"]] as const).map(([id, r]) => (
              <button key={id} type="button" role="radio" aria-checked={tipo === id} onClick={() => { setTipo(id); setChamada(null); setPropria(""); setPaginaMes(0); setModelo("editorial"); setPaletaId(paleta.id); }} className={`min-h-9 flex-1 whitespace-nowrap rounded-full px-3 text-[12px] sm:text-[13px] ${tipo === id ? "bg-creme font-semibold text-bordo shadow-sm" : "text-cinza"}`}>
                {r}
              </button>
            ))}
          </div></div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,390px)] lg:items-start lg:gap-6">
        <section className="min-w-0 lg:sticky lg:top-[calc(var(--topo)+20px)]" aria-label="Prévia da arte">
          <div className="overflow-hidden rounded-2xl border border-linha bg-creme-quente">
            <div className="flex items-center justify-between gap-2 border-b border-linha px-4 py-2.5">
              <span className="text-xs font-medium text-tinta-suave">Prévia</span>
              <span className="text-[11px] text-cinza">{adesivoSolto ? "PNG transparente" : FORMATOS.find(f => f.id === formato)?.px}</span>
            </div>
            <div ref={areaPrevia} className="flex min-w-0 items-center justify-center overflow-hidden px-4 py-4 lg:py-5" style={{ minHeight: adesivoSolto ? 160 : undefined, backgroundImage: adesivoSolto ? "conic-gradient(#D9D2C8 25%, #EEE8DF 0 50%, #D9D2C8 0 75%, #EEE8DF 0)" : undefined, backgroundSize: adesivoSolto ? "18px 18px" : undefined }}>
              {vazio ? <div className="flex min-h-48 max-w-[260px] items-center justify-center text-center text-[13px] text-cinza">
                {tipo === "lendo" ? "Você não tem uma leitura em andamento." : tipo === "terminei" ? "Nenhum livro concluído com data." : "Não há registros para este modelo no mês selecionado."}
              </div> : <div style={{ width: 360 * escala, height: alto * escala }} className={adesivoSolto ? "" : "shrink-0 shadow-[0_12px_24px_-10px_rgba(43,20,32,.32)]"}>
                <div style={{ width: 360, height: alto, transform: `scale(${escala})`, transformOrigin: "top left" }}>
                  <Peca ref={quadro} modelo={modelo} c={conteudo} formato={formato} paleta={paleta} />
                </div>
              </div>}
            </div>
            <div className="border-t border-linha bg-creme px-3 py-2">{!adesivoSolto ? <div role="radiogroup" aria-label="formato" className="flex flex-wrap justify-center gap-1.5">
            {FORMATOS.map((f) => (
              <button key={f.id} type="button" role="radio" aria-checked={formato === f.id} onClick={() => (setFormato(f.id), setPaginaMes(0))} className={`min-h-8 rounded-full px-3 text-[11px] font-medium ${formato === f.id ? "bg-creme text-bordo shadow-sm" : "text-cinza"}`}>
                {f.nome}
                <span className="hidden">{f.px}</span>
              </button>
            ))}
          </div> : <p className="text-center text-xs text-cinza">PNG transparente · 1080 × 420</p>}
          {totalPaginasMes > 1 ? <div className="mt-1 flex items-center justify-center gap-3">
            <button type="button" aria-label="Página anterior" disabled={paginaVisivel === 0} onClick={() => setPaginaMes(paginaVisivel - 1)} className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30">‹</button>
            <span className="text-xs text-cinza">Página {paginaVisivel + 1} de {totalPaginasMes}</span>
            <button type="button" aria-label="Próxima página" disabled={paginaVisivel + 1 >= totalPaginasMes} onClick={() => setPaginaMes(paginaVisivel + 1)} className="grid size-9 place-items-center rounded-full border border-linha text-bordo disabled:opacity-30">›</button>
          </div> : null}</div>
          </div>
          <div className="mt-3"><div className="flex gap-2">
            {podeCompartilhar ? (
              <button type="button" onClick={() => gerar("compartilhar")} disabled={gerando || vazio} className="flex h-11 flex-1 items-center justify-center rounded-full bg-bordo text-[14px] font-semibold text-creme disabled:opacity-45">
                {gerando ? "gerando…" : "Compartilhar"}
              </button>
            ) : null}
            <button type="button" onClick={() => gerar("salvar")} disabled={gerando || vazio} className={`flex h-11 flex-1 items-center justify-center rounded-full text-[14px] font-semibold disabled:opacity-45 ${podeCompartilhar ? "border border-bege text-ameixa" : "bg-bordo text-creme"}`}>
              {gerando && !podeCompartilhar ? "gerando…" : "Salvar imagem"}
            </button>
          </div>
          {aviso ? <p className="text-[13px] text-cinza">{aviso}</p> : null}</div>
        </section>
        <section className="min-w-0 space-y-4 rounded-2xl border border-linha bg-creme p-4 lg:p-5" aria-label="Personalizar arte">
          <div className="border-b border-linha pb-4">{tipo !== "mes" && opcoesLivro.length ? (
            <label className="block min-w-0">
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
            <label className="block min-w-0">
              <span className={rotulo}>Mês</span>
              <select value={mesSel} onChange={(ev) => (setMesSel(ev.target.value), setPaginaMes(0))} className={select}>
                {[...new Set([mesSel, ...meses])].sort().reverse().map((m) => (
                  <option key={m} value={m}>
                    {MESES[Number(m.slice(5, 7)) - 1]} de {m.slice(0, 4)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}</div>
          <div>
            <div className="mb-3 flex items-center justify-between"><h2 className="text-[14px] font-semibold text-ameixa">Modelo</h2><span className="text-[11px] text-cinza">{modelos.length} opções</span></div>
            <div className={`grid gap-2 sm:gap-3 ${tipo === "mes" ? "grid-cols-3" : "grid-cols-2"}`}>
              {modelos.map((m) => {
                const p = m.paletas.find(c => c.id === paleta.id) ?? m.paletas[0];
                return (
                  <button key={m.id} type="button" aria-pressed={modelo === m.id} onClick={() => { setModelo(m.id); setPaletaId(paleta.id); setPaginaMes(0); if (tipo === "mes") setMostrar(v => ({ ...v, mesTitulo: m.id === "exlibris", mesAutor: m.id === "exlibris" })); }} className={`min-w-0 rounded-xl border p-1.5 pb-2 text-center transition-colors ${modelo === m.id ? "border-bordo bg-creme-quente" : "border-linha bg-creme hover:border-bege"}`}>
                    <div aria-hidden="true" className="relative mx-auto h-[112px] w-[63px] max-w-full overflow-hidden rounded-[3px]" style={{ background: tipo !== "mes" && m.id === "contracapa" ? "#E9E4DE" : p.fundo }}>
                      {(tipo === "mes" ? m.id !== "editorial" ? Object.keys(calendario).length > 0 || doMes.length > 0 : doMes.length > 0 : !vazio) ? <div className="pointer-events-none absolute left-0 top-0 h-full w-full" ><div style={{ transform: "scale(0.175)", transformOrigin: "top left", width: 360, marginTop: tipo !== "mes" && m.id === "contracapa" && !foto ? 44 : 0 }}><Peca modelo={m.id} c={tipo === "mes" ? { ...conteudo, paginaMes: 0, mostrarTitulo: m.id === modelo ? conteudo.mostrarTitulo : m.id === "exlibris", mostrarAutor: m.id === modelo ? conteudo.mostrarAutor : m.id === "exlibris" } : { ...conteudo, foto: m.id === "exlibris" || m.id === "contracapa" ? foto : undefined, mostrarTitulo: m.id === modelo ? conteudo.mostrarTitulo : m.id !== "editorial", dados: m.id === "memorias" ? comValor.map(d=>({rotulo:d.rotulo,valor:d.valor!})) : [], trecho: m.id === "memorias" ? conteudo.trecho : undefined }} formato="story" paleta={p} /></div></div> : null}
                    </div>
                    <span className="mt-2 block min-h-[28px] text-[10px] font-medium leading-tight text-ameixa sm:text-[11px]">{m.nome}</span>
                  </button>
                );
              })}
            </div>
          </div>
          {podeFoto ? <div className="rounded-xl border border-linha p-3">
            <p className={rotulo}>Foto de fundo</p>
            <input ref={entradaFoto} id="foto-story" type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(ev) => {
              const arquivo = ev.target.files?.[0];
              ev.target.value = "";
              if (!arquivo) return;
              if (arquivo.size > 25 * 1024 * 1024) { setAviso("Escolha uma foto de até 25 MB."); return; }
              const leitor = new FileReader();
              leitor.onload = () => {
                const imagem = new Image();
                imagem.onload = () => {
                  const fator = Math.min(1, 1920 / Math.max(imagem.width, imagem.height));
                  const canvas = document.createElement("canvas");
                  canvas.width = Math.max(1, Math.round(imagem.width * fator));
                  canvas.height = Math.max(1, Math.round(imagem.height * fator));
                  const ctx = canvas.getContext("2d");
                  if (!ctx) { setFoto(String(leitor.result)); return; }
                  ctx.fillStyle = "#F8F2EB";
                  ctx.fillRect(0, 0, canvas.width, canvas.height);
                  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
                  setFoto(canvas.toDataURL("image/jpeg", .91)); setFotoZoom(1); setFotoX(50); setFotoY(50); setAviso(null);
                };
                imagem.onerror = () => setAviso("Não foi possível abrir essa foto. Tente uma imagem JPG ou PNG.");
                imagem.src = String(leitor.result);
              };
              leitor.onerror = () => setAviso("Não foi possível abrir a foto.");
              leitor.readAsDataURL(arquivo);
            }} />
            <div className="flex items-center gap-3">
              {foto ? <img src={foto} alt="Sua foto selecionada" className="size-12 shrink-0 rounded-md object-cover"/> : <div aria-hidden className="grid size-12 shrink-0 place-items-center rounded-md border border-dashed border-bege text-cinza"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m3 17 5-5 4 4 3-3 6 6"/></svg></div>}
              <div className="min-w-0 flex-1">
                <button type="button" onClick={() => entradaFoto.current?.click()} className="min-h-9 rounded-full border border-linha px-3 text-xs font-semibold text-bordo hover:bg-creme-quente">{foto ? "Trocar foto" : "Adicionar foto da galeria"}</button>
                <p className="mt-1 text-[10px] text-cinza">A foto fica apenas no seu dispositivo.</p>
              </div>
              {foto ? <button type="button" aria-label="Remover foto" onClick={() => setFoto(undefined)} className="grid size-9 shrink-0 place-items-center rounded-full text-cinza hover:bg-creme-quente">×</button> : null}
            </div>
          </div> : null}
          {podeFoto && foto ? <div className="space-y-3 rounded-xl border border-linha p-3">
            <p className={rotulo}>Enquadramento da foto</p>
            {([{nome:"Zoom",valor:fotoZoom,min:1,max:3,step:.05,set:setFotoZoom},{nome:"Horizontal",valor:fotoX,min:0,max:100,step:1,set:setFotoX},{nome:"Vertical",valor:fotoY,min:0,max:100,step:1,set:setFotoY}] as const).map(a=><label key={a.nome} className="block text-xs text-cinza"><span className="flex justify-between"><span>{a.nome}</span><span>{Math.round(a.nome==="Zoom"?a.valor*100:a.valor)}%</span></span><input type="range" min={a.min} max={a.max} step={a.step} value={a.valor} onChange={ev=>a.set(Number(ev.target.value))} className="mt-1 w-full accent-bordo"/></label>)}
            {adesivo?<label className="block text-xs text-cinza">Tamanho do adesivo<input type="range" min={.45} max={1} step={.05} value={tamanhoAdesivo} onChange={ev=>setTamanhoAdesivo(Number(ev.target.value))} className="mt-1 w-full accent-bordo"/></label>:null}
          </div>:null}
          {(fotografico || adesivo && foto)?<div className="space-y-2">
            <p className={rotulo}>{adesivo?"Posição do adesivo":"Posição do texto"}</p>
            <div className="grid w-[126px] grid-cols-3 gap-1 rounded-lg border border-linha p-1" role="group" aria-label="Posição na arte">
              {["Superior esquerdo","Superior central","Superior direito","Centro esquerdo","Centro","Centro direito","Inferior esquerdo","Inferior central","Inferior direito"].map((n,i)=><button key={n} type="button" aria-label={n} title={n} aria-pressed={posicaoArte===i} onClick={()=>setPosicaoArte(i)} className={`grid h-9 place-items-center rounded-md ${posicaoArte===i?"bg-bordo text-creme":"bg-creme-quente text-cinza"}`}><span className="size-2 rounded-full bg-current"/></button>)}
            </div>
            {fotografico&&foto?<div className="flex gap-2"><button type="button" className={chip(textoFoto==="claro")} onClick={()=>setTextoFoto("claro")}>Texto claro</button><button type="button" className={chip(textoFoto==="escuro")} onClick={()=>setTextoFoto("escuro")}>Texto escuro</button></div>:null}
          </div>:null}
          <div>
            <span className={rotulo}>{adesivo ? "Cor do adesivo" : "Cor do fundo"}</span>
            <div className="flex flex-wrap gap-2">
              {infoModelo.paletas.map((p) => (
                <button key={p.id} type="button" aria-pressed={paleta.id === p.id} aria-label={p.nome} title={p.nome} onClick={() => setPaletaId(p.id)} className={`flex min-h-10 items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] ${paleta.id === p.id ? "border-bordo text-bordo" : "border-linha text-ameixa"}`}>
                  <span aria-hidden className="flex overflow-hidden rounded-full border border-black/10">
                    {[p.fundo, p.destaque].map((c, i) => (
                      <span key={i} className="block size-4" style={{ background: c }} />
                    ))}
                  </span>
                  {p.nome}
                </button>
              ))}
            </div>
          </div>
          {tipo === "mes" && modelo === "exlibris" && doMes.length ? <label className="block">
            <span className={rotulo}>Destaque do mês</span>
            <select value={favoritoDoMes?.id ?? ""} onChange={ev => setFavoritosArte(v => ({ ...v, [mesSel]: ev.target.value }))} className={select}>
              <option value="">Mais bem avaliado (automático)</option>
              {[...new Map(doMes.map(l => [l.id,l])).values()].map(l => <option key={l.id} value={l.id}>{l.titulo}</option>)}
            </select>
          </label> : null}
          <details className="rounded-xl border border-linha">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-[13px] font-semibold text-ameixa [&::-webkit-details-marker]:hidden">Personalizar texto <span aria-hidden className="text-cinza">⌄</span></summary>
            <div className="border-t border-linha p-3"><div>
            <span className={rotulo}>Título da arte</span>
            <div className="flex flex-wrap gap-2">
              {CHAMADAS[tipo].map((f) => (
                <button key={f} type="button" aria-pressed={!propria && frase === f} onClick={() => (setChamada(f), setPropria(""))} className={chip(!propria && frase === f)}>
                  {f}
                </button>
              ))}
            </div>
            <input value={propria} onChange={(ev) => setPropria(ev.target.value.slice(0, 48))} placeholder="Escreva um título personalizado" className={`${select} mt-2`} />
          </div></div>
          </details>
          <details className="rounded-xl border border-linha">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-[13px] font-semibold text-ameixa [&::-webkit-details-marker]:hidden">Informações da leitura <span aria-hidden className="text-cinza">⌄</span></summary>
            <div className="border-t border-linha p-3"><div>
            <span className={rotulo}>Informações visíveis</span>
            <div className="flex flex-wrap gap-2">
              {tipo !== "mes" ? interruptor("chamada","Título da arte") : null}
              {interruptor("logo","Logo")}
              {tipo !== "mes" ? [...(fotografico && foto ? [] : [interruptor("capa", "capa")]), interruptor("titulo", "título"), interruptor("autor", "autoria")] : fotografico && foto ? null : interruptor("capa", "capas")}
              {tipo === "mes" && modelo !== "contracapa" && !fotografico ? [
                <button key="mesTitulo" type="button" aria-pressed={conteudo.mostrarTitulo} onClick={() => setMostrar(v => ({ ...v, mesTitulo: !conteudo.mostrarTitulo }))} className={chip(conteudo.mostrarTitulo)}>{conteudo.mostrarTitulo ? "✓ " : ""}Títulos</button>,
                <button key="mesAutor" type="button" aria-pressed={conteudo.mostrarAutor} onClick={() => setMostrar(v => ({ ...v, mesAutor: !conteudo.mostrarAutor }))} className={chip(conteudo.mostrarAutor)}>{conteudo.mostrarAutor ? "✓ " : ""}Autores</button>,
                interruptor("mesNotas", "Avaliações")
              ] : null}
              {tipo === "mes" && modelo === "exlibris" && destaqueDoMes ? interruptor("mesFavorito", "Destaque do mês") : null}
              {temNota ? interruptor("nota", "avaliação") : null}
              {temProgresso ? interruptor("progresso", "progresso") : null}
              {comValor.filter((d) => tipo === "mes" || completo).map((d) => interruptor(d.id, d.rotulo))}
              {completo && temCitacao && !(tipo === "terminei" && temResenha && on("resenha")) ? interruptor("citacao", "citação favorita") : null}
              {completo && tipo === "terminei" && temResenha && (tipo === "terminei" || !(temCitacao && on("citacao"))) ? interruptor("resenha", "trecho da resenha") : null}
              {usuario ? (
                <button type="button" aria-pressed={on("leitor")} onClick={() => setMostrar((m) => ({ ...m, [`${tipo}:${modelo}:leitor`]: !on("leitor") }))} className={chip(on("leitor"))}>
                  {on("leitor") ? "✓ " : ""}@{usuario}
                </button>
              ) : null}
            </div>
            <p className="mt-2 text-[11px] text-cinza">Só aparecem informações que existem no seu registro. Seu @ fica de fora, a menos que você ligue.</p>
          </div></div>
          </details>
        </section>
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

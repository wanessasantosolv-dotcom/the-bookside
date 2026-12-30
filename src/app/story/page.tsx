"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, type ChangeEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { CapaLivro } from "@/components/CapaLivro";
import { Acoes } from "@/components/compartilhar/Acoes";
import { Editor, type Aba } from "@/components/compartilhar/Editor";
import { EscolherLivro, EscolherMes, type MesParaEscolher } from "@/components/compartilhar/Escolher";
import { useImagem } from "@/components/compartilhar/Imagem";
import { Miniatura } from "@/components/compartilhar/Miniatura";
import { ArteLeitura, ehAdesivo, favoritoDo, fundoInicial, ligadosNo, LIMITE_TEXTO, LUGAR, MODELOS, olharDe, type Dados, type Fundo, type IdModelo, type Item, type Lugar, type Mes, type Tipo } from "@/components/compartilhar/Modelos";
import type { Formato } from "@/components/compartilhar/Painel";
import type { Modo } from "@/components/compartilhar/paletas";
import { EscolhaOcultos, PerguntaOcultos, useContarOcultos } from "@/components/livro/ContarOcultos";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Alternar } from "@/components/ui/Alternar";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { corDoLivro } from "@/lib/cores";
import { useCores } from "@/lib/corDaCapa";
import { prepararFoto, type FotoDaArte } from "@/lib/foto-da-arte";
import { MESES } from "@/lib/jornada";
import { leiturasConcluidas } from "@/lib/leituras";
import { useModoEscuro } from "@/lib/modo-escuro";
import { useVoltar } from "@/lib/navegacao";
import { diasDeLeitura, mesDoReview, numero, paginasDoLivro } from "@/lib/numeros";
import { visiveis } from "@/lib/ocultos";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { progressoParaCompartilhar } from "@/lib/progresso-modelo";
import { tituloLimpo } from "@/lib/titulo-limpo";

/*
 * Compartilhar: abre pronto, com os modelos preenchidos; dá para mandar no primeiro toque.
 * "trocar" escolhe outro livro ou mês e "editar" abre a arte grande, com modelo, fundo e o que aparece.
 */

const TIPOS: { id: Tipo; nome: string }[] = [{ id: "lendo", nome: "lendo" }, { id: "terminei", nome: "lido" }, { id: "mes", nome: "meu mês" }];
const chaveMes = (a: number, m: number) => `${a}-${String(m + 1).padStart(2, "0")}`;
const PRIMEIRO: Record<Tipo, IdModelo> = { lendo: "capa", terminei: "capa", mes: "capas" };

function Compartilhar() {
  const params = useSearchParams();
  const router = useRouter();
  const { href: voltar } = useVoltar("/numeros");
  const todos = usePerfil((s) => s.livros);
  const usuario = usePerfil((s) => s.usuario);
  const noEscuro = useModoEscuro();
  // o que é oculto não vira cartão para compartilhar
  const livros = useMemo(() => visiveis(todos), [todos]);
  // nos números do mês, a pessoa escolhe se os ocultos contam
  const { livros: paraContar, temOcultos, contar: contarOcultos, perguntar } = useContarOcultos(todos);
  const pedido = params.get("tipo") as Tipo | null;
  const [tipo, setTipo] = useState<Tipo>(TIPOS.some((t) => t.id === pedido) ? pedido! : "mes");
  const [livroId, setLivroId] = useState(params.get("livro") ?? "");
  const [tela, setTela] = useState<"folha" | "trocar" | "editar">("folha");
  const [aba, setAba] = useState<Aba>("modelo");
  const [escolhidos, setEscolhidos] = useState<Partial<Record<Tipo, IdModelo>>>({});
  const [fundos, setFundos] = useState<Partial<Record<IdModelo, Fundo>>>({});
  const [modo, setModo] = useState<Modo>("claro");
  const [ligados, setLigados] = useState<Record<string, Item[]>>({});
  const [formato, setFormato] = useState<Formato>("story");
  const [lugar, setLugar] = useState<Lugar>(LUGAR);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [foto, setFoto] = useState<FotoDaArte>();
  const [versaoFoto, setVersaoFoto] = useState(0);
  const [posicao, setPosicao] = useState(50);
  const [avisoFoto, setAvisoFoto] = useState("");
  const entrada = useRef<HTMLInputElement>(null);

  const concluidas = useMemo(() => leiturasConcluidas(livros).filter((l) => l.lidoEm), [livros]);
  const lidos = useMemo(() => livros.filter((l) => l.status === "lido").sort((a, b) => (b.lidoEm ?? "").localeCompare(a.lidoEm ?? "")), [livros]);
  const opcoes = tipo === "lendo" ? livros.filter((l) => l.status === "lendo") : tipo === "terminei" ? lidos : [];
  const livro = opcoes.find((l) => l.id === livroId) ?? opcoes[0];

  // o mês em andamento entra sempre, marcado como "até agora" até o diário dele abrir
  const hoje = new Date();
  const review = mesDoReview(hoje);
  const atual = chaveMes(hoje.getFullYear(), hoje.getMonth());
  const aberto = review ? chaveMes(review.ano, review.mes) : null;
  const meses = [...new Set(concluidas.filter((l) => !l.lidoSoAno).map((l) => l.lidoEm!.slice(0, 7)))].filter((m) => m <= atual || m === aberto).sort().reverse();
  const [mesSel, setMesSel] = useState(params.get("mes") ?? "");
  const chave = meses.includes(mesSel) ? mesSel : meses[0];

  const mes = useMemo<Mes | undefined>(() => {
    if (tipo !== "mes" || !chave) return undefined;
    const doMes = concluidas.filter((l) => !l.lidoSoAno && l.lidoEm!.startsWith(chave)).sort((a, b) => a.lidoEm!.localeCompare(b.lidoEm!));
    const contados = leiturasConcluidas(paraContar).filter((l) => !l.lidoSoAno && l.lidoEm?.startsWith(chave));
    const paginas = contados.map(paginasDoLivro).filter((x): x is number => !!x);
    const notas = contados.map((l) => l.nota).filter((x): x is number => !!x);
    return {
      parcial: chave === atual && chave !== aberto, ano: Number(chave.slice(0, 4)), numero: Number(chave.slice(5, 7)), nome: MESES[Number(chave.slice(5, 7)) - 1].toLowerCase(), livros: doMes, total: contados.length,
      paginas: paginas.length ? `${paginas.length < contados.length ? "≥ " : ""}${numero(paginas.reduce((a, b) => a + b, 0))}` : "",
      media: notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "",
    };
    // o mês em andamento só muda na virada do dia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, chave, concluidas, paraContar]);

  const listaDeMeses = useMemo<MesParaEscolher[]>(() => {
    if (tipo !== "mes") return [];
    const contados = leiturasConcluidas(paraContar).filter((l) => l.lidoEm && !l.lidoSoAno);
    return meses.map((m) => ({
      chave: m, ano: m.slice(0, 4), nome: MESES[Number(m.slice(5, 7)) - 1].toLowerCase(), parcial: m === atual && m !== aberto,
      livros: concluidas.filter((l) => !l.lidoSoAno && l.lidoEm!.startsWith(m)), total: contados.filter((l) => l.lidoEm!.startsWith(m)).length,
    }));
    // os meses saem das mesmas leituras
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tipo, concluidas, paraContar, atual, aberto]);

  const favorito = favoritoDo(mes);
  const daCapa: LivroSalvo | undefined = livro ?? favorito ?? mes?.livros[0];
  const cores = useCores(daCapa?.capa);
  const dias = livro ? diasDeLeitura(livro) : null;
  // páginas, capítulos ou tempo de áudio: o que a pessoa registrou
  const progresso = tipo === "lendo" && livro ? progressoParaCompartilhar(livro) : {};
  const trechos = [...new Set([livro?.citacao, ...(livro?.trechos ?? []).map((t) => t.texto)].map((t) => t?.trim()).filter((t): t is string => !!t))];
  const resenha = livro ? (textos[`r-${livro.id}`] ?? livro.resenha ?? "") : "";
  const trecho = livro ? (textos[`t-${livro.id}`] ?? trechos[0] ?? "") : "";

  // modelo sem o que mostrar não entra: nota sem nota, favorito sem nenhuma nota
  const modelos = MODELOS[tipo].filter(([m]) => (m !== "nota" || !!livro?.nota) && (m !== "favorito" || !!favorito));
  const pedidoDeModelo = escolhidos[tipo] ?? (foto ? "foto" : PRIMEIRO[tipo]);
  const modelo = modelos.some(([m]) => m === pedidoDeModelo) ? pedidoDeModelo : PRIMEIRO[tipo];
  const setModelo = (m: IdModelo) => setEscolhidos((e) => ({ ...e, [tipo]: m }));
  const fundoDo = (m: IdModelo): Fundo => (m === "adesivo" || m === "semfundo" ? fundoInicial(m) : fundos[m] ?? fundoInicial(m));
  const fundo = fundoDo(modelo);
  const mostraNo = (m: IdModelo) => ligados[`${tipo}-${m}`] ?? ligadosNo(tipo, m);
  const mostra = mostraNo(modelo);

  const dados: Dados = {
    livro, progresso: progresso.pct, pagina: progresso.texto, resenha, trecho, foto, posicao, mes,
    dias: dias ? `${dias} ${dias === 1 ? "dia" : "dias"}` : undefined,
    paginas: livro?.paginas ? `${livro.paginas} páginas` : undefined,
    arroba: usuario || undefined,
  };
  const vazio = tipo === "mes" ? !mes?.livros.length : !livro;
  const pedirFoto = () => entrada.current?.click();
  const escrever = () => { setAba("mostrar"); setTela("editar"); };
  const usaTrecho = modelo === "trecho" || ((modelo === "foto" || modelo === "adesivo") && tipo !== "mes" && mostra.includes("trecho"));
  const impedido = fundo.tipo === "foto" && !foto ? { rotulo: "escolher a foto", resolver: pedirFoto }
    : modelo === "resenha" && !resenha.trim() ? { rotulo: "escrever a resenha", resolver: escrever }
    : modelo === "trecho" && !trecho.trim() ? { rotulo: "escrever o trecho", resolver: escrever } : undefined;

  const parado = vazio || (tipo === "mes" && perguntar);
  const imagem = useImagem({
    chave: [tipo, modelo, chave, livro?.id, livro?.atualizadoEm, mes?.total, progresso.pct, progresso.texto, modo, formato, JSON.stringify(fundo), cores, mostra.join(), modelo === "resenha" ? resenha : "", usaTrecho ? trecho : "", fundo.tipo === "foto" ? `${versaoFoto}-${posicao}` : "", modelo === "foto" ? JSON.stringify(lugar) : ""].join("|"),
    nome: `${tipo === "mes" ? chave : tipo}-${modelo}${ehAdesivo(modelo) ? "" : `-${formato}`}`,
    impedido: parado || !!impedido,
    nitidez: ehAdesivo(modelo) ? 4 : 3,
  });
  const arte = (m: IdModelo, f: Formato = formato) => <ArteLeitura modelo={m} d={dados} modo={modo} fundo={fundoDo(m)} cores={cores} mostra={mostraNo(m)} formato={f} lugar={lugar} />;

  async function receberFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    try {
      setFoto(await prepararFoto(arquivo));
      setVersaoFoto((v) => v + 1);
      setPosicao(50);
      setAvisoFoto("");
      if (!ehAdesivo(modelo)) setFundos((x) => ({ ...x, [modelo]: { tipo: "foto" } }));
    } catch {
      setAvisoFoto("não deu para abrir essa foto. tente uma imagem JPG ou PNG.");
    }
  }

  const campoDeTexto = !livro ? null : modelo === "resenha" ? (
    <label className="mt-3 block text-[13px] font-semibold">a resenha na arte
      <textarea rows={3} value={resenha} onChange={(e) => setTextos((t) => ({ ...t, [`r-${livro.id}`]: e.target.value }))} className="mt-1 block w-full rounded-2xl bg-papel px-4 py-3 text-[16px] font-normal outline-none focus:outline-2 focus:outline-bordo" />
      <span className="mt-1 block text-[12px] font-normal text-cinza">{livro.resenhaSpoiler ? "sua resenha está marcada com spoiler. " : ""}cabem {LIMITE_TEXTO} letras. mudar aqui não altera a sua resenha.</span>
    </label>
  ) : usaTrecho ? (
    <div className="mt-3">
      <label className="block text-[13px] font-semibold">o trecho na arte
        <textarea rows={3} value={trecho} placeholder="escreva o trecho" onChange={(e) => setTextos((t) => ({ ...t, [`t-${livro.id}`]: e.target.value }))} className="mt-1 block w-full rounded-2xl bg-papel px-4 py-3 text-[16px] font-normal outline-none focus:outline-2 focus:outline-bordo" />
      </label>
      {trechos.length > 1 ? <button type="button" onClick={() => setTextos((t) => ({ ...t, [`t-${livro.id}`]: trechos[(trechos.indexOf(trecho) + 1) % trechos.length] }))} className="min-h-11 text-[13px] font-semibold text-bordo">outro trecho marcado</button> : null}
    </div>
  ) : null;

  const olhar = olharDe({ tipo: "capa" }, noEscuro ? "escuro" : "claro", cores);
  return (
    <div data-topo-proprio data-rodape-acao data-sem-mais className="fixed inset-0 z-[60] font-sans text-ameixa lg:grid lg:place-items-center lg:p-6" style={{ background: olhar.css }}>
      <h1 className="sr-only">compartilhar</h1>
      <input ref={entrada} type="file" accept="image/*" tabIndex={-1} aria-label="foto de fundo" className="sr-only" onChange={receberFoto} />
      {tela === "editar" && !parado ? (
        <div className="h-full w-full overflow-hidden lg:max-h-[900px] lg:max-w-[460px] lg:rounded-[34px]">
          <Editor tipo={tipo} modelos={modelos} modelo={modelo} setModelo={setModelo} aba={aba} setAba={setAba} fundo={fundo} setFundo={(f) => setFundos((x) => ({ ...x, [modelo]: f }))} modo={modo} setModo={setModo} mostra={mostra} setMostra={(i) => setLigados((x) => ({ ...x, [`${tipo}-${modelo}`]: i }))} formato={formato} setFormato={setFormato} lugar={lugar} setLugar={setLugar} temFoto={!!foto} pedirFoto={pedirFoto} posicao={posicao} setPosicao={setPosicao} livroDaCapa={daCapa} cores={cores} texto={campoDeTexto} arte={arte} imagem={imagem} impedido={impedido} aoVoltar={() => setTela("folha")} />
        </div>
      ) : <>
        <div aria-hidden onClick={() => router.push(voltar)} className="absolute inset-0" />
        <button type="button" aria-label="fechar" onClick={() => router.push(voltar)} className="absolute top-[max(16px,env(safe-area-inset-top))] left-4 grid size-11 place-items-center rounded-full bg-black/10 lg:top-6 lg:left-6" style={{ color: olhar.texto }}><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
        {daCapa && tela === "folha" ? <CapaLivro titulo={tituloLimpo(daCapa.titulo)} capa={daCapa.capa} cor={corDoLivro(daCapa.id)} className="pointer-events-none !absolute top-[max(56px,calc((100dvh-590px)/2-70px))] left-1/2 hidden w-[112px] -translate-x-1/2 [@media(min-height:780px)]:block lg:!hidden" /> : null}
        <section aria-label="compartilhar" className="absolute inset-x-0 bottom-0 max-h-[calc(100dvh-72px)] overflow-y-auto rounded-t-[34px] bg-creme-quente px-5 pt-5 pb-[max(20px,env(safe-area-inset-bottom))] [scrollbar-width:none] lg:relative lg:inset-auto lg:max-h-full lg:w-full lg:max-w-[480px] lg:rounded-[34px] lg:p-7">
          {tela === "trocar" ? (tipo === "mes"
            ? <EscolherMes meses={listaDeMeses} atual={chave} aoVoltar={() => setTela("folha")} aoEscolher={(m) => { setMesSel(m); setTela("folha"); }} />
            : <EscolherLivro livros={opcoes} atual={livro?.id} aoVoltar={() => setTela("folha")} aoEscolher={(id) => { setLivroId(id); setTela("folha"); }} />
          ) : <>
            <Alternar rotulo="o que compartilhar" valor={tipo} aoMudar={setTipo} opcoes={TIPOS} />
            {tipo === "mes" && perguntar ? <PerguntaOcultos className="mt-4" /> : vazio ? (
              <p className="py-14 text-center text-[15px] text-cinza">{tipo === "lendo" ? "você não tem uma leitura em andamento." : tipo === "terminei" ? "nenhum livro concluído ainda." : "seu mês aparece aqui quando você terminar um livro."}</p>
            ) : <>
              <button type="button" onClick={() => setTela("trocar")} disabled={(tipo === "mes" ? meses : opcoes).length < 2} className="mt-3 flex min-h-12 w-full items-center gap-3 text-left">
                {daCapa ? <CapaLivro titulo={tituloLimpo(daCapa.titulo)} capa={daCapa.capa} cor={corDoLivro(daCapa.id)} className="w-[26px] flex-none [&>span:last-child]:hidden" /> : null}
                <b className="min-w-0 flex-1 truncate text-[15px] font-semibold">{mes ? `${mes.nome} de ${mes.ano}` : tituloLimpo(livro!.titulo)}</b>
                {(tipo === "mes" ? meses : opcoes).length > 1 ? <span className="flex flex-none items-center gap-1 text-[13px] font-semibold text-bordo">trocar<svg aria-hidden className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg></span> : null}
              </button>
              {tipo === "mes" && temOcultos && contarOcultos !== null ? <EscolhaOcultos contar={contarOcultos} className="text-center" /> : null}
              <div role="group" aria-label="modelos" className="-mx-5 mt-2 flex gap-3 overflow-x-auto px-5 py-1 [scrollbar-width:none] lg:-mx-7 lg:px-7">
                {modelos.map(([m, n]) => <Miniatura key={m} nome={m === "foto" && !foto ? "+ sua foto" : n} on={m === modelo} largura={120} adesivo={ehAdesivo(m)} vazado={ehAdesivo(m) || fundoDo(m).tipo === "nenhum"} letraClara={modo === "escuro" && m !== "adesivo" && fundoDo(m).tipo === "nenhum"} aoEscolher={() => { setModelo(m); if (fundoDo(m).tipo === "foto" && !foto) pedirFoto(); }}>{arte(m, "story")}</Miniatura>)}
              </div>
              <div className="mt-4"><Acoes imagem={imagem} adesivo={ehAdesivo(modelo)} impedido={impedido} aoEditar={() => { setAba("modelo"); setTela("editar"); }} /></div>
            </>}
          </>}
        </section>
      </>}
      {avisoFoto ? <p role="alert" className="absolute inset-x-6 top-20 z-20 mx-auto max-w-sm rounded-2xl bg-creme-quente px-4 py-3 text-center text-[14px] shadow-lg">{avisoFoto}</p> : null}
      {/* a arte em tamanho real, fora da vista: é dela que sai a imagem */}
      {parado ? null : <div aria-hidden inert className="pointer-events-none fixed top-0 -left-[2000px]"><ArteLeitura ref={imagem.ref} modelo={modelo} d={dados} modo={modo} fundo={fundo} cores={cores} mostra={mostra} formato={formato} lugar={lugar} /></div>}
    </div>
  );
}

export default function StoryPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="perfil">
      {hidratado ? (
        <Suspense fallback={<Carregamento className="min-h-[60vh]" texto="preparando para compartilhar…" />}>
          <Compartilhar />
        </Suspense>
      ) : null}
    </AppShell>
  );
}

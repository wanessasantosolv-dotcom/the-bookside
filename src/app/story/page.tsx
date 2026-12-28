"use client";

import { PerguntaOcultos, EscolhaOcultos, useContarOcultos } from "@/components/livro/ContarOcultos";
import { visiveis } from "@/lib/ocultos";
import { Carregamento } from "@/components/ui/EstadoVisual";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, type ChangeEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ArteLeitura, LIMITE_RESENHA, MODELOS, type Dados, type IdModelo, type Mes, type Tipo } from "@/components/compartilhar/Modelos";

import { Painel } from "@/components/compartilhar/Painel";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { useCorDaCapa } from "@/lib/corDaCapa";
import { MESES } from "@/lib/jornada";
import { leiturasConcluidas } from "@/lib/leituras";
import { progressoParaCompartilhar } from "@/lib/progresso-modelo";
import { diasDeLeitura, mesDoReview, numero, paginasDoLivro } from "@/lib/numeros";
import { usePerfil } from "@/lib/perfil-store";
import { tituloLimpo } from "@/lib/titulo-limpo";

const TIPOS: [Tipo, string][] = [["lendo", "lendo"], ["terminei", "lido"], ["mes", "meu mês"]];
const campo = "h-10 min-w-0 w-full rounded-xl border border-linha bg-creme-quente px-3 text-[13px] font-medium text-ameixa";
const chaveMes = (a: number, m: number) => `${a}-${String(m + 1).padStart(2, "0")}`;

/** abre a foto já no tamanho da arte, sem sair do aparelho */
async function prepararFoto(arquivo: File) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const f = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
    const tela = document.createElement("canvas");
    tela.width = Math.round(img.naturalWidth * f);
    tela.height = Math.round(img.naturalHeight * f);
    tela.getContext("2d")!.drawImage(img, 0, 0, tela.width, tela.height);
    return tela.toDataURL("image/jpeg", 0.9);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function Compartilhar() {
  const params = useSearchParams();
  const todos = usePerfil((s) => s.livros);
  // o que é oculto não vira cartão para compartilhar
  const livros = useMemo(() => visiveis(todos), [todos]);
  // nos números do mês, a pessoa escolhe se os ocultos contam
  const { livros: paraContar, temOcultos, contar: contarOcultos, perguntar } = useContarOcultos(todos);
  const pedido = params.get("tipo") as Tipo | null;
  const [tipo, setTipo] = useState<Tipo>(TIPOS.some(([t]) => t === pedido) ? pedido! : "mes");
  const [livroId, setLivroId] = useState(params.get("livro") ?? "");
  const [escolhidos, setEscolhidos] = useState<Partial<Record<Tipo, IdModelo>>>({});
  const [trechos, setTrechos] = useState<Record<string, string>>({});
  const [foto, setFoto] = useState<string>();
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
  }, [tipo, chave, concluidas, paraContar]);

  const corCapa = useCorDaCapa(livro?.capa);
  const dias = livro ? diasDeLeitura(livro) : null;
  // páginas, capítulos ou tempo de áudio: o que a pessoa registrou
  const progresso = tipo === "lendo" && livro ? progressoParaCompartilhar(livro) : {};
  const resenha = livro ? (trechos[livro.id] ?? livro.resenha ?? "") : "";

  const modelos = MODELOS[tipo];
  const modelo = modelos.find(([m]) => m === escolhidos[tipo])?.[0] ?? modelos[0][0];
  const escolher = (m: IdModelo) => setEscolhidos((e) => ({ ...e, [tipo]: m }));

  const dados: Dados = {
    livro, progresso: progresso.pct, resenha, foto, posicao, mes,
    pagina: progresso.texto,
    detalhe: [dias ? `em ${dias} ${dias === 1 ? "dia" : "dias"}` : "", livro?.paginas ? `${livro.paginas} páginas` : ""].filter(Boolean).join(", ") || undefined,
  };
  const vazio = tipo === "mes" ? !mes?.livros.length : !livro;
  const impedido = modelo === "foto" && !foto ? "Escolha uma foto" : modelo === "resenha" && !resenha.trim() ? "Escreva a resenha" : undefined;

  async function receberFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    try {
      setFoto(await prepararFoto(arquivo));
      setVersaoFoto((v) => v + 1);
      setPosicao(50);
      setAvisoFoto("");
    } catch {
      setAvisoFoto("Não deu para abrir essa foto. Tente uma imagem JPG ou PNG.");
    }
  }

  return (
    <div data-topo-proprio data-rodape-acao data-sem-mais className="mx-auto flex h-[calc(100dvh-var(--altura-menu,0px))] min-h-0 w-full max-w-[460px] flex-none flex-col px-4 pt-[max(8px,env(safe-area-inset-top))] pb-2 font-sans text-ameixa lg:h-[calc(100dvh-var(--altura-menu,0px)-76px)] lg:max-w-[760px] lg:pt-2">
      <header className="flex shrink-0 items-center justify-between gap-3">
        <Voltar padrao="/numeros" />
        <h1 className="text-[20px] font-bold tracking-[-.02em]">compartilhar</h1>
        <span aria-hidden className="w-14" />
      </header>
      <div role="tablist" aria-label="O que compartilhar" className="mt-1 flex shrink-0 rounded-full bg-[#ebe4d9] p-[3px]">
        {TIPOS.map(([t, n]) => <button key={t} type="button" role="tab" aria-selected={tipo === t} onClick={() => setTipo(t)} className={`min-h-9 flex-1 rounded-full text-[13.5px] font-bold ${tipo === t ? "bg-white text-bordo shadow-[0_2px_6px_-3px_rgba(0,0,0,.3)]" : "text-cinza"}`}>{n}</button>)}
      </div>
      <div className="mt-2 shrink-0">
        {tipo === "mes" ? <select aria-label="Mês" value={chave ?? ""} disabled={!meses.length} onChange={e=>setMesSel(e.target.value)} className={campo}>{meses.length ? meses.map(m=><option key={m} value={m}>{MESES[Number(m.slice(5,7))-1].toLowerCase()} de {m.slice(0,4)}</option>) : <option value="">Sem meses disponíveis</option>}</select> : <select aria-label="Livro" value={livro?.id ?? ""} disabled={!opcoes.length} onChange={e=>setLivroId(e.target.value)} className={campo}>{opcoes.length ? opcoes.map(l=><option key={l.id} value={l.id}>{tituloLimpo(l.titulo)}</option>) : <option value="">Nenhum livro</option>}</select>}
      </div>
      {tipo === "mes" && temOcultos && contarOcultos !== null ? <EscolhaOcultos contar={contarOcultos} className="mt-1 shrink-0 text-center" /> : null}
      {tipo === "mes" && perguntar ? (
        <PerguntaOcultos className="mt-4" />
      ) : vazio ? (
        <p className="py-16 text-center text-[15px] text-cinza">{tipo === "lendo" ? "Você não tem uma leitura em andamento." : tipo === "terminei" ? "Nenhum livro concluído ainda." : "Seu mês aparece aqui quando você terminar um livro."}</p>
      ) : (
        <>
          <Painel
            key={tipo}
            nome={tipo === "mes" ? `${chave}-${modelo}` : `${tipo}-${modelo}`}
            versao={[tipo, modelo, chave, livro?.id, livro?.atualizadoEm, progresso.pct, progresso.texto, modelo === "resenha" ? resenha : "", modelo === "foto" ? `${versaoFoto}-${posicao}` : ""].join("|")}
            naPagina
            compacto
            corInicial="neutro"
            corDaCapa={tipo === "mes" ? undefined : corCapa}
            impedido={impedido}
            // todos os modelos já preenchidos: é só passar para o lado e parar no que quiser
            slides={modelos.map(([m, n]) => ({ id: m, nome: n, adesivo: m === "adesivo" || m === "semfundo", semFundo: m === "semfundo", arte: ({ ref, pal, formato }) => <ArteLeitura ref={ref} modelo={m} d={dados} pal={pal} formato={formato} /> }))}
            atual={modelo}
            escolher={(id) => escolher(id as IdModelo)}
          >
            {modelo === "foto" ? (
              <div className="mt-1 space-y-2">
                <input ref={entrada} type="file" accept="image/*" tabIndex={-1} aria-label="Foto de fundo" className="sr-only" onChange={receberFoto} />
                <button type="button" onClick={() => entrada.current?.click()} className="h-11 w-full rounded-full border border-linha text-[15px] font-semibold text-bordo">{foto ? "Trocar foto" : "Escolher foto"}</button>
                {foto ? <label className="flex items-center gap-3 text-[15px] font-semibold">Posição<input type="range" min={0} max={100} value={posicao} onChange={(e) => setPosicao(Number(e.target.value))} className="h-11 flex-1 accent-bordo" /></label> : null}
                {avisoFoto ? <p role="alert" className="text-center text-[13px]">{avisoFoto}</p> : null}
              </div>
            ) : null}
            {modelo === "adesivo" || modelo === "semfundo" ? <p className="mx-auto max-w-[330px] text-center text-[13px] leading-snug text-cinza">Copie, abra um story no Instagram com a sua foto, toque em Aa e cole. Lá você muda o tamanho e o lugar.</p> : null}
            {modelo === "resenha" ? (
              <label className="mt-1 block text-[15px] font-semibold">
                Texto da arte
                <textarea rows={3} value={resenha} onChange={(e) => setTrechos((t) => ({ ...t, [livro!.id]: e.target.value }))} className="mt-1 block w-full rounded-xl border border-campo bg-creme-quente px-3 py-2 text-[16px] font-normal" />
                <span className="mt-1 block text-[12px] font-normal text-cinza">{livro!.resenhaSpoiler ? "Sua resenha está marcada com spoiler. Confira antes de postar. " : ""}Cabem até {LIMITE_RESENHA.story} letras no story e {LIMITE_RESENHA.post} no post. Mudar aqui não altera a sua resenha.</span>
              </label>
            ) : null}
          </Painel>
        </>
      )}
    </div>
  );
}

export default function StoryPage() {
  const hidratado = useHidratado();
  return (
    <AppShell aba="perfil">
      {hidratado ? (
        <Suspense fallback={<Carregamento className="min-h-[60vh]" texto="preparando seu story…"/>}>
          <Compartilhar />
        </Suspense>
      ) : null}
    </AppShell>
  );
}

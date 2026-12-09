"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useRef, useState, type ChangeEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { ArteLeitura, LIMITE_RESENHA, MODELOS, type Dados, type IdModelo, type Mes, type Tipo } from "@/components/compartilhar/Modelos";

/** um desenhinho para cada modelo, para eles se diferenciarem de longe */
const ICONE_MODELO: Record<IdModelo, string> = {
  minima: "M9 4h6v10H9zM8 18h8M10 21h4",
  estante: "M4 20h16M6 20V6h3v14M10 20V9h3v11M14.5 20l1.5-12 3 .5-1.5 11.5",
  resenha: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5",
  fim: "M5 17h.01M9 7v10M9 7h5M9 12h4M17 7v10",
  foto: "M4 7h3l2-2h6l2 2h3v12H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z",
  adesivo: "M5 4h14v9l-6 7H5zM13 20v-5a2 2 0 0 1 2-2h4",
  capas: "M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z",
  calendario: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01",
  estrelas: "m12 3 2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7Z",
};
import { Painel } from "@/components/compartilhar/Painel";
import { useHidratado } from "@/components/PerfilHidratacao";
import { Voltar } from "@/components/Voltar";
import { useCorDaCapa } from "@/lib/corDaCapa";
import { MESES } from "@/lib/jornada";
import { leiturasConcluidas, registrosUnicos } from "@/lib/leituras";
import { progressoParaCompartilhar } from "@/lib/progresso-modelo";
import { diasDeLeitura, mesDoReview, numero, paginasDoLivro } from "@/lib/numeros";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";

const TIPOS: [Tipo, string][] = [["lendo", "Lendo"], ["terminei", "Terminei"], ["mes", "Meu mês"]];
const campo = "h-11 w-full rounded-xl border border-linha bg-creme-quente px-3 text-[16px] font-medium text-ameixa";
const chaveMes = (a: number, m: number) => `${a}-${String(m + 1).padStart(2, "0")}`;

/** os dias do mês com leitura registrada: avanço de páginas, modo foco, começo e fim */
function diasDoMes(livros: LivroSalvo[], chave: string) {
  const dias = new Set<number>();
  const incluir = (dia?: string) => { if (dia?.startsWith(`${chave}-`)) dias.add(Number(dia.slice(8, 10))); };
  for (const l of registrosUnicos(livros)) {
    l.diasLeitura?.forEach(incluir);
    for (const s of l.sessoes ?? []) {
      const d = new Date(s.em);
      if (!Number.isNaN(d.getTime())) incluir(`${chaveMes(d.getFullYear(), d.getMonth())}-${String(d.getDate()).padStart(2, "0")}`);
    }
    for (const r of [l, ...(l.releituras ?? [])]) {
      incluir(r.iniciadoEm);
      if (!r.lidoSoAno && !r.lidoSoMes) incluir(r.lidoEm);
    }
  }
  return [...dias].sort((a, b) => a - b);
}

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
  const livros = usePerfil((s) => s.livros);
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

  // o mês em andamento só entra quando o diário dele abre (penúltimo dia do mês)
  const hoje = new Date();
  const review = mesDoReview(hoje);
  const atual = chaveMes(hoje.getFullYear(), hoje.getMonth());
  const aberto = review ? chaveMes(review.ano, review.mes) : null;
  const meses = [...new Set(concluidas.filter((l) => !l.lidoSoAno).map((l) => l.lidoEm!.slice(0, 7)))].filter((m) => m < atual || m === aberto).sort().reverse();
  const [mesSel, setMesSel] = useState(params.get("mes") ?? "");
  const chave = meses.includes(mesSel) ? mesSel : meses[0];

  const mes = useMemo<Mes | undefined>(() => {
    if (tipo !== "mes" || !chave) return undefined;
    const doMes = concluidas.filter((l) => !l.lidoSoAno && l.lidoEm!.startsWith(chave)).sort((a, b) => a.lidoEm!.localeCompare(b.lidoEm!));
    const paginas = doMes.map(paginasDoLivro).filter((x): x is number => !!x);
    const notas = doMes.map((l) => l.nota).filter((x): x is number => !!x);
    return {
      ano: Number(chave.slice(0, 4)), numero: Number(chave.slice(5, 7)), nome: MESES[Number(chave.slice(5, 7)) - 1].toLowerCase(), livros: doMes, dias: diasDoMes(livros, chave),
      paginas: paginas.length ? `${paginas.length < doMes.length ? "≥ " : ""}${numero(paginas.reduce((a, b) => a + b, 0))}` : "",
      media: notas.length ? (notas.reduce((a, b) => a + b, 0) / notas.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "",
    };
  }, [tipo, chave, concluidas, livros]);

  const corCapa = useCorDaCapa(livro?.capa);
  const dias = livro ? diasDeLeitura(livro) : null;
  const ano = livro?.lidoEm?.slice(0, 4);
  const doAno = ano ? concluidas.filter((l) => l.lidoEm!.startsWith(ano)).sort((a, b) => a.lidoEm!.localeCompare(b.lidoEm!)) : [];
  const ordem = livro ? doAno.findIndex((l) => l.id === livro.id && l.lidoEm === livro.lidoEm) + 1 : 0;
  // páginas, capítulos ou tempo de áudio: o que a pessoa registrou
  const progresso = tipo === "lendo" && livro ? progressoParaCompartilhar(livro) : {};
  const resenha = livro ? (trechos[livro.id] ?? livro.resenha ?? "") : "";

  const modelos = MODELOS[tipo];
  const modelo = modelos.find(([m]) => m === escolhidos[tipo])?.[0] ?? modelos[0][0];
  const escolher = (m: IdModelo) => setEscolhidos((e) => ({ ...e, [tipo]: m }));
  const passar = (d: 1 | -1) => escolher(modelos[(modelos.findIndex(([m]) => m === modelo) + d + modelos.length) % modelos.length][0]);

  const dados: Dados = {
    livro, progresso: progresso.pct, resenha, foto, posicao, mes,
    pagina: progresso.texto,
    detalhe: [dias ? `em ${dias} ${dias === 1 ? "dia" : "dias"}` : "", livro?.paginas ? `${livro.paginas} páginas` : ""].filter(Boolean).join(", ") || undefined,
    ordem: ordem && !livro!.lidoSoAno ? { numero: ordem, ano: Number(ano) } : undefined,
    vizinhos: (ordem ? doAno.slice(0, ordem - 1).reverse() : []).concat(lidos).filter((l, i, t) => l.id !== livro?.id && t.findIndex((x) => x.id === l.id) === i).slice(0, 14),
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
    <div data-rodape-acao className="mx-auto flex w-full max-w-[460px] flex-1 flex-col px-5 pt-2 pb-6 font-sans text-ameixa lg:pt-6">
      <header className="flex items-center justify-between gap-3">
        <Voltar padrao="/numeros" className="flex min-h-11 items-center text-[15px] font-semibold text-bordo" />
        <h1 className="text-[20px] font-bold tracking-[-.02em]">compartilhar</h1>
        <Link href={`/story/editor?tipo=${tipo}${livro ? `&livro=${encodeURIComponent(livro.id)}` : ""}${tipo === "mes" && chave ? `&mes=${chave}` : ""}`} className="flex min-h-11 items-center text-[15px] font-semibold text-bordo">mais ajustes</Link>
      </header>
      <div role="group" aria-label="O que compartilhar" className="mt-1 grid grid-cols-3 rounded-full bg-papel p-1">
        {TIPOS.map(([t, n]) => <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)} className={`h-10 rounded-full text-[15px] font-semibold ${tipo === t ? "bg-bordo text-creme-quente" : "text-tinta-suave"}`}>{n}</button>)}
      </div>
      {vazio ? (
        <p className="py-16 text-center text-[15px] text-cinza">{tipo === "lendo" ? "Você não tem uma leitura em andamento." : tipo === "terminei" ? "Nenhum livro concluído ainda." : "Seu mês aparece aqui quando ele terminar."}</p>
      ) : (
        <>
          <div className="my-2">
            {tipo === "mes" ? (
              <select aria-label="Mês" value={chave} onChange={(e) => setMesSel(e.target.value)} className={campo}>{meses.map((m) => <option key={m} value={m}>{MESES[Number(m.slice(5, 7)) - 1].toLowerCase()} de {m.slice(0, 4)}</option>)}</select>
            ) : (
              <select aria-label="Livro" value={livro!.id} onChange={(e) => setLivroId(e.target.value)} className={campo}>{opcoes.map((l) => <option key={l.id} value={l.id}>{l.titulo}</option>)}</select>
            )}
          </div>
          <Painel
            key={tipo}
            nome={tipo === "mes" ? `${chave}-${modelo}` : `${tipo}-${modelo}`}
            versao={[tipo, modelo, chave, livro?.id, livro?.atualizadoEm, progresso.pct, progresso.texto, modelo === "resenha" ? resenha : "", modelo === "foto" ? `${versaoFoto}-${posicao}` : ""].join("|")}
            naPagina
            // no celular a prévia diminui para os modelos e as cores caberem na tela
            escala={window.innerHeight < 860 ? 0.78 : 1}
            adesivo={modelo === "adesivo"}
            corInicial="neutro"
            corDaCapa={tipo === "mes" ? undefined : corCapa}
            impedido={impedido}
            arrastar={passar}
            arte={({ ref, pal, formato }) => <ArteLeitura ref={ref} modelo={modelo} d={dados} pal={pal} formato={formato} />}
            topo={
              // os modelos em cartões com desenho, à vista, logo acima da prévia
              <div role="group" aria-label="Modelo" className="-mx-5 mb-2 flex snap-x gap-2 overflow-x-auto px-5 pb-1">
                {modelos.map(([m, n]) => (
                  <button key={m} type="button" aria-pressed={modelo === m} onClick={() => escolher(m)} className={`flex min-w-[78px] flex-1 snap-start flex-col items-center gap-1 rounded-2xl border px-2 py-2.5 text-[12.5px] font-semibold ${modelo === m ? "border-bordo bg-bordo text-creme-quente" : "border-linha bg-creme-quente text-tinta-suave"}`}>
                    <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d={ICONE_MODELO[m]} />
                    </svg>
                    {n}
                  </button>
                ))}
              </div>
            }
          >
            {modelo === "foto" ? (
              <div className="mt-1 space-y-2">
                <input ref={entrada} type="file" accept="image/*" tabIndex={-1} aria-label="Foto de fundo" className="sr-only" onChange={receberFoto} />
                <button type="button" onClick={() => entrada.current?.click()} className="h-11 w-full rounded-full border border-linha text-[15px] font-semibold text-bordo">{foto ? "Trocar foto" : "Escolher foto"}</button>
                {foto ? <label className="flex items-center gap-3 text-[14px] font-semibold">Posição<input type="range" min={0} max={100} value={posicao} onChange={(e) => setPosicao(Number(e.target.value))} className="h-11 flex-1 accent-bordo" /></label> : null}
                {avisoFoto ? <p role="alert" className="text-center text-[13px]">{avisoFoto}</p> : null}
              </div>
            ) : null}
            {modelo === "adesivo" ? <p className="mx-auto max-w-[330px] text-center text-[13px] leading-snug text-cinza">Copie, abra um story no Instagram com a sua foto, toque em Aa e cole. Lá você muda o tamanho e o lugar.</p> : null}
            {modelo === "resenha" ? (
              <label className="mt-1 block text-[14px] font-semibold">
                Texto da arte
                <textarea rows={3} value={resenha} onChange={(e) => setTrechos((t) => ({ ...t, [livro!.id]: e.target.value }))} className="mt-1 block w-full rounded-xl border border-linha bg-creme-quente px-3 py-2 text-[16px] font-normal" />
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
        <Suspense fallback={null}>
          <Compartilhar />
        </Suspense>
      ) : null}
    </AppShell>
  );
}

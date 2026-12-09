"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { CapaAuto } from "@/components/CapaAuto";
import { escolhaDoJeito, modoEncontroDe, useClube, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { Cores, Temas } from "@/components/clube/TemaECor";
import { Titulo } from "@/components/ui/Titulo";
import { apagarClube, definirFavoritosDoClube, editarClube, novoCodigo, tirarMembro, conviteVencido } from "@/lib/clubes";
import { comCor, emblemaDe, estiloDaIdentidade, lerIdentidade, paletaDe, temaDoId, type CorClube, type Identidade } from "@/lib/identidade";

/*
 * Ajustes do clube numa tela só: no topo, o clube como ele vai ficar (tocar na
 * capa, na foto, no nome ou na frase muda ali); logo abaixo, tema e cor, como o
 * clube funciona e o convite. Um único salvar vale para tudo.
 */

const BASE: Identidade = { v: 1, tema: "capitulo-um", modo: "tema" };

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

function Escolha<T extends string | number | null>({ rotulo, opcoes, valor, aoMudar }: { rotulo: string; opcoes: [T, string, string?][]; valor: T; aoMudar: (v: T) => void }) {
  const dica = opcoes.find(([v]) => v === valor)?.[2];
  return (
    <div className="py-3.5">
      <p className="text-[14px] font-semibold text-ameixa">{rotulo}</p>
      <div role="radiogroup" aria-label={rotulo} className="mt-2 flex gap-1 rounded-pill bg-linha/60 p-1">
        {opcoes.map(([v, nome]) => (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={valor === v}
            onClick={() => aoMudar(v)}
            className={`h-10 min-w-0 flex-1 rounded-pill px-2 text-[13px] font-semibold ${valor === v ? "bg-bordo text-creme shadow-sm" : "text-cinza hover:text-ameixa"}`}
          >
            {nome}
          </button>
        ))}
      </div>
      {dica ? <p className="mt-1.5 text-[12.5px] text-cinza">{dica}</p> : null}
    </div>
  );
}

function Bloco({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-8">
      <Titulo>{titulo}</Titulo>
      <div className="mt-2">{children}</div>
    </section>
  );
}

function Editar() {
  const { clube, livros, jeito: jeitoAtual, recarregar } = useClube();
  const montar = () => ({
    nome: clube.nome,
    frase: clube.descricao ?? "",
    id: lerIdentidade(clube.identidade),
    foto: clube.foto ?? null,
    capa: clube.capa,
    jeito: jeitoAtual,
    encontros: modoEncontroDe(clube),
    limite: clube.limite_sugestoes,
    lugares: clube.max_membros,
    perguntas: [...(clube.perguntas ?? []), "", "", ""].slice(0, 3),
    amados: clube.favoritos ?? [],
  });
  const [inicial, setInicial] = useState(montar);
  const [v, setV] = useState(inicial);
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  const [ajustando, setAjustando] = useState<{ src: string; qual: "foto" | "capa" } | null>(null);
  const [copiado, setCopiado] = useState(false);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const escolherCapa = useRef<HTMLInputElement>(null);

  const mudou = JSON.stringify(v) !== JSON.stringify(inicial);
  const mudar = (x: Partial<typeof v>) => {
    setV((a) => ({ ...a, ...x }));
    setEstado("parado");
  };

  const id = v.id ?? BASE;
  const emblema = emblemaDe(id, v.nome || clube.nome);
  const comSelo = !v.foto || (!!v.id && !!emblema.noAvatar);
  const estilo: CSSProperties = v.id ? estiloDaIdentidade(v.id) : {};
  const lidos = livros.filter((l) => l.estado === "lido");

  /** trocar o tema recomeça letra e estampa; a cor escolhida fica, e as fotos de vocês também */
  const usarTema = (tema: Identidade["tema"]) => {
    const base: Identidade = { ...id, tema, modo: "tema", simples: undefined, cores: undefined, tipografia: undefined, padrao: undefined, familia: undefined, cartoes: undefined, emblema: undefined };
    const cor = id.modo === "simples" ? id.simples : undefined;
    const novo = { ...base, ...(cor ? { modo: "simples" as const, simples: { ...cor, escuro: temaDoId(tema).escuro } } : {}) };
    mudar({ id: { ...novo, emblema: { ...emblemaDe(novo, v.nome || clube.nome), noAvatar: !v.foto } } });
  };
  const usarCor = (c: CorClube) => mudar({ id: { ...id, ...comCor(c, temaDoId(id.tema).escuro) } });
  const verSelo = (noAvatar: boolean) => (v.id ? { ...v.id, emblema: { ...emblemaDe(v.id, v.nome || clube.nome), noAvatar } } : v.id);

  async function salvar() {
    setEstado("salvando");
    try {
      await editarClube(clube.id, {
        nome: v.nome.trim(),
        descricao: v.frase.trim() || null,
        escolha: escolhaDoJeito(v.jeito),
        limite_sugestoes: v.limite,
        max_membros: v.lugares,
        metas: { ...((clube.metas as Record<string, unknown> | null) ?? {}), encontros: v.encontros },
        perguntas: v.perguntas.map((p) => p.trim()).filter(Boolean),
        ...(v.capa !== inicial.capa ? { capa: v.capa } : {}),
        ...(v.foto !== inicial.foto ? { foto: v.foto } : {}),
        ...(JSON.stringify(v.id) !== JSON.stringify(inicial.id) ? { identidade: v.id } : {}),
      });
      if (v.amados.join() !== inicial.amados.join()) await definirFavoritosDoClube(clube.id, v.amados);
      setInicial(v);
      setEstado("salvo");
      recarregar();
    } catch {
      setEstado("erro");
    }
  }

  const arquivo = (qual: "foto" | "capa") => (
    <input
      ref={qual === "foto" ? escolherFoto : escolherCapa}
      type="file"
      accept="image/*"
      tabIndex={-1}
      className="sr-only"
      aria-label={qual === "foto" ? "Foto do clube" : "Foto de capa do clube"}
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) setAjustando({ src: URL.createObjectURL(f), qual });
        e.target.value = "";
      }}
    />
  );
  const largar = () => {
    if (ajustando) URL.revokeObjectURL(ajustando.src);
    setAjustando(null);
  };
  const selinho = "absolute rounded-full bg-[#fffefa] px-3 py-1.5 text-[12px] font-semibold text-[#272725] shadow-md";

  return (
    <>
      {/* o clube como vai ficar */}
      <div style={estilo} className="mt-4 overflow-hidden rounded-[20px] border border-linha bg-creme-quente text-ameixa">
        <div className="relative">
          <button type="button" aria-label="Trocar a foto de capa" onClick={() => escolherCapa.current?.click()} className="relative block h-[130px] w-full bg-rosa-fundo" style={v.id ? { background: "var(--club-banner)" } : undefined}>
            {v.capa ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={v.capa} alt="" className="size-full object-cover" />
            ) : null}
            <span aria-hidden className={`${selinho} right-3 bottom-3`}>{v.capa ? "trocar capa" : "pôr capa"}</span>
          </button>
          {v.capa ? (
            <button type="button" onClick={() => mudar({ capa: null })} className={`${selinho} top-3 right-3`}>
              tirar
            </button>
          ) : null}
        </div>
        <div className="px-5 pb-4">
          <div className="flex items-end gap-3">
            <button type="button" aria-label="Trocar a foto do clube" onClick={() => escolherFoto.current?.click()} className="relative -mt-9 block flex-none">
              {!comSelo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={v.foto!} alt="" className="block size-[80px] rounded-full border-4 border-creme-quente object-cover" />
              ) : v.id ? (
                <Emblema e={emblema} paleta={paletaDe(id)} tamanho={80} className="block" />
              ) : (
                <span className="grid size-[80px] place-items-center rounded-full border-4 border-creme-quente bg-rosa-fundo font-revista text-[32px] text-bordo">{(v.nome || clube.nome).charAt(0)}</span>
              )}
              <span aria-hidden className={`${selinho} -right-2 -bottom-1 !px-2 !py-1`}>+</span>
            </button>
            {!comSelo && v.id ? (
              <button type="button" onClick={() => mudar({ foto: null, id: verSelo(true) })} className="min-h-9 text-[12.5px] font-semibold text-cinza underline underline-offset-4">
                usar o selo do tema
              </button>
            ) : null}
          </div>
          <input aria-label="Nome do clube" value={v.nome} maxLength={60} onChange={(e) => mudar({ nome: e.target.value })} placeholder="nome do clube" className="mt-2 block h-11 w-full border-b border-dashed border-cinza/50 bg-transparent text-[24px] font-medium tracking-[-.025em] outline-none focus:border-solid focus:border-bordo" />
          <input aria-label="Frase do clube" value={v.frase} maxLength={90} onChange={(e) => mudar({ frase: e.target.value })} placeholder="a frase do clube" className="block h-11 w-full border-b border-dashed border-cinza/50 bg-transparent font-revista text-[19px] text-bordo outline-none placeholder:text-cinza/70 focus:border-solid focus:border-bordo" />
        </div>
      </div>
      {arquivo("foto")}
      {arquivo("capa")}
      {ajustando ? (
        <AjustarFoto
          src={ajustando.src}
          formato={ajustando.qual === "foto" ? "foto" : "clube"}
          onCancelar={largar}
          onPronto={(url) => {
            if (ajustando.qual === "foto") mudar({ foto: url, id: verSelo(false) });
            else mudar({ capa: url });
            largar();
          }}
        />
      ) : null}

      <Bloco titulo="tema e cor">
        <Temas id={v.id} aoMudar={usarTema} sobre="ring-offset-creme" altura="h-[68px]" className="grid grid-cols-3 gap-2.5 sm:grid-cols-6" />
        <div className="mt-4">
          <Cores id={v.id} aoMudar={usarCor} sobre="ring-offset-creme" />
        </div>
      </Bloco>

      <Bloco titulo="como funciona">
        <div className="divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
          <Escolha rotulo="próximo livro" opcoes={JEITOS} valor={v.jeito} aoMudar={(jeito) => mudar({ jeito })} />
          <Escolha rotulo="encontros" opcoes={ENCONTROS} valor={v.encontros} aoMudar={(encontros) => mudar({ encontros })} />
          <Escolha<number | null> rotulo="sugestões por pessoa no mês" opcoes={[[null, "livre"], [1, "1"], [2, "2"], [3, "3"]]} valor={v.limite} aoMudar={(limite) => mudar({ limite })} />
          <details className="py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-[14px] font-semibold text-ameixa [&::-webkit-details-marker]:hidden">
              <span>perguntas da ficha</span>
              <span className="text-[13px] font-normal text-cinza">{v.perguntas.filter((p) => p.trim()).length || "nenhuma"} ›</span>
            </summary>
            <div className="space-y-2 pb-3">
              {v.perguntas.map((p, i) => (
                <input
                  key={i}
                  value={p}
                  onChange={(e) => mudar({ perguntas: v.perguntas.map((x, k) => (k === i ? e.target.value.slice(0, 120) : x)) })}
                  placeholder={["o que você achou do final?", "que personagem você levaria para um café?", "esse livro mudou alguma coisa em você?"][i]}
                  aria-label={`Pergunta ${i + 1}`}
                  className="block w-full rounded-xl border border-linha bg-creme px-4 py-2.5 text-[16px] outline-none placeholder:text-cinza/60 focus:border-bordo"
                />
              ))}
            </div>
          </details>
        </div>
      </Bloco>

      {lidos.length ? (
        <Bloco titulo="o que a gente amou">
          <p className="text-[12.5px] text-cinza">escolha até 4 para o cartão do clube. sem escolher, entram as melhores notas.</p>
          <ul className="mt-2.5 flex gap-2.5 overflow-x-auto pb-1">
            {lidos.map((l) => {
              const ordem = v.amados.indexOf(l.id);
              return (
                <li key={l.id} className="w-[64px] flex-none">
                  <button
                    type="button"
                    aria-pressed={ordem >= 0}
                    aria-label={l.livro.titulo}
                    onClick={() => mudar({ amados: ordem >= 0 ? v.amados.filter((x) => x !== l.id) : v.amados.length < 4 ? [...v.amados, l.id] : v.amados })}
                    className={`relative block w-full rounded-[6px] p-0.5 ${ordem >= 0 ? "ring-2 ring-bordo" : ""}`}
                  >
                    <CapaAuto livro={l.livro} className="aspect-[2/3] w-full rounded-[4px]" />
                    {ordem >= 0 ? <span aria-hidden className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-bordo text-[11px] font-bold text-creme">{ordem + 1}</span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </Bloco>
      ) : null}

      <Bloco titulo="quem pode entrar">
        <div className="divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
          <div className="flex min-h-14 items-center justify-between gap-3 py-2">
            <span className="text-[14px] font-semibold text-ameixa">código</span>
            {conviteVencido(clube) ? (
              <button type="button" onClick={async () => { await novoCodigo(clube.id).catch(() => {}); recarregar(); }} className="min-h-10 rounded-pill bg-bordo px-4 text-[13px] font-semibold text-creme">
                gerar convite novo
              </button>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(clube.codigo).catch(() => {});
                  setCopiado(true);
                  setTimeout(() => setCopiado(false), 2000);
                }}
                className="flex min-h-10 items-center gap-3"
              >
                <span className="font-mono text-[16px] tracking-[.2em] text-bordo">{clube.codigo}</span>
                <span className="text-[13px] font-semibold text-bordo">{copiado ? "copiado" : "copiar"}</span>
              </button>
            )}
          </div>
          <Escolha<number | null>
            rotulo="limite de pessoas"
            opcoes={[null, 10, 20, 50, ...(inicial.lugares && ![10, 20, 50].includes(inicial.lugares) ? [inicial.lugares] : [])].map((n) => [n, n === null ? "livre" : String(n)])}
            valor={v.lugares}
            aoMudar={(lugares) => mudar({ lugares })}
          />
          <Link href={`/clubes/${clube.id}/jornada#membros`} className="flex min-h-14 items-center justify-between text-[14px] font-semibold text-ameixa">
            <span>quem organiza e quem faz parte</span>
            <span aria-hidden className="text-bordo">›</span>
          </Link>
        </div>
      </Bloco>

      {/* um salvar para tudo, só quando há o que salvar */}
      {mudou || estado === "salvo" ? (
        <div className="sticky bottom-[calc(84px+env(safe-area-inset-bottom))] z-20 mt-6 lg:bottom-4">
          {estado === "erro" ? <p role="alert" className="mb-2 rounded-xl bg-creme px-4 py-2 text-[13px] font-semibold text-erro shadow">não deu para salvar. tente de novo.</p> : null}
          <button type="button" disabled={!mudou || !v.nome.trim() || estado === "salvando"} onClick={salvar} className="min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme shadow-lg disabled:opacity-60">
            {estado === "salvando" ? "salvando…" : estado === "salvo" && !mudou ? "salvo" : "salvar"}
          </button>
        </div>
      ) : null}
    </>
  );
}

function Sair() {
  const { clube, eu } = useClube();
  const router = useRouter();
  const criei = clube.criado_por === eu;
  const [certeza, setCerteza] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState(false);
  async function confirmar() {
    if (!eu) return;
    setOcupado(true);
    setErro(false);
    try {
      if (criei) await apagarClube(clube.id);
      else await tirarMembro(clube.id, eu);
      router.replace("/comunidade");
    } catch {
      setErro(true);
      setOcupado(false);
    }
  }
  return (
    <section className="mt-10 border-t border-linha pt-5">
      {!certeza ? (
        <button type="button" onClick={() => setCerteza(true)} className="min-h-11 text-[14px] font-semibold text-erro">
          {criei ? "Apagar o clube" : "Sair do clube"}
        </button>
      ) : (
        <div className="rounded-2xl bg-creme-quente p-4">
          <p className="text-[14px] text-tinta">
            {criei
              ? "O clube some para todo mundo, com livros, notas e conversa. Não dá para desfazer."
              : "Você sai do clube. Para voltar, vai precisar de um convite."}
          </p>
          <div className="mt-3 flex gap-2">
            <button type="button" disabled={ocupado} onClick={confirmar} className="min-h-11 rounded-pill bg-erro px-5 text-[14px] font-semibold text-creme disabled:opacity-50">
              {ocupado ? "Um momento…" : criei ? "Apagar de vez" : "Sair"}
            </button>
            <button type="button" onClick={() => setCerteza(false)} className="min-h-11 px-4 text-[14px] font-semibold text-cinza">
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
    <div className="mx-auto w-full max-w-[720px] px-6 pt-4 lg:px-0 lg:pt-8">
      <Link href={`/clubes/${clube.id}`} className="-ml-1 inline-flex min-h-11 items-center px-1 text-[14px] font-semibold text-bordo">
        ← {clube.nome}
      </Link>
      <Titulo nivel="tela" className="mt-1">ajustes do clube</Titulo>
      {organizo ? <Editar /> : <p className="mt-4 text-[14px] text-cinza">Quem organiza o clube cuida do nome, do visual e de como escolhem os livros.</p>}
      <Sair />
    </div>
  );
}

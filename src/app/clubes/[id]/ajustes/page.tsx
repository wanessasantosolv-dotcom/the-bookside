"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AjustarFoto } from "@/components/AjustarFoto";
import { escolhaDoJeito, modoEncontroDe, useClube, type Jeito, type ModoEncontro } from "@/components/clube/Contexto";
import { Emblema } from "@/components/clube/Emblema";
import { GerirPessoas } from "@/components/clube/GerirPessoas";
import { Temas } from "@/components/clube/TemaECor";
import { Titulo } from "@/components/ui/Titulo";
import { apagarClube, editarClube, novoCodigo, tirarMembro, conviteVencido } from "@/lib/clubes";
import { emblemaDe, estiloDaIdentidade, lerIdentidade, NOME_FORMATO, paletaDe, type Emblema as Selo, type Identidade } from "@/lib/identidade";

/*
 * Ajustes do clube numa tela só: no topo, o clube como ele vai ficar (o nome e
 * a frase mudam ali); logo abaixo, o selo, tema e cor, como o
 * clube funciona e o convite. Um único salvar vale para tudo.
 */

const SELOS = ["estrela", "carimbo", "postal", "cera", "arco", "biblioteca", "ingresso"] as const;

const BASE: Identidade = { v: 1, tema: "the-original", modo: "tema" };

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
    capa: clube.capa ?? null,
    jeito: jeitoAtual,
    encontros: modoEncontroDe(clube),
    limite: clube.limite_sugestoes,
    lugares: clube.max_membros,
  });
  const [inicial, setInicial] = useState(montar);
  const [v, setV] = useState(inicial);
  const [estado, setEstado] = useState<"parado" | "salvando" | "salvo" | "erro">("parado");
  const [ajustando, setAjustando] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const escolherFoto = useRef<HTMLInputElement>(null);
  const [ajustandoCapa, setAjustandoCapa] = useState<string | null>(null);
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

  /** trocar o tema troca cores e letra; o selo e a foto de vocês ficam */
  const usarTema = (tema: Identidade["tema"]) => {
    const novo: Identidade = { ...id, tema, modo: "tema", simples: undefined, cores: undefined, tipografia: undefined, padrao: undefined, familia: undefined, cartoes: undefined };
    mudar({ id: { ...novo, emblema: id.emblema ?? { ...emblemaDe(novo, v.nome || clube.nome), noAvatar: !v.foto } } });
  };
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
        ...(v.foto !== inicial.foto ? { foto: v.foto } : {}),
        ...(v.capa !== inicial.capa ? { capa: v.capa } : {}),
        ...(JSON.stringify(v.id) !== JSON.stringify(inicial.id) ? { identidade: v.id } : {}),
      });
      setInicial(v);
      setEstado("salvo");
      recarregar();
    } catch {
      setEstado("erro");
    }
  }

  const largar = () => {
    if (ajustando) URL.revokeObjectURL(ajustando);
    setAjustando(null);
  };
  const doSelo = new Date(clube.criado_em).getFullYear();
  /** escolher um selo desliga a foto; a sigla acompanha */
  const usarSelo = (x: Partial<Selo>) => mudar({ id: { ...id, emblema: { ...emblema, ano: doSelo, noAvatar: true, ...x } } });

  return (
    <>
      {/* o clube como vai ficar */}
      <div style={estilo} className="mt-4">
        <div className="flex flex-col items-center rounded-[20px] bg-bordo px-5 py-5 text-creme">
          {!comSelo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={v.foto!} alt="" className="block size-[104px] rounded-full border-4 border-creme object-cover" />
          ) : (
            <Emblema nome={v.nome || clube.nome} e={{ ...emblema, fundo: emblema.tinta, tinta: emblema.fundo }} paleta={paletaDe(id)} furo="var(--color-bordo)" tamanho={104} className="block" />
          )}
          <input aria-label="Nome do clube" value={v.nome} maxLength={60} onChange={(e) => mudar({ nome: e.target.value })} placeholder="nome do clube" className="nome-do-clube mt-3 block h-11 w-full border-b border-dashed border-creme/40 bg-transparent text-center text-[24px] outline-none placeholder:text-creme/60 focus:border-solid focus:border-creme" />
          <input aria-label="Frase do clube" value={v.frase} maxLength={90} onChange={(e) => mudar({ frase: e.target.value })} placeholder="a frase do clube" className="block h-11 w-full border-b border-dashed border-creme/40 bg-transparent text-center font-revista text-[18px] italic outline-none placeholder:text-creme/60 focus:border-solid focus:border-creme" />
        </div>
      </div>
      <input
        ref={escolherFoto}
        type="file"
        accept="image/*"
        tabIndex={-1}
        className="sr-only"
        aria-label="Foto do clube"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setAjustando(URL.createObjectURL(f));
          e.target.value = "";
        }}
      />
      {ajustando ? (
        <AjustarFoto
          src={ajustando}
          formato="fotoDoClube"
          onCancelar={largar}
          onPronto={(url) => {
            mudar({ foto: url, id: verSelo(false) });
            largar();
          }}
        />
      ) : null}

      <input
        ref={escolherCapa}
        type="file"
        accept="image/*"
        tabIndex={-1}
        className="sr-only"
        aria-label="Capa do clube"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setAjustandoCapa(URL.createObjectURL(f));
          e.target.value = "";
        }}
      />
      {ajustandoCapa ? (
        <AjustarFoto
          src={ajustandoCapa}
          formato="capaDoClube"
          onCancelar={() => setAjustandoCapa(null)}
          onPronto={(url) => {
            mudar({ capa: url });
            setAjustandoCapa(null);
          }}
        />
      ) : null}

      <Bloco titulo="a capa">
        {v.capa ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={v.capa} alt="" className="aspect-[32/17] w-full max-w-[320px] rounded-2xl object-cover" />
        ) : null}
        <div className="flex flex-wrap gap-x-4">
          <button type="button" onClick={() => escolherCapa.current?.click()} className="min-h-10 text-[13px] font-semibold text-bordo underline underline-offset-4">
            {v.capa ? "trocar a capa" : "pôr uma capa"}
          </button>
          {v.capa ? (
            <button type="button" onClick={() => mudar({ capa: null })} className="min-h-10 text-[13px] font-semibold text-cinza underline underline-offset-4">
              tirar a capa
            </button>
          ) : null}
        </div>
      </Bloco>

      <Bloco titulo="o selo">
        <div style={estilo} role="group" aria-label="Selo do clube" className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {SELOS.map((formato) => {
            const on = comSelo && !!v.id && emblema.formato === formato;
            return (
              <button key={formato} type="button" aria-pressed={on} onClick={() => usarSelo({ formato })} className={`min-w-0 rounded-2xl border bg-creme-quente px-1 py-2.5 ${on ? "border-bordo ring-1 ring-bordo" : "border-linha"}`}>
                <Emblema nome={v.nome || clube.nome} e={{ ...emblema, formato, ano: doSelo }} paleta={paletaDe(id)} furo="var(--color-creme-quente)" tamanho={68} className="mx-auto block" />
                <span className="mt-1 block text-[12px] text-cinza">{formato === "estrela" ? "estrela" : NOME_FORMATO[formato]}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex items-center gap-2 text-[13px] font-semibold text-ameixa">
            sigla
            <input value={emblema.texto} maxLength={4} onChange={(e) => usarSelo({ texto: e.target.value.toUpperCase() })} className="h-10 w-20 rounded-pill border border-linha bg-creme-quente text-center text-[15px] outline-none focus:border-bordo" />
          </label>
          <button type="button" onClick={() => escolherFoto.current?.click()} className="min-h-10 text-[13px] font-semibold text-bordo underline underline-offset-4">
            {comSelo ? "usar uma foto" : "trocar a foto"}
          </button>
          {!comSelo ? (
            <button type="button" onClick={() => setAjustando(v.foto!)} className="min-h-10 text-[13px] font-semibold text-bordo underline underline-offset-4">
              ajustar o tamanho
            </button>
          ) : null}
          {!comSelo && v.id ? (
            <button type="button" onClick={() => mudar({ foto: null, id: verSelo(true) })} className="min-h-10 text-[13px] font-semibold text-cinza underline underline-offset-4">
              tirar a foto
            </button>
          ) : null}
        </div>
      </Bloco>

      <Bloco titulo="o tema">
        <Temas id={v.id} aoMudar={usarTema} />
      </Bloco>

      <Bloco titulo="como funciona">
        <div className="divide-y divide-linha rounded-2xl border border-linha bg-creme-quente px-4">
          <Escolha rotulo="próximo livro" opcoes={JEITOS} valor={v.jeito} aoMudar={(jeito) => mudar({ jeito })} />
          <Escolha rotulo="encontros" opcoes={ENCONTROS} valor={v.encontros} aoMudar={(encontros) => mudar({ encontros })} />
          <Escolha<number | null> rotulo="sugestões por pessoa no mês" opcoes={[[null, "livre"], [1, "1"], [2, "2"], [3, "3"]]} valor={v.limite} aoMudar={(limite) => mudar({ limite })} />
        </div>
      </Bloco>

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
        </div>
      </Bloco>

      <Bloco titulo="quem faz parte">
        <GerirPessoas />
      </Bloco>

      {/* um salvar para tudo, só quando há o que salvar */}
      {mudou || estado === "salvo" ? (
        <div className="sticky bottom-[calc(80px+env(safe-area-inset-bottom))] z-20 mt-6 mr-[60px] lg:bottom-4 lg:mr-0">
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

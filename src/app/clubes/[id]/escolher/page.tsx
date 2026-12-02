"use client";

import { publicarAtividade } from "@/lib/social";
import { Roleta } from "@/components/clube/Proximas";
import { usePainelClube } from "@/components/clube/PaineisDoClube";
import { CapaAuto } from "@/components/CapaAuto";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Animacao } from "@/components/Animacao";
import { CapaLivro } from "@/components/CapaLivro";
import { CadastroManual } from "@/components/clube/CadastroManual";
import { useClube } from "@/components/clube/ClubeContexto";
import {
  botaoContorno,
  botaoPrincipal,
  campo,
  Rodape,
  rotuloCampo,
  TopoForm,
} from "@/components/clube/Pecas";
import { ErroOuFalta, Vazio } from "@/components/social/Estados";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import {
  comecarLeitura,
  escolherLivroDaVez,
  type LivroDoClube,
  livrosDoClube,
  modoDe,
  vezDe,
  organiza,
} from "@/lib/clubes";
import { corDoLivro } from "@/lib/cores";
import { nomeDe, useConsulta } from "@/lib/social";

const hoje = () => new Date().toISOString().slice(0, 10);
const diasDepois = (base: string, n: number) =>
  new Date(new Date(`${base}T12:00:00`).getTime() + n * 864e5)
    .toISOString()
    .slice(0, 10);
const prazos = [
  { r: "2 semanas", d: 14 },
  { r: "3 semanas", d: 21 },
  { r: "1 mês", d: 30 },
  { r: "2 meses", d: 60 },
];

type Escolha =
  | { tipo: "sugestao"; l: LivroDoClube }
  | { tipo: "busca"; l: LivroBusca };

function Escolher() {
  const { clube, membros, papel } = useClube();
  const router = useRouter();
  const painel=usePainelClube();
  const depoisDeEncerrar = useSearchParams().get("depois") === "encerrar";
  const consulta = useConsulta(() => livrosDoClube(clube.id), [clube.id]);
  const [aba, setAba] = useState<"sugestoes" | "busca" | null>(null);
  const [termo, setTermo] = useState("");
  const busca = useBuscaLivros(termo);
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  // a roleta escolheu: ao começar a leitura, o sorteio vai para a conversa (com replay)
  const [sorteio, setSorteio] = useState<{ ids: string[]; escolhido: string } | null>(null);
  const [inicio, setInicio] = useState(hoje());
  const [duracao, setDuracao] = useState<number | null>(21);
  const [prazo, setPrazo] = useState(diasDepois(hoje(), 21));
  const [cadastrar, setCadastrar] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  function mudarInicio(v: string) {
    setInicio(v);
    if (duracao) setPrazo(diasDepois(v, duracao));
  }

  if (!organiza(papel))
    return (
      <div className="px-6 pt-6 lg:px-0">
        <Vazio
          titulo="quem organiza define a próxima leitura"
          texto="você pode sugerir livros e votar nos sugeridos."
          acao={{
            href: `/clubes/${clube.id}/sugerir`,
            rotulo: "sugerir livro",
          }}
        />
      </div>
    );
  if (consulta.carregando && !consulta.dados)
    return (
      <Animacao
        tipo="pilha"
        titulo="carregando os livros sugeridos"
        sub="para definir a próxima leitura"
      />
    );
  if (consulta.erro)
    return <ErroOuFalta erro={consulta.erro} onTentar={consulta.recarregar} />;

  const livros = consulta.dados!;
  const atual = livros.find((l) => l.estado === "lendo");
  const modo = modoDe(clube);
  const votacao = modo === "votacao";
  // a ordem das sugestões segue o jeito do clube escolher
  const vez = modo === "rodizio" ? vezDe(livros, membros) : null;
  const sugestoes = livros
    .filter((l) => l.estado === "sugerido")
    .sort((a, b) =>
      votacao
        ? b.votos.length - a.votos.length
        : vez
          ? Number(b.sugerido_por === vez.usuario_id) -
              Number(a.sugerido_por === vez.usuario_id) ||
            a.criado_em.localeCompare(b.criado_em)
          : a.criado_em.localeCompare(b.criado_em),
    );
  // a sugestão "da vez" pelo jeito do clube: a 1ª da fila, a mais votada ou a de quem tem a vez
  const daVez =
    modo === "sorteio" || modo === "moderadora" ? undefined : sugestoes[0];
  const abaAtiva = aba ?? (sugestoes.length ? "sugestoes" : "busca");
  const pessoa = (id: string | null) =>
    id ? (membros.find((m) => m.usuario_id === id)?.pessoa ?? null) : null;

  async function comecar(e: Escolha | null = escolha) {
    if (ocupado) return;
    if (!inicio || !prazo || prazo < inicio) return setErro("Informe um prazo igual ou posterior ao início.");
    if (!e) return setErro("selecione um livro primeiro.");
    if (
      atual &&
      !confirm(`a leitura de ${atual.livro.titulo} será encerrada. definir a nova leitura mesmo assim?`)
    )
      return;
    setOcupado(true);
    setErro(null);
    try {
      if (e.tipo === "sugestao") {
        await comecarLeitura(clube.id, e.l.id, prazo, inicio);
        if (sorteio && sorteio.escolhido === e.l.id)
          await publicarAtividade({ tipo: "clube", livro: e.l.livro, texto: "sorteou a próxima leitura", sorteio, clube_id: clube.id, explicito: true }).catch(() => null);
      }
      else
        await escolherLivroDaVez(
          clube.id,
          {
            id: e.l.id,
            titulo: e.l.titulo,
            autor: e.l.autor,
            capa: e.l.capa?.startsWith("data:") ? undefined : e.l.capa,
            paginas: e.l.paginas,
          },
          prazo,
          inicio,
        );
      if(painel)painel.fechar(true);else router.push(`/clubes/${clube.id}`);
    } catch {
      setErro("não foi possível iniciar a leitura agora. tente de novo.");
      setOcupado(false);
    }
  }

  function sortear() {
    // com votação, cada voto vale um bilhete a mais no sorteio
    const bilhetes = sugestoes.flatMap(
      (s) =>
        Array(1 + (votacao ? s.votos.length : 0)).fill(s) as LivroDoClube[],
    );
    const sorteada = bilhetes[Math.floor(Math.random() * bilhetes.length)];
    setEscolha({ tipo: "sugestao", l: sorteada });
  }

  const escolhido = escolha
    ? escolha.tipo === "sugestao"
      ? {
          id: escolha.l.livro.id,
          titulo: escolha.l.livro.titulo,
          autor: escolha.l.livro.autor,
          capa: escolha.l.livro.capa,
        }
      : escolha.l
    : null;
  const pilula = (on: boolean) =>
    `flex min-h-9 items-center rounded-pill px-3.5 text-xs font-semibold ${on ? "bg-bordo text-creme" : "border border-bege text-ameixa"}`;

  return (
    <div className="flex min-h-[70dvh] flex-col">
      <TopoForm
        voltar={{ href: `/clubes/${clube.id}/leitura`, r: "leitura" }}
        rotulo={clube.nome}
        titulo={depoisDeEncerrar ? "Escolher o próximo livro" : "Definir próxima leitura"}
        frase={
          depoisDeEncerrar
            ? "leitura encerrada. escolha o próximo livro do clube."
            : "escolha entre os livros sugeridos ou busque outro livro."
        }
      />
      <div className="mt-5 space-y-5 px-5 lg:max-w-[780px] lg:px-0">
        {atual ? (
          <p className="rounded-md border border-linha px-4 py-3 text-[13px] text-cinza lg:border-fio">
            o clube está lendo <i>{atual.livro.titulo}</i>. começar outro livro
            encerra essa leitura.
          </p>
        ) : null}

        <div
          role="group"
          aria-label="de onde vem o livro"
          className="flex gap-1.5"
        >
          <button
            type="button"
            aria-pressed={abaAtiva === "sugestoes"}
            onClick={() => setAba("sugestoes")}
            className={pilula(abaAtiva === "sugestoes")}
          >
            Sugestões · {sugestoes.length}
          </button>
          <button
            type="button"
            aria-pressed={abaAtiva === "busca"}
            onClick={() => setAba("busca")}
            className={pilula(abaAtiva === "busca")}
          >
            Buscar outro livro
          </button>
        </div>

        {abaAtiva === "sugestoes" ? (
          sugestoes.length ? (
            <div>
              <p className="mb-2.5 rounded-md bg-rosa-fundo px-3 py-2 text-[13px] text-bordo">
                {modo === "fila"
                  ? "fila: o livro sugerido há mais tempo vem primeiro."
                  : modo === "votacao"
                    ? "votação: o mais votado vem primeiro."
                    : modo === "rodizio"
                      ? `rodízio: ${vez ? nomeDe(vez.pessoa) : "um membro"} escolhe a próxima leitura.`
                      : modo === "sorteio"
                        ? "sorteio: toque em sortear para o app escolher um livro."
                        : "quem organiza escolhe: os livros sugeridos servem de referência."}
              </p>
              <ul className="space-y-2">
                {sugestoes.map((s) => {
                  const on =
                    escolha?.tipo === "sugestao" && escolha.l.id === s.id;
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setEscolha({ tipo: "sugestao", l: s })}
                        className={`flex w-full items-center gap-3 rounded-md border p-2.5 text-left ${on ? "border-bordo bg-rosa-fundo/50" : "border-linha hover:border-bordo"}`}
                      >
                        <CapaAuto
                          livro={s.livro}
                          className="w-9 [&>span:last-child]:hidden"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-revista text-[16px] leading-tight text-ameixa">
                            {s.livro.titulo}
                          </span>
                          <span className="block truncate text-xs text-cinza">
                            {s.livro.autor}
                            {votacao
                              ? ` · ${s.votos.length} ${s.votos.length === 1 ? "voto" : "votos"}`
                              : ""}
                            {s.id === daVez?.id ? " · próxima da fila" : ""}
                            {s.sugerido_por
                              ? ` · sugerido por ${nomeDe(pessoa(s.sugerido_por))}`
                              : ""}
                          </span>
                        </span>
                        {on ? <span className="text-bordo">✓</span> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
              {modo === "sorteio" ? (
                <div className="mt-4">
                  <Roleta
                    livros={sugestoes}
                    aoSortear={(l) => {
                      setEscolha({ tipo: "sugestao", l });
                      setSorteio({ ids: sugestoes.map((x) => x.id), escolhido: l.id });
                    }}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={sortear}
                  className="mt-3 min-h-9 text-xs font-semibold text-bordo underline underline-offset-4"
                >
                  Sortear entre os sugeridos
                  {votacao ? " (com peso pelos votos)" : ""}
                </button>
              )}
            </div>
          ) : (
            <p className="font-accent text-sm italic text-cinza">
              ninguém sugeriu nada ainda. busque qualquer livro ao lado.
            </p>
          )
        ) : (
          <div>
            <label className="block">
              <span className="sr-only">buscar por título ou autoria</span>
              <input
                type="search"
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                placeholder="título ou autoria"
                autoComplete="off"
                className={campo}
              />
            </label>
            {/* sem nada digitado não mostra nada: as sugestões por gosto não fazem sentido aqui */}
            {busca.estado === "sugestoes" ? (
              <p className="mt-2 font-accent text-[13px] italic text-cinza">
                digite o título ou o nome da autora para procurar.
              </p>
            ) : (
              <ul
                className="mt-2 max-h-[320px] overflow-y-auto rounded-md border border-linha"
                aria-live="polite"
              >
                {busca.estado === "carregando" ? (
                  <li className="px-4 py-3 font-accent text-sm italic text-cinza">
                    procurando…
                  </li>
                ) : (
                  busca.resultados.slice(0, 12).map((l) => {
                    const on =
                      escolha?.tipo === "busca" && escolha.l.id === l.id;
                    return (
                      <li key={l.id}>
                        <button
                          type="button"
                          aria-pressed={on}
                          onClick={() => setEscolha({ tipo: "busca", l })}
                          className={`flex w-full items-center gap-3 border-b border-linha/70 px-3 py-2 text-left ${on ? "bg-rosa-fundo/60" : "hover:bg-rosa-fundo/40"}`}
                        >
                          <CapaLivro
                            titulo={l.titulo}
                            capa={l.capa}
                            cor={l.cor}
                            className="w-8 [&>span:last-child]:hidden"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold">
                              {l.titulo}
                            </span>
                            <span className="block truncate text-xs text-cinza">
                              {l.autor}
                            </span>
                          </span>
                          {on ? <span className="text-bordo">✓</span> : null}
                        </button>
                      </li>
                    );
                  })
                )}
                {busca.estado !== "carregando" && !busca.resultados.length ? (
                  <li className="px-4 py-3 font-accent text-sm italic text-cinza">
                    não achamos esse livro.
                  </li>
                ) : null}
              </ul>
            )}
            {cadastrar ? (
              <CadastroManual
                termoInicial={termo}
                onCancelar={() => setCadastrar(false)}
                onCadastrar={(l) => {
                  setEscolha({ tipo: "busca", l });
                  setCadastrar(false);
                }}
              />
            ) : (
              <button
                type="button"
                onClick={() => setCadastrar(true)}
                className="mt-2 min-h-9 text-xs font-semibold text-bordo underline underline-offset-4"
              >
                não encontrou? cadastre o livro manualmente
              </button>
            )}
          </div>
        )}

        {escolhido ? (
          <div className="flex items-center gap-3.5 rounded-xl border border-bordo bg-rosa-fundo/40 p-3.5 lg:rounded-[4px]">
            <CapaLivro
              titulo={escolhido.titulo}
              capa={escolhido.capa}
              cor={corDoLivro(escolhido.id)}
              className="w-12 [&>span:last-child]:hidden"
            />
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold tracking-[.14em] text-bordo uppercase">
                próxima leitura
              </span>
              <span className="block truncate font-display text-lg font-semibold italic lg:font-revista lg:font-normal">
                {escolhido.titulo}
              </span>
              <span className="block truncate text-xs text-cinza">
                {escolhido.autor}
              </span>
            </span>
          </div>
        ) : null}

        <fieldset>
          <legend className={rotuloCampo}>Prazo da leitura</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {prazos.map((p) => (
              <button
                key={p.d}
                type="button"
                aria-pressed={duracao === p.d}
                onClick={() => {
                  setDuracao(p.d);
                  setPrazo(diasDepois(inicio, p.d));
                }}
                className={pilula(duracao === p.d)}
              >
                {p.r}
              </button>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="block">
              <span className={rotuloCampo}>início</span>
              <input
                type="date"
                value={inicio}
                onChange={(e) => mudarInicio(e.target.value)}
                className={`${campo} max-w-[180px]`}
              />
            </label>
            <label className="block">
              <span className={rotuloCampo}>fim</span>
              <input
                type="date"
                value={prazo}
                min={diasDepois(inicio, 1)}
                onChange={(e) => {
                  setPrazo(e.target.value);
                  setDuracao(null);
                }}
                className={`${campo} max-w-[180px]`}
              />
            </label>
          </div>
        </fieldset>
        {erro ? (
          <p role="alert" className="text-[13px] text-bordo">
            {erro}
          </p>
        ) : null}
      </div>
      {atual && escolha ? (
        <p className="px-6 text-[13px] text-cinza lg:px-0">
          Ao definir, a leitura atual ({atual.livro.titulo}) é encerrada e vai para os lidos do clube.
        </p>
      ) : null}
      <Rodape>
        <button
          type="button"
          onClick={() => comecar()}
          disabled={ocupado || !escolha}
          className={`${botaoPrincipal} lg:max-w-[460px]`}
        >
          {ocupado ? "Iniciando…" : "Definir próxima leitura"}
        </button>
        {depoisDeEncerrar ? (
          <button
            type="button"
            onClick={() => router.push(`/clubes/${clube.id}`)}
            className={botaoContorno}
          >
            depois
          </button>
        ) : null}
      </Rodape>
    </div>
  );
}

export default function EscolherPage() {
  return (
    <Suspense>
      <Escolher />
    </Suspense>
  );
}

"use client";

import { usePainelClube } from "@/components/clube/PaineisDoClube";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { CapaLivro } from "@/components/CapaLivro";
import { CadastroManual } from "@/components/clube/CadastroManual";
import { useClube } from "@/components/clube/ClubeContexto";
import {
  botaoPrincipal,
  campo,
  Rodape,
  rotuloCampo,
  TopoForm,
} from "@/components/clube/Pecas";
import { useBuscaLivros, type LivroBusca } from "@/lib/catalogo";
import { minhasSugestoesNoMes, sugerir } from "@/lib/clubes";
import { useConsulta } from "@/lib/social";
import { corDoLivro } from "@/lib/cores";

const climas = [
  "suspense",
  "ficção",
  "romance",
  "fantasia",
  "leve",
  "chorar",
  "clássico",
  "não ficção",
];

export default function SugerirPage() {
  const { clube } = useClube();
  const router = useRouter();
  const painel=usePainelClube();
  const [termo, setTermo] = useState("");
  // veio do campo do início do clube: já começa procurando
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setTermo(q);
  }, []);
  const [livro, setLivro] = useState<LivroBusca | null>(null);
  const [motivo, setMotivo] = useState("");
  const [clima, setClima] = useState<string[]>([]);
  const [cadastrar, setCadastrar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const busca = useBuscaLivros(termo);
  const feitas = useConsulta(() => minhasSugestoesNoMes(clube.id), [clube.id]);
  const limite = clube.limite_sugestoes;
  const restam =
    limite && feitas.dados !== undefined
      ? Math.max(0, limite - feitas.dados)
      : null;
  const esgotou = restam === 0;

  async function enviar(e: FormEvent) {
    e.preventDefault();
    if (!livro) return setErro("selecione um livro primeiro.");
    setEnviando(true);
    setErro(null);
    try {
      await sugerir(
        clube.id,
        {
          id: livro.id,
          titulo: livro.titulo,
          autor: livro.autor,
          capa: livro.capa?.startsWith("data:") ? undefined : livro.capa,
          paginas: livro.paginas,
          clima,
        },
        motivo,
      );
      if(painel)painel.abrir("sugestoes");else router.push(`/clubes/${clube.id}/sugestoes`);
    } catch {
      setErro(
        limite
          ? `não foi possível enviar. cada membro pode sugerir ${limite} ${limite === 1 ? "livro" : "livros"} por mês.`
          : "não foi possível enviar agora. tente de novo.",
      );
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="flex min-h-[70dvh] flex-col">
      <TopoForm
        voltar={{ href: `/clubes/${clube.id}/sugestoes`, r: "sugestões" }}
        rotulo="livros sugeridos"
        titulo="Sugerir livro"
        frase="Escolha um livro para adicionar às próximas leituras."
      />
      <div className="mt-5 space-y-5 px-5 lg:max-w-[680px] lg:px-0">
        <div>
          <p className={rotuloCampo}>o livro</p>
          {livro ? (
            <div className="mt-2 flex items-center gap-3 rounded-md border border-bordo bg-rosa-fundo/40 p-3">
              <CapaLivro
                titulo={livro.titulo}
                capa={livro.capa}
                cor={livro.cor || corDoLivro(livro.id)}
                className="w-10 [&>span:last-child]:hidden"
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-base font-semibold italic lg:font-revista lg:font-normal">
                  {livro.titulo}
                </span>
                <span className="block truncate text-xs text-cinza">
                  {livro.autor}
                </span>
              </span>
              <button
                type="button"
                onClick={() => setLivro(null)}
                className="min-h-9 px-2 text-xs font-semibold text-bordo underline underline-offset-4"
              >
                trocar
              </button>
            </div>
          ) : (
            <>
              <label className="block">
                <span className="sr-only">
                  buscar o livro pelo título ou autoria
                </span>
                <input
                  type="search"
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                  placeholder="título ou autoria"
                  className={campo}
                  autoComplete="off"
                />
              </label>
              {busca.estado === "sugestoes" ? (
                <p className="mt-2 font-accent text-[13px] italic text-cinza">
                  digite o título ou o nome da autora para procurar.
                </p>
              ) : (
                <ul
                  className="mt-2 max-h-[280px] overflow-y-auto rounded-md border border-linha"
                  aria-live="polite"
                >
                  {busca.estado === "carregando" ? (
                    <li className="px-4 py-3 font-accent text-sm italic text-cinza">
                      procurando…
                    </li>
                  ) : (
                    busca.resultados.slice(0, 12).map((l) => (
                      <li key={l.id}>
                        <button
                          type="button"
                          onClick={() => setLivro(l)}
                          className="flex w-full items-center gap-3 border-b border-linha/70 px-3 py-2 text-left hover:bg-rosa-fundo/50"
                        >
                          <CapaLivro
                            titulo={l.titulo}
                            capa={l.capa}
                            cor={l.cor}
                            className="w-8 [&>span:last-child]:hidden"
                          />
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {l.titulo}
                            </span>
                            <span className="block truncate text-xs text-cinza">
                              {l.autor}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))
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
                    setLivro(l);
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
            </>
          )}
        </div>

        <label className="block">
          <span className={rotuloCampo}>Motivo (opcional)</span>
          <textarea
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            maxLength={280}
            rows={3}
            placeholder="o que faz esse livro render uma boa conversa?"
            className={`${campo} resize-none font-accent italic`}
          />
        </label>

        <fieldset>
          <legend className={rotuloCampo}>Clima do livro (opcional)</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {climas.map((c) => {
              const on = clima.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setClima((x) => (on ? x.filter((y) => y !== c) : [...x, c]))
                  }
                  className={`min-h-9 rounded-pill px-3.5 text-xs font-semibold ${on ? "bg-bordo text-creme" : "border border-bege text-ameixa"}`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </fieldset>
        <div className="rounded-md border border-linha px-4 py-3 lg:border-fio">
          <p className={rotuloCampo}>a regra do clube</p>
          <p className="mt-1 text-[13px] text-cinza">
            {limite
              ? `cada membro pode sugerir ${limite} ${limite === 1 ? "livro" : "livros"} por mês.`
              : "não há limite de sugestões."}
            {restam !== null ? (
              <b
                className={`font-semibold ${esgotou ? "text-bordo" : "text-ameixa"}`}
              >
                {esgotou
                  ? (limite === 1 ? " você já usou a sua sugestão deste mês." : " você já usou as suas sugestões deste mês.")
                  : ` ${restam === 1 ? "resta 1 sugestão" : `restam ${restam} sugestões`} neste mês.`}
              </b>
            ) : null}
          </p>
        </div>
        {erro ? (
          <p role="alert" className="text-[13px] text-bordo">
            {erro}
          </p>
        ) : null}
      </div>
      <Rodape>
        <button
          type="submit"
          disabled={enviando || !livro || esgotou}
          className={`${botaoPrincipal} lg:max-w-[640px]`}
        >
          {enviando ? "enviando…" : "sugerir livro"}
        </button>
      </Rodape>
    </form>
  );
}

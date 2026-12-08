"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { VISUAL } from "@/components/clube/BlocoDaFase";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { FotoDoClube } from "@/components/clube/Topo";
import { marcarMarca, marcarProgresso, sugerir } from "@/lib/clubes";
import { lerIdentidade } from "@/lib/identidade";

const botao = "min-h-12 w-full rounded-pill bg-bordo text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "min-h-12 w-full rounded-pill text-[15px] font-semibold text-bordo disabled:opacity-50";

function Passos({ atual, total }: { atual: number; total: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Passo ${atual} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`h-1 flex-1 rounded-full ${i < atual ? "bg-bordo" : "bg-linha"}`} />
      ))}
    </div>
  );
}

/** Quem acabou de entrar: conhece o clube, entende como funciona e já faz a primeira coisa. */
export default function BemVindaPage() {
  const { clube, membros, lendo, jeito, fase, encontro, eu, fasesDoClube: fases } = useClube();
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [pagina, setPagina] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [sugeriu, setSugeriu] = useState<string | null>(null);
  const base = `/clubes/${clube.id}`;
  const outros = membros.filter((m) => m.usuario_id !== eu);
  const quemOrganiza = membros.filter((m) => m.papel !== "membro" && m.usuario_id !== eu);
  const nomes = outros.map((m) => nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém");
  const listaNomes = nomes.length <= 3 ? nomes.join(", ").replace(/, ([^,]*)$/, " e $1") : `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2}`;
  const atual = fases.findIndex((f) => f.id === fase);
  const ir = () => router.replace(base);
  // quem acabou de criar também passa por aqui, com um texto de dona do clube
  const criei = clube.criado_por === eu && outros.length === 0;
  const comIdentidade = !!lerIdentidade(clube.identidade);

  async function salvarPagina(comecei: boolean) {
    if (!lendo) return ir();
    setOcupado(true);
    try {
      if (comecei && Number(pagina) > 0) await marcarMarca(lendo.id, "pagina", Number(pagina));
      else await marcarProgresso(lendo.id, "nao_comecei");
    } catch {
      /* segue: dá para marcar depois na tela do clube */
    }
    ir();
  }

  return (
    <div className="mx-auto w-full max-w-[520px] px-6 pt-6 pb-10 lg:pt-12">
      <Passos atual={passo} total={3} />

      {passo === 1 ? (
        <section className="mt-6">
          <div className="relative">
            {clube.capa ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={clube.capa} alt="" className="h-32 w-full rounded-2xl object-cover" />
            ) : (
              <div aria-hidden className="h-24 w-full rounded-2xl bg-rosa-fundo/60" style={comIdentidade ? { background: "var(--club-banner)" } : undefined} />
            )}
            <div className="absolute -bottom-9 left-5">
              <FotoDoClube tamanho={76} />
            </div>
          </div>
          <p className="mt-12 text-[13px] font-semibold text-cinza">{criei ? "Seu clube está pronto" : "Você entrou no"}</p>
          <h1 className="font-revista text-[34px] leading-[1.05] text-ameixa">{clube.nome}</h1>
          {clube.descricao ? <p className="mt-1 text-[15px] text-tinta">{clube.descricao}</p> : null}
          {outros.length ? (
            <div className="mt-4 flex items-center gap-3">
              <Avatares pessoas={outros.map((m) => m.pessoa)} max={5} tamanho={30} />
              <p className="text-[13px] leading-snug text-cinza">
                {listaNomes} {outros.length === 1 ? "já está aqui" : "já estão aqui"}
              </p>
            </div>
          ) : null}
          {quemOrganiza.length ? (
            <p className="mt-2 text-[13px] text-cinza">
              Quem organiza: <span className="font-semibold text-tinta">{quemOrganiza.map((m) => nomeCurto(m.pessoa.nome) || m.pessoa.usuario).join(", ")}</span>
            </p>
          ) : null}
          {lendo ? (
            <div className="mt-6 flex items-center gap-4 rounded-2xl border border-linha bg-creme-quente p-4">
              <CapaAuto livro={lendo.livro} className="h-24 w-16 flex-none rounded-[4px] shadow-sm" />
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-cinza">Lendo agora</p>
                <p className="font-revista text-[22px] leading-tight text-ameixa">{lendo.livro.titulo}</p>
                <p className="text-[13px] text-cinza">{lendo.livro.autor}</p>
              </div>
            </div>
          ) : null}
          <button type="button" onClick={() => setPasso(2)} className={`${botao} mt-8`}>
            {criei ? "Ver como funciona" : "Conhecer o clube"}
          </button>
          {criei ? <p className="mt-3 text-center text-[12px] text-cinza">Dá para mudar nome, fotos e visual quando quiser, em Ajustes › Identidade.</p> : null}
        </section>
      ) : passo === 2 ? (
        <section className="mt-6">
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">Como o clube funciona</h1>
          <p className="mt-1 text-[14px] text-cinza">Cada leitura passa por {fases.length === 4 ? "quatro" : "três"} fases. Você acompanha tudo na tela do clube.</p>
          <ol className="mt-5 space-y-2">
            {fases.map((f, i) => {
              const v = VISUAL[f.id];
              const aqui = i === atual;
              return (
                <li key={f.id} className={`flex items-center gap-3 rounded-2xl p-3.5 ${aqui ? v.cor : "bg-creme-quente text-tinta"}`}>
                  <span aria-hidden className={`grid size-9 flex-none place-items-center rounded-full ${aqui ? "bg-creme/25" : "bg-creme"}`}>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={v.icone} />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">
                      {f.nome}
                      {aqui ? <span className="ml-2 rounded-pill bg-creme/30 px-2 py-0.5 text-[11px] font-semibold">o clube está aqui</span> : null}
                    </span>
                    <span className={`block text-[13px] leading-snug ${aqui ? "" : "text-cinza"}`}>{v.espiar}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-[13px] leading-relaxed text-cinza">
            {jeito === "votacao"
              ? "Para escolher a próxima leitura, todo mundo sugere e vota."
              : jeito === "sorteio"
                ? "Para escolher a próxima leitura, todo mundo sugere e a roleta decide."
                : "Para escolher a próxima leitura, todo mundo sugere e quem organiza decide."}
          </p>
          <button type="button" onClick={() => setPasso(3)} className={`${botao} mt-7`}>
            Continuar
          </button>
        </section>
      ) : fase === "lendo" || fase === "encontro" ? (
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void salvarPagina(true);
          }}
        >
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">Em que página você está?</h1>
          <p className="mt-1 text-[14px] text-cinza">
            Assim o clube sabe por onde você anda, e a conversa esconde o que vem depois da sua página.
            {fase === "encontro" && encontro
              ? ` O encontro é ${new Date(encontro.quando).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}.`
              : ""}
          </p>
          <label className="mt-6 flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente px-4">
            <span className="text-[14px] text-cinza">Página</span>
            <input
              autoFocus
              inputMode="numeric"
              value={pagina}
              onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              aria-label="Em que página você está"
              className="min-h-14 w-full bg-transparent text-[20px] font-semibold text-tinta outline-none"
            />
            {lendo?.livro.paginas ? <span className="flex-none text-[14px] text-cinza">de {lendo.livro.paginas}</span> : null}
          </label>
          <button type="submit" disabled={ocupado || !(Number(pagina) > 0)} className={`${botao} mt-6`}>
            Salvar e entrar no clube
          </button>
          <button type="button" disabled={ocupado} onClick={() => salvarPagina(false)} className={`${botaoLeve} mt-2`}>
            Ainda não comecei
          </button>
        </form>
      ) : fase === "escolher" ? (
        <section className="mt-6">
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">{criei ? "Qual vai ser o primeiro livro?" : "Quer sugerir um livro?"}</h1>
          <p className="mt-1 text-[14px] text-cinza">{criei ? "Sugira um livro para começar a lista. Depois é só chamar as pessoas para sugerir também." : "O clube está escolhendo a próxima leitura. Sua sugestão entra na lista."}</p>
          {sugeriu ? (
            <p className="mt-5 rounded-2xl bg-creme-quente px-4 py-3 text-[14px] text-tinta">
              <b className="font-semibold">{sugeriu}</b> entrou nas sugestões.
            </p>
          ) : (
            <div className="mt-5">
              <BuscarLivro
                rotulo="Buscar um livro"
                acao="Sugerir"
                aoFechar={ir}
                aoEscolher={async (l) => {
                  try {
                    await sugerir(clube.id, l, "");
                  } catch {
                    throw new Error("Não deu para sugerir agora. Dá para tentar de novo no clube.");
                  }
                  setSugeriu(l.titulo);
                }}
              />
            </div>
          )}
          <button type="button" onClick={ir} className={`${sugeriu ? botao : botaoLeve} mt-6`}>
            {sugeriu ? "Entrar no clube" : "Agora não, entrar no clube"}
          </button>
        </section>
      ) : (
        <section className="mt-6">
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">O clube está fechando {lendo?.livro.titulo ?? "a leitura"}</h1>
          <p className="mt-1 text-[14px] text-cinza">
            O encontro já aconteceu e cada pessoa está dando a sua nota. Se você leu, pode deixar a sua também. Depois, o clube escolhe a próxima leitura.
          </p>
          <button type="button" onClick={() => router.replace(lendo ? `${base}/livro/${lendo.id}#ficha` : base)} className={`${botao} mt-7`}>
            {lendo ? "Dar minha nota" : "Entrar no clube"}
          </button>
          <button type="button" onClick={ir} className={`${botaoLeve} mt-2`}>
            Entrar no clube
          </button>
        </section>
      )}
    </div>
  );
}

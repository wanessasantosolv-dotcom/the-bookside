"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { VISUAL } from "@/components/clube/BlocoDaFase";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { AdicionarLido } from "@/components/clube/Estante";
import { FotoDoClube, ICONE_DA_ABA } from "@/components/clube/Topo";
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

const ABAS: { nome: keyof typeof ICONE_DA_ABA; texto: string }[] = [
  { nome: "Leitura", texto: "O livro da vez e em que página cada pessoa está." },
  { nome: "Conversa", texto: "Comente à vontade: o que vem depois da página de cada pessoa fica escondido." },
  { nome: "Estante", texto: "Os livros que vocês já leram e a nota do clube para cada um." },
  { nome: "Jornada", texto: "Os números e as conquistas de vocês lendo juntos." },
  { nome: "Pessoas", texto: "Quem faz parte e o convite para chamar mais gente." },
];
type Tela = "entrada" | "funciona" | "abas" | "lidos" | "agora";

/** Quem acabou de entrar: conhece o clube, entende como funciona e já faz a primeira coisa. */
export default function BemVindaPage() {
  const { clube, membros, lendo, jeito, modoEncontro, fase, encontro, eu, fasesDoClube: fases, recarregar } = useClube();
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
  const ir = () => {
    recarregar();
    router.replace(base);
  };
  // quem acabou de criar também passa por aqui: pula a apresentação e conta o que o clube já leu.
  // fica decidido na entrada, para o caminho não mudar se alguém aceitar o convite no meio
  const [criei] = useState(clube.criado_por === eu && outros.length === 0);
  const telas: Tela[] = criei ? ["funciona", "abas", "lidos", "agora"] : ["entrada", "funciona", "abas", "agora"];
  const tela = telas[passo - 1];
  const seguir = () => setPasso(passo + 1);
  const [jaLemos, setJaLemos] = useState<string[]>([]);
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
      {passo > 1 ? (
        <button type="button" onClick={() => setPasso(passo - 1)} className="-mt-2 mb-2 -ml-1 min-h-11 px-1 text-[14px] font-semibold text-bordo">
          ← voltar
        </button>
      ) : null}
      <Passos atual={passo} total={telas.length} />

      {tela === "entrada" ? (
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
          <p className="mt-12 text-[13px] font-semibold text-cinza">Você entrou no</p>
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
          <button type="button" onClick={seguir} className={`${botao} mt-8`}>
            Conhecer o clube
          </button>
        </section>
      ) : tela === "funciona" ? (
        <section className="mt-6">
          <h1 className="font-revista text-ameixa">como o clube funciona</h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-cinza">Cada livro passa por {fases.length === 4 ? "quatro" : "três"} fases. Quando uma leitura fecha, começa a próxima.</p>
          <ol className="mt-5 space-y-2">
            {fases.map((f, i) => {
              const v = VISUAL[f.id];
              return (
                <li key={f.id} className={`inverso flex items-center gap-3 rounded-2xl py-2.5 pr-3 pl-4 ${v.cor}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] leading-tight font-medium">
                      {i + 1}. {v.nome}
                    </span>
                    <span className="mt-0.5 block text-[13px] leading-snug">{v.espiar}</span>
                    {i === atual ? <span className="mt-1 block text-[12px] font-semibold">o clube está aqui</span> : null}
                  </span>
                  <svg viewBox="0 0 148 96" aria-hidden className="h-[58px] w-[90px] flex-none">
                    {v.arte}
                  </svg>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-[13px] leading-relaxed text-cinza">
            {jeito === "votacao"
              ? "Para escolher a próxima leitura, todo mundo sugere e vota."
              : jeito === "sorteio"
                ? "Para escolher a próxima leitura, todo mundo sugere e a roleta decide."
                : jeito === "rodizio"
                  ? "Cada vez uma pessoa escolhe o livro, numa ordem combinada. Escolha o seu quando quiser."
                : "Para escolher a próxima leitura, todo mundo sugere e quem organiza decide."}
          </p>
          {fases.length === 3 && modoEncontro === "as_vezes" ? <p className="mt-1 text-[13px] leading-relaxed text-cinza">Se quiserem se encontrar, dá para marcar durante a leitura.</p> : null}
          <button type="button" onClick={seguir} className={`${botao} mt-7`}>
            Continuar
          </button>
        </section>
      ) : tela === "abas" ? (
        <section className="mt-6">
          <h1 className="font-revista text-ameixa">o que tem aqui dentro</h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-cinza">O clube tem cinco abas, e cada uma cuida de uma coisa.</p>
          <ul className="mt-4 divide-y divide-linha">
            {ABAS.map((a) => (
              <li key={a.nome} className="flex items-start gap-4 py-3.5">
                <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-none text-bordo">
                  <path d={ICONE_DA_ABA[a.nome]} />
                </svg>
                <span>
                  <span className="block text-[15px] font-semibold text-tinta">{a.nome}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-cinza">{a.texto}</span>
                </span>
              </li>
            ))}
          </ul>
          <button type="button" onClick={seguir} className={`${botao} mt-5`}>
            Continuar
          </button>
        </section>
      ) : tela === "lidos" ? (
        <section className="mt-6">
          <h1 className="font-revista text-ameixa">vocês já leram juntos antes?</h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-cinza">Adicione os livros que o clube já leu e a estante começa com a história de vocês. Depois, cada pessoa dá a sua nota.</p>
          {jaLemos.length ? (
            <ul className="mt-4 divide-y divide-linha rounded-2xl bg-creme-quente px-4">
              {jaLemos.map((t, i) => (
                <li key={i} className="py-3 text-[14px] text-tinta">
                  <span aria-hidden className="mr-2 text-bordo">✓</span>
                  {t}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="mt-5">
            <AdicionarLido rotulo={jaLemos.length ? "Adicionar outro" : "Adicionar um livro já lido"} className={jaLemos.length ? botaoLeve : botao} aoAdicionar={(l) => setJaLemos((a) => [...a, l.titulo])} />
          </div>
          <button type="button" onClick={seguir} className={`${jaLemos.length ? botao : botaoLeve} mt-2`}>
            {jaLemos.length ? "Continuar" : "Estamos começando agora"}
          </button>
          <p className="mt-3 text-center text-[12px] text-cinza">Dá para adicionar depois, na aba Estante.</p>
        </section>
      ) : fase === "lendo" || fase === "encontro" ? (
        <form
          className="mt-6"
          onSubmit={(e) => {
            e.preventDefault();
            void salvarPagina(true);
          }}
        >
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">em que página você está?</h1>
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
              className="min-h-14 w-full bg-transparent text-[20px] font-semibold text-tinta outline-none!"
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
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">{criei ? (jaLemos.length ? "qual vai ser o próximo livro?" : "qual vai ser o primeiro livro?") : "quer sugerir um livro?"}</h1>
          <p className="mt-1 text-[14px] text-cinza">{criei ? "Sugira um para começar a lista. Quem entrar no clube pode sugerir também." : "O clube está escolhendo a próxima leitura. Sua sugestão entra na lista."}</p>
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
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">o clube está fechando {lendo?.livro.titulo ?? "a leitura"}</h1>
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

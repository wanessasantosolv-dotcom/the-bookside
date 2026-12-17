"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { AdicionarLido } from "@/components/clube/Estante";
import { FotoDoClube, ICONE_DA_ABA } from "@/components/clube/Topo";
import { marcarMarca, marcarProgresso, sugerir } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";

const botao = "min-h-12 w-full rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "min-h-12 w-full rounded-pill px-4 text-[15px] font-semibold text-bordo disabled:opacity-50";

function Passos({ atual, total }: { atual: number; total: number }) {
  return (
    <div className="flex items-center gap-2" aria-label={`Passo ${atual} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} aria-current={i === atual - 1 ? "step" : undefined} className={`h-1 flex-1 rounded-full ${i < atual ? "bg-bordo" : "bg-linha"}`} />
      ))}
    </div>
  );
}

function Ilustracao({ src, cor }: { src: string; cor: string }) {
  return (
    <div className="relative grid h-[190px] w-full place-items-center overflow-hidden rounded-[26px] sm:h-[240px] lg:h-full lg:min-h-[300px]" style={{ background: cor }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="relative h-[88%] max-h-[260px] w-[88%] object-contain" />
    </div>
  );
}

function Recurso({ icone, titulo, children }: { icone: keyof typeof ICONE_DA_ABA; titulo: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="grid size-10 flex-none place-items-center rounded-xl border border-linha bg-creme-quente text-bordo">
        <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={ICONE_DA_ABA[icone]} /></svg>
      </span>
      <div className="min-w-0">
        <p className="text-[14px] font-semibold leading-snug text-tinta">{titulo}</p>
        <p className="mt-0.5 text-[13px] leading-relaxed text-cinza">{children}</p>
      </div>
    </div>
  );
}

const titulo = "font-revista text-[34px] leading-[1.08] text-ameixa sm:text-[40px]";
const descricao = "mt-3 text-[15px] leading-relaxed text-cinza";
const laminas = "mt-5 grid min-w-0 gap-6 lg:grid-cols-2 lg:items-center lg:gap-8";
type Tela = "entrada" | "funciona" | "abas" | "lidos" | "agora";

/** Quem acabou de entrar: conhece o clube, entende como funciona e já faz a primeira coisa. */
export default function BemVindaPage() {
  const { clube, membros, lendo, jeito, modoEncontro, fase, encontro, eu, progresso, recarregar } = useClube();
  const router = useRouter();
  const [passo, setPasso] = useState(1);
  const [pagina, setPagina] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erroPagina, setErroPagina] = useState<string | null>(null);
  const [sugeriu, setSugeriu] = useState<string | null>(null);
  const base = `/clubes/${clube.id}`;
  const outros = membros.filter((m) => m.usuario_id !== eu);
  const quemOrganiza = membros.filter((m) => m.papel !== "membro" && m.usuario_id !== eu);
  const nomes = outros.map((m) => nomeCurto(m.pessoa.nome) || m.pessoa.usuario || "alguém");
  const listaNomes = nomes.length <= 3 ? nomes.join(", ").replace(/, ([^,]*)$/, " e $1") : `${nomes.slice(0, 2).join(", ")} e mais ${nomes.length - 2}`;
  const ir = () => {
    recarregar();
    router.replace(base);
  };
  // quem acabou de criar também passa pela apresentação e conta o que o clube já leu.
  // fica decidido na entrada, para o caminho não mudar se alguém aceitar o convite no meio
  const [criei] = useState(clube.criado_por === eu && outros.length === 0);
  const telas: Tela[] = criei ? ["entrada", "funciona", "abas", "lidos", "agora"] : ["entrada", "funciona", "abas", "agora"];
  const tela = telas[passo - 1];
  const seguir = () => setPasso((p) => Math.min(p + 1, telas.length));
  const [jaLemos, setJaLemos] = useState<string[]>([]);

  async function salvarPagina(comecei: boolean) {
    if (!lendo) return ir();
    setOcupado(true);
    setErroPagina(null);
    try {
      if (comecei && Number(pagina) > 0) await marcarMarca(lendo.id, "pagina", Number(pagina));
      else if (!progresso.some(p => p.usuario_id === eu && (p.status === "terminei" || (p.numero ?? 0) > 0))) await marcarProgresso(lendo.id, "nao_comecei");
    } catch {
      setErroPagina("Não foi possível registrar seu progresso. Tente novamente ou entre no clube para marcar depois.");
      setOcupado(false);
      return;
    }
    ir();
  }

  return (
    <div className={`mx-auto w-full min-w-0 px-5 pt-5 pb-10 sm:px-8 lg:pt-12 ${["entrada", "funciona", "abas"].includes(tela) ? "max-w-[850px]" : "max-w-[520px]"}`}>
      <div className="mb-3 flex min-h-11 items-center justify-between gap-4">
        {passo > 1 ? (
          <button type="button" onClick={() => setPasso(passo - 1)} className="min-h-11 text-[14px] font-semibold text-bordo">← voltar</button>
        ) : <span className="text-[14px] font-semibold text-ameixa">seu clube</span>}
        <span className="text-[12px] tabular-nums text-cinza">{passo} de {telas.length}</span>
      </div>
      <Passos atual={passo} total={telas.length} />

      {tela === "entrada" ? (
        <section className="mt-2">
          <div className={laminas}>
            <Ilustracao src="/brand/cabeceira-gato.webp" cor="linear-gradient(145deg, #FADFA1, #F4B8AD)" />
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <FotoDoClube tamanho={52} />
                <div className="min-w-0">
                  <p className="text-[12px] text-cinza">{criei ? "seu novo clube" : "você chegou ao clube"}</p>
                  <p className="nome-do-clube text-[15px] font-semibold leading-tight text-ameixa [overflow-wrap:anywhere]">{clube.nome}</p>
                </div>
              </div>
              <h1 className={`${titulo} mt-5`}>as histórias ficam melhores <em className="font-normal">em companhia.</em></h1>
              <p className={descricao}>{criei ? "Um cantinho para escolher livros, ler com amigos e guardar as memórias de cada leitura." : "Aqui vocês podem ler no seu ritmo, dividir impressões e descobrir novas histórias juntos."}</p>
              {clube.descricao?.trim() ? <p className="mt-3 border-l-2 border-linha pl-3 text-[14px] italic leading-relaxed text-cinza [overflow-wrap:anywhere]">{clube.descricao}</p> : null}
              {outros.length ? (
                <div className="mt-4 flex items-center gap-3">
                  <Avatares pessoas={outros.map((m) => m.pessoa)} max={5} tamanho={30} />
                  <p className="min-w-0 text-[13px] leading-snug text-cinza [overflow-wrap:anywhere]">{listaNomes} {outros.length === 1 ? "já está aqui" : "já estão aqui"}</p>
                </div>
              ) : null}
              {quemOrganiza.length ? <p className="mt-2 text-[12px] text-cinza">Organização: {quemOrganiza.map((m) => nomeCurto(m.pessoa.nome) || m.pessoa.usuario).join(", ")}</p> : null}
              {lendo ? (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-3">
                  <CapaAuto livro={lendo.livro} className="h-[72px] w-12 flex-none rounded-[4px] shadow-sm" />
                  <div className="min-w-0">
                    <p className="text-[12px] text-cinza">o livro da vez</p>
                    <p className="font-revista text-[19px] leading-tight text-ameixa [overflow-wrap:anywhere]">{tituloLimpo(lendo.livro.titulo)}</p>
                    <p className="text-[12px] text-cinza">{lendo.livro.autor}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
          <button type="button" onClick={seguir} className={`${botao} mt-7`}>conhecer o clube →</button>
        </section>
      ) : tela === "funciona" ? (
        <section>
          <div className={laminas}>
            <Ilustracao src="/brand/gato-lendo-livro-manteiga.webp" cor="linear-gradient(145deg, #F5D995, #F3B8A4)" />
            <div className="min-w-0">
              <h1 className={titulo}>cada um no seu ritmo, <em className="font-normal">mas juntos.</em></h1>
              <p className={descricao}>Acompanhe a leitura de todo mundo sem precisar estar na mesma página.</p>
              <div className="mt-5 space-y-4">
                <Recurso icone="Leitura" titulo="o livro da vez">Marque onde parou e acompanhe o progresso dos membros.</Recurso>
                <Recurso icone="Conversa" titulo="conversa sem spoilers">Troque recados sobre a leitura. O que vem depois da sua página fica protegido.</Recurso>
                {modoEncontro !== "nunca" ? <Recurso icone="Conversa" titulo="encontros">Combinem uma data para conversar sobre o livro.</Recurso> : null}
              </div>
            </div>
          </div>
          <button type="button" onClick={seguir} className={`${botao} mt-7`}>continuar →</button>
        </section>
      ) : tela === "abas" ? (
        <section>
          <div className={laminas}>
            <Ilustracao src="/brand/jornada-grafico-granulado.webp" cor="linear-gradient(145deg, #DDE3F4, #BBC8E8)" />
            <div className="min-w-0">
              <h1 className={titulo}>uma história <em className="font-normal">de cada vez.</em></h1>
              <p className={descricao}>{jeito === "votacao" ? "Sugiram livros e votem para escolher a próxima leitura." : jeito === "sorteio" ? "Sugiram livros e deixem a roleta decidir a próxima leitura." : jeito === "rodizio" ? "Cada pessoa escolhe um livro na sua vez." : "Sugiram livros para quem organiza o clube escolher."}</p>
              <div className="mt-5 space-y-4">
                <Recurso icone="Estante" titulo="estante">Revisite os livros lidos e deixe sua avaliação.</Recurso>
                <Recurso icone="Selos" titulo="conquistas">Colecionem os selos que o clube ganha lendo junto.</Recurso>
                <Recurso icone="Jornada" titulo="ranking">Acompanhe a corrida de cometas e os pontos do clube.</Recurso>
              </div>
            </div>
          </div>
          <button type="button" onClick={seguir} className={`${botao} mt-7`}>continuar →</button>
        </section>
      ) : tela === "lidos" ? (
        <section className="mt-6">
          <div className="mb-5"><Ilustracao src="/celebracoes/livro.webp" cor="#F2CCD3" /></div>
          <h1 className={titulo}>vocês já leram <em className="font-normal">juntos antes?</em></h1>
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
            <AdicionarLido rotulo={jaLemos.length ? "adicionar outro" : "adicionar um livro já lido"} className={jaLemos.length ? botaoLeve : botao} aoAdicionar={(l) => setJaLemos((a) => [...a, l.titulo])} />
          </div>
          <button type="button" onClick={seguir} className={`${jaLemos.length ? botao : botaoLeve} mt-2`}>
            {jaLemos.length ? "continuar →" : "estamos começando agora"}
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
          <h1 className={titulo}>em que página <em className="font-normal">você está?</em></h1>
          {lendo ? <div className="mt-4 flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente p-3"><CapaAuto livro={lendo.livro} className="h-[72px] w-12 flex-none rounded-[4px] shadow-sm" /><div className="min-w-0"><p className="font-revista text-[20px] leading-tight text-ameixa [overflow-wrap:anywhere]">{tituloLimpo(lendo.livro.titulo)}</p><p className="mt-1 text-[13px] text-cinza">{lendo.livro.autor}</p></div></div> : null}
          <p className="mt-1 text-[14px] text-cinza">
            Assim o clube sabe por onde você anda, e a conversa esconde o que vem depois da sua página.
            {fase === "encontro" && encontro
              ? ` O encontro é ${new Date(encontro.quando).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })}.`
              : ""}
          </p>
          <label className="mt-6 flex items-center gap-3 rounded-2xl border border-linha bg-creme-quente px-4">
            <span className="text-[14px] text-cinza">Página</span>
            <input
              inputMode="numeric"
              value={pagina}
              onChange={(e) => setPagina(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
              aria-label="Em que página você está"
              className="min-h-14 w-full bg-transparent text-[20px] font-semibold text-tinta outline-none!"
            />
            {lendo?.livro.paginas ? <span className="flex-none text-[14px] text-cinza">de {lendo.livro.paginas}</span> : null}
          </label>
          {lendo?.livro.paginas && Number(pagina) > lendo.livro.paginas ? <p className="mt-2 text-[13px] text-tinta" role="alert">O livro tem {lendo.livro.paginas} páginas.</p> : null}
          {erroPagina ? <p role="alert" className="mt-3 text-[13px] text-tinta">{erroPagina}</p> : null}
          <button type="submit" disabled={ocupado || !(Number(pagina) > 0) || (!!lendo?.livro.paginas && Number(pagina) > lendo.livro.paginas)} className={`${botao} mt-6`}>
            {ocupado ? "salvando…" : "salvar e entrar no clube"}
          </button>
          <button type="button" disabled={ocupado} onClick={() => salvarPagina(false)} className={`${botaoLeve} mt-2`}>
            ainda não comecei
          </button>
          {erroPagina ? <button type="button" onClick={ir} className={botaoLeve}>entrar e marcar depois</button> : null}
        </form>
      ) : fase === "escolher" ? (
        <section className="mt-6">
          <h1 className={titulo}>{criei ? (jaLemos.length ? "qual vai ser o próximo livro?" : "qual vai ser o primeiro livro?") : "quer sugerir um livro?"}</h1>
          <p className="mt-1 text-[14px] text-cinza">{criei ? "Sugira um para começar a lista. Quem entrar no clube pode sugerir também." : "O clube está escolhendo a próxima leitura. Sua sugestão entra na lista."}</p>
          {sugeriu ? (
            <p className="mt-5 rounded-2xl bg-creme-quente px-4 py-3 text-[14px] text-tinta">
              <b className="font-semibold">{sugeriu}</b> entrou nas sugestões.
            </p>
          ) : (
            <div className="mt-5">
              <BuscarLivro
                rotulo="buscar um livro"
                acao="sugerir"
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
            {sugeriu ? "entrar no clube" : "agora não, entrar no clube"}
          </button>
        </section>
      ) : (
        <section className="mt-6">
          <h1 className="font-revista text-[30px] leading-tight text-ameixa">o clube está fechando {lendo?.livro.titulo ?? "a leitura"}</h1>
          <p className="mt-1 text-[14px] text-cinza">
            O encontro já aconteceu e cada pessoa está dando a sua nota. Se você leu, pode deixar a sua também. Depois, o clube escolhe a próxima leitura.
          </p>
          <button type="button" onClick={() => router.replace(lendo ? `${base}/livro/${lendo.id}#ficha` : base)} className={`${botao} mt-7`}>
            {lendo ? "dar minha nota" : "entrar no clube"}
          </button>
          {lendo ? <button type="button" onClick={ir} className={`${botaoLeve} mt-2`}>entrar no clube</button> : null}
        </section>
      )}
    </div>
  );
}

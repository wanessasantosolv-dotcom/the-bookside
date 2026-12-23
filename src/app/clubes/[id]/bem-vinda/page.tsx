"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CapaAuto } from "@/components/CapaAuto";
import { BuscarLivro } from "@/components/clube/BuscarLivro";
import { nomeCurto, useClube } from "@/components/clube/Contexto";
import { Avatares } from "@/components/clube/Pecas";
import { AdicionarLido } from "@/components/clube/Estante";
import { FotoDoClube } from "@/components/clube/Topo";
import { marcarMarca, marcarProgresso, sugerir } from "@/lib/clubes";
import { tituloLimpo } from "@/lib/titulo-limpo";
import { REGRAS } from "@/components/clube/pontos";

const botao = "min-h-12 w-full rounded-pill bg-bordo px-5 text-[15px] font-semibold text-creme disabled:opacity-50";
const botaoLeve = "min-h-12 w-full rounded-pill px-4 text-[15px] font-semibold text-bordo disabled:opacity-50";

function Passos({ atual, total }: { atual: number; total: number }) {
  return <div role="progressbar" aria-label="progresso do passeio" aria-valuemin={1} aria-valuemax={total} aria-valuenow={atual} className="h-1 rounded-full bg-linha"><div className="h-1 rounded-full bg-bordo transition-[width]" style={{ width: `${atual / total * 100}%` }} /></div>;
}

const titulo = "font-revista text-[28px] leading-[1.12] text-ameixa lg:text-[40px]";
const descricao = "mt-2 text-[14px] leading-relaxed text-cinza lg:text-[16px]";
const demoCard = "rounded-[18px] border border-[#E6D8CB] bg-[#FFFCF8] p-3 text-[#711427] shadow-sm";
const exemplo = "text-[11px] font-semibold text-[#76565A]";
const capas = [
  { titulo: "Piranesi", arquivo: "piranesi--susanna-clarke" },
  { titulo: "Hamnet", arquivo: "hamnet--maggie-o-farrell" },
  { titulo: "Água fresca para as flores", arquivo: "agua-fresca-para-as-flores--valerie-perrin" },
];
function CapaExemplo({ indice, largura = 44 }: { indice: number; largura?: number }) {
  const c = capas[indice];
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/capas-semana/${c.arquivo}.webp`} alt={c.titulo} width={largura} height={largura * 1.5} className="flex-none rounded-[4px] object-cover shadow-sm" style={{ width: largura, height: largura * 1.5 }} />;
}

function Ilustracao({ src, cor }: { src: string; cor: string }) {
  return <div className="relative grid h-[180px] w-full place-items-center overflow-hidden rounded-[26px]" style={{ background: cor }}>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt="" className="absolute inset-0 m-auto h-[85%] w-[90%] object-contain" />
  </div>;
}

function Lamina({ cor, visual, titulo: cabeca, texto, seguir, rotulo = "próximo", aba }: { cor: string; visual: ReactNode; titulo: ReactNode; texto: ReactNode; seguir: () => void; rotulo?: string; aba: string }) {
  return <section className="flex flex-1 flex-col lg:grid lg:grid-cols-2 lg:grid-rows-[1fr_auto_1fr] lg:items-center lg:gap-x-10">
    <div style={{ background: cor }} className="motion-safe:animate-subir mt-3 flex min-h-[330px] min-w-0 flex-col justify-center rounded-[26px] p-4 sm:min-h-[365px] lg:row-span-3 lg:mt-0 lg:min-h-[400px] lg:p-7">{visual}</div>
    <div className="motion-safe:animate-subir pt-5 pb-3 lg:row-start-2 lg:col-start-2 lg:pt-0">
      <p className="mb-1.5 text-[12px] font-bold text-bordo">{aba}</p>
      <h1 className={titulo}>{cabeca}</h1>
      <p className={descricao}>{texto}</p>
    </div>
    <footer className="sticky bottom-0 z-10 mt-auto bg-creme pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:row-start-3 lg:col-start-2 lg:mt-0 lg:self-start">
      <button type="button" className={botao} onClick={seguir}>{rotulo}</button>
    </footer>
  </section>;
}

function LeituraDemo() {
  return <div className="flex min-w-0 flex-col gap-3">
    <div className="flex items-center justify-between text-[#513A63]"><p className="text-[12px] font-bold">leitura do mês</p><span className="text-[10px]">exemplo</span></div>
    <div className={demoCard}>
      <div className="flex items-center gap-3"><CapaExemplo indice={0} largura={48} /><div className="min-w-0"><p className="font-revista text-[20px] leading-tight">Piranesi</p><p className={exemplo}>Susanna Clarke</p></div></div>
      <div className="mt-4 space-y-2.5">
        {[["você", "42%", "#711427"], ["Lili", "68%", "#527039"], ["Ana", "24%", "#334E83"]].map(([nome, porcentagem, cor], i) => <div key={nome} className="flex items-center gap-2">
          <span className="grid size-7 flex-none place-items-center rounded-full text-[11px] font-bold text-white" style={{ background: cor }}>{nome[0]}</span>
          <div className="min-w-0 flex-1"><div className="flex justify-between gap-2 text-[11px]"><span>{nome}</span><b>{porcentagem}</b></div><div className="mt-1 h-1.5 rounded-full bg-[#E6D8CB]"><span className="block h-full origin-left rounded-full motion-safe:animate-[cresce_1s_ease-out_both]" style={{ width: porcentagem, background: cor, animationDelay: `${i * 100}ms` }} /></div></div>
        </div>)}
      </div>
    </div>
    <div className="motion-safe:animate-subir mr-6 rounded-[17px_17px_17px_5px] bg-[#FFFCF8] px-3 py-2.5 text-[13px] text-[#711427]"><p className={exemplo}>Lili · página 34</p>essa história já me pegou!</div>
    <div className="ml-6 flex items-center gap-2 rounded-[17px_17px_5px_17px] bg-[#711427] px-3 py-2.5 text-[12px] text-[#FEE8D6]"><svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="flex-none"><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg><span>spoiler da página 200 · protegido</span></div>
  </div>;
}

function EscolhaDemo({ jeito }: { jeito: string }) {
  return <div className="flex min-w-0 flex-col gap-3">
    <div className="flex justify-between text-[#71344B]"><p className="text-[12px] font-bold">próxima leitura</p><span className="text-[10px]">exemplo</span></div>
    {jeito === "sorteio" ? <div className={`${demoCard} flex flex-col items-center gap-2`}><div className="relative grid size-[168px] place-items-center rounded-full border-[5px] border-[#E6D8CB]" style={{ background: "conic-gradient(#F5A5C6 0deg 180deg,#D5DF96 180deg 360deg)" }}><span className="absolute -top-1 z-10 text-[22px] text-[#711427]">▼</span><div className="flex w-full justify-around"><CapaExemplo indice={0} largura={35} /><CapaExemplo indice={1} largura={35} /></div><span className="absolute grid size-9 place-items-center rounded-full border-2 border-[#FFFCF8] bg-[#711427] font-revista italic text-[#FFFCF8]">b</span></div><p className="text-[13px] font-semibold">a roleta escolhe o livro</p></div> : <div className={demoCard}>
      <p className="mb-3 text-[13px] font-semibold">{jeito === "votacao" ? "votação aberta" : jeito === "rodizio" ? "a vez de escolher" : "sugestões para o clube"}</p>
      {[0,1].map((k) => <div key={k} className="mb-3 flex items-center gap-3 last:mb-0"><CapaExemplo indice={k} /><div className="min-w-0 flex-1"><p className="text-[14px] font-bold">{capas[k].titulo}</p>{jeito === "votacao" ? <><p className={exemplo}>{k ? "1 voto" : "3 votos"}</p><div className="mt-1 h-1.5 rounded-full bg-[#E6D8CB]"><div className="h-full origin-left rounded-full bg-[#711427] motion-safe:animate-[cresce_1s_ease-out_both]" style={{ width: k ? "25%" : "75%" }} /></div></> : <p className={exemplo}>sugestão {k + 1}</p>}</div></div>)}
    </div>}
    <div className={demoCard}><p className="font-revista text-[18px]">livro escolhido</p><div className="mt-2 flex items-center gap-3"><CapaExemplo indice={0} largura={36} /><div><p className="text-[13px] font-bold">Piranesi</p><p className={exemplo}>início e término da leitura</p></div></div></div>
  </div>;
}

function EstanteDemo({ temEncontro }: { temEncontro: boolean }) {
  return <div className="flex min-w-0 flex-col gap-3">
    <div className="flex justify-between text-[#35466C]"><p className="text-[12px] font-bold">a história do clube</p><span className="text-[10px]">exemplo</span></div>
    <div className={demoCard}><p className="font-revista text-[19px]">nossa estante</p><div className="mt-3 flex items-end justify-around gap-2 border-b-[6px] border-[#711427]/80 pb-1">{[0,1,2].map(i=><CapaExemplo key={i} indice={i} largura={48} />)}</div><p className="mt-2 text-center text-[12px] text-[#76565A]"><span className="text-[#9A6B13]">★</span> avaliações e resenhas</p></div>
    <div className="grid grid-cols-2 gap-2"><div className={demoCard}><p className="text-[26px] text-[#9A6B13]">✦</p><p className="text-[13px] font-bold">conquistas</p><p className={exemplo}>selos do clube</p></div><div className={demoCard}><p className="font-revista text-[26px]">1º</p><p className="text-[13px] font-bold">ranking</p><p className={exemplo}>corrida de cometas</p></div></div>
    {temEncontro ? <div className={demoCard}><p className="text-[13px] font-bold">encontros do clube</p><p className={exemplo}>combinem a conversa sobre o livro</p></div> : null}
  </div>;
}

function RankingDemo() {
  const [periodo, setPeriodo] = useState<"semana" | "mês" | "ano">("semana");
  const placares = { semana: [85, 60, 35], mês: [240, 175, 120], ano: [840, 620, 430] };
  const pontos = placares[periodo];
  // Exemplos vindos das mesmas regras do ranking real; valores não são duplicados.
  const regras = ["terminar o livro do clube", "terminar outro livro", "cada dia lendo", "7 dias seguidos lendo"].flatMap(nome =>
    REGRAS.flatMap(grupo => grupo.itens.filter(([texto]) => texto === nome))
  );
  return <div className="flex min-w-0 flex-col gap-2.5">
    <div className="flex items-center justify-between gap-2">
      <div className="flex gap-1" aria-label="período do exemplo">
        {(["semana", "mês", "ano"] as const).map(p => <button key={p} type="button" aria-pressed={periodo === p} onClick={() => setPeriodo(p)} className={`rounded-pill px-2.5 py-1.5 text-[10px] font-semibold ${p === periodo ? "bg-[#711427] text-[#FFFCF8]" : "bg-[#FFFCF8] text-[#711427]"}`}>{p}</button>)}
      </div>
      <span className="text-[10px] text-[#513A63]">exemplo</span>
    </div>
    <div className="relative overflow-hidden rounded-[19px] bg-[#28244B] p-3 text-[#FFF0DC]">
      <div aria-hidden className="pointer-events-none absolute inset-0 text-[#FBDB91] opacity-30">{Array.from({length: 10},(_,i)=><span key={i} className="absolute text-[10px]" style={{ left: `${(i*37)%92+3}%`, top: `${(i*29)%90+3}%` }}>✦</span>)}</div>
      <p className="relative text-center font-revista text-[20px] italic">corrida de cometas</p>
      {["Lili", "você", "Ana"].map((nome,i)=>{
        const cor = ["#D3AC5C", "#E9B8C2", "#8297D1"][i];
        const pct = pontos[i] / pontos[0];
        return <div key={nome} className="relative mt-2 flex items-center gap-2">
          <div className="relative h-[43px] min-w-0 flex-1">
            <p className="text-[10px]">{i+1}º {nome}</p>
            <span aria-hidden className="absolute top-[17px] left-1 h-[21px] origin-left transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `calc((100% - 35px) * ${pct} + 12px)`, background: `linear-gradient(90deg,transparent,${cor})`, clipPath: "polygon(0 50%,100% 0,100% 100%)" }} />
            <span className="absolute top-[9px] grid size-9 -translate-x-1/2 place-items-center transition-[left] duration-500 motion-reduce:transition-none" style={{ left: `calc(18px + (100% - 36px) * ${pct})` }}>
              <svg aria-hidden viewBox="0 0 40 40" className="absolute inset-0 size-full"><polygon points={Array.from({length:14},(_,j)=>{const a=-Math.PI/2+j*Math.PI/7;const r=j%2?12:20;return `${20+r*Math.cos(a)},${20+r*Math.sin(a)}`;}).join(" ")} fill={cor}/></svg>
              <span className="relative grid size-[20px] place-items-center rounded-full bg-[#FFF0DC] text-[10px] font-bold text-[#711427]">{nome[0]}</span>
            </span>
          </div>
          <span className="w-9 flex-none text-right font-revista text-[17px] tabular-nums" style={{color:cor}}>{pontos[i]}</span>
        </div>;
      })}
    </div>
    <div className={demoCard}>
      <p className="mb-2 font-revista text-[17px]">como ganhar pontos</p>
      <ul className="space-y-1.5">{regras.map(([nome,valor])=><li key={nome} className="flex items-center justify-between gap-2 text-[11px] leading-snug"><span>{nome}</span><b className="flex-none rounded-pill bg-[#F3D5DA] px-2 py-0.5 text-[#711427]">+{valor}</b></li>)}</ul>
    </div>
  </div>;
}

type Tela = "entrada" | "funciona" | "escolha" | "abas" | "ranking" | "lidos" | "agora";

/** Quem acabou de entrar: conhece o clube, entende como funciona e já faz a primeira coisa. */
export default function BemVindaPage() {
  const { clube, membros, lendo, jeito, modoEncontro, fase, encontro, eu, progresso, recarregar, organizo } = useClube();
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
  const telas: Tela[] = criei ? ["entrada", "funciona", "escolha", "abas", "ranking", "lidos", "agora"] : ["entrada", "funciona", "escolha", "abas", "ranking", "agora"];
  const tela = telas[passo - 1];
  const seguir = () => { setPasso((p) => Math.min(p + 1, telas.length)); window.scrollTo(0, 0); };
  const passeio = ["entrada", "funciona", "escolha", "abas", "ranking"].includes(tela);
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
    <div className={`mx-auto flex min-h-dvh w-full min-w-0 flex-col px-5 pt-[max(12px,env(safe-area-inset-top))] pb-4 ${passeio ? "max-w-[430px] lg:max-w-[1000px] lg:px-12" : "max-w-[520px]"}`}>
      <header className="sticky top-0 z-20 bg-creme pb-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <button type="button" onClick={() => { if (passo > 1) { setPasso(passo - 1); window.scrollTo(0,0); } else ir(); }} className="min-h-11 text-[13px] font-semibold text-bordo" disabled={ocupado}>voltar</button>
          <span className="text-xs tabular-nums text-cinza">{passo} de {telas.length}</span>
          <button type="button" onClick={ir} disabled={ocupado} className="min-h-11 text-[13px] font-semibold text-cinza">pular passeio</button>
        </div>
        <Passos atual={passo} total={telas.length} />
      </header>

      {tela === "agora" && organizo ? <aside className="mt-4 rounded-2xl border border-linha bg-creme-quente p-4"><p className="text-xs font-semibold text-bordo">primeiros passos</p><h2 className="mt-1 font-revista text-xl text-ameixa">defina as sugestões do mês</h2><p className="mt-2 text-sm text-cinza">Nos ajustes do clube, em “como funciona”, escolha quantos livros cada pessoa pode sugerir por mês: 1, 2, 3 ou livre. Depois, salve a configuração.</p><Link href={`${base}/ajustes#sugestoes-mensais`} className="mt-3 inline-flex min-h-11 items-center rounded-full bg-bordo px-4 text-sm font-semibold text-creme">abrir configurações →</Link></aside> : null}
      {tela === "entrada" ? (
        <Lamina key={tela} cor="#FBDB91" aba="boas-vindas ao clube" titulo={<>as histórias ficam melhores <em>em companhia.</em></>} texto={criei ? "Este é seu cantinho para escolher livros, ler com amigos e guardar as memórias de cada leitura." : "Aqui vocês podem ler no seu ritmo, dividir impressões e descobrir novas histórias juntos."} seguir={seguir} rotulo="vamos nessa" visual={
          <div className="flex flex-col items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/cabeceira-gato.webp" alt="" className="h-[190px] max-w-full object-contain sm:h-[215px]" />
            <div className={`${demoCard} w-full`}>
              <div className="flex items-center gap-3"><FotoDoClube tamanho={48} /><div className="min-w-0"><p className="font-revista text-[22px] leading-tight [overflow-wrap:anywhere]">{clube.nome}</p><p className={exemplo}>{membros.length} {membros.length === 1 ? "membro" : "membros"}</p></div></div>
              {clube.descricao?.trim() ? <p className="mt-2 text-[12px] [overflow-wrap:anywhere]">{clube.descricao}</p> : null}
              {outros.length ? <div className="mt-2 flex items-center gap-2"><Avatares pessoas={outros.map(m=>m.pessoa)} max={5} tamanho={26} /><p className="text-[11px] [overflow-wrap:anywhere]">{listaNomes} {outros.length === 1 ? "já está aqui" : "já estão aqui"}</p></div> : null}
              {quemOrganiza.length ? <p className="mt-2 text-[11px]">organização: {quemOrganiza.map(m=>nomeCurto(m.pessoa.nome) || m.pessoa.usuario).join(", ")}</p> : null}
              {lendo ? <div className="mt-3 flex items-center gap-2 border-t border-[#E6D8CB] pt-2"><CapaAuto livro={lendo.livro} className="h-[50px] w-[34px] flex-none rounded-[4px]" /><div className="min-w-0"><p className={exemplo}>o livro da vez</p><p className="text-[13px] font-bold [overflow-wrap:anywhere]">{tituloLimpo(lendo.livro.titulo)}</p></div></div> : null}
            </div>
          </div>
        } />
      ) : tela === "funciona" ? (
        <Lamina key={tela} cor="#E8D8EE" aba="leitura e conversa" titulo={<>cada um no seu ritmo, <em>mas juntos.</em></>} texto="Marque onde parou, acompanhe a corrida de leitura dos membros e troque recados sem revelar o que ainda não leu." seguir={seguir} visual={<LeituraDemo />} />
      ) : tela === "escolha" ? (
        <Lamina key={tela} cor="#F4D9E2" aba="próximo livro" titulo={<>qual será a próxima <em>história?</em></>} texto={jeito === "votacao" ? "Sugiram livros e votem para escolher a próxima leitura." : jeito === "sorteio" ? "Sugiram livros e deixem a roleta decidir a próxima leitura." : jeito === "rodizio" ? "Cada pessoa escolhe um livro na sua vez." : "Sugiram livros para quem organiza o clube escolher."} seguir={seguir} visual={<EscolhaDemo jeito={jeito} />} />
      ) : tela === "abas" ? (
        <Lamina key={tela} cor="#D6E6F2" aba="estante e conquistas" titulo={<>guardem as histórias <em>de vocês.</em></>} texto={`Guardem sugestões na estante queremos ler e decidam o próximo livro na aba escolhas. Revisitem os lidos e confiram os selos e o ranking na aba clube.${modoEncontro !== "nunca" ? " Combinem encontros para conversar sobre as leituras." : ""}`} seguir={seguir} visual={<EstanteDemo temEncontro={modoEncontro !== "nunca"} />} />
      ) : tela === "ranking" ? (
        <Lamina key={tela} cor="#E4DCEF" aba="ranking do clube" titulo={<>cada leitura faz seu <em>cometa avançar.</em></>} texto="Pontue lendo e participando do clube: terminar livros, mandar recados, avaliar e sugerir leituras. Suas leituras pessoais e sequências também contam. Acompanhe a corrida por semana, mês ou ano." seguir={seguir} visual={<RankingDemo />} />
      ) : tela === "lidos" ? (
        <section className="mt-6">
          <div className="mb-5"><Ilustracao src="/retro/pilha.webp" cor="#F3E5DC" /></div>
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

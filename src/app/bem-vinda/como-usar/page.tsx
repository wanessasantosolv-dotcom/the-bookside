"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { comDestaque } from "@/components/cadastro/titulo";
import { Estrela } from "@/components/cadastro/Arte";
import { pontosEstrela } from "@/components/numeros/MinhaEstrela";
import { Botao } from "@/components/ui/Botao";
import { usePerfil, type LivroSalvo } from "@/lib/perfil-store";
import { useModoEscuro } from "@/components/Aparencia";
import { Frente } from "@/components/perfil/Carteirinha";
import { ArteCarta } from "@/components/entrelinhas/Carta";
import { coresDaCarteirinha } from "@/lib/carteirinha";
import type { CartaId } from "@/lib/entrelinhas";

const atraso = (n: number) => ({ animationDelay: `${n * 90}ms` });

const cartao = "rounded-[18px] border border-linha bg-creme-quente p-4";

const ARQUIVOS: Record<string, string> = {
  "Água fresca para as flores": "agua-fresca-para-as-flores--valerie-perrin",
  "Água fresca": "agua-fresca-para-as-flores--valerie-perrin",
  "Hamnet": "hamnet--maggie-o-farrell",
  "Torto arado": "torto-arado--itamar-vieira-junior",
  "Gilead": "gilead--marilynne-robinson",
  "Piranesi": "piranesi--susanna-clarke",
  "O avesso da pele": "o-avesso-da-pele--jeferson-tenorio",
  "A biblioteca da meia-noite": "a-biblioteca-da-meia-noite--matt-haig",
};

/** capa já guardada no app (nada de busca na internet no passeio); sem arquivo, cai na cor */
function Capa({ titulo, cor, w = 60 }: { titulo: string; cor: string; w?: number }) {
  const arquivo = ARQUIVOS[titulo];
  if (arquivo) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/capas-semana/${arquivo}.webp`} alt={titulo} width={w} height={w * 1.5} loading="eager" decoding="async" className="flex-none rounded-[5px] object-cover shadow-sm" style={{ width: w, height: w * 1.5, background: cor }} />
    );
  }
  return (
    <div className="flex-none rounded-[5px] p-2 font-accent text-[11px] leading-[13px] text-creme italic" style={{ width: w, height: w * 1.5, background: cor }}>
      {titulo}
    </div>
  );
}

/** quatro favoritos com capas guardadas no app, para a carteirinha do passeio já sair completa */
const FAVORITOS_DE_EXEMPLO = ["a-amiga-genial--elena-ferrante", "a-sombra-do-vento--carlos-ruiz-zafon", "piranesi--susanna-clarke", "a-vegetariana--han-kang"]
  .map((slug) => ({ id: slug, titulo: slug.split("--")[0].replace(/-/g, " "), autor: "", capa: `/capas-semana/${slug}.webp` }) as LivroSalvo);

/** a carteirinha de verdade, em miniatura: mostra a frente e vira sozinha para o verso, como no perfil */
function Carteirinha() {
  const p = usePerfil();
  const escuro = useModoEscuro();
  const [virada, setVirada] = useState(false);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setVirada((v) => !v), 2800);
    return () => clearInterval(id);
  }, []);
  const verso = coresDaCarteirinha(p.tema, escuro).verso;
  const carta = (p.cartaLiteraria?.carta ?? "W") as CartaId;
  const leitora = p.tratamento === "m" ? "o leitor" : "a leitora";
  const lado = "absolute inset-0 [backface-visibility:hidden]";
  return (
    <button type="button" aria-label={virada ? "ver a frente da carteirinha" : "ver o verso da carteirinha"} onClick={() => setVirada((v) => !v)} className="relative block h-[378px] w-full flex-none text-left [perspective:1200px]">
      <span className="relative block size-full transition-transform duration-700 ease-[cubic-bezier(.3,.7,.2,1)] [transform-style:preserve-3d]" style={{ transform: virada ? "rotateY(180deg)" : undefined }}>
        <span className={`${lado} shadow-[0_14px_30px_-18px_rgba(43,20,32,.55)] rounded-[20px]`}>
          <Frente estatica escuro={escuro} p={{ nome: p.nome, foto: p.foto, frase: p.frase || "lendo devagar, sentindo tudo", tema: p.tema, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos: FAVORITOS_DE_EXEMPLO }}
            sub={<span>@{p.usuario || "seu.usuario"}</span>} historico={{ livros: 3, paginas: 842, resenhas: 1 }} />
        </span>
        <span className={`${lado} flex items-center gap-4 overflow-hidden rounded-[20px] px-5 shadow-[0_14px_30px_-18px_rgba(43,20,32,.55)] [transform:rotateY(180deg)]`} style={{ background: verso.fundo, color: verso.texto }}>
          <span className="min-w-0 flex-1">
            <span className="text-[10px] tracking-[.3em] uppercase" style={{ color: verso.acento }}>{leitora}</span>
            <span aria-hidden className="mt-2 block font-revista text-[36px] leading-[.6]" style={{ color: verso.acento }}>“</span>
            <span className="block font-revista text-[18px] leading-[1.28]">É preciso ter um caos dentro de si para dar à luz uma estrela.</span>
            <span className="mt-2 block text-[11px]" style={{ color: verso.acento }}>Nietzsche</span>
          </span>
          <span className="flex w-[92px] flex-none flex-col items-center gap-1.5 text-center">
            <span className="text-[9px] tracking-[.18em] uppercase" style={{ color: verso.acento }}>carta literária</span>
            <ArteCarta carta={carta} forma={p.cartaLiteraria?.forma} largura={84} decorativa />
          </span>
        </span>
      </span>
      <span aria-hidden className="absolute -top-2 right-3 z-10 flex h-7 items-center rounded-full bg-black/55 px-2.5 text-[12px] font-semibold text-white">toque para virar</span>
    </button>
  );
}

type PassoTour = { cheio?: boolean; aba: string; titulo: string; texto: string; fundo: string; mock: ReactNode };

const CARTAS = ["viajante-de-mundos", "gata-da-meia-noite", "tecela-de-sonhos"];
const MESES = [34, 52, 78, 46, 60, 88, 40, 70, 96, 64, 82, 58];

/** o modo foco de verdade, em movimento: a tela de preparar, o toque em "começar a ler" e o cronômetro correndo */
function FocoAnimado() {
  const [seg, setSeg] = useState(2);
  useEffect(() => {
    const id = setInterval(() => setSeg((v) => (v + 1) % 600), 1000);
    return () => clearInterval(id);
  }, []);
  const falta = 25 * 60 - seg;
  const rel = `${String(Math.floor(falta / 60)).padStart(2, "0")}:${String(falta % 60).padStart(2, "0")}`;
  return (
    <div className="relative flex min-h-[430px] w-full flex-1 flex-col overflow-hidden rounded-[22px] bg-[#FDEFE3] text-ameixa">
      <div data-foco-demo-topo className="relative z-20 flex bg-[#FDEFE3] flex-none items-center gap-2 px-4 pt-4 pb-2">
        <span className="grid size-8 flex-none place-items-center rounded-full border border-linha bg-white/70 text-bordo">‹</span>
        <span className="font-revista text-[19px] leading-snug text-bordo">modo foco ✸</span>
      </div>
      {/* A imagem ocupa só o espaço do mascote. Seu zoom nunca encobre o título nem os controles. */}
      <div data-foco-demo-arte className="relative z-0 isolate mx-auto min-h-[190px] w-full flex-1 overflow-hidden [clip-path:inset(0)] [transform:translateZ(0)]">
        <Image src="/foco/sem-janela/dia/lendo.webp" alt="mascote lendo no modo foco" fill sizes="340px" className="scale-[1.4] object-contain" />
      </div>
      <div data-foco-demo-controles className="relative z-10 flex-none pt-2 pb-3 text-center">
        <div className="font-revista text-[58px] leading-none text-bordo tabular-nums">{rel}</div>
        <div className="mt-1 text-[11px] text-cinza">de 25 minutos</div>
        <div className="mx-auto mt-2.5 h-1 w-[70%] rounded-full bg-linha"><div className="h-1 rounded-full bg-bordo transition-[width] duration-1000 ease-linear" style={{ width: `${2 + ((seg % 90) / 90) * 96}%` }} /></div>
        <div className="mt-3 flex items-center justify-center gap-4"><span className="grid size-11 place-items-center rounded-full border border-linha bg-white/70 text-[14px]">🔇</span><span className="grid size-14 place-items-center rounded-full bg-bordo text-[18px] text-creme">❚❚</span><span className="grid size-11 place-items-center rounded-full border border-linha bg-white/70 text-bordo">✓</span></div>
      </div>
    </div>
  );
}

/** o livreiro por dentro: o gatinho na estante, a pergunta, a escolha e a prateleira que ele separa */
function LivreiroAnimado() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % 11), 900);
    return () => clearInterval(id);
  }, []);
  const escolheu = t >= 3, achou = t >= 6;
  const opcoes = ["romance de amor", "fantasia", "leve e divertido", "suspense"];
  return (
    <div className="relative flex min-h-[430px] w-full flex-1 flex-col overflow-hidden rounded-[22px] bg-[#F7E3D0]">
      <div className="relative min-h-[238px] flex-1 overflow-hidden bg-[#F9BFCE]">
        <Image src="/biblioteca/sala-rosa-pensando.webp" alt="o livreiro na biblioteca de livros coloridos" fill sizes="(min-width: 1024px) 480px, 360px" className="object-cover object-[50%_62%]" priority />
        <Image src="/biblioteca/sala-rosa-buscando.webp" alt="" aria-hidden fill sizes="(min-width: 1024px) 480px, 360px" className={`object-cover object-[50%_62%] transition-opacity duration-500 ${escolheu && !achou ? "opacity-100" : "opacity-0"}`} />
        <span className={`absolute top-3 right-3 max-w-[64%] rounded-[14px_14px_3px_14px] bg-creme px-3 py-1.5 text-[12px] font-semibold text-ameixa shadow-md transition-all duration-500 ${escolheu ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>quero algo leve e divertido</span>
      </div>
      <div className="relative z-10 flex min-h-[170px] flex-none flex-col justify-center rounded-t-[20px] bg-creme p-3.5 shadow-[0_-6px_20px_#2a0b151a]">
        {achou ? (
          <div className="motion-safe:animate-subir">
            <p className="mb-2 w-fit rounded-[14px_14px_14px_3px] bg-bordo px-3 py-1.5 text-[12px] font-semibold text-creme">separei 3 para você ✦</p>
            <div className="flex justify-center gap-3">
              {[["Piranesi", "#52664e"], ["O avesso da pele", "#b75a6b"], ["A biblioteca da meia-noite", "#35466c"]].map(([ti, c], k) => <span key={ti} className="motion-safe:animate-subir" style={atraso(k)}><Capa titulo={ti} cor={c} w={54} /></span>)}
            </div>
          </div>
        ) : (
          <>
            <p className="font-revista text-[16px] text-ameixa">o que você quer ler?</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {opcoes.map((o) => (
                <span key={o} className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors duration-300 ${escolheu && o === "leve e divertido" ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-bordo"}`}>{o}</span>
              ))}
            </div>
            <div className="mt-2.5 h-9 rounded-full border border-linha bg-creme-quente px-3 text-[12px] leading-9 text-cinza">ou peça do seu jeito</div>
          </>
        )}
      </div>
    </div>
  );
}

/** a propaganda dos clubes: primeiro você cria e personaliza um; depois aparecem vários, cada um com a sua cara */
const CLUBES_DEMO = [
  { nome: "noites de terror", claro: "#D5E5D3", tinta: "#2F5233", livro: "Rebecca", cor: "#2b2b2b" },
  { nome: "fantasia & chá", claro: "#F6E3A6", tinta: "#7a4a12", livro: "Meia-noite", cor: "#35466c" },
  { nome: "dois amores", claro: "#F2D4DC", tinta: "#75132c", livro: "Água fresca", cor: "#C94F6D" },
];
const CORES_CLUBE = ["#DCDDF4", "#D5E5D3", "#F6E3A6", "#F2D4DC"];
const TINTAS_CLUBE = ["#3E4A8C", "#2F5233", "#7a4a12", "#75132c"];

function CartaoClube({ c, className = "", style }: { c: (typeof CLUBES_DEMO)[number]; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`w-[78%] overflow-hidden rounded-[20px] border border-linha bg-creme-quente shadow-[0_16px_24px_-14px_rgba(59,7,22,.6)] ${className}`} style={style}>
      <div className="flex items-center gap-2.5 px-3.5 py-2.5" style={{ background: c.claro, color: c.tinta }}>
        <span className="font-revista grid size-9 flex-none place-items-center rounded-full bg-creme-quente text-[17px]">{c.nome[0]}</span>
        <div className="min-w-0"><p className="font-revista truncate text-[17px] leading-tight">{c.nome}</p><p className="text-[10.5px] opacity-75">4 membros</p></div>
      </div>
      <div className="flex items-center gap-2.5 px-3.5 py-2.5">
        <Capa titulo={c.livro} cor={c.cor} w={34} />
        <div className="min-w-0"><p className="text-[10px] font-bold text-cinza">lendo agora</p><p className="font-revista text-[14px] leading-tight">{c.livro}</p></div>
      </div>
    </div>
  );
}

function ClubeAnimado() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % 16), 700);
    return () => clearInterval(id);
  }, []);
  const varios = t >= 8;
  const cor = t < 3 ? 0 : t < 5 ? 1 : t < 7 ? 2 : 3;
  const nome = "dois amores".slice(0, Math.min(11, Math.max(0, t * 2 - 1)));
  return (
    <div className="relative h-[440px] w-full">
      {/* criando */}
      <div className={`absolute inset-0 flex flex-col gap-3 transition-all duration-700 ${varios ? "pointer-events-none scale-90 opacity-0" : "opacity-100"}`}>
        <div className="overflow-hidden rounded-[22px] border border-linha bg-creme-quente shadow-[0_14px_26px_-18px_rgba(40,10,40,.6)]">
          <div className="flex items-center gap-3 px-4 py-3 transition-colors duration-500" style={{ background: CORES_CLUBE[cor], color: TINTAS_CLUBE[cor] }}>
            <span className="font-revista grid size-11 flex-none place-items-center rounded-full bg-creme-quente text-[20px]">{nome[0] ?? "·"}</span>
            <div className="min-w-0"><p className="font-revista truncate text-[22px] leading-tight">{nome || "seu clube"}</p><p className="text-[11px] opacity-75">4 membros · clube de romance</p></div>
          </div>
          <div className="flex items-center gap-3 p-4">
            <Capa titulo="Água fresca para as flores" cor="#C94F6D" w={44} />
            <div className="min-w-0"><p className="text-[10px] font-bold text-cinza">livro do mês</p><p className="font-revista text-[16px] leading-tight">Água fresca para as flores</p></div>
          </div>
        </div>
        <div className="rounded-[22px] border border-linha bg-creme-quente p-4">
          <p className="text-[11px] font-bold text-cinza">cor do clube</p>
          <div className="mt-2 flex gap-2.5">
            {CORES_CLUBE.map((c, k) => <span key={c} className="size-8 rounded-full border-[3px] transition-all duration-300" style={{ background: c, borderColor: k === cor ? "#75132C" : "#FFFCF8", transform: k === cor ? "scale(1.12)" : "none" }} />)}
          </div>
          <p className="mt-4 text-[11px] font-bold text-cinza">nome</p>
          <div className="font-revista mt-1.5 flex h-10 items-center rounded-full border border-linha px-4 text-[16px] text-bordo">{nome}<span className="ml-0.5 h-4 w-[1.5px] animate-pulse bg-bordo" /></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["votação", "metas", "encontros", "chat sem spoiler"].map((x, k) => <span key={x} className={`rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors duration-500 ${t > 3 + k ? "bg-bordo text-[#F6E7BC]" : "bg-[#F1E2E4] text-bordo"}`}>{x}{t > 3 + k ? " ✓" : ""}</span>)}
          </div>
        </div>
      </div>
      {/* e tem vários */}
      <div className={`absolute inset-0 transition-opacity duration-700 ${varios ? "opacity-100" : "pointer-events-none opacity-0"}`}>
        {CLUBES_DEMO.map((c, k) => (
          <CartaoClube key={c.nome} c={c} className="absolute transition-all duration-700"
            style={{ left: `${[4, 20, 8][k]}%`, top: varios ? [10, 112, 222][k] : 150, transform: `rotate(${[-6, 5, -3][k]}deg)`, zIndex: k + 1, transitionDelay: `${k * 140}ms` }} />
        ))}
        <p className="font-revista absolute inset-x-0 bottom-3 text-center text-[19px] text-bordo">um clube pra cada <i>jeito de ler</i></p>
      </div>
    </div>
  );
}

/** os jeitos de ler junto: a dois, em clube ou em uma leitura pública */
function JuntosJeitos() {
  const itens = [
    ["com amigos", "chame quem você quiser e leiam o mesmo livro", "#F2D4DC", "📖"],
    ["clube", "um grupo fixo, com livro do mês e votação", "#DCDDF4", "✦"],
    ["pública", "entre em uma leitura aberta e conheça gente", "#D5E5D3", "☼"],
  ];
  return (
    <div className="flex w-full flex-col gap-3">
      {itens.map(([t, d, cor, ic], k) => (
        <div key={t} className="animate-subir flex items-center gap-4 rounded-[22px] border border-linha bg-creme-quente p-4 shadow-[0_12px_20px_-14px_rgba(59,7,22,.5)]" style={atraso(k * 2)}>
          <span className="grid size-14 flex-none place-items-center rounded-[18px] text-[24px]" style={{ background: cor }} aria-hidden>{ic}</span>
          <div className="min-w-0 flex-1">
            <p className="font-revista text-[22px] leading-tight text-ameixa">{t}</p>
            <p className="font-revista mt-0.5 text-[13.5px] leading-snug text-cinza">{d}</p>
          </div>
          <span aria-hidden className="text-[22px] text-bordo">›</span>
        </div>
      ))}
      <div className="mt-1 flex items-center justify-center gap-2 text-[12px] font-bold text-[#5a3b73]">
        <span className="flex">{["#75132C", "#52664e", "#35466c"].map((c, k) => <span key={c} className="grid size-6 place-items-center rounded-full border-2 border-creme-quente text-[10px] text-white" style={{ background: c, marginLeft: k ? -8 : 0 }}>{"abc"[k]}</span>)}</span>
        sem spoiler, para todo mundo
      </div>
    </div>
  );
}

/** leitura a dois: cada um no seu ritmo, e a conversa só mostra o que você já leu */
function JuntosTrilha() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % 12), 800);
    return () => clearInterval(id);
  }, []);
  const eu = 40 + Math.min(t, 6) * 2, ela = 58 + Math.min(t, 6) * 2;
  const chegou = t >= 8;
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex items-center gap-3">
        <Capa titulo="Piranesi" cor="#52664e" w={44} />
        <div><p className="font-revista text-[21px] leading-tight text-[#3b0716]">Piranesi</p><p className="text-[12px] text-cinza">com Lili · até 18 de dez</p></div>
      </div>
      <div className="relative h-[116px] rounded-[22px] border border-linha bg-creme-quente">
        <span className="absolute inset-x-6 top-[56px] border-t-2 border-dashed border-linha" />
        <span className="absolute top-[55px] left-6 h-[3px] rounded-full bg-bordo transition-[width] duration-700" style={{ width: `calc(${eu}% - 24px)` }} />
        <span className="absolute top-[28px] grid size-[34px] -translate-x-1/2 place-items-center rounded-full border-2 border-creme-quente bg-bordo text-[10px] font-bold text-white transition-[left] duration-700" style={{ left: `${eu}%` }}>você</span>
        <span className="absolute top-[62px] grid size-[34px] -translate-x-1/2 place-items-center rounded-full border-2 border-creme-quente bg-oliva text-[12px] font-bold text-white transition-[left] duration-700" style={{ left: `${ela}%` }}>L</span>
        <span className="absolute top-[44px] right-3 text-[20px] text-bordo" aria-hidden>✸</span>
        <span className="absolute bottom-2 left-4 text-[11px] text-cinza">você · pág. {300 + Math.min(t, 6) * 8}</span>
        <span className="absolute right-4 bottom-2 text-[11px] font-bold text-oliva">Lili · pág. {380 + Math.min(t, 6) * 8}</span>
      </div>
      <div className="animate-subir mr-14 rounded-[18px_18px_18px_4px] border border-linha bg-creme-quente px-3.5 py-3 text-[13px]" style={atraso(2)}>
        <p className="mb-0.5 text-[10.5px] text-cinza">Lili · na página 120</p>essa carta me pegou de jeito.
      </div>
      <div className={`ml-14 flex items-center gap-2.5 rounded-[18px_18px_4px_18px] px-3.5 py-3 text-[13px] transition-colors duration-700 ${chegou ? "bg-creme-quente text-ameixa" : "bg-bordo text-[#F6E7BC]"}`}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="flex-none">{chegou ? <path d="M6 11h12v9H6zM8 11V8a4 4 0 017.5-2" /> : <path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" />}</svg>
        {chegou ? "agora você chegou na pág. 390: o spoiler abriu" : "um spoiler da pág. 390 · escondido até você chegar lá"}
      </div>
    </div>
  );
}

/** os desafios por dentro: cartões soltos, com o selo de cada um, em vez de barra + estrelinhas soltas */
function DesafiosAnimado() {
  return (
    <div className="relative flex min-h-[430px] w-full flex-1 items-center justify-center overflow-hidden rounded-[22px] bg-[#F6E3A6]">
      <div className="relative h-[230px] w-full max-w-[300px]">
        <div className="animate-subir absolute left-0 top-[30px] w-[150px] -rotate-[7deg] rounded-[16px] bg-[#FFF8E6] p-2.5 shadow-[0_12px_20px_-12px_rgba(120,70,10,.45)]">
          <div className="mb-2 flex h-[66px] items-center justify-center rounded-[10px] bg-[#f1dfa0]">
            <svg width="40" height="40" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" fill="#75132c" />
              <circle cx="50" cy="50" r="46" fill="none" stroke="#f9f6ee" strokeWidth="1.4" strokeDasharray="2.4 2.8" opacity=".8" />
              <text x="50" y="40" textAnchor="middle" fontSize="22" fontWeight="700" fill="#f9f6ee">3</text>
              <text x="50" y="62" textAnchor="middle" fontSize="9" fill="#ecaabb">de 5 livros</text>
            </svg>
          </div>
          <p className="text-[10.5px] font-bold text-bordo">desafio de dezembro</p>
          <p className="mt-0.5 text-[9.5px] font-bold opacity-75">faltam 2 livros</p>
          <div className="mt-1.5 h-[5px] rounded-full bg-[#EADFC3]"><div className="h-full w-3/5 rounded-full bg-bordo" /></div>
        </div>
        <div className="animate-subir absolute right-1 top-0 w-[150px] rotate-[6deg] rounded-[16px] bg-[#FFF8E6] p-2.5 shadow-[0_12px_20px_-12px_rgba(120,70,10,.45)]" style={atraso(1)}>
          <div className="mb-2 flex h-[66px] items-center justify-center rounded-[10px] bg-[#d9b98c]">
            <svg width="42" height="42" viewBox="0 0 100 100">
              <rect x="6" y="6" width="88" height="88" rx="10" fill="#4d0c1c" />
              <g fill="#f9f6ee" opacity=".92">
                <rect x="22" y="22" width="18" height="18" rx="3" /><rect x="44" y="22" width="18" height="18" rx="3" />
                <rect x="22" y="44" width="18" height="18" rx="3" fillOpacity=".3" /><rect x="44" y="44" width="18" height="18" rx="3" />
                <rect x="22" y="66" width="18" height="18" rx="3" fillOpacity=".3" /><rect x="44" y="66" width="18" height="18" rx="3" fillOpacity=".3" />
              </g>
            </svg>
          </div>
          <p className="text-[10.5px] font-bold text-bordo">bingo literário</p>
          <p className="mt-0.5 text-[9.5px] font-bold opacity-75">com 4 amigas</p>
          <div className="mt-1.5 flex">{["#C94F6D", "#6C8FC9", "#52664e"].map((c) => <span key={c} className="-mr-1.5 size-4 rounded-full border-2 border-[#FFF8E6]" style={{ background: c }} />)}</div>
        </div>
        <div className="animate-subir absolute bottom-0 left-[84px] z-[1] w-[150px] -rotate-[2deg] rounded-[16px] bg-[#FFF8E6] p-2.5 shadow-[0_12px_20px_-12px_rgba(120,70,10,.45)]" style={atraso(2)}>
          <div className="mb-2 flex h-[66px] items-center justify-center rounded-[10px] bg-[#c9d0ee]">
            <svg width="38" height="38" viewBox="0 0 100 100">
              <path d="M8 86Q30 68 50 80T92 72V92H8Z" fill="#2B3A66" />
              <circle cx="30" cy="34" r="9" fill="#2B3A66" /><circle cx="50" cy="26" r="9" fill="#2B3A66" /><circle cx="70" cy="34" r="9" fill="#2B3A66" />
            </svg>
          </div>
          <p className="text-[10.5px] font-bold text-bordo">clássicos do ano</p>
          <p className="mt-0.5 text-[9.5px] font-bold opacity-75">meta: 6 livros</p>
        </div>
      </div>
    </div>
  );
}

/** a estrela do ritmo acendendo, sem entregar a coleção — só o gostinho e o cartão de verdade do perfil */
function RitmoAnimado() {
  return (
    <div className="relative min-h-[430px] w-full flex-1 overflow-hidden rounded-[22px] bg-[#591020]">
      <svg aria-hidden className="absolute inset-0" width="100%" height="100%" viewBox="0 0 390 420">
        {[[70, 60], [320, 90], [260, 40], [110, 340], [340, 300], [40, 250]].map(([x, y], k) => (
          <circle key={k} cx={x} cy={y} r={k % 2 ? 1 : 1.4} fill="#f7d6b4" opacity={0.3 + (k % 2) * 0.1} />
        ))}
      </svg>
      <div className="relative flex h-full min-h-[430px] flex-col items-center justify-center gap-6 px-6">
        <div className="relative size-[148px]">
          <svg aria-hidden viewBox="0 0 120 120" width="148" height="148" className="motion-safe:animate-pulse">
            <circle cx="60" cy="60" r="58" fill="url(#ritmo-halo)" />
            <defs><radialGradient id="ritmo-halo"><stop stopColor="#fff4e4" stopOpacity=".7" /><stop offset="1" stopColor="#fff4e4" stopOpacity="0" /></radialGradient></defs>
          </svg>
          <svg aria-hidden viewBox="0 0 120 120" width="148" height="148" className="absolute inset-0 animate-[brilha_2.4s_ease-in-out_infinite]">
            <g transform="translate(28 28)"><polygon points={pontosEstrela} fill="#fff4e4" stroke="#fff4e4" strokeWidth="1.2" /></g>
          </svg>
        </div>
        <div className="flex w-full max-w-[280px] items-center gap-2.5 rounded-[16px] bg-[#f6e9cf] px-3.5 py-2.5 shadow-md">
          <svg aria-hidden viewBox="0 0 120 120" width="30" height="30" className="flex-none"><g transform="translate(28 28)"><polygon points={pontosEstrela} fill="#fff4e4" stroke="#75132c" strokeWidth="2.6" /></g></svg>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-bold text-ameixa">1 dia entre páginas</span>
            <span className="block text-[11px] text-[#8a6a1f]">seu ritmo de leitura neste mês</span>
          </span>
          <span className="text-lg text-bordo">›</span>
        </div>
      </div>
    </div>
  );
}

const VISTAS = ["prateleiras flutuantes", "móvel", "grade", "lista"] as const;
const LIVROS_VISTAS = [
  { t: "Água fresca para as flores", a: "Valérie Perrin", f: "agua-fresca-para-as-flores--valerie-perrin" },
  { t: "Hamnet", a: "Maggie O'Farrell", f: "hamnet--maggie-o-farrell" },
  { t: "Torto arado", a: "Itamar Vieira Junior", f: "torto-arado--itamar-vieira-junior" },
  { t: "Gilead", a: "Marilynne Robinson", f: "gilead--marilynne-robinson" },
  { t: "Piranesi", a: "Susanna Clarke", f: "piranesi--susanna-clarke" },
  { t: "A biblioteca da meia-noite", a: "Matt Haig", f: "a-biblioteca-da-meia-noite--matt-haig" },
  { t: "A amiga genial", a: "Elena Ferrante", f: "a-amiga-genial--elena-ferrante" },
  { t: "A sombra do vento", a: "Carlos Ruiz Zafón", f: "a-sombra-do-vento--carlos-ruiz-zafon" },
];
/** onde cada livro fica em cada forma de ver a estante (área de 300 x 340) */
function lugarNaVista(vista: number, i: number): { x: number; y: number; w: number } {
  const col = i % 4, linha = i < 4 ? 0 : 1;
  if (vista <= 1) return { x: 17 + col * 70, y: linha ? 176 : 40, w: 56 };
  if (vista === 2) return { x: 12 + col * 72, y: linha ? 172 : 38, w: 60 };
  return { x: 16, y: 8 + i * 41, w: 26 };
}

/**
 * A estante mudando de forma sozinha, como no app: prateleiras flutuantes, móvel
 * (madeira com fundo escuro, tábuas com borda), grade e lista, com os mesmos livros se mexendo.
 */
function VistasAnimado() {
  const [vista, setVista] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setVista((v) => (v + 1) % VISTAS.length), 2800);
    return () => clearInterval(t);
  }, []);
  const movel = vista === 1;
  return (
    <div className="relative flex min-h-[430px] w-full flex-1 flex-col items-center justify-center gap-5 overflow-hidden rounded-[22px] bg-[#C9D0EE] px-4 py-5">
      <p key={vista} aria-live="polite" className="animate-subir font-revista text-[22px] leading-none text-[#26324f]">{VISTAS[vista]}</p>
      <div className="relative h-[340px] w-[300px] max-w-full">
        {/* o móvel: moldura de madeira, fundo escuro e sombra por dentro, como no app */}
        <span aria-hidden className="absolute top-[14px] bottom-[47px] left-0 right-0 rounded-sm border-[7px] border-[#80563C] bg-[#573723] shadow-[inset_0_4px_16px_#00000035] transition-all duration-700" style={{ opacity: movel ? 1 : 0, transform: movel ? "none" : "scale(.94)" }} />
        {[40 + 84, 176 + 84].map((y, k) => (
          <span key={y}>
            {/* prateleira flutuante: só a tábua */}
            <span aria-hidden className="absolute left-3 right-3 h-[8px] rounded-[3px] bg-[#AC805C] shadow-[0_8px_10px_-4px_rgba(60,40,10,.45)] transition-all duration-700" style={{ top: y, opacity: vista === 0 ? 1 : 0, transform: vista === 0 ? "none" : `scaleX(.7) translateY(${k ? 10 : -10}px)` }} />
            {/* tábua do móvel: face clara de cima e borda em degradê */}
            <span aria-hidden className="absolute left-[7px] right-[7px] transition-opacity duration-700" style={{ top: y, opacity: movel ? 1 : 0 }}>
              <span className="block h-[6px] bg-[#AC805C]" style={{ clipPath: "polygon(3% 0,97% 0,100% 100%,0 100%)" }} />
              <span className="block h-[12px] rounded-b-sm shadow-[0_5px_7px_-4px_#38251b66]" style={{ background: "linear-gradient(#80563C,#573723)" }} />
            </span>
          </span>
        ))}
        {LIVROS_VISTAS.map((l, i) => {
          const p = lugarNaVista(vista, i);
          return (
            <div key={l.f} className="absolute z-[1] transition-all duration-[800ms] ease-[cubic-bezier(.3,.9,.3,1)] motion-reduce:transition-none" style={{ left: p.x, top: p.y, width: p.w, height: p.w * 1.5 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/capas-semana/${l.f}.webp`} alt={l.t} className="size-full rounded-[3px] object-cover shadow-[0_6px_12px_-5px_rgba(38,50,79,.55)]" loading="eager" decoding="async" />
              <span className="absolute top-1/2 left-[calc(100%+12px)] w-[200px] -translate-y-1/2 text-left text-[#26324f] transition-opacity duration-500" style={{ opacity: vista === 3 ? 1 : 0, transitionDelay: vista === 3 ? "450ms" : "0ms" }}>
                <span className="block truncate text-[12px] font-bold">{l.t}</span>
                <span className="block truncate text-[10.5px] opacity-70">{l.a}</span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const TOUR: PassoTour[] = [
  {
    aba: "início", titulo: "atualize onde *parou*.", fundo: "#F3D5DA",
    texto: "acompanhe o livro atual, registre a página, compartilhe seu avanço ou finalize a leitura.",
    mock: (
      <>
        <div className={`${cartao} animate-subir !border-0 !bg-bordo text-creme`}>
          <div className="flex gap-3.5">
            <Capa titulo="Água fresca para as flores" cor="#C94F6D" w={72} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-bold opacity-70">lendo agora</div>
              <div className="font-revista mt-1 text-[17px] leading-[21px]">Água fresca para as flores</div>
              <div className="mt-3.5 h-1.5 rounded-full bg-white/25"><div className="h-1.5 w-[73%] origin-left animate-[cresce_1.2s_.3s_ease-out_both] rounded-full bg-manteiga" /></div>
              <div className="mt-1.5 text-[12px] opacity-80">página 350 de 480</div>
            </div>
          </div>
        </div>
        <div className="flex gap-2.5">
          <span className="animate-subir flex h-11 flex-1 items-center justify-center rounded-pill bg-bordo text-[13px] font-bold text-creme" style={atraso(2)}>anotar página</span>
          <span className="animate-subir flex h-11 flex-1 items-center justify-center rounded-pill bg-manteiga text-[13px] font-bold text-[#3b0716]" style={atraso(3)}>terminei ✓</span>
        </div>
      </>
    ),
  },
  {
    cheio: true, aba: "modo foco", titulo: "um momento só *seu*.", fundo: "#F6E3A6",
    texto: "toque em começar a ler, escolha o tempo e deixe o cronômetro correr com o mascote. pause quando precisar.",
    mock: <FocoAnimado />,
  },
  {
    aba: "estantes", titulo: "cada livro no seu *lugar*.", fundo: "#DDE5F5",
    texto: "organize lendo, quero ler e lidos, crie estantes, importe seu histórico do Goodreads e use o + para adicionar livros.",
    mock: (
      <>
        {[
          ["lendo", [["Água fresca", "#C94F6D"], ["Hamnet", "#52664e"]]],
          ["quero ler", [["Torto arado", "#35466c"], ["Gilead", "#C07A4C"]]],
        ].map(([nome, livros], r) => (
          <div key={nome as string}>
            <div className="mb-2 text-[12px] font-bold text-[#2B3A66]">{nome as string}</div>
            <div className="flex items-end gap-2 rounded-[4px] border-b-8 border-[#c98a5e] px-1.5">
              {(livros as string[][]).map(([t, c], k) => <span key={t} className="animate-subir" style={atraso(r * 2 + k)}><Capa titulo={t} cor={c} /></span>)}
              {nome === "quero ler" ? <span className="flex h-[90px] w-[60px] flex-none animate-[pop_.5s_.6s_both] items-center justify-center rounded-[5px] border-2 border-dashed border-[#2B3A66]/40 text-[22px] text-[#2B3A66]">+</span> : null}
            </div>
          </div>
        ))}
      </>
    ),
  },
  {
    cheio: true, aba: "estantes", titulo: "veja seus livros do *seu jeito*.", fundo: "#C9D0EE",
    texto: "prateleiras flutuantes, móvel com fundo, grade ou lista: troque quando quiser. os livros são os mesmos, só muda a forma de olhar.",
    mock: <VistasAnimado />,
  },
  {
    aba: "explorar", titulo: "encontre novas *histórias*.", fundo: "#D8E8D2",
    texto: "receba indicações pelos seus gostos, descubra estantes públicas e pergunte ao livreiro o que você quer sentir.",
    cheio: true, mock: <LivreiroAnimado />,
  },
  {
    aba: "juntos", titulo: "leia *junto*, do seu jeito.", fundo: "#E8D8EE",
    texto: "com amigos, em um clube ou em uma leitura pública: escolha com quem você quer ler.",
    mock: <JuntosJeitos />,
  },
  {
    aba: "juntos", titulo: "leia junto, *sem spoiler*.", fundo: "#E8D8EE",
    texto: "cada um no seu ritmo: acompanhe o progresso e converse sem estragar o que ainda não leu.",
    mock: <JuntosTrilha />,
  },
  {
    aba: "clubes", titulo: "crie o *seu* clube.", fundo: "#F4D9E2",
    texto: "dê nome e cor, escolha o livro do mês, abra votações e combine metas. e o bookside comporta quantos clubes você quiser.",
    mock: <ClubeAnimado />,
  },
  {
    aba: "comunidade", titulo: "a leitura rende *conversa*.", fundo: "#F8DCC8",
    texto: "compartilhe pensamentos e atualizações, acompanhe amigos, curta, responda e converse sobre livros.",
    mock: (
      <>
        <div className={cartao}>
          <div className="flex items-center gap-2"><span className="flex size-9 items-center justify-center rounded-full bg-rosa-fundo text-bordo">a</span><span className="text-xs font-bold">@amiga.leitora</span></div>
          <p className="mt-2 text-[14px] leading-snug">terminei Hamnet chorando no ônibus. alguém lendo também?</p>
          <div className="mt-3 flex gap-4 text-[12px] font-bold text-bordo"><span className="animate-[pop_.5s_.5s_both]">♥ 24</span><span>💬 6</span></div>
        </div>
        <div className={`${cartao} animate-subir text-[13px]`} style={atraso(2)}><b>@leitor.noturno</b> <span className="text-cinza">respondeu: agora mesmo!</span></div>
      </>
    ),
  },
  {
    aba: "clubes", titulo: "um clube, muitas *histórias*.", fundo: "#F3D5DA",
    texto: "escolham o próximo livro, votem, combinem encontros e acompanhem a leitura e as resenhas do grupo.",
    mock: (
      <>
        <div className={cartao}><div className="flex items-center gap-3"><Estrela tamanho={40} cor="#b75a6b" /><div><p className="font-revista text-lg">clube das entrelinhas</p><p className="text-xs text-cinza">leitura do mês · 4 participantes</p></div></div></div>
        <div className={`${cartao} animate-subir`} style={atraso(2)}>
          <p className="mb-2 text-xs font-bold text-cinza">votação do próximo livro</p>
          {[["Piranesi", 70], ["Circe", 45]].map(([t, v], k) => <div key={t as string} className="mb-2 last:mb-0"><div className="flex justify-between text-[12px] font-bold"><span>{t}</span><span>{v}%</span></div><div className="h-2 rounded-full bg-linha"><div className="h-2 origin-left animate-[cresce_1s_.4s_ease-out_both] rounded-full bg-bordo" style={{ width: `${v}%`, animationDelay: `${0.4 + k * 0.2}s` }} /></div></div>)}
        </div>
      </>
    ),
  },
  {
    aba: "resenhas e grifos", titulo: "guarde o que te *marcou*.", fundo: "#FBE6A8",
    texto: "registre frases e anotações, faça sua ficha de leitura, avalie o livro e guarde tudo no seu caderninho de leitura.",
    mock: (
      <>
        <div className={cartao}><p className="text-xs font-bold text-cinza">grifos · página 42</p><p className="mt-2 font-revista text-lg leading-snug"><span className="bg-manteiga/70 px-0.5">uma frase para voltar depois.</span></p></div>
        <div className="mx-auto w-full max-w-[280px] -rotate-2 animate-subir rounded-[6px_20px_20px_6px] border-l-8 border-bordo bg-creme-quente p-5 shadow-sm" style={atraso(2)}><p className="font-accent text-xs italic text-bordo">meu caderninho</p><p className="mt-3 font-revista text-xl">memórias de leitura</p><p className="mt-1 text-[12px] text-cinza">capa, páginas e etiquetas do seu jeito</p></div>
      </>
    ),
  },
  {
    aba: "jornada", titulo: "veja sua *jornada*.", fundo: "#D6E6F2",
    texto: "páginas, livros, gêneros, autoria, ritmo e recordes: tudo o que você lê vira números e gráficos no seu perfil, mês a mês.",
    mock: (
      <>
        <div className="grid grid-cols-3 gap-2">
          {[["30", "livros"], ["8,4 mil", "páginas"], ["março", "melhor mês"]].map(([n, r], k) => <div key={r} className="animate-subir rounded-[16px] bg-white/70 p-3 text-center" style={atraso(k)}><div className="font-revista text-[21px] leading-none text-bordo">{n}</div><div className="mt-1 text-[10px] font-bold text-cinza">{r}</div></div>)}
        </div>
        <div className={`${cartao} !bg-white/70`}>
          <div className="flex h-[110px] items-end gap-[5px]">
            {MESES.map((h, k) => <span key={k} className="flex-1 origin-bottom animate-[altura_.8s_ease-out_both] rounded-t-[4px]" style={{ height: `${h}%`, background: k === 8 ? "#E9B84A" : "#711427", animationDelay: `${0.15 + k * 0.06}s` }} />)}
          </div>
          <div className="mt-2 flex justify-between text-[10px] font-bold text-cinza"><span>jan</span><span>jun</span><span>dez</span></div>
        </div>
      </>
    ),
  },
  {
    aba: "retrospectiva", titulo: "seu ano em *livros*.", fundo: "#C9D0EE",
    texto: "no fim de cada mês e do ano, o bookside monta uma retrospectiva animada com seus números, citações e o mapa das suas leituras, pronta para compartilhar.",
    mock: (
      <div className="relative overflow-hidden rounded-[22px] bg-gradient-to-b from-[#1B2557] to-[#2D3A7C] p-5 text-center text-creme">
        {[["10%", "12%"], ["86%", "10%"], ["18%", "70%"], ["78%", "76%"], ["50%", "6%"]].map(([x, y], k) => <span key={k} aria-hidden className="absolute animate-[brilha_2.8s_ease-in-out_infinite] text-manteiga" style={{ left: x, top: y, animationDelay: `${k * 0.5}s` }}>✦</span>)}
        <p className="relative text-[11px] font-bold tracking-widest opacity-70">2026</p>
        <p className="font-revista relative mt-1 text-[30px] leading-[1.05]">seu ano em <i className="text-manteiga">livros</i></p>
        <div className="relative mt-4 flex justify-center gap-5">
          {[["30", "livros"], ["8.420", "páginas"]].map(([n, r], k) => <div key={r} className="animate-subir" style={atraso(k + 1)}><div className="font-revista text-[28px] leading-none text-manteiga">{n}</div><div className="text-[11px] opacity-75">{r}</div></div>)}
        </div>
        <span className="relative mt-4 inline-block animate-[pop_.6s_.8s_both] rounded-pill bg-manteiga px-4 py-2 text-[12px] font-bold text-[#1B2557]">compartilhar ›</span>
      </div>
    ),
  },
  {
    aba: "teste nas entrelinhas", titulo: "descubra sua *carta*.", fundo: "#EBD3E8",
    texto: "responda ao teste nas entrelinhas e descubra qual carta literária é a sua. dá para compartilhar o resultado e comparar com amigos.",
    mock: (
      <div className="flex flex-col items-center gap-3">
        <div className="relative h-[196px] w-full">
          {CARTAS.map((c, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c} src="/nas-entrelinhas/cartas/verso.webp" alt="" width={100} height={172} className="absolute top-2 left-1/2 w-[100px] animate-[leque_.9s_ease-out_both] rounded-[10px] shadow-[0_14px_22px_-10px_rgba(40,10,40,.6)]" style={{ ["--giro" as string]: `${(k - 1) * 13}deg`, ["--x" as string]: `${(k - 1) * 58 - 47}px`, zIndex: k === 1 ? 2 : 1, animationDelay: `${k * 0.15}s` }} />
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-pill bg-[#4A2150] px-4 py-2 text-[12px] font-bold text-creme"><span className="animate-[brilha_2.4s_ease-in-out_infinite]">✦</span> 10 perguntas · 2 minutos</div>
      </div>
    ),
  },
  {
    cheio: true, aba: "desafios", titulo: "cada página é uma *conquista*.", fundo: "#F6E3A6",
    texto: "participe de desafios, sozinha ou com amigas, acompanhe seu ritmo e desbloqueie um selo diferente a cada meta cumprida.",
    mock: <DesafiosAnimado />,
  },
  {
    cheio: true, aba: "seu ritmo", titulo: "acenda sua *estrela*.", fundo: "#591020",
    texto: "a cada dia que você lê, ela acende um pouco mais. quanto mais constante o seu ritmo, mais ela muda — o resto é surpresa pra você descobrir lendo.",
    mock: <RitmoAnimado />,
  },
  {
    aba: "você", titulo: "sua identidade *literária*.", fundo: "#F3D5DA",
    texto: "seus favoritos, gostos, conquistas e a carteirinha de leitora ficam no perfil, prontos para compartilhar.",
    mock: (
      <>
        <Carteirinha />
      </>
    ),
  },
];

/** a cena da abertura (1000x1500): troque este arquivo para mudar a ilustração */
const ILUSTRACAO_ABERTURA = "/passeio/boas-vindas-cena.webp";

/** a primeira tela do passeio: a cena do gato guiando até o livro, com o texto numa faixa amarela embaixo */
function Abertura({ comecar, pular }: { comecar: () => void; pular: () => void }) {
  return (
    <div className="min-h-dvh bg-mesa lg:bg-[#FBDB91]">
      <main className="relative mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-[#FBDB91] text-[#4a1623]">
        <div className="relative min-h-0 flex-1 overflow-hidden bg-[#8AB3E3]">
          <Image src={ILUSTRACAO_ABERTURA} alt="o gato do bookside, seu guia, carregando uma estrela dourada por um caminho que sai de um livro aberto" fill priority sizes="430px" className="object-cover object-[50%_72%]" />
          <button type="button" onClick={pular} className="absolute top-[max(12px,env(safe-area-inset-top))] right-3 z-10 flex min-h-11 items-center rounded-full bg-white/80 px-4 text-[13px] font-bold text-bordo">pular</button>
        </div>
        <div className="relative z-10 -mt-7 rounded-t-[30px] bg-[#FBDB91] px-6 pt-6 pb-[max(20px,env(safe-area-inset-bottom))]">
          <p className="text-[12px] font-extrabold tracking-[.2em] text-bordo">BEM-VINDA</p>
          <h1 className="font-revista mt-1.5 !text-[31px] !leading-[1.08]">{comDestaque("oi, eu sou o seu guia no *bookside*.")}</h1>
          <p className="mt-2.5 text-[14px] text-[#5b3a30]">vem comigo: leva 1 minuto e você aproveita o app do melhor jeito.</p>
          <Botao className="mt-5" onClick={comecar}>vamos nessa</Botao>
        </div>
      </main>
    </div>
  );
}


/** encolhe o desenho do passo para caber no espaço que sobra na tela, para o passeio nunca rolar */
function CabeNaTela({ children }: { children: ReactNode }) {
  const fora = useRef<HTMLDivElement>(null);
  const dentro = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  useLayoutEffect(() => {
    const medir = () => {
      const f = fora.current, d = dentro.current;
      if (!f || !d) return;
      const natural = d.scrollHeight;
      setEscala(natural > f.clientHeight && f.clientHeight > 0 ? Math.max(0.45, f.clientHeight / natural) : 1);
    };
    medir();
    const o = new ResizeObserver(medir);
    if (fora.current) o.observe(fora.current);
    if (dentro.current) o.observe(dentro.current);
    return () => o.disconnect();
  }, [children]);
  return (
    <div ref={fora} className="relative min-h-0 w-full flex-1 overflow-hidden lg:overflow-visible">
      <div ref={dentro} className="flex w-full flex-col justify-center lg:!w-full lg:!transform-none" style={{ width: `${100 / escala}%`, transform: `scale(${escala})`, transformOrigin: "top left", minHeight: `${100 / escala}%` }}>{children}</div>
    </div>
  );
}

/** Passeio opcional pelas ferramentas, sem navegação falsa. */
export default function ComoUsarPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [i, setI] = useState(0);
  const [abertura, setAbertura] = useState(true);
  const passo = TOUR[i];
  const ultimo = i === TOUR.length - 1;
  const terminar = () => { atualizar({ tourVisto: true }); router.replace("/inicio"); };

  if (abertura) return <Abertura comecar={() => setAbertura(false)} pular={terminar} />;

  return (
    <div className="h-dvh overflow-hidden bg-mesa lg:h-auto lg:min-h-dvh lg:overflow-visible lg:bg-creme">
      <main className="mx-auto flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-creme lg:h-auto lg:min-h-dvh lg:overflow-visible lg:grid lg:max-w-[1000px] lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:items-center lg:gap-x-12 lg:px-12">
        <header className="sticky top-0 z-20 bg-creme px-5 pt-[max(12px,env(safe-area-inset-top))] pb-3 lg:col-span-2 lg:px-0">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-40" onClick={() => (i === 0 ? setAbertura(true) : setI(i - 1))}>voltar</button>
            <span className="text-xs text-cinza">{i + 1} de {TOUR.length}</span>
            <button type="button" onClick={terminar} className="min-h-11 text-[13px] font-semibold text-cinza">pular passeio</button>
          </div>
          <div role="progressbar" aria-label="progresso do passeio" aria-valuemin={1} aria-valuemax={TOUR.length} aria-valuenow={i + 1} className="h-1 rounded-full bg-linha"><div className="h-1 rounded-full bg-bordo transition-[width]" style={{ width: `${(i+1)/TOUR.length*100}%` }}/></div>
        </header>
        <div key={i} style={{ background: passo.fundo }} className={`animate-subir mx-4 mt-2 flex min-h-0 flex-1 flex-col overflow-hidden rounded-[26px] lg:row-span-2 lg:mx-0 lg:min-h-[390px] lg:overflow-visible lg:p-8 ${passo.cheio ? "p-2" : "p-4"}`}><CabeNaTela>{passo.cheio ? passo.mock : <div className="flex flex-col justify-center gap-3 [zoom:1.22] lg:[zoom:1]">{passo.mock}</div>}</CabeNaTela></div>
        <div key={`t${i}`} className="animate-subir px-5 pt-3 pb-2 lg:self-end lg:px-0">
          <p className="mb-1 text-[11px] font-bold text-bordo">{passo.aba}</p>
          <h1 className="font-revista !text-[23px] !leading-[1.15] lg:!text-[40px]">{comDestaque(passo.titulo)}</h1>
          <p className="mt-1.5 text-[12.5px] leading-[1.45] text-cinza lg:text-[16px]">{passo.texto}</p>
        </div>
        <footer className="sticky bottom-0 z-10 mt-auto bg-creme px-5 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] lg:static lg:mt-0 lg:self-start lg:px-0">
          <Botao onClick={() => { if (ultimo) terminar(); else { setI(i + 1); window.scrollTo(0, 0); } }}>{ultimo ? "começar a ler" : "próximo"}</Botao>
        </footer>
      </main>
    </div>
  );
}

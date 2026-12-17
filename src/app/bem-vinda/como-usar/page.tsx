"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { comDestaque } from "@/components/cadastro/titulo";
import { Estrela } from "@/components/cadastro/Arte";
import { Botao } from "@/components/ui/Botao";
import { usePerfil } from "@/lib/perfil-store";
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
    <button type="button" aria-label={virada ? "ver a frente da carteirinha" : "ver o verso da carteirinha"} onClick={() => setVirada((v) => !v)} className="relative block h-[262px] w-full text-left [perspective:1200px]">
      <span className="relative block size-full transition-transform duration-700 ease-[cubic-bezier(.3,.7,.2,1)] [transform-style:preserve-3d]" style={{ transform: virada ? "rotateY(180deg)" : undefined }}>
        <span className={`${lado} shadow-[0_14px_30px_-18px_rgba(43,20,32,.55)] rounded-[20px]`}>
          <Frente estatica escuro={escuro} p={{ nome: p.nome, foto: p.foto, frase: p.frase || "lendo devagar, sentindo tudo", tema: p.tema, capaImagem: p.capaImagem, capaPosY: p.capaPosY, favoritos: [] }}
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
    <div className="relative min-h-[430px] w-full flex-1 overflow-hidden rounded-[22px] bg-[#FDEFE3] text-ameixa">
      <div className="flex items-center gap-2 px-4 pt-4">
        <span className="grid size-8 place-items-center rounded-full border border-linha bg-white/70 text-bordo">‹</span>
        <span className="font-revista text-[19px] text-bordo">modo foco ✸</span>
      </div>
      <div className="relative mx-auto mt-10 h-[200px] w-[92%] scale-[1.6]">
        <Image src="/foco/sem-janela/dia/lendo.webp" alt="mascote lendo no modo foco" fill sizes="340px" className="object-contain" />
      </div>
      <div className="absolute inset-x-0 bottom-3 text-center">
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
    <div className="relative min-h-[430px] w-full flex-1 overflow-hidden rounded-[22px] bg-[#F7E3D0]">
      <Image src="/biblioteca/buscando.webp" alt="o livreiro, um gato, escolhendo livros na estante" fill sizes="360px" className="object-cover object-[50%_32%]" priority />
      <span className={`absolute top-3 right-3 max-w-[64%] rounded-[14px_14px_3px_14px] bg-creme px-3 py-1.5 text-[12px] font-semibold text-ameixa shadow-md transition-all duration-500 ${escolheu ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"}`}>quero algo leve e divertido</span>
      <div className={`absolute inset-x-0 bottom-0 rounded-t-[20px] bg-creme p-3.5 shadow-[0_-6px_20px_#2a0b1540] transition-transform duration-700 ${achou ? "translate-y-[58%]" : ""}`}>
        <p className="font-revista text-[16px] text-ameixa">o que você quer ler?</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {opcoes.map((o) => (
            <span key={o} className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors duration-300 ${escolheu && o === "leve e divertido" ? "border-bordo bg-bordo text-creme" : "border-linha bg-creme-quente text-bordo"}`}>{o}</span>
          ))}
        </div>
        <div className="mt-2.5 h-9 rounded-full border border-linha bg-creme-quente px-3 text-[12px] leading-9 text-cinza">ou peça do seu jeito</div>
      </div>
      <div className={`absolute inset-x-3 bottom-3 transition-all duration-700 ${achou ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`}>
        <p className="mb-2 w-fit rounded-[14px_14px_14px_3px] bg-bordo px-3 py-1.5 text-[12px] font-semibold text-creme shadow-md">separei 3 para você ✦</p>
        <div className="flex justify-center gap-3 rounded-[16px] bg-creme p-3">
          {[["Piranesi", "#52664e"], ["O avesso da pele", "#b75a6b"], ["A biblioteca da meia-noite", "#35466c"]].map(([ti, c], k) => <span key={ti} className="animate-subir" style={atraso(k)}><Capa titulo={ti} cor={c} w={64} /></span>)}
        </div>
      </div>
    </div>
  );
}

/** a propaganda dos clubes: o mesmo clube trocando de cara, nome, cor e livro */
const CLUBES_DEMO = [
  { nome: "teteninha", claro: "#DCDDF4", tinta: "#3E4A8C", livro: "Piranesi", cor: "#52664e", sub: "leitura até 18 de dez" },
  { nome: "dois amores", claro: "#F2D4DC", tinta: "#75132c", livro: "Água fresca para as flores", cor: "#C94F6D", sub: "votação aberta" },
  { nome: "noites de terror", claro: "#D5E5D3", tinta: "#2F5233", livro: "Rebecca", cor: "#2b2b2b", sub: "meta: 30 páginas por dia" },
  { nome: "fantasia & chá", claro: "#F6E3A6", tinta: "#7a4a12", livro: "A biblioteca da meia-noite", cor: "#35466c", sub: "encontro sexta, às 20h" },
];
function ClubeAnimado() {
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT((v) => (v + 1) % CLUBES_DEMO.length), 1800);
    return () => clearInterval(id);
  }, []);
  const c = CLUBES_DEMO[t];
  return (
    <div className="flex w-full flex-col gap-3">
      <div className="overflow-hidden rounded-[22px] border border-linha bg-creme-quente shadow-[0_14px_26px_-18px_rgba(40,10,40,.6)]">
        <div className="flex items-center gap-3 px-4 py-3 transition-colors duration-700" style={{ background: c.claro, color: c.tinta }}>
          <span className="font-revista grid size-11 flex-none place-items-center rounded-full bg-creme-quente text-[20px]" key={c.nome}>{c.nome[0]}</span>
          <div className="min-w-0">
            <p key={c.nome} className="font-revista animate-[subir_.5s_both] truncate text-[21px] leading-tight">{c.nome}</p>
            <p className="text-[11px] opacity-75">{t + 3} membros</p>
          </div>
        </div>
        <div className="flex items-center gap-3 p-4">
          <Capa titulo={c.livro} cor={c.cor} w={52} />
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-cinza">lendo agora</p>
            <p key={c.livro} className="font-revista animate-[subir_.5s_both] text-[17px] leading-tight">{c.livro}</p>
            <p className="mt-1 text-[12px] text-cinza">{c.sub}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {["nome e cores", "livro do mês", "votação", "metas", "chat sem spoiler", "encontros"].map((x, k) => (
          <span key={x} className="animate-subir rounded-full border border-linha bg-creme-quente px-3 py-1.5 text-[12px] font-semibold text-bordo" style={atraso(k)}>{x}</span>
        ))}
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
    aba: "explorar", titulo: "encontre novas *histórias*.", fundo: "#D8E8D2",
    texto: "receba indicações pelos seus gostos, descubra estantes públicas e pergunte ao livreiro o que você quer sentir.",
    cheio: true, mock: <LivreiroAnimado />,
  },
  {
    aba: "juntos", titulo: "leia *junto*, sem spoiler.", fundo: "#E8D8EE",
    texto: "leia a dois, com um grupo ou em uma leitura pública. acompanhe o progresso e converse com proteção contra spoilers.",
    mock: (
      <>
        <div className="grid grid-cols-3 gap-2">
          {[["a dois", "chame um amigo"], ["clube", "um grupo fixo"], ["pública", "entre em uma"]].map(([t, d], k) => (
            <div key={t} className="animate-subir rounded-[16px] border border-linha bg-creme-quente p-2.5 text-center" style={atraso(k)}>
              <div className="font-revista text-[16px] text-bordo">{t}</div>
              <div className="mt-0.5 text-[10.5px] leading-tight text-cinza">{d}</div>
            </div>
          ))}
        </div>
        <div className={cartao}>
          <div className="flex justify-between text-[12px] font-bold"><span>você</span><span className="text-bordo">pág. 350</span></div>
          <div className="mt-1.5 mb-3 h-2 rounded-full bg-linha"><div className="h-2 w-[73%] origin-left animate-[cresce_1.1s_.2s_ease-out_both] rounded-full bg-bordo" /></div>
          <div className="flex justify-between text-[12px] font-bold"><span>sua dupla</span><span className="text-oliva">pág. 410</span></div>
          <div className="mt-1.5 h-2 rounded-full bg-linha"><div className="h-2 w-[85%] origin-left animate-[cresce_1.3s_.4s_ease-out_both] rounded-full bg-oliva" /></div>
        </div>
        <div className={`${cartao} animate-subir`} style={atraso(2)}>
          <div className="text-[11px] text-cinza">na página 120</div>
          <div className="mt-1 text-[14px]">essa carta me pegou de jeito.</div>
        </div>
        <div className={`${cartao} animate-subir flex items-center gap-2.5 text-[13px] text-cinza`} style={atraso(3)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 11h12v9H6zM8 11V8a4 4 0 018 0v3" /></svg>
          um spoiler da página 390 · escondido
        </div>
      </>
    ),
  },
  {
    aba: "clubes", titulo: "seu clube, do *seu jeito*.", fundo: "#F4D9E2",
    texto: "monte um clube com nome, cores e regras suas: escolha o livro do mês, abra votações, combine metas e converse sem spoiler.",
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
        <div className="relative h-[210px] w-full">
          {CARTAS.map((c, k) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={c} src={`/nas-entrelinhas/cartas/${c}.webp`} alt="" width={122} height={209} className="absolute top-2 left-1/2 w-[122px] animate-[leque_.9s_ease-out_both] rounded-[10px] shadow-[0_14px_22px_-10px_rgba(40,10,40,.6)]" style={{ ["--giro" as string]: `${(k - 1) * 13}deg`, ["--x" as string]: `${(k - 1) * 78 - 61}px`, zIndex: k === 1 ? 2 : 1, animationDelay: `${k * 0.15}s` }} />
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-pill bg-[#4A2150] px-4 py-2 text-[12px] font-bold text-creme"><span className="animate-[brilha_2.4s_ease-in-out_infinite]">✦</span> 10 perguntas · 2 minutos</div>
      </div>
    ),
  },
  {
    aba: "desafios", titulo: "cada página é uma *conquista*.", fundo: "#F6E3A6",
    texto: "participe de desafios, acompanhe seu ritmo, desbloqueie selos e celebre cada livro finalizado.",
    mock: (
      <>
        <div className={cartao}><div className="flex justify-between text-xs font-bold"><span>desafio de leitura</span><span className="text-bordo">3 de 5</span></div><div className="mt-3 h-2 rounded-full bg-linha"><div className="h-2 w-3/5 origin-left animate-[cresce_1.1s_.3s_ease-out_both] rounded-full bg-bordo" /></div></div>
        <div className="flex justify-center gap-[18px]">{["#e9b84a", "#d9839a", "#6C8FC9"].map((c, k) => <span key={c} className="animate-[pop_.5s_both]" style={{ animationDelay: `${0.3 + k * 0.2}s` }}><Estrela tamanho={44} cor={c} /></span>)}</div>
      </>
    ),
  },
  {
    aba: "você", titulo: "sua identidade *literária*.", fundo: "#F3D5DA",
    texto: "seus favoritos, gostos, conquistas e a carteirinha de leitora ficam no perfil, prontos para compartilhar.",
    mock: (
      <>
        <Carteirinha />
        <div className={cartao}>
          <div className="flex justify-between text-[13px] font-bold"><span>sua meta</span><span className="text-bordo">3 de 12</span></div>
          <div className="mt-2.5 flex gap-[3px]">{Array.from({ length: 12 }, (_, k) => <span key={k} className={`h-[38px] flex-1 origin-bottom animate-[altura_.6s_both] rounded-[3px] ${k < 3 ? "bg-bordo" : "bg-linha"}`} style={{ animationDelay: `${k * 0.05}s` }} />)}</div>
        </div>
      </>
    ),
  },
];

/** Passeio opcional pelas ferramentas, sem navegação falsa. */
export default function ComoUsarPage() {
  const router = useRouter();
  const atualizar = usePerfil((s) => s.atualizar);
  const [i, setI] = useState(0);
  const passo = TOUR[i];
  const ultimo = i === TOUR.length - 1;
  const terminar = () => { atualizar({ tourVisto: true }); router.replace("/inicio"); };

  return (
    <div className="min-h-dvh bg-mesa lg:bg-creme">
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-creme lg:grid lg:max-w-[1000px] lg:grid-cols-2 lg:grid-rows-[auto_1fr_auto] lg:items-center lg:gap-x-12 lg:px-12">
        <header className="sticky top-0 z-20 bg-creme px-5 pt-[max(12px,env(safe-area-inset-top))] pb-3 lg:col-span-2 lg:px-0">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="min-h-11 text-[13px] font-semibold text-bordo disabled:opacity-40" disabled={i === 0} onClick={() => setI(i - 1)}>voltar</button>
            <span className="text-xs text-cinza">{i + 1} de {TOUR.length}</span>
            <button type="button" onClick={terminar} className="min-h-11 text-[13px] font-semibold text-cinza">pular passeio</button>
          </div>
          <div role="progressbar" aria-label="progresso do passeio" aria-valuemin={1} aria-valuemax={TOUR.length} aria-valuenow={i + 1} className="h-1 rounded-full bg-linha"><div className="h-1 rounded-full bg-bordo transition-[width]" style={{ width: `${(i+1)/TOUR.length*100}%` }}/></div>
        </header>
        <div key={i} style={{ background: passo.fundo }} className={`animate-subir mx-4 mt-2 flex min-h-[380px] flex-1 flex-col justify-center rounded-[26px] lg:row-span-2 lg:mx-0 lg:min-h-[390px] lg:p-8 ${passo.cheio ? "p-2" : "p-4"}`}>{passo.cheio ? passo.mock : <div className="flex flex-col justify-center gap-3 [zoom:1.22] lg:[zoom:1]">{passo.mock}</div>}</div>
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

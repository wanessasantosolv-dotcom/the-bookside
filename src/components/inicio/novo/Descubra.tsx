"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { CATALOGO, imagemDaCarta, type CartaId } from "@/lib/entrelinhas";
import { usePerfil } from "@/lib/perfil-store";
import { pontosEstrela } from "@/components/numeros/MinhaEstrela";
import { meusDesafios, prazoDoDesafio } from "@/lib/desafios";
import { useConsulta, useMeuId } from "@/lib/social";

const CHAVE = "bookside-descubra-fechados";
const MESES = [34, 52, 78, 46, 60, 88, 40, 70, 96, 64, 82, 58];
const CARTAS = ["viajante-de-mundos", "gata-da-meia-noite", "tecela-de-sonhos"];

type Item = { id: string; href: string; titulo: string; texto: string; cta: string; fundo: string; claro?: boolean; arte: ReactNode };

const CARTA: Item = {
    id: "carta", href: "/nas-entrelinhas", titulo: "Que leitor você é?", texto: "10 perguntas, 2 minutos e uma carta literária só sua para compartilhar.", cta: "descobrir minha carta",
    fundo: "linear-gradient(160deg,#4A2150,#8B4A94)",
    arte: (
      <div className="relative mx-auto h-full w-full">
        {CARTAS.map((c, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c} src={`/nas-entrelinhas/cartas/${c}.webp`} alt="" width={84} height={144} className="absolute top-3 left-1/2 w-[84px] animate-[leque_.9s_ease-out_both] rounded-[9px] shadow-[0_14px_22px_-10px_rgba(0,0,0,.6)]" style={{ ["--giro" as string]: `${(k - 1) * 13}deg`, ["--x" as string]: `${(k - 1) * 58 - 42}px`, zIndex: k === 1 ? 2 : 1, animationDelay: `${k * 0.15}s` }} />
        ))}
      </div>
    ),
};

const IMPORTAR: Item = {
  id: "importar", href: "/estantes/importar", titulo: "Sua estante já pronta", texto: "Importe do Goodreads, StoryGraph ou planilha: livros, notas e datas chegam prontos.", cta: "importar meus livros",
  fundo: "#FBDB91", claro: true,
  arte: (
    <div className="flex h-full w-full items-center gap-2.5 bg-[#FFF3D0] px-3">
      <div className="flex-1 rounded-[12px] bg-white/90 px-2.5 py-2">
        <b className="mb-1.5 block text-[11px] font-bold text-[#7A5230]">Goodreads</b>
        <i className="mb-1 block h-[5px] rounded-full bg-[#D9D2C3]" /><i className="mb-1 block h-[5px] w-[70%] rounded-full bg-[#D9D2C3]" /><i className="mb-1 block h-[5px] w-[85%] rounded-full bg-[#D9D2C3]" /><i className="block h-[5px] w-[60%] rounded-full bg-[#D9D2C3]" />
      </div>
      <span aria-hidden className="animate-[flutua_1.6s_ease-in-out_infinite] text-[24px] text-[#75132C]">→</span>
      <div className="flex-1 rounded-[12px] bg-[#FBF2E6] px-2.5 py-2">
        <b className="mb-1.5 block text-[11px] font-bold text-[#75132C]">bookside</b>
        <div className="flex h-[64px] items-end gap-[3px] border-b-[5px] border-[#C98A5E]">
          {[["#C94F6D", 46], ["#F2C14E", 62], ["#6C8FC9", 52], ["#8A5CB0", 60], ["#52664e", 50]].map(([c, h], k) => <i key={c as string} className="flex-1 origin-bottom animate-[altura_.6s_ease-out_both] rounded-t-[3px]" style={{ height: h as number, background: c as string, animationDelay: `${0.2 + k * 0.08}s` }} />)}
        </div>
      </div>
    </div>
  ),
};

const RITMO: Item = {
  id: "ritmo", href: "/numeros#minha-estrela", titulo: "Seu ritmo de leitura", texto: "A cada dia que você lê, uma estrela acende no seu céu — e muda de cor conforme ela brilha mais.", cta: "ver meu ritmo",
  fundo: "linear-gradient(160deg,#6E1730,#A4344E)",
  arte: (
    <div className="relative flex h-full w-full items-center justify-center bg-[#591020]">
      <svg aria-hidden viewBox="0 0 120 120" width="92" height="92" className="absolute motion-safe:animate-pulse">
        <circle cx="60" cy="60" r="58" fill="url(#descubra-ritmo-halo)" />
        <defs><radialGradient id="descubra-ritmo-halo"><stop stopColor="#fff4e4" stopOpacity=".7" /><stop offset="1" stopColor="#fff4e4" stopOpacity="0" /></radialGradient></defs>
      </svg>
      <svg aria-hidden viewBox="0 0 120 120" width="88" height="88"><g transform="translate(28 28)"><polygon points={pontosEstrela} fill="#fff4e4" stroke="#fff4e4" strokeWidth="1.2" /></g></svg>
    </div>
  ),
};

const DESAFIOS: Item = {
  id: "desafios", href: "/desafios", titulo: "Desafios de leitura", texto: "Entre em um desafio sozinha, com amigas ou com o clube, e desbloqueie um selo a cada meta.", cta: "ver desafios",
  fundo: "linear-gradient(160deg,#F8D9A4,#F4B8A0)", claro: true,
  arte: (
    <div className="relative h-full w-full bg-[#FFF3D0]">
      <div className="absolute -top-0.5 left-[-4px] w-[112px] -rotate-[7deg] rounded-[13px] bg-white p-2 shadow-[0_10px_16px_-10px_rgba(120,70,10,.4)]" style={{ top: 30 }}>
        <div className="mb-1.5 flex h-12 items-center justify-center rounded-[9px] bg-[#f1dfa0]">
          <svg width="30" height="30" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#75132c" /><text x="50" y="40" textAnchor="middle" fontSize="24" fontWeight="700" fill="#f9f6ee">3</text><text x="50" y="62" textAnchor="middle" fontSize="10" fill="#ecaabb">de 5</text></svg>
        </div>
        <p className="text-[9px] font-bold text-bordo">desafio de dezembro</p>
        <div className="mt-1 h-1 rounded-full bg-[#EADFC3]"><div className="h-full w-3/5 rounded-full bg-bordo" /></div>
      </div>
      <div className="absolute top-1 right-[-2px] w-[112px] rotate-[6deg] rounded-[13px] bg-white p-2 shadow-[0_10px_16px_-10px_rgba(120,70,10,.4)]">
        <div className="mb-1.5 flex h-12 items-center justify-center rounded-[9px] bg-[#d9b98c]">
          <svg width="32" height="32" viewBox="0 0 100 100">
            <rect x="6" y="6" width="88" height="88" rx="10" fill="#4d0c1c" />
            <g fill="#f9f6ee" opacity=".92">
              <rect x="22" y="22" width="18" height="18" rx="3" /><rect x="44" y="22" width="18" height="18" rx="3" />
              <rect x="22" y="44" width="18" height="18" rx="3" fillOpacity=".3" /><rect x="44" y="44" width="18" height="18" rx="3" />
              <rect x="22" y="66" width="18" height="18" rx="3" fillOpacity=".3" /><rect x="44" y="66" width="18" height="18" rx="3" fillOpacity=".3" />
            </g>
          </svg>
        </div>
        <p className="text-[9px] font-bold text-bordo">bingo literário</p>
        <p className="mt-0.5 text-[8px] font-bold opacity-75">com 4 amigas</p>
      </div>
      <div className="absolute -bottom-1.5 left-[62px] z-[1] w-[112px] -rotate-[2deg] rounded-[13px] bg-white p-2 shadow-[0_10px_16px_-10px_rgba(120,70,10,.4)]">
        <div className="mb-1.5 flex h-12 items-center justify-center rounded-[9px] bg-[#c9d0ee]">
          <svg width="28" height="28" viewBox="0 0 100 100"><path d="M8 86Q30 68 50 80T92 72V92H8Z" fill="#2B3A66" /><circle cx="30" cy="34" r="9" fill="#2B3A66" /><circle cx="50" cy="26" r="9" fill="#2B3A66" /><circle cx="70" cy="34" r="9" fill="#2B3A66" /></svg>
        </div>
        <p className="text-[9px] font-bold text-bordo">clássicos do ano</p>
        <p className="mt-0.5 text-[8px] font-bold opacity-75">meta: 6 livros</p>
      </div>
    </div>
  ),
};

const ITENS: Item[] = [
  {
    id: "foco", href: "/foco", titulo: "Leia em modo foco", texto: "Cronômetro, mascote e silêncio: o tempo da sessão fica registrado.", cta: "começar a ler",
    fundo: "linear-gradient(160deg,#F8D9A4,#F4B8A0)", claro: true,
    arte: (
      <div className="relative h-full w-full">
        <div className="absolute bottom-0.5 left-1/2 h-[156px] w-[132px] -translate-x-1/2 overflow-hidden rounded-[20px] border-[5px] border-[#2B1A20] bg-[#FDEFE3] foco-tela shadow-[0_14px_24px_-10px_rgba(60,20,30,.5)]">
          <div className="relative mx-auto h-[84px] w-full overflow-hidden"><Image src="/foco/sem-janela/dia/lendo.webp" alt="" fill sizes="140px" className="scale-[1.45] object-contain foco-dia" /><Image src="/foco/sem-janela/noite/lendo.webp" alt="" fill sizes="140px" className="scale-[1.45] object-contain foco-noite" /></div>
          <p className="font-revista relative mt-1 text-center text-[20px] leading-none text-bordo tabular-nums foco-hora">24:56</p>
          <div className="mx-auto mt-1 h-1 w-[70%] rounded-full bg-linha"><div className="h-1 w-[18%] rounded-full bg-bordo" /></div>
          <div className="mt-1.5 flex items-center justify-center gap-2"><span className="size-4 rounded-full border border-linha bg-white/70" /><span className="grid size-6 place-items-center rounded-full bg-bordo text-[9px] text-creme">❚❚</span><span className="size-4 rounded-full border border-linha bg-white/70" /></div>
        </div>
      </div>
    ),
  },
  {
    id: "jornada", href: "/numeros", titulo: "Sua jornada em números", texto: "Páginas, gêneros, recordes e a retrospectiva animada do seu ano.", cta: "ver minha jornada",
    fundo: "linear-gradient(160deg,#1B2557,#3A4A94)",
    arte: (
      <div className="flex h-full items-end gap-[5px] px-3 pt-4">
        {MESES.map((h, k) => <span key={k} className="flex-1 origin-bottom animate-[altura_.8s_ease-out_both] rounded-t-[4px]" style={{ height: `${h}%`, background: k === 8 ? "#FBDB91" : "rgba(255,255,255,.82)", animationDelay: `${0.1 + k * 0.06}s` }} />)}
      </div>
    ),
  },
  {
    id: "caderno", href: "/caderno", titulo: "Seu caderninho de leitura", texto: "Capa, páginas e etiquetas do seu jeito para guardar memórias de cada livro.", cta: "abrir o caderninho",
    fundo: "linear-gradient(160deg,#F2C14E,#F6DD94)", claro: true,
    arte: (
      <div className="relative h-full w-full bg-[#E9E4D6]">
        {[["mês", "#C9D0EE", 18], ["lidos", "#F2DB9A", 58], ["quero ler", "#D4DC8C", 98]].map(([t, c, y], k) => (
          <span key={t as string} className="absolute left-1/2 ml-[62px] flex h-[38px] w-[20px] items-center justify-center rounded-r-[4px] text-[8px] font-semibold text-[#4d1526] [writing-mode:vertical-rl]" style={{ top: y as number, background: c as string, boxShadow: "1px 2px 3px #2a0b1530", zIndex: 0, animationDelay: `${k * 0.1}s` }}>{t}</span>
        ))}
        <div className="absolute top-3 bottom-[-14px] left-1/2 z-[1] w-[124px] -translate-x-1/2 -rotate-2 rounded-[4px_9px_9px_4px] bg-[#75132C] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.07)_0_2px,transparent_2px_9px)] shadow-[0_14px_22px_-10px_rgba(40,10,25,.7)]">
          <span aria-hidden className="absolute top-3 bottom-3 -left-[7px] w-[12px] bg-[radial-gradient(circle,#2f2a27_0_2.2px,#C9A24B_2.6px_3.6px,transparent_4px)] bg-[length:12px_15px]" />
          <span className="font-accent absolute inset-x-3 top-8 bg-[#F6F0E5] px-2 py-3.5 text-center text-[13px] leading-tight text-[#75132C] italic shadow-sm outline outline-1 -outline-offset-4 outline-[#75132C]/40">meu caderninho<b className="font-revista mt-0.5 block text-[24px] leading-none font-light not-italic">2026</b></span>
        </div>
      </div>
    ),
  },
  {
    id: "juntos", href: "/juntos", titulo: "Leia junto, sem spoiler", texto: "Convide amigos, acompanhem o progresso um do outro e conversem com segurança.", cta: "ler com alguém",
    fundo: "linear-gradient(160deg,#6C2A44,#B5557A)",
    arte: (
      <div className="relative mx-auto mt-4 w-[88%] rounded-[16px] bg-creme px-3 pt-2 pb-2.5 text-bordo">
        <div className="relative mx-3 mr-7 h-[64px]" aria-hidden>
          <span className="absolute inset-x-0 top-[31px] border-t-2 border-dashed border-linha" />
          <span className="absolute left-0 top-[31px] h-0.5 origin-left animate-[cresce_1.6s_.3s_ease-out_both] rounded-full bg-bordo" style={{ width: "62%" }} />
          {[["v", "62%", 36, "#711427", "#FBF2E6"], ["A", "84%", 0, "#6C8FC9", "#fff"], ["M", "36%", 0, "#C07A4C", "#fff"]].map(([n, x, top, bg, fg], k) => (
            <span key={n as string} className="absolute grid size-[26px] -translate-x-1/2 animate-[corre_1.8s_ease-out_both] place-items-center rounded-full border-2 border-creme text-[11px] font-bold shadow-md" style={{ left: x as string, top: top as number, background: bg as string, color: fg as string, animationDelay: `${0.2 + k * 0.15}s` }}>{n}</span>
          ))}
          <span className="absolute -right-6 top-[31px] -translate-y-1/2 text-[16px]">✸</span>
        </div>
        <div className="flex justify-between text-[11px] font-semibold"><span>você 62%</span><span className="opacity-70">Ana 84% · Marina 36%</span></div>
      </div>
    ),
  },
  {
    id: "livreiro", href: "/descobrir/biblioteca", titulo: "Peça ao livreiro", texto: "Diga o que quer sentir e ele separa a estante certa para você.", cta: "falar com o livreiro",
    fundo: "linear-gradient(160deg,#6E1730,#A4344E)",
    arte: (
      <div className="relative h-full w-full bg-[#F7E3D0]">
        <Image src="/biblioteca/convite-noite.webp" alt="" fill sizes="340px" className="object-cover object-[30%_50%]" />
        <span className="absolute top-2.5 right-2.5 max-w-[62%] animate-[pop_.5s_.2s_both] rounded-[14px_14px_3px_14px] bg-creme px-3 py-1.5 text-[11.5px] font-semibold text-ameixa shadow-md">quero algo acolhedor e curto</span>
        <span className="absolute right-2.5 bottom-2.5 max-w-[56%] animate-[pop_.5s_.7s_both] rounded-[14px_14px_14px_3px] bg-bordo px-3 py-1.5 text-[11.5px] font-semibold text-creme shadow-md">separei 3 para você ✦</span>
      </div>
    ),
  },
];

/** Descobertas para quem ainda não conhece tudo o que o app faz: cartões grandes, de arrastar, que o leitor dispensa. */
export function Descubra({ className = "" }: { className?: string }) {
  const resultadoCarta = useEntrelinhas((s) => s.resultado?.carta);
  const cartaSalva = usePerfil((s) => s.cartaLiteraria?.carta);
  const fezTeste = !!resultadoCarta || !!cartaSalva;
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const { dados: consultaDesafios } = useConsulta(() => (eu ? meusDesafios() : Promise.resolve(null)), [eu]);
  const meusAtivos = consultaDesafios?.desafios.filter(
    (d) => prazoDoDesafio(d) !== "cancelado" && prazoDoDesafio(d) !== "encerrado" && !d.meuParticipante?.concluido_em,
  );
  const semDesafioAtivo = meusAtivos !== undefined && meusAtivos.length === 0;
  const [fechados, setFechados] = useState<string[] | null>(null);
  const faixa = useRef<HTMLUListElement>(null);
  const [pode, setPode] = useState({ e: false, d: false });
  const medir = () => { const el = faixa.current; if (!el) return; const e = el.scrollLeft > 8, d = el.scrollLeft + el.clientWidth < el.scrollWidth - 8; setPode((o) => (o.e === e && o.d === d ? o : { e, d })); };
  useEffect(() => { medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir); });
  const rolar = (dir: 1 | -1) => faixa.current?.scrollBy({ left: dir * 346, behavior: "smooth" });
  useEffect(() => {
    try { setFechados(JSON.parse(localStorage.getItem(CHAVE) ?? "[]")); } catch { setFechados([]); }
  }, []);
  if (fechados === null) return null;
  const minhaCarta = resultadoCarta ?? cartaSalva;
  const carta: Item = fezTeste && minhaCarta ? {
    ...CARTA, titulo: "Sua carta literária", texto: "Reveja sua carta, compartilhe o resultado e compare com os amigos.", cta: "ver minha carta",
    arte: (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={imagemDaCarta(CATALOGO[minhaCarta as CartaId]?.slug ?? (minhaCarta as string))} alt="" width={86} height={148} className="absolute top-3 left-1/2 w-[86px] -translate-x-1/2 -rotate-3 animate-[pop_.6s_both] rounded-[9px] shadow-[0_14px_22px_-10px_rgba(0,0,0,.6)]" />
    ),
  } : CARTA;
  const poucos = livros.length < 4;
  const lista = [...(poucos ? [IMPORTAR] : []), carta, ...ITENS, RITMO, ...(semDesafioAtivo ? [DESAFIOS] : [])].filter((i) => !fechados.includes(i.id));
  if (!lista.length) return null;
  const fechar = (id: string) => {
    const novo = [...fechados, id];
    setFechados(novo);
    try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { /* sem armazenamento */ }
  };
  return (
    <section aria-label="descubra o bookside" className={className}>
      <h2 className="font-revista mb-2 px-4 text-[20px] text-ameixa lg:px-0">descubra no <i className="text-bordo">bookside</i></h2>
      <div className="relative">
      <ul ref={faixa} onScroll={medir} className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((i) => (
          <li key={i.id} className="relative w-[86%] max-w-[420px] flex-none snap-start lg:w-[330px]">
            <Link href={i.href} data-descubra={i.id} className="relative flex h-[318px] flex-col overflow-hidden rounded-[24px] p-3.5 shadow-[0_14px_26px_-16px_rgba(40,10,40,.6)]" style={{ background: i.fundo, color: i.claro ? "#3b0716" : "#FBF2E6" }}>
              <div className="relative h-[158px] flex-none overflow-hidden rounded-[18px]">{i.arte}</div>
              <div className="pt-2.5">
                <p className="font-revista text-[21px] leading-[1.1]">{i.titulo}</p>
                <p className="mt-1 text-[12.5px] leading-snug opacity-85">{i.texto}</p>
                <span className="mt-2.5 inline-flex h-9 items-center rounded-pill px-5 text-[13px] font-bold" style={i.claro ? { background: "#711427", color: "#FBF2E6" } : { background: "#FBDB91", color: "#3b0716" }}>{i.cta} ›</span>
              </div>
            </Link>
            <button type="button" aria-label={`dispensar ${i.titulo}`} onClick={() => fechar(i.id)} className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-black/25 text-[16px] text-white backdrop-blur-sm">×</button>
          </li>
        ))}
      </ul>
      {pode.e ? <button type="button" aria-label="ver anteriores" onClick={() => rolar(-1)} className="absolute top-1/2 left-1 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-creme/95 text-[22px] text-bordo shadow-[0_4px_14px_rgba(0,0,0,.3)] lg:left-[-14px]">‹</button> : null}
      {pode.d ? <button type="button" aria-label="ver próximos" onClick={() => rolar(1)} className="absolute top-1/2 right-1 z-10 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-creme/95 text-[22px] text-bordo shadow-[0_4px_14px_rgba(0,0,0,.3)] lg:right-[-14px]">›</button> : null}
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { CATALOGO, cartaEmExibicao, imagemDaCarta, nomeDaCarta } from "@/lib/entrelinhas";
import { usePerfil } from "@/lib/perfil-store";
import { pontosEstrela } from "@/components/numeros/MinhaEstrela";
import { meusDesafios, prazoDoDesafio } from "@/lib/desafios";
import { useConsulta, useMeuId } from "@/lib/social";
import { EstanteDeCasa } from "@/components/estantes/EstanteDeCasa";

import { useHidratado } from "@/components/PerfilHidratacao";
import { useNuvem } from "@/lib/nuvem";
import { unirDescubraFechados } from "@/lib/descubra-fechados";
const VERSOS = [0, 1, 2];

type Item = { id: string; href: string; titulo: string; texto: string; cta: string; fundo: string; claro?: boolean; cartaRevelada?: boolean; arte: ReactNode };

const CARTA: Item = {
    id: "carta", href: "/nas-entrelinhas", titulo: "Que leitor você é?", texto: "10 perguntas, 2 minutos e uma carta literária só sua para compartilhar.", cta: "descobrir minha carta",
    fundo: "linear-gradient(160deg,#4A2150,#8B4A94)",
    arte: (
      <div className="relative mx-auto h-full w-full">
        {VERSOS.map((k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src="/nas-entrelinhas/cartas/verso.webp" alt="" width={84} height={144} className="absolute top-3 left-1/2 w-[84px] animate-[leque_.9s_ease-out_both] rounded-[9px] shadow-[0_14px_22px_-10px_rgba(0,0,0,.6)]" style={{ ["--giro" as string]: `${(k - 1) * 13}deg`, ["--x" as string]: `${(k - 1) * 58 - 42}px`, zIndex: k === 1 ? 2 : 1, animationDelay: `${k * 0.15}s` }} />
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

/** uma semana no céu: cada dia lido acende uma estrela, de cores diferentes; os dias sem leitura ficam apagados */
const SEMANA: { dia: string; acesa: boolean; cor: string; tamanho: number; y: number }[] = [
  { dia: "d", acesa: true, cor: "#fff4e4", tamanho: 24, y: 46 },
  { dia: "s", acesa: true, cor: "#F6D27A", tamanho: 24, y: 58 },
  { dia: "t", acesa: false, cor: "#fff", tamanho: 18, y: 62 },
  { dia: "q", acesa: true, cor: "#F2A7B8", tamanho: 24, y: 58 },
  { dia: "q", acesa: true, cor: "#F6D27A", tamanho: 32, y: 42 },
  { dia: "s", acesa: true, cor: "#fff", tamanho: 24, y: 56 },
  { dia: "s", acesa: false, cor: "#fff", tamanho: 18, y: 62 },
];
const POEIRA = Array.from({ length: 34 }, (_, i) => ({ x: (i * 53) % 100, y: (i * 37) % 96, o: 0.2 + ((i * 7) % 5) / 10 }));

const RITMO: Item = {
  id: "ritmo", href: "/numeros#minha-estrela", titulo: "Seu ritmo de leitura", texto: "A cada dia que você lê, uma estrela acende no seu céu — e muda de cor conforme ela brilha mais.", cta: "ver meu ritmo",
  fundo: "linear-gradient(160deg,#20234A,#454B8C)",
  arte: (
    <div aria-hidden className="relative h-full w-full overflow-hidden bg-[#181A3A]">
      {POEIRA.map((p, i) => <i key={i} className="absolute size-[2px] rounded-full bg-white" style={{ left: `${p.x}%`, top: `${p.y}%`, opacity: p.o }} />)}
      <div className="absolute inset-x-3 top-0 bottom-0 grid grid-cols-7">
        {SEMANA.map((d, i) => (
          <div key={i} className="relative flex flex-col items-center">
            <svg viewBox="2 2 60 60" width={d.tamanho} height={d.tamanho} className={`absolute ${d.acesa ? "motion-safe:animate-pulse" : ""}`} style={{ top: d.y, opacity: d.acesa ? 1 : 0.35, animationDelay: `${i * 0.3}s` }}>
              <polygon points={pontosEstrela} fill={d.cor} />
            </svg>
            <span className="absolute bottom-3 text-[10px] font-bold text-white/70">{d.dia}</span>
          </div>
        ))}
      </div>
    </div>
  ),
};

const DESAFIOS: Item = {
  id: "desafios", href: "/juntos?ver=desafios", titulo: "Desafios de leitura", texto: "Entre em um desafio sozinha, com amigas ou com o clube, e desbloqueie um selo a cada meta.", cta: "ver desafios",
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

/** pequenas animações que mostram a ação de cada dica (loop, sem texto) */
const MOTION_DICA = `
@keyframes dica-toque { 0%,15% { transform: scale(1) } 35% { transform: scale(.88) } 55%,100% { transform: scale(1) } }
@keyframes dica-anel { 0%,30% { stroke-dashoffset: 100 } 60%,100% { stroke-dashoffset: 0 } }
@keyframes dica-menu { 0%,55% { opacity: 0; transform: translateY(-6px) } 70%,100% { opacity: 1; transform: translateY(0) } }
@keyframes dica-altura { 0%,100% { transform: scaleY(.45) } 50% { transform: scaleY(1) } }
@keyframes dica-encontro { 0% { transform: translateX(-26px) } 45%,70% { transform: translateX(0) } 100% { transform: translateX(-26px) } }
@keyframes dica-marca { 0%,55% { opacity: 0; transform: scale(.4) } 75%,100% { opacity: 1; transform: scale(1) } }
@media (prefers-reduced-motion: reduce) { .dica-anim * { animation: none !important } }
`;

function MotionSegurar() {
  return (
    <div className="dica-anim relative flex h-full w-full items-center justify-center">
      <style>{MOTION_DICA}</style>
      <div className="relative h-[92px] w-[60px] rounded-[3px_6px_6px_3px] bg-[#75132C] shadow-[0_8px_14px_-8px_rgba(60,0,20,.6)]">
        <span className="absolute left-2 right-2 top-3 h-1.5 rounded bg-[#ECAABB]/70" />
        <span className="absolute left-2 right-5 top-6 h-1 rounded bg-[#ECAABB]/40" />
        <svg aria-hidden className="absolute -left-2 -top-3 size-[42px]" viewBox="0 0 42 42" style={{ animation: "dica-toque 3s ease-in-out infinite" }}>
          <circle cx="21" cy="21" r="8" fill="#F9F6EE" />
          <circle cx="21" cy="21" r="16" fill="none" stroke="#F4C7D2" strokeWidth="3" strokeDasharray="100" pathLength={100} style={{ animation: "dica-anel 3s ease-in-out infinite" }} />
        </svg>
      </div>
      <div className="absolute left-[calc(50%+26px)] top-1/2 w-[96px] -translate-y-1/2 rounded-[10px] bg-white p-1.5 shadow-[0_10px_16px_-10px_rgba(120,70,10,.45)]" style={{ animation: "dica-menu 3s ease-in-out infinite" }}>
        {["favoritar", "mover", "compartilhar"].map((t) => <p key={t} className="rounded px-1.5 py-1 text-[9px] font-semibold text-bordo">{t}</p>)}
      </div>
    </div>
  );
}

function MotionEstante() {
  const cores = ["#AC805C", "#F2DB9A", "#C9D0EE", "#ECAABB"];
  return (
    <div className="dica-anim flex h-full w-full items-end justify-center pb-6">
      <style>{MOTION_DICA}</style>
      <div className="flex h-[92px] items-end gap-1.5 rounded-t-[6px] border-b-4 border-[#80563C] bg-[#573723]/15 px-3 pb-0">
        {cores.map((c, i) => (
          <span key={c} className="block w-[13px] origin-bottom rounded-t-[2px]" style={{ height: 92 - 16, background: c, animation: `dica-altura 2.4s ease-in-out ${i * 0.18}s infinite` }} />
        ))}
      </div>
    </div>
  );
}

function MotionJunto() {
  return (
    <div className="dica-anim relative flex h-full w-full items-center justify-center">
      <style>{MOTION_DICA}</style>
      <span className="absolute left-[calc(50%-28px)] size-[44px] rounded-full bg-[#ECAABB] shadow-sm" style={{ animation: "dica-encontro 3s ease-in-out infinite" }} />
      <span className="absolute left-[calc(50%+6px)] size-[44px] rounded-full bg-[#8297D1] shadow-sm" style={{ animation: "dica-encontro 3s ease-in-out infinite reverse" }} />
      <span className="absolute font-revista text-[30px] text-bordo" style={{ animation: "dica-marca 3s ease-in-out infinite" }}>♥</span>
    </div>
  );
}

/** uma dica por dia sobre uma função do app que a pessoa pode não conhecer */
const DICAS = [
  { texto: "aperte e segure a capa de um livro para abrir o menu de ações: favoritar, mover de estante e mais.", cta: "ver minha estante", href: "/estantes", arte: MotionSegurar },
  { texto: "suas estantes podem ser vistas como Móvel ou prateleiras flutuantes.", cta: "ver minhas estantes", href: "/estantes", arte: MotionEstante },
  { texto: "você pode entrar em leituras juntas com outras pessoas, com vagas abertas.", cta: "ver leituras juntas", href: "/juntos", arte: MotionJunto },
];

function itemDica(): Item {
  const d = DICAS[Math.floor(Date.now() / 86400000) % DICAS.length];
  const Arte = d.arte;
  return {
    id: "dica", href: d.href, titulo: "você sabia?", texto: d.texto, cta: d.cta,
    fundo: "linear-gradient(160deg,#ECAABB,#F6D4DC)", claro: true,
    arte: <Arte />,
  };
}

const ITENS: Item[] = [
  {
    id: "foco", href: "/foco", titulo: "Leia em modo foco", texto: "Cronômetro, mascote e silêncio: o tempo da sessão fica registrado.", cta: "começar a ler",
    fundo: "linear-gradient(160deg,#F8D9A4,#F4B8A0)", claro: true,
    arte: (
      <div className="flex h-full w-full items-center justify-center">
        <Image src="/brand/gato-lendo-livro-manteiga.webp" alt="" width={512} height={468} unoptimized className="h-full w-auto max-w-full object-contain" />
      </div>
    ),
  },
  {
    id: "jornada", href: "/numeros", titulo: "Sua jornada em números", texto: "Páginas, gêneros, recordes e a retrospectiva animada do seu ano.", cta: "ver minha jornada",
    fundo: "linear-gradient(160deg,#1B2557,#3A4A94)",
    arte: (
      <div className="flex h-full w-full items-center justify-center">
        <Image src="/brand/jornada-grafico-estrela.webp" alt="" width={840} height={608} unoptimized className="h-[80%] w-auto max-w-[85%] object-contain" />
      </div>
    ),
  },
  {
    id: "caderno", href: "/caderno", titulo: "Seu caderninho de leitura", texto: "Capa, páginas e etiquetas do seu jeito para guardar memórias de cada livro.", cta: "abrir o caderninho",
    fundo: "linear-gradient(160deg,#F2C14E,#F6DD94)", claro: true,
    arte: (
      <div className="relative h-full w-full">
        {[["mês", "#C9D0EE", 18], ["lidos", "#F2DB9A", 58], ["quero ler", "#D4DC8C", 98]].map(([t, c, y], k) => (
          <span key={t as string} className="absolute left-1/2 ml-[62px] flex h-[38px] w-[20px] items-center justify-center rounded-r-[4px] text-[8px] font-semibold text-[#4d1526] [writing-mode:vertical-rl]" style={{ top: y as number, background: c as string, boxShadow: "1px 2px 3px #2a0b1530", zIndex: 0, animationDelay: `${k * 0.1}s` }}>{t}</span>
        ))}
        <div className="absolute top-3 bottom-1.5 left-1/2 z-[1] w-[124px] -translate-x-1/2 -rotate-2 rounded-[4px_9px_9px_4px] bg-[#75132C] bg-[repeating-linear-gradient(90deg,rgba(255,255,255,.07)_0_2px,transparent_2px_9px)] shadow-[0_14px_22px_-10px_rgba(40,10,25,.7)]">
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
    id: "comunidade", href: "/comunidade?postar=enquete", titulo: "Pergunte à comunidade", texto: "Lance uma enquete ou peça indicações: outros leitores respondem com os livros deles.", cta: "fazer uma pergunta",
    fundo: "linear-gradient(160deg,#F7D3DC,#EFAEC0)", claro: true,
    arte: (
      <div aria-hidden className="relative h-full w-full bg-[#FBE7EC]">
        <div className="absolute top-4 left-3 w-[146px] -rotate-3 rounded-[14px] bg-white p-2.5 shadow-[0_10px_18px_-10px_rgba(117,19,44,.45)]">
          <p className="text-[10px] font-bold text-[#75132c]">enquete</p>
          <p className="mt-0.5 text-[11px] leading-tight font-semibold text-[#3C1420]">qual eu leio primeiro?</p>
          {[["Piranesi", 64, true], ["Circe", 36, false]].map(([t, p, v]) => (
            <div key={t as string} className="relative mt-1.5 h-[22px] overflow-hidden rounded-[7px] bg-[#F6E3E8]">
              <span className="absolute inset-y-0 left-0 origin-left animate-[cresce_1.1s_.3s_ease-out_both] rounded-[7px]" style={{ width: `${p}%`, background: v ? "#75132c" : "#ECAABB" }} />
              <span className="absolute inset-0 flex items-center justify-between px-2 text-[10px] font-bold text-[#3C1420]"><span className={v ? "text-[#FFF8EC]" : ""}>{t as string}</span><span>{p as number}%</span></span>
            </div>
          ))}
        </div>
        <span className="absolute top-[52px] right-3 max-w-[40%] rotate-2 animate-[pop_.5s_.4s_both] rounded-[14px_14px_3px_14px] bg-[#75132c] px-2.5 py-1.5 text-[11px] leading-snug font-semibold text-[#FFF8EC] shadow-md">me indiquem um livro curtinho e leve ✦</span>
        <div className="absolute right-3 bottom-3 flex animate-[pop_.5s_.8s_both] items-center gap-1.5 rounded-full bg-white px-2 py-1 shadow-md">
          <span className="flex">{["#6C8FC9", "#C07A4C", "#52664e"].map((c, k) => <i key={c} className="grid size-5 place-items-center rounded-full border-2 border-white text-[8px] font-bold text-white not-italic" style={{ background: c, marginLeft: k ? -6 : 0 }}>{"AMJ"[k]}</i>)}</span>
          <span className="text-[10px] font-bold text-[#3C1420]">6 indicações</span>
        </div>
      </div>
    ),
  },
  {
    id: "exemplar", href: "/estantes/exemplares", titulo: "Sua estante de verdade", texto: "Marque os livros que você tem em casa como meu exemplar e saiba com quem está cada um que você emprestou.", cta: "ver como marcar",
    fundo: "linear-gradient(160deg,#D6DCF2,#B7C2EA)", claro: true,
    arte: <div className="h-full w-full bg-[#E7EBF8] pt-2"><EstanteDeCasa compacta /></div>,
  },
  {
    id: "publica", href: "/juntos#publicas", titulo: "Leituras públicas", texto: "Entre numa leitura aberta de um livro da sua lista ou abra a sua para outros leitores participarem.", cta: "ver leituras abertas",
    fundo: "linear-gradient(160deg,#1E4A4F,#2F7A74)",
    arte: (
      <div aria-hidden className="relative h-full w-full bg-[#E4F0EC]">
        <div className="absolute top-2.5 left-3 flex w-[66%] -rotate-2 gap-2.5 rounded-[14px] bg-white p-2.5 shadow-[0_10px_18px_-10px_rgba(20,60,60,.5)]">
          <span className="h-[86px] w-[58px] flex-none rounded-[4px] bg-[linear-gradient(160deg,#C94F6D,#75132C)] shadow-sm"><i className="mx-auto mt-3 block h-[3px] w-8 rounded-full bg-white/70" /><i className="mx-auto mt-1 block h-[3px] w-6 rounded-full bg-white/50" /></span>
          <div className="min-w-0 pt-0.5">
            <span className="inline-block rounded-full bg-[#D7ECE5] px-2 py-0.5 text-[9px] font-bold text-[#1E4A4F]">aberta ✦</span>
            <p className="mt-1 text-[11px] leading-tight font-bold text-[#3b0716]">leitura de dezembro</p>
            <p className="mt-0.5 text-[9.5px] font-semibold text-[#7a6670]">dia 20 · sem spoiler</p>
            <div className="mt-1.5 h-1 rounded-full bg-[#E6EEEA]"><div className="h-full w-1/2 origin-left animate-[cresce_1.1s_.3s_ease-out_both] rounded-full bg-[#2F7A74]" /></div>
            <p className="mt-0.5 text-[9px] font-bold text-[#2F7A74]">4 de 8 vagas</p>
          </div>
        </div>
        <div className="absolute right-2.5 bottom-2 flex animate-[pop_.5s_.6s_both] items-center gap-1.5 rounded-full bg-white py-1 pr-1 pl-2 shadow-md">
          <span className="flex">{["#6C8FC9", "#C07A4C", "#8A5CB0", "#52664e"].map((c, k) => <i key={c} className="grid size-5 place-items-center rounded-full border-2 border-white text-[8px] font-bold text-white not-italic" style={{ background: c, marginLeft: k ? -6 : 0 }}>{"LBRJ"[k]}</i>)}</span>
          <span className="rounded-full bg-[#2F7A74] px-2.5 py-1 text-[10px] font-bold text-white">entrar</span>
        </div>
      </div>
    ),
  },
  {
    id: "livreiro", href: "/descobrir/biblioteca", titulo: "Peça ao livreiro", texto: "Diga o que quer sentir e ele separa a estante certa para você.", cta: "falar com o livreiro",
    fundo: "linear-gradient(160deg,#6E1730,#A4344E)",
    arte: (
      <div className="relative h-full w-full bg-[#F7E3D0]">
        <Image src="/biblioteca/sala-rosa-pensando.webp" alt="" fill sizes="340px" className="object-cover object-[30%_52%]" />
        <span className="absolute top-2.5 right-2.5 max-w-[62%] animate-[pop_.5s_.2s_both] rounded-[14px_14px_3px_14px] bg-creme px-3 py-1.5 text-[11.5px] font-semibold text-ameixa shadow-md">quero algo acolhedor e curto</span>
        <span className="absolute right-2.5 bottom-2.5 max-w-[56%] animate-[pop_.5s_.7s_both] rounded-[14px_14px_14px_3px] bg-bordo px-3 py-1.5 text-[11.5px] font-semibold text-creme shadow-md">separei 3 para você ✦</span>
      </div>
    ),
  },
];

/** Descobertas para quem ainda não conhece tudo o que o app faz: cartões grandes, de arrastar, que o leitor dispensa. */
export function Descubra({ className = "" }: { className?: string }) {
  const resultadoCarta = useEntrelinhas((s) => s.resultado?.carta);
  const cartaSalva = usePerfil((s) => s.cartaLiteraria);
  const tratamento = usePerfil((s) => s.tratamento);
  const fezTeste = !!cartaEmExibicao(cartaSalva?.carta, resultadoCarta);
  const livros = usePerfil((s) => s.livros);
  const eu = useMeuId();
  const { dados: consultaDesafios } = useConsulta(() => (eu ? meusDesafios() : Promise.resolve(null)), [eu]);
  const meusAtivos = consultaDesafios?.desafios.filter(
    (d) => prazoDoDesafio(d) !== "cancelado" && prazoDoDesafio(d) !== "encerrado" && !d.meuParticipante?.concluido_em,
  );
  const semDesafioAtivo = meusAtivos !== undefined && meusAtivos.length === 0;
  const hidratado = useHidratado();
  const carregandoConta = useNuvem(s => s.estado === "carregando");
  const fechados = usePerfil(s => s.descubraFechados);
  const faixa = useRef<HTMLUListElement>(null);
  const [pode, setPode] = useState({ e: false, d: false });
  const medir = () => { const el = faixa.current; if (!el) return; const e = el.scrollLeft > 8, d = el.scrollLeft + el.clientWidth < el.scrollWidth - 8; setPode((o) => (o.e === e && o.d === d ? o : { e, d })); };
  useEffect(() => { medir(); window.addEventListener("resize", medir); return () => window.removeEventListener("resize", medir); });
  const rolar = (dir: 1 | -1) => faixa.current?.scrollBy({ left: dir * 346, behavior: "smooth" });
  // Não mostra cards antes de saber quais esta conta dispensou.
  if (!hidratado || carregandoConta) return null;
  const minhaCarta = cartaEmExibicao(cartaSalva?.carta, resultadoCarta);
  const arquetipo = minhaCarta ? CATALOGO[minhaCarta] : undefined;
  const carta: Item = fezTeste && arquetipo && minhaCarta ? {
    ...CARTA, href: "/nas-entrelinhas?ver=carta", cartaRevelada: true, titulo: nomeDaCarta(minhaCarta, cartaSalva?.forma ?? tratamento), texto: "Reveja e compartilhe sua carta literária.", cta: "ver minha carta",
    arte: (
      <div className="flex h-full w-full items-center justify-center py-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={imagemDaCarta(arquetipo.slug)} alt={arquetipo.nome} width={116} height={199} className="h-full w-auto max-w-[116px] object-contain drop-shadow-[0_8px_9px_rgba(0,0,0,.35)]" />
      </div>
    ),
  } : CARTA;
  const poucos = livros.length < 4;
  // claros e escuros se alternam, e cores parecidas (o azul da jornada e o índigo do ritmo, os vinhos) ficam longe
  const ORDEM = ["importar", "carta", "foco", "jornada", "comunidade", "livreiro", "caderno", "dica", "ritmo", "exemplar", "publica", "desafios", "juntos"];
  const dispensados = new Set(unirDescubraFechados(fechados));
  const lista = [...(poucos ? [IMPORTAR] : []), carta, ...ITENS, itemDica(), RITMO, ...(semDesafioAtivo ? [DESAFIOS] : [])]
    .filter((i) => !dispensados.has(i.id))
    .sort((x, y) => (ORDEM.indexOf(x.id) + 1 || 99) - (ORDEM.indexOf(y.id) + 1 || 99));
  if (!lista.length) return null;
  const fechar = (id: string) => {
    const perfil = usePerfil.getState();
    perfil.atualizar({ descubraFechados: unirDescubraFechados(perfil.descubraFechados, [id]) });
  };
  return (
    <section aria-label="descubra o bookside" className={className}>
      <h2 className="font-revista mb-2 px-4 text-[20px] text-ameixa lg:px-0">descubra no <i className="text-bordo">bookside</i></h2>
      <div className="relative">
      <ul ref={faixa} onScroll={medir} className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((i) => (
          <li key={i.id} className="relative w-[86%] max-w-[420px] flex-none snap-start lg:w-[330px]">
            <Link href={i.href} data-descubra={i.id} className="relative flex h-[318px] flex-col overflow-hidden rounded-[24px] p-3.5 shadow-[0_14px_26px_-16px_rgba(40,10,40,.6)]" style={{ background: i.fundo, color: i.claro ? "#3b0716" : "#FBF2E6" }}>
              <div className={`relative ${i.cartaRevelada ? "min-h-0 flex-1" : "h-[158px] flex-none"} ${["foco", "caderno", "jornada"].includes(i.id) || i.cartaRevelada ? "" : "overflow-hidden rounded-[18px]"}`}>{i.arte}</div>
              <div className="shrink-0 pt-2.5">
                <p className={`${i.id === "foco" ? "font-sans font-medium" : "font-revista"} text-[21px] leading-[1.1]`}>{i.titulo}</p>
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

"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useEntrelinhas } from "@/lib/entrelinhas-store";
import { usePerfil } from "@/lib/perfil-store";

const CHAVE = "bookside-descubra-fechados";
const CARTAS = ["viajante-de-mundos", "gata-da-meia-noite", "tecela-de-sonhos"];
const MESES = [34, 52, 78, 46, 60, 88, 40, 70, 96, 64, 82, 58];

type Item = { id: string; href: string; titulo: string; texto: string; cta: string; fundo: string; claro?: boolean; arte: ReactNode };

const ITENS: Item[] = [
  {
    id: "carta", href: "/nas-entrelinhas", titulo: "Que leitor você é?", texto: "10 perguntas, 2 minutos e uma carta literária só sua para compartilhar.", cta: "descobrir minha carta",
    fundo: "linear-gradient(160deg,#4A2150,#8B4A94)",
    arte: (
      <div className="relative mx-auto h-full w-full">
        {CARTAS.map((c, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c} src={`/nas-entrelinhas/cartas/${c}.webp`} alt="" width={96} height={165} className="absolute top-5 left-1/2 w-[96px] animate-[leque_.9s_ease-out_both] rounded-[9px] shadow-[0_14px_22px_-10px_rgba(0,0,0,.6)]" style={{ ["--giro" as string]: `${(k - 1) * 13}deg`, ["--x" as string]: `${(k - 1) * 66 - 48}px`, zIndex: k === 1 ? 2 : 1, animationDelay: `${k * 0.15}s` }} />
        ))}
      </div>
    ),
  },
  {
    id: "foco", href: "/foco", titulo: "Leia em modo foco", texto: "Cronômetro, mascote e silêncio: o tempo da sua sessão fica registrado.", cta: "começar a ler",
    fundo: "linear-gradient(160deg,#2E1A22,#5A2E3C)",
    arte: (
      <div className="relative h-full w-full bg-[#FDEFE3]">
        <Image src="/foco/sem-janela/dia/lendo.webp" alt="" fill sizes="300px" className="animate-[flutua_4s_ease-in-out_infinite] scale-[1.5] object-contain" />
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
      <div className="mx-auto mt-5 w-[74%] -rotate-3 animate-subir rounded-[8px_24px_24px_8px] border-l-[14px] border-bordo bg-creme p-5 shadow-[0_16px_24px_-14px_rgba(60,20,30,.6)]">
        <p className="font-accent text-[12px] italic text-bordo">meu caderninho</p>
        <p className="font-revista mt-4 text-[24px] leading-tight text-bordo">memórias de leitura</p>
        <span className="mt-4 block h-1 w-12 rounded-full bg-manteiga" />
      </div>
    ),
  },
  {
    id: "juntos", href: "/juntos", titulo: "Leia junto, sem spoiler", texto: "Convide amigos, acompanhem o progresso um do outro e conversem com segurança.", cta: "ler com alguém",
    fundo: "linear-gradient(160deg,#6C2A44,#B5557A)",
    arte: (
      <div className="mx-auto mt-9 w-[84%] rounded-[18px] bg-creme p-4 text-bordo">
        <div className="flex justify-between text-[12px] font-bold"><span>você</span><span>pág. 350</span></div>
        <div className="mt-1.5 mb-3 h-2 rounded-full bg-linha"><div className="h-2 w-[73%] origin-left animate-[cresce_1.1s_.2s_ease-out_both] rounded-full bg-bordo" /></div>
        <div className="flex justify-between text-[12px] font-bold"><span>sua dupla</span><span>pág. 410</span></div>
        <div className="mt-1.5 h-2 rounded-full bg-linha"><div className="h-2 w-[85%] origin-left animate-[cresce_1.3s_.4s_ease-out_both] rounded-full bg-oliva" /></div>
      </div>
    ),
  },
  {
    id: "livreiro", href: "/descobrir/biblioteca", titulo: "Peça ao livreiro", texto: "Diga o que quer sentir e ele separa a estante certa para você.", cta: "falar com o livreiro",
    fundo: "linear-gradient(160deg,#1F3D36,#3F7A68)",
    arte: (
      <div className="mx-auto mt-10 flex h-[140px] w-[84%] items-end gap-1.5 border-b-[10px] border-[#C98A5E] px-2">
        {[["#C94F6D", 80], ["#F2C14E", 105], ["#6C8FC9", 92], ["#8A5CB0", 118], ["#E6E0CE", 96], ["#C07A4C", 110]].map(([c, h], k) => <span key={c as string} className="flex-1 animate-[altura_.7s_ease-out_both] rounded-t-[4px]" style={{ height: h as number, background: c as string, transformOrigin: "bottom", animationDelay: `${k * 0.08}s` }} />)}
      </div>
    ),
  },
];

/** Descobertas para quem ainda não conhece tudo o que o app faz: cartões grandes, de arrastar, que o leitor dispensa. */
export function Descubra({ className = "" }: { className?: string }) {
  const resultado = useEntrelinhas((s) => !!s.resultado);
  const cartaSalva = usePerfil((s) => !!s.cartaLiteraria);
  const fezTeste = resultado || cartaSalva;
  const [fechados, setFechados] = useState<string[] | null>(null);
  useEffect(() => {
    try { setFechados(JSON.parse(localStorage.getItem(CHAVE) ?? "[]")); } catch { setFechados([]); }
  }, []);
  if (fechados === null) return null;
  const lista = ITENS.filter((i) => !fechados.includes(i.id) && !(i.id === "carta" && fezTeste));
  if (!lista.length) return null;
  const fechar = (id: string) => {
    const novo = [...fechados, id];
    setFechados(novo);
    try { localStorage.setItem(CHAVE, JSON.stringify(novo)); } catch { /* sem armazenamento */ }
  };
  return (
    <section aria-label="descubra o bookside" className={className}>
      <h2 className="font-revista mb-2 px-4 text-[20px] text-ameixa lg:px-0">descubra no <i className="text-bordo">bookside</i></h2>
      <ul className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-1 [scrollbar-width:none] lg:px-0 [&::-webkit-scrollbar]:hidden">
        {lista.map((i) => (
          <li key={i.id} className="relative w-[86%] max-w-[420px] flex-none snap-start lg:w-[330px]">
            <Link href={i.href} className="relative flex h-[390px] flex-col overflow-hidden rounded-[26px] p-4 shadow-[0_14px_26px_-16px_rgba(40,10,40,.6)]" style={{ background: i.fundo, color: i.claro ? "#3b0716" : "#FBF2E6" }}>
              <div className="relative h-[215px] flex-none overflow-hidden rounded-[18px]">{i.arte}</div>
              <div className="pt-3">
                <p className="font-revista text-[24px] leading-[1.1]">{i.titulo}</p>
                <p className="mt-1 text-[12.5px] leading-snug opacity-85">{i.texto}</p>
                <span className="mt-3 inline-flex h-10 items-center rounded-pill px-5 text-[13px] font-bold" style={i.claro ? { background: "#711427", color: "#FBF2E6" } : { background: "#FBDB91", color: "#3b0716" }}>{i.cta} ›</span>
              </div>
            </Link>
            <button type="button" aria-label={`dispensar ${i.titulo}`} onClick={() => fechar(i.id)} className="absolute top-2.5 right-2.5 grid size-8 place-items-center rounded-full bg-black/25 text-[16px] text-white backdrop-blur-sm">×</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

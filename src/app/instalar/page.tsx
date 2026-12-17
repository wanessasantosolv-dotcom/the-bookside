"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";

const ICONE = "h-[22px] w-[22px] flex-none";
const tra = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const Compartilhar = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M12 15V4M8.5 7.5 12 4l3.5 3.5M6 11H5.5A1.5 1.5 0 0 0 4 12.500v6A1.500 1.500 0 0 0 5.500 20h13a1.500 1.500 0 0 0 1.500-1.500v-6A1.500 1.500 0 0 0 18.500 11H18" /></svg>;
const Mais = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><rect x="4" y="4" width="16" height="16" rx="3.500" /><path d="M12 8.500v7M8.500 12h7" /></svg>;
const Pontos = <svg viewBox="0 0 24 24" className={ICONE} fill="currentColor" aria-hidden><circle cx="12" cy="5" r="1.800" /><circle cx="12" cy="12" r="1.800" /><circle cx="12" cy="19" r="1.800" /></svg>;
const Celular = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><rect x="6.500" y="2.500" width="11" height="19" rx="2.500" /><path d="M10.500 18.500h3" /></svg>;
const Navegador = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9S14.500 18.400 12 21c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z" /></svg>;
const Instalar = <svg viewBox="0 0 24 24" className={ICONE} {...tra} aria-hidden><path d="M12 4v10M8 10.500l4 4 4-4M5 19h14" /></svg>;

type Passo = { icone: ReactNode; titulo: string; texto: string };

const IPHONE: Passo[] = [
  { icone: Navegador, titulo: "abra no Safari", texto: "no iPhone, só o Safari instala apps. se o link abriu em outro lugar, toque e segure o link e escolha “abrir no Safari”." },
  { icone: Compartilhar, titulo: "toque em compartilhar", texto: "é o quadradinho com a setinha para cima, na barra de baixo do Safari." },
  { icone: Mais, titulo: "adicionar à tela de início", texto: "role a lista para baixo e toque em “Adicionar à Tela de Início”." },
  { icone: Celular, titulo: "toque em adicionar", texto: "confirme no canto de cima. o ícone do bookside aparece junto dos seus outros apps." },
];

const ANDROID: Passo[] = [
  { icone: Navegador, titulo: "abra no Chrome", texto: "pelo celular, abra este link no Chrome. outros navegadores podem não mostrar a opção." },
  { icone: Pontos, titulo: "toque nos três pontinhos", texto: "ficam no canto de cima, à direita da barra de endereço." },
  { icone: Instalar, titulo: "instalar app", texto: "toque em “Instalar app” (em alguns celulares aparece como “Adicionar à tela inicial”)." },
  { icone: Celular, titulo: "confirme", texto: "toque em “Instalar”. o ícone do bookside aparece na tela inicial e na lista de apps." },
];

export default function InstalarPage() {
  const [sistema, setSistema] = useState<"iphone" | "android">("iphone");
  const [copiado, setCopiado] = useState(false);
  useEffect(() => { if (/Android/i.test(navigator.userAgent)) setSistema("android"); }, []);
  const passos = sistema === "iphone" ? IPHONE : ANDROID;

  const compartilhar = async () => {
    const url = `${location.origin}/instalar`;
    try {
      if (navigator.share) { await navigator.share({ title: "bookside no celular", text: "veja como instalar o bookside como app no celular", url }); return; }
      await navigator.clipboard.writeText(url);
      setCopiado(true); setTimeout(() => setCopiado(false), 2200);
    } catch { /* cancelado */ }
  };

  return (
    <main className="mx-auto min-h-dvh max-w-[480px] bg-creme px-5 pt-[calc(env(safe-area-inset-top,0px)+28px)] pb-12 text-ameixa">
      <div className="flex flex-col items-center text-center">
        <Image src="/brand/simbolo-bordo.png" alt="" width={64} height={64} className="h-16 w-16 object-contain" priority />
        <h1 className="font-revista mt-4 text-[30px] leading-[1.08]">leve o <i className="text-bordo">bookside</i> na tela do celular</h1>
        <p className="mt-2 text-[14.5px] text-cinza">sem loja de aplicativos: ele vira um app, abre em tela cheia e fica junto dos seus outros apps.</p>
      </div>

      <div role="tablist" aria-label="seu celular" className="mt-7 grid grid-cols-2 rounded-full border border-linha bg-creme-quente p-1">
        {([["iphone", "iPhone"], ["android", "Android"]] as const).map(([id, nome]) => (
          <button key={id} type="button" role="tab" aria-selected={sistema === id} onClick={() => setSistema(id)} className={`h-10 rounded-full text-[14px] font-bold transition-colors ${sistema === id ? "bg-bordo text-creme" : "text-bordo"}`}>{nome}</button>
        ))}
      </div>

      <ol className="mt-6 space-y-3">
        {passos.map((p, i) => (
          <li key={p.titulo} className="flex gap-3.5 rounded-[18px] border border-linha bg-creme-quente p-4">
            <span className="font-revista grid size-9 flex-none place-items-center rounded-full bg-bordo text-[17px] text-creme">{i + 1}</span>
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[16px] font-bold">{p.titulo}<span className="text-bordo">{p.icone}</span></p>
              <p className="mt-1 text-[14px] leading-snug text-cinza">{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-5 text-center text-[13px] text-cinza">pronto: é só abrir pelo ícone, como qualquer app ✦</p>

      <button type="button" onClick={compartilhar} className="mx-auto mt-7 flex min-h-12 items-center gap-2 rounded-full bg-bordo px-7 text-[15px] font-bold text-creme">
        {Compartilhar}{copiado ? "link copiado" : "compartilhar este passo a passo"}
      </button>
    </main>
  );
}
